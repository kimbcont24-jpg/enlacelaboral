-- Perfiles de consultoras · 21 dic 2026 (pedido de Kim)
-- Cada consultora o firma de reclutamiento tiene UN perfil público (/empresa/<slug>) que reúne todas las
-- vacantes que publica, aunque sean para clientes («Empresa (vía ACERH Group)», «Hospital privado (vía CENERH)»…).
-- La vacante queda marcada con la etiqueta m:recluta:<Nombre de la consultora>; el sitio lee esa etiqueta.
-- No se crean cuentas de acceso: el perfil queda libre para que la consultora lo reclame con «Reclama tu perfil».
-- Las consultoras siguen fuera del CRM (reglas_empresas no cambia).

create table if not exists public.consultoras (
  slug text primary key check (slug ~ '^[a-z0-9-]{2,120}$'),
  nombre text not null,
  -- Expresión regular sobre empresa_slug(nombre de quien publica): «ACERH Group» → acerh-group.
  patron text not null,
  activa boolean not null default true,
  automatica boolean not null default false,
  creada timestamptz not null default now()
);
alter table public.consultoras enable row level security;
comment on table public.consultoras is 'Consultoras y firmas de reclutamiento con perfil en Enlace. Solo la leen las funciones (sin acceso directo).';

with semilla(nombre, patron) as (values
  ('ACERH', '^acerh'),
  ('AG Solutions', '^ag-solutions'),
  ('All People International', '^all-people-international'),
  ('Altuvia Grupo', 'altuvia'),
  ('APS Talento', '^aps-talento'),
  ('Ascenda Partners', '^ascenda'),
  ('ATCH Outsourcing', '^atch'),
  ('Best Talents', '^best-talents'),
  ('BMA Group', '^bma-group'),
  ('Capital Humano SD', '^capital-humano-sd'),
  ('Career Solutions', '^career-solutions?$'),
  ('CENERH Consulting', 'cenerh'),
  ('Consultores de Productividad', '^consultores-de-productividad'),
  ('Cultiva Consultoría', '^cultiva(-consultoria)?$'),
  ('D&C Consulting', '^d-y-c-(group-)?consulting|^dyc-consulting'),
  ('DB Consultores RRHH', '^db-consultores'),
  ('DH Asociados', '^dh-asociados'),
  ('Ditalent', '^ditalent'),
  ('EDO Consulting', '^edo-?consulting'),
  ('Elevia Talent Consulting', '^elevia'),
  ('FL Betances y Asociados', '^fl-betances|^nr-talentos'),
  ('G&G Talent Partners', '^g-y-g-talent'),
  ('G&T Consultores de Gestión y Talento', '^g-y-t-consultores'),
  ('GEN-T Aliada Group', '^gen-t-aliada'),
  ('Gestionan2 Talentos RD', '^gestionan2'),
  ('GLC ProConsulting', '^glc-pro'),
  ('Grupo Kandidat', 'kandidat'),
  ('Grupo Searchin', '^grupo-searchin'),
  ('GS Talento y Nómina', '^gs-talento'),
  ('Hava Gestión de Talentos', '^hava-gestion'),
  ('Hireline', '^hireline'),
  ('Impegno Consulting', '^impegno'),
  ('Infotree', 'infotree'),
  ('IntraRHecursos', '^intrarhecursos'),
  ('Invenium Business', '^invenium'),
  ('Kriterion', '^kriterion'),
  ('KYNSA People Group', '^kynsa'),
  ('LH Gestión Humana', '^lh-gestion-humana'),
  ('Macros Consulting', '^macros-consult'),
  ('Manpower', '^manpower'),
  ('Molivo Consulting', '^molivo'),
  ('Nextplus Group', '^nextplus'),
  ('NIG Consulting', '^nig-consulting'),
  ('P&P Team', '^p-y-p-team'),
  ('Patridge Consulting', '^patridge'),
  ('Pentasia', '^pentasia'),
  ('People Group', '^people-(group|jobs)'),
  ('People Working Corp', '^people-working'),
  ('Quantium PSA', '^quantium'),
  ('Radar de Talentos RD', '^radar-de-talentos'),
  ('Recludr', '^recludr'),
  ('RH Solution 360', 'rh-solution-360'),
  ('ROVAC Consulting Group', '^rovac'),
  ('Search Talent', '^search-talent'),
  ('Soluciones RH', '^soluciones-rh$'),
  ('SP Consulting', '^sp-consulting'),
  ('Strategic Talent Sourcing', '^strategic-talent'),
  ('Talent Empleos', '^talent-empleos'),
  ('Talent Interchange RD', '^talent-interchange'),
  ('Talento Firme', '^talento-firme'),
  ('Talentos 360', '^talentos-360'),
  ('Talentos SRL', '^talentos-srl$'),
  ('TalentosDO', '^talentosdo'),
  ('Target Talent Group', '^target-talent'),
  ('Truevoice Consulting', '^truevoice'),
  ('Ü Talent', '^u-?talent$'),
  ('Verox', '^verox'),
  ('VIP Personnel', '^vip-personnel'),
  ('VÜO Partners', '^vuo'),
  ('WATS Consulting', '^wats-consult'),
  ('We Recruit DR', '^we-recruit'),
  ('WMAC Consultoría', '^wmac'),
  ('Work Here RD', '^work-here'),
  ('Wurzel Group', '^wurzel'),
  ('ZJ Consultoría RD', '^zj-consultoria')
)
insert into public.consultoras (slug, nombre, patron)
select public.empresa_slug(nombre), nombre, patron from semilla
on conflict (slug) do update set nombre = excluded.nombre, patron = excluded.patron;

