-- Insignias, segunda generación (22 dic 2026): situaciones de trabajo por áreas, con dificultad pareja y resultado por área.
--
-- Todo es NUEVO y va en paralelo: las tablas y funciones anteriores (insignia_*) siguen igual hasta que se publique la página.
-- No borra ni cambia ningún dato. Las insignias ya ganadas se conservan (version = 1).
--
-- Seguridad: las situaciones y su clave viven SOLO en la base (este repositorio es público). Las opciones salen barajadas
-- con una semilla secreta por intento: ni la posición ni el identificador dicen cuál es la mejor respuesta.
--
-- Después de publicar la página (paso aparte, cuando ya nadie use la versión anterior):
--   revoke execute on function public.insignia_iniciar(text, text, text) from anon, authenticated;

create table if not exists public.insignias_pruebas (
  id text primary key,
  limite_min int not null default 25 check (limite_min between 5 and 90),
  activa boolean not null default true,
  orden smallint not null default 0
);
insert into public.insignias_pruebas (id, orden) values
  ('servicio_cliente', 1), ('excel_word', 2), ('atencion_detalle', 3), ('organizacion', 4),
  ('ingles_trabajo', 5), ('almacen_inventario', 6), ('calculo_caja', 7), ('ortografia_redaccion', 8)
on conflict (id) do nothing;

create table if not exists public.insignias_situaciones (
  id text primary key,
  prueba text not null references public.insignias_pruebas (id),
  area text not null,
  dificultad smallint not null check (dificultad between 1 and 3),
  contexto jsonb,
  enunciado text not null,
  opciones jsonb not null check (jsonb_typeof(opciones) = 'array' and jsonb_array_length(opciones) between 3 and 5),
  puntos jsonb not null default '[2,0,0,0]'::jsonb check (jsonb_typeof(puntos) = 'array'),
  porque text not null default '',
  activa boolean not null default true,
  created_at timestamptz not null default now(),
  check (jsonb_array_length(puntos) = jsonb_array_length(opciones))
);
create index if not exists insignias_situaciones_celda_idx on public.insignias_situaciones (prueba, area, dificultad) where activa;

alter table public.insignias_intentos
  add column if not exists version smallint not null default 1,
  add column if not exists semilla uuid not null default gen_random_uuid(),
  add column if not exists puntos int,
  add column if not exists puntos_max int,
  add column if not exists areas jsonb,
  add column if not exists detalle jsonb;

alter table public.insignias_pruebas enable row level security;
alter table public.insignias_situaciones enable row level security;
revoke all on public.insignias_pruebas, public.insignias_situaciones from public, anon, authenticated;
grant all on public.insignias_pruebas, public.insignias_situaciones to service_role;

-- Orden en que se muestran las opciones de una situación en un intento (barajado con la semilla secreta).
create or replace function public.insignia2_orden(p_semilla uuid, p_id text, p_n int)
returns int[] language sql immutable set search_path = public as $$
  select array_agg(k order by md5(p_semilla::text || ':' || p_id || ':' || k)) from generate_series(0, p_n - 1) k
$$;

-- Pruebas encendidas (para la página).
create or replace function public.insignia2_pruebas()
returns text[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(id order by orden), '{}') from public.insignias_pruebas where activa
$$;

