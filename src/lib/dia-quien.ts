/**
 * Qué guía de «Un día en este trabajo» le toca a cada título (las guías están en ./dias).
 * Primero el nivel (gerencia, supervisión, coordinación) con su área; después el oficio. Gana la primera regla que encaja.
 * Un título que no se entiende solo («Operador», «Utility») se busca en lo que dice la vacante (DUDOSOS).
 * Si tampoco alcanza, va la guía de su área: todas las vacantes tienen sección, y la página dice cuándo habla del área y no del puesto.
 */
export type Familia = "mandos" | "oficina" | "ventas" | "tecnologia" | "obra" | "salud" | "hotel" | "servicios" | "industria" | "areas";

const limpio = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/\((a|as|o|os|e|es)\)/g, "").replace(/([a-z])\/(a|o|as|os|e|es)\b/g, "$1").replace(/\s+/g, " ").trim();

/** Avisos que juntan varios puestos: no hay un solo día que contar. */
const VARIOS = /jornada de empleo|feria de|^banco de talent|varios puestos|varias posiciones|multiples areas|open house|jefes y supervisores|supervisores y jefes/;
/** Nombres que cambian de trabajo según la empresa. Sin más datos no se adivina. */
const SIN_ADIVINAR = /^(operador( (i|ii|iii|a|b|tecnico|general|temporal|i nocturno|i \(turno nocturno\)|multiequipos i|de boarding|de bomba))?|operario( de servicios)?|personal operativo|utility|ayudante|auxiliar de servicios|agente de servicio|asesor de servicios( \(santiago\))?|auxiliar general( ii)?|lavador|encargad[oa] de estacion|supervisor de estacion|colorista|sourcing analyst|auxiliar de infraestructura)$/;

/** Títulos que cambian según la empresa: [título, lo que debe decir la vacante, familia, guía]. Gana la primera. */
const DUDOSOS: [RegExp, RegExp, Familia, string][] = [
  [/de estacion$/, /alquiler|renta de|rent a car|motor plan/, "mandos", "sup-renta"],
  [/de estacion$/, /combustible|gasolin|\blpg\b|\bnext\b|\bbomba\b/, "mandos", "sup-estacion"],
  [/^colorista/, /belleza|salon|cabello|peluqueria/, "servicios", "estilista"],
  [/^colorista/, /pintura|ferreteri/, "industria", "tintas"],
  [/^sourcing analyst/, /recursos humanos|talent|recruit/, "oficina", "reclutamiento"],
  [/^sourcing analyst/, /./, "oficina", "compras"],
  [/^auxiliar de infraestructura/, /arquitect|espacios/, "obra", "arquitecto"],
  [/^asesor de servicios/, /vehicul|taller|automot|concesionario|motors/, "ventas", "asesor-taller"],
  [/^auxiliar de servicios/, /vehiculo|flota/, "ventas", "entrega-vehiculos"],
  [/^auxiliar general/, /globos|decoracion/, "tecnologia", "decoracion"],
  [/^lavador$/, /combustible|vehicul|carwash/, "servicios", "lavador"],
  [/^utility$/, /vigilancia|resguardar/, "servicios", "seguridad"],
  [/^(utility|auxiliar general)/, /./, "servicios", "utility"],
  [/^operador de bomba/, /hormi|concreto/, "obra", "bomba-hormigon"],
  [/^operador multiequipos/, /mulas|camion/, "servicios", "chofer"],
  [/^operador/, /unidades de proceso|refineria/, "industria", "proceso"],
  [/^operador b$/, /area de mantenimiento/, "obra", "mantenimiento"],
  [/^(operador|operario)/, /manufactura|produccion|productivo|dispositivos medicos|llenado|fabrica/, "industria", "operario"],
];

/** «Vacantes de Cocina – Hotel X»: el departamento dice qué se hace. */
const DEPARTAMENTOS: [RegExp, Familia, string][] = [
  [/ama de llaves/, "hotel", "camarista"], [/areas publicas/, "servicios", "limpieza"], [/bares/, "hotel", "bartender"], [/cocina/, "hotel", "cocinero"], [/comedor/, "hotel", "ayudante-cocina"],
  [/concierge/, "hotel", "huesped"], [/entretenimiento/, "hotel", "animador"], [/lavanderia/, "servicios", "lavanderia"], [/mantenimiento/, "obra", "mantenimiento"], [/piscina/, "hotel", "piscinero"],
  [/recepcion/, "hotel", "recepcion-hotel"], [/recursos humanos/, "oficina", "rrhh"], [/restaurantes/, "hotel", "camarero"], [/seguridad/, "servicios", "seguridad"], [/\bspa\b/, "hotel", "spa"],
  [/steward/, "hotel", "steward"], [/telefonos/, "oficina", "telefonista"], [/ventas/, "ventas", "vendedor"],
];

/** El área de la vacante → su guía en ./dias/areas. */
const AREA_ID: Record<string, string> = {
  Administración: "administracion", "Agropecuaria y Medio Ambiente": "agro", "Belleza y Cuidado Personal": "belleza", "Contabilidad y Finanzas": "contabilidad", Educación: "educacion",
  "Gastronomía y Restaurantes": "gastronomia", "Hotelería y Turismo": "hoteleria", "Ingeniería y Construcción": "ingenieria", Legal: "legal", "Limpieza y Servicios Generales": "limpieza", Logística: "logistica",
  "Mantenimiento y Técnicos": "mantenimiento", "Mercadeo y Comunicación": "mercadeo", Operaciones: "operaciones", Producción: "produccion", "Recursos Humanos": "rrhh", Salud: "salud", Seguridad: "seguridad",
  "Servicio al Cliente": "servicio-cliente", Tecnología: "tecnologia", Ventas: "ventas",
};