-- Nombre de la consultora que publica la vacante, leído de su etiqueta.
create or replace function public.vacante_recluta(etiquetas text[])
returns text language sql immutable as $$
  select nullif(btrim(substr(e, 11)), '') from unnest(coalesce(etiquetas, '{}'::text[])) e
  where e like 'm:recluta:%' limit 1
$$;

-- Quién publica: lo que va dentro de «(vía X)» o, si no hay, el nombre de la empresa entero.
create or replace function privado.quien_publica(p_etiquetas text[])
returns text language sql immutable set search_path to '' as $$
  select coalesce((regexp_match(public.vacante_empresa(p_etiquetas), '\(\s*v[ií]a\s+([^)]+?)\s*\)', 'i'))[1],
                  public.vacante_empresa(p_etiquetas))
$$;

-- Consultora registrada que corresponde a esa vacante (null si no es de ninguna).
create or replace function privado.recluta_de(p_etiquetas text[])
returns text language sql stable security definer set search_path to '' as $$
  select c.nombre from public.consultoras c
  where c.activa and public.empresa_slug(privado.quien_publica(p_etiquetas)) ~ c.patron
  order by length(c.patron) desc, c.slug limit 1
$$;

-- Regla automática: cada vacante nueva (o a la que se le cambian las etiquetas) queda unida a su consultora.
-- Si llega «(vía X)» con una firma que todavía no está en la lista, se registra sola (no las personas).
create or replace function privado.marcar_recluta()
returns trigger language plpgsql security definer set search_path to '' as $$
declare n text; via text; s text;
begin
  if public.vacante_empresa(new.etiquetas) is null then return new; end if;
  n := privado.recluta_de(new.etiquetas);
  if n is null then
    via := (regexp_match(public.vacante_empresa(new.etiquetas), '\(\s*v[ií]a\s+([^)]+?)\s*\)', 'i'))[1];
    s := public.empresa_slug(via);
    if via is not null and s ~ '^[a-z0-9-]{3,120}$'
       and via !~* '(reclutador|independiente|freelance|,)'
       and s ~ '(consult|group|grupo|talent|partners|solution|soluciones|outsourc|rrhh|(^|-)rh(-|$)|gestion|srl|corp|agency|people|recruit|search|asociados|staffing|headhunt|sourcing|personnel|empleos|business|human|capital)' then
      insert into public.consultoras (slug, nombre, patron, automatica) values (s, btrim(via), '^' || s || '$', true)
      on conflict (slug) do nothing;
      n := privado.recluta_de(new.etiquetas);
    end if;
  end if;
  if n is null then return new; end if; -- se respeta una etiqueta puesta a mano
  if ('m:recluta:' || n) = any(new.etiquetas) then return new; end if;
  new.etiquetas := array_append(array(select e from unnest(new.etiquetas) e where e not like 'm:recluta:%'), 'm:recluta:' || n);
  return new;
exception when others then
  return new; -- nunca frenar una publicación por esto
end $$;

drop trigger if exists tr_ab_marcar_recluta on public.vacantes;
create trigger tr_ab_marcar_recluta before insert or update of etiquetas on public.vacantes
  for each row execute function privado.marcar_recluta();

