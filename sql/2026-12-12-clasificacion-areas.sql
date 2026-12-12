-- 12 dic 2026 · Nueva clasificación de áreas de Enlace Laboral (21 áreas).
-- ⚠️ ARCHIVO GENERADO por scripts/generar-sql-areas.mjs desde src/lib/clasificacion.ts. No editar a mano.

create or replace function public.clasificar_area(p_titulo text, p_area text default '')
returns text language plpgsql immutable as $$
declare
  t text := translate(lower(coalesce(p_titulo, '')), 'áéíóúüñàèìòù', 'aeiouunaeiou');
  validas text[] := array['Ventas', 'Servicio al Cliente', 'Administración', 'Contabilidad y Finanzas', 'Recursos Humanos', 'Tecnología', 'Mercadeo y Comunicación', 'Logística', 'Producción', 'Ingeniería y Construcción', 'Mantenimiento y Técnicos', 'Operaciones', 'Hotelería y Turismo', 'Gastronomía y Restaurantes', 'Salud', 'Educación', 'Legal', 'Seguridad', 'Limpieza y Servicios Generales', 'Belleza y Cuidado Personal', 'Agropecuaria y Medio Ambiente'];
  a text;
begin
  if t ~ 'manufactur|ensambl|calidad|quality|zona franca|\ymfg\y|slitter|extrusi|inyeccion de plastic' then return 'Producción'; end if;
  if t ~ 'mensajer|chofer|delivery|repartid|motorista|montacarg' then return 'Logística'; end if;
  if t ~ 'visitador|vendedor|ejecutiv[oa]s?(\/a|\(a\))? de (venta|negocio|cuenta)|asesor(a|es)?(\/a|\(a\))? de venta|representante(s)? de venta|promotor' then return 'Ventas'; end if;
  if t ~ '\yseguridad\y(?! (y salud|industrial|ocupacional|e higiene|en el trabajo|de la informacion|informatica|social|alimentaria))|vigilan|guardian|custodi|escolta|centro de monitoreo|portero|control de acceso|agente de proteccion|proteccion ejecutiv|\ycctv|prevencion de perdidas|loss prevention|security officer' then return 'Seguridad'; end if;
  if t ~ 'abogad|paralegal|\ylegal|juridic|notari|defensor|procurador|alguacil|\yjuez|cumplimiento|compliance' then return 'Legal'; end if;
  if t ~ 'docente|\ymaestr[oa]s?\y(?! (constructor|de obra|plomer|electric|ebanist|carpinter|soldador|albanil))|profesor|teacher|\ytutor|educador|educativ|academic|pedagog|orientador|escolar|estudiantil|bibliotec|instructional|elementary|preescolar|nivel inicial|primaria|secundaria|\yrector|mentor' then return 'Educación'; end if;
  if t ~ 'estilista|stylist|peluquer|barber|manicur|pedicur|cosmetolog|maquillad|champun|esteticista|salon de belleza|masajista|\yunas\y|cejas|pestanas|shamponier|shampooner|acrilista' then return 'Belleza y Cuidado Personal'; end if;
  if t ~ 'enfermer|\ymedic[oa]s?\y|\ydoctor|farmac|odontolog|bioanalist|flebotom|psicolog|fisioterap|terapeut|rehabilitacion|envejeciente|adulto mayor|geriatr|nutricion|optometr|paramedic|radiolog|imagenes medicas|\ynurse' then return 'Salud'; end if;
  if t ~ 'mercadeo|marketing|publicidad|publicista|community manager|redes sociales|social media|contenido|disen[oa]|graphic|multimedia|fotograf|\yvideo|audiovisual|editor|redactor|copywriter|periodist|\ycomunicacion|camarograf|sonidista|\ydj\y|visual merchandis|promociones|\ymarcas?\y|relaciones publicas|\ybranding|decorad' then return 'Mercadeo y Comunicación'; end if;
  if t ~ 'software|desarrollad|developer|programad|devops|devsecops|full ?stack|front ?end|back ?end|\yqa\y|tester|testing|ciberseg|programacion|soporte tecnico|help ?desk|service desk|\yti\y|\yit\y|informatic|\ysistemas\y|infraestructura(?! civil)|\yredes\y|cloud|\ydata\y|\ydatos\y|business intelligence|\ybi\y|\ysap\y|dynamics|\yllm|machine learning|inteligencia artificial|\yux\y|\yui\y|telecomunic|tecnologi|scrum|product owner|base de datos' then return 'Tecnología'; end if;
  if t ~ 'ingenier(?![^ ]* (de |en )?(calidad|industrial|procesos|produccion|agronom|software|sistemas|datos|manufactura))|\ying\y|arquitect' then return 'Ingeniería y Construcción'; end if;
  if t ~ 'mantenimiento|maintenance|electric|electromecanic|electronic|mecanic|refrigeracion|climatiz|aire acondicionado|hvac|chiller|plomer|soldador|soldadura|herrer|ebanist|carpinter|tapicer|\ypintor|pintura|gomer|instrumentista|instalador|\yreparador|cerrajer|fumigad|blower|fotovoltaic|paneles solares|montaje|automotriz|facilidades|tecnic[oa]s? (de |en )?(campo|cocinas?|equipos)' then return 'Mantenimiento y Técnicos'; end if;
  if t ~ 'administrativ|secretari|recepcionista(?! de (spa|hotel))|archiv|digitador|procesador de datos|oficinista|auxiliar de oficina|asistente (ejecutiv|de presidencia|de gerencia|de direccion|personal|de vicepresidencia)|office (assistant|manager)' then return 'Administración'; end if;
  if t ~ 'recursos humanos|\yrrhh\y|gestion humana|talento humano|reclut|seleccion de personal|\ynomina|capacitacion|relaciones laborales|compensaci|\yhr\y|people' then return 'Recursos Humanos'; end if;
  if t ~ 'contab|contador|finanz|financier|tesorer|auditor|cobro|cobrador|cobranza|recuperacion|credito|cuentas por (pagar|cobrar)|facturacion|impuest|\ytax\y|fiscal|banca\y|banking|bancari|cajer[oa] de banco|inversion|riesgo|costos|presupuesto|conciliacion|seguros|actuari|treasury|accountant|accounting|reportes regulatorios|prestamo' then return 'Contabilidad y Finanzas'; end if;
  if t ~ 'logistic|almacen|bodega|inventario|despach|chofer|conductor|driver|mensajer|delivery|repartid|motorista|montacarg|transport|distribucion|\yflota\y|flotilla|suministro|compras|comprador|\ybuyer|licitacion|aduana|importaci|exportaci|\ystock|recibidor|recepcion de mercancia|patanista|supply chain|materiales' then return 'Logística'; end if;
  if t ~ '\yventa|vendedor|\ycomercial|\ysales|promotor|mercaderista|gondoler|reponedor|preventa|pre-venta|inmobiliari|bienes raices|ejecutiv[oa] de (cuenta|negocio|venta)|gestor(a)? de negocio|oficial de negocio|account|televenta|telemercad|visitador|business development|desarrollo de negocio' then return 'Ventas'; end if;
  if t ~ 'cocin|\ychef|\ycook\y|mesero|mesera|camarer[oa]s?\y(?! de (habitacion|piso))|bartender|barista|\ybar(es)?\y|steward|stuart|fregad|lavaplatos|panader|reposter|pasteler|postres|picader|carnicer|pizz|parrill|restaurante|cafeteria|comedor|alimentos y bebidas|\yfood\y|\yhost(ess)?\y|cristaler|jef[ea](\/a)? de partida|delicatessen' then return 'Gastronomía y Restaurantes'; end if;
  if t ~ 'limpieza|conserj|mayordom|\yaseo\y|utility|servicios generales|jardiner|domestic|ninera|lavander|lavador|organizacion de espacios|lavado|cuidador(a)? infantil|organizador(a)? de espacios' then return 'Limpieza y Servicios Generales'; end if;
  if t ~ 'hotel|resort|turis|camarist|ama de llaves|gobernant|housekeep|houseman|front ?desk|front office|concierge|botones|bellboy|valet|animacion|animador|entertainment|salvavidas|socorrista|\yguest|huesped|reservas|reservation|revenue|\ytour|aeropuerto|boarding|aerolinea|tripulant|azafat|\yspa\y|evento|piscin|fitness|gimnasio|entrenador|recreacion|canchero|habitaciones|areas publicas' then return 'Hotelería y Turismo'; end if;
  if t ~ 'ambiental|medioambient|mascota|canino|agronom|agricol|agropecuar|veterinar|ganader|avicol|\yfinca|cosecha|zootecn|cuidado (felino|canino|animal)' then return 'Agropecuaria y Medio Ambiente'; end if;
  if t ~ 'construccion|grua|cargador frontal|mini cargador|retroexcavadora|equipo pesado|capataz|sheetrock|estuquer|\yterminador|subcontrato|\yobras?\y|albanil|maestro constructor|residente|agrimensor|topograf|dibujante|varillero' then return 'Ingeniería y Construcción'; end if;
  if t ~ 'produccion|operari|\yplanta\y|calidad|quality|operador(a)? (de )?(maquina|equipos|produccion|general|i|ii|iii)\y|machine operator|costurer|empacador|empaque|maquinista|prototipo|armador|montador|inspector de calidad|tinter|flexograf|conversion|surtidor' then return 'Producción'; end if;
  if t ~ 'servicio al cliente|atencion al (cliente|usuario|publico)|customer|call center|contact center|cajer|teleoperador|agente (de )?(servicio|llamadas|telefonic|bilingue)|representante (de )?servicio|soporte al cliente|telefonista|experiencia del cliente' then return 'Servicio al Cliente'; end if;
  if t ~ 'operacion|operations|mejora continua|excelencia operacional|\yehs\y|seguridad y salud|salud ocupacional|seguridad industrial|seguridad en el trabajo|planificacion|proyecto|project|\ypmo\y|procesos' then return 'Operaciones'; end if;
  -- Sin pistas en el título: se queda el área que traía, si es una de las 21.
  select v into a from unnest(validas) v where lower(v) = lower(trim(coalesce(p_area, ''))) limit 1;
  return coalesce(a, 'Otros');
