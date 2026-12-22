/**
 * Guías de entrevista por competencias para las empresas (22 dic 2026).
 * Preguntas sobre hechos que ya pasaron («cuéntame de una vez que…»): dicen más del trabajo que las opiniones o los «¿qué harías si…?».
 * Todas las personas del mismo puesto reciben las mismas preguntas y la misma escala, para comparar de manera justa.
 */
export type Pregunta = { c: string; p: string; bien: string; ojo: string };
export type Guia = { id: string; nombre: string; preguntas: Pregunta[] };

export const ESCALA = ["No lo mostró", "Poco", "Suficiente", "Bien", "Muy bien, con ejemplos"] as const;

const q = (c: string, p: string, bien: string, ojo: string): Pregunta => ({ c, p, bien, ojo });

/** Van al final de todas las guías. */
const COMUNES: Pregunta[] = [
  q("Responsabilidad", "Háblame de un día en que se te complicó llegar o cumplir con algo del trabajo. ¿Qué hiciste?", "Avisó con tiempo y buscó cómo resolver.", "Culpa siempre a otros o le parece normal no avisar."),
  q("Motivación", "¿Qué te llamó la atención de este puesto y qué buscas en tu próximo trabajo?", "Leyó la vacante y lo que busca se parece a lo que ofrecen.", "No recuerda el puesto o busca algo que aquí no va a encontrar."),
];

