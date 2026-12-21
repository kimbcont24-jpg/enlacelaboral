-- Enlace Emprende · sistema automático (21 dic 2026). Correos APAGADOS hasta que Kim los apruebe.
create table if not exists public.emprende_config (
  id int primary key default 1 check (id = 1),
  correos_activos boolean not null default false,
  auto_publicar boolean not null default true,
  auto_conectar boolean not null default true,
  tope_diario int not null default 40 check (tope_diario between 1 and 150),
  gratis_hasta date not null default '2027-03-31');
insert into public.emprende_config (id) values (1) on conflict do nothing;

create table if not exists public.emprende_radar (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  enlace text not null unique check (enlace ~ '^https://([a-z]+\.)?linkedin\.com/' and length(enlace) <= 300),
  tipo text not null check (tipo in ('pide', 'ofrece')),
  categoria text not null, sector text, registro text,
  resumen text not null check (length(resumen) between 5 and 160),   -- qué se pide u ofrece, SIN nombres ni teléfonos
  estado text not null default 'pendiente' check (estado in ('pendiente', 'enviado', 'descartado')),
  enviado_at timestamptz);

create table if not exists public.emprende_conexiones (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  pedido_id uuid not null references public.vitrina_pedidos(id) on delete cascade,
  proveedor_id uuid not null references public.vitrina_proveedores(id) on delete cascade,
  elegido boolean not null default false, unique (pedido_id, proveedor_id));

create table if not exists public.emprende_correos (
  id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
  tipo text not null check (tipo in ('bienvenida', 'publicada', 'pedido_recibido', 'pedido_nuevo', 'proveedores', 'seguimiento', 'invitacion_empresa')),
  destinatario text not null, nombre text,
  proveedor_id uuid references public.vitrina_proveedores(id) on delete cascade,
  pedido_id uuid references public.vitrina_pedidos(id) on delete cascade,
  estado text not null default 'pendiente' check (estado in ('pendiente', 'enviando', 'enviado', 'error', 'omitido')),
  intentos int not null default 0, tomado_at timestamptz, enviado_at timestamptz);
