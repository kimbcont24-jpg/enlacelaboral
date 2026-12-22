-- 21 dic 2026 · Panel de administración potente: un solo pulso, jornada, búsqueda universal y fichas.
-- Todo es de solo lectura y solo para administradoras.

create or replace function privado.sin_tildes(t text) returns text
language sql immutable parallel safe set search_path to '' as $f$
  select translate(lower(coalesce(t, '')), 'áéíóúüñàèìòùâêîôûÁÉÍÓÚÜÑ', 'aeiouunaeiouaeiouaeiouun')
$f$;

-- 1 · Pulso: todos los contadores del menú en UNA consulta (antes eran más de 10 por minuto).
create or replace function public.panel_pulso(p_marca_visto timestamptz default null)
returns jsonb language plpgsql stable security definer set search_path to '' as $f$
begin
  if not coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) then raise exception 'no autorizado'; end if;
  return jsonb_build_object(
    'borradores', (select count(*) from public.borradores where estado = 'pendiente'),
    'reportes', (select count(*) from public.reportes where estado = 'nuevo'),
    'revision', (select count(*) from public.vacantes where estado = 'revision'),
    'pedidos', (select count(*) from public.solicitudes_empresa where estado = 'nueva'),
    'aplicaciones', (select count(*) from public.aplicaciones),
    'opiniones', (select count(*) from public.opiniones_empresa where estado = 'pendiente'),
    'marca', (select count(*) from privado.marca_seguimiento s join public.empresas e on e.id = s.empresa_id
               where s.puntaje > 0 and (p_marca_visto is null or s.actualizada_at > p_marca_visto)
                 and not coalesce(public.has_role(e.owner_id, 'admin'::public.app_role), false)),
    'contrataciones', (select count(*) from public.contrataciones where not coalesce(vista, false)),
    'encuestas', (select count(*) from public.encuesta_respuestas where estado = 'pendiente'),
    'avisos', (select count(*) from public.avisos_reclutadores where estado = 'pendiente' and created_at > now() - interval '21 days'),
    'ternas', (select count(*) from public.ternas where estado = 'nueva'),
    'si', (select count(*) from public.terna_invitaciones where estado = 'si' and not coalesce(en_terna, false)));
end $f$;

-- 2 · Jornada: lo concreto que espera a Kim, cómo va hoy contra un día igual, y lo que acaba de pasar.
create or replace function public.panel_jornada()
returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare
  tz constant text := 'America/Santo_Domingo';
  ini timestamptz := date_trunc('day', now() at time zone tz) at time zone tz;
  lleva interval := now() - ini;