-- Empieza (o retoma) una prueba. 16 situaciones: en cada área, 1 fácil + 2 intermedias + 1 difícil. De la más fácil a la más difícil.
create or replace function public.insignia2_iniciar(p_prueba text, p_nombre text, p_correo text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_correo text := lower(btrim(coalesce(p_correo, '')));
  v_nombre text := left(btrim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g')), 120);
  v_limite int; v_ref uuid; v_n int; v_proxima timestamptz; v_ids text[]; v_vistas text[];
begin
  select limite_min into v_limite from public.insignias_pruebas where id = p_prueba and activa;
  if not found then raise exception 'Esa prueba no está disponible.' using errcode = 'P0001'; end if;
  if length(v_nombre) < 2 then raise exception 'Escribe tu nombre.' using errcode = 'P0001'; end if;
  if v_correo !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_correo) > 160 then
    raise exception 'Escribe un correo válido.' using errcode = 'P0001';
  end if;

  update public.insignias_intentos set estado = 'vencida'
   where correo = v_correo and estado = 'en_curso' and limite < now();

  -- Si ya tiene esa prueba abierta, la retoma.
  select ref into v_ref from public.insignias_intentos
   where correo = v_correo and prueba = p_prueba and estado = 'en_curso' order by inicio desc limit 1;
  if v_ref is not null then return jsonb_build_object('ref', v_ref, 'reused', true); end if;

  -- Límites: 2 intentos por prueba cada 15 días (solo cuentan los de esta versión), 6 por correo al día, 600 al día en total.
  select count(*), min(created_at) + interval '15 days' into v_n, v_proxima from public.insignias_intentos
   where correo = v_correo and prueba = p_prueba and version = 2 and created_at > now() - interval '15 days';
  if v_n >= 2 then
    raise exception 'Ya hiciste esta prueba 2 veces en los últimos 15 días. Podrás repetirla desde el %.',
      to_char(v_proxima at time zone 'America/Santo_Domingo', 'DD/MM/YYYY') using errcode = 'P0001';
  end if;
  select count(*) into v_n from public.insignias_intentos where correo = v_correo and created_at > now() - interval '1 day';
  if v_n >= 6 then raise exception 'Ya hiciste 6 pruebas hoy. Descansa y vuelve mañana.' using errcode = 'P0001'; end if;
  select count(*) into v_n from public.insignias_intentos where created_at > now() - interval '1 day';
  if v_n >= 600 then raise exception 'Hoy hay muchas personas haciendo pruebas. Vuelve a intentarlo mañana.' using errcode = 'P0001'; end if;

  -- Si ya hizo esta prueba, primero las situaciones que no ha visto.
  select coalesce(array_agg(distinct q), '{}') into v_vistas from public.insignias_intentos i, unnest(i.preguntas) q
   where i.correo = v_correo and i.prueba = p_prueba and i.version = 2;
  select array_agg(id order by dificultad, azar) into v_ids from (
    select id, dificultad, random() as azar, row_number() over (partition by area, dificultad order by (id = any(v_vistas)), random()) as n
      from public.insignias_situaciones where prueba = p_prueba and activa
  ) s where n <= case when dificultad = 2 then 2 else 1 end;
  if coalesce(array_length(v_ids, 1), 0) <> 16 then
    raise exception 'Esta prueba está en revisión. Vuelve pronto.' using errcode = 'P0001';
  end if;

  insert into public.insignias_intentos (prueba, nombre, correo, preguntas, limite, version)
  values (p_prueba, v_nombre, v_correo, v_ids, now() + make_interval(mins => v_limite), 2)
  returning ref into v_ref;
  return jsonb_build_object('ref', v_ref, 'reused', false);
end $$;

-- Situaciones de una prueba en curso, SIN la clave. También abre las pruebas que alguien dejó empezadas con la versión anterior.
create or replace function public.insignia2_preguntas(p_ref uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare i public.insignias_intentos; r jsonb;
begin
  select * into i from public.insignias_intentos where ref = p_ref;
  if not found then return jsonb_build_object('estado', 'no_existe'); end if;
  if i.version = 1 then return public.insignia_preguntas(p_ref) || jsonb_build_object('version', 1); end if;
  if i.estado = 'en_curso' and i.limite < now() then
    update public.insignias_intentos set estado = 'vencida' where ref = p_ref;
    i.estado := 'vencida';
  end if;
  if i.estado <> 'en_curso' then return jsonb_build_object('estado', i.estado, 'prueba', i.prueba, 'version', 2); end if;
  select jsonb_agg(jsonb_build_object(
           'id', s.id, 'enunciado', s.enunciado, 'contexto', s.contexto,
           'opciones', (select jsonb_agg(s.opciones -> o.k order by o.n)
                          from unnest(public.insignia2_orden(i.semilla, s.id, jsonb_array_length(s.opciones))) with ordinality o(k, n))
         ) order by x.n) into r
    from unnest(i.preguntas) with ordinality x(id, n) join public.insignias_situaciones s on s.id = x.id;
  return jsonb_build_object(
    'estado', 'en_curso', 'version', 2, 'prueba', i.prueba, 'nombre', split_part(i.nombre, ' ', 1),
    'minutos', (select limite_min from public.insignias_pruebas where id = i.prueba),
    'inicio', i.inicio, 'limite', i.limite, 'ahora', now(), 'preguntas', r);
end $$;

-- Entrega y corrección. p_respuestas: {"<id>": <posición de la opción que tocó>}. Cada situación vale 2 puntos
-- (algunas dan 1 a la respuesta que ayuda, pero se queda corta).
create or replace function public.insignia2_entregar(p_ref uuid, p_respuestas jsonb, p_salidas int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  i public.insignias_intentos;
  v_total int; v_resp int; v_ok int; v_puntos int; v_max int; v_pct numeric; v_seg numeric; v_distintas int;
  v_areas jsonb; v_detalle jsonb; v_alertas text[] := '{}'; v_nivel text;
begin
  select * into i from public.insignias_intentos where ref = p_ref for update;
  if not found then raise exception 'No encontramos esa prueba.' using errcode = 'P0001'; end if;
  if i.version = 1 then return public.insignia_entregar(p_ref, p_respuestas, p_salidas) || jsonb_build_object('version', 1); end if;
  if i.estado = 'terminada' then
    return jsonb_build_object('estado', 'terminada', 'version', 2, 'nivel', i.nivel, 'aciertos', i.aciertos, 'total', i.total,
      'puntos', i.puntos, 'maximo', i.puntos_max, 'areas', i.areas, 'alertas', i.alertas,
      'segundos', round(extract(epoch from i.fin - i.inicio)));
  end if;
  if i.estado = 'vencida' or now() > i.limite + interval '2 minutes' then
    update public.insignias_intentos set estado = 'vencida' where ref = p_ref;
    return jsonb_build_object('estado', 'vencida', 'version', 2);
  end if;
  if jsonb_typeof(coalesce(p_respuestas, '{}'::jsonb)) <> 'object' then
    raise exception 'Respuestas inválidas.' using errcode = 'P0001';
  end if;

  with base as (
    select s.id, s.area, s.puntos, coalesce(p_respuestas, '{}'::jsonb) ->> s.id as r,
           public.insignia2_orden(i.semilla, s.id, jsonb_array_length(s.opciones)) as orden
      from unnest(i.preguntas) x(id) join public.insignias_situaciones s on s.id = x.id
  ), nota as (
    select id, area, r,
           case when r ~ '^\d$' and r::int < array_length(orden, 1) then (puntos ->> orden[r::int + 1])::int else 0 end as p,
           (select max(v::int) from jsonb_array_elements_text(puntos) v) as m
      from base
  ), por_area as (
    select area, sum(p)::int as p, sum(m)::int as m from nota group by area
  )
  select count(*), count(*) filter (where r is not null), count(*) filter (where p = m), sum(p), sum(m), count(distinct r),
         jsonb_object_agg(id, p),
         (select jsonb_agg(jsonb_build_object('area', a.area, 'puntos', a.p, 'maximo', a.m) order by a.area) from por_area a)
    into v_total, v_resp, v_ok, v_puntos, v_max, v_distintas, v_detalle, v_areas
    from nota;

  v_pct := case when coalesce(v_max, 0) > 0 then round(100.0 * v_puntos / v_max, 1) else 0 end;
  v_seg := extract(epoch from now() - i.inicio);

  -- Controles: una insignia solo se da si la prueba se hizo de verdad.
  if v_resp < v_total then v_alertas := array_append(v_alertas, 'incompleta'); end if;
  if v_seg < v_total * 7 then v_alertas := array_append(v_alertas, 'muy_rapida'); end if;
  if v_total >= 8 and v_distintas = 1 then v_alertas := array_append(v_alertas, 'respuestas_iguales'); end if;
  if coalesce(p_salidas, 0) >= 4 then v_alertas := array_append(v_alertas, 'salio_de_la_prueba'); end if;

  v_nivel := case when cardinality(v_alertas) > 0 then null
                  when v_pct >= 85 then 'destacado' when v_pct >= 70 then 'solido' else null end;

  update public.insignias_intentos
     set respuestas = p_respuestas, salidas = greatest(coalesce(p_salidas, 0), 0), fin = now(), aciertos = v_ok, total = v_total,
         puntos = v_puntos, puntos_max = v_max, porcentaje = v_pct, areas = v_areas, detalle = v_detalle,
         nivel = v_nivel, alertas = v_alertas, estado = 'terminada'
   where ref = p_ref;
  return jsonb_build_object('estado', 'terminada', 'version', 2, 'nivel', v_nivel, 'aciertos', v_ok, 'total', v_total,
    'puntos', v_puntos, 'maximo', v_max, 'areas', v_areas, 'alertas', v_alertas, 'segundos', round(v_seg));
end $$;

-- Estado público (vitrina, panel de empresas y verificación): primer nombre, prueba, nivel, fecha y versión. Nunca respuestas ni puntos.
create or replace function public.insignia2_estado(p_refs uuid[])
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'ref', ref, 'test_key', prueba,
    'status', case when estado = 'en_curso' and limite < now() then 'expired'
                   when estado = 'en_curso' then 'in_progress' when estado = 'terminada' then 'completed' else 'expired' end,
    'level', nivel, 'first_name', split_part(nombre, ' ', 1), 'completed_at', fin, 'version', version, 'items', total)), '[]'::jsonb)
  from public.insignias_intentos where ref = any(p_refs[1:20])