const G: { id: string; nombre: string; si: RegExp; preguntas: Pregunta[] }[] = [
  { id: "liderazgo", nombre: "Supervisión y liderazgo", si: /gerent|supervis|encargad|jefe|jefa|lider|coordinador|coordinator|director|subgerent|capataz|manager|\bleader\b|\bhead\b/, preguntas: [
    q("Manejo de equipo", "Cuéntame de alguien de tu equipo que no estaba rindiendo. ¿Qué hiciste y cómo terminó?", "Habló a solas, puso metas claras y dio seguimiento.", "Pasó directo al regaño o esperó a que otro lo resolviera."),
    q("Organización", "Descríbeme un día con todo encima: ¿cómo decidiste qué iba primero?", "Explica un criterio y qué delegó.", "Hace todo por su cuenta o no recuerda ningún caso."),
    q("Decisiones difíciles", "¿Cuál ha sido la decisión más difícil que tomaste con tu equipo y por qué?", "Cuenta las opciones que tenía y asume el resultado.", "Evita responder o la decisión la tomó otra persona."),
    q("Resultados", "¿Qué número de tu área mejoró mientras estuviste a cargo? ¿Cómo lo lograste?", "Da un dato y dice qué cambió para lograrlo.", "Habla en general, sin ningún dato."),
  ] },
  { id: "caja", nombre: "Caja y cobros", si: /cajer|cobr|recaudad/, preguntas: [
    q("Cuidado con el dinero", "Cuéntame de una vez que el cuadre no te dio. ¿Qué hiciste, paso a paso?", "Lo reportó de una vez y revisó con orden.", "Lo completó de su bolsillo sin decirlo o le resta importancia."),
    q("Trato en momentos de presión", "Había una fila larga y alguien se molestó. ¿Cómo lo manejaste?", "Mantuvo la calma y siguió atendiendo.", "Discutió con el cliente."),
    q("Seguir el procedimiento", "¿Qué pasos sigues al abrir y al cerrar una caja?", "Los dice en orden y explica para qué sirven.", "Se salta el conteo o la entrega."),
  ] },
  { id: "ventas", nombre: "Ventas", si: /vend|venta|comercial|ejecutiv.* cuenta|promotor|mercaderi|impulsador|merchandiser|negocios|\bsales\b|business development|telemarketing|televentas/, preguntas: [
    q("Escuchar al cliente", "Cuéntame de una venta de la que te sientas orgulloso u orgullosa. ¿Cómo supiste lo que la persona necesitaba?", "Hizo preguntas antes de ofrecer.", "Solo habla del producto o de insistir."),
    q("Manejo del no", "Háblame de un cliente que te dijo que no varias veces. ¿Qué hiciste?", "Entendió la razón y supo cuándo parar.", "Presionó o se rindió al primer no."),
    q("Metas", "¿Qué meta tenías en tu último trabajo y cuántas veces la cumpliste?", "Sabe el número y qué hizo cuando no llegó.", "No conocía su meta."),
  ] },
  { id: "seguridad", nombre: "Seguridad y vigilancia", si: /vigilant|guardia|porter|monitoreo|loss prevention|\bseguridad\b(?! (industrial|ocupacional|social|alimentaria|electronica|informatica|de la informacion|y salud|e higiene))/, preguntas: [
    q("Atención", "Cuéntame de una vez que notaste algo raro en tu turno. ¿Qué viste y qué hiciste?", "Da detalles y siguió el procedimiento.", "No recuerda ningún caso o actuó sin avisar."),
    q("Mantener la calma", "Háblame de alguien que llegó alterado o no quiso identificarse. ¿Cómo lo manejaste?", "Habló con respeto y pidió apoyo a tiempo.", "Lo llevó a lo personal o usó la fuerza primero."),
    q("Dejar constancia", "¿Cómo le entregabas el turno a la persona que venía después?", "Por escrito, con horas y nombres.", "De palabra, o no contaba lo que pasó."),
  ] },
  { id: "mercadeo", nombre: "Mercadeo, diseño y contenido", si: /mercadeo|marketing|disen|\bgrafic|contenido|community|creativ|fotograf|audiovisual|publicidad|redes sociales|medios digitales|media planner|social media|editor|comunicacion(es)?\b|relaciones publicas/, preguntas: [
    q("Resultados", "Cuéntame de una pieza o una campaña tuya que funcionó. ¿Cómo lo supiste?", "Da un número y explica por qué funcionó.", "Solo dice que quedó bonita o que gustó."),
    q("Entender lo que piden", "Háblame de un pedido que te llegó confuso. ¿Qué hiciste antes de empezar?", "Preguntó para quién era y para qué.", "Adivinó y tuvo que rehacerlo."),
    q("Recibir cambios", "¿Qué cambio te costó más aceptar en un trabajo tuyo? ¿Cómo terminó?", "Separa su gusto de lo que se necesitaba.", "Lo tomó a mal o dice que nunca le cambian nada."),
  ] },
  { id: "servicio", nombre: "Servicio al cliente", si: /servicio al cliente|call ?center|contact ?center|recepcion|anfitri|soporte al cliente|atencion al|customer|\bguest\b|concierge|hostess|front desk/, preguntas: [
    q("Empatía", "Cuéntame del cliente más difícil que atendiste. ¿Qué le dijiste?", "Reconoce cómo se sentía la persona y resolvió.", "Se burla o se queda en lo mal que lo trataron."),
    q("Comunicación", "Explícame, como si yo no supiera nada, algo que hacías en tu último trabajo.", "Es claro, en orden y revisa si se entendió.", "Usa palabras técnicas o se enreda."),
    q("Resolver", "Háblame de un problema que no estaba en el manual. ¿Cómo lo resolviste?", "Buscó ayuda o propuso algo dentro de las reglas.", "Prometió lo que no podía cumplir."),
  ] },
  { id: "legal", nombre: "Legal y cumplimiento", si: /abogad|paralegal|\blegal|juridic|notari|cumplimiento|compliance/, preguntas: [
    q("Criterio", "Cuéntame de un contrato o un caso en que viste un riesgo que otros no habían notado.", "Explica el riesgo y lo que propuso.", "Habla de la ley en general, sin un caso."),
    q("Plazos", "¿Cómo controlas los vencimientos? Háblame de uno que estuvo a punto de pasarse.", "Tiene un sistema y no depende de la memoria.", "Lo resolvía a última hora."),
    q("Confidencialidad", "Cuéntame de una vez que te pidieron información que no podías dar.", "La negó con respeto y explicó por qué.", "La dio para evitar un problema."),
  ] },
  { id: "belleza", nombre: "Belleza y cuidado personal", si: /estilist|manicur|pedicur|barber|belleza|\bspa\b|masaj|cosmet|maquill|lavacabeza|peluquer|colorista|lashista|pestanas/, preguntas: [
    q("Escuchar al cliente", "Cuéntame de alguien que pidió algo que no le convenía. ¿Qué le dijiste?", "Lo explicó con respeto y ofreció otra opción.", "Lo hizo sin avisar o impuso su gusto."),
    q("Higiene", "¿Cómo preparas tu puesto entre un cliente y otro?", "Desinfecta y cambia lo que es de un solo uso.", "No menciona la limpieza."),
    q("Manejo de las citas", "Háblame de un día en que te atrasaste. ¿Qué hiciste con quienes esperaban?", "Avisó, se disculpó y reacomodó.", "Los dejó esperando sin decir nada."),
  ] },
  { id: "conduccion", nombre: "Conducción y reparto", si: /chofer|conductor|mensajer|delivery|repart|motoriz/, preguntas: [
    q("Conducción segura", "Cuéntame de un susto en la calle mientras trabajabas. ¿Qué pasó y qué cambiaste después?", "Asume su parte y dice qué aprendió.", "Le parece normal correr o usar el celular."),
    q("Cuidado del vehículo y la carga", "¿Qué revisas antes de salir y qué haces si algo está mal?", "Nombra gomas, frenos, aceite y documentos, y avisa.", "Sale igual, aunque algo falle."),
    q("Organizar la ruta", "¿Cómo te organizas cuando tienes muchas entregas el mismo día?", "Arma un orden y avisa si se va a atrasar.", "Va sobre la marcha y sin avisar."),
  ] },
  { id: "hoteleria", nombre: "Cocina, hotel y limpieza", si: /cocin|chef|camarer|camarist|mesero|bartender|hotel|limpieza|conserje|housek|houseman|steward|panader|barista|repost|pantrist|lavador|lavander|de llaves|pasiller|restaurant|areas publicas|capitan|utility|bellboy|botones|\bcook\b|pasteler|pizzer|parrill|cantiner|baker|domestic/, preguntas: [
    q("Higiene y orden", "¿Qué pasos sigues para dejar tu área lista antes de empezar y al terminar?", "Los dice en orden y explica por qué importan.", "Espera a que se lo pidan."),
    q("Trabajo con prisa", "Cuéntame de un servicio en que se llenó todo a la vez. ¿Qué hiciste?", "Se comunicó y mantuvo la calidad.", "Se saltó pasos o discutió."),
    q("Trato al cliente", "Un cliente devolvió algo o se quejó. ¿Cómo respondiste?", "Pidió disculpas y lo resolvió rápido.", "Lo tomó como algo personal."),
  ] },
  { id: "almacen", nombre: "Almacén y producción", si: /almacen|bodega|inventari|producc|operari|empac|montacarg|picking|despach|zona franca|costur|maquin|ensambl|manufactur|warehouse|material handler|carnicer|surtidor|gondol|receptor de/, preguntas: [
    q("Atención al detalle", "Cuéntame de un error de inventario o de producción que encontraste. ¿Cómo lo notaste?", "Explica qué revisa para darse cuenta.", "Dice que nunca hay errores."),
    q("Seguridad", "Háblame de una vez que viste algo peligroso en el trabajo. ¿Qué hiciste?", "Paró, avisó y usa su equipo de protección.", "Siguió porque había prisa."),
    q("Trabajo en equipo", "¿Cómo se reparten el trabajo cuando llega un camión o hay mucha carga?", "Coordina y ayuda aunque no le toque.", "Solo habla de su parte."),
  ] },
  { id: "contabilidad", nombre: "Contabilidad y finanzas", si: /contab|contador|cuentas por|finanz|auditor|tesorer|nomina|impuest|facturac/, preguntas: [
    q("Precisión", "Cuéntame de una diferencia que te costó encontrar. ¿Cómo la buscaste?", "Tiene un método y deja constancia.", "La ajustó para que cuadrara."),
    q("Fechas límite", "¿Cómo te organizas para un cierre de mes o una declaración de la DGII?", "Trabaja hacia atrás desde la fecha y revisa antes.", "Lo deja para el último día."),
    q("Integridad", "¿Alguna vez te pidieron registrar algo que no te parecía correcto? ¿Qué hiciste?", "Pidió el soporte y lo habló con quien correspondía.", "Lo hizo sin preguntar."),
  ] },
  { id: "tecnologia", nombre: "Tecnología", si: /desarrollad|programad|software|sistemas|soporte tecnico|\bredes\b|\bdatos\b|\bdata\b|devops|ciber|informatic|\bti\b|\bit\b|\bweb\b|\bqa\b|developer|cloud|full ?stack|help ?desk/, preguntas: [
    q("Resolver problemas", "Cuéntame del problema técnico más difícil que resolviste. ¿Cómo llegaste a la causa?", "Explica cómo fue descartando opciones.", "Lo resolvió por suerte o no sabe por qué funcionó."),
    q("Explicar lo técnico", "¿Cómo le explicarías ese problema a alguien de otra área?", "Usa ejemplos sencillos.", "Se molesta o no puede simplificar."),
    q("Aprender", "¿Qué aprendiste por tu cuenta este año y dónde lo usaste?", "Da un ejemplo reciente y aplicado.", "Hace años que no aprende algo nuevo."),
  ] },
  { id: "salud", nombre: "Salud", si: /enfermer|medic|doctor|clinic|farmac|bioanal|laborator|odontol|paramedic|cuidador|salud|psicolog|terap|nutricion|ginecolog|pediatr|cardiolog|endocrinolog|dermatolog|nutriolog|psiquiatr|camiller|flebotom|veterinari|nurse/, preguntas: [
    q("Trato al paciente", "Háblame de un paciente con miedo o molesto. ¿Cómo lo trataste?", "Escucha, explica y cuida la privacidad.", "Habla del paciente con burla o con datos de más."),
    q("Seguir el protocolo", "Cuéntame de una vez que notaste un error antes de que afectara a alguien.", "Lo reportó y corrigió el proceso.", "Lo ocultó o buscó culpables."),
    q("Trabajar bajo presión", "Describe el turno más fuerte que has tenido. ¿Cómo decidiste a quién atender primero?", "Usa un criterio clínico y pide apoyo.", "Se paraliza o lo hace todo sin avisar."),
  ] },
  { id: "tecnico", nombre: "Mantenimiento y oficios técnicos", si: /tecnic|mantenim|electric|mecanic|refriger|plomer|instalador|soldad|carpinter|albanil|pintor|ebanist|herrer|gomer|vidrier|cristaler|montador|jardiner|piscin|handyman|maintenance|technician/, preguntas: [
    q("Diagnóstico", "Cuéntame de una avería que nadie encontraba. ¿Cómo diste con ella?", "Va de lo simple a lo complejo y lo explica.", "Cambia piezas hasta que funcione."),
    q("Seguridad", "¿Qué haces antes de tocar un equipo con corriente, gas o piezas en movimiento?", "Corta, verifica y usa protección.", "Confía en que ya sabe."),
    q("Dejar constancia", "¿Cómo le explicas al cliente o a tu jefe lo que hiciste y lo que falta?", "Deja por escrito y recomienda prevención.", "Se va sin explicar."),
  ] },
  { id: "educacion", nombre: "Educación", si: /profesor|maestr|docente|educador|tutor|facilitador|orientador|instructor|teacher|trainer|capacitador/, preguntas: [
    q("Explicar", "Cuéntame de un tema que tus alumnos no entendían. ¿Qué cambiaste?", "Probó otra forma y comprobó que aprendieran.", "Repitió lo mismo."),
    q("Manejo del grupo", "Háblame de un conflicto en el aula. ¿Cómo lo manejaste?", "Calma, límites claros y seguimiento con la familia.", "Gritó, castigó o lo dejó pasar."),
    q("Atender diferencias", "¿Cómo ayudaste a un alumno que aprendía a otro ritmo?", "Adaptó la actividad sin señalarlo.", "Espera que todos vayan igual."),
  ] },
  { id: "rrhh", nombre: "Gestión Humana", si: /recursos humanos|gestion humana|reclut|talento|rrhh|seleccion de personal|compensacion|beneficios|relaciones laborales|human resources|recruiter/, preguntas: [
    q("Confidencialidad", "Cuéntame de una información delicada que manejaste. ¿Cómo la cuidaste?", "Compartió solo lo necesario con quien debía.", "Da nombres o detalles en la entrevista."),
    q("Criterio al seleccionar", "Háblame de una contratación que no salió bien. ¿Qué cambiarías?", "Revisa su proceso, no solo a la persona.", "Le echa la culpa al candidato."),
    q("Escuchar a la gente", "Un empleado llegó molesto con una decisión de la empresa. ¿Qué hiciste?", "Escuchó, explicó y dio seguimiento.", "Defendió la decisión sin escuchar."),
  ] },
  { id: "administracion", nombre: "Administración", si: /administra|secretari|oficin|digitador|archivo|compras|comprador|\bbuyer\b|assistant/, preguntas: [
    q("Organización", "Cuéntame cómo llevas tus pendientes cuando varias personas te piden cosas a la vez.", "Tiene un sistema y confirma prioridades.", "Lo lleva todo en la memoria."),
    q("Atención al detalle", "Háblame de un error que atrapaste antes de que saliera un documento.", "Revisa con una lista o pide otra mirada.", "Dice que no se equivoca."),
    q("Manejo de herramientas", "¿Qué has hecho en Excel o en tu sistema que le ahorró tiempo a alguien?", "Da un ejemplo concreto.", "Solo menciona que lo sabe usar."),
  ] },
  { id: "ingenieria", nombre: "Ingeniería, calidad y proyectos", si: /ingenier|engineer|calidad|quality|proyecto|arquitect|inspector|residente|planificacion|procesos|mejora continua|topograf|seguridad (industrial|ocupacional|y salud|alimentaria)/, preguntas: [
    q("Buscar la causa", "Cuéntame de una falla o un retraso serio en una obra, una planta o un proyecto. ¿Cómo diste con la causa?", "La buscó con datos y dice qué cambió después.", "Arregló lo que se veía y no sabe si volvió a pasar."),
    q("Planificación", "Háblame de un proyecto que entregaste. ¿Qué fecha y qué presupuesto tenías, y cómo terminó?", "Da cifras y explica los ajustes que hizo.", "No conoce los números."),
    q("Cumplir la norma", "Cuéntame de una vez que detuviste algo porque no cumplía. ¿Qué pasó?", "Explicó por qué y lo dejó por escrito.", "Lo dejó pasar por la presión."),
  ] },
  { id: "analisis", nombre: "Análisis y gestión", si: /analista|analyst|analisis|riesgo|credito|presupuesto|costos|banca|financier|\bbusiness\b|gestor|consultor|consultant/, preguntas: [
    q("Análisis", "Cuéntame de un informe tuyo que cambió una decisión. ¿Qué encontraste?", "Dice de dónde salió el dato y qué se decidió.", "Solo llenaba un formato."),
    q("Precisión", "Háblame de un error que encontraste en tus números o en los de otra persona. ¿Qué hiciste?", "Lo corrigió, avisó y puso un control.", "Dice que nunca pasa o se lo calló."),
    q("Explicar con claridad", "¿Cómo le explicaste algo complicado a alguien que no era de tu área?", "Usó un ejemplo y comprobó que se entendió.", "Responde con palabras técnicas."),
  ] },
];

