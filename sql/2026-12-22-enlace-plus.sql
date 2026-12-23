-- Enlace Plus · plan opcional para candidatos (22 dic 2026).
-- Nace APAGADO: ventas_activas y correos_activos están en false hasta que Kim los encienda en el panel.
-- Aplicar a vacantes, las alertas y el CV siguen siendo gratis. Aquí se paga por la selección, los mensajes y el kit.

create table if not exists public.plus_config (
  id int primary key default 1 check (id = 1),
  ventas_activas boolean not null default false,
  correos_activos boolean not null default false,
  por_entrega int not null default 5 check (por_entrega between 3 and 10),
  horas_provisional int not null default 24 check (horas_provisional between 0 and 72),   -- acceso mientras se confirma una transferencia
  tope_diario int not null default 60 check (tope_diario between 1 and 200),              -- correos al día
  dias_garantia int not null default 7 check (dias_garantia between 7 and 60),            -- días hábiles (Ley 358-05, art. 62, letra g)
  tasa_usd numeric(6,2) not null default 62 check (tasa_usd between 30 and 200),          -- PayPal no cobra en pesos
  datos_pago text not null default '' check (length(datos_pago) <= 600),
  enlaces jsonb not null default '{}'::jsonb);                                            -- enlaces de pago con tarjeta, uno por plan
insert into public.plus_config (id) values (1) on conflict do nothing;

create table if not exists public.plus_planes (
  id text primary key check (id in ('kit', 'mes', 'trimestre')),
  nombre text not null, precio int not null check (precio between 50 and 10000),
  dias int not null check (dias between 7 and 366), entregas int check (entregas between 1 and 60),  -- null = una por semana
  orden int not null, activo boolean not null default true);
insert into public.plus_planes (id, nombre, precio, dias, entregas, orden) values
  ('kit', 'Kit una vez', 199, 30, 1, 1), ('mes', 'Plus 30 días', 299, 30, null, 2), ('trimestre', 'Plus 90 días', 599, 90, null, 3) on conflict (id) do nothing;

create table if not exists public.plus_miembros (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  token text not null unique default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  nombre text not null check (length(nombre) between 2 and 120),
  correo text not null check (length(correo) <= 160), whatsapp text not null check (length(whatsapp) <= 30),
  cv jsonb not null check (pg_column_size(cv) <= 60000), prefs jsonb not null default '{}'::jsonb check (pg_column_size(prefs) <= 8000),
  tareas jsonb not null default '{}'::jsonb check (pg_column_size(tareas) <= 4000),
  estado text not null default 'espera' check (estado in ('espera', 'activo', 'pausado', 'vencido')),
  plan text references public.plus_planes(id), provisional boolean not null default false, uso_provisional boolean not null default false,
  desde timestamptz, vence timestamptz, pausado_at timestamptz,
  entregas_restantes int, entrega int not null default 0, proxima_entrega timestamptz, ultima_entrega timestamptz,
  empleo_at timestamptz, baja_correos boolean not null default false, visto_at timestamptz,
  devolver_at timestamptz, origen text check (length(origen) <= 60));
create unique index if not exists plus_miembros_correo on public.plus_miembros (lower(correo));
create index if not exists plus_miembros_turno on public.plus_miembros (estado, proxima_entrega);

create table if not exists public.plus_pedidos (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  codigo text not null unique, miembro_id uuid references public.plus_miembros(id) on delete set null,   -- si la persona borra sus datos, queda el cobro sin su nombre
  plan text not null references public.plus_planes(id), precio int not null,
  estado text not null default 'espera' check (estado in ('espera', 'reportado', 'pagado', 'anulado', 'reembolsado')),
  metodo text check (length(metodo) <= 20), referencia text check (length(referencia) <= 80), monto numeric(10,2), moneda text not null default 'DOP',
  reportado_at timestamptz, pagado_at timestamptz, cerrado_at timestamptz, por text, version_terminos text not null default 'plus-v1-2026-12-22');
create index if not exists plus_pedidos_estado on public.plus_pedidos (estado, created_at desc);

-- Códigos: activan un plan sin que la persona pague. Sirven para probar con gente de confianza y para que una empresa
-- (por ejemplo, al desvincular personal), una universidad o un familiar lo regale.
create table if not exists public.plus_codigos (
  codigo text primary key check (codigo ~ '^[A-Z0-9][A-Z0-9-]{3,23}$'), created_at timestamptz not null default now(),
  plan text not null references public.plus_planes(id), usos int not null default 1 check (usos between 1 and 2000), usados int not null default 0,
  vence timestamptz, para text not null default '' check (length(para) <= 120),
  monto int not null default 0 check (monto between 0 and 5000000),   -- lo que pagó por el grupo quien lo regala
  activo boolean not null default true);
alter table public.plus_pedidos add column if not exists cupon text;

create table if not exists public.plus_vacantes (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  miembro_id uuid not null references public.plus_miembros(id) on delete cascade,
  vacante_id uuid not null references public.vacantes(id) on delete cascade,
  entrega int not null, pct int not null check (pct between 0 and 100), porque jsonb not null default '[]'::jsonb,
  estado text not null default 'nueva' check (estado in ('nueva', 'enviada', 'seguimiento', 'entrevista', 'contratado', 'no_va')),
  estado_at timestamptz, enviada_at timestamptz, nota text check (length(nota) <= 500),
  unique (miembro_id, vacante_id));

create table if not exists public.plus_correos (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  tipo text not null check (tipo in ('pedido', 'recordatorio', 'activado', 'seleccion', 'sin_vacantes', 'vence', 'acceso', 'devuelto')),
  miembro_id uuid not null references public.plus_miembros(id) on delete cascade,
  pedido_id uuid references public.plus_pedidos(id) on delete cascade, entrega int,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'enviando', 'enviado', 'error', 'omitido')),
  intentos int not null default 0, tomado_at timestamptz, enviado_at timestamptz);
