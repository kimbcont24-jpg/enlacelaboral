-- Avisos por correo al candidato (28 nov 2026).
-- Cuando una empresa (con panel propio) mueve a alguien a Entrevista / Contratado / Descartado, o lo invita desde el
-- banco de talento, se le avisa por correo. Psicología: cerrar el ciclo reduce la ansiedad de «aplicar al vacío».
--  · Cola con espera: entrevista e invitación salen a los ~10 min; contratado a los 30 min; descartado a las 4 h
--    (por si la empresa se equivoca y lo devuelve). Si la etapa cambia antes, el aviso se cancela solo.
--  · Recordatorio de entrevista ~18 h antes (si la fecha cambia, se reprograma).
--  · Solo se envía de 7 a. m. a 9 p. m. hora RD (lo controla la tarea pg_cron).
--  · Nunca se envían notas ni puntajes internos.

create table if not exists privado.avisos_candidato (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('entrevista','contratado','descartado','recordatorio','invitacion')),
  ref_id uuid not null,              -- aplicaciones.id o invitaciones.id
  firma text not null default '',    -- para entrevista/recordatorio: la fecha; así un cambio de fecha es un aviso nuevo
  listo_at timestamptz not null,
  enviado_at timestamptz,
  cancelado boolean not null default false,
  motivo text,
  creado timestamptz not null default now(),
  unique (tipo, ref_id, firma)
);
create index if not exists avisos_candidato_cola on privado.avisos_candidato (listo_at) where enviado_at is null and not cancelado;
revoke all on privado.avisos_candidato from public, anon, authenticated;

insert into privado.claves (nombre, valor) values ('avisos', encode(gen_random_bytes(24), 'hex')) on conflict (nombre) do nothing;

-- ¿Esta aplicación es de una vacante que la empresa maneja en su panel? (mismo criterio que mis_aplicaciones)
create or replace function privado.aplicacion_gestionada(p_vacante uuid) returns boolean
language sql stable security definer set search_path to 'public' as $f$
  select coalesce((select v.empresa_id is not null and v.owner_id is not null and not public.has_role(v.owner_id, 'admin'::app_role)
                   from vacantes v where v.id = p_vacante), false)
$f$;

create or replace function privado.encolar_aviso_aplicacion() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
declare espera interval; v_firma text := '';
begin
  if new.etapa is not distinct from old.etapa and new.entrevista_at is not distinct from old.entrevista_at then return new; end if;
  if not privado.aplicacion_gestionada(new.vacante_id) then return new; end if;

  -- Lo que estaba en cola y ya no corresponde, se cancela.
  update privado.avisos_candidato set cancelado = true, motivo = 'cambio_etapa'
   where ref_id = new.id and enviado_at is null and not cancelado and tipo <> 'invitacion'
     and (tipo <> coalesce(new.etapa, '') and not (tipo = 'recordatorio' and new.etapa = 'entrevista')
          or (tipo in ('entrevista','recordatorio') and firma <> coalesce(new.entrevista_at::text, '')));

  if new.etapa not in ('entrevista','contratado','descartado') then return new; end if;
  espera := case new.etapa when 'entrevista' then interval '10 minutes' when 'contratado' then interval '30 minutes' else interval '4 hours' end;
  if new.etapa = 'entrevista' then v_firma := coalesce(new.entrevista_at::text, ''); end if;

  insert into privado.avisos_candidato (tipo, ref_id, firma, listo_at) values (new.etapa, new.id, v_firma, now() + espera)
  on conflict (tipo, ref_id, firma) do update set cancelado = false, motivo = null, listo_at = excluded.listo_at
   where privado.avisos_candidato.enviado_at is null;

  if new.etapa = 'entrevista' and new.entrevista_at is not null and new.entrevista_at - interval '18 hours' > now() + interval '1 hour' then
    insert into privado.avisos_candidato (tipo, ref_id, firma, listo_at) values ('recordatorio', new.id, v_firma, new.entrevista_at - interval '18 hours')
    on conflict (tipo, ref_id, firma) do update set cancelado = false, motivo = null where privado.avisos_candidato.enviado_at is null;
  end if;
  return new;
end $f$;

drop trigger if exists aviso_candidato on public.aplicaciones;
create trigger aviso_candidato after update of etapa, entrevista_at on public.aplicaciones
  for each row execute function privado.encolar_aviso_aplicacion();

create or replace function privado.encolar_aviso_invitacion() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
begin
  insert into privado.avisos_candidato (tipo, ref_id, listo_at) values ('invitacion', new.id, now() + interval '5 minutes') on conflict do nothing;
  return new;
end $f$;
drop trigger if exists aviso_candidato on public.invitaciones;
create trigger aviso_candidato after insert on public.invitaciones for each row execute function privado.encolar_aviso_invitacion();