/** Palabras que por sí solas dicen poco («auxiliar», «agente»): solo cuentan si ninguna familia de arriba reconoció el puesto. */
const SUELTAS: [RegExp, string][] = [
  [/ayudante|operador|operator|obrero|estibador|cargador/, "almacen"],
  [/representante|agente|\bagent\b|asesor|ejecutiv|\bservice\b|support/, "servicio"],
  [/asistente|auxiliar|pasante|pasantia/, "administracion"],
  [/oficial|especialista|specialist|officer/, "analisis"],
];

const GENERAL: Pregunta[] = [
  q("Experiencia", "Cuéntame qué hacías en un día normal en tu último trabajo.", "Describe tareas parecidas a las de este puesto.", "Todo es muy general."),
  q("Resolver problemas", "Háblame de un problema que se presentó y cómo lo resolviste.", "Cuenta qué hizo y cómo terminó.", "Esperó a que otro lo resolviera."),
  q("Trabajo en equipo", "Cuéntame de un desacuerdo con un compañero. ¿Cómo terminó?", "Lo habló y buscaron un acuerdo.", "Solo habla de lo que hizo mal el otro."),
];

const plano = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const NOMBRE_GENERAL = "Cualquier puesto";
export const NOMBRES_GUIAS = [...G.map((x) => x.nombre).sort((a, b) => a.localeCompare(b, "es")), NOMBRE_GENERAL];