create unique index if not exists emprende_correos_unico on public.emprende_correos
  (tipo, lower(destinatario), coalesce(proveedor_id, '00000000-0000-0000-0000-000000000000'::uuid), coalesce(pedido_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index if not exists emprende_correos_estado on public.emprende_correos (estado, created_at);

alter table public.vitrina_proveedores add column if not exists baja_correos boolean not null default false;
alter table public.vitrina_pedidos
  add column if not exists token text not null default replace(gen_random_uuid()::text, '-', ''),
  add column if not exists conectado_at timestamptz,
  add column if not exists avisado_at timestamptz,
  add column if not exists resuelto text check (resuelto in ('si', 'en_proceso', 'no'));

alter table public.emprende_config enable row level security;
alter table public.emprende_radar enable row level security;
alter table public.emprende_conexiones enable row level security;
alter table public.emprende_correos enable row level security;
revoke all on public.emprende_config, public.emprende_radar, public.emprende_conexiones, public.emprende_correos from anon, authenticated;
grant select, update on public.emprende_config, public.emprende_radar to authenticated;
grant select on public.emprende_conexiones, public.emprende_correos to authenticated;
create policy emprende_config_admin on public.emprende_config for all to authenticated using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy emprende_radar_admin on public.emprende_radar for all to authenticated using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
create policy emprende_conexiones_admin on public.emprende_conexiones for select to authenticated using (has_role(auth.uid(), 'admin'::app_role));
create policy emprende_correos_admin on public.emprende_correos for select to authenticated using (has_role(auth.uid(), 'admin'::app_role));

insert into privado.claves (nombre, valor) values ('emprende', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) on conflict (nombre) do nothing;

-- Aviso al celular de la administradora (usa el sistema que ya existe).
create or replace function privado.emprende_aviso(p_titulo text, p_cuerpo text) returns void
language sql security definer set search_path to 'public' as $f$
  insert into privado.avisos_equipo (titulo, cuerpo, url, etiqueta) values (left(p_titulo, 80), left(p_cuerpo, 160), '/admin', 'emprende') $f$;

create or replace function privado.emprende_encolar(p_tipo text, p_correo text, p_nombre text, p_prov uuid, p_ped uuid) returns void
language sql security definer set search_path to 'public' as $f$
  insert into emprende_correos (tipo, destinatario, nombre, proveedor_id, pedido_id)
  select p_tipo, lower(trim(p_correo)), left(p_nombre, 120), p_prov, p_ped where coalesce(trim(p_correo), '') <> ''
  on conflict do nothing $f$;

-- Al inscribirse: si la ficha está completa y limpia, se publica sola (sin sellos). Si no, espera a Kim.
create or replace function privado.emprende_prov_antes() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
declare t text := lower(concat_ws(' ', new.nombre_comercial, new.servicios, new.descripcion));
begin
  if (select auto_publicar from emprende_config where id = 1) and new.estado = 'pendiente'
     and new.correo is not null and length(new.servicios) >= 15 and length(coalesce(new.descripcion, '')) >= 40
     and concat_ws(' ', new.nombre_comercial, new.servicios) !~* 'https?://|www\.'
     and t !~ '(casino|apuesta|pr[eé]stamo|cripto|bitcoin|escort|sexual|er[oó]tic|adult[oa]s|arma[s]? de fuego|multinivel|piramid|hazte rico|gana dinero|visa americana|marihuana)'
     and new.categoria in ('celebraciones','comida','uniformes','foto','talleres','digital','eventos','local','oficina','tecnologia','transporte','especializados')
  then new.estado := 'aprobado'; end if;
  return new;
end $f$;
create or replace function privado.emprende_prov_despues() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
begin
  if tg_op = 'INSERT' then
    insert into consentimientos (formulario, fila_id, contacto, version) values ('emprende_proveedor', new.id::text, left(coalesce(new.correo, new.whatsapp), 200), new.version_terminos);
    perform privado.emprende_encolar('bienvenida', new.correo, new.responsable, new.id, null);
    perform privado.emprende_aviso('Nuevo proveedor en Emprende', new.nombre_comercial || case when new.estado = 'aprobado' then ': ya está publicado. Falta verificarlo.' else ': espera tu aprobación.' end);
  elsif new.estado = 'aprobado' and old.estado = 'pendiente' then
    perform privado.emprende_encolar('publicada', new.correo, new.responsable, new.id, null);
  end if;
  return new;
end $f$;
create or replace function privado.emprende_ped_despues() returns trigger
language plpgsql security definer set search_path to 'public' as $f$
begin
  insert into consentimientos (formulario, fila_id, contacto, version) values ('emprende_pedido', new.id::text, left(coalesce(new.correo, new.whatsapp), 200), 'v1-2026-12-21');
  perform privado.emprende_encolar('pedido_recibido', new.correo, new.contacto, null, new.id);
  return new;
end $f$;
create or replace trigger tr_a_sisalril before insert or update on public.vitrina_proveedores for each row execute function privado.bloquear_sisalril_fila('todo');
create or replace trigger tr_a_sisalril before insert or update on public.vitrina_pedidos for each row execute function privado.bloquear_sisalril_fila('todo');
create or replace trigger tr_b_publicar before insert on public.vitrina_proveedores for each row execute function privado.emprende_prov_antes();
create or replace trigger tr_z_emprende after insert or update of estado on public.vitrina_proveedores for each row execute function privado.emprende_prov_despues();
create or replace trigger tr_z_emprende after insert on public.vitrina_pedidos for each row execute function privado.emprende_ped_despues();

-- Conecta un pedido con hasta 3 proveedores publicados que cumplen. Devuelve cuántos agregó.
create or replace function privado.emprende_conectar(p_pedido uuid) returns int
language plpgsql security definer set search_path to 'public' as $f$
declare p vitrina_pedidos; v record; ya int; n int := 0;
begin
  select * into p from vitrina_pedidos where id = p_pedido for update;
  if p.id is null or p.estado = 'cerrado' then return 0; end if;
  select count(*) into ya from emprende_conexiones where pedido_id = p.id;
  for v in
    select x.* from vitrina_proveedores x
    where x.estado = 'aprobado' and x.categoria = p.categoria and (x.provincia = p.provincia or x.cubre_todo_pais)
      and (p.registro is null or p.registro = any(x.registros_ok))
      and right(regexp_replace(x.whatsapp, '\D', '', 'g'), 10) is distinct from right(regexp_replace(coalesce(p.whatsapp, ''), '\D', '', 'g'), 10)
      and not exists (select 1 from emprende_conexiones c where c.pedido_id = p.id and c.proveedor_id = x.id)
    order by (p.sector is not null and p.sector = any(x.sectores)) desc, vitrina_indice(x) desc,
      (select count(*) from emprende_conexiones c where c.proveedor_id = x.id and c.created_at > now() - interval '30 days'), x.created_at
    limit greatest(3 - ya, 0)
  loop
    insert into emprende_conexiones (pedido_id, proveedor_id) values (p.id, v.id);
    if not v.baja_correos then perform privado.emprende_encolar('pedido_nuevo', v.correo, v.responsable, v.id, p.id); end if;
    n := n + 1;
  end loop;
  if n > 0 then
    update vitrina_pedidos set estado = 'conectado', conectado_at = coalesce(conectado_at, now()) where id = p.id;
    perform privado.emprende_encolar('proveedores', p.correo, p.contacto, null, p.id);
    perform privado.emprende_aviso('Pedido conectado en Emprende', p.empresa || ': ' || n || case when n = 1 then ' proveedor.' else ' proveedores.' end || case when p.correo is null then ' Sin correo: envíaselos por WhatsApp.' else '' end);
  end if;
  return n;
end $f$;

create or replace function public.emprende_conectar_ahora(p_pedido uuid) returns int
language plpgsql security definer set search_path to 'public' as $f$
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'Solo administración.' using errcode = '42501'; end if;
  return privado.emprende_conectar(p_pedido);
end $f$;

-- La rueda: cada 10 minutos conecta, avisa, programa seguimientos, limpia el radar y dispara los correos.
create or replace function privado.emprende_rueda() returns void
language plpgsql security definer set search_path to 'public' as $f$
declare c emprende_config; p record; h int := extract(hour from now() at time zone 'America/Santo_Domingo');
begin
  select * into c from emprende_config where id = 1;
  if c.auto_conectar then
    for p in select id from vitrina_pedidos where estado = 'nuevo' and created_at > now() - interval '14 days' order by created_at limit 50 loop
      begin perform privado.emprende_conectar(p.id); exception when others then raise warning 'emprende_conectar %: %', p.id, sqlerrm; end;
    end loop;
  end if;
  for p in update vitrina_pedidos set avisado_at = now() where estado = 'nuevo' and avisado_at is null returning empresa, necesita loop
    perform privado.emprende_aviso('Pedido sin proveedor en Emprende', p.empresa || ': ' || p.necesita);
  end loop;
  insert into emprende_correos (tipo, destinatario, nombre, pedido_id)
    select 'seguimiento', lower(correo), contacto, id from vitrina_pedidos
    where estado = 'conectado' and resuelto is null and correo is not null and conectado_at between now() - interval '21 days' and now() - interval '7 days'
  on conflict do nothing;
  delete from emprende_radar where created_at < now() - interval '30 days';
  update emprende_correos set estado = 'error' where estado = 'enviando' and tomado_at < now() - interval '30 minutes';
  update emprende_correos set estado = 'omitido' where estado = 'pendiente' and created_at < now() - interval '15 days';
  if c.correos_activos and h between 7 and 20 and exists (select 1 from emprende_correos where estado = 'pendiente') then
    perform net.http_get(url := 'https://enlacelaboralrd.com/api/emprende-correos?clave=' || (select valor from privado.claves where nombre = 'emprende'), timeout_milliseconds := 55000);
  end if;
end $f$;

-- El sitio toma un lote (lo marca «enviando» para que nunca salga doble) y luego dice qué salió.
create or replace function public.emprende_correos_tomar(p_clave text) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare c emprende_config; libres int; r jsonb;
begin
  if p_clave is null or not exists (select 1 from privado.claves where nombre = 'emprende' and valor = p_clave) then raise exception 'clave'; end if;
  select * into c from emprende_config where id = 1 for update;
  if not c.correos_activos then return '[]'::jsonb; end if;
  select c.tope_diario - count(*) into libres from emprende_correos
    where estado in ('enviado', 'enviando') and (coalesce(enviado_at, tomado_at) at time zone 'America/Santo_Domingo')::date = (now() at time zone 'America/Santo_Domingo')::date;
  with t as (
    update emprende_correos set estado = 'enviando', tomado_at = now(), intentos = intentos + 1
    where id in (select id from emprende_correos where estado = 'pendiente' order by (tipo = 'invitacion_empresa'), created_at limit greatest(least(libres, 15), 0) for update skip locked)
    returning *)
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'tipo', t.tipo, 'correo', t.destinatario, 'nombre', t.nombre,
    'proveedor', (select jsonb_build_object('slug', v.slug, 'nombre', v.nombre_comercial, 'categoria', v.categoria, 'estado', v.estado, 'fundador', v.fundador, 'token', v.token, 'indice', vitrina_indice(v)) from vitrina_proveedores v where v.id = t.proveedor_id),
    'pedido', (select jsonb_build_object('empresa', p.empresa, 'contacto', p.contacto, 'correo', p.correo, 'whatsapp', p.whatsapp, 'categoria', p.categoria, 'necesita', p.necesita, 'cantidad', p.cantidad, 'para_cuando', p.para_cuando, 'provincia', p.provincia, 'presupuesto', p.presupuesto, 'token', p.token) from vitrina_pedidos p where p.id = t.pedido_id),
    'opciones', (select coalesce(jsonb_agg(jsonb_build_object('slug', v.slug, 'nombre', v.nombre_comercial, 'servicios', v.servicios, 'whatsapp', v.whatsapp, 'indice', vitrina_indice(v)) order by vitrina_indice(v) desc), '[]'::jsonb)
       from emprende_conexiones k join vitrina_proveedores v on v.id = k.proveedor_id where k.pedido_id = t.pedido_id and t.tipo in ('proveedores', 'seguimiento')))), '[]'::jsonb) into r from t;
  return r;
