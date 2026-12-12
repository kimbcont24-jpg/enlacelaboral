-- Banco de Talento de Enlace Laboral (12 dic 2026).
-- Pedido de Kim: que cualquier persona (con o sin cuenta) se inscriba en un banco de elegibles para que
-- Enlace la recomiende a empresas. El consentimiento dice con claridad la finalidad: Enlace recomienda
-- perfiles a empresas verificadas, incluidas las que usan servicios de pago; el contacto solo se entrega
-- cuando la persona acepta una oportunidad concreta («doble sí»). Ley 172-13 y art. 198 del Código Penal.
-- No envía correos.

create table if not exists public.banco_elegibles (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  user_id uuid unique,
  nombre text not null check (length(nombre) between 2 and 120),
  correo text check (correo is null or correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  whatsapp text check (whatsapp is null or whatsapp ~ '^[0-9]{10,15}$'),
  provincia text not null,
  area text not null,
  puesto text not null check (length(puesto) between 2 and 120),
  nivel text,
  experiencia text check (experiencia in ('sin', 'menos1', '1a3', '3a5', 'mas5')),
  estudios text,
  habilidades text,
  disponibilidad text,
  modalidad text,
  movilidad boolean,
  resumen text,
  linkedin text,
  origen text,
  acepta_recomendacion boolean not null,
  acepta_alertas boolean not null default false,
  consentimiento_version text not null,
  consentimiento_at timestamptz not null default now(),
  estado text not null default 'activo' check (estado in ('activo', 'oculto', 'colocado')),
  ultimo_si timestamptz not null default now(),
  constraint contacto_requerido check (correo is not null or whatsapp is not null),
  constraint consentimiento_requerido check (acepta_recomendacion)
);
create unique index if not exists banco_elegibles_correo on public.banco_elegibles (lower(correo)) where correo is not null;
create unique index if not exists banco_elegibles_whatsapp on public.banco_elegibles (whatsapp) where whatsapp is not null;
create index if not exists banco_elegibles_busqueda on public.banco_elegibles (estado, area, provincia);

alter table public.banco_elegibles enable row level security;
revoke all on public.banco_elegibles from anon, authenticated;
grant select, update on public.banco_elegibles to authenticated;
drop policy if exists banco_elegibles_admin on public.banco_elegibles;
create policy banco_elegibles_admin on public.banco_elegibles for all to authenticated
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));

-- Inscribirse (con o sin cuenta). Si ya existe el correo o WhatsApp, se actualiza y renueva el sí.
create or replace function public.banco_inscribir(p jsonb)
returns text language plpgsql security definer set search_path to 'public' as $f$
declare
  v_correo text := nullif(lower(trim(p->>'correo')), '');
  v_wa text := nullif(regexp_replace(coalesce(p->>'whatsapp', ''), '\D', '', 'g'), '');
  v_uid uuid := auth.uid();
  v_id uuid; v_token text; recientes int;
begin
  if coalesce((p->>'acepta')::boolean, false) is not true then raise exception 'sin_consentimiento'; end if;
  if v_correo is null and v_wa is null then raise exception 'sin_contacto'; end if;
  if v_wa is not null and length(v_wa) = 10 then v_wa := '1' || v_wa; end if;
  if length(trim(coalesce(p->>'nombre', ''))) < 2 or length(trim(coalesce(p->>'puesto', ''))) < 2
     or coalesce(p->>'provincia', '') = '' or coalesce(p->>'area', '') = '' then raise exception 'faltan_datos'; end if;
  select count(*) into recientes from banco_elegibles where created_at > now() - interval '1 minute';
  if recientes > 30 then raise exception 'intenta_luego'; end if;

  -- Solo se actualiza una ficha propia: por la cuenta o por el enlace privado (token). Si el correo o el
  -- WhatsApp ya están inscritos por otra vía, no se toca ni se revela nada: se responde 'ya_inscrito'.
  select id, token into v_id, v_token from banco_elegibles
   where (v_uid is not null and user_id = v_uid)
      or (nullif(p->>'token', '') is not null and token = p->>'token')
   limit 1;
  if v_id is null and exists (select 1 from banco_elegibles
      where (v_correo is not null and lower(correo) = v_correo) or (v_wa is not null and whatsapp = v_wa)) then
    return 'ya_inscrito';
  end if;

  if v_id is null then
    insert into banco_elegibles (user_id, nombre, correo, whatsapp, provincia, area, puesto, nivel, experiencia, estudios,
      habilidades, disponibilidad, modalidad, movilidad, resumen, linkedin, origen, acepta_recomendacion, acepta_alertas, consentimiento_version)
    values (v_uid, left(trim(p->>'nombre'), 120), v_correo, v_wa, left(p->>'provincia', 60), left(p->>'area', 60), left(trim(p->>'puesto'), 120),
      nullif(left(p->>'nivel', 40), ''), nullif(p->>'experiencia', ''), nullif(left(p->>'estudios', 80), ''), nullif(left(trim(p->>'habilidades'), 400), ''),
      nullif(left(p->>'disponibilidad', 40), ''), nullif(left(p->>'modalidad', 40), ''), (p->>'movilidad')::boolean,
      nullif(left(trim(p->>'resumen'), 500), ''), nullif(left(trim(p->>'linkedin'), 200), ''), nullif(left(p->>'origen', 60), ''),
      true, coalesce((p->>'alertas')::boolean, false), left(coalesce(p->>'version', 'v1'), 20))
    returning token into v_token;
  else
    update banco_elegibles set
      user_id = coalesce(user_id, v_uid), nombre = left(trim(p->>'nombre'), 120), correo = coalesce(v_correo, correo), whatsapp = coalesce(v_wa, whatsapp),
      provincia = left(p->>'provincia', 60), area = left(p->>'area', 60), puesto = left(trim(p->>'puesto'), 120),
      nivel = nullif(left(p->>'nivel', 40), ''), experiencia = nullif(p->>'experiencia', ''), estudios = nullif(left(p->>'estudios', 80), ''),
      habilidades = nullif(left(trim(p->>'habilidades'), 400), ''), disponibilidad = nullif(left(p->>'disponibilidad', 40), ''),
      modalidad = nullif(left(p->>'modalidad', 40), ''), movilidad = (p->>'movilidad')::boolean,
      resumen = nullif(left(trim(p->>'resumen'), 500), ''), linkedin = nullif(left(trim(p->>'linkedin'), 200), ''),
      acepta_recomendacion = true, acepta_alertas = coalesce((p->>'alertas')::boolean, false),
      consentimiento_version = left(coalesce(p->>'version', 'v1'), 20), consentimiento_at = now(),
      estado = 'activo', ultimo_si = now(), updated_at = now()
    where id = v_id;
  end if;
  return v_token;
