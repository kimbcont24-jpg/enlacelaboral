-- Las casillas que marca la empresa en /empresas (inclusión y permiso de redes) no se pierden al publicar (21 dic 2026).
-- Solo actúa cuando publica un robot o tarea (sin usuario conectado): en el Admin manda lo que Kim deje marcado.
create or replace function privado.casillas_empresa() returns trigger
language plpgsql security definer set search_path to '' as $function$
declare
  t text; emp text; apl text; correo text; ids text[]; x text;
begin
  if auth.uid() is not null then return new; end if;
  if not ('m:fuente:Publicada por la empresa' = any(coalesce(new.etiquetas, '{}'::text[]))) then return new; end if;
  select substring(e from 11) into emp from unnest(new.etiquetas) e where e like 'm:empresa:%' limit 1;
  select substring(e from 11) into apl from unnest(new.etiquetas) e where e like 'm:aplicar:%' limit 1;
  select b.texto into t from public.borradores b
   where b.origen = 'empresa' and b.estado in ('pendiente', 'publicado') and b.created_at > now() - interval '60 days'
     and lower(btrim(b.titulo)) = lower(btrim(new.titulo))
     and (lower(btrim(coalesce(b.empresa, ''))) = lower(btrim(coalesce(emp, '')))
          or 'm:confidencial:si' = any(new.etiquetas) or b.datos ? 'confidencial')
   order by b.created_at desc limit 1;
  if t is null then
    -- El revisor corrigió el título o la empresa: vale el correo, solo si hay un único borrador pendiente con él.
    correo := lower(substring(apl from '[[:alnum:]_.+-]+@[[:alnum:]-]+(?:\.[[:alnum:]-]+)+'));
    if correo is not null then
      select min(b.texto) into t from public.borradores b
       where b.origen = 'empresa' and b.estado = 'pendiente' and lower(btrim(b.contacto_email)) = correo
      having count(*) = 1;
    end if;
  end if;
  if t is null then return new; end if;
  ids := regexp_split_to_array(btrim(coalesce(substring(t from 'Compromisos de inclusi[oó]n:([^\n]*)'), '')), '\s*,\s*');
  foreach x in array ids loop
    if x not in ('primer-empleo', 'discapacidad', 'neurodivergencia', 'estudiantes', 'horario-flexible') then continue; end if;
    -- «Primer empleo» no sale si el aviso exige experiencia.
    if x = 'primer-empleo' and t ~* 'experiencia[^\n]{0,60}(indispensable|obligatori|comprobable|m[ií]nim)' then continue; end if;
    if not (('incl:' || x) = any(new.etiquetas)) then new.etiquetas := array_append(new.etiquetas, 'incl:' || x); end if;
  end loop;
  if t ~* 'Autoriza compartir en redes: s[ií]' and not ('m:redes:si' = any(new.etiquetas)) then
    new.etiquetas := array_append(new.etiquetas, 'm:redes:si'::text);
  end if;
  return new;
exception when others then
  return new; -- nunca bloquear una publicación
end $function$;
revoke all on function privado.casillas_empresa() from public, anon, authenticated;
drop trigger if exists tr_aa_casillas_empresa on public.vacantes;
create trigger tr_aa_casillas_empresa before insert on public.vacantes for each row execute function privado.casillas_empresa();