end $f$;
create or replace function public.emprende_correos_marcar(p_clave text, p_canal text, p_filas jsonb) returns void
language plpgsql security definer set search_path to 'public' as $f$
declare n int;
begin
  if p_clave is null or not exists (select 1 from privado.claves where nombre = 'emprende' and valor = p_clave) then raise exception 'clave'; end if;
  update emprende_correos e set estado = case when (x->>'ok')::boolean then 'enviado' when e.intentos >= 3 then 'error' else 'pendiente' end,
    enviado_at = case when (x->>'ok')::boolean then now() end
  from jsonb_array_elements(p_filas) x where e.id = (x->>'id')::uuid and e.estado = 'enviando';
  select count(*) into n from jsonb_array_elements(p_filas) x where (x->>'ok')::boolean;
  if n > 0 then
    insert into privado.correos_log (canal, tipo, destinatario, asunto)
      select left(p_canal, 20), 'emprende', e.destinatario, left(x->>'asunto', 300) from jsonb_array_elements(p_filas) x join emprende_correos e on e.id = (x->>'id')::uuid where (x->>'ok')::boolean;
    insert into privado.alertas_canal (canal, enviados) values (left(p_canal, 20), n) on conflict (dia, canal) do update set enviados = privado.alertas_canal.enviados + excluded.enviados;
  end if;
