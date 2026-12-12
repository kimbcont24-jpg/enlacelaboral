-- Talento Listo (12 dic 2026). Pedido de Kim: que el Banco de Talento esté vivo y que las empresas puedan pedir
-- «candidatos listos»: Enlace contacta a los inscritos (doble sí) y le envía a la empresa una terna de 3 a 5 personas
-- que ya dijeron que sí, con su ficha. No envía correos: todo va por enlaces de WhatsApp que Kim abre con un toque.
--
-- Piezas:
--  · ternas               → pedido de la empresa (público, con enlace privado para seguir el estado)
--  · terna_invitaciones   → cada persona invitada a una terna (enlace privado de un toque: «Me interesa / Ahora no»)
--  · banco_seguir         → «¿Sigues buscando?» cada 30 días (sigo / conseguí / pausa)
--  · reenvio_pendientes   → ahora dice cuántos candidatos le enviamos a esa empresa en los últimos 30 días
-- Regla: el contacto de una persona solo llega a la empresa si esa persona dijo que sí a ESA terna (Ley 172-13).

alter table public.banco_elegibles add column if not exists sigues_preguntado_at timestamptz;

create table if not exists public.ternas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  pedido_por uuid,
  empresa text not null check (length(empresa) between 2 and 140),
  rnc text,
  contacto_nombre text not null check (length(contacto_nombre) between 2 and 120),
  contacto_correo text check (contacto_correo is null or contacto_correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  contacto_whatsapp text check (contacto_whatsapp is null or contacto_whatsapp ~ '^[0-9]{10,15}$'),
  puesto text not null check (length(puesto) between 2 and 120),
  area text not null,
  provincia text not null,
  nivel text,
  salario text,
  modalidad text,
  horario text,
  requisitos text,
  cantidad int not null default 3 check (cantidad between 1 and 5),
  tipo text not null default 'operativa' check (tipo in ('operativa', 'profesional')),
  confidencial boolean not null default false,
  gratis boolean not null default true,
  verificada boolean not null default false,
  estado text not null default 'nueva' check (estado in ('nueva', 'armando', 'enviada', 'cerrada', 'descartada')),
  enviada_at timestamptz,
  nota_interna text,
  origen text,
  consentimiento_at timestamptz not null default now(),
  constraint terna_contacto check (contacto_correo is not null or contacto_whatsapp is not null)
);
create index if not exists ternas_estado on public.ternas (estado, created_at desc);

create table if not exists public.terna_invitaciones (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  terna_id uuid not null references public.ternas(id) on delete cascade,
  banco_id uuid not null references public.banco_elegibles(id) on delete cascade,
  token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'si', 'no', 'sin_respuesta')),
  invitado_at timestamptz,
  respondio_at timestamptz,
  en_terna boolean not null default false,
  nota text,
  puntaje int,
  resultado text check (resultado is null or resultado in ('entrevista', 'contratado', 'no_encaja')),
  resultado_at timestamptz,
  unique (terna_id, banco_id)
);
create index if not exists terna_inv_terna on public.terna_invitaciones (terna_id);
create index if not exists terna_inv_banco on public.terna_invitaciones (banco_id);

alter table public.ternas enable row level security;
alter table public.terna_invitaciones enable row level security;
revoke all on public.ternas, public.terna_invitaciones from anon, authenticated;
grant select, insert, update, delete on public.ternas, public.terna_invitaciones to authenticated;
drop policy if exists ternas_admin on public.ternas;
create policy ternas_admin on public.ternas for all to authenticated
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));
drop policy if exists terna_inv_admin on public.terna_invitaciones;
create policy terna_inv_admin on public.terna_invitaciones for all to authenticated
  using (has_role(auth.uid(), 'admin'::app_role)) with check (has_role(auth.uid(), 'admin'::app_role));

-- La empresa pide su terna (con o sin cuenta). La primera de cada correo/WhatsApp es gratis.
create or replace function public.terna_solicitar(p jsonb)
returns text language plpgsql security definer set search_path to 'public' as $f$
declare
  v_correo text := nullif(lower(trim(p->>'correo')), '');
  v_wa text := nullif(regexp_replace(coalesce(p->>'whatsapp', ''), '\D', '', 'g'), '');
  v_tipo text := case when p->>'tipo' = 'profesional' then 'profesional' else 'operativa' end;
  v_token text; recientes int; previas int;
