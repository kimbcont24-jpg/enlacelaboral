-- 29 nov 2026 · «Reclamar empresa» con tres llaves (pedido de Kim: que no lo reclame alguien que no sea dueño o de Gestión Humana).
--
-- HUECO PRINCIPAL CERRADO («puerta del nombre»): mi_empresa_slug() y empresa_audiencia() unían una cuenta verificada a
-- cualquier perfil cuyo slug fuera igual a su nombre. Alguien registrado como «Baxter» y verificado por el camino normal
-- se quedaba con el perfil de Baxter sin pasar por el reclamo. Ahora el perfil solo se une por perfil_slug:
--   · las cuentas verificadas de hoy quedan unidas a mano (backfill), para que nada se rompa;
--   · al verificar una cuenta nueva, se une sola SOLO si nadie más usa ese perfil (sin vacantes de otras fuentes ni opiniones);
--   · si el nombre choca con un perfil existente, tiene que reclamarlo con pruebas.
--
-- RECLAMO NUEVO: quién es (nombre, cargo, teléfono/WhatsApp, LinkedIn), qué empresa (RNC único) y prueba del vínculo
-- (código al correo con el dominio de la empresa; con Gmail, Kim lo valida por LinkedIn y WhatsApp).
-- Kim aprueba con lista obligatoria; queda constancia (quién, cuándo, qué revisó). Al aprobar se avisa al correo público
-- de la empresa y hay 72 h de gracia antes de poder responder opiniones. El público puede reportar un perfil.

-- ───────── 1. Puerta del nombre ─────────
update public.empresas e set perfil_slug = public.empresa_slug(e.nombre)
 where e.verificada and e.perfil_slug is null
   and not exists (select 1 from public.empresas x where x.perfil_slug = public.empresa_slug(e.nombre));

create or replace function public.perfil_libre(p_slug text, p_empresa uuid)
returns boolean language sql stable security definer set search_path to 'public' as $function$
  select p_slug ~ '^[a-z0-9-]{2,120}$'
     and not exists (select 1 from empresas x where x.perfil_slug = p_slug and x.id is distinct from p_empresa)
     and not exists (select 1 from vacantes v where empresa_slug(vacante_empresa(v.etiquetas)) = p_slug and v.empresa_id is distinct from p_empresa)
     and not exists (select 1 from opiniones_empresa o where o.empresa_slug = p_slug)
$function$;
revoke all on function public.perfil_libre(text, uuid) from public, anon;
grant execute on function public.perfil_libre(text, uuid) to authenticated;

create or replace function public.perfil_al_verificar()
returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare s text;
begin
  if new.verificada and not coalesce(old.verificada, false) and new.perfil_slug is null then
    s := empresa_slug(new.nombre);
    if perfil_libre(s, new.id) then new.perfil_slug := s; end if;
  end if;
  return new;
end $function$;
drop trigger if exists tr_zz_perfil_al_verificar on public.empresas;
create trigger tr_zz_perfil_al_verificar before update of verificada on public.empresas
  for each row execute function public.perfil_al_verificar();

create or replace function public.mi_empresa_slug()
returns text language sql stable security definer set search_path to 'public' as $function$
  select e.perfil_slug from empresas e
  where e.owner_id = public.mi_dueno() and e.verificada and e.perfil_slug is not null order by e.created_at limit 1
$function$;

create or replace function public.empresa_audiencia(p_slug text)
returns json language sql stable security definer set search_path to 'public' as $function$
  with v as (
    select id from vacantes
    where estado = 'publicada' and created_at > now() - interval '30 days'
      and empresa_slug(vacante_empresa(etiquetas)) = p_slug
  )
  select json_build_object(
    'vistas', coalesce((select sum(n) from vacante_vistas vv where vv.vacante_id in (select id from v) and vv.dia >= current_date - 30), 0),
    'aplicaciones', (select count(*) from aplicaciones a where a.vacante_id in (select id from v)),
    'seguidores', (select count(*) from seguidores_empresa s where s.slug = p_slug),
    'empresa_id', (select x.id from empresas x
                   where x.verificada and not has_role(x.owner_id, 'admin'::app_role) and x.perfil_slug = p_slug
                   limit 1)
  )
$function$;

