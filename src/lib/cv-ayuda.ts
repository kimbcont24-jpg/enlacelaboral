import { lineasLogros, type CV } from "@/lib/cv";
import { contarHuecos, huecosDe, palabraCortada, perfilMezclado } from "@/lib/cv-huecos";

/**
 * Ayudas para escribir el CV: ejemplos por tipo de puesto, verbos de acción y un revisor.
 * Los ejemplos llevan [corchetes] donde la persona debe poner SU dato real: nunca se inventa nada por ella.
 */
export type Rol = { id: string; nombre: string; claves: string[]; resumenes: string[]; logros: string[]; habilidades: string[] };

export const ROLES: Rol[] = [
  {
    id: "cliente", nombre: "Servicio al cliente / Call center", claves: ["servicio", "cliente", "call", "center", "agente", "atencion", "soporte", "bilingue"],
    resumenes: [
      "Agente de servicio al cliente con [X] años atendiendo llamadas, chat y correo. Resuelvo quejas con calma y busco que el cliente quede satisfecho en el primer contacto. Inglés [nivel].",
      "Me gusta ayudar a la gente y explicar las cosas claro. Tengo experiencia en [call center / tienda] y manejo sistemas de tickets y CRM. Busco crecer en servicio al cliente.",
    ],
    logros: [
      "Atendía un promedio de [número] llamadas por turno, cumpliendo la meta de calidad.",
      "Mantuve una satisfacción de clientes de [porcentaje] en las encuestas del mes.",
      "Resolví quejas en la primera llamada en [porcentaje] de los casos.",
      "Entrené a [número] compañeros nuevos en el sistema y los procesos.",
      "Recibí reconocimiento como agente del mes en [mes/año].",
    ],
    habilidades: ["Atención al cliente", "Manejo de quejas", "Inglés conversacional", "CRM", "Zendesk", "Comunicación", "Trabajo bajo presión", "Mecanografía rápida", "Ventas por teléfono", "Empatía"],
  },
  {
    id: "caja", nombre: "Cajero/a / Tienda / Supermercado", claves: ["cajer", "caja", "tienda", "supermercado", "dependiente", "vendedor de piso", "gondolero", "colmado"],
    resumenes: [
      "Cajera con [X] años en supermercado. Manejo efectivo, tarjetas y cierres de caja sin diferencias. Rápida, ordenada y amable con los clientes.",
      "Tengo experiencia en caja y atención en tienda. Cuido el dinero, el orden de los productos y el trato con el cliente. Disponible para turnos rotativos.",
    ],
    logros: [
      "Cuadré la caja sin diferencias durante [número] meses seguidos.",
      "Atendía hasta [número] clientes por turno en horas pico.",
      "Ayudé a reducir las filas organizando la apertura de una segunda caja en horas pico.",
      "Mantuve el área de exhibición ordenada y con precios al día.",
    ],
    habilidades: ["Manejo de caja", "Cuadre de caja", "Punto de venta (POS)", "Atención al cliente", "Inventario", "Reposición de productos", "Manejo de efectivo", "Orden y limpieza", "Trabajo en equipo"],
  },
  {
    id: "ventas", nombre: "Ventas", claves: ["venta", "vendedor", "ejecutivo de ventas", "comercial", "promotor", "asesor"],
    resumenes: [
      "Vendedor con [X] años cumpliendo metas en [sector]. Busco clientes nuevos, doy seguimiento y cierro ventas. Me muevo bien en la calle y por teléfono.",
      "Asesora comercial orientada a resultados. Conozco [productos] y sé escuchar al cliente para ofrecerle lo que necesita.",
    ],
    logros: [
      "Cumplí o superé la meta mensual de ventas [número] de [número] meses.",
      "Abrí [número] clientes nuevos en mi zona en [tiempo].",
      "Aumenté las ventas de mi ruta en [porcentaje] en [tiempo].",
      "Recuperé [número] clientes inactivos con visitas y llamadas de seguimiento.",
    ],
    habilidades: ["Prospección", "Cierre de ventas", "Negociación", "Seguimiento de clientes", "Manejo de objeciones", "Licencia de conducir", "Excel", "Ventas por WhatsApp", "Metas comerciales"],
  },
  {
    id: "almacen", nombre: "Almacén / Logística", claves: ["almacen", "logistica", "despacho", "bodega", "inventario", "montacarg", "recepcion de mercancia", "operario"],
    resumenes: [
      "Auxiliar de almacén con [X] años en recepción, despacho e inventario. Ordenado, puntual y cuidadoso con la mercancía. Manejo montacargas [con certificado].",
      "Tengo experiencia en logística y control de inventario. Me aseguro de que cada pedido salga completo y a tiempo.",
    ],
    logros: [
      "Llevé el inventario semanal de [número] productos sin diferencias.",
      "Despachaba un promedio de [número] pedidos por día sin errores.",
      "Reorganicé el almacén y redujimos el tiempo de búsqueda de productos.",
      "Cero accidentes operando montacargas durante [tiempo].",
    ],
    habilidades: ["Inventario", "Recepción de mercancía", "Despacho", "Montacargas", "Excel básico", "Control de calidad", "Orden y limpieza", "Seguridad industrial", "Trabajo físico"],
  },
  {
    id: "admin", nombre: "Administración / Asistente", claves: ["asistente", "administrativ", "secretari", "recepcionista", "oficina", "auxiliar administrativo"],
    resumenes: [
      "Asistente administrativa con [X] años apoyando gerencias. Manejo agenda, archivo, correspondencia y Excel. Organizada y discreta con la información.",
      "Recepcionista con buena presencia telefónica y trato amable. Organizo citas, recibo visitas y mantengo todo en orden.",
    ],
    logros: [
      "Organicé el archivo físico y digital de [número] expedientes.",
      "Coordiné la agenda de [número] gerentes sin choques de citas.",
      "Preparé reportes semanales en Excel para la gerencia.",
      "Reduje el tiempo de respuesta a correos y llamadas de clientes.",
    ],
    habilidades: ["Microsoft Office", "Excel", "Redacción", "Manejo de agenda", "Archivo", "Atención telefónica", "Facturación", "Organización", "Confidencialidad"],
  },
  {
    id: "contabilidad", nombre: "Contabilidad / Finanzas", claves: ["contab", "contador", "finanz", "auxiliar contable", "cuentas por", "facturacion", "credito", "cobros"],
    resumenes: [
      "Contadora con [X] años en cuentas por pagar y por cobrar, conciliaciones bancarias y declaraciones DGII. Manejo [sistema contable] y Excel avanzado.",
      "Auxiliar contable detallista. Registro, concilio y preparo reportes a tiempo para el cierre de mes.",
    ],
    logros: [
      "Concilié [número] cuentas bancarias mensuales sin diferencias.",
      "Preparé las declaraciones de ITBIS e IR-17 a tiempo durante [tiempo].",
      "Reduje la cartera vencida en [porcentaje] con un plan de cobros.",
      "Acorté el cierre contable de [número] a [número] días.",
    ],
    habilidades: ["Contabilidad general", "Conciliaciones bancarias", "DGII", "Cuentas por pagar", "Cuentas por cobrar", "Excel avanzado", "Nómina", "TSS", "Facturación electrónica"],
  },
  {
    id: "chofer", nombre: "Chofer / Mensajero", claves: ["chofer", "conductor", "mensajer", "repartidor", "delivery", "motorizado"],
    resumenes: [
      "Chofer con licencia categoría [número] y [X] años de experiencia sin accidentes. Conozco bien [ciudad/zona] y cuido el vehículo y la carga.",
      "Mensajero responsable con motor propio. Entrego a tiempo y mantengo comunicación con el cliente.",
    ],
    logros: [
      "Realizaba [número] entregas diarias a tiempo.",
      "Cero accidentes ni multas en [tiempo] de trabajo.",
      "Cuidé el mantenimiento del vehículo y reporté averías a tiempo.",
    ],
    habilidades: ["Licencia de conducir", "Conocimiento de rutas", "Manejo defensivo", "Carga y descarga", "Cobros contra entrega", "Puntualidad", "Uso de GPS"],
  },
  {
    id: "turismo", nombre: "Hotelería / Turismo / Restaurante", claves: ["hotel", "turismo", "recepcionista de hotel", "camarer", "mesero", "bartender", "cocin", "recepcion de hotel", "housekeeping", "ama de llaves", "animador", "chef"],
    resumenes: [
      "Mesero con [X] años en hoteles todo incluido. Atiendo con buena actitud a huéspedes de distintos países. Inglés [nivel].",
      "Trabajo en hotelería con experiencia en [área]. Me gusta que el huésped viva una buena experiencia.",
    ],
    logros: [
      "Atendía hasta [número] mesas por turno en temporada alta.",
      "Recibí comentarios positivos de huéspedes en [plataforma/encuestas].",
      "Mantuve los estándares de limpieza en [número] habitaciones diarias.",
    ],
    habilidades: ["Servicio al huésped", "Inglés", "Bar y coctelería", "Manipulación de alimentos", "Trabajo en equipo", "Turnos rotativos", "Housekeeping", "Protocolo de mesa"],
  },
  {
    id: "tecnologia", nombre: "Tecnología / Sistemas", claves: ["sistemas", "software", "tecnolog", "programad", "desarrollador", "soporte tecnico", "informatica", "redes", "analista de datos"],
    resumenes: [
      "Técnico en soporte con [X] años resolviendo problemas de computadoras, redes e impresoras. Paciente para explicar a los usuarios.",
      "Desarrollador [área] con experiencia en [lenguajes]. Me gusta construir cosas que funcionen y sean fáciles de usar.",
    ],
    logros: [
      "Resolví un promedio de [número] tickets de soporte por semana.",
      "Implementé [sistema/herramienta] para [número] usuarios.",
      "Automaticé [proceso] y ahorramos [horas] por semana.",
    ],
    habilidades: ["Soporte técnico", "Redes", "Windows", "Office 365", "Excel", "SQL", "JavaScript", "Python", "Reparación de equipos", "Atención a usuarios"],
  },
  {
    id: "produccion", nombre: "Producción / Zona franca", claves: ["produccion", "operari", "zona franca", "ensambl", "manufactur", "calidad", "costur", "seguridad industrial"],
    resumenes: [
      "Operaria de producción con [X] años en zona franca. Cumplo metas de producción con calidad y sigo las normas de seguridad.",
      "Tengo experiencia en líneas de ensamblaje y control de calidad. Aprendo rápido nuevos procesos.",
    ],
    logros: [
      "Cumplí la meta de producción diaria [porcentaje] del tiempo.",
      "Mantuve un nivel de defectos por debajo de [porcentaje].",
      "Aprendí a operar [número] máquinas distintas de la línea.",
    ],
    habilidades: ["Ensamblaje", "Control de calidad", "Normas de seguridad", "Buenas prácticas de manufactura", "Trabajo por metas", "Turnos rotativos", "Manejo de máquinas"],
  },
  {
    id: "primer", nombre: "Primer empleo / Estudiante", claves: ["estudiante", "primer empleo", "pasante", "pasantia", "bachiller", "sin experiencia"],
    resumenes: [
      "Bachiller con muchas ganas de aprender y empezar mi vida laboral. Soy puntual, me llevo bien con la gente y aprendo rápido. Disponible [horario].",
      "Estudiante de [carrera] en [universidad]. Busco mi primera oportunidad en [área] para aplicar lo que estoy aprendiendo.",
    ],
    logros: [
      "Hice mi pasantía en [empresa], donde apoyé en [tareas].",
      "Participé como voluntario en [actividad] durante [tiempo].",
      "Organicé [actividad] en mi liceo/universidad con [número] participantes.",
      "Terminé el curso de [curso] en INFOTEP.",
    ],
    habilidades: ["Aprendizaje rápido", "Puntualidad", "Trabajo en equipo", "Microsoft Office", "Redes sociales", "Comunicación", "Responsabilidad", "Inglés básico"],
  },
  {
    id: "rrhh", nombre: "Recursos Humanos", claves: ["recursos humanos", "rrhh", "gestion humana", "talento humano", "capital humano", "reclutamiento", "reclutador", "atraccion", "seleccion de personal", "nomina", "psicologo organizacional", "psicologa organizacional", "psicologia industrial"],
    resumenes: [
      "Profesional de Gestión Humana con [X] años en reclutamiento, selección e integración de personal. He cubierto puestos de [áreas o niveles] y acompaño a los líderes en cada decisión.",
      "Analista de Recursos Humanos con experiencia en [nómina / capacitación / relaciones laborales]. Manejo TSS, expedientes e indicadores, y cuido la confidencialidad.",
    ],
    logros: [
      "Cubrí [número] vacantes en [tiempo] para las áreas de [áreas].",
      "Reduje el tiempo de contratación de [número] a [número] días.",
      "Coordiné la inducción de [número] colaboradores nuevos.",
      "Procesé la nómina de [número] empleados sin errores.",
      "Organicé [número] capacitaciones con INFOTEP durante el año.",
      "Bajé la rotación de [área] en [porcentaje].",
    ],
    habilidades: ["Reclutamiento y selección", "Entrevista por competencias", "Pruebas psicométricas", "Inducción de personal", "Nómina", "TSS", "Código de Trabajo", "Indicadores de Gestión Humana", "Capacitación", "Excel", "LinkedIn", "Clima laboral"],
  },
  {
    id: "salud", nombre: "Salud", claves: ["enfermer", "medic", "doctor", "salud", "farmac", "bioanal", "laboratorio", "odontolog", "clinica", "hospital", "terapist", "paramedic"],
    resumenes: [
      "Enfermera con [X] años en [emergencia / internamiento / consulta]. Administro medicamentos, llevo el récord del paciente y trato con respeto a cada familia.",
      "Auxiliar de farmacia con experiencia en despacho, inventario y seguros médicos. Verifico cada receta y oriento al cliente con claridad.",
    ],
    logros: [
      "Atendí un promedio de [número] pacientes por turno en [área].",
      "Mantuve al día los récords de [número] pacientes.",
      "Apoyé [número] jornadas de vacunación o de salud comunitaria.",
      "Entrené a [número] auxiliares nuevos en los protocolos del área.",
    ],
    habilidades: ["Atención al paciente", "Signos vitales", "Administración de medicamentos", "Bioseguridad", "Primeros auxilios", "Récord médico", "Seguros médicos (ARS)", "Trabajo en equipo", "Turnos rotativos"],
  },
  {
    id: "educacion", nombre: "Educación", claves: ["docente", "maestr", "profesor", "educador", "educacion", "orientador", "facilitador", "tutor", "pedagog"],
    resumenes: [
      "Docente de [nivel o materia] con [X] años en el aula. Planifico según el currículo del MINERD, evalúo por competencias y mantengo comunicación con las familias.",
      "Facilitador con experiencia en [tema]. Explico con ejemplos prácticos y adapto cada clase al grupo.",
    ],
    logros: [
      "Impartí clases a [número] estudiantes de [grado].",
      "Aumenté la promoción del curso a [porcentaje].",
      "Diseñé [número] talleres sobre [tema].",
      "Coordiné [proyecto o feria] con la participación de [número] estudiantes.",
    ],
    habilidades: ["Planificación docente", "Evaluación por competencias", "Manejo de grupo", "Adecuaciones curriculares", "Google Classroom", "Comunicación con familias", "Educación inclusiva", "Microsoft Office"],
  },
  {
    id: "marketing", nombre: "Mercadeo / Diseño / Comunicación", claves: ["mercadeo", "marketing", "redes sociales", "community manager", "disenador", "disenadora", "diseno grafico", "publicidad", "comunicacion", "contenido", "periodista", "fotograf", "audiovisual"],
    resumenes: [
      "Especialista en mercadeo digital con [X] años creando campañas para [sector]. Planifico contenido, manejo pauta y mido los resultados.",
      "Diseñadora gráfica con experiencia en [redes / impresos / marca]. Convierto ideas en piezas claras y entrego a tiempo. Portafolio: [enlace].",
    ],
    logros: [
      "Aumenté los seguidores de [marca] de [número] a [número] en [tiempo].",
      "Manejé una pauta mensual de RD$[número] con [resultado].",
      "Diseñé [número] piezas al mes para [número] marcas.",
      "Coordiné [evento o campaña] con [número] asistentes.",
    ],
    habilidades: ["Redes sociales", "Creación de contenido", "Meta Ads", "Google Ads", "Canva", "Photoshop", "Illustrator", "Redacción", "Edición de video", "Analítica digital"],
  },
  {
    id: "mantenimiento", nombre: "Mantenimiento / Técnico", claves: ["mantenimiento", "mecanic", "electricista", "electromecanic", "refrigeracion", "climatizacion", "plomer", "soldador", "tecnico electric", "tecnico industrial", "instalador"],
    resumenes: [
      "Técnico en [electricidad / mecánica / refrigeración] con [X] años en mantenimiento preventivo y correctivo. Leo planos, diagnostico rápido y sigo las normas de seguridad.",
      "Electromecánico con experiencia en [tipo de equipos]. Documento cada trabajo y dejo el área lista para operar.",
    ],
    logros: [
      "Reduje las paradas de equipos en [porcentaje] con mantenimiento preventivo.",
      "Di mantenimiento a [número] equipos de [tipo].",
      "Atendía [número] órdenes de trabajo por semana.",
      "Cero accidentes durante [tiempo] de trabajo.",
    ],
    habilidades: ["Mantenimiento preventivo", "Mantenimiento correctivo", "Electricidad industrial", "Lectura de planos", "Soldadura", "Refrigeración", "PLC", "Diagnóstico de fallas", "Seguridad industrial"],
  },
  {
    id: "ingenieria", nombre: "Ingeniería / Construcción", claves: ["ingenier", "construccion", "maestro de obra", "albanil", "arquitect", "topograf", "supervisor de obra", "residente de obra", "autocad"],
    resumenes: [
      "Ingeniero [civil / industrial / eléctrico] con [X] años en [tipo de proyectos]. Planifico, controlo costos y coordino equipos en campo.",
      "Maestro de obra con experiencia en [tipo de obra]. Leo planos, organizo la brigada y cuido la calidad y la seguridad.",
    ],
    logros: [
      "Supervisé la construcción de [obra] de [número] metros cuadrados.",
      "Coordiné una brigada de [número] personas.",
      "Entregué [proyecto] en [tiempo], dentro del presupuesto.",
      "Reduje los costos de [proceso] en [porcentaje].",
    ],
    habilidades: ["AutoCAD", "Lectura de planos", "Presupuestos", "Cubicaciones", "Supervisión de obra", "MS Project", "Control de costos", "Seguridad en obra", "Manejo de personal"],
  },
  {
    id: "seguridad", nombre: "Seguridad / Vigilancia", claves: ["seguridad", "vigilan", "guardia", "vigilante", "monitoreo", "cctv", "escolta"],
    resumenes: [
      "Oficial de seguridad con [X] años en [comercios / residenciales / empresas]. Controlo accesos, hago rondas y reporto con claridad.",
      "Operador de monitoreo con experiencia en cámaras y alarmas. Atento, tranquilo ante una emergencia y disponible para turnos.",
    ],
    logros: [
      "Controlé el acceso de [número] personas por turno.",
      "Monitoreé [número] cámaras y reporté incidentes a tiempo.",
      "Actualicé el procedimiento de entrada de visitantes y proveedores.",
    ],
    habilidades: ["Control de acceso", "Rondas de vigilancia", "Monitoreo de cámaras (CCTV)", "Redacción de reportes", "Manejo de conflictos", "Primeros auxilios", "Prevención de pérdidas", "Turnos rotativos"],
  },
  {
    id: "limpieza", nombre: "Limpieza / Servicios generales", claves: ["limpieza", "conserje", "servicios generales", "mayordom", "domestic", "jardiner", "lavander"],
    resumenes: [
      "Conserje con [X] años en [oficinas / centros educativos / clínicas]. Organizo mi tiempo, manejo bien los productos de limpieza y cuido las áreas comunes.",
      "Tengo experiencia en limpieza de [tipo de lugar]. Soy detallista y sigo las normas de higiene.",
    ],
    logros: [
      "Mantuve en orden [número] áreas u oficinas por día.",
      "Llevé el control de materiales de limpieza y reduje el gasto en [porcentaje].",
      "Apoyé en la preparación de [número] eventos o reuniones al mes.",
    ],
    habilidades: ["Limpieza profunda", "Manejo de productos de limpieza", "Lavandería", "Orden", "Control de materiales", "Normas de higiene", "Jardinería", "Atención al detalle"],
  },
];

