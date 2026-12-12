-- Banco de Talento potenciado (12 dic 2026).
-- Cierra el círculo empresa ↔ persona con «doble sí»:
-- 1) La empresa verificada busca en el banco (perfiles sin contacto, con coincidencia con su vacante) y pide uno.
-- 2) La persona ve la oportunidad en su enlace privado (o con su cuenta) y responde Sí / No con un toque.
-- 3) Si dice sí, su perfil y su contacto llegan solos a «Candidatos» de la empresa como una aplicación.
-- La administradora ve todas las solicitudes y puede avisar a la persona por WhatsApp con su enlace.
-- Las solicitudes comparten el límite gratis de 5 al mes con las invitaciones (sin límite con plan).

create table if not exists public.banco_solicitudes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  elegible_id uuid not null references public.banco_elegibles(id) on delete cascade,
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  owner_id uuid not null,
  vacante_id uuid not null references public.vacantes(id) on delete cascade,
  mensaje text,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aceptada', 'rechazada', 'vencida')),
  avisada_at timestamptz,
  respondida_at timestamptz,
  aplicacion_id uuid references public.aplicaciones(id) on delete set null,
  unique (elegible_id, vacante_id)
);
create index if not exists banco_solicitudes_owner on public.banco_solicitudes (owner_id, created_at desc);
create index if not exists banco_solicitudes_estado on public.banco_solicitudes (estado, created_at desc);

alter table public.banco_solicitudes enable row level security;
revoke all on public.banco_solicitudes from anon, authenticated;
grant select, update on public.banco_solicitudes to authenticated;
drop policy if exists banco_solicitudes_admin on public.banco_solicitudes;
create policy banco_solicitudes_admin on public.banco_solicitudes for all to authenticated
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
drop policy if exists banco_solicitudes_empresa on public.banco_solicitudes;
create policy banco_solicitudes_empresa on public.banco_solicitudes for select to authenticated using (owner_id = public.mi_dueno());

-- Quién es la ficha del que llama: por enlace privado o por su cuenta.
create or replace function public.banco_ficha_id(p_token text)
returns uuid language sql stable security definer set search_path to 'public' as $f$
  select id from banco_elegibles
  where (p_token is not null and p_token <> '' and token = p_token) or ((p_token is null or p_token = '') and auth.uid() is not null and user_id = auth.uid())
  limit 1
$f$;
revoke all on function public.banco_ficha_id(text) from public, anon, authenticated;

-- 1) Buscar en el banco (solo empresas verificadas). Sin contacto ni apellido. Con coincidencia si elige vacante.
create or replace function public.banco_buscar(p_q text default null, p_provincia text default null, p_area text default null, p_vacante uuid default null)
returns table(id uuid, nombre text, puesto text, area text, nivel text, provincia text, experiencia text, estudios text, habilidades text,
  disponibilidad text, modalidad text, movilidad boolean, resumen text, desde timestamptz, coincide int, solicitud text)
language plpgsql stable security definer set search_path to 'public' as $f$
#variable_conflict use_column
declare q text := lower(coalesce(trim(p_q), '')); d uuid := public.mi_dueno();
  con_vac boolean := false; v_area text; v_prov text; v_tit text;
begin
  if d is null then raise exception 'solo_empresas'; end if;
  if not public.empresa_verificada_mia() then raise exception 'sin_verificar'; end if;
  if p_vacante is not null then
    select x.area, x.provincia, lower(coalesce(x.titulo, '')) into v_area, v_prov, v_tit from vacantes x where x.id = p_vacante and x.owner_id = d;
    con_vac := found;
  end if;
  return query
  select b.id,
    split_part(trim(b.nombre), ' ', 1) || coalesce(' ' || left(nullif(split_part(trim(b.nombre), ' ', 2), ''), 1) || '.', ''),
    b.puesto, b.area, b.nivel, b.provincia, b.experiencia, b.estudios, b.habilidades, b.disponibilidad, b.modalidad, b.movilidad, b.resumen, b.created_at,
    case when not con_vac then null::int else (
        (case when b.area = v_area then 45 else 0 end)
      + (case when b.provincia = v_prov or coalesce(b.movilidad, false) or b.modalidad = 'Remoto' or coalesce(v_prov, '') ilike '%remoto%' then 25 else 0 end)
      + (case when exists (select 1 from unnest(string_to_array(regexp_replace(lower(b.puesto), '[^a-záéíóúñü ]', ' ', 'g'), ' ')) w where length(w) > 3 and v_tit like '%' || w || '%') then 30 else 0 end)
    )::int end,
    (select s.estado from banco_solicitudes s where s.elegible_id = b.id and s.owner_id = d order by s.created_at desc limit 1)
  from banco_elegibles b
  where b.estado = 'activo'
    and (p_area is null or p_area = '' or b.area = p_area)
    and (p_provincia is null or p_provincia = '' or b.provincia = p_provincia or coalesce(b.movilidad, false))
    and (q = '' or lower(b.puesto || ' ' || coalesce(b.habilidades, '') || ' ' || coalesce(b.resumen, '') || ' ' || b.area) like '%' || q || '%')
  order by 15 desc nulls last, b.ultimo_si desc
  limit 80;