create unique index if not exists plus_correos_unico on public.plus_correos (tipo, miembro_id, coalesce(pedido_id, '00000000-0000-0000-0000-000000000000'::uuid), coalesce(entrega, 0)) where tipo <> 'acceso';
create index if not exists plus_correos_estado on public.plus_correos (estado, created_at);

-- Solo la administradora ve estas tablas. El público entra por funciones que piden el enlace personal.
alter table public.plus_config enable row level security;   alter table public.plus_planes enable row level security;
alter table public.plus_miembros enable row level security; alter table public.plus_pedidos enable row level security;
alter table public.plus_vacantes enable row level security; alter table public.plus_correos enable row level security;
alter table public.plus_codigos enable row level security;
revoke all on public.plus_config, public.plus_planes, public.plus_miembros, public.plus_pedidos, public.plus_vacantes, public.plus_correos, public.plus_codigos from anon, authenticated;
grant select, update on public.plus_config, public.plus_planes to authenticated;
grant select, insert, update on public.plus_codigos to authenticated;
grant select on public.plus_miembros, public.plus_pedidos, public.plus_vacantes, public.plus_correos to authenticated;
do $$ declare t text; begin
  foreach t in array array['plus_config', 'plus_planes', 'plus_miembros', 'plus_pedidos', 'plus_vacantes', 'plus_correos', 'plus_codigos'] loop
    execute format('drop policy if exists %I on public.%I', t || '_admin', t);
    execute format('create policy %I on public.%I for all to authenticated using (has_role(auth.uid(), ''admin''::app_role)) with check (has_role(auth.uid(), ''admin''::app_role))', t || '_admin', t);
  end loop;
end $$;

