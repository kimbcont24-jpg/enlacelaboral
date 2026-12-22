/**
 * Clasificación de vacantes de Enlace Laboral (12 dic 2026).
 *
 * Dos ejes que no se mezclan:
 *  1. ÁREA (de qué trata el trabajo): 21 áreas, pensadas para el mercado dominicano.
 *  2. NIVEL (qué lugar ocupa en la organización): de directivos a pasantías.
 *
 * El nivel se inspira en los grandes grupos de la CIUO-08 (OIT) y en los niveles jerárquicos
 * del empleo público (directivo, profesional, técnico, asistencial), adaptados a cómo se
 * anuncian las vacantes en RD.
 *
 * ⚠️ Las reglas de ÁREA tienen una copia en la base de datos (función `public.clasificar_area`,
 * sql/2026-12-12-clasificacion-areas.sql). Esa copia se GENERA desde este archivo con
 * `node scripts/generar-sql-areas.mjs`: si cambias una regla aquí, vuelve a generarla y aplícala.
 * Las expresiones usan solo lo que entienden JavaScript y PostgreSQL a la vez: \b (se traduce a \y),
 * (?!…), clases [] y alternativas |. Se aplican sobre el título en minúsculas y sin tildes.
 */

export const normalizar = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// ── ÁREAS ───────────────────────────────────────────────────────────────────────────────────────

export type AreaInfo = { nombre: string; frase: string };

/** Orden de presentación (el sitio las ordena luego por cantidad de vacantes). */
export const AREAS: AreaInfo[] = [
  { nombre: "Ventas", frase: "Vendedores, ejecutivos, promotores y mercaderistas" },
  { nombre: "Servicio al Cliente", frase: "Call center, cajeros y atención al público" },
  { nombre: "Administración", frase: "Asistentes, secretarias, recepción y oficina" },
  { nombre: "Contabilidad y Finanzas", frase: "Contabilidad, banca, crédito, cobros y auditoría" },
  { nombre: "Recursos Humanos", frase: "Reclutamiento, nómina, capacitación y gestión humana" },
  { nombre: "Tecnología", frase: "Desarrollo, soporte, datos, redes e infraestructura" },
  { nombre: "Mercadeo y Comunicación", frase: "Marketing, diseño gráfico, redes sociales y contenido" },
  { nombre: "Logística", frase: "Almacén, choferes, mensajería, compras e importación" },
  { nombre: "Producción", frase: "Manufactura, zonas francas, operarios y calidad" },
  { nombre: "Ingeniería y Construcción", frase: "Ingenieros, arquitectos, obras y proyectos" },
  { nombre: "Mantenimiento y Técnicos", frase: "Electricistas, mecánicos, refrigeración y oficios técnicos" },
  { nombre: "Operaciones", frase: "Gestión de operaciones, proyectos, planificación y seguridad laboral" },
  { nombre: "Hotelería y Turismo", frase: "Hoteles, resorts, recepción, ama de llaves y aviación" },
  { nombre: "Gastronomía y Restaurantes", frase: "Cocineros, chefs, meseros, bartenders y cafeterías" },
  { nombre: "Salud", frase: "Medicina, enfermería, farmacia, laboratorio y psicología" },
  { nombre: "Educación", frase: "Docentes, profesores, tutores y gestión académica" },
  { nombre: "Legal", frase: "Abogados, paralegales, cumplimiento y defensa pública" },
  { nombre: "Seguridad", frase: "Oficiales de seguridad, vigilantes y monitoreo" },
  { nombre: "Limpieza y Servicios Generales", frase: "Conserjes, limpieza, jardinería y servicio doméstico" },
  { nombre: "Belleza y Cuidado Personal", frase: "Estilistas, barberos, manicuristas y estética" },
  { nombre: "Agropecuaria y Medio Ambiente", frase: "Agronomía, fincas, veterinaria, cuidado animal y ambiente" },
];

export const NOMBRES_AREA = AREAS.map((a) => a.nombre);

/**
 * Reglas por título, en orden: gana la primera que coincide. Van primero las palabras que solo
 * pueden ser de un área (abogado, docente, manufactura) y al final las más generales.
 */