end $f$;
revoke all on function public.banco_buscar(text, text, text, uuid) from public, anon;
grant execute on function public.banco_buscar(text, text, text, uuid) to authenticated;

-- 2) La empresa pide un perfil para una vacante suya publicada.
create or replace function public.banco_solicitar(p_elegible uuid, p_vacante uuid, p_mensaje text default null)
returns integer language plpgsql security definer set search_path to 'public' as $f$
declare e record; usadas int; pro boolean; d uuid := public.mi_dueno();
begin
  select * into e from empresas where owner_id = d limit 1;
  if e.id is null then raise exception 'solo_empresas'; end if;
  if not e.verificada then raise exception 'sin_verificar'; end if;
  if not exists (select 1 from banco_elegibles where id = p_elegible and estado = 'activo') then raise exception 'no_disponible'; end if;
  if not exists (select 1 from vacantes where id = p_vacante and owner_id = d and estado = 'publicada') then raise exception 'vacante_no_valida'; end if;
  pro := e.plan = 'empresa' and (e.plan_hasta is null or e.plan_hasta >= current_date);
  select (select count(*) from invitaciones where owner_id = d and created_at >= date_trunc('month', now()))
       + (select count(*) from banco_solicitudes where owner_id = d and created_at >= date_trunc('month', now())) into usadas;
  if not pro and usadas >= 5 then raise exception 'limite'; end if;
  insert into banco_solicitudes (elegible_id, empresa_id, owner_id, vacante_id, mensaje)
  values (p_elegible, e.id, d, p_vacante, nullif(left(trim(p_mensaje), 600), ''));
  return usadas + 1;
end $f$;
revoke all on function public.banco_solicitar(uuid, uuid, text) from public, anon;
grant execute on function public.banco_solicitar(uuid, uuid, text) to authenticated;

-- 3) La persona ve sus oportunidades (enlace privado o cuenta).
create or replace function public.banco_mis_solicitudes(p_token text default null)
returns table(id uuid, estado text, creada timestamptz, mensaje text, empresa text, verificada boolean, vacante_id uuid, titulo text,
  provincia text, modalidad text, salario_min integer, salario_max integer)
language sql stable security definer set search_path to 'public' as $f$
  select s.id, s.estado, s.created_at, s.mensaje, e.nombre, e.verificada, v.id, v.titulo, v.provincia, v.modalidad, v.salario_min, v.salario_max
  from banco_solicitudes s
  join empresas e on e.id = s.empresa_id
  join vacantes v on v.id = s.vacante_id
  where s.elegible_id = public.banco_ficha_id(p_token)
  order by (s.estado = 'pendiente') desc, s.created_at desc
  limit 30
$f$;
revoke all on function public.banco_mis_solicitudes(text) from public;
grant execute on function public.banco_mis_solicitudes(text) to anon, authenticated;

