-- Copia de la migración empresas_historial_20dic (aplicada en Supabase).
-- Empresas que publicaron en Enlace en el último año (vacantes publicadas o ya cerradas), agrupadas por nombre.
-- La usan las secciones por sector (/salud…) para que una institución no desaparezca cuando no tiene vacantes
-- abiertas. Solo datos que ya fueron públicos: nombre, cuántas, la última fecha, provincia, áreas y algunos puestos.
create or replace function public.empresas_historial(p_dias integer default 365)
returns table(empresa text, total integer, abiertas integer, ultima timestamptz, provincia text, areas text[], titulos text[])
language sql stable security definer set search_path to 'public' as $f$
  select v.empresa,
         count(*)::int,
         count(*) filter (where v.estado = 'publicada')::int,
         max(v.created_at),
         mode() within group (order by v.provincia),
         array_agg(distinct v.area) filter (where v.area is not null),
         (array_agg(v.titulo order by v.created_at desc))[1:8]
    from vacantes v
   where v.estado in ('publicada', 'cerrada')
     and v.created_at > now() - make_interval(days => least(greatest(coalesce(p_dias, 365), 1), 730))
     and coalesce(v.empresa, '') <> ''
     and v.empresa !~* 'confidencial|no indicada'
     and not ('m:confidencial:si' = any(coalesce(v.etiquetas, '{}'::text[])))
   group by v.empresa
$f$;
revoke all on function public.empresas_historial(integer) from public;
grant execute on function public.empresas_historial(integer) to anon, authenticated;
