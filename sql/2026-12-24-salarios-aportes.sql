-- Salarios: «Aporta tu sueldo» (anónimo) y lista de espera de empresas. 23 dic 2026.
-- Solo agrega cosas nuevas; no toca ninguna tabla que ya exista. Se puede correr dos veces.
-- Reglas:
--  · Nunca se pide la empresa ni el nombre. El id del navegador no se guarda: solo una huella con una clave secreta, para que
--    cada navegador cuente una vez y la persona pueda borrar su aporte. No se puede unir con las encuestas ni con otras tablas.
--  · Se guarda el mes, no la fecha ni la hora. El monto se redondea a RD$500.
--  · Un área solo muestra cifra con 10 aportes o más. Nadie, ni la administradora, ve aportes uno por uno.
--  · Se borran a los 18 meses.

create table if not exists privado.salario_sal (id boolean primary key default true check (id), sal text not null);
insert into privado.salario_sal (sal) values (gen_random_uuid()::text || gen_random_uuid()::text) on conflict (id) do nothing;
revoke all on privado.salario_sal from public, anon, authenticated;

create table if not exists public.salario_aportes (
  huella text primary key,
  area text not null,
  puesto text,
  provincia text,
  experiencia text,
  monto integer not null check (monto between 8000 and 600000),
  mes date not null default date_trunc('month', now() at time zone 'America/Santo_Domingo')::date
);
alter table public.salario_aportes enable row level security;
revoke all on public.salario_aportes from public, anon, authenticated;

-- Freno: cuántos aportes nuevos entran por día (sin decir de quién).
create table if not exists privado.salario_freno (dia date primary key, n integer not null default 0);
revoke all on privado.salario_freno from public, anon, authenticated;

create table if not exists public.salario_lista (
  id uuid primary key default gen_random_uuid(),
  empresa text not null,
  nombre text not null,
  correo text not null,
  puesto text,
  acepto_en timestamptz not null default now()
);
create unique index if not exists salario_lista_correo on public.salario_lista (lower(correo));
alter table public.salario_lista enable row level security;
revoke all on public.salario_lista from public, anon, authenticated;

create or replace function privado.salario_huella(p_anon text) returns text
language sql stable security definer set search_path to '' as $f$
  select encode(sha256(convert_to(p_anon || (select sal from privado.salario_sal), 'UTF8')), 'hex')
$f$;
revoke all on function privado.salario_huella(text) from public, anon, authenticated;

create or replace function public.salario_aportar(p_anon text, p_area text, p_puesto text, p_provincia text, p_experiencia text, p_monto integer, p_acepta boolean)
returns jsonb language plpgsql volatile security definer set search_path to '' as $f$
declare
  hoy date := (now() at time zone 'America/Santo_Domingo')::date;
  h text; pu text := nullif(left(trim(regexp_replace(coalesce(p_puesto, ''), '\s+', ' ', 'g')), 60), '');
  hoy_n int;
begin
  if p_anon is null or p_anon !~ '^[a-z0-9]{16,40}$' then return jsonb_build_object('ok', false, 'motivo', 'navegador'); end if;
  if p_acepta is not true then return jsonb_build_object('ok', false, 'motivo', 'permiso'); end if;
  if not exists (select 1 from public.vacantes where area = p_area) then return jsonb_build_object('ok', false, 'motivo', 'area'); end if;
  if p_monto is null or p_monto < 8000 or p_monto > 600000 then return jsonb_build_object('ok', false, 'motivo', 'monto'); end if;
  if pu is not null and (pu ~ '@' or pu ~ '[0-9]{4,}' or pu ~* '(https?:|www\.)') then return jsonb_build_object('ok', false, 'motivo', 'datos'); end if;
  h := privado.salario_huella(p_anon);
  if not exists (select 1 from public.salario_aportes where huella = h) then
    insert into privado.salario_freno as f (dia, n) values (hoy, 1) on conflict (dia) do update set n = f.n + 1 returning n into hoy_n;
    if hoy_n > 400 then return jsonb_build_object('ok', false, 'motivo', 'limite'); end if;
  end if;
  insert into public.salario_aportes (huella, area, puesto, provincia, experiencia, monto)
  values (h, p_area, pu, nullif(left(trim(coalesce(p_provincia, '')), 40), ''), nullif(left(trim(coalesce(p_experiencia, '')), 30), ''), greatest(8000, (round(p_monto / 500.0) * 500)::int))
  on conflict (huella) do update set area = excluded.area, puesto = excluded.puesto, provincia = excluded.provincia,
    experiencia = excluded.experiencia, monto = excluded.monto, mes = excluded.mes;
  return jsonb_build_object('ok', true);
