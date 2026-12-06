-- Insignias: panel de resultados para la administradora (5 dic 2026)
-- Solo lectura, más un interruptor para apagar una pregunta. Solo admin (has_role).
-- El banco sigue sin lectura directa: el enunciado sale aquí, la respuesta correcta no.

create or replace function public.insignias_admin()
returns jsonb language plpgsql stable security definer set search_path to 'public' as $f$
declare r jsonb;
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'solo admin'; end if;

  with t as (
    select *, extract(epoch from (fin - inicio)) / 60.0 as min_usados
      from public.insignias_intentos
  ),
  resumen as (
    select jsonb_build_object(
      'intentos', count(*),
      'terminadas', count(*) filter (where estado = 'terminada'),
      'abandonadas', count(*) filter (where estado <> 'terminada'),
      'con_nivel', count(*) filter (where nivel is not null),
      'destacado', count(*) filter (where nivel = 'destacado'),
      'solido', count(*) filter (where nivel = 'solido'),
      'personas', count(distinct correo),
      'personas_con_insignia', count(distinct correo) filter (where nivel is not null),
      'con_alerta', count(*) filter (where estado = 'terminada' and cardinality(alertas) > 0),
      'ultimos_7', count(*) filter (where created_at > now() - interval '7 days'),
      'previos_7', count(*) filter (where created_at <= now() - interval '7 days' and created_at > now() - interval '14 days')
    ) j from t
  ),
  por_prueba as (
    select coalesce(jsonb_agg(x order by x.intentos desc), '[]'::jsonb) j from (
      select prueba,
             count(*) intentos,
             count(*) filter (where estado = 'terminada') terminadas,
             count(*) filter (where nivel = 'destacado') destacado,
             count(*) filter (where nivel = 'solido') solido,
             count(*) filter (where estado = 'terminada' and nivel is null) sin_nivel,
             round(avg(porcentaje) filter (where estado = 'terminada'), 1) promedio,
             round((avg(min_usados) filter (where estado = 'terminada'))::numeric, 1) minutos,
             public.insignia_minutos(prueba) minutos_previstos
        from t group by prueba
    ) x
  ),
  alertas as (
    select coalesce(jsonb_object_agg(a, n), '{}'::jsonb) j
      from (select a, count(*) n from t, unnest(alertas) a where estado = 'terminada' group by a) x
  ),
  dias as (
    select coalesce(jsonb_agg(jsonb_build_object('dia', d::date, 'intentos', coalesce(n, 0), 'insignias', coalesce(g, 0)) order by d), '[]'::jsonb) j
      from generate_series((now() at time zone 'America/Santo_Domingo')::date - 29, (now() at time zone 'America/Santo_Domingo')::date, interval '1 day') d
      left join (
        select (created_at at time zone 'America/Santo_Domingo')::date dia, count(*) n, count(*) filter (where nivel is not null) g
          from t group by 1
      ) c on c.dia = d::date
  ),
  -- Cada pregunta: cuántas veces salió y cuántas se acertó (solo pruebas terminadas y sin alertas).
  preguntas as (
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', b.id, 'prueba', b.prueba, 'enunciado', b.enunciado, 'activa', b.activa,
             'veces', coalesce(s.veces, 0), 'aciertos', coalesce(s.aciertos, 0)
           ) order by b.prueba, b.id), '[]'::jsonb) j
      from public.insignias_banco b
      left join (
        select q.id, count(*) veces,
               count(*) filter (where i.respuestas ->> q.id ~ '^\d$' and (i.respuestas ->> q.id)::int = bb.correcta) aciertos
          from public.insignias_intentos i
          cross join lateral unnest(i.preguntas) q(id)
          join public.insignias_banco bb on bb.id = q.id
         where i.estado = 'terminada' and cardinality(i.alertas) = 0
         group by q.id
      ) s on s.id = b.id
  ),
  ultimos as (
    select coalesce(jsonb_agg(x order by x.created_at desc), '[]'::jsonb) j from (
      select ref, prueba, nombre, correo, estado, aciertos, total, porcentaje, nivel, alertas, salidas, created_at, fin,
             round(min_usados::numeric, 1) minutos
        from t order by created_at desc limit 200
    ) x
  )
  select jsonb_build_object(
    'resumen', (select j from resumen), 'por_prueba', (select j from por_prueba), 'alertas', (select j from alertas),
    'dias', (select j from dias), 'preguntas', (select j from preguntas), 'ultimos', (select j from ultimos)
  ) into r;
  return r;
end $f$;

-- Apagar o encender una pregunta del banco (las apagadas no salen en pruebas nuevas).
create or replace function public.insignia_pregunta_activar(p_id text, p_activa boolean)
returns boolean language plpgsql security definer set search_path to 'public' as $f$
declare v_prueba text; v_quedan int;
begin
  if not has_role(auth.uid(), 'admin'::app_role) then raise exception 'solo admin'; end if;
  select prueba into v_prueba from public.insignias_banco where id = p_id;
  if not found then raise exception 'Esa pregunta no existe.' using errcode = 'P0001'; end if;
  if not p_activa then
    select count(*) into v_quedan from public.insignias_banco where prueba = v_prueba and activa and id <> p_id;
    -- Cada prueba necesita 12 preguntas: no se deja apagar por debajo de eso.
    if v_quedan < 12 then
      raise exception 'No se puede apagar: esta prueba se quedaría con menos de 12 preguntas.' using errcode = 'P0001';
    end if;
  end if;
  update public.insignias_banco set activa = p_activa where id = p_id;
  return true;
end $f$;

revoke all on function public.insignias_admin(), public.insignia_pregunta_activar(text, boolean) from public, anon;
grant execute on function public.insignias_admin(), public.insignia_pregunta_activar(text, boolean) to authenticated;

notify pgrst, 'reload schema';