insert into privado.claves (nombre, valor) values ('plus', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict (nombre) do nothing;

create or replace trigger tr_a_sisalril before insert or update on public.plus_miembros for each row execute function privado.bloquear_sisalril_fila('todo');

-- ───────── Piezas internas ─────────

create or replace function privado.plus_aviso(p_titulo text, p_cuerpo text) returns void
language sql security definer set search_path to 'public' as $f$
  insert into privado.avisos_equipo (titulo, cuerpo, url, etiqueta) values (left(p_titulo, 80), left(p_cuerpo, 160), '/admin', 'plus') $f$;

create or replace function privado.plus_encolar(p_tipo text, p_miembro uuid, p_pedido uuid default null, p_entrega int default null) returns void
language sql security definer set search_path to 'public' as $f$
  insert into plus_correos (tipo, miembro_id, pedido_id, entrega)
  select p_tipo, m.id, p_pedido, p_entrega from plus_miembros m where m.id = p_miembro and (not m.baja_correos or p_tipo in ('pedido', 'activado', 'acceso', 'devuelto'))
  on conflict do nothing $f$;

-- Llama a la ronda del sitio. Sale apenas se confirma la operación, así la primera selección y los correos urgentes no esperan al reloj.
create or replace function privado.plus_llamar() returns void
language sql security definer set search_path to 'public' as $f$
  select net.http_get(url := 'https://enlacelaboralrd.com/api/plus-ronda?clave=' || (select valor from privado.claves where nombre = 'plus'), timeout_milliseconds := 55000) $f$;
-- Horario para lo que no es urgente (selección semanal, recordatorios): de 6 a. m. a 10 p. m.
create or replace function privado.plus_de_dia() returns boolean
language sql stable set search_path to 'public' as $f$ select extract(hour from now() at time zone 'America/Santo_Domingo') between 6 and 21 $f$;

create or replace function privado.plus_clave_ok(p_clave text) returns void
language plpgsql security definer set search_path to 'public' as $f$
begin
  if p_clave is null or not exists (select 1 from privado.claves where nombre = 'plus' and valor = p_clave) then raise exception 'clave' using errcode = '42501'; end if;
end $f$;

-- Activa un pedido pagado. Si ya tenía días, los nuevos se suman al final. Si tuvo acceso provisional, el plan cuenta desde que empezó.
create or replace function privado.plus_activar(p_pedido uuid, p_metodo text, p_ref text, p_monto numeric, p_moneda text, p_por text) returns boolean
language plpgsql security definer set search_path to 'public' as $f$
declare o plus_pedidos; m plus_miembros; pl plus_planes; inicio timestamptz;
begin
  select * into o from plus_pedidos where id = p_pedido for update;
  if o.id is null or o.estado in ('pagado', 'reembolsado') then return false; end if;
  select * into m from plus_miembros where id = o.miembro_id for update;
  if m.id is null then return false; end if;
  select * into pl from plus_planes where id = o.plan;
  update plus_pedidos set estado = 'pagado', pagado_at = now(), metodo = coalesce(p_metodo, metodo), referencia = coalesce(nullif(p_ref, ''), referencia), monto = coalesce(p_monto, monto, precio), moneda = coalesce(p_moneda, moneda), por = p_por where id = o.id;
  inicio := case when m.provisional then coalesce(m.desde, now()) when m.vence > now() then m.vence else now() end;
  update plus_miembros set
    estado = 'activo', plan = o.plan, provisional = false, pausado_at = null, empleo_at = null, devolver_at = null,
    desde = case when m.provisional or m.vence > now() then coalesce(m.desde, now()) else now() end,
    vence = inicio + make_interval(days => pl.dias),
    entregas_restantes = case when pl.entregas is null then null when m.provisional then coalesce(m.entregas_restantes, 0) else coalesce(case when m.vence > now() then m.entregas_restantes end, 0) + pl.entregas end,
    proxima_entrega = case when m.provisional or (m.vence > now() and m.proxima_entrega is not null) then m.proxima_entrega else now() end
  where id = m.id;
  perform privado.plus_encolar('activado', m.id, o.id);
  perform privado.plus_llamar();
  return true;
end $f$;

-- ───────── Lo que usa la página (público) ─────────

create or replace function public.plus_info() returns jsonb
language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object('ventas', c.ventas_activas, 'garantia', c.dias_garantia, 'por_entrega', c.por_entrega, 'tasa', c.tasa_usd, 'provisional', c.horas_provisional,
    'enlaces', c.enlaces, 'transferencia', c.datos_pago <> '',
    'planes', (select jsonb_agg(jsonb_build_object('id', p.id, 'nombre', p.nombre, 'precio', p.precio, 'dias', p.dias, 'entregas', p.entregas) order by p.orden) from plus_planes p where p.activo))
  from plus_config c where c.id = 1 $f$;

create or replace function public.plus_pedir(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public', 'extensions' as $f$
declare c plus_config; pl plus_planes; m plus_miembros; v_correo text := lower(trim(coalesce(p->>'correo', ''))); v_tel text := regexp_replace(coalesce(p->>'whatsapp', ''), '\D', '', 'g');
  cu plus_codigos; v_cup text := upper(trim(coalesce(p->>'cupon', '')));
  v_cod text; v_id uuid; v_nuevo boolean := false; letras text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; b bytea;
begin
  select * into c from plus_config where id = 1;
  if v_cup <> '' then
    select * into cu from plus_codigos where codigo = v_cup for update;
    if cu.codigo is null or not cu.activo or cu.usados >= cu.usos or cu.vence < now() then raise exception 'cupon'; end if;
    if exists (select 1 from plus_pedidos o join plus_miembros x on x.id = o.miembro_id where lower(x.correo) = v_correo and o.cupon = v_cup and o.estado = 'pagado') then raise exception 'usado'; end if;
  end if;
  -- Con un código se puede entrar aunque las ventas estén cerradas: así se hace la prueba antes de cobrar.
  if not c.ventas_activas and cu.codigo is null and not has_role(auth.uid(), 'admin'::app_role) then raise exception 'plus_cerrado'; end if;
  select * into pl from plus_planes where id = coalesce(cu.plan, p->>'plan') and (activo or cu.codigo is not null);
  if pl.id is null then raise exception 'plan'; end if;
  if v_correo !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' or length(v_correo) > 160 then raise exception 'correo'; end if;
  if length(v_tel) not between 10 and 15 then raise exception 'whatsapp'; end if;
  if length(trim(coalesce(p->>'nombre', ''))) not between 2 and 120 then raise exception 'nombre'; end if;
  if (p->>'acepto') is distinct from 'true' then raise exception 'acepto'; end if;
  if jsonb_typeof(p->'cv') is distinct from 'object' or length(trim(coalesce(p->'cv'->>'puesto', ''))) < 3 then raise exception 'cv'; end if;
  if (select count(*) from plus_pedidos where created_at > now() - interval '1 hour') >= 150 then raise exception 'limite'; end if;
  select * into m from plus_miembros where lower(correo) = v_correo for update;
  if m.id is not null and (select count(*) from plus_pedidos where miembro_id = m.id and created_at > now() - interval '24 hours') >= 5 then raise exception 'limite'; end if;
  if m.id is null then
    insert into plus_miembros (nombre, correo, whatsapp, cv, prefs, origen)
      values (trim(p->>'nombre'), v_correo, v_tel, p->'cv', coalesce(p->'prefs', '{}'::jsonb), left(p->>'origen', 60)) returning * into m;
    v_nuevo := true;
  elsif m.estado = 'espera' and not exists (select 1 from plus_pedidos where miembro_id = m.id and estado in ('pagado', 'reportado')) then
    -- Nunca pagó: se guardan los datos nuevos y se cambia el enlace, así nadie ve lo que otra persona haya escrito antes con ese correo.
    update plus_miembros set nombre = trim(p->>'nombre'), whatsapp = v_tel, cv = p->'cv', prefs = coalesce(p->'prefs', '{}'::jsonb), tareas = '{}'::jsonb,
      token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') where id = m.id returning * into m;
    update plus_pedidos set estado = 'anulado', cerrado_at = now() where miembro_id = m.id and estado = 'espera';
    v_nuevo := true;
  end if;
  loop
    b := gen_random_bytes(5); v_cod := 'EP-';
    for i in 0..4 loop v_cod := v_cod || substr(letras, 1 + get_byte(b, i) % length(letras), 1); end loop;
    exit when not exists (select 1 from plus_pedidos where codigo = v_cod);
  end loop;
  insert into plus_pedidos (codigo, miembro_id, plan, precio, cupon) values (v_cod, m.id, pl.id, case when cu.codigo is null then pl.precio else 0 end, cu.codigo) returning id into v_id;
  insert into consentimientos (formulario, fila_id, contacto, version) values ('enlace_plus', v_id::text, left(v_correo, 200), 'plus-v1-2026-12-22');
  if cu.codigo is not null then
    update plus_codigos set usados = usados + 1 where codigo = cu.codigo;
    perform privado.plus_activar(v_id, 'codigo', cu.codigo, 0, 'DOP', 'codigo');
    if not v_nuevo then perform privado.plus_encolar('acceso', m.id); end if;
    return jsonb_build_object('codigo', v_cod, 'precio', 0, 'plan', pl.nombre, 'token', case when v_nuevo then m.token end, 'existente', not v_nuevo, 'datos_pago', '', 'enlace', null, 'activado', true);
  end if;
  perform privado.plus_encolar('pedido', m.id, v_id);
  if not v_nuevo then perform privado.plus_encolar('acceso', m.id); end if;
  if c.correos_activos then perform privado.plus_llamar(); end if;
  -- El enlace personal solo se entrega aquí a quien acaba de crear su ficha. Si ya existía, le llega a su correo.
  return jsonb_build_object('codigo', v_cod, 'precio', pl.precio, 'plan', pl.nombre, 'token', case when v_nuevo then m.token end, 'existente', not v_nuevo, 'datos_pago', c.datos_pago, 'enlace', c.enlaces->>pl.id);
end $f$;

-- La persona dice que ya transfirió. La primera vez recibe acceso provisional para no hacerla esperar.
create or replace function public.plus_reportar(p_codigo text, p_correo text, p_metodo text, p_referencia text) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare o plus_pedidos; m plus_miembros; pl plus_planes; h int; dado boolean := false;
begin
  select x.* into o from plus_pedidos x join plus_miembros y on y.id = x.miembro_id where x.codigo = upper(trim(p_codigo)) and lower(y.correo) = lower(trim(p_correo)) for update of x;
  if o.id is null then raise exception 'pedido'; end if;
  if o.estado = 'pagado' then return jsonb_build_object('estado', 'pagado'); end if;
  if o.estado not in ('espera', 'reportado') then raise exception 'pedido'; end if;
  if length(trim(coalesce(p_referencia, ''))) < 3 then raise exception 'referencia'; end if;
  select * into m from plus_miembros where id = o.miembro_id for update;
  select * into pl from plus_planes where id = o.plan;
  select horas_provisional into h from plus_config where id = 1;
  update plus_pedidos set estado = 'reportado', reportado_at = coalesce(reportado_at, now()), metodo = left(coalesce(p_metodo, 'transferencia'), 20), referencia = left(trim(p_referencia), 80) where id = o.id;
  if h > 0 and not m.uso_provisional and m.estado in ('espera', 'vencido') then
    update plus_miembros set estado = 'activo', plan = o.plan, provisional = true, uso_provisional = true, desde = now(), vence = now() + make_interval(hours => h),
      entregas_restantes = pl.entregas, proxima_entrega = now() where id = m.id;
    dado := true;
    perform privado.plus_llamar();
  end if;
  if o.estado = 'espera' then perform privado.plus_aviso('Pago por confirmar: ' || o.codigo, 'RD$' || o.precio || ' · ' || split_part(m.nombre, ' ', 1) || ' · ref. ' || left(trim(p_referencia), 40)); end if;
  return jsonb_build_object('estado', 'reportado', 'provisional', dado, 'horas', h);
end $f$;

create or replace function public.plus_mi_plan(p_token text) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare m plus_miembros; c plus_config; o plus_pedidos;
begin
  if length(coalesce(p_token, '')) < 40 then return null; end if;
  select * into m from plus_miembros where token = p_token;
  if m.id is null then return null; end if;
  update plus_miembros set visto_at = now() where id = m.id and (visto_at is null or visto_at < now() - interval '1 hour');
  select * into c from plus_config where id = 1;
  select * into o from plus_pedidos where miembro_id = m.id and estado = 'pagado' and precio > 0 order by pagado_at desc limit 1;
  return jsonb_build_object(
    'nombre', m.nombre, 'correo', m.correo, 'whatsapp', m.whatsapp, 'cv', m.cv, 'prefs', m.prefs, 'tareas', m.tareas,
    'estado', case when m.estado = 'activo' and m.vence < now() then 'vencido' else m.estado end, 'provisional', m.provisional, 'plan', m.plan,
    'plan_nombre', (select nombre from plus_planes where id = m.plan), 'desde', m.desde, 'vence', m.vence, 'pausado_at', m.pausado_at,
    'entrega', m.entrega, 'restantes', m.entregas_restantes, 'proxima', m.proxima_entrega, 'ultima', m.ultima_entrega, 'empleo_at', m.empleo_at, 'baja_correos', m.baja_correos, 'devolver_at', m.devolver_at,
    'garantia_hasta', case when o.id is not null then (select max(d) from (select d from generate_series(o.pagado_at::date + 1, o.pagado_at::date + 40, '1 day') d where extract(isodow from d) < 6 order by d limit c.dias_garantia) z) end,
    'vacantes', (select coalesce(jsonb_agg(jsonb_build_object('id', v.vacante_id, 'entrega', v.entrega, 'pct', v.pct, 'porque', v.porque, 'estado', v.estado, 'estado_at', v.estado_at, 'enviada_at', v.enviada_at, 'nota', v.nota, 'creado', v.created_at) order by v.entrega desc, v.pct desc), '[]'::jsonb) from plus_vacantes v where v.miembro_id = m.id),
    'pedidos', (select coalesce(jsonb_agg(jsonb_build_object('codigo', x.codigo, 'plan', (select nombre from plus_planes where id = x.plan), 'precio', x.precio, 'estado', x.estado, 'creado', x.created_at, 'pagado_at', x.pagado_at) order by x.created_at desc), '[]'::jsonb) from plus_pedidos x where x.miembro_id = m.id and x.estado <> 'anulado'));
end $f$;

create or replace function public.plus_guardar(p_token text, p_cambios jsonb) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare v_id uuid;
begin
  if pg_column_size(p_cambios) > 70000 then raise exception 'muy largo'; end if;
  update plus_miembros set
    prefs = case when jsonb_typeof(p_cambios->'prefs') = 'object' then p_cambios->'prefs' else prefs end,
    cv = case when jsonb_typeof(p_cambios->'cv') = 'object' and length(trim(coalesce(p_cambios->'cv'->>'puesto', ''))) >= 3 then p_cambios->'cv' else cv end,
    tareas = case when jsonb_typeof(p_cambios->'tareas') = 'object' then p_cambios->'tareas' else tareas end
  where token = p_token and length(coalesce(p_token, '')) >= 40 returning id into v_id;
  if v_id is null then raise exception 'token'; end if;
  return plus_mi_plan(p_token);
end $f$;

create or replace function public.plus_marcar(p_token text, p_vacante uuid, p_estado text, p_nota text default null) returns void
language plpgsql security definer set search_path to 'public' as $f$
begin
  update plus_vacantes v set estado = p_estado, estado_at = now(), nota = coalesce(left(p_nota, 500), v.nota),
    enviada_at = case when p_estado = 'nueva' then null when p_estado = 'no_va' then v.enviada_at else coalesce(v.enviada_at, now()) end
  from plus_miembros m where m.token = p_token and length(coalesce(p_token, '')) >= 40 and v.miembro_id = m.id and v.vacante_id = p_vacante;
  if not found then raise exception 'token'; end if;
  if p_estado = 'contratado' then update plus_miembros set empleo_at = coalesce(empleo_at, now()) where token = p_token; end if;
end $f$;

create or replace function public.plus_accion(p_token text, p_accion text) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare m plus_miembros; info jsonb;
begin
  select * into m from plus_miembros where token = p_token and length(coalesce(p_token, '')) >= 40 for update;
  if m.id is null then raise exception 'token'; end if;
  if p_accion = 'pausar' and m.estado = 'activo' and not m.provisional then update plus_miembros set estado = 'pausado', pausado_at = now() where id = m.id;
  elsif p_accion = 'reanudar' and m.estado = 'pausado' then   -- los días en pausa se devuelven
    update plus_miembros set estado = 'activo', vence = vence + (now() - pausado_at), proxima_entrega = case when entregas_restantes = 0 then null else greatest(now(), coalesce(proxima_entrega, now())) end, pausado_at = null, empleo_at = null where id = m.id;
  elsif p_accion = 'empleo' then
    update plus_miembros set empleo_at = now(), estado = case when estado = 'activo' and not provisional then 'pausado' else estado end, pausado_at = case when estado = 'activo' and not provisional then now() else pausado_at end where id = m.id;
    perform privado.plus_aviso('Consiguió empleo con Plus', split_part(m.nombre, ' ', 1) || ' avisó que consiguió empleo.');
  elsif p_accion = 'baja' then update plus_miembros set baja_correos = true where id = m.id;
  elsif p_accion = 'alta' then update plus_miembros set baja_correos = false where id = m.id;
  elsif p_accion = 'devolver' then
    info := plus_mi_plan(p_token);
    if (info->>'garantia_hasta')::timestamptz + interval '1 day' < now() or info->>'garantia_hasta' is null then raise exception 'fuera_de_plazo'; end if;
    if m.devolver_at is null then
      update plus_miembros set devolver_at = now() where id = m.id;
      perform privado.plus_aviso('Piden una devolución', split_part(m.nombre, ' ', 1) || ' pidió su dinero de vuelta. Está dentro del plazo.');
    end if;
  elsif p_accion = 'borrar' then   -- de lo pagado queda el código, el monto y la fecha; la prueba del permiso queda sin su contacto
    update consentimientos set retirado_at = coalesce(retirado_at, now()), contacto = 'borrado' where formulario = 'enlace_plus' and fila_id in (select id::text from plus_pedidos where miembro_id = m.id);
    delete from consentimientos where formulario = 'enlace_plus' and fila_id in (select id::text from plus_pedidos where miembro_id = m.id and estado in ('espera', 'anulado'));
    delete from plus_pedidos where miembro_id = m.id and estado in ('espera', 'anulado');
    delete from plus_miembros where id = m.id;
    return jsonb_build_object('borrado', true);
  else raise exception 'accion'; end if;
  return plus_mi_plan(p_token);
end $f$;

create or replace function public.plus_pedir_acceso(p_correo text) returns void
language plpgsql security definer set search_path to 'public' as $f$
declare v_id uuid;
begin
  select id into v_id from plus_miembros where lower(correo) = lower(trim(p_correo));
  if v_id is not null and (select count(*) from plus_correos where tipo = 'acceso' and miembro_id = v_id and created_at > now() - interval '1 hour') < 3 then perform privado.plus_encolar('acceso', v_id); perform privado.plus_llamar(); end if;
end $f$;

create or replace function public.plus_acceso(p_token text) returns jsonb
language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object('activo', m.estado in ('activo', 'pausado') and m.vence > now(), 'vence', m.vence) from plus_miembros m where m.token = p_token and length(p_token) >= 40 $f$;

-- ───────── Lo que usa el servidor del sitio (con clave) ─────────

create or replace function public.plus_tomar(p_clave text) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare r jsonb; n int;
begin
  perform privado.plus_clave_ok(p_clave);
  select por_entrega into n from plus_config where id = 1;
  -- Se aparta 20 minutos para que dos rondas no trabajen a la misma persona.
  with t as (
    update plus_miembros set proxima_entrega = now() + interval '20 minutes'
    where id in (select id from plus_miembros where estado = 'activo' and vence > now() and proxima_entrega <= now() and (entregas_restantes is null or entregas_restantes > 0) and (entrega = 0 or privado.plus_de_dia()) order by proxima_entrega limit 25 for update skip locked) returning *)
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'cv', t.cv, 'prefs', t.prefs, 'n', n,
    'excluir', (select coalesce(jsonb_agg(v.vacante_id), '[]'::jsonb) from plus_vacantes v where v.miembro_id = t.id))), '[]'::jsonb) into r from t;
  return r;
