-- Directorio de empresas (2 dic 2026): empresas que publicaron en Enlace pero no tienen vacantes de los últimos 30 días.
-- El sitio las muestra como «Sin vacantes abiertas ahora». Solo datos públicos (nombre, conteo, área, provincia, puestos).
create or replace function public.directorio_historial()
returns table (empresa text, total int, ultima timestamptz, areas text[], provincias text[], puestos text[])
language sql stable security definer set search_path = public as $$
  with v as (
    select trim(empresa) e, lower(trim(empresa)) k, estado, created_at, area, provincia, titulo
    from vacantes
    where estado in ('publicada', 'cerrada')
      and coalesce(trim(empresa), '') <> '' and trim(empresa) <> 'Empresa no indicada' and empresa !~* 'confidencial'
  ), g as (
    select k, (array_agg(e order by created_at desc))[1] e, count(*)::int total, max(created_at) ultima,
           max(created_at) filter (where estado = 'publicada' and created_at >= now() - interval '30 days') reciente
    from v group by k
  )
  select g.e, g.total, g.ultima,
    array(select area from v where v.k = g.k and area is not null group by area order by count(*) desc limit 3),
    array(select provincia from v where v.k = g.k and provincia is not null group by provincia order by count(*) desc limit 3),
    array(select titulo from v where v.k = g.k group by titulo order by max(created_at) desc limit 2)
  from g where g.reciente is null
  order by g.ultima desc;
$$;
revoke all on function public.directorio_historial() from public;
grant execute on function public.directorio_historial() to anon, authenticated;
