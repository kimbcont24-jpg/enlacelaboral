-- 28 nov 2026 · Centro de mando del admin (Admin → Inicio).
-- Una sola llamada trae todo lo que necesita la portada del panel: tendencias contra el periodo anterior,
-- serie de 30 días, embudo del candidato, calidad del catálogo, tensión por área y provincia, ritmo de la
-- audiencia (día × hora, hora RD), salud de las automatizaciones y metas.
-- Solo administradoras. Sin correos ni datos personales en la respuesta.

create or replace function public.panel_mando(p_dias integer default 7)
returns jsonb language plpgsql security definer set search_path to '' as $f$
declare
  d int := greatest(1, least(coalesce(p_dias, 7), 90));
  ini timestamptz := now() - make_interval(days => d);
  ant timestamptz := now() - make_interval(days => d * 2);
  hoy date := (now() at time zone 'America/Santo_Domingo')::date;
  r jsonb;
begin
  if not coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) then raise exception 'no autorizado'; end if;

  -- Activas = publicadas de los últimos 30 días (lo que ve la gente)
  create temp table if not exists _act on commit drop as
    select v.id, v.titulo, v.area, v.provincia, v.experiencia, v.salario_min, v.salario_max, v.created_at, v.destacada, v.etiquetas,
      (select substr(t, 10) from unnest(v.etiquetas) t where t like 'm:fuente:%' limit 1) fuente,
      (select substr(t, 11) from unnest(v.etiquetas) t where t like 'm:empresa:%' limit 1) empresa
    from public.vacantes v where v.estado = 'publicada' and v.created_at > now() - interval '30 days';

  r := jsonb_build_object(
    'dias', d,
    'generado', now(),
    'periodo', jsonb_build_object(
      'vacantes', jsonb_build_array(
        (select count(*) from public.vacantes where created_at > ini),
        (select count(*) from public.vacantes where created_at > ant and created_at <= ini)),
      'aplicaciones', jsonb_build_array(
        (select count(*) from public.aplicaciones where created_at > ini),
        (select count(*) from public.aplicaciones where created_at > ant and created_at <= ini)),
      'alertas', jsonb_build_array(
        (select count(*) from public.alertas where created_at > ini),
        (select count(*) from public.alertas where created_at > ant and created_at <= ini)),
      'cuentas', jsonb_build_array(
        (select count(*) from public.profiles where created_at > ini),
        (select count(*) from public.profiles where created_at > ant and created_at <= ini)),
      'vistas', jsonb_build_array(
        (select coalesce(sum(n), 0) from public.vacante_vistas where dia > (now() - make_interval(days => d))::date),
        (select coalesce(sum(n), 0) from public.vacante_vistas where dia > (now() - make_interval(days => d * 2))::date and dia <= (now() - make_interval(days => d))::date)),
      'enviadas', jsonb_build_array(
        (select count(*) from public.aplicaciones where enviada_at > ini),
        (select count(*) from public.aplicaciones where enviada_at > ant and enviada_at <= ini)),
      'redes', jsonb_build_array(
        (select count(*) from public.compartidas where compartida_at > ini),
        (select count(*) from public.compartidas where compartida_at > ant and compartida_at <= ini)),
      'insignias', jsonb_build_array(
        (select count(*) from public.insignias_intentos where fin > ini),
        (select count(*) from public.insignias_intentos where fin > ant and fin <= ini)),
      'empresas_solas', jsonb_build_array(
        (select count(*) from public.vacantes v where v.created_at > ini and 'm:fuente:Publicada por la empresa' = any(v.etiquetas)),
        (select count(*) from public.vacantes v where v.created_at > ant and v.created_at <= ini and 'm:fuente:Publicada por la empresa' = any(v.etiquetas)))
    ),
    'serie', (select coalesce(jsonb_agg(jsonb_build_object(
        'dia', to_char(g.d, 'YYYY-MM-DD'),
        'vacantes', (select count(*) from public.vacantes v where (v.created_at at time zone 'America/Santo_Domingo')::date = g.d::date),
        'aplicaciones', (select count(*) from public.aplicaciones a where (a.created_at at time zone 'America/Santo_Domingo')::date = g.d::date),
        'alertas', (select count(*) from public.alertas a where (a.created_at at time zone 'America/Santo_Domingo')::date = g.d::date),
        'cuentas', (select count(*) from public.profiles p where (p.created_at at time zone 'America/Santo_Domingo')::date = g.d::date),
        'vistas', (select coalesce(sum(n), 0) from public.vacante_vistas w where w.dia = g.d::date)
      ) order by g.d), '[]'::jsonb) from generate_series(hoy - 29, hoy, interval '1 day') g(d)),
    'calidad', (select jsonb_build_object(
        'activas', count(*),
        'con_salario', count(*) filter (where coalesce(salario_min, 0) > 0),
        'con_aplicar', count(*) filter (where exists (select 1 from unnest(etiquetas) t where t like 'm:aplicar:_%')),
        'con_fuente_url', count(*) filter (where exists (select 1 from unnest(etiquetas) t where t like 'm:fuente_url:_%')),
        'con_imagen', count(*) filter (where exists (select 1 from unnest(etiquetas) t where t like 'm:imagen:_%')),
        'exp_indicada', count(*) filter (where experiencia is not null and experiencia <> 'No indica'),
        'con_area', count(*) filter (where area is not null and area <> 'Otros'),
        'destacadas', count(*) filter (where destacada),
        'edad_media_dias', coalesce(round(avg(extract(epoch from now() - created_at) / 86400)::numeric, 1), 0),
        'frescas_7d', count(*) filter (where created_at > now() - interval '7 days'),
        'por_vencer', count(*) filter (where created_at <= now() - interval '25 days'),
        'consultoras', count(*) filter (where exists (select 1 from unnest(etiquetas) t where t like 'm:consultora:%')),
        'empresas_distintas', count(distinct lower(nullif(empresa, ''))),
        'salario_mediana', (select percentile_cont(0.5) within group (order by salario_min) from _act where salario_min > 0)
      ) from _act),
    'areas', (select coalesce(jsonb_agg(x order by (x->>'oferta')::int desc), '[]'::jsonb) from (
        select jsonb_build_object(
          'area', a.ar,
          'oferta', count(*),
          'con_salario', count(*) filter (where a.salario_min > 0),
          'salario', (percentile_cont(0.5) within group (order by a.salario_min) filter (where a.salario_min > 0)),
          'aplicaciones', (select count(*) from public.aplicaciones ap join public.vacantes v on v.id = ap.vacante_id where coalesce(v.area, 'Otros') = a.ar and ap.created_at > now() - interval '30 days'),
          'alertas', (select count(*) from public.alertas al where al.activa and al.area = a.ar)
        ) x from (select coalesce(area, 'Otros') ar, salario_min from _act) a group by a.ar) s),
    'provincias', (select coalesce(jsonb_agg(x order by (x->>'oferta')::int desc), '[]'::jsonb) from (
        select jsonb_build_object(
          'provincia', a.pr,
          'oferta', count(*),
          'aplicaciones', (select count(*) from public.aplicaciones ap join public.vacantes v on v.id = ap.vacante_id where coalesce(v.provincia, 'Sin provincia') = a.pr and ap.created_at > now() - interval '30 days'),
          'alertas', (select count(*) from public.alertas al where al.activa and al.provincia = a.pr)
        ) x from (select coalesce(provincia, 'Sin provincia') pr from _act) a group by a.pr order by count(*) desc limit 12) s),
    'top_vacantes', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select jsonb_build_object('id', v.id, 'titulo', v.titulo, 'empresa',
            (select substr(t, 11) from unnest(v.etiquetas) t where t like 'm:empresa:%' limit 1),
            'aplicaciones', count(ap.id),
            'vistas', (select coalesce(sum(n), 0) from public.vacante_vistas w where w.vacante_id = v.id and w.dia > current_date - 30)) x
        from public.vacantes v join public.aplicaciones ap on ap.vacante_id = v.id and ap.created_at > now() - interval '30 days'
        group by v.id order by count(ap.id) desc, v.created_at desc limit 6) s),
    'mas_vistas', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select jsonb_build_object('id', v.id, 'titulo', v.titulo, 'empresa',
            (select substr(t, 11) from unnest(v.etiquetas) t where t like 'm:empresa:%' limit 1),
            'vistas', sum(w.n),
            'aplicaciones', (select count(*) from public.aplicaciones ap where ap.vacante_id = v.id)) x
        from public.vacante_vistas w join public.vacantes v on v.id = w.vacante_id
        where w.dia > current_date - 30 group by v.id order by sum(w.n) desc limit 6) s),
    'embudo', jsonb_build_object(
        'vistas', (select coalesce(sum(n), 0) from public.vacante_vistas where dia > current_date - 30),
        'aplicaciones', (select count(*) from public.aplicaciones where created_at > now() - interval '30 days'),
        'enviadas', (select count(*) from public.aplicaciones where created_at > now() - interval '30 days' and enviada_at is not null),
        'en_proceso', (select count(*) from public.aplicaciones where created_at > now() - interval '30 days' and coalesce(etapa, 'nuevo') not in ('nuevo', 'descartado')),
        'entrevista', (select count(*) from public.aplicaciones where created_at > now() - interval '30 days' and etapa in ('entrevista', 'contratado')),
        'contratados', (select count(*) from public.aplicaciones where created_at > now() - interval '30 days' and etapa = 'contratado')),
    'ritmo', (select coalesce(jsonb_agg(jsonb_build_array(dw, h, n)), '[]'::jsonb) from (
        select extract(isodow from t at time zone 'America/Santo_Domingo')::int dw, extract(hour from t at time zone 'America/Santo_Domingo')::int h, count(*) n
        from (
          select created_at t from public.aplicaciones where created_at > now() - interval '90 days'
          union all select created_at from public.alertas where created_at > now() - interval '90 days'
          union all select created_at from public.profiles where created_at > now() - interval '90 days'
          union all select created_at from public.insignias_intentos where created_at > now() - interval '90 days'
          union all select created_at from public.seguidores_empresa where created_at > now() - interval '90 days'
          union all select created_at from public.inscripciones_jornada where created_at > now() - interval '90 days'
        ) e group by 1, 2) s),
    'comunidad', jsonb_build_object(
        'cuentas', (select count(*) from public.profiles),
        'con_cv', (select count(*) from public.candidatos where cv is not null and cv::text not in ('{}', 'null')),
        'visibles', (select count(*) from public.candidatos where visible),
        'alertas_activas', (select count(distinct email) from public.alertas where activa),
        'ferias', (select count(*) from public.suscripciones_ferias where activa),
        'seguidores', (select count(*) from public.seguidores_empresa),
        'insignias', (select count(*) from public.insignias_intentos where fin is not null),
        'empresas_cuenta', (select count(*) from public.empresas)),
    'robots', jsonb_build_object(
        'importacion', (select max(at) from privado.importaciones),
        'vacante_nueva', (select max(created_at) from public.vacantes),
        'redes', (select max(compartida_at) from public.compartidas),
        'alertas', (select max(ultimo_envio) from public.alertas),
        'reenvio', (select max(enviada_at) from public.aplicaciones),
        'reenvio_pendientes', (select count(*) from public.aplicaciones a join public.vacantes v on v.id = a.vacante_id where a.enviada_at is null and v.empresa_id is null and a.created_at > now() - interval '7 days'),
        'retenidas', (select count(*) from privado.reenvio_retenidas),
        'gracias', (select max(enviado_at) from public.gracias_empresas),
        'correo', (select max(created_at) from public.borradores where origen = 'correo'),
        'blog', (select max(publicado_at) from public.blog_articulos where estado = 'publicado'),
        'ferias', (select max(created_at) from public.jornadas)),
    'metas', coalesce((select valor::jsonb from public.contenido_sitio where clave = 'metas_panel'), '{}'::jsonb)
  );
  drop table if exists _act;
  return r;
end $f$;

revoke all on function public.panel_mando(integer) from public, anon;
grant execute on function public.panel_mando(integer) to authenticated;
