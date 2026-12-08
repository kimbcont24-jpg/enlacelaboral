-- 7 dic 2026 · Radar de empresas (Admin → Empresas → Radar de empresas).
-- Una sola llamada trae TODAS las empresas que existen en Enlace (por sus vacantes o por su cuenta),
-- con vistas, aplicaciones, seguidores, opiniones, contrataciones y si ya tienen cuenta, verificada,
-- perfil reclamado o están en el Motor de empresas (CRM). También el ranking de publicaciones.
-- Solo administradoras. Sin correos de candidatos.

create or replace function public.radar_empresas(p_dias integer default 30)
returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare
  d int := greatest(1, least(coalesce(p_dias, 30), 3650));
  ini timestamptz := now() - make_interval(days => d);
  ant timestamptz := now() - make_interval(days => d * 2);
  r jsonb;
begin
  if not coalesce(public.has_role(auth.uid(), 'admin'::public.app_role), false) then raise exception 'no autorizado'; end if;

  with v as (
    select x.id, trim(x.empresa) nombre, public.empresa_slug(trim(x.empresa)) slug, x.titulo, x.area, x.provincia,
      x.estado, x.created_at, x.empresa_id, x.salario_min, x.salario_max, x.destacada,
      (x.empresa_id is not null and not coalesce(public.has_role(x.owner_id, 'admin'::public.app_role), false)) propia,
      (select substr(t, 10) from unnest(x.etiquetas) t where t like 'm:fuente:%' limit 1) fuente
    from public.vacantes x
    where x.estado in ('publicada', 'cerrada', 'pausada')
      and coalesce(trim(x.empresa), '') <> '' and trim(x.empresa) <> 'Empresa no indicada' and x.empresa !~* 'confidencial'
  ),
  vis as (
    select vacante_id,
      sum(n) filter (where dia >= current_date - d) n,
      sum(n) filter (where dia < current_date - d and dia >= current_date - d * 2) n_ant,
      sum(n) total
    from public.vacante_vistas group by vacante_id
  ),
  ap as (
    select vacante_id,
      count(*) filter (where created_at > ini) n,
      count(*) filter (where created_at > ant and created_at <= ini) n_ant,
      count(*) total
    from public.aplicaciones group by vacante_id
  ),
  vv as (
    select v.*, coalesce(vis.n, 0) vistas, coalesce(vis.n_ant, 0) vistas_ant, coalesce(vis.total, 0) vistas_total,
      coalesce(ap.n, 0) apps, coalesce(ap.n_ant, 0) apps_ant, coalesce(ap.total, 0) apps_total,
      (v.estado = 'publicada' and v.created_at > now() - interval '30 days') activa
    from v left join vis on vis.vacante_id = v.id left join ap on ap.vacante_id = v.id
  ),
  g as (
    select slug, (array_agg(nombre order by created_at desc))[1] nombre,
      count(*)::int total, count(*) filter (where activa)::int activas,
      count(*) filter (where created_at > ini)::int nuevas,
      count(*) filter (where propia)::int propias,
      count(*) filter (where activa and (salario_min is not null or salario_max is not null))::int con_salario,
      sum(vistas)::int vistas, sum(vistas_ant)::int vistas_ant, sum(vistas_total)::int vistas_total,
      sum(apps)::int apps, sum(apps_ant)::int apps_ant, sum(apps_total)::int apps_total,
      max(created_at) ultima, min(created_at) primera,
      (array_agg(area order by created_at desc) filter (where area is not null))[1] area,
      (array_agg(provincia order by created_at desc) filter (where provincia is not null))[1] provincia,
      bool_or(fuente = 'linkedin') linkedin,
      array_agg(distinct empresa_id) filter (where empresa_id is not null) ids_cuenta
    from vv where slug <> '' group by slug
  ),
  cu as (
    select e.id, e.nombre, e.verificada, e.plan, e.plan_hasta, e.perfil_slug, e.created_at, e.contacto_nombre,
      e.contacto_email, e.contacto_telefono, e.sitio_web,
      coalesce(e.perfil_slug, public.empresa_slug(e.nombre)) slug,
      (select count(*) from public.empresa_miembros m where m.empresa_id = e.id and m.estado = 'activo')::int miembros,
      (e.marca is not null and e.marca::text not in ('{}', 'null')) marca
    from public.empresas e
    where not coalesce(public.has_role(e.owner_id, 'admin'::public.app_role), false)
  ),
  todas as (
    select coalesce(g.slug, cu.slug) slug from g full join cu on cu.slug = g.slug
  ),
  seg as (select slug, count(*)::int n, count(*) filter (where created_at > ini)::int nuevos from public.seguidores_empresa group by slug),
  op as (select empresa_slug slug, count(*)::int n, round(avg(estrellas)::numeric, 1) prom from public.opiniones_empresa where estado = 'publicada' group by empresa_slug),
  co as (select public.empresa_slug(empresa) slug, count(*)::int n from public.contrataciones where coalesce(empresa, '') <> '' group by 1),
  sh as (select public.empresa_slug(trim(x.empresa)) slug, count(*)::int n from public.compartidas c join public.vacantes x on x.id = c.vacante_id where c.compartida_at > ini group by 1),
  crm as (
    select distinct on (public.empresa_slug(p.empresa)) public.empresa_slug(p.empresa) slug, p.estado, p.ultimo_envio,
      p.contacto_nombre, p.correo, p.telefono, p.secuencia_paso, p.excluida, p.segmento
    from public.prospectos p where coalesce(p.empresa, '') <> ''
    order by public.empresa_slug(p.empresa), p.actualizada desc nulls last
  ),
  filas as (
    select jsonb_build_object(
      's', t.slug,
      'n', coalesce(g.nombre, c.nombre),
      'tot', coalesce(g.total, 0), 'act', coalesce(g.activas, 0), 'nue', coalesce(g.nuevas, 0), 'pro', coalesce(g.propias, 0),
      'sal', coalesce(g.con_salario, 0),
      'vi', coalesce(g.vistas, 0), 'via', coalesce(g.vistas_ant, 0), 'vit', coalesce(g.vistas_total, 0),
      'ap', coalesce(g.apps, 0), 'apa', coalesce(g.apps_ant, 0), 'apt', coalesce(g.apps_total, 0),
      'ult', g.ultima, 'pri', g.primera, 'ar', g.area, 'pv', g.provincia, 'li', coalesce(g.linkedin, false),
      'seg', coalesce(seg.n, 0), 'segn', coalesce(seg.nuevos, 0),
      'op', coalesce(op.n, 0), 'opp', op.prom, 'con', coalesce(co.n, 0), 'sh', coalesce(sh.n, 0),
      'cu', case when c.id is null then null else jsonb_build_object(
        'id', c.id, 'n', c.nombre, 'ver', c.verificada, 'plan', c.plan, 'hasta', c.plan_hasta,
        'rec', c.perfil_slug is not null, 'at', c.created_at, 'mi', c.miembros, 'marca', c.marca,
        'cn', c.contacto_nombre, 'ce', c.contacto_email, 'ct', c.contacto_telefono, 'web', c.sitio_web) end,
      'crm', case when crm.slug is null then null else jsonb_build_object(
        'e', crm.estado, 'u', crm.ultimo_envio, 'cn', crm.contacto_nombre, 'ce', crm.correo, 'ct', crm.telefono,
        'paso', crm.secuencia_paso, 'x', crm.excluida, 'seg', crm.segmento) end
    ) j
    from todas t
    left join g on g.slug = t.slug
    left join lateral (select * from cu where cu.slug = t.slug or cu.id = any(coalesce(g.ids_cuenta, '{}')) order by cu.verificada desc, cu.created_at limit 1) c on true
    left join seg on seg.slug = t.slug
    left join op on op.slug = t.slug
    left join co on co.slug = t.slug
    left join sh on sh.slug = t.slug
    left join crm on crm.slug = t.slug
    where t.slug is not null and t.slug <> ''
  ),
  top as (
    select jsonb_build_object('id', id, 't', titulo, 'n', nombre, 's', slug, 'ar', area, 'pv', provincia, 'e', estado,
      'at', created_at, 'vi', vistas, 'vit', vistas_total, 'ap', apps, 'apt', apps_total, 'pro', propia, 'f', fuente,
      'sal', (salario_min is not null or salario_max is not null), 'de', destacada, 'act', activa) j
    from vv where vistas > 0 or apps > 0
    order by apps desc, vistas desc limit 300
  )
  select jsonb_build_object(
    'dias', d, 'generado', now(),
    'empresas', coalesce((select jsonb_agg(j) from filas), '[]'::jsonb),
    'vacantes', coalesce((select jsonb_agg(j) from top), '[]'::jsonb),
    'totales', jsonb_build_object(
      'vistas', (select coalesce(sum(n), 0) from public.vacante_vistas where dia >= current_date - d),
      'vistas_ant', (select coalesce(sum(n), 0) from public.vacante_vistas where dia < current_date - d and dia >= current_date - d * 2),
      'apps', (select count(*) from public.aplicaciones where created_at > ini),
      'apps_ant', (select count(*) from public.aplicaciones where created_at > ant and created_at <= ini),
      'cuentas_nuevas', (select count(*) from cu where created_at > ini))
  ) into r;
  return r;
end $f$;

revoke all on function public.radar_empresas(integer) from public, anon;
grant execute on function public.radar_empresas(integer) to authenticated;