-- ───────── 2. RNC único y nada de reclamos «por la puerta de atrás» ─────────
create unique index if not exists empresas_rnc_u on public.empresas (rnc) where rnc <> 'no-aplica';

drop policy if exists solicitudes_owner_insert on public.solicitudes_empresa;
create policy solicitudes_owner_insert on public.solicitudes_empresa for insert
  with check (owner_id = (select public.mi_dueno()) and estado = 'nueva' and tipo <> 'reclamo'
              and exists (select 1 from public.empresas e where e.id = solicitudes_empresa.empresa_id and e.owner_id = (select public.mi_dueno())));

-- ───────── 3. Datos del reclamo ─────────
create table if not exists public.reclamos_perfil (
  solicitud_id uuid primary key references public.solicitudes_empresa(id) on delete cascade,
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  owner_id uuid not null,
  slug text not null,
  perfil_nombre text not null,
  persona_nombre text not null check (length(btrim(persona_nombre)) between 3 and 120),
  cargo text not null check (cargo in ('dueno', 'gerencia', 'gestion_humana', 'reclutamiento', 'otro')),
  cargo_otro text check (cargo_otro is null or length(cargo_otro) <= 80),
  telefono text not null check (telefono ~ '^[0-9]{10,15}$'),
  linkedin text check (linkedin is null or length(linkedin) <= 200),
  correo_cuenta text,
  correo_trabajo text check (correo_trabajo is null or length(correo_trabajo) <= 150),
  dominio_origen text check (dominio_origen is null or dominio_origen in ('sitio_web', 'vacantes')),
  codigo_hash text,
  codigo_expira timestamptz,
  codigo_intentos int not null default 0,
  codigos_enviados int not null default 0,
  ultimo_codigo_at timestamptz,
  correo_verificado_at timestamptz,
  declaracion_at timestamptz not null,
  revision jsonb,
  revisado_por uuid,
  revisado_at timestamptz,
  motivo text check (motivo is null or length(motivo) <= 500),
  gracia_hasta timestamptz,
  created_at timestamptz not null default now()
);
alter table public.reclamos_perfil enable row level security;
drop policy if exists reclamos_admin_select on public.reclamos_perfil;
create policy reclamos_admin_select on public.reclamos_perfil for select using (public.has_role(auth.uid(), 'admin'::public.app_role));
revoke all on public.reclamos_perfil from anon;

create table if not exists privado.avisos_reclamo (
  id uuid primary key default gen_random_uuid(),
  solicitud_id uuid not null references public.solicitudes_empresa(id) on delete cascade,
  correo text not null,
  perfil_nombre text not null,
  slug text not null,
  persona_nombre text not null,
  cargo text not null,
  gracia_hasta timestamptz not null,
  enviado_at timestamptz,
  intentos int not null default 0,
  created_at timestamptz not null default now()
);
alter table privado.avisos_reclamo enable row level security;

create or replace function public.correo_personal(p text)
returns boolean language sql immutable as $function$
  select lower(split_part(coalesce(p, ''), '@', 2)) ~ '^(gmail|googlemail|hotmail|outlook|live|yahoo|ymail|icloud|me|aol|protonmail|proton|msn|gmx|zoho|mail|yandex|hotmail\.es|claro)\.'
$function$;

create or replace function public.dominio_web(p text)
returns text language sql immutable as $function$
  select nullif(regexp_replace(regexp_replace(lower(coalesce(p, '')), '^[a-z]+://', ''), '^www\.|[/:?#].*$', '', 'g'), '')
$function$;

-- El dominio del correo de trabajo ¿es de la empresa? Por su sitio web o por los correos de las vacantes que Enlace reunió.
create or replace function public.reclamo_origen_dominio(p_correo text, p_slug text, p_empresa uuid)
returns text language sql stable security definer set search_path to 'public' as $function$
  with d as (select lower(split_part(p_correo, '@', 2)) dom)
  select case
    when (select dom from d) = '' or correo_personal(p_correo) then null
    when exists (select 1 from empresas e, d where e.id = p_empresa and dominio_web(e.sitio_web) in (d.dom, 'www.' || d.dom)) then 'sitio_web'
    when exists (select 1 from vacantes v, d, unnest(coalesce(v.etiquetas, '{}'::text[])) t
                 where empresa_slug(vacante_empresa(v.etiquetas)) = p_slug and t like 'm:aplicar:%'
                   and lower(t) ~ ('@' || replace(d.dom, '.', '\.') || '($|[^a-z0-9.-])')) then 'vacantes'
    else null end
