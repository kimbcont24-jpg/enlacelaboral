-- 19 dic 2026 · Vistas que no se reinician + datos de las cuentas de empresa para admin.

-- 1) Panel de empresa: todas las vistas desde siempre (antes tope de 120 días).
--    Suma también las vacantes de su perfil que Enlace reunió (empresa verificada con perfil reclamado).
create or replace function public.vistas_mis_vacantes(p_dias integer default 30)
 returns table(vacante_id uuid, dia date, n integer)
 language sql stable security definer set search_path to 'public'
as $$
  with yo as (select public.mi_dueno() d),
  slugs as (select e.perfil_slug s from empresas e, yo where e.owner_id = yo.d and e.verificada and e.perfil_slug is not null),
  mias as (
    select v.id from vacantes v, yo where v.owner_id = yo.d
    union
    select v.id from vacantes v where exists (select 1 from slugs) and empresa_slug(vacante_empresa(v.etiquetas)) in (select s from slugs)
  )
  select vv.vacante_id, vv.dia, vv.n from vacante_vistas vv
  where vv.vacante_id in (select id from mias)
    and vv.dia >= current_date - greatest(1, least(coalesce(p_dias, 30), 3650))
$$;

-- 2) Perfil público y panel «Mi empresa»: además de 30 días, el total desde siempre.
create or replace function public.empresa_audiencia(p_slug text)
 returns json language sql stable security definer set search_path to 'public'
as $$
  with v as (
    select id from vacantes
    where estado = 'publicada' and created_at > now() - interval '30 days'
      and empresa_slug(vacante_empresa(etiquetas)) = p_slug
  ),
  todas as (
    select id from vacantes
    where estado in ('publicada', 'cerrada', 'pausada') and empresa_slug(vacante_empresa(etiquetas)) = p_slug
  )
  select json_build_object(
    'vistas', coalesce((select sum(n) from vacante_vistas vv where vv.vacante_id in (select id from v) and vv.dia >= current_date - 30), 0),
    'vistas_total', coalesce((select sum(n) from vacante_vistas vv where vv.vacante_id in (select id from todas)), 0),
    'aplicaciones', (select count(*) from aplicaciones a where a.vacante_id in (select id from v)),
    'seguidores', (select count(*) from seguidores_empresa s where s.slug = p_slug),
    'empresa_id', (select x.id from empresas x
                   where x.verificada and x.perfil_slug = p_slug
                     and (not has_role(x.owner_id, 'admin'::app_role) or x.perfil_slug = 'enlace-rd')
                   limit 1)
  )
$$;

-- 3) Admin → Cuentas de empresas: actividad de cada cuenta (solo admin).
create or replace function public.admin_cuentas_empresas()
 returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare r jsonb;
begin
  if not coalesce(has_role(auth.uid(), 'admin'::app_role), false) then raise exception 'no autorizado'; end if;
  with e as (
    select x.*, coalesce(x.perfil_slug, empresa_slug(x.nombre)) slug from empresas x
  ),
  vac as (
    select e.id empresa_id, v.id, v.estado, v.created_at, (v.owner_id = e.owner_id) propia
    from e join vacantes v on v.owner_id = e.owner_id
       or (e.verificada and e.perfil_slug is not null and empresa_slug(vacante_empresa(v.etiquetas)) = e.perfil_slug)
  )
  select coalesce(jsonb_object_agg(e.id, jsonb_build_object(
    'correo_cuenta', u.email,
    'ingreso', u.last_sign_in_at,
    'confirmado', u.email_confirmed_at is not null,
    'tel_perfil', p.telefono,
    'propias', (select count(*) from vac where vac.empresa_id = e.id and propia),
    'activas', (select count(*) from vac where vac.empresa_id = e.id and estado = 'publicada' and created_at > now() - interval '30 days'),
    'reunidas', (select count(*) from vac where vac.empresa_id = e.id and not propia),
    'ultima_vacante', (select max(created_at) from vac where vac.empresa_id = e.id),
    'vistas_total', (select coalesce(sum(n), 0) from vacante_vistas w where w.vacante_id in (select id from vac where vac.empresa_id = e.id)),
    'vistas_30', (select coalesce(sum(n), 0) from vacante_vistas w where w.dia >= current_date - 30 and w.vacante_id in (select id from vac where vac.empresa_id = e.id)),
    'apps', (select count(*) from aplicaciones a where a.vacante_id in (select id from vac where vac.empresa_id = e.id)),
    'apps_30', (select count(*) from aplicaciones a where a.created_at > now() - interval '30 days' and a.vacante_id in (select id from vac where vac.empresa_id = e.id)),
    'sin_revisar', (select count(*) from aplicaciones a where coalesce(a.etapa, 'nuevo') = 'nuevo' and a.vacante_id in (select id from vac where vac.empresa_id = e.id and propia)),
    'contratados', (select count(*) from aplicaciones a where a.etapa = 'contratado' and a.vacante_id in (select id from vac where vac.empresa_id = e.id)),
    'miembros', (select count(*) from empresa_miembros m where m.empresa_id = e.id and m.estado = 'activo'),
    'seguidores', (select count(*) from seguidores_empresa s where s.slug = e.slug),
    'marca', (e.marca is not null and e.marca::text not in ('{}', 'null')),
    'descripcion', e.descripcion is not null and e.descripcion <> '',
    'sitio_web', e.sitio_web,
    'perfil_slug', e.perfil_slug,
    'admin', coalesce(has_role(e.owner_id, 'admin'::app_role), false)
  )), '{}'::jsonb) into r
  from e left join auth.users u on u.id = e.owner_id left join profiles p on p.id = e.owner_id;
  return r;
end $$;

revoke all on function public.admin_cuentas_empresas() from public, anon;
grant execute on function public.admin_cuentas_empresas() to authenticated;
