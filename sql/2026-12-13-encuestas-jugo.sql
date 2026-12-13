-- Encuestas: sacarle jugo (13 dic 2026, pedido de Kim «proceder»).
-- 1) slug por pregunta (para el ranking y las piezas de redes).
-- 2) Tipo «salario»: el candidato dice su área, su puesto (opcional) y cuánto espera ganar al mes.
-- 3) Consultas públicas que solo devuelven resultados cuando hay suficientes respuestas:
--    ranking de empresas soñadas, resumen para el Observatorio, expectativas para el radar salarial y datos para redes.
-- 4) Preguntas nuevas: expectativa salarial y beneficio más valorado.

alter table public.encuestas add column if not exists slug text;
create unique index if not exists encuestas_slug on public.encuestas (slug) where slug is not null;
alter table public.encuestas drop constraint if exists encuestas_tipo_check;
alter table public.encuestas add constraint encuestas_tipo_check check (tipo in ('opciones', 'empresa', 'salario'));
alter table public.encuesta_respuestas add column if not exists monto integer;
alter table public.encuesta_respuestas add column if not exists puesto text;

update public.encuestas set slug = v.slug from (values
  (1, 'empresa-sonada'), (2, 'mejor-entrevista'), (3, 'que-te-hace-aplicar'), (4, 'vacante-sin-salario'),
  (5, 'tiempo-buscando'), (6, 'como-conseguiste-empleo'), (7, 'modalidad'), (8, 'rechazar-oferta'),
  (9, 'aprender-2027'), (10, 'sin-respuesta'), (11, 'respuesta-rapida')) v(orden, slug)
where encuestas.orden = v.orden and encuestas.slug is null;

-- Salario típico que ofrecen las vacantes de un área (últimos 120 días, punto medio del rango).
create or replace function public.enc_ofrecido_area()
returns table (area text, n bigint, mediana numeric) language sql stable security definer set search_path to 'public' as $f$
  select area, count(*), percentile_cont(0.5) within group (order by case when salario_max > salario_min then (salario_min + salario_max) / 2.0 else salario_min end)
  from vacantes
  where salario_min >= 8000 and salario_min <= 600000 and created_at > now() - interval '120 days' and coalesce(area, '') <> ''
  group by area
$f$;
revoke all on function public.enc_ofrecido_area() from public, anon, authenticated;

-- Resultado de una encuesta (ahora también para el tipo salario).
create or replace function public.enc_resultado(p_id uuid)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  with e as (select tipo, opciones from encuestas where id = p_id),
  r as (
    select (array_agg(respuesta order by created_at))[1] as t, count(*) as n,
           percentile_cont(0.5) within group (order by monto) as mediana
    from encuesta_respuestas where encuesta_id = p_id and estado = 'ok' group by clave
  )
  select jsonb_build_object(
    'total', coalesce((select sum(n) from r), 0),
    'items', coalesce((
      case (select tipo from e)
      when 'opciones' then
        (select jsonb_agg(jsonb_build_object('t', o.t, 'n', coalesce(r.n, 0)) order by o.i)
           from jsonb_array_elements_text((select opciones from e)) with ordinality o(t, i)
           left join r on enc_norm(r.t) = enc_norm(o.t))
      when 'salario' then
        -- Solo áreas con 3 respuestas o más muestran su mediana.
        (select jsonb_agg(jsonb_build_object('t', r.t, 'n', r.n, 'mediana', case when r.n >= 3 then round(r.mediana / 500) * 500 end,
                                             'ofrecido', (select round(o.mediana / 500) * 500 from enc_ofrecido_area() o where o.area = r.t and o.n >= 5)) order by r.n desc, r.t)
           from r)
      else
        (select jsonb_agg(jsonb_build_object('t', t, 'n', n) order by n desc, t)
           from (select t, n from r order by n desc, t limit 8) x)
      end), '[]'::jsonb),
    'mediana', case when (select tipo from e) = 'salario' then
      (select round(percentile_cont(0.5) within group (order by monto) / 500) * 500 from encuesta_respuestas where encuesta_id = p_id and estado = 'ok' and monto is not null) end)
$f$;
revoke all on function public.enc_resultado(uuid) from public, anon, authenticated;