$$;

-- Comprobar una insignia de un CV impreso: con la serie (EL- y 6 caracteres) y el primer nombre. Los dos tienen que coincidir,
-- para que nadie pueda ir probando series y sacar nombres. Devuelve el enlace de verificación o nada.
create or replace function public.insignia2_buscar(p_serie text, p_nombre text)
returns uuid language sql stable security definer set search_path = public as $$
  select ref from public.insignias_intentos
   where estado = 'terminada' and nivel is not null
     and upper(left(replace(ref::text, '-', ''), 6)) = upper(regexp_replace(regexp_replace(coalesce(p_serie, ''), '^\s*el\s*-?\s*', '', 'i'), '[^0-9a-zA-Z]', '', 'g'))
     and translate(lower(split_part(nombre, ' ', 1)), 'áéíóúüñ', 'aeiouun') = translate(lower(split_part(btrim(coalesce(p_nombre, '')), ' ', 1)), 'áéíóúüñ', 'aeiouun')
   order by fin desc limit 1
$$;

-- Panel de la administradora: resultados por prueba y por área, y cada situación con su clave y sus números.
create or replace function public.insignias2_admin()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare r jsonb;
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'solo admin'; end if;
  with t as (
    select *, extract(epoch from (fin - inicio)) / 60.0 as min_usados from public.insignias_intentos
  ),
  resumen as (
    select jsonb_build_object(
      'intentos', count(*), 'terminadas', count(*) filter (where estado = 'terminada'),
      'abandonadas', count(*) filter (where estado <> 'terminada'),
      'con_nivel', count(*) filter (where nivel is not null),
      'destacado', count(*) filter (where nivel = 'destacado'), 'solido', count(*) filter (where nivel = 'solido'),
      'personas', count(distinct correo), 'personas_con_insignia', count(distinct correo) filter (where nivel is not null),
      'con_alerta', count(*) filter (where estado = 'terminada' and cardinality(alertas) > 0),
      'ultimos_7', count(*) filter (where created_at > now() - interval '7 days'),
      'previos_7', count(*) filter (where created_at <= now() - interval '7 days' and created_at > now() - interval '14 days')
    ) j from t
  ),
  por_prueba as (
    select coalesce(jsonb_agg(x), '[]'::jsonb) j from (
      select p.id prueba, p.activa, p.limite_min minutos_previstos,
             count(t.ref) filter (where t.version = 2) intentos,
             count(t.ref) filter (where t.version = 2 and t.estado = 'terminada') terminadas,
             count(t.ref) filter (where t.version = 2 and t.nivel = 'destacado') destacado,
             count(t.ref) filter (where t.version = 2 and t.nivel = 'solido') solido,
             count(t.ref) filter (where t.version = 2 and t.estado = 'terminada' and t.nivel is null) sin_nivel,
             round(avg(t.porcentaje) filter (where t.version = 2 and t.estado = 'terminada' and cardinality(t.alertas) = 0), 1) promedio,
             round((avg(t.min_usados) filter (where t.version = 2 and t.estado = 'terminada' and cardinality(t.alertas) = 0))::numeric, 1) minutos,
             count(t.ref) filter (where t.version = 1 and t.estado = 'terminada') antes_terminadas,
             count(t.ref) filter (where t.version = 1 and t.nivel is not null) antes_insignias
        from public.insignias_pruebas p left join t on t.prueba = p.id
       group by p.id, p.activa, p.limite_min, p.orden order by p.orden
    ) x
  ),
  por_area as (
    select coalesce(jsonb_agg(x), '[]'::jsonb) j from (
      select t.prueba, a ->> 'area' area, count(*) n,
             round(100.0 * sum((a ->> 'puntos')::int) / nullif(sum((a ->> 'maximo')::int), 0), 0) pct
        from t cross join lateral jsonb_array_elements(coalesce(t.areas, '[]'::jsonb)) a
       where t.version = 2 and t.estado = 'terminada' and cardinality(t.alertas) = 0 group by 1, 2
    ) x
  ),
  alertas as (
    select coalesce(jsonb_object_agg(a, n), '{}'::jsonb) j
      from (select a, count(*) n from t, unnest(alertas) a where estado = 'terminada' group by a) x
  ),
  dias as (
    select coalesce(jsonb_agg(jsonb_build_object('dia', d::date, 'intentos', coalesce(n, 0), 'insignias', coalesce(g, 0)) order by d), '[]'::jsonb) j
      from generate_series((now() at time zone 'America/Santo_Domingo')::date - 29, (now() at time zone 'America/Santo_Domingo')::date, interval '1 day') d
      left join (select (created_at at time zone 'America/Santo_Domingo')::date dia, count(*) n, count(*) filter (where nivel is not null) g from t group by 1) c on c.dia = d::date
  ),
  situaciones as (
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', s.id, 'prueba', s.prueba, 'area', s.area, 'dificultad', s.dificultad, 'contexto', s.contexto, 'enunciado', s.enunciado,
             'opciones', s.opciones, 'puntos', s.puntos, 'porque', s.porque, 'activa', s.activa,
             'veces', coalesce(q.veces, 0), 'pct', q.pct) order by s.prueba, s.area, s.dificultad, s.id), '[]'::jsonb) j
      from public.insignias_situaciones s
      left join (
        select d.key id, count(*) veces, round(100.0 * avg(d.value::int) / 2, 0) pct
          from t cross join lateral jsonb_each_text(coalesce(t.detalle, '{}'::jsonb)) d
         where t.version = 2 and t.estado = 'terminada' and cardinality(t.alertas) = 0 group by d.key
      ) q on q.id = s.id
  ),
  ultimos as (
    select coalesce(jsonb_agg(x order by x.created_at desc), '[]'::jsonb) j from (
      select ref, prueba, nombre, correo, estado, version, aciertos, total, puntos, puntos_max, porcentaje, nivel, alertas, salidas, created_at, fin,
             round(min_usados::numeric, 1) minutos
        from t order by created_at desc limit 200
    ) x
  )
  select jsonb_build_object('resumen', (select j from resumen), 'por_prueba', (select j from por_prueba), 'por_area', (select j from por_area),
    'alertas', (select j from alertas), 'dias', (select j from dias), 'situaciones', (select j from situaciones), 'ultimos', (select j from ultimos)) into r;
  return r;
