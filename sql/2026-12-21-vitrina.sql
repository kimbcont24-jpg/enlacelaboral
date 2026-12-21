-- Enlace Vitrina (21 dic 2026) · OCULTA hasta que Kim la lance.
-- Independientes y microempresas que le venden a empresas (catering, uniformes, foto, talleres, diseño…).
-- 1) El proveedor se inscribe (sin cuenta) → queda «pendiente» hasta que Kim lo aprueba.
-- 2) La empresa pide lo que necesita (pizarra de pedidos) → Kim lo ve y lo conecta.
-- 3) El público solo ve proveedores aprobados, sin cédula/RNC ni datos internos.

create table if not exists public.vitrina_proveedores (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  slug text not null unique,
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  nombre_comercial text not null check (length(nombre_comercial) between 2 and 80),
  responsable text not null check (length(responsable) between 2 and 80),
  categoria text not null,
  servicios text not null check (length(servicios) between 3 and 300),
  descripcion text check (length(descripcion) <= 600),
  provincia text not null,
  cubre_todo_pais boolean not null default false,
  desde_precio integer check (desde_precio is null or desde_precio between 0 and 10000000),
  unidad_precio text check (length(unidad_precio) <= 40),
  whatsapp text not null check (length(regexp_replace(whatsapp, '\D', '', 'g')) between 10 and 13),
  correo text check (correo is null or correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  instagram text check (length(instagram) <= 120),
  web text check (length(web) <= 200),
  documento text check (length(documento) <= 20),          -- cédula o RNC: privado, solo para verificar
  emite_factura boolean not null default false,
  inclusivo boolean not null default false,               -- emprendimiento de persona con discapacidad o neurodivergente
  clientes text check (length(clientes) <= 300),           -- empresas con las que ya trabajó (lo dice el proveedor)
  portafolio text check (length(portafolio) <= 600),       -- enlaces a fotos o trabajos
  tiempo_respuesta text check (length(tiempo_respuesta) <= 40),
  acepta_terminos boolean not null default false check (acepta_terminos),
  version_terminos text not null default 'v1-2026-12-21',
  estado text not null default 'pendiente' check (estado in ('pendiente', 'aprobado', 'oculto')),
  sellos text[] not null default '{}',                      -- los pone Kim: verificado, factura, responde, recomendado, fundador, inclusivo
  plan text not null default 'gratis' check (plan in ('gratis', 'pro')),
  fundador boolean not null default false,
  nota_admin text,
  vistas integer not null default 0,
  contactos integer not null default 0
);
create index if not exists vitrina_proveedores_estado on public.vitrina_proveedores (estado, categoria);

create table if not exists public.vitrina_pedidos (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  empresa text not null check (length(empresa) between 2 and 120),
  contacto text not null check (length(contacto) between 2 and 80),
  correo text check (correo is null or correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  whatsapp text check (whatsapp is null or length(regexp_replace(whatsapp, '\D', '', 'g')) between 10 and 13),
  categoria text not null,
  necesita text not null check (length(necesita) between 5 and 600),
  cantidad text check (length(cantidad) <= 60),
  para_cuando date,
  provincia text not null,
  presupuesto text check (length(presupuesto) <= 60),
  ocasion text check (length(ocasion) <= 60),
  acepta_terminos boolean not null default false check (acepta_terminos),
  estado text not null default 'nuevo' check (estado in ('nuevo', 'conectado', 'cerrado')),
  nota_admin text,
  check (correo is not null or whatsapp is not null)
);
create index if not exists vitrina_pedidos_estado on public.vitrina_pedidos (estado, created_at desc);

alter table public.vitrina_proveedores enable row level security;
alter table public.vitrina_pedidos enable row level security;
revoke all on public.vitrina_proveedores, public.vitrina_pedidos from anon, authenticated;
grant select, update, delete on public.vitrina_proveedores, public.vitrina_pedidos to authenticated;
drop policy if exists vitrina_proveedores_admin on public.vitrina_proveedores;
create policy vitrina_proveedores_admin on public.vitrina_proveedores for all to authenticated
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
drop policy if exists vitrina_pedidos_admin on public.vitrina_pedidos;
create policy vitrina_pedidos_admin on public.vitrina_pedidos for all to authenticated
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));

