-- Recordatorio para terminar el CV (29 nov 2026).
-- A quien tiene cuenta de candidato y dejó el CV a medias: un correo a los 2 días sin cambios y otro a los 10.
-- Nunca más de dos. Si lo completa antes, no sale. Psicología: el siguiente paso concreto y corto (efecto de
-- progreso dotado: mostrar lo que ya avanzó motiva a terminar).

alter table privado.avisos_candidato drop constraint if exists avisos_candidato_tipo_check;
alter table privado.avisos_candidato add constraint avisos_candidato_tipo_check
  check (tipo in ('entrevista','contratado','descartado','recordatorio','invitacion','cv'));

-- Lo que le falta al CV (mismo orden y criterio que progresoCV en src/lib/cv.ts).
create or replace function privado.cv_faltan(cv jsonb) returns text[]
language sql immutable as $f$
  select array_remove(array[
    case when length(trim(coalesce(cv->>'nombre',''))) > 3 then null else 'Tu nombre' end,
    case when length(trim(coalesce(cv->>'telefono',''))) > 6 or coalesce(cv->>'correo','') like '%@%' then null else 'Cómo contactarte' end,
    case when length(trim(coalesce(cv->>'puesto',''))) > 2 then null else 'El puesto que buscas' end,
    case when length(trim(coalesce(cv->>'resumen',''))) > 40 then null else 'Unas líneas sobre ti' end,
    case when exists (select 1 from jsonb_array_elements(coalesce(cv->'experiencia','[]')) x where trim(coalesce(x->>'puesto','')) <> '') then null else 'Tu experiencia' end,
    case when exists (select 1 from jsonb_array_elements(coalesce(cv->'experiencia','[]')) x where length(trim(coalesce(x->>'logros',''))) > 25) then null else 'Tus logros' end,
    case when exists (select 1 from jsonb_array_elements(coalesce(cv->'educacion','[]')) x where trim(coalesce(x->>'titulo','')) <> '') then null else 'Tu formación' end,
    case when (select count(*) from unnest(string_to_array(coalesce(cv->>'habilidades',''), ',')) h where trim(h) <> '') >= 3 then null else 'Tus habilidades' end
  ], null)
$f$;

create or replace function privado.encolar_recordatorios_cv() returns integer
language plpgsql security definer set search_path to 'public' as $f$
declare n int := 0; m int;
begin
  -- Primero: 2 días sin cambios.
  insert into privado.avisos_candidato (tipo, ref_id, firma, listo_at)
  select 'cv', c.user_id, '1', now() from candidatos c
   where c.updated_at < now() - interval '2 days' and c.updated_at > now() - interval '60 days'
     and cardinality(privado.cv_faltan(c.cv)) > 0
     and not exists (select 1 from empresas e where e.owner_id = c.user_id)
     and not public.has_role(c.user_id, 'admin'::app_role)
     and exists (select 1 from auth.users u where u.id = c.user_id and u.email_confirmed_at is not null)
  on conflict do nothing;
  get diagnostics m = row_count; n := n + m;
  -- Segundo (y último): 10 días sin cambios y 7 desde el primero.
  insert into privado.avisos_candidato (tipo, ref_id, firma, listo_at)
  select 'cv', c.user_id, '2', now() from candidatos c
   join privado.avisos_candidato p on p.tipo = 'cv' and p.ref_id = c.user_id and p.firma = '1' and p.enviado_at < now() - interval '7 days'
   where c.updated_at < now() - interval '10 days' and cardinality(privado.cv_faltan(c.cv)) > 0
  on conflict do nothing;
  get diagnostics m = row_count; return n + m;
end $f$;

-- avisos_pendientes con una columna «datos» (lo que falta y el avance del CV).
drop function if exists public.avisos_pendientes(text, int);
create function public.avisos_pendientes(p_clave text, p_max int default 20)
returns table(id uuid, tipo text, correo text, nombre text, puesto text, empresa text, vacante_id uuid,
              entrevista_at timestamptz, entrevista_lugar text, mensaje text, datos jsonb)