const GERENCIA = /^(sub ?-? ?|vice ?|segundo vice|2do\. vice|assistant |asst\.? |senior |sr\.? |regional |area )*(gerente|director|presidente|manager|mgr|head of|country manager|general manager|restaurant manager|outlet manager|banquet manager|food & beverage manager|front desk manager|finance director|direccion de|contralor|plant controller|superintendente)\b|^asistente de manager|^(hsse|revenue|strategic sourcing) manager/;
const SUPERVISION = /^(sub ?-?)?(supervisor|supv|encargad[oa]|jef[ea]|capitan (de|del)|capataz|lider|lead\b(?! investment)|team lead|store supervisor|chief (steward|concierge)|head bartender|stewarding manager|warehouse supervisor|commercial supervisor|crew leader|gobernante)|\bsupervisor(-| |$)|^cajero supervisor/;
const COORDINACION = /^coordinador|^coordinator|coordinator$/;

/** Área de un puesto de mando. [regla, gerencia, supervisión, coordinación] */
const AREAS: [RegExp, string, string, string][] = [
  [/gestion humana|recursos humanos|\brr\.? ?hh|reclutamiento|talento|\bhr\b|jefe de personal|people|compensa|payroll|nomina|beneficios|capacitacion|entrenamiento|learning|training|aprendizaje|onboarding|relaciones laborales|cultura|captacion y desarrollo/, "ger-rrhh", "sup-rrhh", "coo-rrhh"],
  [/auditoria|riesgo(?! laboral)|cumplimiento|fraude|control (interno|regulatorio)|regulatori|gobierno corporativo/, "ger-control", "sup-administrativo", "coo-finanzas"],
  [/^(?!.*(tienda|call center|mercadeo|marketing|promoter)).*\bventas\b|estrategia comercial/, "ger-ventas", "sup-ventas", "coo-ventas"],
  [/combustible|estacion\b|\blpg\b/, "ger-operaciones", "sup-estacion", "coo-operaciones"],
  [/enfermeri/, "ger-salud", "sup-enfermeria", "coo-servicio"],
  [/farmacia/, "ger-tienda", "sup-farmacia", "coo-operaciones"],
  [/^(?!.*(mantenimiento|electromecan|\bdata\b)).*(laboratorio|lab clinico)/, "ger-calidad", "sup-laboratorio", "coo-calidad"],
  [/academic|escuela|secundaria|estudiantil|docente/, "ger-educacion", "coo-academico", "coo-academico"],
  [/restaurante|alimentos y bebidas|a&b|food|beverage|\bbar(es)?\b|bebidas|banquet|camarero|comedor|coffee|cafeteria|bartender|room service|salon\b|hostess|outlet|piso de restaurante|restaurant/, "ger-restaurante", "sup-sala", "sup-sala"],
  [/call center|servicio (al|a los) (cliente|participante)|atencion al|experiencia (al|del|pss)|reclamaciones|admisiones|huesped|concierge|guest|customer|servicios internacionales|telefonos/, "ger-operaciones", "sup-servicio", "coo-servicio"],
  [/^(?!.*(logistica|visita|marketing)).*(medic[oa]|salud(?! (ocup|en el trab))|hospital|paciente|clinica)/, "ger-salud", "sup-general", "coo-operaciones"],
  [/seguridad (industrial|y salud|y hse|ocup)|salud (en el trabajo|ocup)|\bsst\b|riesgo laboral|\bhs?se\b|higiene y seg/, "ger-calidad", "sup-sst", "coo-sst"],
  [/ambiente/, "ger-calidad", "sup-sst", "coo-calidad"],
  [/seguridad de la informacion|tecnologia|\bti\b|\bit\b|sistemas (\(|e )|desarrollo web|servidores|\bnoc\b|soporte|digitalizacion/, "ger-ti", "sup-ti", "coo-ti"],
  [/\blegal\b|juridic/, "ger-legal", "sup-administrativo", "coo-administrativo"],
  [/seguridad electronica|cctv|equipos de seguridad/, "ger-seguridad", "sup-mantenimiento", "coo-mantenimiento"],
  [/seguridad|prevencion/, "ger-seguridad", "sup-seguridad", "coo-operaciones"],
  [/\bcomunicacion/, "ger-mercadeo", "sup-mercadeo", "coo-comunicacion"],
  [/marketing|mercadeo|marca|publicidad|redes sociales|creatividad|diseno|adquisicion digital|lealtad|contenido|premedia|promotores/, "ger-mercadeo", "sup-mercadeo", "coo-mercadeo"],
  [/ama de llaves|housekeeping|limpieza|conserje|areas (publicas|comunes)|pasiller|pisos$|higiene|mayordomia/, "ger-hotel", "sup-limpieza", "coo-operaciones"],
  [/lavanderia|roperia/, "ger-operaciones", "sup-lavanderia", "coo-operaciones"],
  [/steward/, "ger-restaurante", "sup-steward", "coo-operaciones"],
  [/cocina|baker|reposteria|pantry|delicatessen|partida|salidas? de platos/, "ger-restaurante", "sup-cocina", "sup-cocina"],
  [/entretenimiento|piscina|salvavidas|\bspa\b|\bclub\b|fitness|convenciones|eventos/, "ger-ocio", "sup-ocio", "coo-operaciones"],
  [/^(?!.*(produccion|mantenimiento)).*(recepcion( |$)(?!de (merc|pollit))|front|reservas|revenue|(?<!\()\bhotel\b|nocturno$|amanera|habitaciones$)/, "ger-hotel", "sup-recepcion", "coo-servicio"],
  [/mantenimiento|facilidades|electric|refrigeracion|plomeria|electromecanic|servicios generales|gobernacion|condominios|\bmoc\b|confiabilidad/, "ger-mantenimiento", "sup-mantenimiento", "coo-mantenimiento"],
  [/^(?!.*calidad).*taller|ebanisteria|supervisor de pintura|rebobinador|equipos amarillos|repuestos|metalmecanic|car wash|area (del|de) lavado/, "ger-taller", "sup-taller", "coo-mantenimiento"],
  [/\bobras?\b|(?<!sector )construccion|arquitect|infraestructura|instalaciones|carretera|terminaci|ing civil/, "ger-proyectos", "sup-obra", "coo-proyectos"],
  [/proyecto|project|programme|iniciativa/, "ger-proyectos", "coo-proyectos", "coo-proyectos"],
  [/\bcalidad|procesos|sistemas integrados|sistema de gestion|\blean\b/, "ger-calidad", "sup-calidad", "coo-calidad"],
  [/transporte|flota|despacho|distribucion|reparto|\bgps\b|trafico|transportacion|equipaje|vehiculos$/, "ger-logistica", "sup-transporte", "coo-logistica"],
  [/almacen|logistica|inventario|supply|bodega|suministro|abastecimiento|mercancia|exportacion|importacion|comercio inter|materia prima|sourcing|demanda/, "ger-logistica", "sup-almacen", "coo-logistica"],
  [/compras|licitacion/, "ger-logistica", "sup-compras", "coo-logistica"],
  [/cobros|^(?!.*tarjeta).*credito|cobrar/, "ger-finanzas", "sup-cobros", "coo-finanzas"],
  [/contab|cuentas por pagar|tesoreria|financier|finanzas|presupuesto|costos|fiscal|impuesto|\btax\b|control patrimonial|finance|contralor|controller/, "ger-finanzas", "sup-contabilidad", "coo-finanzas"],
  [/inteligencia|\bbi\b|analitica|analisis de data|datos|estadistic/, "ger-datos", "coo-general", "coo-general"],
  [/negocios (pyme|\(sucursal|\(sdo|corporativ|empresarial)|negocio empresarial|banca|sucursal/, "ger-banca", "sup-sucursal", "sup-sucursal"],
  [/cajero|tienda|store|abarrotes|perecederos|vegetales|frescos|mercaderista|\bpiso\b/, "ger-tienda", "sup-tienda", "sup-tienda"],
  [/ventas|comercial|cuentas|sales|negocios|trade|pricing|producto|distrito|canales|marcas|visita medica|captacion|estrategia/, "ger-ventas", "sup-ventas", "coo-ventas"],
  [/produccion|planta|manufactur|fabricacion|opex|deshuese|desempeno/, "ger-produccion", "sup-produccion", "coo-operaciones"],
  [/administrativ|administracion|secretaria|documentacion/, "ger-administrativo", "sup-administrativo", "coo-administrativo"],
  [/operacion|operativ|operations|zona$|regional|turno/, "ger-operaciones", "sup-general", "coo-operaciones"],
];

/** El resto: oficios y profesiones. */
const OFICIOS: [RegExp, Familia, string][] = [
  [/^(?!.*(comercial|cliente|pasant)).*(reclut|adquisicion de talento|atraccion (del|de|y)|talent acquisition|recruiter|seleccion (de (personal|talento)|heladerias))/, "oficina", "reclutamiento"],
  [/banda de seleccion|comprador de plastico|compra nf/, "industria", "reciclaje"],
  [/outsourcing bilingue$/, "oficina", "contador"],
  [/analista de comunicaciones y redes/, "tecnologia", "infraestructura-ti"],
  [/promotor de actividades/, "hotel", "animador"],
  [/centro de negocios/, "oficina", "recepcionista"],
  [/visual merchandiser/, "tecnologia", "decoracion"],
  [/tecnico motorizado/, "obra", "tec-general"],
  [/ingeniero de infraestructura$/, "obra", "ingeniero"],
  [/tecnico de exteriores/, "areas", "ingenieria"],
  [/asesor de taller/, "ventas", "asesor-taller"],
  [/unidades vehiculares/, "ventas", "entrega-vehiculos"],
  [/admisiones|gestion estudiantil|gestor academico/, "oficina", "admisiones"],
  [/evaluacion docente|calidad de la docencia/, "oficina", "calidad-educativa"],
  [/contrataciones pss/, "oficina", "contratos-salud"],
  [/bibliotec/, "oficina", "biblioteca"],
  [/encuestador/, "ventas", "encuestador"],
  [/canal frontera/, "ventas", "apoyo-ventas"],
  [/(auxiliar|ayudante) de taller/, "obra", "ayudante-taller"],
  [/tecnico de cocinas?$/, "obra", "equipos-cocina"],
  [/frigorista/, "obra", "refrigeracion"],
  [/neuromonitoreo/, "salud", "neuromonitoreo"],
  [/^(sacador|comandero)$/, "hotel", "pase"],
  [/simuladores/, "hotel", "juegos"],
  [/asistente de club/, "hotel", "huesped"],
  [/boarding clerk/, "servicios", "buques"],
  [/organizacion de espacios/, "servicios", "organizacion"],
  [/eventos infantiles/, "servicios", "eventos"],
  [/^conferente$/, "servicios", "almacen"],
  [/^utility \(almacen\)/, "industria", "carga"],
  [/^utility de restaurante|area de lavado/, "hotel", "steward"],
  [/^chofer utility/, "servicios", "chofer"],
  [/terminador de imprenta|corte y pegado/, "industria", "acabado-impresos"],
  [/tomador de tiempo/, "industria", "tiempos"],
  [/cajonero/, "obra", "ebanista"],
  [/especialista de energia/, "obra", "ing-electrica"],
  [/hygiene promotion/, "obra", "instalador"],
  [/analista de planificacion \(mantenimiento/, "obra", "plan-mantenimiento"],
  [/specialist, facilities/, "mandos", "coo-mantenimiento"],
  [/oficial de servicios de negocios$/, "ventas", "servicio-cliente"],
  [/^personal administrativo/, "oficina", "auxiliar-administrativo"],
  [/^administrador$/, "mandos", "sup-administrativo"],
  [/^consultor funcional/, "tecnologia", "sistemas"],
  [/^operador de equipos de taller/, "industria", "imprenta"],
  [/pasant|practicante|\bintern\b|internship|trainee|aprendiz\b|^estudiante de|jovenes talentos/, "oficina", "pasantia"],

  // Salud y educación
  [/auditor(ia)? medic|medico (auditor|coordinador de auditoria)/, "oficina", "auditor-medico"],
  [/oficial de (ars|autorizaciones)|reintegro/, "oficina", "seguros-salud"],
  [/visitador|representante (de visita )?medic/, "ventas", "visitador"],
  [/^(?!.*(mensajer|venta|gerente)).*(farmac|dermoconsejer)/, "salud", "farmacia"],
  [/nutricion|nutriolog/, "salud", "nutricion"],
  [/^(?!recepcion).*(fisioterap|rehabilitacion)/, "salud", "fisioterapia"],
  [/terapeuta ocupacional/, "salud", "terapia-ocupacional"],
  [/imagenes( medicas)?$|tecnico (en|de) imagenes|rayos x|radiolog(ia|o tecnic)/, "salud", "imagenes"],
  [/camillero/, "salud", "camillero"],
  [/^(?!.*fibra).*(optometr|oftalmic|\boptica\b)/, "salud", "optica"],
  [/asistente medico|medical assistant|centro de atencion clinico/, "salud", "asist-medico"],
  [/atencion al paciente|patient/, "salud", "atencion-paciente"],
  [/enfermer|\bnurse\b/, "salud", "enfermeria"],
  [/bioanalist|flebotom|(tecnico|auxiliar|asistente)[a-z ]* de laboratorio(?!.*informatica)/, "salud", "laboratorio"],
  [/^(?!.*equipo).*(odontolog|dentist|ortodon|asistente dental)/, "salud", "odontologia"],
  [/^(?!.*(venta|ejecutiv|evento|visit|represent|factur|asistente|auxiliar|secretari|equipos?|insumos|tecnic|apoyo)).*(\bmedic[oa]s?\b|\bdoctor|pediatra|ginecolog|cardiolog|anestesiolog|internista|dermatolog|endocrinolog|otorrino|urolog|psiquiatra|\bphysician)|^medico general/, "salud", "medico"],
  [/psicolog|terapeuta conductual|orientador/, "salud", "psicologia"],
  [/ninera|cuidador[a-z ]* infantil|monitor de ninos/, "salud", "tutor-ninos"],
  [/cuidador|cuidado de (adult|envejec|ancian)|acompanante de/, "salud", "cuidador"],
  [/canin[oa]|felin[oa]|mascota|acuarista|veterinari/, "salud", "animales"],
  [/finca|ordeno/, "salud", "finca"],
  [/^rector/, "salud", "rector"],
  [/(asistente|auxiliar|assistant)[a-z ]* de (maestr|primer|primaria|aula|inicial)|co-teacher|elementary assistant|maestr[oa] sombra/, "salud", "asist-docente"],
  [/^(?!.*(analista|gestion de plataforma|calidad de la)).*(docente|profesor|maestr[oa]s?\b(?! (de obra|constructor))|\bteacher|\btutor\b|educador)|academy instructor|mentor de formacion/, "salud", "docente"],
  [/instructor de manufactura/, "industria", "instructor-planta"],
  [/fitness|entrenador( de gimnasio)?$/, "salud", "fitness"],
  [/natacion|\btenis\b/, "salud", "deporte"],
  [/^(?!.*(ejecutiv|venta|informatica)).*laboratorio|fisicoquimic|muestras de alimentos|laboratorista/, "salud", "lab-industrial"],
  [/investigacion y desarrollo|\br&d\b/, "salud", "id-producto"],

  // Tecnología, diseño y medios
  [/^administrador de (hotel|villa)/, "mandos", "ger-hotel"],
  [/^administrador de comedor/, "mandos", "ger-restaurante"],
  [/ingenier[a-z ]* de (costos|presupuesto(?! electrico)|cubicaciones)|ingeniero junior de presupuestos|control de costes|control de cubicaciones|presupuesto \(construccion/, "obra", "ing-costos"],
  [/ciberseguridad|seguridad de la informacion|\bsoc\b|security engineer|devsecops/, "tecnologia", "ciberseguridad"],
  [/base de datos|\bdba\b/, "tecnologia", "bd"],
  [/\bqa\b|pruebas it|test engineer|calidad de software/, "tecnologia", "qa"],
  [/infraestructura( de)? ti|administrador de (infraestructura|redes|sistemas)|soporte de infraestructura|cloud|operaciones y monitoreo ti|gestion de sistemas/, "tecnologia", "infraestructura-ti"],
  [/analista de (sistemas|dynamics|programacion$|gestion de requerimientos)|business analyst|microsoft dynamics|enterprise resource|especialista de (integraciones|plataformas tecnologicas)|plataforma educativa|gestion de plataforma/, "tecnologia", "sistemas"],
  [/programador|desarrollador(?!a? de negocio)|developer|full ?stack|front ?end|back ?end|software eng|ingenier[a-z]* de software|devops|llm app|arquitecto de aplicaciones/, "tecnologia", "programador"],
  [/^(?!.*(incendio|audiovisual)).*(soporte (tecnico|it|ti)|soporte de tecnologia|help ?desk|tecnico[a-z]* (de|en) (redes|informatica|computadoras|soporte|sistemas|ti\b)|technical support|it (support|field)|(auxiliar|asistente) de (ti\b|it\b|tecnologia|laboratorio de informatica)|soporte y comunicaciones)/, "tecnologia", "soporte-ti"],
  [/^(?!.*(procesador|entry)).*(\bdatos\b|\bdata\b|power bi|business (intelligence|analytics)|inteligencia de negocio|\bbi\b|insights)/, "oficina", "datos"],
  [/\bux\b|product design|embudos/, "tecnologia", "ux"],
  [/\bseo\b|\bppc\b|meta ads|media (buyer|planner)|demand generation|organic growth|\bgtm\b|medios digitales/, "tecnologia", "seo"],
  [/periodist|prensa$|editor de contenido|copywriter/, "tecnologia", "periodista"],
  [/editor (de video|audiovisual|de videos)|camarograf|productor( audiovisual| de multimedia| y presentador)|produccion audiovisual/, "tecnologia", "video"],
  [/fotograf|retocador/, "tecnologia", "fotografia"],
  [/^(?!.*content).*audiovisual|\baudio\b|\bvideo v|iluminacion|\bav\b|tecnologia de eventos|sonidista$/, "tecnologia", "audiovisual"],
  [/disc jockey|\bdj\b/, "tecnologia", "dj"],
  [/creador de contenido|content (creator|manager)|contenido digital|gestor de contenido/, "tecnologia", "contenido"],
  [/bim modeler|asistente de arquitectura|dibujante|dibujo tecnico/, "tecnologia", "dibujante"],
  [/topograf|informacion geografica/, "tecnologia", "topografia"],
  [/decorador|escenograf|globos/, "tecnologia", "decoracion"],
  [/disenador[a-z ]*( grafic|$| ui| web| de contenido| publicit)|graphic design|diseno grafico|rotulador/, "tecnologia", "disenador"],
  [/\bmarketing|mercadeo|community manager|redes sociales|social (media|manager|sales)|publicist/, "tecnologia", "marketing"],

  // Legal, control y finanzas
  [/juez|defensor publico/, "oficina", "juez"],
  [/^(?!.*(recepcionista|administrativ)).*(abogad|paralegal|juridic|notari|\blegal\b)/, "oficina", "abogado"],
  [/tax analyst|tax advisor|impuestos?\b|\bfiscal\b/, "oficina", "impuestos"],
  [/riesgos?\b(?! laboral)|cumplimiento|fraude|antilavado|\baml\b|\bplaft\b|monitoreo transaccional|compliance|control operativo/, "oficina", "riesgo"],
  [/asuntos regulatorios|registro de productos|reportes regulatorios|regulatory reporting|arancelario/, "oficina", "regulatorio"],
  [/middle office|\bbhd fondos|liquidaciones|\bforex\b|mesa de cambio|renta vitalicia/, "oficina", "fondos"],
  [/centro de efectivo|efectivo$(?<!recolector de efectivo)/, "oficina", "efectivo"],
  [/^corredor(es)?\b(?!.*seguro)|recolector de efectivo/, "oficina", "corredor-bancas"],
  [/finanzas corporativas|corporate banking|investment officer|consultor financiero|especialista financiero/, "oficina", "banca-empresas"],
  [/gestor de negocios|ejecutivo de negocios.*financier|banca persona|tarjeta co-brand|auxiliar de tarjetas/, "oficina", "banca-negocios"],
  [/^(?!.*(digitador|servicio al cliente)).*seguros\b/, "oficina", "seguros"],
  [/(oficial|analista|asesor|gestor|ejecutivo|auxiliar)[a-z ]* de (credito|prestamo)|oficial de negocio|microcredito/, "oficina", "credito"],
  [/^(?!.*(abogad|cobro en caja)).*(\bcobros?\b|cobranza|cobrador|recuperacion de (cartera|credito)|collections)/, "oficina", "cobros"],
  [/costos|presupuesto(?!s? electrico)|cubicaciones/, "oficina", "costos"],
  [/analista (de )?financier|analista senior (de finanzas|financier)|planificacion y analisis financiero|direccion financiera|fp&a/, "oficina", "financiero"],
  [/\bauditor/, "oficina", "auditor"],
  [/nomina|compensaci|payroll|asistente de bonos/, "oficina", "nomina"],
  [/contador|contabl|contabilidad|contabilista|cuentas por (pagar|cobrar)|tesorer|accountant|facturaci|activos fijos|oficial de ingresos/, "oficina", "contador"],
  [/pricing|precios|analista comercial|planeamiento comercial|sales analyst|analista (senior )?de ventas/, "oficina", "pricing"],

  // Gestión humana, comunicaciones, proyectos
  [/capacitacion|aprendizaje|trainer|onboarding coach|facilitador de desarrollo/, "oficina", "capacitacion"],
  [/\bcultura|bienestar|gestion del cambio|desarrollo organizacional|wellness/, "oficina", "cultura"],
  [/relaciones laborales/, "oficina", "rel-laborales"],
  [/recursos humanos|gestion humana|\brr\.? ?hh|reclut|seleccion|talent acquisition|recruiter|talento|human resources|\bhr\b|capital humano|administracion de personas/, "oficina", "rrhh"],
  [/^(?!.*(tecnic|soporte)).*\bcomunicaciones|relaciones (publicas|institucionales)|\brrpp\b|reputation|community engagement/, "oficina", "rrpp"],
  [/comunitario|violencia contra|salud publica/, "oficina", "social"],
  [/ambiental/, "oficina", "ambiente"],
  [/estrategica|strategy|managing consultant/, "oficina", "planificacion-est"],
  [/^(?!.*(mantenimiento|electromecan|repuestos)).*(planificador|planeador|planner|planificacion|expeditor|control (de )?produccion|analista de (produccion|programacion y control)|control de la produccion)/, "oficina", "planificacion"],
  [/dispatcher|performance agent|trafico y logistica|operaciones y trafico|logistics coordinator|bilingue de logistica|transportacion$/, "oficina", "expedicion"],
  [/procesos|mejora continua|continuous improvement|value stream/, "oficina", "procesos"],
  [/^(?!.*(instalador|compra|venta|comercial)).*proyectos?\b|project|\bpmo\b/, "oficina", "proyectos"],
  [/aduana|importaci|exportaci|comercio exterior|freight|agente de carga/, "oficina", "aduanas"],
  [/\bcompras\b(?!.*(balanza|bascula|\bnf\b))|^comprador|procurement|sourcing|(?<!media )\bbuyer\b|licitacion|aprovisionamiento/, "oficina", "compras"],
  [/archiv|documentaci|registro y control|soporte de registro|custodia y garantia|documentation/, "oficina", "documentos"],
  [/asistente (ejecutiv|de direccion|personal\b|de gerencia)|asistente administrativo[a-z ]* (de gerencia|ejecutivo)|executive (administrative )?assistant/, "oficina", "asist-ejecutiva"],
  [/telefonista|operador de telefonos|agente de telefonos/, "oficina", "telefonista"],
  [/(auxiliar|asistente|asist\.?|oficial|soporte|analista|gestor|clerk)[a-z ]* (administrativ|de oficina)|administrativ[oa] de|oficinista|digitador|data entry|procesador de datos|administrative assistant|virtual assistant|asistente virtual/, "oficina", "auxiliar-administrativo"],
  [/(analista|asistente|auxiliar|oficial|ejecutivo)[a-z ]* (junior )?de operaciones(?! (fotovoltaic|\(unidades))|analista junior de operaciones|tramites|control operacional/, "oficina", "operaciones-adm"],
  [/consultant|^consultor/, "oficina", "consultor"],

  // Ventas y atención
  [/^(?!.*(manager|director)).*(call ?cent|contact ?cent|teleoperador|agente (de )?(telefon|bilingue|call|ventas telef)|customer (service|care|support)|agente de servicio al cliente|centro de contacto|outsourcing bilingue)/, "ventas", "call-center"],
  [/telemarket|televentas|ventas web|gateway to sales/, "ventas", "televentas"],
  [/client success|customer success|member experience|client care/, "ventas", "exito-cliente"],
  [/cajer|\bcashier|cobro en caja/, "ventas", "cajero"],
  [/minibar/, "hotel", "minibar"],
  [/gondol|mercaderist|merchandis|reponedor|surtidor|percher/, "ventas", "gondolero"],
  [/\bstands?\b/, "ventas", "stand"],
  [/activador|activaciones|promociones$|especialista de trade/, "ventas", "activador"],
  [/promotor|promoter|impulsador|demostrador/, "ventas", "promotor"],
  [/beauty advisor/, "ventas", "belleza-ventas"],
  [/agente de renta/, "ventas", "renta-autos"],
  [/aeropuerto|servicio al pasajero|proteccion al pasajero/, "ventas", "aeropuerto"],
  [/inmobiliari|bienes raices|real estate/, "ventas", "inmobiliario"],
  [/^(?!.*almacen).*repuestos|gestor de piezas/, "ventas", "repuestos"],
  [/^(?!.*(recibo|venta|cotiza|despacho)).*ferreteria/, "ventas", "ferreteria"],
  [/supermercado|auxiliar de vegetales/, "ventas", "supermercado"],
  [/delicatessen/, "ventas", "delicatessen"],
  [/analista de marca|alianzas/, "ventas", "relaciones-prod"],
  [/ejecutiv[oa] de (cuentas?\b|clientes|afiliacion)|account (executive|strategist|manager|coordinator)|gestor de cuentas|\bkam\b/, "ventas", "cuentas"],
  [/vendedor|preventist|pre ?venta|(ejecutiv|asesor|representante|agente|asistente|auxiliar|consultor|gestor|personal|soporte)[a-z ]* (de |en )?(ventas?|comercial|negocios)|ventas (de campo|internas|externas)|sales (rep|exec|assoc|agent|consult|develop|support)|business development|desarrollo de negocio|desarrollador de negocio|\bventas$|cotizaciones|client advisor|travel retail|especialista de productos/, "ventas", "vendedor"],
  [/servicios? al cliente|atencion al (cliente|usuario)|representante de servicios|punto de servicios|incidencias|asistente de reclamos|onboarding/, "ventas", "servicio-cliente"],
  [/^(?!.*farmac).*(\bdependient|(auxiliar|asociad|personal|asesor|ayudante|empleado|gestor)[a-z ]* de tienda)/, "ventas", "tienda"],

  // Hotel, cocina y aviación
  [/(piloto|capitan|oficial).*b737|first officer/, "hotel", "piloto"],
  [/tripulante de cabina|azafata/, "hotel", "tripulante"],
  [/^(?!.*(encuestador|manager)).*(front desk|recepcionista (de )?hotel|guest service|agente de recepcion)/, "hotel", "recepcion-hotel"],
  [/rooms controller|asistente de reservaciones/, "hotel", "control-hab"],
  [/hostess|\bhost\b|anfitrion/, "hotel", "hostess"],
  [/recepcionist|receptionist|secretari|asistente de recepcion|centro de negocios/, "oficina", "recepcionista"],
  [/^mayordomo/, "hotel", "mayordomo"],
  [/room service(?!.*camarer)|toma ordenes/, "hotel", "room-service"],
  [/sommelier|enolog/, "hotel", "sommelier"],
  [/montaje de banquete|montador de eventos/, "hotel", "banquetes"],
  [/^chef (ejecutiv|de especialidad)|sous.?chef|^chef$/, "hotel", "chef"],
  [/fritura|comida rapida|\bplancha\b|^parrilla$/, "hotel", "comida-rapida"],
  [/pantry|pantrist|postres y picaderas/, "hotel", "frios"],
  [/(ayudante|auxiliar|asistente)[a-z ]* (de|en) (la )?(cocina|cafeteria|desayuno)|kitchen help/, "hotel", "ayudante-cocina"],
  [/^(?!.*(chofer|brillador de piso)).*(steward|lavaplatos|\bfregado|brillador)/, "hotel", "steward"],
  [/panader|reposter|pasteler|\bpastry|\bbaker|hornea/, "hotel", "panadero"],
  [/carnicer|butcher/, "hotel", "carnicero"],
  [/cociner|\bchef|pizzer|parriller|\bcook\b|sush[ie]|teppan|personal de cocina/, "hotel", "cocinero"],
  [/bartender|barman|barista|mixolog|bar ?back/, "hotel", "bartender"],
  [/camarer|meser[oa]|\bmozo|\bwaiter|waitress|\brunner|cantiner|\bsalonero|servicio bilingue \(mesa/, "hotel", "camarero"],
  [/^(?!.*(tecnic|houseman|pasiller)).*(camarist|ama de llaves|housekeep|room attendant)/, "hotel", "camarista"],
  [/tecnico de habitaciones|cimer habitaciones/, "hotel", "tec-habitaciones"],
  [/reservas\b|reservation|concierge|bell ?(boy|person)|\bbotones\b|maleter|huesped|^guest|guia turist/, "hotel", "huesped"],
  [/animador(?!.*biblioteca)|entretenedor|entretenimiento|entertainment|recreacion|asistente de animacion|monitor de adultos/, "hotel", "animador"],
  [/salvavidas|guardavidas|socorrist|lifeguard/, "hotel", "salvavidas"],
  [/piscin/, "hotel", "piscinero"],
  [/(terapeuta|masaj).*(spa|masajes)|masajist/, "hotel", "spa"],
  [/valet de spa|asistente del spa/, "hotel", "valet-spa"],

  // Belleza
  [/\bunas\b|manicur|acrilist|pedicur|lashist|^cejas/, "servicios", "unas"],
  [/shampo|champun/, "servicios", "shampoo"],
  [/maquillaje|maquillist/, "servicios", "maquillaje"],
  [/^(?!.*(cnc|taller)).*laser|esteticist/, "servicios", "estetica"],
  [/estilist|peluquer|barber|colorista|cosmetolog|\bblower\b/, "servicios", "estilista"],

  // Seguridad
  [/penitenciari/, "servicios", "penitenciario"],
  [/proteccion ejecutiv/, "servicios", "escolta"],
  [/bombero industrial/, "servicios", "bombero"],
  [/seguridad (industrial|ocupacional|y salud|e higiene)|\bsso\b|\behs\b|\bhse\b|prevencion de riesgos/, "obra", "seguridad-industrial"],
  [/seguridad electronica|deteccion de incendios/, "obra", "seg-electronica"],
  [/cctv|\bmonitoreo/, "servicios", "monitoreo"],
  [/motorizado de seguridad/, "servicios", "seg-motorizado"],
  [/vigilan|guardian|(oficial|agente|personal|guardia|inspector|auxiliar|monitor)[a-z]* de seguridad|^oficiales de seguridad|^seguridad\b|seguridad (fisica|privada|intern[oa])|custodio|portero|\bsereno\b|loss prevention/, "servicios", "seguridad"],

  // Vehículos, transporte y almacén
  [/lavador[a-z ]*de (vehiculo|carro|auto)|lavador – engrasador|lavado de vehiculo|car ?wash|detallador/, "servicios", "lavador"],
  [/combustible de aviacion/, "servicios", "combustible-av"],
  [/operario de pista|bomber[oa] de (estacion|combustible)|estacion de (combustible|servicio)|despachador de (combustible|gasolina)/, "servicios", "bombero-gas"],
  [/parqueador|valet parking/, "servicios", "parqueador"],
  [/(ayudante|auxiliar) de (camion|chofer|transporte|distribucion|reparto|ruta)/, "servicios", "ayudante-camion"],
  [/distribuidor|asistente de distribucion/, "servicios", "distribucion"],
  [/^(?!.*(pintor|mecanic|chofer de equipos)).*equipos (pesados|amarillos)|maquinaria pesada|excavadora|\bgreda|gredar|\bpala\b|cargador frontal|compactadora|telehandler/, "obra", "equipos-pesados"],
  [/\bgrua/, "obra", "grua"],
  [/mensajer|delivery|repartidor|motorizado|motorist/, "servicios", "mensajero"],
  [/\bchofer|\bconductor|\bdriver\b|transportista/, "servicios", "chofer"],
  [/mecanico (diesel )?de montacargas/, "obra", "mecanico"],
  [/montacarg|forklift/, "servicios", "montacargas"],
  [/bascula|balanza(?!s)|pesaje|pesador|receptor de mercancia|clerk de recepcion|recibo|incoming/, "servicios", "recepcion-merc"],
  [/^chequeador|operador de patio/, "servicios", "patio"],
  [/pick(ing|eador|er)/, "industria", "picking"],
  [/cuarto frio/, "industria", "cuarto-frio"],
  [/almacen|almacenist|guarda ?lmacen|bodeg|despachador|(auxiliar|asistente|tecnico|operario|analista)[a-z ]* (de )?(despacho|logistic[oa]|inventario|suministros?|devoluciones)|estibador|inventario|warehouse|material handler|verificador(?! de calidad)|stock assistant|gateway agent|recepcion y despacho/, "servicios", "almacen"],
  [/carga y descarga/, "industria", "carga"],

  // Ingeniería y oficios técnicos
  [/(planificador|planeador|analista|planner)[a-z (]* (de |del )?(mantenimiento|electromecan|repuestos)|planeador electromecanico/, "obra", "plan-mantenimiento"],
  [/aeronaves|aircraft|aviation technician/, "obra", "aeronaves"],
  [/agronom|sanidad vegetal|horticultura/, "obra", "agronomia"],
  [/minas|quarry/, "obra", "minas"],
  [/presupuesto electrico|ingeniero (en )?(electric|electronic)|ingeniero de instalaciones electricas/, "obra", "ing-electrica"],
  [/automatizacion|instrument|validation technician$/, "obra", "automatizacion"],
  [/validation/, "industria", "validacion"],
  [/arquitect[oa][a-z]*\b(?!.*(software|cloud|datos|sistemas))|architect$/, "obra", "arquitecto"],
  [/ingeniero (civil|residente|de obra|estructural|de (pavimento|puentes|terminaciones|colocacion|plomeria|exteriores|estructura|infraestructura|acabado))|residente de obra|maestr[oa] (de obra|constructor)|administrador de obra/, "obra", "ing-civil"],
  [/ingeniero (industrial|de (procesos|produccion|manufactura|planta))|manufacturing engineer|ingenieria de procesos/, "obra", "ing-industrial"],
  [/^(?!.*(docen|cliente|informacion|talleres)).*((control|asegur|inspector|auxiliar|tecnico|analista|oficial|asistente)[a-z ]*( de| en| la)* calidad|quality (control|assur|inspect|tech|analyst|monitoring))/, "industria", "calidad"],
  [/^ingenier|^engineer|engineer\b/, "obra", "ingeniero"],
  [/liniero.*(fibra)|telecomunicacion|cableado estructurado|tecnico de comunicaciones|torrero/, "obra", "telecom"],
  [/liniero/, "obra", "linea-electrica"],
  [/solares|fotovoltaic/, "obra", "solar"],
  [/celulares/, "obra", "celulares"],
  [/soldador|soldadura|welder|herrer/, "obra", "soldador"],
  [/^(?!.*(automotriz|refrigeracion)).*(electricist|electromecanic|tecnic[a-z]* (electric[oa]|(de|en) electric))/, "obra", "electricista"],
  [/refrigeracion|aires? acondicionad|\bhvac\b|climatiza|chiller/, "obra", "refrigeracion"],
  [/^(?!.*(ejecutiv|vendedor)).*(\bmecanic[oa]|electricista automotriz|automotriz|gomero|neumaticos|para automoviles)/, "obra", "mecanico"],
  [/electronico/, "obra", "electronica"],
  [/plomer|hidrosanitari/, "obra", "plomeria"],
  [/\bpintor|ayudante de pintura|pintura caliente/, "obra", "pintura"],
  [/ebanist|carpinter/, "obra", "ebanista"],
  [/tapicer/, "obra", "tapicero"],
  [/sheetrock|estuquer|^terminador$/, "obra", "yeso"],
  [/vidrier|cristaler|puertas y ventanas/, "obra", "vidriero"],
  [/rigger|rigging/, "obra", "rigger"],
  [/albanil|varillero|obrero|(ayudante|auxiliar) de (construccion|obra)/, "obra", "construccion"],
  [/plagas|fumigador/, "obra", "fumigador"],
  [/tratamiento de agua/, "obra", "agua"],
  [/sala de maquinas|^operador [ab] \(/, "obra", "planta-energia"],
  [/\btorno\b|\bmoldes?\b|machinist/, "obra", "maquinado"],
  [/instalador|instalacion/, "obra", "instalador"],
  [/inspector tecnico|^perito/, "obra", "inspector"],
  [/tecnico de (campo|balanzas|garantia|servicio)|servicio tecnico|tecnico (en|de) equipos/, "obra", "tec-general"],

  // Limpieza, casa y exteriores
  [/limpieza (profunda|especializada)|brillador de piso/, "servicios", "limpieza-prof"],
  [/domestic|asistente del hogar/, "servicios", "domestica"],
  [/jardiner/, "servicios", "jardinero"],
  [/^(?!.*tecnico de equipos).*(lavander|planchador)/, "servicios", "lavanderia"],
  [/conserje|limpieza|houseman|pasiller|cleaner|auxiliar de higiene/, "servicios", "limpieza"],
  [/^buzo/, "servicios", "buzo"],
  [/canchero/, "servicios", "canchero"],
  [/ascensorista/, "servicios", "ascensorista"],
  [/edecan/, "servicios", "eventos"],

  // Producción e industria
  [/guillotin/, "industria", "guillotina"],
  [/slitter|conversion$/, "industria", "corte-rebobinado"],
  [/tinter|tintas|mezcla de tinta/, "industria", "tintas"],
  [/^(?!.*bordado).*(impresion|imprenta|plotter)/, "industria", "imprenta"],
  [/triturado|reciclaje/, "industria", "reciclaje"],
  [/prensista/, "industria", "prensa"],
  [/costurer|costura|confeccion|modist|\bsastre/, "industria", "costura"],
  [/tecnico de (ensamble|instalacion y ensamble)/, "industria", "ensamble"],
  [/montador|asistente de montaje|ayudante de montaje/, "industria", "muebles-montaje"],
  [/empacador|empaque/, "industria", "empaque"],
  [/^(?!.*(pesad|vehiculo|logistica|pista|mantenimiento|comprador|imprenta)).*(operari|operador[a-z]* (de |en )?(maquina|produccion|linea|planta|manufactura)|operadores de|ensamblador|(auxiliar|asistente|ayudante)[a-z ]* de produccion|production operator|\bassembler|botellitas|supv)/, "industria", "operario"],
  [/^(?!.*(analista|planificador|planner)).*(mantenimiento|maintenance|facilidades|servicios generales)/, "obra", "mantenimiento"],
];

/** La guía del puesto: [familia, id], o null si ni el título ni el texto de la vacante lo aclaran. */
export function puestoDe(titulo: string, texto = ""): [Familia, string] | null {
  const t = limpio(titulo);
  if (!t || VARIOS.test(t)) return null;
  if (SIN_ADIVINAR.test(t)) {
    const x = limpio(texto), d = x ? DUDOSOS.find(([re, dice]) => re.test(t) && dice.test(x)) : undefined;
    return d ? [d[2], d[3]] : null;
  }
  if (/^vacantes de /.test(t)) { const d = DEPARTAMENTOS.find(([re]) => re.test(t.split(" – ")[0]!)); return d ? [d[1], d[2]] : null; }
  if (/^(revenue manager|(sub)?gerente de (reservas \/ )?revenue)/.test(t)) return ["hotel", "revenue"];
  const nivel = COORDINACION.test(t) ? 3 : GERENCIA.test(t) ? 1 : SUPERVISION.test(t) ? 2 : 0;
  // «Asistente de gerencia», «Analista … para el director»: no mandan.
  if (nivel === 2) {
    // «Supervisor de Producción» de un supermercado dirige cocina y panadería, no una línea de fábrica: lo dice la vacante.
    if (/\bproduccion\b/.test(t)) {
      const x = limpio(texto);
      if (/\b(cocina|panaderia|reposteria|cafeteria|pasteleria)\b/.test(x) && !/\bplanta|linea de produccion|manufactur|industrial|fabrica/.test(`${t} ${x}`)) return ["mandos", "sup-cocina"];
    }
    // La guía de mercadeo habla de puntos de venta: quien lleva lo digital trabaja con anuncios, páginas y redes.
    if (/(marketing|mercadeo) digital|digital marketing/.test(t)) return ["tecnologia", "seo"];
  }
  if (nivel) {
    const a = AREAS.find(([re]) => re.test(t));
    return ["mandos", a ? (a[nivel] as string) : ["", "ger-general", "sup-general", "coo-general"][nivel]!];
  }
  const o = OFICIOS.find(([re]) => re.test(t));
  return o ? [o[1], o[2]] : null;
}

/** La guía de la vacante. Nunca falta: si no se sabe el puesto, la de su área. */
export function guiaDe(titulo: string, area = "", texto = ""): [Familia, string] {
  return puestoDe(titulo, `${area} ${texto}`) ?? ["areas", VARIOS.test(limpio(titulo)) ? "varios" : AREA_ID[area] ?? "otros"];
}