export const REGLAS_AREA: [string, string][] = [
  ["Producción", String.raw`manufactur|ensambl|calidad|quality|zona franca|\bmfg\b|slitter|extrusi|inyeccion de plastic`],
  ["Logística", String.raw`mensajer|chofer|delivery|repartid|motorista|montacarg`],
  ["Ventas", String.raw`visitador|vendedor|ejecutiv[oa]s?(\/a|\(a\))? de (venta|negocio|cuenta)|asesor(a|es)?(\/a|\(a\))? de venta|representante(s)? de venta|promotor`],
  ["Seguridad", String.raw`\bseguridad\b(?! (y salud|industrial|ocupacional|e higiene|en el trabajo|de la informacion|informatica|social|alimentaria))|vigilan|guardian|custodi|escolta|centro de monitoreo|portero|control de acceso|agente de proteccion|proteccion ejecutiv|\bcctv|prevencion de perdidas|loss prevention|security officer`],
  ["Legal", String.raw`abogad|paralegal|\blegal|juridic|notari|defensor|procurador|alguacil|\bjuez|cumplimiento|compliance`],
  ["Educación", String.raw`docente|\bmaestr[oa]s?\b(?! (constructor|de obra|plomer|electric|ebanist|carpinter|soldador|albanil))|profesor|teacher|\btutor|educador|educativ|academic|pedagog|orientador|escolar|estudiantil|bibliotec|instructional|elementary|preescolar|nivel inicial|primaria|secundaria|\brector|mentor`],
  ["Belleza y Cuidado Personal", String.raw`estilista|stylist|peluquer|barber|manicur|pedicur|cosmetolog|maquillad|champun|esteticista|salon de belleza|masajista|\bunas\b|cejas|pestanas|shamponier|shampooner|acrilista`],
  ["Salud", String.raw`enfermer|\bmedic[oa]s?\b|\bdoctor|farmac|odontolog|bioanalist|flebotom|psicolog|fisioterap|terapeut|rehabilitacion|envejeciente|adulto mayor|geriatr|nutricion|optometr|paramedic|radiolog|imagenes medicas|\bnurse`],
  ["Mercadeo y Comunicación", String.raw`mercadeo|marketing|publicidad|publicista|community manager|redes sociales|social media|contenido|disen[oa]|graphic|multimedia|fotograf|\bvideo|audiovisual|editor|redactor|copywriter|periodist|\bcomunicacion|camarograf|sonidista|\bdj\b|visual merchandis|promociones|\bmarcas?\b|relaciones publicas|\bbranding|decorad`],
  ["Tecnología", String.raw`software|desarrollad|developer|programad|devops|devsecops|full ?stack|front ?end|back ?end|\bqa\b|tester|testing|ciberseg|programacion|soporte tecnico|help ?desk|service desk|\bti\b|\bit\b|informatic|\bsistemas\b|infraestructura(?! civil)|\bredes\b|cloud|\bdata\b|\bdatos\b|business intelligence|\bbi\b|\bsap\b|dynamics|\bllm|machine learning|inteligencia artificial|\bux\b|\bui\b|telecomunic|tecnologi|scrum|product owner|base de datos`],
  ["Ingeniería y Construcción", String.raw`ingenier(?![^ ]* (de |en )?(calidad|industrial|procesos|produccion|agronom|software|sistemas|datos|manufactura))|\bing\b|arquitect`],
  ["Mantenimiento y Técnicos", String.raw`mantenimiento|maintenance|electric|electromecanic|electronic|mecanic|refrigeracion|climatiz|aire acondicionado|hvac|chiller|plomer|soldador|soldadura|herrer|ebanist|carpinter|tapicer|\bpintor|pintura|gomer|instrumentista|instalador|\breparador|cerrajer|fumigad|blower|fotovoltaic|paneles solares|montaje|automotriz|facilidades|tecnic[oa]s? (de |en )?(campo|cocinas?|equipos)`],
  ["Administración", String.raw`administrativ|secretari|recepcionista(?! de (spa|hotel))|archiv|digitador|procesador de datos|oficinista|auxiliar de oficina|asistente (ejecutiv|de presidencia|de gerencia|de direccion|personal|de vicepresidencia)|office (assistant|manager)`],
  ["Recursos Humanos", String.raw`recursos humanos|\brrhh\b|gestion humana|talento humano|reclut|seleccion de personal|\bnomina|capacitacion|relaciones laborales|compensaci|\bhr\b|people`],
  ["Contabilidad y Finanzas", String.raw`contab|contador|finanz|financier|tesorer|auditor|cobro|cobrador|cobranza|recuperacion|credito|cuentas por (pagar|cobrar)|facturacion|impuest|\btax\b|fiscal|banca\b|banking|bancari|cajer[oa] de banco|inversion|riesgo|costos|presupuesto|conciliacion|seguros|actuari|treasury|accountant|accounting|reportes regulatorios|prestamo`],
  ["Logística", String.raw`logistic|almacen|bodega|inventario|despach|chofer|conductor|driver|mensajer|delivery|repartid|motorista|montacarg|transport|distribucion|\bflota\b|flotilla|suministro|compras|comprador|\bbuyer|licitacion|aduana|importaci|exportaci|\bstock|recibidor|recepcion de mercancia|patanista|supply chain|materiales`],
  ["Ventas", String.raw`\bventa|vendedor|\bcomercial|\bsales|promotor|mercaderista|gondoler|reponedor|preventa|pre-venta|inmobiliari|bienes raices|ejecutiv[oa] de (cuenta|negocio|venta)|gestor(a)? de negocio|oficial de negocio|account|televenta|telemercad|visitador|business development|desarrollo de negocio`],
  ["Gastronomía y Restaurantes", String.raw`cocin|\bchef|\bcook\b|mesero|mesera|camarer[oa]s?\b(?! de (habitacion|piso))|bartender|barista|\bbar(es)?\b|steward|stuart|fregad|lavaplatos|panader|reposter|pasteler|postres|picader|carnicer|pizz|parrill|restaurante|cafeteria|comedor|alimentos y bebidas|\bfood\b|\bhost(ess)?\b|cristaler|jef[ea](\/a)? de partida|delicatessen`],
  ["Limpieza y Servicios Generales", String.raw`limpieza|conserj|mayordom|\baseo\b|utility|servicios generales|jardiner|domestic|ninera|lavander|lavador|organizacion de espacios|lavado|cuidador(a)? infantil|organizador(a)? de espacios`],
  ["Hotelería y Turismo", String.raw`hotel|resort|turis|camarist|ama de llaves|gobernant|housekeep|houseman|front ?desk|front office|concierge|botones|bellboy|valet|animacion|animador|entertainment|salvavidas|socorrista|\bguest|huesped|reservas|reservation|revenue|\btour|aeropuerto|boarding|aerolinea|tripulant|azafat|\bspa\b|evento|piscin|fitness|gimnasio|entrenador|recreacion|canchero|habitaciones|areas publicas`],
  ["Agropecuaria y Medio Ambiente", String.raw`ambiental|medioambient|mascota|canino|agronom|agricol|agropecuar|veterinar|ganader|avicol|\bfinca|cosecha|zootecn|cuidado (felino|canino|animal)`],
  ["Ingeniería y Construcción", String.raw`construccion|grua|cargador frontal|mini cargador|retroexcavadora|equipo pesado|capataz|sheetrock|estuquer|\bterminador|subcontrato|\bobras?\b|albanil|maestro constructor|residente|agrimensor|topograf|dibujante|varillero`],
  ["Producción", String.raw`produccion|operari|\bplanta\b|calidad|quality|operador(a)? (de )?(maquina|equipos|produccion|general|i|ii|iii)\b|machine operator|costurer|empacador|empaque|maquinista|prototipo|armador|montador|inspector de calidad|tinter|flexograf|conversion|surtidor`],
  ["Servicio al Cliente", String.raw`servicio al cliente|atencion al (cliente|usuario|publico)|customer|call center|contact center|cajer|teleoperador|agente (de )?(servicio|llamadas|telefonic|bilingue)|representante (de )?servicio|soporte al cliente|telefonista|experiencia del cliente`],
  ["Operaciones", String.raw`operacion|operations|mejora continua|excelencia operacional|\behs\b|seguridad y salud|salud ocupacional|seguridad industrial|seguridad en el trabajo|planificacion|proyecto|project|\bpmo\b|procesos`],
];