begin
  if not coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) then raise exception 'no autorizado'; end if;
  return jsonb_build_object(
    'generado', now(),
    -- [hoy, promedio de los últimos 4 días iguales hasta esta misma hora]
    'hoy', (
      with e as (
        select 'aplicaciones' k, created_at t from public.aplicaciones where created_at > ini - interval '29 days'
        union all select 'alertas', created_at from public.alertas where created_at > ini - interval '29 days'
        union all select 'cuentas', created_at from public.profiles where created_at > ini - interval '29 days'
        union all select 'banco', created_at from public.banco_elegibles where created_at > ini - interval '29 days'
        union all select 'vacantes', created_at from public.vacantes where created_at > ini - interval '29 days'
      ), k as (select unnest(array['aplicaciones','alertas','cuentas','banco','vacantes']) k)
      select jsonb_object_agg(k.k, jsonb_build_array(
        (select count(*) from e where e.k = k.k and e.t >= ini),
        (select round(count(*) / 4.0, 1) from e, generate_series(1, 4) s
          where e.k = k.k and e.t >= ini - s * interval '7 days' and e.t < ini - s * interval '7 days' + lleva))) from k),
    'borradores', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', id, 'titulo', titulo, 'empresa', empresa, 'creado', created_at, 'nombre', contacto_nombre,
        'correo', contacto_email, 'telefono', contacto_telefono,
        'duda', case when datos->'revision'->>'estado' = 'duda' then coalesce(datos->'revision'->>'motivo', '') end) order by created_at), '[]'::jsonb)
      from (select * from public.borradores where estado = 'pendiente' order by created_at limit 60) b),
    'revision', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'titulo', titulo, 'empresa', empresa, 'creado', created_at) order by created_at), '[]'::jsonb)
      from (select id, titulo, empresa, created_at from public.vacantes where estado = 'revision' order by created_at limit 30) v),
    'sin_verificar', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nombre', nombre, 'slug', public.empresa_slug(nombre), 'creado', created_at, 'contacto', contacto_nombre, 'telefono', contacto_telefono) order by created_at desc), '[]'::jsonb)
      from (select * from public.empresas where not coalesce(verificada, false) order by created_at desc limit 30) e),
    'reportes', (select coalesce(jsonb_agg(x order by (x->>'n')::int desc), '[]'::jsonb) from (
        select jsonb_build_object('id', v.id, 'titulo', v.titulo, 'empresa', v.empresa, 'n', count(*), 'motivo', (array_agg(r.motivo order by r.created_at desc))[1], 'creado', min(r.created_at)) x
        from public.reportes r join public.vacantes v on v.id = r.vacante_id where r.estado = 'nuevo' group by v.id order by count(*) desc limit 20) s),
    -- Empresas con cuenta que tienen candidatos esperando hace más de 2 días.
    'candidatos_esperando', (select coalesce(jsonb_agg(x order by (x->>'n')::int desc), '[]'::jsonb) from (
        select jsonb_build_object('id', e.id, 'nombre', e.nombre, 'slug', coalesce(e.perfil_slug, public.empresa_slug(e.nombre)), 'n', count(*),
          'desde', min(a.created_at), 'contacto', e.contacto_nombre, 'telefono', coalesce(e.contacto_telefono, p.telefono),
          'puestos', (array_agg(distinct v.titulo))[1:3]) x
        from public.aplicaciones a join public.vacantes v on v.id = a.vacante_id join public.empresas e on e.id = v.empresa_id
          left join public.profiles p on p.id = e.owner_id
        where coalesce(a.etapa, 'nuevo') = 'nuevo' and a.created_at < now() - interval '2 days' and v.owner_id = e.owner_id
          and not coalesce(public.has_role(e.owner_id, 'admin'::public.app_role), false)
        group by e.id, p.telefono order by count(*) desc limit 20) s),
    -- Vacantes que vencen en 5 días y la gente sí está mirando.
    'por_vencer', (select coalesce(jsonb_agg(x order by (x->>'vistas')::int desc), '[]'::jsonb) from (
        select jsonb_build_object('id', v.id, 'titulo', v.titulo, 'empresa', v.empresa, 'vence', v.created_at + interval '30 days', 'vistas', coalesce(sum(w.n), 0)) x
        from public.vacantes v join public.vacante_vistas w on w.vacante_id = v.id
        where v.estado = 'publicada' and v.created_at <= now() - interval '25 days' and v.created_at > now() - interval '30 days'
        group by v.id having sum(w.n) >= 10 order by sum(w.n) desc limit 5) s),
    'vivo', (select coalesce(jsonb_agg(jsonb_build_object('t', t, 'tipo', tipo, 'texto', texto, 'detalle', detalle, 'ficha', ficha, 'ref', ref) order by t desc), '[]'::jsonb) from (
        select * from (
          (select a.created_at t, 'aplicacion' tipo, a.nombre texto, v.titulo detalle, 'vacante' ficha, v.id::text ref from public.aplicaciones a join public.vacantes v on v.id = a.vacante_id order by a.created_at desc limit 12)
          union all (select created_at, 'empresa', nombre, sector, 'empresa', public.empresa_slug(nombre) from public.empresas order by created_at desc limit 6)
          union all (select created_at, 'borrador', titulo, empresa, 'borrador', id::text from public.borradores where origen = 'empresa' order by created_at desc limit 8)
          union all (select created_at, 'banco', nombre, coalesce(puesto, area), 'persona', correo from public.banco_elegibles order by created_at desc limit 10)
          union all (select created_at, 'alerta', coalesce(area, 'Todas las áreas'), provincia, null, null from public.alertas order by created_at desc limit 8)
          union all (select created_at, 'contratacion', coalesce(puesto, 'Un puesto'), empresa, null, null from public.contrataciones order by created_at desc limit 5)
        ) u order by t desc limit 16) z));
end $f$;