end $f$;

create or replace function public.plus_entregar(p_clave text, p_miembro uuid, p_filas jsonb) returns int
language plpgsql security definer set search_path to 'public' as $f$
declare m plus_miembros; n int; k int;
begin
  perform privado.plus_clave_ok(p_clave);
  select * into m from plus_miembros where id = p_miembro for update;
  if m.id is null then return 0; end if;
  k := m.entrega + 1;
  insert into plus_vacantes (miembro_id, vacante_id, entrega, pct, porque)
    select m.id, (x->>'id')::uuid, k, (x->>'pct')::int, coalesce(x->'porque', '[]'::jsonb) from jsonb_array_elements(p_filas) x where exists (select 1 from vacantes v where v.id = (x->>'id')::uuid)
    on conflict (miembro_id, vacante_id) do nothing;
  get diagnostics n = row_count;
  if n > 0 then
    update plus_miembros set entrega = k, ultima_entrega = now(), entregas_restantes = case when entregas_restantes is null then null else entregas_restantes - 1 end,
      proxima_entrega = case when entregas_restantes = 1 then null else now() + interval '7 days' end where id = m.id;
    perform privado.plus_encolar('seleccion', m.id, null, k);
  else   -- Nada nuevo que valga la pena: se vuelve a buscar mañana y, si pasa una semana sin nada, se le dice.
    update plus_miembros set proxima_entrega = now() + interval '1 day' where id = m.id;
    if coalesce(m.ultima_entrega, m.desde, now()) < now() - interval '6 days' then perform privado.plus_encolar('sin_vacantes', m.id, null, (extract(epoch from now()) / 604800)::int); end if;
  end if;
  return n;