const REGLAS_AREA_JS = REGLAS_AREA.map(([a, re]) => [a, new RegExp(re)] as const);

/** Área según el título. Devuelve "" si el título no dice lo suficiente. */
export function areaPorTitulo(titulo: string): string {
  const t = normalizar(titulo);
  for (const [a, re] of REGLAS_AREA_JS) if (re.test(t)) return a;
  return "";
}

/** Área final: título → área que ya traía la vacante (si es válida) → «Otros». Igual que la función de la base. */
export function areaDe(titulo: string, areaGuardada = ""): string {
  const porTitulo = areaPorTitulo(titulo);
  if (porTitulo) return porTitulo;
  const valida = NOMBRES_AREA.find((a) => normalizar(a) === normalizar(areaGuardada.trim()));
  return valida ?? "Otros";
}

// ── NIVELES ─────────────────────────────────────────────────────────────────────────────────────

export type Nivel = "Directivo" | "Gerencial" | "Supervisión" | "Profesional" | "Técnico y oficios" | "Asistencial" | "Operativo" | "Pasantía";

export type NivelInfo = { nivel: Nivel; seccion: string; slug: string; frase: string; ejemplos: string };

/** De mayor a menor responsabilidad. `seccion` es el nombre de la página; `nivel`, la etiqueta corta de cada vacante. */
export const NIVELES_INFO: NivelInfo[] = [
  { nivel: "Directivo", seccion: "Directivos", slug: "directivos", frase: "Dirigen la empresa o una gran área", ejemplos: "Directores, vicepresidentes, gerentes generales" },
  { nivel: "Gerencial", seccion: "Gerenciales", slug: "gerenciales", frase: "Gerencian un departamento, sucursal o unidad", ejemplos: "Gerentes, subgerentes, jefes de departamento" },
  { nivel: "Supervisión", seccion: "Supervisión y coordinación", slug: "supervision-y-coordinacion", frase: "Guían equipos en el día a día", ejemplos: "Supervisores, coordinadores, encargados, líderes" },
  { nivel: "Profesional", seccion: "Profesionales y especialistas", slug: "profesionales", frase: "Puestos que piden carrera o especialidad", ejemplos: "Analistas, ingenieros, contadores, abogados, docentes" },
  { nivel: "Técnico y oficios", seccion: "Técnicos y oficios", slug: "tecnicos-y-oficios", frase: "Saber técnico o un oficio calificado", ejemplos: "Técnicos, electricistas, mecánicos, cocineros, estilistas" },
  { nivel: "Asistencial", seccion: "Asistenciales y administrativos", slug: "asistenciales", frase: "Apoyo administrativo y de oficina", ejemplos: "Asistentes, auxiliares, secretarias, recepcionistas" },
  { nivel: "Operativo", seccion: "Operativos y de servicio", slug: "operativos", frase: "Operación, atención y servicio directo", ejemplos: "Operarios, choferes, cajeros, vendedores, seguridad" },
  { nivel: "Pasantía", seccion: "Pasantías y trainee", slug: "pasantia", frase: "Para estudiantes y recién graduados", ejemplos: "Pasantes, practicantes, trainee" },
];