-- 3 · Búsqueda universal: vacantes (todas, no solo las últimas 500), empresas, personas y borradores.
create or replace function public.panel_buscar(p_q text)
returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare pat text[]; q text := privado.sin_tildes(left(trim(coalesce(p_q, '')), 80));
begin
  if not coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) then raise exception 'no autorizado'; end if;
  if length(q) < 2 then return '{"vacantes":[],"empresas":[],"personas":[],"borradores":[]}'::jsonb; end if;
  select array_agg('%' || replace(replace(replace(w, '\', '\\'), '%', '\%'), '_', '\_') || '%') into pat from regexp_split_to_table(q, '\s+') w where w <> '';
  return jsonb_build_object(
    'vacantes', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'titulo', titulo, 'empresa', empresa, 'provincia', provincia, 'estado', estado, 'creado', created_at)), '[]'::jsonb) from (
      select id, titulo, empresa, provincia, estado, created_at from public.vacantes
      where privado.sin_tildes(titulo || ' ' || coalesce(empresa, '') || ' ' || coalesce(provincia, '')) like all (pat)
      order by (estado in ('publicada', 'revision')) desc, (privado.sin_tildes(titulo) like pat[1]) desc, created_at desc limit 7) v),
    'empresas', (select coalesce(jsonb_agg(jsonb_build_object('slug', slug, 'nombre', nombre, 'vacantes', n, 'cuenta', cuenta, 'verificada', verificada)), '[]'::jsonb) from (
      select slug, (array_agg(nombre order by cuenta desc, n desc))[1] nombre, sum(n)::int n, bool_or(cuenta) cuenta, bool_or(verificada) verificada from (
        select public.empresa_slug(empresa) slug, min(trim(empresa)) nombre, count(*) n, false cuenta, false verificada from public.vacantes
          where privado.sin_tildes(empresa) like all (pat) and coalesce(trim(empresa), '') not in ('', 'Empresa no indicada') and empresa !~* 'confidencial' group by 1
        union all
        select coalesce(perfil_slug, public.empresa_slug(nombre)), nombre, 0, true, coalesce(verificada, false) from public.empresas
          where privado.sin_tildes(nombre || ' ' || coalesce(contacto_nombre, '') || ' ' || coalesce(contacto_email, '') || ' ' || coalesce(rnc, '')) like all (pat)
      ) u where slug <> '' group by slug order by bool_or(cuenta) desc, sum(n) desc limit 6) e),
    'personas', (select coalesce(jsonb_agg(jsonb_build_object('ref', ref, 'nombre', nombre, 'contacto', ref, 'aplicaciones', n, 'banco', banco)), '[]'::jsonb) from (
      select ref, max(nombre) nombre, sum(n)::int n, bool_or(banco) banco, max(t) t from (
        select lower(trim(contacto)) ref, nombre, 1 n, false banco, created_at t from public.aplicaciones where privado.sin_tildes(nombre || ' ' || contacto) like all (pat)
        union all
        select lower(trim(correo)), nombre, 0, true, created_at from public.banco_elegibles where privado.sin_tildes(nombre || ' ' || coalesce(correo, '') || ' ' || coalesce(whatsapp, '') || ' ' || coalesce(puesto, '')) like all (pat)
      ) u where coalesce(ref, '') <> '' group by ref order by max(t) desc limit 6) p),
    'borradores', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'titulo', titulo, 'empresa', empresa, 'creado', created_at)), '[]'::jsonb) from (
      select id, titulo, empresa, created_at from public.borradores where estado = 'pendiente'
        and privado.sin_tildes(coalesce(titulo, '') || ' ' || coalesce(empresa, '') || ' ' || coalesce(contacto_nombre, '')) like all (pat) order by created_at desc limit 4) b));
end $f$;