end $f$;

-- Apagar o encender una situación. No deja un área sin lo que cada prueba necesita (1 fácil, 2 intermedias, 1 difícil).
create or replace function public.insignia2_situacion_activar(p_id text, p_activa boolean)
returns boolean language plpgsql security definer set search_path to 'public' as $f$
declare s public.insignias_situaciones; v_quedan int;
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'solo admin'; end if;
  select * into s from public.insignias_situaciones where id = p_id;
  if not found then raise exception 'Esa situación no existe.' using errcode = 'P0001'; end if;
  if not p_activa then
    select count(*) into v_quedan from public.insignias_situaciones
     where prueba = s.prueba and area = s.area and dificultad = s.dificultad and activa and id <> p_id;
    if v_quedan < (case when s.dificultad = 2 then 2 else 1 end) then
      raise exception 'No se puede apagar: esa área se quedaría corta de situaciones con la misma dificultad.' using errcode = 'P0001';
    end if;
  end if;
  update public.insignias_situaciones set activa = p_activa where id = p_id;
  return true;
end $f$;

-- Apagar o encender una prueba completa (deja de salir en la página; las insignias ganadas siguen valiendo).
create or replace function public.insignia2_prueba_activar(p_id text, p_activa boolean)
returns boolean language plpgsql security definer set search_path to 'public' as $f$
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'solo admin'; end if;
  update public.insignias_pruebas set activa = p_activa where id = p_id;
  if not found then raise exception 'Esa prueba no existe.' using errcode = 'P0001'; end if;
  return true;
end $f$;

revoke all on function public.insignia2_orden(uuid, text, int) from public, anon, authenticated;
revoke all on function public.insignia2_pruebas(), public.insignia2_buscar(text, text), public.insignia2_iniciar(text, text, text), public.insignia2_preguntas(uuid),
  public.insignia2_entregar(uuid, jsonb, int), public.insignia2_estado(uuid[]) from public;
grant execute on function public.insignia2_pruebas(), public.insignia2_buscar(text, text), public.insignia2_iniciar(text, text, text), public.insignia2_preguntas(uuid),
  public.insignia2_entregar(uuid, jsonb, int), public.insignia2_estado(uuid[]) to anon, authenticated;
revoke all on function public.insignias2_admin(), public.insignia2_situacion_activar(text, boolean), public.insignia2_prueba_activar(text, boolean) from public, anon;
grant execute on function public.insignias2_admin(), public.insignia2_situacion_activar(text, boolean), public.insignia2_prueba_activar(text, boolean) to authenticated;

notify pgrst, 'reload schema';