end $f$;
revoke all on function public.banco_inscribir(jsonb) from public;
grant execute on function public.banco_inscribir(jsonb) to anon, authenticated;

-- Ver mi inscripción (con el enlace privado o con la cuenta).
create or replace function public.banco_mio(p_token text default null)
returns table(nombre text, puesto text, area text, provincia text, estado text, acepta_alertas boolean, creado timestamptz, token text)
language sql stable security definer set search_path to 'public' as $f$
  select b.nombre, b.puesto, b.area, b.provincia, b.estado, b.acepta_alertas, b.created_at, b.token
  from banco_elegibles b
  where (p_token is not null and b.token = p_token) or (p_token is null and auth.uid() is not null and b.user_id = auth.uid())
  limit 1
$f$;
revoke all on function public.banco_mio(text) from public;
grant execute on function public.banco_mio(text) to anon, authenticated;

-- Salir del banco: 'ocultar' (pausa, se puede volver) o 'borrar' (elimina todo).
create or replace function public.banco_salir(p_token text, p_accion text)
returns boolean language plpgsql security definer set search_path to 'public' as $f$
declare n int;
begin
  if p_accion = 'borrar' then
    delete from banco_elegibles where (p_token is not null and token = p_token) or (p_token is null and auth.uid() is not null and user_id = auth.uid());
  elsif p_accion = 'ocultar' then
    update banco_elegibles set estado = 'oculto', updated_at = now() where (p_token is not null and token = p_token) or (p_token is null and auth.uid() is not null and user_id = auth.uid());
  elsif p_accion = 'activar' then
    update banco_elegibles set estado = 'activo', ultimo_si = now(), updated_at = now() where (p_token is not null and token = p_token) or (p_token is null and auth.uid() is not null and user_id = auth.uid());
  else return false; end if;
  get diagnostics n = row_count;
  return n > 0;
end $f$;
revoke all on function public.banco_salir(text, text) from public;
grant execute on function public.banco_salir(text, text) to anon, authenticated;

-- Contador público (para la página): cuántas personas forman parte (banco + perfiles visibles con cuenta).
create or replace function public.banco_total()
returns integer language sql stable security definer set search_path to 'public' as $f$
  select ((select count(*) from banco_elegibles where estado = 'activo')
        + (select count(*) from candidatos c where c.visible and not exists (select 1 from banco_elegibles b where b.user_id = c.user_id)))::int
$f$;
revoke all on function public.banco_total() from public;
grant execute on function public.banco_total() to anon, authenticated;

-- Caducidad: quien lleva 12 meses sin renovar su «sí» pasa a oculto (datos al día, nadie aparece disponible si ya no busca).
create or replace function public.banco_caducar()
returns integer language sql security definer set search_path to 'public' as $f$
  with x as (update banco_elegibles set estado = 'oculto', updated_at = now() where estado = 'activo' and ultimo_si < now() - interval '12 months' returning 1)
  select count(*)::int from x
$f$;
revoke all on function public.banco_caducar() from public, anon, authenticated;
do $$ begin
  perform cron.unschedule('banco-caducar') where exists (select 1 from cron.job where jobname = 'banco-caducar');
  perform cron.schedule('banco-caducar', '15 9 * * 1', 'select public.banco_caducar()');
exception when others then null; end $$;
