-- Directorio: más empresas top y las instituciones del Estado (13 dic 2026, pedido de Kim)
-- Salen aunque no tengan vacantes. La SISALRIL NO entra nunca (bloqueo en la tabla y en la función).

alter table public.directorio_fijas add column if not exists sector text not null default 'privado';
alter table public.directorio_fijas drop constraint if exists directorio_fijas_sector_chk;
alter table public.directorio_fijas add constraint directorio_fijas_sector_chk check (sector in ('privado','publico','zona-franca'));
alter table public.directorio_fijas drop constraint if exists directorio_fijas_sin_sisalril;
alter table public.directorio_fijas add constraint directorio_fijas_sin_sisalril
  check (empresa !~* 'sisalril|superintendencia de salud y riesgos laborales' and coalesce(portal,'') !~* 'sisalril');

-- Privadas top sin vacantes recientes en Enlace
insert into public.directorio_fijas (empresa, areas, provincias, puestos, portal, sector, nota) values
 ('Banco Santa Cruz', '{"Contabilidad y Finanzas","Servicio al Cliente"}', '{"Distrito Nacional"}', '{}', null, 'privado', 'Banca'),
 ('Banco Caribe', '{"Contabilidad y Finanzas","Servicio al Cliente"}', '{"Distrito Nacional"}', '{}', 'https://e-talent.jobs', 'privado', 'Publica en E-Talent (Evaluar)'),
 ('Banco Promerica', '{"Contabilidad y Finanzas","Servicio al Cliente"}', '{"Distrito Nacional"}', '{}', null, 'privado', 'Banca'),
 ('Seguros Universal', '{"Contabilidad y Finanzas","Servicio al Cliente"}', '{"Distrito Nacional"}', '{}', null, 'privado', 'Seguros'),
 ('Cemex Dominicana', '{"Producción","Ventas"}', '{"Distrito Nacional"}', '{}', null, 'privado', 'Cemento'),
 ('Bahía Príncipe Hotels & Resorts', '{"Hotelería y Turismo"}', '{"La Altagracia (Punta Cana)"}', '{}', null, 'privado', 'Hoteles'),
 ('Hard Rock Hotel & Casino Punta Cana', '{"Hotelería y Turismo"}', '{"La Altagracia (Punta Cana)"}', '{}', null, 'privado', 'Correo candidatospc@ solo en listados de terceros: por confirmar'),
 ('Lopesan Costa Bávaro', '{"Hotelería y Turismo"}', '{"La Altagracia (Punta Cana)"}', '{}', null, 'privado', 'Hoteles'),
 ('Unilever', '{"Ventas","Producción"}', '{"Distrito Nacional"}', '{}', null, 'privado', 'Consumo masivo'),
 ('Grupo Viamar', '{"Ventas","Mantenimiento y Técnicos"}', '{"Distrito Nacional"}', '{}', null, 'privado', 'Correo reclutamiento@ solo en listados de terceros: por confirmar'),
 ('Ferretería Ochoa', '{"Ventas","Logística"}', '{"Santiago"}', '{}', null, 'privado', 'Ferreterías'),
 ('Ferretería Americana', '{"Ventas","Logística"}', '{"Distrito Nacional"}', '{}', null, 'privado', 'Ferreterías'),
 ('Startek', '{"Servicio al Cliente"}', '{"Distrito Nacional"}', '{}', null, 'privado', 'Centros de contacto'),
 ('Foundever', '{"Servicio al Cliente"}', '{"Santo Domingo"}', '{}', null, 'privado', 'Centros de contacto'),
 ('Aerodom', '{"Operaciones","Servicio al Cliente"}', '{"Santo Domingo"}', '{}', null, 'privado', 'Aeropuertos'),
 ('Bimbo Dominicana', '{"Ventas","Producción"}', '{"Santo Domingo"}', '{}', null, 'privado', 'Alimentos'),
 ('Grupo León Jimenes', '{"Producción","Ventas"}', '{"Santiago"}', '{}', null, 'privado', 'Consumo masivo'),
 ('Americano Nickel (Falcondo)', '{"Producción","Ingeniería y Construcción"}', '{"Monseñor Nouel (Bonao)"}', '{}', null, 'privado', 'Minería'),
 ('AES Dominicana', '{"Ingeniería y Construcción","Operaciones"}', '{"Santo Domingo"}', '{}', null, 'privado', 'Energía'),
 ('Delta Comercial', '{"Ventas","Mantenimiento y Técnicos"}', '{"Distrito Nacional"}', '{}', null, 'privado', 'Correo rrhh@ solo en listados de terceros: por confirmar')
