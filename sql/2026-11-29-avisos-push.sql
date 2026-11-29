-- Avisos en el teléfono (Web Push), sin correo y gratis (29 nov 2026).
-- La persona toca «Avísame en este teléfono»: guardamos su suscripción unida a su cuenta y/o a sus aplicaciones
-- (por id, que solo conoce quien aplicó). Los mismos avisos de la cola salen también por notificación.

create table if not exists privado.suscripciones_push (
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  user_id uuid,
  aplicaciones uuid[] not null default '{}',
  creado timestamptz not null default now(),
  usado timestamptz
);
create index if not exists suscripciones_push_user on privado.suscripciones_push (user_id) where user_id is not null;
create index if not exists suscripciones_push_apl on privado.suscripciones_push using gin (aplicaciones);
revoke all on privado.suscripciones_push from public, anon, authenticated;

create or replace function public.guardar_push(p_endpoint text, p_p256dh text, p_auth text, p_aplicaciones uuid[] default '{}')
returns boolean language plpgsql security definer set search_path to 'public' as $f$
declare ids uuid[];
begin
  if p_endpoint !~ '^https://' or length(p_endpoint) > 800 or length(p_p256dh) > 200 or length(p_auth) > 100 then raise exception 'datos'; end if;
  select coalesce(array_agg(a.id), '{}') into ids from aplicaciones a where a.id = any((coalesce(p_aplicaciones, '{}'::uuid[]))[1:50]) and a.created_at > now() - interval '90 days';
  insert into privado.suscripciones_push (endpoint, p256dh, auth, user_id, aplicaciones)
  values (p_endpoint, p_p256dh, p_auth, auth.uid(), ids)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth,
    user_id = coalesce(auth.uid(), privado.suscripciones_push.user_id),
    aplicaciones = (select coalesce(array_agg(distinct x), '{}') from unnest(privado.suscripciones_push.aplicaciones || excluded.aplicaciones) x);
  return true;
end $f$;
grant execute on function public.guardar_push(text, text, text, uuid[]) to anon, authenticated;

create or replace function public.quitar_push(p_endpoint text) returns boolean
language sql security definer set search_path to 'public' as $f$
  delete from privado.suscripciones_push where endpoint = p_endpoint returning true
$f$;
grant execute on function public.quitar_push(text) to anon, authenticated;

-- El servidor borra las suscripciones que el teléfono ya no acepta (404/410).
create or replace function public.push_vencidas(p_clave text, p_endpoints text[]) returns integer
language plpgsql security definer set search_path to 'public' as $f$
declare n int;
begin
  if not exists (select 1 from privado.claves k where k.nombre = 'avisos' and k.valor = p_clave) then raise exception 'clave'; end if;
  delete from privado.suscripciones_push where endpoint = any(p_endpoints);
  get diagnostics n = row_count; return n;
end $f$;
revoke all on function public.push_vencidas(text, text[]) from public, authenticated;
grant execute on function public.push_vencidas(text, text[]) to anon;

drop function if exists public.avisos_pendientes(text, int);
create function public.avisos_pendientes(p_clave text, p_max int default 20)
returns table(id uuid, tipo text, correo text, nombre text, puesto text, empresa text, vacante_id uuid,
              entrevista_at timestamptz, entrevista_lugar text, mensaje text, datos jsonb, push jsonb)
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
      a.entrevista_at, a.entrevista_lugar, null::text as mensaje, null::jsonb as datos, a.candidato_id as uid, a.id as apl
    from listos l join aplicaciones a on a.id = l.ref_id join vacantes v on v.id = a.vacante_id left join empresas e on e.id = v.empresa_id
    where l.tipo not in ('invitacion','cv')
    union all
    select l.id, l.tipo, (select lower(u.email) from auth.users u where u.id = i.candidato_id),
      split_part(trim(coalesce(c.cv->>'nombre', '')), ' ', 1), v.titulo, coalesce(e.nombre, 'Una empresa'), v.id,
      null, null, i.mensaje, null, i.candidato_id, null::uuid
    from listos l join invitaciones i on i.id = l.ref_id join vacantes v on v.id = i.vacante_id
      left join empresas e on e.id = i.empresa_id left join candidatos c on c.user_id = i.candidato_id
    where l.tipo = 'invitacion'
    union all
    select l.id, l.tipo, (select lower(u.email) from auth.users u where u.id = c.user_id),
      split_part(trim(coalesce(c.cv->>'nombre', '')), ' ', 1), coalesce(c.cv->>'puesto', ''), '', null::uuid,
      null, null, null,
      jsonb_build_object('faltan', to_jsonb(privado.cv_faltan(c.cv)), 'segundo', l.firma = '2'), c.user_id, null::uuid
    from listos l join candidatos c on c.user_id = l.ref_id
    where l.tipo = 'cv'
  ), con_push as (
    select f.*, (select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
                   from privado.suscripciones_push s
                  where (f.uid is not null and s.user_id = f.uid) or (f.apl is not null and f.apl = any(s.aplicaciones))) as push
      from filas f
  ), sin_canal as (
    update privado.avisos_candidato q set cancelado = true, motivo = 'sin_correo'
      from con_push f where q.id = f.id and f.correo is null and f.push is null returning q.id
  )
  select f.id, f.tipo, f.correo, f.nombre, f.titulo, f.empresa, f.vacante_id, f.entrevista_at, f.entrevista_lugar, f.mensaje, f.datos, f.push
    from con_push f where f.correo is not null or f.push is not null;
end $f$;
revoke all on function public.avisos_pendientes(text, int) from public, authenticated;
grant execute on function public.avisos_pendientes(text, int) to anon;