-- 4 · Ficha: todo sobre una vacante, una empresa o un candidato en una sola llamada.
create or replace function public.panel_ficha(p_tipo text, p_ref text)
returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare r jsonb; ref text := lower(trim(p_ref));
begin
  if not coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) then raise exception 'no autorizado'; end if;
  if p_tipo = 'vacante' then
    select jsonb_build_object('id', v.id, 'titulo', v.titulo, 'empresa', v.empresa, 'slug', public.empresa_slug(v.empresa), 'provincia', v.provincia, 'area', v.area,
      'estado', v.estado, 'creado', v.created_at, 'verificada_at', v.verificada_at, 'destacada', v.destacada, 'destacada_hasta', v.destacada_hasta,
      'salario_min', v.salario_min, 'salario_max', v.salario_max, 'correos', to_jsonb(v.correos),
      'fuente', (select substr(t, 10) from unnest(v.etiquetas) t where t like 'm:fuente:%' limit 1),
      'vistas', (select coalesce(sum(n), 0) from public.vacante_vistas where vacante_id = v.id),
      'vistas_7', (select coalesce(sum(n), 0) from public.vacante_vistas where vacante_id = v.id and dia > current_date - 7),
      'serie', (select jsonb_agg(coalesce(w.n, 0) order by g.d) from generate_series(current_date - 13, current_date, interval '1 day') g(d) left join public.vacante_vistas w on w.vacante_id = v.id and w.dia = g.d::date),
      'reportes', (select count(*) from public.reportes where vacante_id = v.id and estado = 'nuevo'),
      'total_apps', (select count(*) from public.aplicaciones where vacante_id = v.id),
      'aplicaciones', (select coalesce(jsonb_agg(jsonb_build_object('nombre', nombre, 'contacto', contacto, 'etapa', coalesce(etapa, 'nuevo'), 'creado', created_at, 'enviada', enviada_at) order by created_at desc), '[]'::jsonb)
        from (select * from public.aplicaciones where vacante_id = v.id order by created_at desc limit 12) a))
    into r from public.vacantes v where v.id::text = ref;
  elsif p_tipo = 'empresa' then
    with vac as (select * from public.vacantes where public.empresa_slug(empresa) = ref),
    cta as (select * from public.empresas where coalesce(perfil_slug, public.empresa_slug(nombre)) = ref or public.empresa_slug(nombre) = ref order by verificada desc nulls last limit 1)
    select jsonb_build_object('slug', ref,
      'nombre', coalesce((select nombre from cta), (select empresa from vac order by created_at desc limit 1)),
      'cuenta', (select jsonb_build_object('id', c.id, 'verificada', coalesce(c.verificada, false), 'plan', c.plan, 'contacto', c.contacto_nombre, 'correo', c.contacto_email,
          'telefono', coalesce(c.contacto_telefono, (select telefono from public.profiles where id = c.owner_id)), 'desde', c.created_at,
          'ingreso', (select last_sign_in_at from auth.users where id = c.owner_id)) from cta c),
      'total', (select count(*) from vac),
      'activas', (select count(*) from vac where estado = 'publicada' and created_at > now() - interval '30 days'),
      'con_salario', (select count(*) from vac where estado = 'publicada' and created_at > now() - interval '30 days' and salario_min > 0),
      'vistas', (select coalesce(sum(n), 0) from public.vacante_vistas where vacante_id in (select id from vac)),
      'vistas_30', (select coalesce(sum(n), 0) from public.vacante_vistas where vacante_id in (select id from vac) and dia > current_date - 30),
      'aplicaciones', (select count(*) from public.aplicaciones where vacante_id in (select id from vac)),
      'sin_revisar', (select count(*) from public.aplicaciones a join vac v on v.id = a.vacante_id where coalesce(a.etapa, 'nuevo') = 'nuevo' and v.owner_id = (select owner_id from cta)),
      'seguidores', (select count(*) from public.seguidores_empresa where slug = ref),
      'correos', (select coalesce(jsonb_agg(distinct c), '[]'::jsonb) from (select unnest(correos) c from vac limit 200) x where coalesce(c, '') <> ''),
      'vacantes', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'titulo', titulo, 'estado', estado, 'creado', created_at, 'provincia', provincia,
          'vistas', (select coalesce(sum(n), 0) from public.vacante_vistas w where w.vacante_id = x.id),
          'aplicaciones', (select count(*) from public.aplicaciones a where a.vacante_id = x.id)) order by created_at desc), '[]'::jsonb)
        from (select * from vac order by created_at desc limit 12) x)) into r;
    if r->>'nombre' is null then r := null; end if;
  elsif p_tipo = 'persona' then
    select jsonb_build_object('contacto', ref,
      'nombre', coalesce((select nombre from public.aplicaciones where lower(trim(contacto)) = ref order by created_at desc limit 1), (select nombre from public.banco_elegibles where lower(trim(correo)) = ref limit 1)),
      'banco', (select jsonb_build_object('puesto', puesto, 'area', area, 'provincia', provincia, 'nivel', nivel, 'experiencia', experiencia, 'whatsapp', whatsapp, 'estado', estado, 'creado', created_at)
        from public.banco_elegibles where lower(trim(correo)) = ref order by created_at desc limit 1),
      'aplicaciones', (select coalesce(jsonb_agg(jsonb_build_object('vacante_id', a.vacante_id, 'titulo', v.titulo, 'empresa', v.empresa, 'etapa', coalesce(a.etapa, 'nuevo'), 'creado', a.created_at, 'enviada', a.enviada_at) order by a.created_at desc), '[]'::jsonb)
        from (select * from public.aplicaciones where lower(trim(contacto)) = ref order by created_at desc limit 20) a join public.vacantes v on v.id = a.vacante_id)) into r;
    if r->>'nombre' is null then r := null; end if;
  end if;
  return r;
end $f$;

revoke all on function privado.sin_tildes(text) from public, anon, authenticated;
revoke all on function public.panel_pulso(timestamptz), public.panel_jornada(), public.panel_buscar(text), public.panel_ficha(text, text) from public, anon;
grant execute on function public.panel_pulso(timestamptz), public.panel_jornada(), public.panel_buscar(text), public.panel_ficha(text, text) to authenticated, service_role;