end $f$;

-- Página personal (enlace del correo): darse de baja o decir si se resolvió.
create or replace function public.emprende_gestion(p_token text, p_accion text default 'ver', p_dato text default null, p_elegido text default null) returns jsonb
language plpgsql security definer set search_path to 'public' as $f$
declare v vitrina_proveedores; p vitrina_pedidos;
begin
  if length(coalesce(p_token, '')) < 32 then return null; end if;
  select * into v from vitrina_proveedores where token = p_token;
  if v.id is not null then
    if p_accion in ('baja', 'alta') then update vitrina_proveedores set baja_correos = (p_accion = 'baja') where id = v.id returning * into v; end if;
    if v.baja_correos then update emprende_correos set estado = 'omitido' where proveedor_id = v.id and estado = 'pendiente'; end if;
    return jsonb_build_object('tipo', 'proveedor', 'nombre', v.nombre_comercial, 'baja', v.baja_correos);
  end if;
  select * into p from vitrina_pedidos where token = p_token;
  if p.id is null then return null; end if;
  if p_accion = 'resultado' and p_dato in ('si', 'en_proceso', 'no') then
    if p.resuelto is distinct from p_dato then
      perform privado.emprende_aviso('Respuesta de un pedido', p.empresa || case p_dato when 'si' then ': ya resolvió.' when 'no' then ': no le resolvieron. Búscale otra opción.' else ': sigue en proceso.' end);
    end if;
    update vitrina_pedidos set resuelto = p_dato, estado = case when p_dato = 'si' then 'cerrado' else estado end where id = p.id returning * into p;
    update emprende_conexiones c set elegido = (x.slug = p_elegido) from vitrina_proveedores x where x.id = c.proveedor_id and c.pedido_id = p.id and p_dato = 'si';
  elsif p_accion = 'baja' then
    update emprende_correos set estado = 'omitido' where pedido_id = p.id and tipo in ('pedido_recibido', 'proveedores', 'seguimiento') and estado = 'pendiente';
    update vitrina_pedidos set estado = 'cerrado' where id = p.id returning * into p;
  end if;
  return jsonb_build_object('tipo', 'pedido', 'necesita', p.necesita, 'resuelto', p.resuelto, 'cerrado', p.estado = 'cerrado',
    'opciones', (select coalesce(jsonb_agg(jsonb_build_object('slug', x.slug, 'nombre', x.nombre_comercial, 'elegido', c.elegido)), '[]'::jsonb) from emprende_conexiones c join vitrina_proveedores x on x.id = c.proveedor_id where c.pedido_id = p.id));