-- 4) La persona responde. Si dice sí, su perfil y contacto llegan a la empresa como aplicación.
create or replace function public.banco_responder(p_token text, p_solicitud uuid, p_acepta boolean)
returns text language plpgsql security definer set search_path to 'public' as $f$
declare s record; b record; ap uuid; perfil text;
begin
  select * into s from banco_solicitudes where id = p_solicitud and elegible_id = public.banco_ficha_id(p_token) and estado = 'pendiente';
  if s.id is null then return 'no_encontrada'; end if;
  if not p_acepta then
    update banco_solicitudes set estado = 'rechazada', respondida_at = now() where id = s.id;
    return 'rechazada';
  end if;
  if not exists (select 1 from vacantes where id = s.vacante_id and estado = 'publicada') then
    update banco_solicitudes set estado = 'vencida', respondida_at = now() where id = s.id;
    return 'vencida';
  end if;
  select * into b from banco_elegibles where id = s.elegible_id;
  perfil := concat_ws(E'\n',
    'Aceptó tu solicitud desde el Banco de Talento de Enlace Laboral.', '',
    'Busca: ' || b.puesto || ' (' || b.area || coalesce(' · ' || b.nivel, '') || ')',
    'Vive en: ' || b.provincia || case when b.movilidad then ' · puede trabajar en otra provincia' else '' end,
    'Experiencia: ' || case b.experiencia when 'sin' then 'Sin experiencia' when 'menos1' then 'Menos de 1 año' when '1a3' then 'De 1 a 3 años' when '3a5' then 'De 3 a 5 años' when 'mas5' then 'Más de 5 años' end,
    'Estudios: ' || b.estudios, 'Habilidades: ' || b.habilidades, 'Disponibilidad: ' || b.disponibilidad, 'Modalidad: ' || b.modalidad,
    'LinkedIn: ' || b.linkedin,
    case when b.correo is not null and b.whatsapp is not null then 'Correo: ' || b.correo end,
    case when b.resumen is not null then E'\n' || b.resumen end);
  insert into aplicaciones (vacante_id, nombre, contacto, mensaje, candidato_id, correo_aviso)
  values (s.vacante_id, b.nombre, coalesce(b.whatsapp, b.correo), left(perfil, 12000), b.user_id, b.correo)
  returning id into ap;
  update banco_solicitudes set estado = 'aceptada', respondida_at = now(), aplicacion_id = ap where id = s.id;
  update banco_elegibles set ultimo_si = now() where id = b.id;
  return 'aceptada';
end $f$;
revoke all on function public.banco_responder(text, uuid, boolean) from public;
grant execute on function public.banco_responder(text, uuid, boolean) to anon, authenticated;

-- 5) Solicitudes sin respuesta en 10 días se vencen (la empresa no espera para siempre).
create or replace function public.banco_vencer_solicitudes()
returns integer language sql security definer set search_path to 'public' as $f$
  with x as (update banco_solicitudes set estado = 'vencida' where estado = 'pendiente' and created_at < now() - interval '10 days' returning 1)
  select count(*)::int from x
$f$;
revoke all on function public.banco_vencer_solicitudes() from public, anon, authenticated;
do $$ begin
  perform cron.unschedule('banco-vencer-solicitudes') where exists (select 1 from cron.job where jobname = 'banco-vencer-solicitudes');
  perform cron.schedule('banco-vencer-solicitudes', '25 10 * * *', 'select public.banco_vencer_solicitudes()');
exception when others then null; end $$;

-- 6) Lo que la página pública muestra del banco: total y áreas con más gente (sin datos personales).
create or replace function public.banco_resumen()
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object(
    'total', public.banco_total(),
    'conectados', (select count(*) from banco_solicitudes where estado = 'aceptada'),
    'areas', coalesce((select jsonb_agg(x) from (select area, count(*) n from banco_elegibles where estado = 'activo' group by area order by 2 desc limit 6) x), '[]'::jsonb))
$f$;
revoke all on function public.banco_resumen() from public;
grant execute on function public.banco_resumen() to anon, authenticated;

-- 7) Las invitaciones a perfiles con CV comparten el mismo límite gratis (5 al mes entre ambas).
create or replace function public.invitar_candidato(p_candidato uuid, p_vacante uuid, p_mensaje text default null)
returns integer language plpgsql security definer set search_path to 'public' as $function$
declare e record; usadas int; pro boolean; d uuid := public.mi_dueno();
begin
  select * into e from empresas where owner_id = d limit 1;
  if e.id is null then raise exception 'solo_empresas'; end if;
  if not e.verificada then raise exception 'sin_verificar'; end if;
  if not exists (select 1 from candidatos where user_id = p_candidato and visible) then raise exception 'no_visible'; end if;
  if not exists (select 1 from vacantes where id = p_vacante and owner_id = d and estado = 'publicada') then raise exception 'vacante_no_valida'; end if;
  pro := e.plan = 'empresa' and (e.plan_hasta is null or e.plan_hasta >= current_date);
  select (select count(*) from invitaciones where owner_id = d and created_at >= date_trunc('month', now()))
       + (select count(*) from banco_solicitudes where owner_id = d and created_at >= date_trunc('month', now())) into usadas;
  if not pro and usadas >= 5 then raise exception 'limite'; end if;
  insert into invitaciones (empresa_id, owner_id, candidato_id, vacante_id, mensaje) values (e.id, d, p_candidato, p_vacante, nullif(left(trim(p_mensaje), 600), ''));
  return usadas + 1;
end $function$;