-- Avisos listos para enviar (valida la clave). Revisa que todo siga vigente; lo que no, lo cancela.
create or replace function public.avisos_pendientes(p_clave text, p_max int default 20)
returns table(id uuid, tipo text, correo text, nombre text, puesto text, empresa text, vacante_id uuid,
              entrevista_at timestamptz, entrevista_lugar text, mensaje text)
language plpgsql security definer set search_path to 'public' as $f$
begin
  if not exists (select 1 from privado.claves k where k.nombre = 'avisos' and k.valor = p_clave) then raise exception 'clave'; end if;

  -- Aplicaciones que ya no están en esa etapa / fecha, o sin correo posible → canceladas.
  update privado.avisos_candidato q set cancelado = true, motivo = 'ya_no_aplica'
   where q.enviado_at is null and not q.cancelado and q.listo_at <= now() and q.tipo <> 'invitacion'
     and not exists (select 1 from aplicaciones a where a.id = q.ref_id
                      and a.etapa = case when q.tipo = 'recordatorio' then 'entrevista' else q.tipo end
                      and (q.tipo not in ('entrevista','recordatorio') or coalesce(a.entrevista_at::text, '') = q.firma)
                      and (q.tipo <> 'recordatorio' or a.entrevista_at > now()));
  update privado.avisos_candidato q set cancelado = true, motivo = 'ya_no_aplica'
   where q.enviado_at is null and not q.cancelado and q.tipo = 'invitacion'
     and not exists (select 1 from invitaciones i join vacantes v on v.id = i.vacante_id where i.id = q.ref_id and v.estado = 'publicada' and coalesce(i.estado, 'enviada') not in ('rechazada','aceptada'));
  -- Avisos viejos (más de 3 días esperando) no se mandan: llegarían fuera de tiempo.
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
      a.entrevista_at, a.entrevista_lugar, null::text as mensaje
    from listos l join aplicaciones a on a.id = l.ref_id join vacantes v on v.id = a.vacante_id left join empresas e on e.id = v.empresa_id
    where l.tipo <> 'invitacion'
    union all
    select l.id, l.tipo, (select lower(u.email) from auth.users u where u.id = i.candidato_id),
      split_part(trim(coalesce(c.cv->>'nombre', '')), ' ', 1), v.titulo, coalesce(e.nombre, 'Una empresa'), v.id,
      null, null, i.mensaje
    from listos l join invitaciones i on i.id = l.ref_id join vacantes v on v.id = i.vacante_id
      left join empresas e on e.id = i.empresa_id left join candidatos c on c.user_id = i.candidato_id
    where l.tipo = 'invitacion'
  ), sin_correo as (
    update privado.avisos_candidato q set cancelado = true, motivo = 'sin_correo'
      from filas f where q.id = f.id and f.correo is null returning q.id
  )
  select f.id, f.tipo, f.correo, f.nombre, f.titulo, f.empresa, f.vacante_id, f.entrevista_at, f.entrevista_lugar, f.mensaje
    from filas f where f.correo is not null;
end $f$;

create or replace function public.avisos_marcar(p_clave text, p_ids uuid[])
returns integer language plpgsql security definer set search_path to 'public' as $f$
declare n int;
begin
  if not exists (select 1 from privado.claves k where k.nombre = 'avisos' and k.valor = p_clave) then raise exception 'clave'; end if;
  update privado.avisos_candidato set enviado_at = now() where id = any(p_ids) and enviado_at is null;
  get diagnostics n = row_count; return n;
end $f$;

revoke all on function public.avisos_pendientes(text, int) from public, authenticated;
revoke all on function public.avisos_marcar(text, uuid[]) from public, authenticated;
grant execute on function public.avisos_pendientes(text, int) to anon;
grant execute on function public.avisos_marcar(text, uuid[]) to anon;

-- Estado para el Centro de Mando (admin).
create or replace function public.avisos_resumen() returns json
language sql stable security definer set search_path to 'public' as $f$
  select case when public.has_role(auth.uid(), 'admin'::app_role) then json_build_object(
    'en_cola', (select count(*) from privado.avisos_candidato where enviado_at is null and not cancelado),
    'enviados_7d', (select count(*) from privado.avisos_candidato where enviado_at > now() - interval '7 days'),
    'sin_correo_7d', (select count(*) from privado.avisos_candidato where motivo = 'sin_correo' and creado > now() - interval '7 days')) end
$f$;
grant execute on function public.avisos_resumen() to authenticated;

-- Tarea: cada 10 minutos, de 7 a. m. a 9 p. m. hora RD (UTC-4 → 11:00–00:59 UTC).
select cron.unschedule(jobid) from cron.job where jobname = 'avisos-candidato';
select cron.schedule('avisos-candidato', '*/10 0,11-23 * * *', $c$
  select net.http_get(url := 'https://enlacelaboralrd.com/api/avisos-candidato?clave=' || (select valor from privado.claves where nombre = 'avisos'), timeout_milliseconds := 30000)
$c$);