begin
  if coalesce((p->>'acepta')::boolean, false) is not true then raise exception 'sin_consentimiento'; end if;
  if v_correo is null and v_wa is null then raise exception 'sin_contacto'; end if;
  if v_wa is not null and length(v_wa) = 10 then v_wa := '1' || v_wa; end if;
  if length(trim(coalesce(p->>'empresa', ''))) < 2 or length(trim(coalesce(p->>'contacto', ''))) < 2
     or length(trim(coalesce(p->>'puesto', ''))) < 2 or coalesce(p->>'area', '') = '' or coalesce(p->>'provincia', '') = '' then
    raise exception 'faltan_datos';
  end if;
  select count(*) into recientes from ternas where created_at > now() - interval '10 minutes';
  if recientes > 20 then raise exception 'intenta_luego'; end if;
  select count(*) into previas from ternas
   where estado <> 'descartada' and ((v_correo is not null and lower(contacto_correo) = v_correo) or (v_wa is not null and contacto_whatsapp = v_wa));

  insert into ternas (pedido_por, empresa, rnc, contacto_nombre, contacto_correo, contacto_whatsapp, puesto, area, provincia, nivel,
    salario, modalidad, horario, requisitos, cantidad, tipo, confidencial, gratis, origen)
  values (auth.uid(), left(trim(p->>'empresa'), 140), nullif(left(regexp_replace(coalesce(p->>'rnc', ''), '[^0-9-]', '', 'g'), 20), ''),
    left(trim(p->>'contacto'), 120), v_correo, v_wa, left(trim(p->>'puesto'), 120), left(p->>'area', 60), left(p->>'provincia', 60),
    nullif(left(p->>'nivel', 40), ''), nullif(left(trim(p->>'salario'), 80), ''), nullif(left(p->>'modalidad', 40), ''),
    nullif(left(trim(p->>'horario'), 120), ''), nullif(left(trim(p->>'requisitos'), 800), ''),
    least(greatest(coalesce((p->>'cantidad')::int, 3), 1), 5), v_tipo, coalesce((p->>'confidencial')::boolean, false),
    previas = 0, nullif(left(p->>'origen', 60), ''))
  returning token into v_token;
  return v_token;
end $f$;
revoke all on function public.terna_solicitar(jsonb) from public;
grant execute on function public.terna_solicitar(jsonb) to anon, authenticated;

-- La empresa ve su pedido con su enlace privado. Los candidatos (con contacto) solo aparecen cuando la terna
-- está enviada, y solo los que dijeron que sí y Kim incluyó.
create or replace function public.terna_ver(p_token text)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select case when t.id is null then null else jsonb_build_object(
    'empresa', t.empresa, 'puesto', t.puesto, 'area', t.area, 'provincia', t.provincia, 'cantidad', t.cantidad,
    'tipo', t.tipo, 'gratis', t.gratis, 'estado', t.estado, 'creada', t.created_at, 'enviada', t.enviada_at,
    'invitados', (select count(*) from terna_invitaciones i where i.terna_id = t.id and i.invitado_at is not null),
    'interesados', (select count(*) from terna_invitaciones i where i.terna_id = t.id and i.estado = 'si'),
    'candidatos', case when t.estado in ('enviada', 'cerrada') then coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', i.id, 'nombre', b.nombre, 'puesto', b.puesto, 'area', b.area, 'provincia', b.provincia, 'nivel', b.nivel,
        'experiencia', b.experiencia, 'estudios', b.estudios, 'habilidades', b.habilidades, 'disponibilidad', b.disponibilidad,
        'modalidad', b.modalidad, 'movilidad', b.movilidad, 'resumen', b.resumen, 'linkedin', b.linkedin,
        'whatsapp', b.whatsapp, 'correo', b.correo, 'nota', i.nota, 'resultado', i.resultado, 'respondio', i.respondio_at
      ) order by i.puntaje desc nulls last, i.respondio_at)
      from terna_invitaciones i join banco_elegibles b on b.id = i.banco_id
      where i.terna_id = t.id and i.en_terna and i.estado = 'si'), '[]'::jsonb) else '[]'::jsonb end
  ) end
  from (select 1) x left join ternas t on t.token = p_token