end $f$;

-- Correo de lanzamiento: SOLO empresas con cuenta en Enlace y que no pidieron baja.
create or replace function public.emprende_invitar_empresas(p_enviar boolean default false) returns int
language plpgsql security definer set search_path to 'public' as $f$
declare n int;
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'Solo administración.' using errcode = '42501'; end if;
  if not p_enviar then
    return (select count(distinct lower(contacto_email)) from empresas e where coalesce(contacto_email, '') ~ '@' and not privado.es_sisalril(concat_ws(' ', e.nombre, e.contacto_email)) and not crm_enlace.esta_de_baja(lower(contacto_email)));
  end if;
  insert into emprende_correos (tipo, destinatario, nombre)
    select distinct on (lower(contacto_email)) 'invitacion_empresa', lower(contacto_email), e.nombre from empresas e
    where coalesce(contacto_email, '') ~ '@' and not privado.es_sisalril(concat_ws(' ', e.nombre, e.contacto_email)) and not crm_enlace.esta_de_baja(lower(contacto_email))
  on conflict do nothing;
  get diagnostics n = row_count; return n;
end $f$;

-- El radar guarda enlace, categoría y un resumen sin datos personales (si trae correo o teléfono, se rechaza la fila).
create or replace function privado.emprende_radar_cargar(p jsonb) returns int
language plpgsql security definer set search_path to 'public' as $f$
declare n int;
begin
  insert into emprende_radar (enlace, tipo, categoria, sector, registro, resumen)
  select distinct on (1) split_part(split_part(x->>'enlace', '?', 1), '#', 1), x->>'tipo', left(x->>'categoria', 40), nullif(left(x->>'sector', 40), ''), nullif(left(x->>'registro', 40), ''), left(trim(x->>'resumen'), 160)
  from jsonb_array_elements(p) x
  where x->>'tipo' in ('pide', 'ofrece') and split_part(x->>'enlace', '?', 1) ~ '^https://([a-z]+\.)?linkedin\.com/' and length(trim(x->>'resumen')) >= 5
    and x->>'resumen' !~ '@|\d{3}[ .-]?\d{3}[ .-]?\d{4}' and not privado.es_sisalril(x->>'resumen')
  on conflict (enlace) do nothing;
  get diagnostics n = row_count;
  if n > 0 then perform privado.emprende_aviso('Radar de Emprende', n || case when n = 1 then ' caso nuevo para escribirle.' else ' casos nuevos para escribirles.' end); end if;
  return n;