-- encuestas_publicas: igual que antes, ahora con slug.
create or replace function public.encuestas_publicas(p_anon text)
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare v_ok boolean := p_anon ~ '^[a-z0-9]{16,40}$';
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', e.id, 'slug', e.slug, 'pregunta', e.pregunta, 'ayuda', e.ayuda, 'tipo', e.tipo, 'opciones', e.opciones,
      'mia', r.respuesta, 'mia_estado', r.estado, 'mia_monto', r.monto,
      'resultado', case when r.respuesta is not null then enc_resultado(e.id) end
    ) order by e.orden, e.created_at)
    from encuestas e
    left join encuesta_respuestas r on r.encuesta_id = e.id and v_ok and r.anon = p_anon
    where e.activa), '[]'::jsonb);
end $f$;

-- Responder una pregunta de salario: área (de la lista del sitio), puesto opcional y monto mensual en pesos.
create or replace function public.encuesta_responder_salario(p_anon text, p_id uuid, p_area text, p_puesto text, p_monto integer)
returns jsonb language plpgsql security definer set search_path to 'public' as $f$
declare
  e encuestas%rowtype;
  v_area text := left(trim(coalesce(p_area, '')), 60);
  v_puesto text := nullif(left(trim(regexp_replace(coalesce(p_puesto, ''), '\s+', ' ', 'g')), 60), '');
begin
  if p_anon is null or p_anon !~ '^[a-z0-9]{16,40}$' then return jsonb_build_object('ok', false, 'motivo', 'navegador'); end if;
  select * into e from encuestas where id = p_id and activa and tipo = 'salario';
  if not found then return jsonb_build_object('ok', false, 'motivo', 'cerrada'); end if;
  if length(v_area) < 3 then return jsonb_build_object('ok', false, 'motivo', 'area'); end if;
  if p_monto is null or p_monto < 8000 or p_monto > 600000 then return jsonb_build_object('ok', false, 'motivo', 'monto'); end if;
  if v_puesto is not null and (v_puesto ~ '@' or v_puesto ~ '\d{6,}' or v_puesto ~* '(https?:|www\.)') then return jsonb_build_object('ok', false, 'motivo', 'datos'); end if;
  if (select count(*) from encuesta_respuestas where anon = p_anon and updated_at > now() - interval '1 day') >= 30 then
    return jsonb_build_object('ok', false, 'motivo', 'limite');
  end if;
  insert into encuesta_respuestas as r (encuesta_id, anon, respuesta, clave, estado, monto, puesto)
  values (p_id, p_anon, v_area, enc_norm(v_area), 'ok', p_monto, v_puesto)
  on conflict (encuesta_id, anon) do update
    set respuesta = excluded.respuesta, clave = excluded.clave, estado = 'ok', monto = excluded.monto, puesto = excluded.puesto, updated_at = now();
  return jsonb_build_object('ok', true, 'estado', 'ok', 'mia', v_area, 'mia_monto', p_monto, 'resultado', enc_resultado(p_id));
end $f$;
revoke all on function public.encuesta_responder_salario(text, uuid, text, text, integer) from public;
grant execute on function public.encuesta_responder_salario(text, uuid, text, text, integer) to anon, authenticated;

-- Ranking público de una pregunta de empresa (empresa soñada, mejor entrevista…).
-- Antes del mínimo de respuestas solo dice cuántas van; nunca devuelve nombres.
create or replace function public.encuesta_ranking(p_slug text)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  with e as (select id, pregunta, minimo, activa from encuestas where slug = p_slug and tipo = 'empresa'),
  r as (
    select (array_agg(respuesta order by created_at))[1] as t, count(*) as n
    from encuesta_respuestas where encuesta_id = (select id from e) and estado = 'ok' group by clave
  ),
  tot as (select coalesce(sum(n), 0) as total, count(*) as empresas from r)
  select case when not exists (select 1 from e) then null else jsonb_build_object(
    'pregunta', (select pregunta from e), 'activa', (select activa from e),
    'total', (select total from tot), 'empresas', (select empresas from tot), 'minimo', (select minimo from e),
    'listo', (select total from tot) >= (select minimo from e) and (select empresas from tot) >= 5,
    'items', case when (select total from tot) >= (select minimo from e) and (select empresas from tot) >= 5 then
      (select coalesce(jsonb_agg(jsonb_build_object('t', t, 'n', n) order by n desc, t), '[]'::jsonb) from (select t, n from r order by n desc, t limit 20) x)
      else '[]'::jsonb end,
    'actualizado', now()) end
$f$;
revoke all on function public.encuesta_ranking(text) from public;
grant execute on function public.encuesta_ranking(text) to anon, authenticated;