$function$;
revoke all on function public.reclamo_origen_dominio(text, text, uuid) from public, anon, authenticated;

-- ───────── 4. Pedir el reclamo (desde el panel, con el formulario) ─────────
create or replace function public.reclamar_perfil(
  p_slug text, p_persona text, p_cargo text, p_cargo_otro text, p_telefono text,
  p_linkedin text, p_correo_trabajo text, p_declara boolean)
returns json language plpgsql security definer set search_path to 'public' as $function$
declare e empresas; n text; sid uuid; tel text; li text; ct text; origen text;
begin
  if auth.uid() is null then return json_build_object('estado', 'sesion'); end if;
  if p_slug is null or p_slug !~ '^[a-z0-9-]{2,120}$' then return json_build_object('estado', 'slug'); end if;
  select * into e from empresas where owner_id = auth.uid() limit 1;
  if e.id is null then return json_build_object('estado', 'sin_empresa'); end if;
  n := empresa_por_slug(p_slug);
  if n is null then return json_build_object('estado', 'no_existe'); end if;
  if exists (select 1 from empresas x where x.verificada and x.id <> e.id and x.perfil_slug = p_slug) then return json_build_object('estado', 'ya_reclamada'); end if;
  if e.perfil_slug = p_slug and e.verificada then return json_build_object('estado', 'ya_tuya'); end if;
  if exists (select 1 from solicitudes_empresa s where s.empresa_id = e.id and s.tipo = 'reclamo' and s.estado in ('nueva', 'contactada')) then return json_build_object('estado', 'pendiente'); end if;
  if (select count(*) from solicitudes_empresa s where s.empresa_id = e.id and s.tipo = 'reclamo' and s.created_at > now() - interval '30 days') >= 3 then return json_build_object('estado', 'limite'); end if;

  if coalesce(p_declara, false) is not true then return json_build_object('estado', 'declaracion'); end if;
  if length(btrim(coalesce(p_persona, ''))) < 3 or btrim(p_persona) !~ '\s' then return json_build_object('estado', 'persona'); end if;
  if p_cargo is null or p_cargo not in ('dueno', 'gerencia', 'gestion_humana', 'reclutamiento', 'otro') then return json_build_object('estado', 'cargo'); end if;
  if p_cargo = 'otro' and length(btrim(coalesce(p_cargo_otro, ''))) < 3 then return json_build_object('estado', 'cargo'); end if;
  tel := regexp_replace(coalesce(p_telefono, ''), '[^0-9]', '', 'g');
  if length(tel) = 10 and tel ~ '^(809|829|849)' then tel := '1' || tel; end if;
  if tel !~ '^[0-9]{10,15}$' then return json_build_object('estado', 'telefono'); end if;
  li := nullif(btrim(coalesce(p_linkedin, '')), '');
  if li is not null then
    if li !~* '^https?://' then li := 'https://' || li; end if;
    if li !~* '^https://([a-z]{2,3}\.)?linkedin\.com/in/[^/?#\s]{2,100}/?([?#].*)?$' then return json_build_object('estado', 'linkedin'); end if;
    li := regexp_replace(li, '[?#].*$', '');
  end if;
  ct := nullif(lower(btrim(coalesce(p_correo_trabajo, ''))), '');
  if ct is not null then
    if ct !~ '^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$' then return json_build_object('estado', 'correo'); end if;
    if correo_personal(ct) then ct := null; end if; -- un Gmail no prueba el vínculo: se valida por LinkedIn/WhatsApp
  end if;
  origen := case when ct is null then null else reclamo_origen_dominio(ct, p_slug, e.id) end;

  insert into solicitudes_empresa (empresa_id, owner_id, tipo, detalle)
    values (e.id, auth.uid(), 'reclamo', left(p_slug || ' · ' || n, 480)) returning id into sid;
  insert into reclamos_perfil (solicitud_id, empresa_id, owner_id, slug, perfil_nombre, persona_nombre, cargo, cargo_otro, telefono, linkedin,
                               correo_cuenta, correo_trabajo, dominio_origen, declaracion_at)
    values (sid, e.id, auth.uid(), p_slug, n, left(btrim(p_persona), 120), p_cargo, nullif(left(btrim(coalesce(p_cargo_otro, '')), 80), ''),
            tel, li, (select u.email from auth.users u where u.id = auth.uid()), ct, origen, now());
  return json_build_object('estado', 'ok', 'codigo', ct is not null, 'dominio', origen, 'correo', ct);