on conflict (empresa) do nothing;

-- Instituciones del Estado (sin la SISALRIL). Las que reclutan por concurso público van a Concursa del MAP.
insert into public.directorio_fijas (empresa, areas, provincias, puestos, portal, sector, nota) values
 ('Ministerio de Administración Pública (MAP)', '{"Administración","Recursos Humanos"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Ministerio de Hacienda y Economía', '{"Contabilidad y Finanzas","Administración"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Dirección General de Impuestos Internos (DGII)', '{"Contabilidad y Finanzas","Servicio al Cliente"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Dirección General de Aduanas (DGA)', '{"Logística","Administración"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Tesorería de la Seguridad Social', '{"Contabilidad y Finanzas","Tecnología"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Publica sus avisos en Concursa'),
 ('INFOTEP', '{"Educación","Administración"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Formación técnico profesional'),
 ('Ministerio de Educación (MINERD)', '{"Educación","Administración"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Ministerio de Salud Pública', '{"Salud","Administración"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Servicio Nacional de Salud (SNS)', '{"Salud"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Ministerio de Obras Públicas (MOPC)', '{"Ingeniería y Construcción","Administración"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Ministerio de Industria, Comercio y Mipymes (MICM)', '{"Administración"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Ministerio de Trabajo', '{"Administración","Legal"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Ministerio de Turismo', '{"Hotelería y Turismo","Administración"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Ministerio de Relaciones Exteriores (MIREX)', '{"Administración","Legal"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa (incluye Carrera Diplomática)'),
 ('Ministerio de Agricultura', '{"Agropecuaria y Medio Ambiente"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Ministerio de Educación Superior, Ciencia y Tecnología (MESCyT)', '{"Educación","Administración"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Ministerio de la Vivienda (MIVED)', '{"Ingeniería y Construcción"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Ministerio de Medio Ambiente y Recursos Naturales', '{"Agropecuaria y Medio Ambiente"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Ministerio de la Juventud', '{"Administración"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Dirección General de Migración', '{"Seguridad","Administración"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Dirección General de Pasaportes', '{"Servicio al Cliente","Administración"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Dirección General de Contrataciones Públicas (DGCP)', '{"Administración","Legal"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Instituto Nacional de Administración Pública (INAP)', '{"Educación","Administración"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Contraloría General de la República', '{"Contabilidad y Finanzas"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('INTRANT', '{"Operaciones","Administración"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('OGTIC', '{"Tecnología"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('ProDominicana', '{"Administración","Ventas"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('Pro Consumidor', '{"Servicio al Cliente","Legal"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('INDOTEL', '{"Tecnología","Legal"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Órgano regulador'),
 ('Banco Central de la República Dominicana', '{"Contabilidad y Finanzas","Tecnología"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Recluta por sus propios concursos'),
 ('Superintendencia de Bancos', '{"Contabilidad y Finanzas","Legal"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Órgano regulador'),
 ('Superintendencia de Pensiones (SIPEN)', '{"Contabilidad y Finanzas"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Órgano regulador'),
 ('Superintendencia del Mercado de Valores (SIMV)', '{"Contabilidad y Finanzas","Legal"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Órgano regulador'),
 ('Superintendencia de Seguros', '{"Contabilidad y Finanzas","Legal"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Órgano regulador'),
 ('Cámara de Cuentas', '{"Contabilidad y Finanzas"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Órgano de control'),
 ('Poder Judicial de la República Dominicana', '{"Legal","Administración"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Recluta por sus propios concursos'),
 ('Ministerio Público (Procuraduría General)', '{"Legal"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Recluta por sus propios concursos'),
 ('Junta Central Electoral', '{"Administración","Tecnología"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Órgano autónomo'),
 ('Edesur Dominicana', '{"Ingeniería y Construcción","Servicio al Cliente"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Distribuidora eléctrica'),
 ('Edenorte Dominicana', '{"Ingeniería y Construcción","Servicio al Cliente"}', '{"Santiago"}', '{}', null, 'publico', 'Distribuidora eléctrica'),
 ('Edeeste', '{"Ingeniería y Construcción","Servicio al Cliente"}', '{"Santo Domingo"}', '{}', null, 'publico', 'Distribuidora eléctrica'),
 ('ETED', '{"Ingeniería y Construcción"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Transmisión eléctrica'),
 ('CAASD', '{"Ingeniería y Construcción","Servicio al Cliente"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Agua'),
 ('INAPA', '{"Ingeniería y Construcción"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Agua'),
 ('Seguro Nacional de Salud (SeNaSa)', '{"Salud","Servicio al Cliente"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Seguro de salud del Estado'),
 ('Banco Agrícola', '{"Contabilidad y Finanzas","Agropecuaria y Medio Ambiente"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Banca pública'),
 ('Seguros Reservas', '{"Contabilidad y Finanzas","Servicio al Cliente"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Grupo Reservas'),
 ('AFP Reservas', '{"Contabilidad y Finanzas","Servicio al Cliente"}', '{"Distrito Nacional"}', '{}', null, 'publico', 'Grupo Reservas'),
 ('INAIPI', '{"Educación","Salud"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa'),
 ('ONAPI', '{"Legal","Administración"}', '{"Distrito Nacional"}', '{}', 'https://map.gob.do/Concursa/', 'publico', 'Concursa')
on conflict (empresa) do update set sector = excluded.sector, portal = coalesce(public.directorio_fijas.portal, excluded.portal);

update public.directorio_fijas set sector = 'publico' where empresa = 'Banreservas';

drop function if exists public.directorio_historial();
create function public.directorio_historial()
returns table(empresa text, total integer, ultima timestamptz, areas text[], provincias text[], puestos text[], portal text, sector text)
language sql stable security definer set search_path to 'public'
as $$
  with v as (
    select trim(empresa) e, lower(trim(empresa)) k, estado, created_at, area, provincia, titulo
    from vacantes
    where estado in ('publicada', 'cerrada')
      and coalesce(trim(empresa), '') <> '' and trim(empresa) <> 'Empresa no indicada' and empresa !~* 'confidencial'
      and empresa !~* 'sisalril'
  ), g as (
    select k, (array_agg(e order by created_at desc))[1] e, count(*)::int total, max(created_at) ultima,
           max(created_at) filter (where estado = 'publicada' and created_at >= now() - interval '30 days') reciente
    from v group by k
  ), f as (
    select * from directorio_fijas where activa and empresa !~* 'sisalril'
  ), h as (
    select g.e, g.total, g.ultima,
      array(select area from v where v.k = g.k and area is not null group by area order by count(*) desc limit 3) areas,
      array(select provincia from v where v.k = g.k and provincia is not null group by provincia order by count(*) desc limit 3) provincias,
      array(select titulo from v where v.k = g.k group by titulo order by max(created_at) desc limit 2) puestos,
      (select f.portal from f where lower(trim(f.empresa)) = g.k) portal,
      (select f.sector from f where lower(trim(f.empresa)) = g.k) sector
    from g where g.reciente is null
  )
  select * from h
  union all
  select f.empresa, 0, f.creada, f.areas, f.provincias, f.puestos, f.portal, f.sector
  from f
  where not exists (select 1 from g where g.k = lower(trim(f.empresa)))
  order by 3 desc;
$$;
revoke all on function public.directorio_historial() from public;
grant execute on function public.directorio_historial() to anon, authenticated;