end $f$;

create or replace function public.plus_correos_tomar(p_clave text) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare c plus_config; libres int; r jsonb;
begin
  perform privado.plus_clave_ok(p_clave);
  select * into c from plus_config where id = 1 for update;
  if not c.correos_activos then return '[]'::jsonb; end if;
  select c.tope_diario - count(*) into libres from plus_correos where estado in ('enviado', 'enviando') and (coalesce(enviado_at, tomado_at) at time zone 'America/Santo_Domingo')::date = (now() at time zone 'America/Santo_Domingo')::date;
  with t as (
    update plus_correos set estado = 'enviando', tomado_at = now(), intentos = intentos + 1
    where id in (select id from plus_correos where estado = 'pendiente' and (privado.plus_de_dia() or tipo in ('pedido', 'activado', 'acceso', 'devuelto') or (tipo = 'seleccion' and entrega = 1)) order by (tipo in ('seleccion', 'vence', 'recordatorio', 'sin_vacantes')), created_at limit greatest(least(libres, 15), 0) for update skip locked) returning *)
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'tipo', t.tipo, 'correo', m.correo, 'nombre', m.nombre, 'token', m.token, 'puesto', coalesce(m.prefs->'puestos'->>0, m.cv->>'puesto'),
    'plan', (select nombre from plus_planes where id = m.plan), 'vence', m.vence, 'provisional', m.provisional, 'entrega', t.entrega, 'garantia', c.dias_garantia, 'datos_pago', case when t.tipo in ('pedido', 'recordatorio') then c.datos_pago end,
    'pedido', (select jsonb_build_object('codigo', o.codigo, 'precio', o.precio, 'plan', (select nombre from plus_planes where id = o.plan), 'estado', o.estado, 'pagado_at', o.pagado_at, 'metodo', o.metodo, 'regalo', (select para from plus_codigos where codigo = o.cupon)) from plus_pedidos o where o.id = t.pedido_id),
    'vacantes', case when t.tipo = 'seleccion' then (select coalesce(jsonb_agg(jsonb_build_object('id', v.id, 'titulo', v.titulo, 'provincia', v.provincia, 'etiquetas', v.etiquetas, 'salario_min', v.salario_min, 'salario_max', v.salario_max, 'pct', s.pct, 'porque', s.porque) order by s.pct desc), '[]'::jsonb) from plus_vacantes s join vacantes v on v.id = s.vacante_id where s.miembro_id = m.id and s.entrega = t.entrega) end,
    'seguir', case when t.tipo = 'seleccion' then (select count(*) from plus_vacantes s where s.miembro_id = m.id and s.estado = 'enviada' and s.enviada_at < now() - interval '6 days') end,
    'resumen', case when t.tipo = 'vence' then (select jsonb_build_object('recibidas', count(*), 'enviadas', count(*) filter (where s.enviada_at is not null), 'entrevistas', count(*) filter (where s.estado in ('entrevista', 'contratado'))) from plus_vacantes s where s.miembro_id = m.id) end)), '[]'::jsonb)
  into r from t join plus_miembros m on m.id = t.miembro_id;
  return r;