$f$;
revoke all on function public.terna_ver(text) from public;
grant execute on function public.terna_ver(text) to anon, authenticated;

-- La empresa cuenta qué pasó con cada persona (entrevista, contratada, no encaja). Es lo que nos deja medir y mejorar.
create or replace function public.terna_resultado(p_token text, p_inv uuid, p_resultado text)
returns boolean language plpgsql security definer set search_path to 'public' as $f$
declare n int;
begin
  if p_resultado not in ('entrevista', 'contratado', 'no_encaja') then return false; end if;
  update terna_invitaciones i set resultado = p_resultado, resultado_at = now()
    from ternas t where t.id = i.terna_id and t.token = p_token and i.id = p_inv and i.en_terna and i.estado = 'si';
  get diagnostics n = row_count;
  if n > 0 and p_resultado = 'contratado' then
    update banco_elegibles b set estado = 'colocado', updated_at = now() from terna_invitaciones i where i.id = p_inv and b.id = i.banco_id;
  end if;
  return n > 0;
end $f$;
revoke all on function public.terna_resultado(text, uuid, text) from public;
grant execute on function public.terna_resultado(text, uuid, text) to anon, authenticated;

-- La persona invitada ve la oportunidad con su enlace privado (sin datos de otras personas).
create or replace function public.oportunidad_ver(p_token text)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select case when i.id is null then null else jsonb_build_object(
    'nombre', split_part(b.nombre, ' ', 1), 'estado', i.estado, 'terna_estado', t.estado,
    'empresa', case when t.confidencial then null else t.empresa end,
    'puesto', t.puesto, 'area', t.area, 'provincia', t.provincia, 'nivel', t.nivel, 'salario', t.salario,
    'modalidad', t.modalidad, 'horario', t.horario, 'requisitos', t.requisitos, 'verificada', t.verificada
  ) end
  from (select 1) x left join terna_invitaciones i on i.token = p_token
  left join ternas t on t.id = i.terna_id left join banco_elegibles b on b.id = i.banco_id
$f$;
revoke all on function public.oportunidad_ver(text) from public;
grant execute on function public.oportunidad_ver(text) to anon, authenticated;

-- «Me interesa» / «Ahora no». Responder también cuenta como «sigo buscando» (el banco se mantiene vivo).
create or replace function public.oportunidad_responder(p_token text, p_si boolean)
returns text language plpgsql security definer set search_path to 'public' as $f$
declare v_inv terna_invitaciones%rowtype; v_estado text;
begin
  select * into v_inv from terna_invitaciones where token = p_token;
  if v_inv.id is null then return 'no_existe'; end if;
  select estado into v_estado from ternas where id = v_inv.terna_id;
  if v_estado in ('cerrada', 'descartada') then return 'cerrada'; end if;
  update terna_invitaciones set estado = case when p_si then 'si' else 'no' end, respondio_at = now() where id = v_inv.id;
  update banco_elegibles set ultimo_si = now(), updated_at = now(), estado = case when estado = 'oculto' and p_si then 'activo' else estado end where id = v_inv.banco_id;
  return case when p_si then 'si' else 'no' end;
end $f$;
revoke all on function public.oportunidad_responder(text, boolean) from public;
grant execute on function public.oportunidad_responder(text, boolean) to anon, authenticated;

-- «¿Sigues buscando?»: sigo (renueva 30 días), consegui (felicidades, sale del banco activo), pausa.
create or replace function public.banco_seguir(p_token text, p_accion text)
returns text language plpgsql security definer set search_path to 'public' as $f$
declare n int; v_nombre text;
begin
  if p_accion not in ('sigo', 'consegui', 'pausa') then return 'accion'; end if;
  update banco_elegibles set
    estado = case p_accion when 'sigo' then 'activo' when 'consegui' then 'colocado' else 'oculto' end,
    ultimo_si = case when p_accion = 'sigo' then now() else ultimo_si end, updated_at = now()
  where token = p_token returning split_part(nombre, ' ', 1) into v_nombre;
  get diagnostics n = row_count;
  return case when n > 0 then coalesce(v_nombre, 'ok') else 'no_existe' end;