export const NIVELES = NIVELES_INFO.map((n) => n.nivel);

const AUX_OPERATIVO = String.raw`(?! (de )?(almacen|limpieza|cocina|mantenimiento|fregado|panaderia|servicios|produccion|bodega|carga|suministros?|recepcion de mercancia|carniceria|despacho|ruta|instalacion|refrigeracion|montaje|tecnic))`;

/** Cada patrón se busca en el título; gana el que aparece primero (la palabra que nombra el puesto suele ir delante). */
export const PATRONES_NIVEL: [Nivel, RegExp][] = [
  ["Directivo", /\bdirector(a|es)?\b|vicepresident|\bvp\b|\bpresidente|\bceo\b|\bcfo\b|\bcoo\b|\bcto\b|country manager|gerente (general|pais|de pais)|\bgeneral manager/],
  ["Gerencial", /assistant (general )?manager|gerente|gerencia\b|sub ?gerente|sub ?director|\bmanager|head of|jef[ea] de (departamento|division|area|unidad|seccion)|encargad[oa](\/a|\(a\))? de (departamento|division|unidad|seccion)/],
  ["Supervisión", /supervisor|coordinador|\blider|\bleader|\blead\b|\bjef[ea]s?\b|encargad|sous chef|\bchef\b(?! de partida)|capitan|gobernant|mayordom|capataz|maestro de obra/],
  ["Profesional", /analista|analyst|ingenier|engineer|\bing\b|abogad|contador|\bmedic[oa]|doctor|odontolog|psicolog|arquitect|especialista|specialist|consultor|desarrollador|developer|programador|disenador|designer|ejecutiv|gestor|oficial(?! de (seguridad|proteccion|prevencion))|officer|auditor|docente|maestr[oa]|profesor|teacher|bioanalist|enfermer|farmaceutic|nutricionist|fisioterap|optometr|licenciad|planificador|comprador|buyer|community manager|project manager|account|product owner|scrum|strateg|redactor|editor|periodist|productor|investigador|defensor|trabajador(a)? social|administrador|tesorer|economista|actuari|expert/],
  ["Técnico y oficios", /tecnic|tecnologo|\btech\b|soporte|instalador|electricista|mecanic|refrigeracion|plomer|soldador|carpinter|ebanist|herrer|\bpintor|tapicer|albanil|instrumentista|dibujante|topograf|laboratorista|flebotom|paramedic|inspector|cocinero|cocinera|\bcook\b|panader|reposter|pasteler|carnicer|bartender|barista|estilista|stylist|peluquer|barber|manicur|pedicur|maquillad|champun|esteticista|masajista|gomer|decorad|fotograf|creador de contenido|terminador/],
  ["Asistencial", new RegExp(String.raw`asistente|assistant(?! (general )?manager)|auxiliar${AUX_OPERATIVO}|secretari|recepcionista|digitador|archivista|oficinista|procesador de datos|clerk|paralegal|facturador`)],
  ["Operativo", new RegExp(String.raw`operari|operador|ayudante|auxiliar|chofer|conductor|driver|mensajer|delivery|repartid|motorista|montacarg|almacenista|despachador|empacador|estibador|cargador|seguridad(?! (y salud|industrial|ocupacional|en el trabajo))|vigilan|guardian|agente|conserje|limpieza|jardiner|camarist|houseman|steward|stuart|pasiller|gondoler|mercaderista|promotor|vendedor|cajer|mesero|mesera|camarer|\bhost|anfitri|botones|valet|salvavidas|socorrista|lavador|domestic|ninera|cuidador|utility|cobrador|representante|asesor|dependiente|personal de|personal para|recibidor|guardalmacen|ensamblador|armador|montador|costurer|cristaler|fregad|lavaplatos|obrer|\bpeon|jornalero|concierge|guest service|customer service|call center|teleoperador|patanista|gondolero|servicio al cliente|empleada`)],
];

