-- Enlace Emprende · servicios especializados (21 dic 2026). Sigue OCULTA.
-- sectores: donde tiene experiencia · registros: los que el proveedor DICE tener · registros_ok: los que Enlace revisó
-- registro_detalle: números o nombre registrado (PRIVADO, solo para verificar; no sale en vitrina_publicos)
alter table public.vitrina_proveedores
  add column if not exists sectores text[] not null default '{}' check (cardinality(sectores) <= 12),
  add column if not exists registros text[] not null default '{}' check (cardinality(registros) <= 12),
  add column if not exists registros_ok text[] not null default '{}' check (registros_ok <@ registros),
  add column if not exists registro_detalle text check (length(registro_detalle) <= 200);
alter table public.vitrina_pedidos
  add column if not exists sector text check (length(sector) <= 40),
  add column if not exists registro text check (length(registro) <= 40);

create or replace function public.vitrina_lista(p jsonb)
returns text[] language sql immutable set search_path to 'public' as $f$
  select coalesce(array_agg(distinct x), '{}') from (
    select x from jsonb_array_elements_text(case when jsonb_typeof(p) = 'array' then p else '[]'::jsonb end) x
    where x ~ '^[a-z_]{2,40}$' limit 12) t
$f$;
revoke all on function public.vitrina_lista(jsonb) from public, anon, authenticated;

create or replace function public.vitrina_inscribir(p jsonb)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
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
    desde_precio, unidad_precio, whatsapp, correo, instagram, web, documento, emite_factura, inclusivo, clientes, portafolio, tiempo_respuesta, acepta_terminos,
    sectores, registros, registro_detalle, fundador)
  values (v_slug, v_nombre, left(trim(p->>'responsable'), 80), left(p->>'categoria', 60), left(trim(p->>'servicios'), 300), nullif(left(trim(p->>'descripcion'), 600), ''),
    left(p->>'provincia', 60), coalesce((p->>'cubre_todo_pais')::boolean, false),
    nullif(regexp_replace(coalesce(p->>'desde_precio', ''), '\D', '', 'g'), '')::int, nullif(left(trim(p->>'unidad_precio'), 40), ''),
    left(trim(p->>'whatsapp'), 30), nullif(lower(trim(p->>'correo')), ''), nullif(left(trim(p->>'instagram'), 120), ''), nullif(left(trim(p->>'web'), 200), ''),
    nullif(regexp_replace(coalesce(p->>'documento', ''), '[^0-9-]', '', 'g'), ''), coalesce((p->>'emite_factura')::boolean, false),
    coalesce((p->>'inclusivo')::boolean, false), nullif(left(trim(p->>'clientes'), 300), ''), nullif(left(trim(p->>'portafolio'), 600), ''),
    nullif(left(p->>'tiempo_respuesta', 40), ''), true,
    public.vitrina_lista(p->'sectores'), public.vitrina_lista(p->'registros'), nullif(left(trim(p->>'registro_detalle'), 200), ''),
    (select count(*) < 100 from vitrina_proveedores))
  returning * into r;
  return jsonb_build_object('slug', r.slug, 'token', r.token, 'fundador', r.fundador);
end $f$;

create or replace function public.vitrina_pedir(p jsonb)
returns uuid language plpgsql security definer set search_path to 'public' as $f$
declare v_id uuid; v_wa text := nullif(regexp_replace(coalesce(p->>'whatsapp', ''), '\D', '', 'g'), ''); v_co text := nullif(lower(trim(p->>'correo')), '');
begin
  if coalesce((p->>'acepta_terminos')::boolean, false) is not true then raise exception 'acepta_terminos'; end if;
  if (select count(*) from vitrina_pedidos where created_at > now() - interval '24 hours'
      and ((v_co is not null and correo = v_co) or (v_wa is not null and regexp_replace(coalesce(whatsapp, ''), '\D', '', 'g') = v_wa))) >= 5 then
    raise exception 'limite';
  end if;
  insert into vitrina_pedidos (empresa, contacto, correo, whatsapp, categoria, necesita, cantidad, para_cuando, provincia, presupuesto, ocasion, sector, registro, acepta_terminos)
  values (left(trim(p->>'empresa'), 120), left(trim(p->>'contacto'), 80), v_co, nullif(left(trim(p->>'whatsapp'), 30), ''), left(p->>'categoria', 60),
    left(trim(p->>'necesita'), 600), nullif(left(trim(p->>'cantidad'), 60), ''), nullif(p->>'para_cuando', '')::date, left(p->>'provincia', 60),
    nullif(left(trim(p->>'presupuesto'), 60), ''), nullif(left(trim(p->>'ocasion'), 60), ''),
    nullif(left(trim(p->>'sector'), 40), ''), nullif(left(trim(p->>'registro'), 40), ''), true)
  returning id into v_id;
  return v_id;
end $f$;

-- Cambian las columnas que devuelve: hay que recrearla (y volver a dar los permisos).
drop function if exists public.vitrina_publicos();
create function public.vitrina_publicos()
returns table(slug text, nombre_comercial text, categoria text, servicios text, descripcion text, provincia text, cubre_todo_pais boolean,
  desde_precio int, unidad_precio text, whatsapp text, instagram text, web text, emite_factura boolean, inclusivo boolean, clientes text,
  portafolio text, tiempo_respuesta text, sellos text[], plan text, fundador boolean, indice int, desde timestamptz,
  sectores text[], registros text[], registros_ok text[])
language sql stable security definer set search_path to 'public' as $f$
  select v.slug, v.nombre_comercial, v.categoria, v.servicios, v.descripcion, v.provincia, v.cubre_todo_pais, v.desde_precio, v.unidad_precio,
    v.whatsapp, v.instagram, v.web, v.emite_factura, v.inclusivo, v.clientes, v.portafolio, v.tiempo_respuesta, v.sellos, v.plan, v.fundador,
    public.vitrina_indice(v), v.created_at, v.sectores, v.registros, v.registros_ok
  from vitrina_proveedores v where v.estado = 'aprobado'
  order by (v.plan = 'pro') desc, public.vitrina_indice(v) desc, v.created_at
$f$;
revoke all on function public.vitrina_publicos() from public;
grant execute on function public.vitrina_publicos() to anon, authenticated;