export const VERBOS = ["Atendí", "Logré", "Aumenté", "Reduje", "Organicé", "Coordiné", "Vendí", "Resolví", "Entrené", "Implementé", "Mejoré", "Lideré", "Preparé", "Manejé", "Supervisé", "Cumplí"];

const sinAcentos = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Adivina el tipo de puesto por lo que escribió en «Puesto que buscas» o en su experiencia. */
export function rolDe(cv: Pick<CV, "puesto" | "experiencia">): Rol | null {
  const busca = sinAcentos(cv.puesto), hizo = sinAcentos(cv.experiencia.map((e) => e.puesto).join(" "));
  if (!busca.trim() && !hizo.trim()) return null;
  let mejor: Rol | null = null, max = 0;
  // Pesa más lo que busca que lo que ya hizo, y una palabra específica («recursos humanos») más que una general («asistente»).
  const suma = (r: Rol, t: string) => r.claves.map(sinAcentos).filter((k) => t.includes(k)).reduce((s, k) => s + k.length, 0);
  for (const r of ROLES) {
    const n = suma(r, busca) * 4 + suma(r, hizo);
    if (n > max) { max = n; mejor = r; }
  }
  return mejor;
}

export const IDIOMAS = ["Español", "Inglés", "Francés", "Portugués", "Italiano", "Alemán", "Creole"];
export const NIVELES = ["Nativo", "Avanzado", "Intermedio", "Básico"];