language plpgsql security definer set search_path to 'public' as $f$
begin
  if not exists (select 1 from privado.claves k where k.nombre = 'avisos' and k.valor = p_clave) then raise exception 'clave'; end if;
  update privado.avisos_candidato q set cancelado = true, motivo = 'ya_no_aplica'
   where q.enviado_at is null and not q.cancelado and q.listo_at <= now() and q.tipo not in ('invitacion','cv')
     and not exists (select 1 from aplicaciones a where a.id = q.ref_id
                      and a.etapa = case when q.tipo = 'recordatorio' then 'entrevista' else q.tipo end
                      and (q.tipo not in ('entrevista','recordatorio') or coalesce(a.entrevista_at::text, '') = q.firma)
                      and (q.tipo <> 'recordatorio' or a.entrevista_at > now()));
  update privado.avisos_candidato q set cancelado = true, motivo = 'ya_no_aplica'
   where q.enviado_at is null and not q.cancelado and q.tipo = 'invitacion'
     and not exists (select 1 from invitaciones i join vacantes v on v.id = i.vacante_id where i.id = q.ref_id and v.estado = 'publicada' and coalesce(i.estado, 'enviada') not in ('rechazada','aceptada'));
  -- CV ya completo o editado hace poco: no se manda.
  update privado.avisos_candidato q set cancelado = true, motivo = 'cv_al_dia'
   where q.enviado_at is null and not q.cancelado and q.tipo = 'cv'
     and not exists (select 1 from candidatos c where c.user_id = q.ref_id and cardinality(privado.cv_faltan(c.cv)) > 0 and c.updated_at < now() - interval '2 days');
  update privado.avisos_candidato q set cancelado = true, motivo = 'vencido'
   where q.enviado_at is null and not q.cancelado and q.listo_at < now() - interval '3 days';
  return query
  with listos as (
    select q.* from privado.avisos_candidato q
     where q.enviado_at is null and not q.cancelado and q.listo_at <= now()
     order by q.listo_at limit greatest(1, least(p_max, 50))
  ), filas as (
    select l.id, l.tipo,
      coalesce(case when a.contacto ~* '^[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}$' then lower(trim(a.contacto)) end,
               a.correo_aviso,
               (select lower(u.email) from auth.users u where u.id = a.candidato_id)) as correo,
      split_part(trim(a.nombre), ' ', 1) as nombre, v.titulo, coalesce(e.nombre, 'La empresa') as empresa, v.id as vacante_id,
      a.entrevista_at, a.entrevista_lugar, null::text as mensaje, null::jsonb as datos
    from listos l join aplicaciones a on a.id = l.ref_id join vacantes v on v.id = a.vacante_id left join empresas e on e.id = v.empresa_id
    where l.tipo not in ('invitacion','cv')
    union all
    select l.id, l.tipo, (select lower(u.email) from auth.users u where u.id = i.candidato_id),
      split_part(trim(coalesce(c.cv->>'nombre', '')), ' ', 1), v.titulo, coalesce(e.nombre, 'Una empresa'), v.id,
      null, null, i.mensaje, null
    from listos l join invitaciones i on i.id = l.ref_id join vacantes v on v.id = i.vacante_id
      left join empresas e on e.id = i.empresa_id left join candidatos c on c.user_id = i.candidato_id
    where l.tipo = 'invitacion'
    union all
    select l.id, l.tipo, (select lower(u.email) from auth.users u where u.id = c.user_id),
      split_part(trim(coalesce(c.cv->>'nombre', '')), ' ', 1), coalesce(c.cv->>'puesto', ''), '', null::uuid,
      null, null, null,
      jsonb_build_object('faltan', to_jsonb(privado.cv_faltan(c.cv)), 'segundo', l.firma = '2')
    from listos l join candidatos c on c.user_id = l.ref_id
    where l.tipo = 'cv'
  ), sin_correo as (
    update privado.avisos_candidato q set cancelado = true, motivo = 'sin_correo'
      from filas f where q.id = f.id and f.correo is null returning q.id
  )
  select f.id, f.tipo, f.correo, f.nombre, f.titulo, f.empresa, f.vacante_id, f.entrevista_at, f.entrevista_lugar, f.mensaje, f.datos
    from filas f where f.correo is not null;
end $f$;
revoke all on function public.avisos_pendientes(text, int) from public, authenticated;
grant execute on function public.avisos_pendientes(text, int) to anon;

-- Una vez al día, 9:50 a. m. hora RD (13:50 UTC): se encolan y la tarea de cada 10 min los envía.
select cron.unschedule(jobid) from cron.job where jobname = 'recordatorio-cv';
select cron.schedule('recordatorio-cv', '50 13 * * *', $c$ select privado.encolar_recordatorios_cv() $c$);