/** «Aprendiz» sí; «Aprendizaje y Desarrollo» no (es un puesto de capacitación, no una pasantía). */
export const PASANTIA = /pasante|pasantia|practicante|trainee|\bintern\b|internship|\bco-op\b|aprendiz\b/;

/** Áreas donde un título que no dice el nivel casi siempre es un puesto operativo. */
const AREAS_OPERATIVAS = new Set(["Ventas", "Servicio al Cliente", "Seguridad", "Limpieza y Servicios Generales", "Gastronomía y Restaurantes", "Logística", "Producción", "Hotelería y Turismo"]);

/**
 * Nivel aproximado, deducido del título (y, si no alcanza, del tipo, la experiencia y el área).
 * No es un dato que la empresa haya declarado.
 */
export function nivelDe(job: { titulo: string; experiencia?: string; tipo?: string; area?: string }): Nivel {
  const t = normalizar(job.titulo);
  if (PASANTIA.test(t) || job.tipo === "Pasantía") return "Pasantía";
  let mejor: Nivel | null = null;
  let pos = Infinity;
  for (const [nivel, re] of PATRONES_NIVEL) {
    const m = re.exec(t);
    if (m && m.index < pos) { pos = m.index; mejor = nivel; }
  }
  if (mejor) return mejor;
  if (job.area && AREAS_OPERATIVAS.has(job.area)) return "Operativo";
  if (job.experiencia === "Sin experiencia") return "Operativo";
  return "Profesional";
}

export const nivelPorSlug = (s: string) => NIVELES_INFO.find((n) => n.slug === s);
export const infoNivel = (n: string) => NIVELES_INFO.find((x) => x.nivel === n);