end $function$;
revoke all on function public.reclamar_perfil(text, text, text, text, text, text, text, boolean) from public, anon;
grant execute on function public.reclamar_perfil(text, text, text, text, text, text, text, boolean) to authenticated;

-- El reclamo viejo (solo slug) ya no se usa: pide el formulario.
create or replace function public.reclamar_empresa(p_slug text)
returns text language sql security definer set search_path to 'public' as $function$ select 'formulario'::text $function$;

-- Estado del reclamo para el panel (sin el código).
create or replace function public.reclamo_mio()
returns json language sql stable security definer set search_path to 'public' as $function$
  select json_build_object('solicitud', r.solicitud_id, 'slug', r.slug, 'perfil', r.perfil_nombre, 'estado', s.estado,
    'correo_trabajo', r.correo_trabajo, 'dominio', r.dominio_origen, 'verificado', r.correo_verificado_at is not null,
    'codigo_activo', r.codigo_expira > now(), 'enviados', r.codigos_enviados, 'gracia_hasta', r.gracia_hasta, 'motivo', r.motivo,
    'cargo', r.cargo, 'creado', r.created_at)
  from reclamos_perfil r join solicitudes_empresa s on s.id = r.solicitud_id
  where r.empresa_id = (select e.id from empresas e where e.owner_id = public.mi_dueno() limit 1)
  order by r.created_at desc limit 1
$function$;
revoke all on function public.reclamo_mio() from public, anon;
grant execute on function public.reclamo_mio() to authenticated;

-- ───────── 5. Código al correo de trabajo ─────────
-- Lo llama el servidor (/api/reclamo-codigo) con la clave interna y la sesión de la persona: el código nunca llega al navegador.
create or replace function public.reclamo_codigo_preparar(p_clave text)
returns json language plpgsql security definer set search_path to 'public' as $function$
declare r reclamos_perfil; c text;
begin
  if p_clave is null or not exists (select 1 from privado.claves k where k.nombre = 'aplicaciones' and k.valor = p_clave) then raise exception 'clave'; end if;
  if auth.uid() is null then return json_build_object('estado', 'sesion'); end if;
  select r2.* into r from reclamos_perfil r2 join solicitudes_empresa s on s.id = r2.solicitud_id
   where r2.owner_id = auth.uid() and s.estado in ('nueva', 'contactada') order by r2.created_at desc limit 1;
  if r.solicitud_id is null then return json_build_object('estado', 'sin_reclamo'); end if;
  if r.correo_trabajo is null then return json_build_object('estado', 'sin_correo'); end if;
  if r.correo_verificado_at is not null then return json_build_object('estado', 'ya_verificado'); end if;
  if r.ultimo_codigo_at > now() - interval '60 seconds' then return json_build_object('estado', 'espera'); end if;
  if r.codigos_enviados >= 5 then return json_build_object('estado', 'limite'); end if;
  c := lpad((floor(random() * 1000000))::int::text, 6, '0');
  update reclamos_perfil set codigo_hash = encode(extensions.digest(c || ':' || r.solicitud_id::text, 'sha256'), 'hex'),
         codigo_expira = now() + interval '15 minutes', codigo_intentos = 0, codigos_enviados = codigos_enviados + 1, ultimo_codigo_at = now()
   where solicitud_id = r.solicitud_id;
  return json_build_object('estado', 'ok', 'correo', r.correo_trabajo, 'codigo', c, 'perfil', r.perfil_nombre, 'persona', r.persona_nombre);
end $function$;
revoke all on function public.reclamo_codigo_preparar(text) from public, anon;
grant execute on function public.reclamo_codigo_preparar(text) to authenticated;

