-- Página de empresa que no se borra (24 dic 2026). Solo lectura: nombres, cantidades y puestos que ya fueron públicos.
-- Fuera: confidenciales, rechazadas, reclutadores independientes, clientes descritos «(vía X)» y la SISALRIL.
-- Leer las etiquetas de todas las vacantes toma 1-2 segundos: la lista se guarda hecha y se renueva cada hora.
create materialized view if not exists privado.empresas_historicas_lista as
  with b as (
    select coalesce((select nullif(btrim(substr(e, 11)), '') from unnest(v.etiquetas) e where e like 'm:recluta:%' limit 1), public.vacante_empresa(v.etiquetas)) n, v.created_at
    from public.vacantes v
    where v.estado in ('publicada', 'cerrada') and not v.etiquetas @> '{m:confidencial:si}'
      and not exists (select 1 from unnest(v.etiquetas) e where e like 'm:reclutador:%')
  ),
  g as (select n, count(*) c, max(created_at) u from b where n is not null group by n),
  l as (select public.empresa_slug(n) s, n, c, u from g where n !~* 'confidencial|no indicada|\(\s*v[ií]a\s')
  select s as slug, (array_agg(n order by u desc))[1] as nombre, sum(c)::int as total, (max(u) at time zone 'America/Santo_Domingo')::date as ultima
  from l where s <> '' group by s having sum(c) >= 3 and not bool_or(privado.es_sisalril(n));
create unique index if not exists empresas_historicas_lista_slug on privado.empresas_historicas_lista (slug);

create or replace function public.empresas_historicas()
returns table(slug text, nombre text, total integer, ultima date)
language sql stable security definer set search_path to '' as $f$
  select l.slug, l.nombre, l.total, l.ultima from privado.empresas_historicas_lista l
$f$;

create or replace function public.empresa_historia(p_slug text)
returns jsonb language sql stable security definer set search_path to 'public' as $f$
  with b as (
    select v.titulo, v.area, v.provincia, v.created_at,
      coalesce((select nullif(btrim(substr(e, 11)), '') from unnest(v.etiquetas) e where e like 'm:recluta:%' limit 1), public.vacante_empresa(v.etiquetas)) n
    from public.vacantes v
    where v.estado in ('publicada', 'cerrada') and not v.etiquetas @> '{m:confidencial:si}'
      and not exists (select 1 from unnest(v.etiquetas) e where e like 'm:reclutador:%')
  ), m as (select * from b where n is not null and public.empresa_slug(n) = p_slug and not privado.es_sisalril(n)),
  u as (select distinct on (lower(btrim(titulo))) btrim(titulo) titulo, area, provincia, (created_at at time zone 'America/Santo_Domingo')::date fecha from m order by lower(btrim(titulo)), created_at desc)
  select jsonb_build_object(
    'total', (select count(*) from m),
    'areas', coalesce((select jsonb_agg(area order by c desc) from (select area, count(*) c from m where area is not null group by 1 order by 2 desc limit 3) a), '[]'::jsonb),
    'provincia', (select provincia from m where provincia is not null group by 1 order by count(*) desc limit 1),
    'puestos', coalesce((select jsonb_agg(to_jsonb(x) order by x.fecha desc, x.titulo) from (select * from u order by fecha desc, titulo limit 12) x), '[]'::jsonb))
$f$;

revoke all on function public.empresas_historicas(), public.empresa_historia(text) from public;
grant execute on function public.empresas_historicas(), public.empresa_historia(text) to anon, authenticated;
select cron.schedule('empresas-historicas', '23 * * * *', $c$ refresh materialized view concurrently privado.empresas_historicas_lista $c$);