end $$;

-- Al crear una vacante (o cambiarle el título) se clasifica sola. Si se cambia solo el área a mano, se respeta.
-- Las vacantes que publica la empresa desde su panel conservan el área que ella eligió.
create or replace function public.vacantes_clasificar_area() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.titulo is not distinct from old.titulo then return new; end if;
  if 'm:fuente:Publicada por la empresa' = any(coalesce(new.etiquetas, '{}')) and new.area = any(array['Ventas', 'Servicio al Cliente', 'Administración', 'Contabilidad y Finanzas', 'Recursos Humanos', 'Tecnología', 'Mercadeo y Comunicación', 'Logística', 'Producción', 'Ingeniería y Construcción', 'Mantenimiento y Técnicos', 'Operaciones', 'Hotelería y Turismo', 'Gastronomía y Restaurantes', 'Salud', 'Educación', 'Legal', 'Seguridad', 'Limpieza y Servicios Generales', 'Belleza y Cuidado Personal', 'Agropecuaria y Medio Ambiente']) then return new; end if;
  new.area := public.clasificar_area(new.titulo, new.area);
  return new;
end $$;

drop trigger if exists vacantes_clasificar_area on public.vacantes;
create trigger vacantes_clasificar_area before insert or update of titulo on public.vacantes
  for each row execute function public.vacantes_clasificar_area();

-- Reclasificar lo que ya está cargado (con respaldo). Correr SOLO después de publicar el sitio con las 21 áreas.
create table if not exists privado.respaldo_area_20261212 as select id, area from public.vacantes;
update public.vacantes v set area = public.clasificar_area(v.titulo, v.area)
where not ('m:fuente:Publicada por la empresa' = any(coalesce(v.etiquetas, '{}')) and v.area = any(array['Ventas', 'Servicio al Cliente', 'Administración', 'Contabilidad y Finanzas', 'Recursos Humanos', 'Tecnología', 'Mercadeo y Comunicación', 'Logística', 'Producción', 'Ingeniería y Construcción', 'Mantenimiento y Técnicos', 'Operaciones', 'Hotelería y Turismo', 'Gastronomía y Restaurantes', 'Salud', 'Educación', 'Legal', 'Seguridad', 'Limpieza y Servicios Generales', 'Belleza y Cuidado Personal', 'Agropecuaria y Medio Ambiente']))
  and v.area is distinct from public.clasificar_area(v.titulo, v.area);
-- Para deshacer: update public.vacantes v set area = r.area from privado.respaldo_area_20261212 r where r.id = v.id;