-- El perfil existe aunque la consultora no tenga vacantes abiertas; las variantes («acerh-dominicana») dan el nombre único.
create or replace function public.empresa_por_slug(p_slug text)
returns text language sql stable security definer set search_path to 'public' as $$
  select coalesce(
    (select c.nombre from consultoras c where c.activa and c.slug = p_slug),
    (select c.nombre from consultoras c where c.activa and p_slug ~ c.patron order by length(c.patron) desc, c.slug limit 1),
    (select public.vacante_empresa(v.etiquetas) from vacantes v
     where public.empresa_slug(public.vacante_empresa(v.etiquetas)) = p_slug
     order by v.created_at desc limit 1),
    (select e.nombre from empresas e where public.empresa_slug(e.nombre) = p_slug limit 1))
$$;

-- Cifras del perfil: cuentan también las vacantes que la consultora publica para clientes.
create or replace function public.empresa_audiencia(p_slug text)
returns json language sql stable security definer set search_path to 'public' as $$
  with v as (
    select id from vacantes
    where estado = 'publicada' and created_at > now() - interval '30 days'
      and (empresa_slug(vacante_empresa(etiquetas)) = p_slug or empresa_slug(vacante_recluta(etiquetas)) = p_slug)
  ),
  todas as (
    select id from vacantes
    where estado in ('publicada', 'cerrada', 'pausada')
      and (empresa_slug(vacante_empresa(etiquetas)) = p_slug or empresa_slug(vacante_recluta(etiquetas)) = p_slug)
  )
  select json_build_object(
    'vistas', coalesce((select sum(n) from vacante_vistas vv where vv.vacante_id in (select id from v) and vv.dia >= current_date - 30), 0),
    'vistas_total', coalesce((select sum(n) from vacante_vistas vv where vv.vacante_id in (select id from todas)), 0),
    'aplicaciones', (select count(*) from aplicaciones a where a.vacante_id in (select id from v)),
    'seguidores', (select count(*) from seguidores_empresa s where s.slug = p_slug),
    'empresa_id', (select x.id from empresas x
                   where x.verificada and x.perfil_slug = p_slug
                     and (not has_role(x.owner_id, 'admin'::app_role) or x.perfil_slug = 'enlace-rd')
                   limit 1)
  )
$$;

create or replace function public.perfil_libre(p_slug text, p_empresa uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select p_slug ~ '^[a-z0-9-]{2,120}$'
     and not exists (select 1 from empresas x where x.perfil_slug = p_slug and x.id is distinct from p_empresa)
     and not exists (select 1 from vacantes v where (empresa_slug(vacante_empresa(v.etiquetas)) = p_slug or empresa_slug(vacante_recluta(v.etiquetas)) = p_slug) and v.empresa_id is distinct from p_empresa)
     and not exists (select 1 from consultoras c where c.slug = p_slug)
     and not exists (select 1 from opiniones_empresa o where o.empresa_slug = p_slug)
$$;

-- Cuando la consultora reclame su perfil, verá en su panel las vistas de todas esas vacantes.
create or replace function public.vistas_mis_vacantes(p_dias integer default 30)
returns table(vacante_id uuid, dia date, n integer) language sql stable security definer set search_path to 'public' as $$
  with yo as (select public.mi_dueno() d),
  slugs as (select e.perfil_slug s from empresas e, yo where e.owner_id = yo.d and e.verificada and e.perfil_slug is not null),
  mias as (
    select v.id from vacantes v, yo where v.owner_id = yo.d
    union
    select v.id from vacantes v where exists (select 1 from slugs)
      and (empresa_slug(vacante_empresa(v.etiquetas)) in (select s from slugs) or empresa_slug(vacante_recluta(v.etiquetas)) in (select s from slugs))
  )
  select vv.vacante_id, vv.dia, vv.n from vacante_vistas vv
  where vv.vacante_id in (select id from mias)
    and vv.dia >= current_date - greatest(1, least(coalesce(p_dias, 30), 3650))
$$;

-- Vacantes que ya estaban subidas: se unen a su consultora.
update public.vacantes v
   set etiquetas = array_append(array(select e from unnest(v.etiquetas) e where e not like 'm:recluta:%'), 'm:recluta:' || r.n)
  from (select id, privado.recluta_de(etiquetas) n from public.vacantes) r
 where r.id = v.id and r.n is not null and not (('m:recluta:' || r.n) = any(v.etiquetas));