end $f$;

create or replace function public.plus_correos_marcar(p_clave text, p_canal text, p_filas jsonb) returns void
language plpgsql security definer set search_path to 'public' as $f$
declare n int;
begin
  perform privado.plus_clave_ok(p_clave);
  update plus_correos e set estado = case when (x->>'ok')::boolean then 'enviado' when e.intentos >= 3 then 'error' else 'pendiente' end, enviado_at = case when (x->>'ok')::boolean then now() end
    from jsonb_array_elements(p_filas) x where e.id = (x->>'id')::uuid and e.estado = 'enviando';
  select count(*) into n from jsonb_array_elements(p_filas) x where (x->>'ok')::boolean;
  if n > 0 then
    insert into privado.correos_log (canal, tipo, destinatario, asunto)
      select left(p_canal, 20), 'plus', m.correo, left(x->>'asunto', 300) from jsonb_array_elements(p_filas) x join plus_correos e on e.id = (x->>'id')::uuid join plus_miembros m on m.id = e.miembro_id where (x->>'ok')::boolean;
    insert into privado.alertas_canal (canal, enviados) values (left(p_canal, 20), n) on conflict (dia, canal) do update set enviados = privado.alertas_canal.enviados + excluded.enviados;
  end if;
end $f$;

-- Pago confirmado por la pasarela. El monto tiene que alcanzar: si no, queda para que Kim lo revise.
create or replace function public.plus_pagado(p_clave text, p_codigo text, p_metodo text, p_ref text, p_monto numeric, p_moneda text) returns text
language plpgsql security definer set search_path to 'public' as $f$
declare o plus_pedidos; tasa numeric; esperado numeric;
begin
  perform privado.plus_clave_ok(p_clave);
  select * into o from plus_pedidos where codigo = upper(trim(p_codigo)) for update;
  if o.id is null then return 'no_existe'; end if;
  if o.estado = 'pagado' then return 'ya'; end if;
  select tasa_usd into tasa from plus_config where id = 1;
  esperado := case when p_moneda = 'USD' then round(o.precio / tasa, 2) else o.precio end;
  if p_monto + 0.05 < esperado then
    update plus_pedidos set estado = 'reportado', reportado_at = now(), metodo = left(p_metodo, 20), referencia = left(p_ref, 80), monto = p_monto, moneda = p_moneda where id = o.id;
    perform privado.plus_aviso('Revisa un pago de Plus', o.codigo || ': llegó ' || p_moneda || ' ' || p_monto || ' y son ' || esperado || '.');
    return 'monto';
  end if;
  perform privado.plus_activar(o.id, left(p_metodo, 20), left(p_ref, 80), p_monto, p_moneda, 'automatico');
  return 'ok';