/* ───────── Revisor ───────── */

/** `accion`: el aviso abre directo la herramienta que lo arregla. */
export type Aviso = { tipo: "error" | "mejora" | "bien"; texto: string; seccion: string; accion?: "huecos" | "unir" | "importar" };
const DEBILES = ["responsable", "proactiv", "trabajo bajo presion", "dinamic", "honest", "puntual", "persona seria", "buena presencia", "multitask", "excelentes relaciones"];

export function revisar(cv: CV): { puntos: number; avisos: Aviso[] } {
  const avisos: Aviso[] = [];
  const exp = cv.experiencia.filter((e) => e.puesto.trim());
  const logros = exp.flatMap((e) => lineasLogros(e.logros));
  const correo = cv.correo.trim().toLowerCase();

  if (!cv.nombre.trim()) avisos.push({ tipo: "error", seccion: "datos", texto: "Falta tu nombre." });
  if (!cv.telefono.trim() && !correo) avisos.push({ tipo: "error", seccion: "datos", texto: "Pon un teléfono o un correo: sin eso no te pueden llamar." });
  if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) avisos.push({ tipo: "error", seccion: "datos", texto: "Tu correo parece mal escrito." });
  if (correo && /(sexy|bebe|beb[eé]|lind|princes|papi|mami|loc[oa]|chul|bell[oa]|amor|hot|69|420)/.test(correo)) avisos.push({ tipo: "mejora", seccion: "datos", texto: "Usa un correo serio, con tu nombre (ej.: maria.perez@gmail.com)." });
  if (cv.nombre && cv.nombre === cv.nombre.toUpperCase() && cv.nombre.length > 4) avisos.push({ tipo: "mejora", seccion: "datos", texto: "Escribe tu nombre en minúsculas con la primera letra en mayúscula." });
  if (!cv.puesto.trim()) avisos.push({ tipo: "mejora", seccion: "datos", texto: "Di qué puesto buscas: el reclutador entiende en un segundo para qué eres." });

  const n = contarHuecos(cv), huecos = huecosDe(cv);
  if (n) avisos.push({ tipo: "error", accion: "huecos", seccion: huecos[0]!.exp === undefined ? "perfil" : "experiencia", texto: `${n === 1 ? "Falta 1 dato tuyo" : `Faltan ${n} datos tuyos`} entre [corchetes] (${huecos[0]!.donde}).` });
  const cortada = palabraCortada(cv);
  if (perfilMezclado(cv)) avisos.push({ tipo: "error", accion: "importar", seccion: "perfil", texto: "Tu perfil tiene pedazos de otra sección, como estudios. Vuelve a importar tu CV o corrígelo a mano." });
  else if (cortada) avisos.push({ tipo: "error", accion: "unir", seccion: "perfil", texto: `Hay palabras cortadas, como «${cortada}». Las unimos con un toque.` });

  const r = cv.resumen.trim();
  if (!r) avisos.push({ tipo: "mejora", seccion: "perfil", texto: "Escribe 2 o 3 líneas sobre ti: es lo primero que leen." });
  else {
    if (r.length > 450) avisos.push({ tipo: "mejora", seccion: "perfil", texto: "Tu perfil es largo. Déjalo en 2 o 3 líneas." });
    const d = DEBILES.filter((w) => sinAcentos(r).includes(w));
    if (d.length >= 2) avisos.push({ tipo: "mejora", seccion: "perfil", texto: "Cambia palabras que todos usan (responsable, proactivo…) por algo concreto que sepas hacer." });
  }

  if (!exp.length) avisos.push({ tipo: "mejora", seccion: "experiencia", texto: "Agrega experiencia. Si es tu primer empleo, pon pasantías, voluntariado o trabajos informales." });
  else {
    if (!logros.length) avisos.push({ tipo: "mejora", seccion: "experiencia", texto: "Cuenta qué lograste en cada trabajo, una idea por línea." });
    else if (!logros.some((l) => /\d/.test(l)) && !n) avisos.push({ tipo: "mejora", seccion: "experiencia", texto: "Pon números en tus logros (clientes por día, metas, %). Llaman mucho la atención." });
    const largos = logros.filter((l) => l.length > 220).length;
    if (largos) avisos.push({ tipo: "mejora", seccion: "experiencia", texto: `${largos === 1 ? "Un logro es muy largo" : `${largos} logros son muy largos`}. Déjalos en dos renglones: se leen mejor.` });
    if (exp.some((e) => !e.desde.trim())) avisos.push({ tipo: "mejora", seccion: "experiencia", texto: "Pon desde cuándo estuviste en cada trabajo." });
    if (logros.some((l) => /^(encargad|responsable|me encargaba|ayudaba|mis funciones|funciones|tareas)/i.test(sinAcentos(l)))) avisos.push({ tipo: "mejora", seccion: "experiencia", texto: "Algunos logros empiezan con «encargado de…». Toca «Mejorar redacción» para empezar con un verbo de acción." });
    else if (logros.some((l) => /^[a-záéíóúñ]/.test(l))) avisos.push({ tipo: "mejora", seccion: "experiencia", texto: "Empieza cada logro con mayúscula." });
  }
  if (!cv.educacion.some((e) => e.titulo.trim())) avisos.push({ tipo: "mejora", seccion: "formacion", texto: "Agrega tu formación (bachiller, técnico o carrera)." });
  const hab = cv.habilidades.split(",").map((h) => h.trim()).filter(Boolean);
  if (hab.length < 4) avisos.push({ tipo: "mejora", seccion: "habilidades", texto: "Agrega al menos 4 habilidades que tengan que ver con el puesto." });
  if (hab.length > 14) avisos.push({ tipo: "mejora", seccion: "habilidades", texto: "Tienes muchas habilidades. Deja las 8 a 12 más importantes." });
  if (!cv.idiomas.trim()) avisos.push({ tipo: "mejora", seccion: "habilidades", texto: "Pon tus idiomas, aunque sea solo español." });

  // Lo que está bien también se dice.
  if (logros.some((l) => /\d/.test(l) && !/\[/.test(l))) avisos.push({ tipo: "bien", seccion: "experiencia", texto: "Tus logros tienen números. Muy bien." });
  if (r && !cortada && r.length <= 450 && r.length > 60) avisos.push({ tipo: "bien", seccion: "perfil", texto: "Tu perfil tiene buen largo." });
  if (hab.length >= 4 && hab.length <= 14) avisos.push({ tipo: "bien", seccion: "habilidades", texto: "Buena cantidad de habilidades." });

  const errores = avisos.filter((a) => a.tipo === "error").length, mejoras = avisos.filter((a) => a.tipo === "mejora").length;
  return { puntos: Math.max(0, Math.min(100, 100 - errores * 15 - mejoras * 7)), avisos };
}