end $f$;

-- Permisos: lo público, solo lo necesario.
revoke all on function public.emprende_conectar_ahora(uuid), public.emprende_invitar_empresas(boolean), public.emprende_correos_tomar(text), public.emprende_correos_marcar(text, text, jsonb), public.emprende_gestion(text, text, text, text) from public, anon, authenticated;
grant execute on function public.emprende_conectar_ahora(uuid), public.emprende_invitar_empresas(boolean) to authenticated;
grant execute on function public.emprende_correos_tomar(text), public.emprende_correos_marcar(text, text, jsonb), public.emprende_gestion(text, text, text, text) to anon, authenticated;
revoke all on function privado.emprende_aviso(text, text), privado.emprende_encolar(text, text, text, uuid, uuid), privado.emprende_conectar(uuid), privado.emprende_rueda(), privado.emprende_radar_cargar(jsonb) from public, anon, authenticated;

-- Ajustes a funciones que ya existen: la inscripción dice si quedó publicada; «Ver / Borrar sus datos» incluye Emprende.
do $do$
declare d text; e text;
begin
  d := pg_get_functiondef('public.vitrina_inscribir(jsonb)'::regprocedure);
  if d not like '%''estado'', r.estado%' then
    e := replace(d, 'jsonb_build_object(''slug'', r.slug, ''token'', r.token,', 'jsonb_build_object(''slug'', r.slug, ''estado'', r.estado,');
    if e = d then raise exception 'vitrina_inscribir: no encajó'; end if; execute e;
  end if;
  d := pg_get_functiondef('public.datos_persona(text,boolean)'::regprocedure);
  if d not like '%vitrina_proveedores%' then
    e := replace(d, '  select coalesce(jsonb_object_agg(t, k)', $x$  insert into _m select 'vitrina_proveedores', id::text from vitrina_proveedores where (not es_tel and lower(correo)=c) or (es_tel and right(regexp_replace(whatsapp,'\D','','g'),10)=tel);
  insert into _m select 'vitrina_pedidos', id::text from vitrina_pedidos where (not es_tel and lower(correo)=c) or (es_tel and right(regexp_replace(coalesce(whatsapp,''),'\D','','g'),10)=tel);
  select coalesce(jsonb_object_agg(t, k)$x$);
    if e = d then raise exception 'datos_persona 1'; end if; d := e;
    e := replace(d, '  update consentimientos set retirado_at', $x$  delete from vitrina_proveedores where id::text in (select id from _m where t='vitrina_proveedores');
  delete from vitrina_pedidos where id::text in (select id from _m where t='vitrina_pedidos');
  update consentimientos set retirado_at$x$);
    if e = d then raise exception 'datos_persona 2'; end if; execute e;
  end if;
end $do$;

select cron.schedule('emprende-rueda', '*/10 * * * *', 'select privado.emprende_rueda()');