create or replace function public.reclamo_verificar_codigo(p_codigo text)
returns text language plpgsql security definer set search_path to 'public' as $function$
declare r reclamos_perfil;
begin
  if auth.uid() is null then return 'sesion'; end if;
  select r2.* into r from reclamos_perfil r2 join solicitudes_empresa s on s.id = r2.solicitud_id
   where r2.owner_id = auth.uid() and s.estado in ('nueva', 'contactada') order by r2.created_at desc limit 1;
  if r.solicitud_id is null then return 'sin_reclamo'; end if;
  if r.correo_verificado_at is not null then return 'ok'; end if;
  if r.codigo_hash is null then return 'sin_codigo'; end if;
  if r.codigo_intentos >= 5 then return 'intentos'; end if;
  if r.codigo_expira < now() then return 'vencido'; end if;
  if encode(extensions.digest(regexp_replace(coalesce(p_codigo, ''), '[^0-9]', '', 'g') || ':' || r.solicitud_id::text, 'sha256'), 'hex') <> r.codigo_hash then
    update reclamos_perfil set codigo_intentos = codigo_intentos + 1 where solicitud_id = r.solicitud_id;
    return 'mal';
  end if;
  update reclamos_perfil set correo_verificado_at = now(), codigo_hash = null, codigo_expira = null where solicitud_id = r.solicitud_id;
  return 'ok';
end $function$;
revoke all on function public.reclamo_verificar_codigo(text) from public, anon;
grant execute on function public.reclamo_verificar_codigo(text) to authenticated;

-- ───────── 6. Decisión de Kim (con lista obligatoria y constancia) ─────────
create or replace function public.aprobar_reclamo(p_solicitud uuid, p_revision jsonb)
returns json language plpgsql security definer set search_path to 'public' as $function$
declare r reclamos_perfil; s solicitudes_empresa; n int := 0;
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'Solo la administradora' using errcode = '42501'; end if;
  select * into s from solicitudes_empresa where id = p_solicitud and tipo = 'reclamo';
  if s.id is null or s.estado not in ('nueva', 'contactada') then return json_build_object('estado', 'no_pendiente'); end if;
  select * into r from reclamos_perfil where solicitud_id = p_solicitud;
  if r.solicitud_id is null then return json_build_object('estado', 'sin_datos'); end if;
  if coalesce((p_revision->>'rnc')::boolean, false) is not true
     or coalesce((p_revision->>'persona')::boolean, false) is not true
     or coalesce((p_revision->>'vinculo')::boolean, false) is not true then
    return json_build_object('estado', 'lista');
  end if;
  if exists (select 1 from empresas x where x.perfil_slug = r.slug and x.id <> r.empresa_id) then return json_build_object('estado', 'ya_reclamada'); end if;
  update empresas set perfil_slug = r.slug, verificada = true where id = r.empresa_id;
  update solicitudes_empresa set estado = 'pagada' where id = p_solicitud;
  update reclamos_perfil set revision = p_revision || jsonb_build_object('correo_verificado', r.correo_verificado_at is not null, 'dominio', r.dominio_origen),
         revisado_por = auth.uid(), revisado_at = now(), gracia_hasta = now() + interval '72 hours'
   where solicitud_id = p_solicitud;
  -- Aviso al contacto público de la empresa (correos de sus vacantes en Enlace), sin el de quien reclamó.
  insert into privado.avisos_reclamo (solicitud_id, correo, perfil_nombre, slug, persona_nombre, cargo, gracia_hasta)
  select p_solicitud, c, r.perfil_nombre, r.slug, r.persona_nombre, coalesce(r.cargo_otro, r.cargo), now() + interval '72 hours'
    from (select distinct lower(m[1]) c
            from vacantes v, unnest(coalesce(v.etiquetas, '{}'::text[])) t, regexp_matches(t, '([A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z0-9.-]+)', 'g') m
           where empresa_slug(vacante_empresa(v.etiquetas)) = r.slug and t like 'm:aplicar:%'
             and v.created_at > now() - interval '365 days') q
   where c is distinct from lower(coalesce(r.correo_trabajo, '')) and c is distinct from lower(coalesce(r.correo_cuenta, ''))
   limit 3;
  get diagnostics n = row_count;
  return json_build_object('estado', 'ok', 'avisos', n, 'slug', r.slug);