-- Resumen público (Observatorio «La voz del candidato» y piezas de redes): solo preguntas que llegaron a su mínimo.
create or replace function public.encuestas_resumen_publico()
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select coalesce(jsonb_agg(x order by (x->>'orden')::int), '[]'::jsonb) from (
    select jsonb_build_object('slug', e.slug, 'pregunta', e.pregunta, 'tipo', e.tipo, 'orden', e.orden, 'minimo', e.minimo,
      'total', (enc_resultado(e.id)->>'total')::int,
      'listo', (enc_resultado(e.id)->>'total')::int >= e.minimo,
      'resultado', case when (enc_resultado(e.id)->>'total')::int >= e.minimo then
        case when e.tipo = 'empresa' then jsonb_build_object('total', (enc_resultado(e.id)->>'total')::int,
                                                             'items', (select coalesce(jsonb_agg(i), '[]'::jsonb) from (select i from jsonb_array_elements(enc_resultado(e.id)->'items') i limit 3) z))
             else enc_resultado(e.id) end
        end) as x
    from encuestas e where e.slug is not null and (e.activa or exists (select 1 from encuesta_respuestas r where r.encuesta_id = e.id))
  ) s
$f$;
revoke all on function public.encuestas_resumen_publico() from public;
grant execute on function public.encuestas_resumen_publico() to anon, authenticated;

-- Para una pieza de redes: la pregunta con sus opciones y, si llegó al mínimo, sus resultados.
create or replace function public.encuesta_para_redes(p_slug text)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  select jsonb_build_object('slug', e.slug, 'pregunta', e.pregunta, 'tipo', e.tipo, 'opciones', e.opciones, 'minimo', e.minimo,
    'total', (enc_resultado(e.id)->>'total')::int,
    'listo', (enc_resultado(e.id)->>'total')::int >= e.minimo,
    'resultado', case when (enc_resultado(e.id)->>'total')::int >= e.minimo then enc_resultado(e.id) end)
  from encuestas e where e.slug = p_slug
$f$;
revoke all on function public.encuesta_para_redes(text) from public;
grant execute on function public.encuesta_para_redes(text) to anon, authenticated;

-- Panel: incluir slug y mediana.
create or replace function public.encuestas_admin()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'solo admin'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', e.id, 'slug', e.slug, 'pregunta', e.pregunta, 'ayuda', e.ayuda, 'tipo', e.tipo, 'opciones', e.opciones,
      'activa', e.activa, 'orden', e.orden, 'minimo', e.minimo, 'created_at', e.created_at,
      'resultado', enc_resultado(e.id),
      'semana', (select count(*) from encuesta_respuestas r where r.encuesta_id = e.id and r.created_at > now() - interval '7 days'),
      'pendientes', coalesce((
        select jsonb_agg(jsonb_build_object('clave', clave, 't', t, 'n', n) order by n desc)
        from (select clave, (array_agg(respuesta order by created_at))[1] t, count(*) n
              from encuesta_respuestas r where r.encuesta_id = e.id and r.estado = 'pendiente' group by clave) p), '[]'::jsonb),
      'puestos', case when e.tipo = 'salario' then coalesce((
        select jsonb_agg(jsonb_build_object('t', t, 'n', n, 'mediana', mediana) order by n desc)
        from (select (array_agg(puesto order by created_at))[1] t, count(*) n, round(percentile_cont(0.5) within group (order by monto) / 500) * 500 mediana
              from encuesta_respuestas r where r.encuesta_id = e.id and r.estado = 'ok' and puesto is not null group by enc_norm(puesto) order by count(*) desc limit 30) q), '[]'::jsonb) end
    ) order by e.activa desc, e.orden, e.created_at)
    from encuestas e), '[]'::jsonb);
end $f$;

-- Preguntas nuevas (activas): expectativa salarial y beneficio más valorado.
insert into public.encuestas (slug, pregunta, ayuda, tipo, opciones, activa, orden, minimo)
select * from (values
  ('expectativa-salarial', '¿Cuánto esperas ganar al mes en tu próximo empleo?', 'Escoge tu área y escribe el sueldo mensual en pesos. Es anónimo.', 'salario', '[]'::jsonb, true, 3, 30),
  ('beneficios', '¿Qué beneficio valoras más en un empleo?', null, 'opciones', '["Seguro médico privado","Transporte o dieta","Horario flexible o remoto","Bonos e incentivos","Capacitación pagada","Más días libres"]'::jsonb, true, 5, 20)
) v(slug, pregunta, ayuda, tipo, opciones, activa, orden, minimo)
where not exists (select 1 from public.encuestas x where x.slug = v.slug);
-- Las de opciones abiertas pasan detrás de las nuevas.
update public.encuestas set orden = 4 where slug = 'que-te-hace-aplicar';
update public.encuestas set orden = 6 where slug = 'vacante-sin-salario';
