-- 20 dic 2026 (pedido de Kim; ya aplicado en Supabase): HIT al directorio aunque no tenga vacantes, con su correo de vacantes.
insert into directorio_fijas (empresa, areas, provincias, puestos, portal, activa, nota, sector)
values ('Haina International Terminals (HIT)', array['Logística'], array['San Cristóbal'], array[]::text[], 'mailto:vacantes@hit.com.do', true, 'Empresa top de logística (puerto de Haina). Correo de vacantes dado por Kim el 20 dic 2026; sin vacantes abiertas a esa fecha.', 'privado');
update prospectos set correo = 'vacantes@hit.com.do', otros_correos = array['atencionalcliente@hit.com.do'],
  prioridad = 'A', tamano = 'grande', sitio_web = coalesce(sitio_web, 'https://www.hit.com.do'),
  nota = 'Empresa top de logística. vacantes@hit.com.do lo dio Kim el 20 dic 2026 (reclutamiento). atencionalcliente@ es de servicio al cliente.'
 where empresa = 'Haina International Terminals (HIT)';