end $f$;

create or replace function public.salario_aporte_borrar(p_anon text) returns boolean
language plpgsql volatile security definer set search_path to '' as $f$
begin
  if p_anon is null or p_anon !~ '^[a-z0-9]{16,40}$' then return false; end if;
  delete from public.salario_aportes where huella = privado.salario_huella(p_anon);
  return true;
end $f$;

-- Lo único público: por área, cuántos van; la cifra solo desde 10, redondeada, y la cantidad de 5 en 5.
create or replace function public.salario_aportes_publico() returns jsonb
language sql stable security definer set search_path to '' as $f$
  with a as (
    select area, count(*)::int n, percentile_cont(0.5) within group (order by monto) med
    from public.salario_aportes where mes > (now() - interval '18 months')::date group by area
  )
  select jsonb_build_object('minimo', 10, 'total', coalesce((select sum(n) from a), 0),
    'areas', coalesce((select jsonb_agg(jsonb_build_object('area', area,
      'n', case when n >= 10 then n / 5 * 5 else n end,
      'mediana', case when n >= 10 then round(med / 500) * 500 end) order by n desc, area) from a), '[]'::jsonb))
$f$;

create or replace function public.salario_lista_apuntar(p_empresa text, p_nombre text, p_correo text, p_puesto text, p_acepta boolean)
returns jsonb language plpgsql volatile security definer set search_path to '' as $f$
declare e text := left(trim(coalesce(p_empresa, '')), 90); no text := left(trim(coalesce(p_nombre, '')), 70);
  c text := lower(left(trim(coalesce(p_correo, '')), 120)); pu text := nullif(left(trim(coalesce(p_puesto, '')), 70), '');
begin
  if p_acepta is not true then return jsonb_build_object('ok', false, 'motivo', 'permiso'); end if;
  if length(e) < 2 or length(no) < 2 then return jsonb_build_object('ok', false, 'motivo', 'faltan'); end if;
  if c !~ '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' then return jsonb_build_object('ok', false, 'motivo', 'correo'); end if;
  if privado.es_sisalril(e) or privado.es_sisalril(c) or privado.es_sisalril(no) then return jsonb_build_object('ok', false, 'motivo', 'conexion'); end if;
  if (select count(*) from public.salario_lista where acepto_en > now() - interval '1 day') >= 100 then return jsonb_build_object('ok', false, 'motivo', 'limite'); end if;
  -- Si el correo ya estaba, se responde igual: así nadie puede averiguar quién está en la lista.
  insert into public.salario_lista (empresa, nombre, correo, puesto) values (e, no, c, pu) on conflict (lower(correo)) do nothing;
  return jsonb_build_object('ok', true);
end $f$;

-- Panel: cantidades por área (nunca montos sueltos) y empresas en la lista.
create or replace function public.salario_panel() returns jsonb
language plpgsql stable security definer set search_path to '' as $f$
begin
  if not coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) then raise exception 'no autorizado'; end if;
  return public.salario_aportes_publico() || jsonb_build_object(
    'este_mes', (select count(*) from public.salario_aportes where mes = date_trunc('month', now() at time zone 'America/Santo_Domingo')::date),
    'lista', coalesce((select jsonb_agg(to_jsonb(l) order by l.acepto_en desc) from public.salario_lista l), '[]'::jsonb));
end $f$;
create or replace function public.salario_lista_quitar(p_id uuid) returns void
language plpgsql volatile security definer set search_path to '' as $f$
begin
  if not coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) then raise exception 'no autorizado'; end if;
  delete from public.salario_lista where id = p_id;
end $f$;

revoke all on function public.salario_aportar(text, text, text, text, text, integer, boolean), public.salario_aporte_borrar(text), public.salario_aportes_publico(),
  public.salario_lista_apuntar(text, text, text, text, boolean), public.salario_panel(), public.salario_lista_quitar(uuid) from public, anon, authenticated;
grant execute on function public.salario_aportar(text, text, text, text, text, integer, boolean), public.salario_aporte_borrar(text), public.salario_aportes_publico(),
  public.salario_lista_apuntar(text, text, text, text, boolean) to anon, authenticated;
grant execute on function public.salario_panel(), public.salario_lista_quitar(uuid) to authenticated;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'limpiar-salarios';
    perform cron.schedule('limpiar-salarios', '41 9 1 * *', $c$ delete from public.salario_aportes where mes <= (now() - interval '18 months')::date; delete from public.salario_lista where acepto_en < now() - interval '24 months'; delete from privado.salario_freno where dia < current_date - 7 $c$);
  end if;
end $$;