end $f$;
create or replace function public.plus_pedido_cobro(p_clave text, p_codigo text) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
begin
  perform privado.plus_clave_ok(p_clave);
  return (select jsonb_build_object('codigo', o.codigo, 'estado', o.estado, 'plan', p.nombre, 'usd', round(o.precio / c.tasa_usd, 2), 'token', m.token) from plus_pedidos o join plus_planes p on p.id = o.plan join plus_miembros m on m.id = o.miembro_id cross join plus_config c where o.codigo = upper(trim(p_codigo)));
end $f$;

-- ───────── Panel de Kim ─────────

create or replace function public.plus_resolver(p_codigo text, p_que text) returns text
language plpgsql security definer set search_path to 'public' as $f$
declare o plus_pedidos;
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'Solo administración.' using errcode = '42501'; end if;
  select * into o from plus_pedidos where codigo = upper(trim(p_codigo)) for update;
  if o.id is null then raise exception 'No existe ese pedido.'; end if;
  if p_que = 'confirmar' then perform privado.plus_activar(o.id, null, null, null, null, 'kim'); return 'pagado';
  elsif p_que = 'anular' and o.estado in ('espera', 'reportado') then
    update plus_pedidos set estado = 'anulado', cerrado_at = now(), por = 'kim' where id = o.id;
    update plus_miembros set estado = 'espera', provisional = false, vence = now(), proxima_entrega = null where id = o.miembro_id and provisional; return 'anulado';
  elsif p_que = 'reembolsar' and o.estado = 'pagado' then
    update plus_pedidos set estado = 'reembolsado', cerrado_at = now(), por = 'kim' where id = o.id;
    -- Solo se quitan los días de ese pago. Si le quedaban días de otro, los conserva.
    update plus_miembros m set vence = greatest(now(), m.vence - make_interval(days => (select dias from plus_planes where id = o.plan))), devolver_at = null where id = o.miembro_id;
    update plus_miembros set estado = 'vencido', proxima_entrega = null where id = o.miembro_id and vence <= now();
    perform privado.plus_encolar('devuelto', o.miembro_id, o.id); return 'reembolsado';
  end if;
  raise exception 'Ese pedido ya está %.', o.estado;
end $f$;

create or replace function public.plus_resumen() returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'Solo administración.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'activos', (select count(*) from plus_miembros where estado in ('activo', 'pausado') and vence > now() and not provisional),
    'por_confirmar', (select count(*) from plus_pedidos where estado = 'reportado'), 'devoluciones', (select count(*) from plus_miembros where devolver_at is not null),
    'mes', (select coalesce(sum(precio), 0) from plus_pedidos where estado = 'pagado' and date_trunc('month', pagado_at at time zone 'America/Santo_Domingo') = date_trunc('month', now() at time zone 'America/Santo_Domingo'))
      + (select coalesce(sum(monto), 0) from plus_codigos where date_trunc('month', created_at at time zone 'America/Santo_Domingo') = date_trunc('month', now() at time zone 'America/Santo_Domingo')),
    'total', (select coalesce(sum(precio), 0) from plus_pedidos where estado = 'pagado') + (select coalesce(sum(monto), 0) from plus_codigos),
    'pedidos30', (select count(*) from plus_pedidos where cupon is null and created_at > now() - interval '30 days'), 'pagados30', (select count(*) from plus_pedidos where cupon is null and estado = 'pagado' and pagado_at > now() - interval '30 days'),
    'renovaron', (select count(*) from (select miembro_id from plus_pedidos where estado = 'pagado' and cupon is null and miembro_id is not null group by 1 having count(*) > 1) z),
    'recibidas', (select count(*) from plus_vacantes), 'enviadas', (select count(*) from plus_vacantes where enviada_at is not null),
    'entrevistas', (select count(*) from plus_vacantes where estado in ('entrevista', 'contratado')), 'empleos', (select count(*) from plus_miembros where empleo_at is not null),
    'correos_hoy', (select count(*) from plus_correos where estado = 'enviado' and (enviado_at at time zone 'America/Santo_Domingo')::date = (now() at time zone 'America/Santo_Domingo')::date), 'correos_cola', (select count(*) from plus_correos where estado = 'pendiente'),
    'por_plan', (select coalesce(jsonb_object_agg(plan, k), '{}'::jsonb) from (select plan, count(*) k from plus_pedidos where estado = 'pagado' group by plan) z));