/** La guía que le toca a un puesto, según su título, o la que la empresa escogió por su nombre. */
export function guiaPara(titulo: string, escogida?: string): Guia {
  const t = plano(titulo).replace(/account manager/g, "ejecutivo de cuenta").replace(/community manager/g, "community");
  const g = escogida && NOMBRES_GUIAS.includes(escogida) ? G.find((x) => x.nombre === escogida) : G.find((x) => x.si.test(t)) ?? G.find((x) => x.id === SUELTAS.find(([si]) => si.test(t))?.[1]);
  return { id: g?.id ?? "general", nombre: g?.nombre ?? NOMBRE_GENERAL, preguntas: [...(g?.preguntas ?? GENERAL), ...COMUNES] };
}

/** Lo que no dice si alguien hará bien el trabajo y puede discriminar. */
export const NO_PREGUNTES = "Edad, estado civil, hijos o embarazo, religión, política, salud ni orientación sexual. No dicen si hará bien el trabajo y pueden ser discriminación.";

export const mediaDe = (r: { n: number }[]) => { const xs = r.filter((x) => x.n > 0); return xs.length ? Math.round((xs.reduce((a, b) => a + b.n, 0) / xs.length) * 10) / 10 : 0; };
export const nota1 = (n: number) => n.toLocaleString("es-DO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