/* ───────── Carta de presentación ───────── */

export function carta(cv: CV, puesto: string, empresa: string): string {
  const exp = cv.experiencia.find((e) => e.puesto.trim());
  const logro = exp ? lineasLogros(exp.logros).find((l) => !/\[/.test(l)) : undefined;
  const hab = cv.habilidades.split(",").map((h) => h.trim()).filter(Boolean).slice(0, 3);
  const nombre = cv.nombre.trim() || "[Tu nombre]";
  const destino = empresa.trim() ? `del equipo de ${empresa.trim()}` : "de su equipo";
  const p = [
    `${cv.ciudad.trim() || "Santo Domingo"}, ${new Date().toLocaleDateString("es-DO", { day: "numeric", month: "long", year: "numeric" })}`,
    "",
    `Señores de ${empresa.trim() || "[nombre de la empresa]"}:`,
    "",
    `Les escribo para presentar mi interés en la vacante de ${puesto.trim() || cv.puesto.trim() || "[puesto]"}. Me gustaría formar parte ${destino}.`,
    "",
    exp ? `${exp.hasta.trim() ? "Trabajé" : "Actualmente trabajo"} como ${exp.puesto.trim()}${exp.empresa.trim() ? ` en ${exp.empresa.trim()}` : ""}${logro ? `, donde ${logro.charAt(0).toLowerCase()}${logro.slice(1).replace(/\.$/, "")}` : ""}.` : "Aunque estoy empezando mi vida laboral, tengo muchas ganas de aprender y aportar desde el primer día.",
    "",
    hab.length ? `Entre mis fortalezas están: ${hab.map((h) => (/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(h) ? h.charAt(0).toLowerCase() + h.slice(1) : h)).join(", ")}.` : "",
    "",
    "Adjunto mi currículum. Quedo disponible para una entrevista en el horario que les convenga.",
    "",
    "Atentamente,",
    "",
    nombre,
    [cv.telefono.trim(), cv.correo.trim()].filter(Boolean).join(" · "),
  ];
  return p.filter((x, i, a) => !(x === "" && a[i - 1] === "")).join("\n");
}
