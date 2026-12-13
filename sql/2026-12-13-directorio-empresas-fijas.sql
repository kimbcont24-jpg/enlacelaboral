-- Empresas fijas del directorio (13 dic 2026, pedido de Kim)
-- Empresas grandes que deben salir en /empresas-contratando aunque hoy no tengan
-- vacantes de los últimos 30 días cargadas en Enlace. La tarjeta lleva a su portal
-- de empleo o a su correo de reclutamiento.

create table if not exists public.directorio_fijas (
  empresa    text primary key,
  areas      text[] not null default '{}',
  provincias text[] not null default '{}',
  puestos    text[] not null default '{}',
  portal     text,            -- https://… o mailto:…
  activa     boolean not null default true,
  nota       text,
  creada     timestamptz not null default now()
);
alter table public.directorio_fijas enable row level security;
-- Sin políticas: solo se lee por la función de abajo (security definer).

insert into public.directorio_fijas (empresa, areas, provincias, puestos, portal, nota) values
  ('Banreservas', '{"Contabilidad y Finanzas","Servicio al Cliente"}', '{"Distrito Nacional"}', '{}', null,
   'Sin portal ni correo de reclutamiento público encontrado (13 dic 2026).'),
  ('Cervecería Nacional Dominicana', '{"Producción","Logística","Ventas"}', '{"Santo Domingo"}',
   '{"Supervisor de Producción","Supervisor de Distribución"}',
   'https://cerveceria-nacional-dominicana.na.teamtailor.com/jobs', 'Portal Teamtailor («Trabaja con nosotros» de cnd.com.do).'),
  ('Grupo Carol', '{"Salud","Ventas"}', '{"Distrito Nacional"}', '{}',
   'mailto:reclutamiento@farmaciacarol.com', 'Correo publicado por Grupo Carol en sus vacantes de LinkedIn.')
on conflict (empresa) do update set areas = excluded.areas, provincias = excluded.provincias,
  puestos = excluded.puestos, portal = excluded.portal, nota = excluded.nota;

drop function if exists public.directorio_historial();
create function public.directorio_historial()
returns table(empresa text, total integer, ultima timestamptz, areas text[], provincias text[], puestos text[], portal text)
language sql stable security definer set search_path to 'public'
as $$
  with v as (
    select trim(empresa) e, lower(trim(empresa)) k, estado, created_at, area, provincia, titulo
    from vacantes
    where estado in ('publicada', 'cerrada')
      and coalesce(trim(empresa), '') <> '' and trim(empresa) <> 'Empresa no indicada' and empresa !~* 'confidencial'
  ), g as (
    select k, (array_agg(e order by created_at desc))[1] e, count(*)::int total, max(created_at) ultima,
           max(created_at) filter (where estado = 'publicada' and created_at >= now() - interval '30 days') reciente
    from v group by k
  ), h as (
    select g.e, g.total, g.ultima,
      array(select area from v where v.k = g.k and area is not null group by area order by count(*) desc limit 3) areas,
      array(select provincia from v where v.k = g.k and provincia is not null group by provincia order by count(*) desc limit 3) provincias,
      array(select titulo from v where v.k = g.k group by titulo order by max(created_at) desc limit 2) puestos,
      (select f.portal from directorio_fijas f where lower(trim(f.empresa)) = g.k and f.activa) portal
    from g where g.reciente is null
  )
  select * from h
  union all
  select f.empresa, 0, f.creada, f.areas, f.provincias, f.puestos, f.portal
  from directorio_fijas f
  where f.activa and not exists (select 1 from g where g.k = lower(trim(f.empresa)))
  order by 3 desc;
$$;
revoke all on function public.directorio_historial() from public;
grant execute on function public.directorio_historial() to anon, authenticated;
