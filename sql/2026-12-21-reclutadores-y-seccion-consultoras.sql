-- Reclutadores independientes y sección /consultoras · 21 dic 2026 (pedido de Kim)
-- 1) Consultoras que faltaban en el registro, incluida Neuro STEM Talent.
-- 2) Reclutadores independientes: la vacante lleva m:reclutador:si y la empresa dice «(vía reclutador independiente)».
--    Su nombre no se muestra; queda solo en m:fuente (uso interno: avisos a reclutadores) y el enlace en m:fuente_url.
-- 3) Registro automático también cuando la consultora publica a su propio nombre.

insert into public.consultoras (slug, nombre, patron) values
  ('neuro-stem-talent', 'Neuro STEM Talent', '^neuro-?stem'),
  ('ambrada-consultora', 'Ambrada Consultora', '^ambrada'),
  ('talento-estrategia-sgh', 'Talento + Estrategia SGH', '^talento-estrategia-sgh'),
  ('agad-consulting', 'AGAD Consulting', '^agad'),
  ('nadesk', 'Nadesk', '^nadesk')
on conflict (slug) do update set nombre = excluded.nombre, patron = excluded.patron;

create or replace function privado.marcar_recluta()
returns trigger language plpgsql security definer set search_path to '' as $$
declare
  emp text := public.vacante_empresa(new.etiquetas);
  n text; via text; s text; fuente text; url text;
  firma constant text := '(consult|group|grupo|talent|partners|solution|soluciones|outsourc|rrhh|(^|-)rh(-|$)|gestion|srl|corp|agency|people|recruit|search|asociados|staffing|headhunt|sourcing|personnel|empleos|business|human|capital)';
begin
  if emp is null then return new; end if;
  n := privado.recluta_de(new.etiquetas);
  if n is null then
    via := btrim((regexp_match(emp, '\(\s*v[ií]a\s+([^)]+?)\s*\)', 'i'))[1]);
    s := public.empresa_slug(coalesce(via, emp));
    select substr(e, 10) into fuente from unnest(new.etiquetas) e where e like 'm:fuente:%' limit 1;
    select substr(e, 14) into url from unnest(new.etiquetas) e where e like 'm:fuente_url:%' limit 1;
    -- Persona que recluta por su cuenta: se identifica como reclutador, sin su nombre.
    if via is not null and (via ~* '(reclutador|independiente|freelance|\mrpo\M)'
         or (s !~ firma and url ~* 'linkedin\.com/in/' and strpos(lower(coalesce(fuente, '')), lower(via)) > 0)) then
      new.etiquetas := array(select e from unnest(new.etiquetas) e where e not like 'm:empresa:%' and e not like 'm:reclutador:%' and e not like 'm:recluta:%')
        || array['m:empresa:' || regexp_replace(emp, '\(\s*v[ií]a\s+[^)]+\)', '(vía reclutador independiente)', 'i'), 'm:reclutador:si'];
      return new;
    end if;
    if (via is not null and s ~ '^[a-z0-9-]{3,120}$' and s ~ firma)
       -- A su propio nombre: solo si Kim ya la aprobó como consultora y el nombre lo dice.
       or (via is null and 'm:consultora:aprobada' = any(new.etiquetas) and s ~ '^[a-z0-9-]{3,120}$'
           and s ~ '(consultor|consulting|talent|reclut|recruit|headhunt|staffing|gestion-humana|rrhh)'
           and s !~ '(confidencial|cliente|^empresa|software|abogad|medic|ingenier|contab)') then
      insert into public.consultoras (slug, nombre, patron, automatica) values (s, coalesce(via, emp), '^' || s || '$', true)
      on conflict (slug) do nothing;
      n := privado.recluta_de(new.etiquetas);
    end if;
  end if;
  if n is null then return new; end if;
  if ('m:recluta:' || n) = any(new.etiquetas) then return new; end if;
  new.etiquetas := array_append(array(select e from unnest(new.etiquetas) e where e not like 'm:recluta:%'), 'm:recluta:' || n);
  return new;
exception when others then
  return new; -- nunca frenar una publicación por esto
end $$;

-- Para el sitio: ¿este perfil es de una consultora?, y la lista de las que han publicado en Enlace.
create or replace function public.es_perfil_consultora(p_slug text)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from consultoras c where c.activa and c.slug = p_slug)
$$;

create or replace function public.consultoras_publicas()
returns table(slug text, nombre text, total integer, con_cuenta boolean) language sql stable security definer set search_path to 'public' as $$
  with v as (
    select vacante_recluta(etiquetas) n, count(*)::int t from vacantes
    where estado in ('publicada', 'cerrada', 'pausada') and vacante_recluta(etiquetas) is not null group by 1
  )
  select c.slug, c.nombre, coalesce(v.t, 0),
         exists (select 1 from empresas e where e.verificada and e.perfil_slug = c.slug)
  from consultoras c left join v on v.n = c.nombre
  where c.activa and (coalesce(v.t, 0) > 0 or exists (select 1 from empresas e where e.verificada and e.perfil_slug = c.slug))
  order by 3 desc, 2
$$;
grant execute on function public.es_perfil_consultora(text), public.consultoras_publicas() to anon, authenticated;

-- Vacantes que ya estaban: la persona que publicaba como «Consultora de RR. HH.» pasa a reclutador independiente.
update public.vacantes set etiquetas = array(select e from unnest(etiquetas) e where e not like 'm:empresa:%') || array['m:empresa:Empresa (vía reclutador independiente)']
 where public.vacante_empresa(etiquetas) ~* '^isabel e\.';
-- Reescribir las etiquetas dispara la regla: reclutadores y consultoras nuevas del registro.
update public.vacantes set etiquetas = etiquetas
 where public.vacante_recluta(etiquetas) is null
   and (public.vacante_empresa(etiquetas) ~* '\(\s*v[ií]a\s' or privado.recluta_de(etiquetas) is not null);