-- Índice de confianza 0–100 (lo que ve la empresa): verificación, factura, portafolio, respuesta y recomendaciones.
create or replace function public.vitrina_indice(p public.vitrina_proveedores)
returns int language sql immutable as $f$
  select least(100,
      (case when 'verificado' = any(p.sellos) then 30 else 0 end)
    + (case when p.emite_factura then 15 else 0 end)
    + (case when 'factura' = any(p.sellos) then 5 else 0 end)
    + (case when coalesce(p.portafolio, '') <> '' or coalesce(p.instagram, '') <> '' or coalesce(p.web, '') <> '' then 15 else 0 end)
    + (case when 'responde' = any(p.sellos) then 15 else 0 end)
    + (case when 'recomendado' = any(p.sellos) then 20 else 0 end)
    + (case when length(coalesce(p.descripcion, '')) >= 80 then 5 else 0 end)
    + (case when p.desde_precio is not null then 5 else 0 end))::int
$f$;

-- Inscripción pública (sin cuenta). Evita duplicados por WhatsApp en 24 h.
create or replace function public.vitrina_inscribir(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public', 'extensions' as $f$
declare
  v_nombre text := left(trim(coalesce(p->>'nombre_comercial', '')), 80);
  v_wa text := regexp_replace(coalesce(p->>'whatsapp', ''), '\D', '', 'g');
  v_base text; v_slug text; v_n int := 1; r public.vitrina_proveedores;
begin
  if coalesce((p->>'acepta_terminos')::boolean, false) is not true then raise exception 'acepta_terminos'; end if;
  if length(v_nombre) < 2 then raise exception 'nombre'; end if;
  if exists (select 1 from vitrina_proveedores where regexp_replace(whatsapp, '\D', '', 'g') = v_wa and created_at > now() - interval '24 hours') then
    raise exception 'repetido';
  end if;
  v_base := trim(both '-' from regexp_replace(lower(translate(v_nombre, 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunaeiouun')), '[^a-z0-9]+', '-', 'g'));
  if v_base = '' then v_base := 'proveedor'; end if;
  v_slug := left(v_base, 60);
  while exists (select 1 from vitrina_proveedores where slug = v_slug) loop
    v_n := v_n + 1; v_slug := left(v_base, 56) || '-' || v_n;
  end loop;
  insert into vitrina_proveedores (slug, nombre_comercial, responsable, categoria, servicios, descripcion, provincia, cubre_todo_pais,
    desde_precio, unidad_precio, whatsapp, correo, instagram, web, documento, emite_factura, inclusivo, clientes, portafolio, tiempo_respuesta, acepta_terminos, fundador)
  values (v_slug, v_nombre, left(trim(p->>'responsable'), 80), left(p->>'categoria', 60), left(trim(p->>'servicios'), 300), nullif(left(trim(p->>'descripcion'), 600), ''),
    left(p->>'provincia', 60), coalesce((p->>'cubre_todo_pais')::boolean, false),
    nullif(regexp_replace(coalesce(p->>'desde_precio', ''), '\D', '', 'g'), '')::int, nullif(left(trim(p->>'unidad_precio'), 40), ''),
    left(trim(p->>'whatsapp'), 30), nullif(lower(trim(p->>'correo')), ''), nullif(left(trim(p->>'instagram'), 120), ''), nullif(left(trim(p->>'web'), 200), ''),
    nullif(regexp_replace(coalesce(p->>'documento', ''), '[^0-9-]', '', 'g'), ''), coalesce((p->>'emite_factura')::boolean, false),
    coalesce((p->>'inclusivo')::boolean, false), nullif(left(trim(p->>'clientes'), 300), ''), nullif(left(trim(p->>'portafolio'), 600), ''),
    nullif(left(p->>'tiempo_respuesta', 40), ''), true,
    (select count(*) < 100 from vitrina_proveedores))
  returning * into r;
  return jsonb_build_object('slug', r.slug, 'token', r.token, 'fundador', r.fundador);
end $f$;
revoke all on function public.vitrina_inscribir(jsonb) from public;
grant execute on function public.vitrina_inscribir(jsonb) to anon, authenticated;

-- Pedido de una empresa (sin cuenta por ahora). Máx. 5 por correo/WhatsApp al día.
create or replace function public.vitrina_pedir(p jsonb)
returns uuid language plpgsql security definer set search_path to 'public' as $f$
declare v_id uuid; v_wa text := nullif(regexp_replace(coalesce(p->>'whatsapp', ''), '\D', '', 'g'), ''); v_co text := nullif(lower(trim(p->>'correo')), '');
begin
  if coalesce((p->>'acepta_terminos')::boolean, false) is not true then raise exception 'acepta_terminos'; end if;
  if (select count(*) from vitrina_pedidos where created_at > now() - interval '24 hours'
      and ((v_co is not null and correo = v_co) or (v_wa is not null and regexp_replace(coalesce(whatsapp, ''), '\D', '', 'g') = v_wa))) >= 5 then
    raise exception 'limite';
  end if;
  insert into vitrina_pedidos (empresa, contacto, correo, whatsapp, categoria, necesita, cantidad, para_cuando, provincia, presupuesto, ocasion, acepta_terminos)
  values (left(trim(p->>'empresa'), 120), left(trim(p->>'contacto'), 80), v_co, nullif(left(trim(p->>'whatsapp'), 30), ''), left(p->>'categoria', 60),
    left(trim(p->>'necesita'), 600), nullif(left(trim(p->>'cantidad'), 60), ''), nullif(p->>'para_cuando', '')::date, left(p->>'provincia', 60),
    nullif(left(trim(p->>'presupuesto'), 60), ''), nullif(left(trim(p->>'ocasion'), 60), ''), true)
  returning id into v_id;
  return v_id;
end $f$;
revoke all on function public.vitrina_pedir(jsonb) from public;
grant execute on function public.vitrina_pedir(jsonb) to anon, authenticated;

-- Lo que ve el público: solo aprobados y sin datos privados.
create or replace function public.vitrina_publicos()
returns table(slug text, nombre_comercial text, categoria text, servicios text, descripcion text, provincia text, cubre_todo_pais boolean,
  desde_precio int, unidad_precio text, whatsapp text, instagram text, web text, emite_factura boolean, inclusivo boolean, clientes text,
  portafolio text, tiempo_respuesta text, sellos text[], plan text, fundador boolean, indice int, desde timestamptz)
language sql stable security definer set search_path to 'public' as $f$
  select v.slug, v.nombre_comercial, v.categoria, v.servicios, v.descripcion, v.provincia, v.cubre_todo_pais, v.desde_precio, v.unidad_precio,
    v.whatsapp, v.instagram, v.web, v.emite_factura, v.inclusivo, v.clientes, v.portafolio, v.tiempo_respuesta, v.sellos, v.plan, v.fundador,
    public.vitrina_indice(v), v.created_at
  from vitrina_proveedores v where v.estado = 'aprobado'
  order by (v.plan = 'pro') desc, public.vitrina_indice(v) desc, v.created_at
$f$;
revoke all on function public.vitrina_publicos() from public;
grant execute on function public.vitrina_publicos() to anon, authenticated;

-- Contar vistas de perfil y toques de WhatsApp (solo números, sin datos de quién).
create or replace function public.vitrina_contar(p_slug text, p_tipo text)
returns void language sql security definer set search_path to 'public' as $f$
  update vitrina_proveedores set
    vistas = vistas + (case when p_tipo = 'vista' then 1 else 0 end),
    contactos = contactos + (case when p_tipo = 'contacto' then 1 else 0 end)
  where slug = p_slug and estado = 'aprobado'
$f$;
revoke all on function public.vitrina_contar(text, text) from public;
grant execute on function public.vitrina_contar(text, text) to anon, authenticated;