end $function$;
revoke all on function public.aprobar_reclamo(uuid, jsonb) from public, anon;
grant execute on function public.aprobar_reclamo(uuid, jsonb) to authenticated;

create or replace function public.rechazar_reclamo(p_solicitud uuid, p_motivo text)
returns text language plpgsql security definer set search_path to 'public' as $function$
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'Solo la administradora' using errcode = '42501'; end if;
  update solicitudes_empresa set estado = 'descartada' where id = p_solicitud and tipo = 'reclamo' and estado in ('nueva', 'contactada');
  if not found then return 'no_pendiente'; end if;
  update reclamos_perfil set revisado_por = auth.uid(), revisado_at = now(), motivo = nullif(left(btrim(coalesce(p_motivo, '')), 500), ''),
         codigo_hash = null, codigo_expira = null
   where solicitud_id = p_solicitud;
  return 'ok';
end $function$;
revoke all on function public.rechazar_reclamo(uuid, text) from public, anon;
grant execute on function public.rechazar_reclamo(uuid, text) to authenticated;

-- Avisos a la empresa (los envía el servidor con Resend).
create or replace function public.reclamo_avisos_pendientes(p_clave text)
returns setof privado.avisos_reclamo language plpgsql security definer set search_path to 'public' as $function$
begin
  if p_clave is null or not exists (select 1 from privado.claves k where k.nombre = 'aplicaciones' and k.valor = p_clave) then raise exception 'clave'; end if;
  return query select * from privado.avisos_reclamo where enviado_at is null and intentos < 5 order by created_at limit 20;
end $function$;
revoke all on function public.reclamo_avisos_pendientes(text) from public, anon;
grant execute on function public.reclamo_avisos_pendientes(text) to anon, authenticated;

create or replace function public.reclamo_avisos_marcar(p_clave text, p_enviados uuid[], p_fallidos uuid[])
returns void language plpgsql security definer set search_path to 'public' as $function$
begin
  if p_clave is null or not exists (select 1 from privado.claves k where k.nombre = 'aplicaciones' and k.valor = p_clave) then raise exception 'clave'; end if;
  update privado.avisos_reclamo set enviado_at = now() where id = any(coalesce(p_enviados, '{}'));
  update privado.avisos_reclamo set intentos = intentos + 1 where id = any(coalesce(p_fallidos, '{}'));
end $function$;
revoke all on function public.reclamo_avisos_marcar(text, uuid[], uuid[]) from public, anon;
grant execute on function public.reclamo_avisos_marcar(text, uuid[], uuid[]) to anon, authenticated;

-- ───────── 7. 72 h de gracia para responder opiniones ─────────
create or replace function public.responder_opinion(p_id uuid, p_texto text)
returns void language plpgsql security definer set search_path to 'public' as $function$
declare _slug text := public.mi_empresa_slug(); _g timestamptz;
begin
  if _slug is null then raise exception 'Solo una empresa verificada puede responder.' using errcode = '42501'; end if;
  select max(r.gracia_hasta) into _g from reclamos_perfil r join empresas e on e.id = r.empresa_id
   where e.owner_id = public.mi_dueno() and r.slug = _slug;
  if _g > now() then
    raise exception 'Podrás responder opiniones desde el %.', to_char(_g at time zone 'America/Santo_Domingo', 'DD/MM HH12:MI AM') using errcode = '42501';
  end if;
  update opiniones_empresa set respuesta = public.opinion_texto(p_texto, 600),
    respuesta_at = case when public.opinion_texto(p_texto, 600) is null then null else now() end
  where id = p_id and empresa_slug = _slug and estado = 'publicada';
  if not found then raise exception 'No encontramos esa opinión.' using errcode = '22023'; end if;
end $function$;

-- ───────── 8. El público puede reportar un perfil ─────────
alter table public.solicitudes_datos drop constraint if exists solicitudes_datos_tipo_check;
alter table public.solicitudes_datos add constraint solicitudes_datos_tipo_check
  check (tipo = any (array['ver', 'corregir', 'borrar', 'otra', 'contacto', 'denuncia', 'empresa', 'acceso', 'cuenta_equivocada', 'ayuda', 'perfil']));