end $f$;
revoke all on function public.banco_seguir(text, text) from public;
grant execute on function public.banco_seguir(text, text) to anon, authenticated;

-- Mi inscripción: ahora también dice cuántas veces fui considerado (ternas + solicitudes de empresas con panel)
-- y cuándo confirmé por última vez. Requiere sql/2026-12-12-banco-solicitudes.sql.
drop function if exists public.banco_mio(text);
create or replace function public.banco_mio(p_token text default null)
returns table(nombre text, puesto text, area text, provincia text, estado text, acepta_alertas boolean, creado timestamptz, token text,
  ultimo_si timestamptz, considerado int, interesado int)
language sql stable security definer set search_path to 'public' as $f$
  select b.nombre, b.puesto, b.area, b.provincia, b.estado, b.acepta_alertas, b.created_at, b.token, b.ultimo_si,
    (select count(*)::int from terna_invitaciones i where i.banco_id = b.id and i.invitado_at is not null)
      + (select count(*)::int from banco_solicitudes s where s.elegible_id = b.id),
    (select count(*)::int from terna_invitaciones i where i.banco_id = b.id and i.estado = 'si')
      + (select count(*)::int from banco_solicitudes s where s.elegible_id = b.id and s.estado = 'aceptada')
  from banco_elegibles b
  where (p_token is not null and b.token = p_token) or (p_token is null and auth.uid() is not null and b.user_id = auth.uid())
  limit 1
$f$;
revoke all on function public.banco_mio(text) from public;
grant execute on function public.banco_mio(text) to anon, authenticated;

-- Reenvío de aplicaciones: + cuántos candidatos le hicimos llegar a ese mismo correo en los últimos 30 días.
drop function if exists public.reenvio_pendientes(text, integer);
create or replace function public.reenvio_pendientes(p_clave text, p_max integer default 1)
returns table(id uuid, vacante_id uuid, titulo text, empresa text, correo text, nombre text, contacto text, mensaje text,
  respuestas jsonb, aplico timestamptz, pendientes integer, enviadas_mes integer)
language plpgsql security definer set search_path to 'public', 'privado' as $function$
#variable_conflict use_column
begin
  if p_clave is null or not exists (select 1 from privado.claves c where c.nombre='aplicaciones' and c.valor=p_clave) then raise exception 'clave'; end if;
  return query
  with base as (
    select a.id, a.vacante_id, v.titulo, a.enviada_at,
      coalesce((select substr(t,11) from unnest(v.etiquetas) t where t like 'm:empresa:%' limit 1),'') as empresa,
      lower(substring((select substr(t,11) from unnest(v.etiquetas) t where t like 'm:aplicar:%' limit 1) from '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}')) as correo,
      a.nombre, a.contacto, a.mensaje, a.respuestas, a.created_at
    from public.aplicaciones a join public.vacantes v on v.id=a.vacante_id
    where a.created_at > now() - interval '45 days'
      and public.has_role(v.owner_id,'admin'::public.app_role)
  ),
  p as (
    select b.* from base b
    where b.enviada_at is null and not exists (select 1 from privado.reenvio_retenidas r where r.aplicacion_id=b.id)
  )
  select p.id, p.vacante_id, p.titulo, p.empresa, p.correo, p.nombre, p.contacto, p.mensaje, p.respuestas, p.created_at,
         (select count(*)::int from p q where q.correo is not null),
         (select count(*)::int from base s where s.correo = p.correo and s.enviada_at > now() - interval '30 days') + 1
  from p where p.correo is not null and p.correo !~ '@enlacelaboralrd\.com$'
  order by p.created_at limit greatest(least(p_max,15),1);
end $function$;
revoke all on function public.reenvio_pendientes(text, integer) from public;
grant execute on function public.reenvio_pendientes(text, integer) to anon, authenticated;
