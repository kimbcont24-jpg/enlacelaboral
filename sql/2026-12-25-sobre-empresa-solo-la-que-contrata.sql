-- «Sobre la empresa» en la vacante: solo sale si la cuenta es la misma empresa que contrata.
-- Antes salía la cuenta que cargó la vacante (por ejemplo «Enlace RD» en vacantes de otras empresas).
create or replace function public.empresa_publica(p_empresa uuid default null::uuid, p_vacante uuid default null::uuid)
 returns table(id uuid, nombre text, sector text, provincia text, descripcion text, sitio_web text, verificada boolean, activas integer, pro boolean, responde_pct integer, responde_horas integer, contratados integer)
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with e as (
    select e.* from empresas e
    where (p_empresa is not null and e.id = p_empresa
           or p_vacante is not null and exists (select 1 from vacantes v where v.id = p_vacante and v.estado = 'publicada' and v.empresa_id = e.id
                and public.empresa_slug(trim(v.empresa)) in (e.perfil_slug, public.empresa_slug(e.nombre))))
      and (not public.has_role(e.owner_id, 'admin'::app_role) or e.perfil_slug = 'enlace-rd')
    limit 1
  ), a as (
    select ap.created_at, ap.etapa, ap.etapa_at from aplicaciones ap join vacantes v on v.id = ap.vacante_id join e on v.empresa_id = e.id
    where ap.created_at > now() - interval '90 days'
  )
  select e.id, e.nombre, e.sector, e.provincia, e.descripcion, e.sitio_web, e.verificada,
    case when e.perfil_slug = 'enlace-rd' then 0 else (select count(*)::int from vacantes v2 where v2.empresa_id = e.id and v2.estado = 'publicada' and v2.created_at > now() - interval '30 days') end,
    (e.plan = 'empresa' and (e.plan_hasta is null or e.plan_hasta >= current_date)),
    case when (select count(*) from a) >= 5 then (100 * (select count(*) from a where etapa <> 'nuevo') / (select count(*) from a))::int end,
    case when (select count(*) from a where etapa <> 'nuevo' and etapa_at is not null) >= 3 then (select percentile_cont(0.5) within group (order by extract(epoch from (etapa_at - created_at)) / 3600) from a where etapa <> 'nuevo' and etapa_at is not null and etapa_at >= created_at)::int end,
    (select count(*)::int from aplicaciones ap join vacantes v on v.id = ap.vacante_id where v.empresa_id = e.id and ap.etapa = 'contratado')
  from e
$function$;