end $f$;

-- ───────── La rueda: cada 10 minutos ─────────

create or replace function privado.plus_rueda() returns void
language plpgsql security definer set search_path to 'public' as $f$
declare c plus_config; x record; dia boolean := privado.plus_de_dia(); toca boolean;
begin
  select * into c from plus_config where id = 1;
  -- Acceso provisional que se acabó sin que apareciera el pago.
  for x in update plus_miembros m set estado = 'espera', provisional = false, proxima_entrega = null where provisional and vence < now() returning m.id, m.nombre loop
    perform privado.plus_aviso('Falta confirmar un pago de Plus', 'Se acabó el acceso provisional de ' || split_part(x.nombre, ' ', 1) || '. Si el dinero llegó, confírmalo en el panel.');
  end loop;
  update plus_miembros set estado = 'vencido', proxima_entrega = null where estado = 'activo' and vence < now();
  insert into plus_correos (tipo, miembro_id, pedido_id) select 'recordatorio', o.miembro_id, o.id from plus_pedidos o join plus_miembros m on m.id = o.miembro_id
    where o.estado = 'espera' and not m.baja_correos and o.created_at between now() - interval '3 days' and now() - interval '20 hours' and not exists (select 1 from plus_pedidos y where y.miembro_id = o.miembro_id and y.created_at > o.created_at) on conflict do nothing;
  insert into plus_correos (tipo, miembro_id, entrega) select 'vence', id, extract(doy from vence)::int from plus_miembros
    where estado = 'activo' and not provisional and plan <> 'kit' and not baja_correos and vence between now() and now() + interval '3 days' on conflict do nothing;
  update plus_pedidos set estado = 'anulado', cerrado_at = now(), por = 'vencido' where estado = 'espera' and created_at < now() - interval '10 days';
  -- Datos que ya no hacen falta: quien nunca pagó (30 días) y planes vencidos hace un año.
  delete from plus_miembros m where (m.estado = 'espera' and m.created_at < now() - interval '30 days' and not exists (select 1 from plus_pedidos o where o.miembro_id = m.id and o.estado in ('espera', 'reportado', 'pagado')))
    or (m.estado = 'vencido' and m.vence < now() - interval '365 days');
  update plus_correos set estado = 'error' where estado = 'enviando' and tomado_at < now() - interval '30 minutes';
  update plus_correos set estado = 'omitido' where estado = 'pendiente' and created_at < now() - interval '10 days';
  toca := exists (select 1 from plus_miembros where estado = 'activo' and vence > now() and proxima_entrega <= now() and (entregas_restantes is null or entregas_restantes > 0) and (entrega = 0 or dia))
    or (c.correos_activos and exists (select 1 from plus_correos where estado = 'pendiente' and (dia or tipo in ('pedido', 'activado', 'acceso', 'devuelto') or (tipo = 'seleccion' and entrega = 1))));
  if toca then perform privado.plus_llamar(); end if;
end $f$;

-- Permisos: el público solo llama a las funciones de la página; las del servidor piden clave.
do $$ declare f text; begin
  foreach f in array array['plus_info()', 'plus_pedir(jsonb)', 'plus_reportar(text,text,text,text)', 'plus_mi_plan(text)', 'plus_guardar(text,jsonb)', 'plus_marcar(text,uuid,text,text)', 'plus_accion(text,text)', 'plus_pedir_acceso(text)', 'plus_acceso(text)',
    'plus_tomar(text)', 'plus_entregar(text,uuid,jsonb)', 'plus_correos_tomar(text)', 'plus_correos_marcar(text,text,jsonb)', 'plus_pagado(text,text,text,text,numeric,text)', 'plus_pedido_cobro(text,text)'] loop
    execute 'revoke all on function public.' || f || ' from public'; execute 'grant execute on function public.' || f || ' to anon, authenticated';
  end loop;
  foreach f in array array['plus_resolver(text,text)', 'plus_resumen()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon'; execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;

-- Herramienta de datos personales del panel («ver o borrar todo lo de una persona»): ahora también mira Enlace Plus.
-- Se le agregan dos líneas a la función que ya existe, sin copiarla, para no pisar cambios hechos en otro momento.
do $do$ declare d text; f regprocedure := to_regprocedure('public.datos_persona(text,boolean)');
begin
  if f is null then return; end if;
  d := pg_get_functiondef(f);
  if d like '%plus_miembros%' then return; end if;
  d := replace(d, '  select coalesce(jsonb_object_agg(t, k)', $x$  insert into _m select 'plus_miembros', id::text from plus_miembros where (not es_tel and lower(correo)=c) or (es_tel and right(regexp_replace(whatsapp,'\D','','g'),10)=tel);
  select coalesce(jsonb_object_agg(t, k)$x$);
  d := replace(d, '  update consentimientos set retirado_at', $x$  delete from plus_pedidos where miembro_id::text in (select id from _m where t='plus_miembros') and estado in ('espera','anulado');
  delete from plus_miembros where id::text in (select id from _m where t='plus_miembros');
  update consentimientos set retirado_at$x$);
  if d not like '%delete from plus_miembros%' or d not like '%insert into _m select ''plus_miembros''%' then raise exception 'datos_persona cambió: agrega Enlace Plus a mano'; end if;
  execute d;
end $do$;

-- El reloj se crea al publicar (la dirección /api/plus-ronda tiene que existir antes):
-- select cron.schedule('plus-rueda', '*/10 * * * *', $$select privado.plus_rueda()$$);
