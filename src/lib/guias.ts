/**
 * Centro de consejos para candidatos (página /recursos).
 * Escrito desde Gestión Humana y la psicología del trabajo, pensado para el mercado laboral dominicano.
 * Reglas de redacción: directo, sin relleno, sin cifras sin fuente. Las fuentes están en FUENTES (formato APA).
 */
export type Etapa = "cv" | "aplicar" | "entrevista" | "oferta" | "primer" | "salida";

export const ETAPAS: { id: Etapa; t: string; d: string }[] = [
  { id: "cv", t: "Armando mi CV", d: "Que lo lean y te llamen" },
  { id: "aplicar", t: "Aplicando", d: "Filtros, llamadas y seguimiento" },
  { id: "entrevista", t: "Tengo entrevista", d: "Pruebas, preguntas y salario" },
  { id: "oferta", t: "Me hicieron una oferta", d: "Revisa antes de firmar" },
  { id: "primer", t: "Primer empleo", d: "Sin experiencia también se puede" },
  { id: "salida", t: "Salí de mi trabajo", d: "Lo que te toca y cómo seguir" },
];

export type Guia = {
  id: string;
  etapa: Etapa;
  titulo: string;
  resumen: string;
  minutos: number;
  pasos: string[];
  /** Lo que ve quien selecciona: la explicación desde reclutamiento o psicología. */
  mirada?: string;
  ejemplo?: { titulo: string; texto: string };
  error: string;
  accion?: { t: string; to: string; hash?: string; search?: Record<string, string> };
};

export const GUIAS: Guia[] = [
  /* ───────── CV ───────── */
  {
    id: "cv-una-pagina", etapa: "cv", minutos: 3,
    titulo: "Tu CV en una página que se entiende en segundos",
    resumen: "La primera lectura es rápida. Lo que no se ve arriba casi no existe.",
    pasos: [
      "Arriba: nombre, teléfono, correo, provincia y el puesto que buscas. Nada más.",
      "Un perfil de 2 o 3 líneas: qué sabes hacer, en qué área y qué puesto buscas.",
      "Experiencia de la más reciente a la más vieja. Por cada puesto, 2 o 3 logros, no la lista de tareas.",
      "Estudios y cursos: INFOTEP, diplomados y cursos en línea también cuentan.",
      "Guárdalo en PDF con tu nombre. El Word se desordena en otros equipos.",
    ],
    mirada: "Quien revisa CVs hace primero una pasada rápida buscando tres cosas: qué puesto buscas, dónde trabajaste último y si cumples lo indispensable. Un estudio que siguió la mirada de reclutadores midió unos 7 segundos en esa primera pasada (Ladders, 2018). Por eso el orden pesa tanto como el contenido.",
    ejemplo: { titulo: "Tarea vs. logro", texto: "En vez de: «Encargada de caja».\nMejor: «Cuadré caja sin faltantes durante 14 meses y entrené a 3 cajeras nuevas»." },
    error: "Poner foto, edad, estado civil, religión o cédula. No hacen falta para aplicar y abren la puerta a sesgos que no tienen que ver con tu trabajo.",
    accion: { t: "Hacer mi CV gratis", to: "/cv" },
  },
  {
    id: "cv-a-la-medida", etapa: "cv", minutos: 3,
    titulo: "Adapta tu CV a cada vacante sin rehacerlo",
    resumen: "Diez minutos de ajuste valen más que cien envíos iguales.",
    pasos: [
      "Copia los requisitos indispensables de la vacante y márcalos en tu CV. ¿Se ven en la primera mitad de la hoja?",
      "Usa las mismas palabras de la vacante cuando describan lo que de verdad hiciste. Si dice «manejo de inventario», no escribas «control de mercancía».",
      "Sube arriba la experiencia o el curso que más se parece al puesto.",
      "Ajusta las dos líneas del perfil al puesto: no es lo mismo aplicar a cajera que a auxiliar de almacén.",
      "Guarda una versión por tipo de puesto para no empezar de cero cada vez.",
    ],
    mirada: "Cuando una vacante recibe cientos de aplicaciones, el primer filtro casi siempre es por requisitos indispensables, hecho por una persona con prisa o por un programa que busca palabras. En ambos casos gana el CV que dice lo que la vacante pide con sus mismas palabras, sin inventar nada.",
    error: "Copiar y pegar la descripción de la vacante en tu CV. Se nota, y en la entrevista te van a preguntar por cada cosa que pusiste.",
    accion: { t: "Comparar mi CV con una vacante", to: "/cv" },
  },
  {
    id: "cv-por-correo", etapa: "cv", minutos: 2,
    titulo: "Cómo enviar tu CV por correo",
    resumen: "Un correo vacío con un adjunto casi nunca se abre.",
    pasos: [
      "Asunto: el puesto y tu nombre. Así lo encuentran entre cientos.",
      "Cuerpo de 3 o 4 líneas: a qué aplicas, por qué encajas y tu disponibilidad.",
      "Nombra el archivo «CV-Nombre-Apellido.pdf», nunca «CV final final.pdf».",
      "Usa un correo serio: nombre.apellido@…",
      "Si la vacante pide algo en el asunto (un código, el nombre del puesto), cópialo igual. Es la primera prueba de que lees instrucciones.",
    ],
    mirada: "Muchos departamentos de Gestión Humana en RD reciben los CVs en un solo buzón para varias vacantes a la vez. Si el asunto no dice el puesto, tu correo puede quedar en la carpeta equivocada o no aparecer cuando buscan.",
    ejemplo: { titulo: "Correo listo para copiar", texto: "Asunto: Auxiliar de Almacén – María Pérez\n\nBuenos días:\n\nLe escribo para aplicar a la vacante de Auxiliar de Almacén. Tengo 2 años manejando inventario y despacho en una distribuidora, y disponibilidad inmediata en Santo Domingo Este.\n\nAdjunto mi CV. Quedo atenta a su respuesta.\n\nMaría Pérez · 809-000-0000" },
    error: "Mandar el mismo correo genérico a todas las empresas sin cambiar el nombre del puesto.",
    accion: { t: "Ver vacantes", to: "/vacantes" },
  },
  {
    id: "linkedin-que-te-encuentren", etapa: "cv", minutos: 3,
    titulo: "LinkedIn: que te encuentren quienes reclutan",
    resumen: "Tu perfil también es un CV, pero funciona como un buscador.",
    pasos: [
      "Titular con el puesto que haces o buscas y 2 o 3 habilidades: «Analista de nómina | Excel | Santo Domingo».",
      "Ubicación real (ciudad y República Dominicana). Quien recluta filtra por ubicación.",
      "Foto clara de frente, con buena luz. No hace falta estudio, sí que se te vea la cara.",
      "En «Acerca de», 4 o 5 líneas: qué haces, en qué eres bueno y qué buscas.",
      "Activa «Open to Work» visible solo para reclutadores si no quieres que tu empresa actual lo vea.",
    ],
    mirada: "En LinkedIn quien recluta escribe el nombre del puesto y la ciudad, y revisa los resultados de arriba. Un titular como «Profesional proactiva en busca de nuevos retos» no coincide con ninguna búsqueda. Uno con el puesto sí.",
    error: "Tener un perfil distinto a tu CV: fechas, cargos o empresas que no coinciden generan dudas.",
  },

  /* ───────── APLICAR ───────── */
  {
    id: "aplicar-con-metodo", etapa: "aplicar", minutos: 2,
    titulo: "Aplica con método, no al azar",
    resumen: "Cinco aplicaciones bien hechas valen más que cincuenta a ciegas.",
    pasos: [
      "Ponte una meta semanal que dependa de ti: por ejemplo, 5 aplicaciones adaptadas, no «conseguir trabajo esta semana».",
      "Aplica si cumples los requisitos indispensables y buena parte de los deseables. No esperes cumplir el 100 %.",
      "Anota cada una: empresa, puesto, fecha y por dónde aplicaste. Te van a llamar sin decirte cuál es.",
      "A los 7 días hábiles sin respuesta, escribe una sola vez para dar seguimiento.",
      "Activa una alerta: las vacantes nuevas reciben más atención los primeros días.",
    ],
    mirada: "Un informe interno de una empresa tecnológica, citado por Harvard Business Review, encontró que muchas personas no aplican si no cumplen todos los requisitos (Mohr, 2014). Del lado de quien selecciona, la lista de requisitos suele ser un perfil ideal, no un muro. Lo que no se negocia son los indispensables.",
    ejemplo: { titulo: "Mensaje de seguimiento", texto: "Buenas tardes. El día 3 apliqué a la vacante de Recepcionista y quería saber si el proceso sigue abierto. Sigo muy interesada. Gracias por su tiempo." },
    error: "Escribir todos los días para preguntar. Una vez es interés; más de dos es presión.",
    accion: { t: "Crear una alerta de empleo", to: "/recursos", hash: "alerta" },
  },
  {
    id: "llamada-filtro", etapa: "aplicar", minutos: 2,
    titulo: "La llamada de filtro: 5 minutos que deciden si sigues",
    resumen: "Antes de la entrevista casi siempre llega una llamada corta. Llévala preparada.",
    pasos: [
      "Contesta los números desconocidos con tu nombre: «Buenas, habla María Pérez».",
      "Si no puedes hablar, dilo y propón una hora concreta para devolver la llamada.",
      "Ten a mano la lista de las vacantes a las que aplicaste.",
      "Ten listo tu rango de salario, tu disponibilidad y cómo llegarías al lugar de trabajo.",
      "Al final, confirma la fecha, la hora, la dirección y a quién preguntar.",
    ],
    mirada: "En esa llamada Gestión Humana confirma cuatro cosas: que de verdad te interesa, que tu salario esperado entra en el presupuesto, que puedes llegar al lugar y que tienes el horario disponible. Si una de las cuatro no cuadra, el proceso se detiene ahí. Responder con honestidad te ahorra tiempo a ti también.",
    ejemplo: { titulo: "Si te agarra en mal momento", texto: "Muchas gracias por llamar. Ahora mismo estoy en el transporte y no le puedo atender bien. ¿Le puedo devolver la llamada a las 2:00 de la tarde a este mismo número?" },
    error: "Contestar «¿Cuál vacante?» con tono de fastidio. Para quien llama, esa es tu primera entrevista.",
  },
  {
    id: "referencias", etapa: "aplicar", minutos: 2,
    titulo: "Referencias laborales: elígelas y avísales",
    resumen: "Una buena referencia confirma lo que dijiste. Una mala, o una que no contesta, frena el proceso.",
    pasos: [
      "Elige 2 o 3 personas que te supervisaron o trabajaron contigo de cerca. Familiares no.",
      "Pídeles permiso antes de ponerlas y confirma su número y su cargo actual.",
      "Cuando estés en proceso, avísales: qué empresa podría llamar y para qué puesto.",
      "Recuérdales uno o dos logros tuyos que tengan que ver con ese puesto.",
    ],
    mirada: "En RD es muy común que Gestión Humana llame a las referencias antes de hacer la oferta. No buscan elogios: buscan coherencia entre lo que contaste en la entrevista y lo que dice quien te conoce trabajando.",
    error: "Poner a alguien que no sabe que lo pusiste, o un número que ya no funciona.",
  },
  {
    id: "oferta-falsa", etapa: "aplicar", minutos: 2,
    titulo: "Cómo saber si una oferta es falsa",
    resumen: "Si te piden dinero, no es un empleo.",
    pasos: [
      "Ninguna empresa seria cobra por la entrevista, el uniforme, el curso ni la «inscripción».",
      "Nunca compartas el código que te llega por SMS o WhatsApp.",
      "Busca la empresa en internet y llama a su número oficial, no al que te escribió.",
      "Desconfía de sueldos muy altos sin experiencia y de la prisa («solo hoy», «últimos cupos»).",
    ],
    mirada: "Las estafas de empleo funcionan porque juegan con la urgencia y la esperanza de quien necesita trabajo. La prisa es una técnica: cuando sientes que tienes que decidir ya, es justo cuando más hay que frenar y verificar.",
    error: "Ir sola o solo a una «entrevista» en una casa o lugar apartado. Avisa siempre a alguien.",
    accion: { t: "Verificar una oferta", to: "/herramientas/verificar-oferta" },
  },
  {
    id: "cuando-no-responden", etapa: "aplicar", minutos: 2,
    titulo: "Cuando no te responden (o te dicen que no)",
    resumen: "El silencio de una empresa no es una opinión sobre ti.",
    pasos: [
      "Recuerda los motivos más comunes: la vacante se cubrió por dentro, la congelaron o llegaron cientos de CVs.",
      "Mide lo que depende de ti: cuántas aplicaciones adaptadas enviaste, no cuántas respuestas recibiste.",
      "Si llegaste a entrevista y te dijeron que no, pregunta con respeto qué podrías mejorar.",
      "Cada 2 semanas revisa: ¿me llaman pero no paso de la entrevista? ¿O no me llaman? Son problemas distintos.",
    ],
    mirada: "La investigación sobre el desempleo muestra que afecta el ánimo y la salud de forma medible (McKee-Ryan et al., 2005). No es debilidad: es una situación difícil. Separar tu valor del resultado de cada aplicación protege la energía que necesitas para seguir buscando.",
    error: "Dejar de aplicar después de tres rechazos seguidos. Con poca información, tres no es una muestra.",
  },

  /* ───────── ENTREVISTA ───────── */
  {
    id: "hablame-de-ti", etapa: "entrevista", minutos: 2,
    titulo: "«Háblame de ti» en un minuto",
    resumen: "La primera pregunta casi siempre es esta. Llévala preparada.",
    pasos: [
      "Presente: qué haces hoy o qué estudiaste.",
      "Pasado: una experiencia o logro que tenga que ver con el puesto.",
      "Futuro: por qué te interesa esta empresa y este puesto.",
      "Practícala en voz alta hasta que dure menos de un minuto.",
    ],
    mirada: "Con esta pregunta no buscan tu biografía. Miran si sabes resumir, si conoces tu propio perfil y si tu historia conecta con el puesto. También es la que más pesa en la primera impresión, que después tiñe el resto de la entrevista.",
    ejemplo: { titulo: "Respuesta modelo", texto: "Soy técnica en contabilidad y llevo dos años como auxiliar en una ferretería, donde me encargo de la facturación y del cuadre diario. Allí bajé los errores de facturación con un control en Excel. Me interesa este puesto porque quiero crecer en el área contable de una empresa más grande." },
    error: "Contar tu vida desde la escuela o hablar de temas personales y familiares.",
    accion: { t: "Prepararme para la entrevista", to: "/entrevista" },
  },
  {
    id: "responder-con-ejemplos", etapa: "entrevista", minutos: 2,
    titulo: "Responde con ejemplos, no con adjetivos",
    resumen: "«Soy responsable» lo dice todo el mundo. Demuéstralo.",
    pasos: [
      "Qué pasó: dónde estabas y cuál era la situación.",
      "Qué te tocaba: tu responsabilidad.",
      "Qué hiciste tú, en primera persona.",
      "Qué lograste: cómo terminó, con un número si lo tienes.",
      "Prepara 3 historias: un problema que resolviste, un trabajo en equipo y un error que corregiste.",
    ],
    mirada: "Las entrevistas estructuradas, con preguntas sobre situaciones reales, predicen mejor el desempeño que una conversación libre (Schmidt y Hunter, 1998). Por eso cada vez más empresas preguntan «cuéntame una vez que…». Quien responde con un caso concreto da información que se puede evaluar.",
    ejemplo: { titulo: "Ejemplo corto", texto: "Un cliente llegó molesto porque su pedido salió incompleto. Me tocaba atenderlo en mostrador. Revisé la factura, le completé el pedido ese mismo día y le avisé al almacén para que no se repitiera. El cliente siguió comprando y ese mes no hubo otra queja igual." },
    error: "Hablar mal de tu jefe o empresa anterior. Aunque tengas razón, resta.",
  },
  {
    id: "pruebas-psicometricas", etapa: "entrevista", minutos: 3,
    titulo: "Pruebas psicométricas: cómo llegar a ellas",
    resumen: "No son un examen de «loco o cuerdo». Miden cómo piensas y cómo trabajas.",
    pasos: [
      "Pregunta qué tipo de prueba es: de razonamiento, de conocimientos o de personalidad. Se preparan distinto.",
      "Razonamiento y conocimientos: duerme bien, lee las instrucciones completas y no te quedes trabado en una pregunta.",
      "Personalidad: responde como eres en el trabajo, no como crees que quieren. No hay respuestas buenas o malas.",
      "Si es en línea, busca un lugar sin interrupciones y con buena conexión antes de empezar.",
      "Si tienes una discapacidad o una condición que afecte cómo respondes, pide un ajuste antes de la prueba.",
    ],
    mirada: "Las pruebas de personalidad repiten la misma idea con preguntas diferentes para ver si respondes de forma consistente. Quien intenta adivinar «el perfil ideal» suele terminar con respuestas contradictorias, y eso sí llama la atención de quien interpreta los resultados.",
    error: "Buscar las respuestas en internet o pedirle a otra persona que la haga por ti. Los resultados se contrastan con la entrevista.",
  },
  {
    id: "cuanto-quieres-ganar", etapa: "entrevista", minutos: 2,
    titulo: "«¿Cuánto quieres ganar?»",
    resumen: "Llega con un rango pensado, no con una cifra improvisada.",
    pasos: [
      "Mira cuánto pagan vacantes parecidas en Enlace: muchas dicen el salario.",
      "Calcula tu neto: AFP, SFS e ISR se descuentan del bruto.",
      "Da un rango corto y realista, por ejemplo de RD$30,000 a RD$35,000, y di que está abierto según los beneficios.",
      "Antes de la entrevista, decide cuál es lo mínimo que aceptarías y no lo digas.",
    ],
    mirada: "La primera cifra que se dice en una negociación funciona como ancla: las ofertas tienden a moverse cerca de ella. Si dices un número muy bajo por miedo, es difícil subirlo después. Un rango con base en vacantes reales se defiende solo.",
    ejemplo: { titulo: "Cómo decirlo", texto: "Según lo que he visto para este puesto, estoy en un rango de RD$30,000 a RD$35,000 brutos. Estoy abierta a conversarlo según los beneficios." },
    error: "Decir «lo que ustedes me quieran pagar». Te deja sin margen.",
    accion: { t: "Calcular mi rango de salario", to: "/entrevista", hash: "salario" },
  },
  {
    id: "preguntas-al-final", etapa: "entrevista", minutos: 1,
    titulo: "Lo que tú debes preguntar al final",
    resumen: "Preguntar muestra interés. Quedarse callado no.",
    pasos: [
      "¿Cómo es un día normal en este puesto?",
      "¿Qué esperan que logre en los primeros tres meses?",
      "¿Qué hace que alguien tenga éxito en este equipo?",
      "¿Cuáles son los próximos pasos del proceso y cuándo podría saber de ustedes?",
    ],
    mirada: "Tus preguntas dicen en qué estás pensando. Si preguntas por el trabajo, muestras que ya te estás imaginando dentro del puesto. Además, las respuestas te ayudan a decidir si esa empresa es para ti.",
    error: "Preguntar primero por vacaciones y permisos. Déjalo para cuando haya oferta.",
  },
  {
    id: "entrevista-virtual", etapa: "entrevista", minutos: 1,
    titulo: "Entrevista por videollamada",
    resumen: "Lo técnico también cuenta.",
    pasos: [
      "Prueba el enlace, la cámara y el micrófono el día antes.",
      "Luz de frente (una ventana delante de ti, no detrás) y un fondo sencillo.",
      "Celular acostado y apoyado, a la altura de los ojos.",
      "Conéctate 5 minutos antes, con el CV abierto y algo para anotar.",
      "Si se va la luz o el internet, escribe enseguida al reclutador y ofrece seguir por llamada.",
    ],
    error: "Hacerla en la calle, en el transporte o con ruido de fondo.",
  },

  /* ───────── OFERTA ───────── */
  {
    id: "antes-de-firmar", etapa: "oferta", minutos: 3,
    titulo: "Antes de aceptar una oferta",
    resumen: "Confirma por escrito lo que te prometieron de palabra.",
    pasos: [
      "Pide la oferta o el contrato por escrito: puesto, salario bruto, horario y lugar de trabajo.",
      "Pregunta si el salario es bruto o neto y calcula cuánto te llega de verdad.",
      "Confirma que te inscriben en la TSS (salud y pensión) desde el primer día.",
      "Pregunta por los beneficios: seguro complementario, bonos, transporte, almuerzo, incentivos.",
      "Si tienes dos opciones, compáralas con calma, no solo por el sueldo.",
    ],
    mirada: "Después de un proceso largo es normal querer decir que sí enseguida. Pedir un día para revisar la oferta es una práctica profesional y ninguna empresa seria la retira por eso.",
    error: "Renunciar a tu trabajo actual antes de tener la oferta firmada.",
    accion: { t: "Comparar dos ofertas", to: "/herramientas/comparar-ofertas" },
  },
  {
    id: "primeros-tres-meses", etapa: "oferta", minutos: 2,
    titulo: "Tus primeros tres meses",
    resumen: "Conseguir el empleo es la mitad. Quedarse bien es la otra.",
    pasos: [
      "En la primera semana pregunta a tu supervisor qué espera de ti al mes y a los tres meses.",
      "A las 4 semanas pide una conversación corta: qué estás haciendo bien y qué ajustar.",
      "Aprende nombres, procesos y a quién se le pregunta cada cosa. Anótalo.",
      "Guarda tus logros desde el principio: te sirven para la evaluación y para tu próximo CV.",
    ],
    mirada: "Los primeros meses son de adaptación para ti y para la empresa. Preguntar no te hace ver débil; equivocarte en silencio sí cuesta. En el Código de Trabajo dominicano, el preaviso y la cesantía se cuentan a partir de los tres meses de trabajo, por eso muchas empresas usan ese tiempo como período de prueba.",
    error: "Esperar la evaluación para saber cómo vas. Pregunta antes.",
  },

  /* ───────── PRIMER EMPLEO ───────── */
  {
    id: "sin-experiencia", etapa: "primer", minutos: 2,
    titulo: "Sin experiencia: qué poner en tu CV",
    resumen: "Lo que hiciste fuera de un trabajo también es experiencia.",
    pasos: [
      "Proyectos de la escuela o la universidad, con lo que lograste.",
      "Voluntariado, iglesia, deporte, ferias o el negocio de la familia.",
      "Cursos cortos: INFOTEP, Excel, servicio al cliente, idiomas.",
      "Un perfil que diga qué te gusta hacer y qué puesto buscas.",
    ],
    mirada: "Para un primer empleo nadie espera años de experiencia. Lo que se mira es si eres responsable, si aprendes rápido y si sabes tratar con la gente. Eso se demuestra con ejemplos de cualquier parte de tu vida.",
    ejemplo: { titulo: "Perfil para primer empleo", texto: "Bachiller con curso de servicio al cliente en INFOTEP. Ayudé durante dos años en el colmado de mi familia atendiendo clientes y manejando caja. Busco mi primer empleo como cajera o vendedora." },
    error: "Dejar el CV casi vacío o decir «no tengo experiencia» en la primera línea.",
    accion: { t: "Hacer la Brújula del primer empleo", to: "/herramientas/brujula" },
  },
  {
    id: "lo-que-ya-sabes", etapa: "primer", minutos: 2,
    titulo: "Lo que ya sabes hacer y no estás contando",
    resumen: "Sirve para el primer empleo y para cambiar de área.",
    pasos: [
      "Haz una lista de lo que haces bien sin que te lo pidan: organizar, vender, explicar, calmar a alguien molesto.",
      "Para cada una, busca una situación real donde lo hiciste.",
      "Tradúcela al lenguaje del trabajo: «organizar la actividad del grupo» es coordinación; «convencer a los clientes del negocio» es ventas.",
      "Ponlas en tu perfil y llévalas como historias a la entrevista.",
    ],
    mirada: "Las competencias se pasan de un lugar a otro. Quien atendió un colmado sabe de servicio, caja e inventario; quien organizó un torneo sabe coordinar. Las empresas contratan esas habilidades, aunque no las encuentren con el mismo nombre.",
    error: "Pensar que si no fue un trabajo pagado, no cuenta.",
  },
  {
    id: "ajustes-razonables", etapa: "primer", minutos: 2,
    titulo: "Pedir ajustes para tu entrevista",
    resumen: "Si tienes una discapacidad o una neurodivergencia, pedir lo que necesitas es tu derecho.",
    pasos: [
      "Pídelo con tiempo, por escrito, cuando te confirmen la entrevista.",
      "Di lo que necesitas, no tu diagnóstico: acceso, intérprete, más tiempo, preguntas por escrito, un lugar con menos ruido.",
      "Si la empresa no responde o se niega, busca orientación en CONADIS.",
    ],
    mirada: "Un ajuste no te da ventaja: quita una barrera para que te evalúen por lo que sabes hacer. Para la empresa también es mejor, porque así ve tu desempeño real y no el efecto de la barrera.",
    ejemplo: { titulo: "Mensaje para el reclutador", texto: "Gracias por invitarme a la entrevista del jueves. Para participar en igualdad de condiciones necesito que el lugar tenga acceso para silla de ruedas. ¿Me pueden confirmar? Si no es posible, puedo hacerla por videollamada." },
    error: "No decir nada y llegar a un lugar donde no puedes entrar o participar bien.",
    accion: { t: "Ver Empleo para todos", to: "/empleo-para-todos" },
  },

  /* ───────── SALIDA ───────── */
  {
    id: "que-me-toca", etapa: "salida", minutos: 2,
    titulo: "Terminó tu trabajo: lo que te toca",
    resumen: "Según cómo terminó, te pueden corresponder prestaciones.",
    pasos: [
      "Si te despidieron sin causa (desahucio), te corresponden preaviso y cesantía, además de vacaciones y regalía proporcionales.",
      "Si renunciaste, igual te toca la regalía proporcional y las vacaciones pendientes.",
      "Pide por escrito la carta de terminación y tu liquidación detallada.",
      "Si no te pagan o no estás de acuerdo, el Ministerio de Trabajo orienta gratis.",
    ],
    error: "Firmar un recibo de «descargo» sin revisar los montos.",
    accion: { t: "Calcular mi liquidación", to: "/herramientas/liquidacion" },
  },
  {
    id: "volver-a-empezar", etapa: "salida", minutos: 1,
    titulo: "Cómo hablar de tu salida en una entrevista",
    resumen: "Corto, honesto y mirando hacia adelante.",
    pasos: [
      "Una o dos frases sobre por qué saliste, sin culpar a nadie.",
      "Lo que aprendiste allí.",
      "Por qué este nuevo puesto te interesa.",
    ],
    mirada: "Quien entrevista no busca un culpable. Busca saber si la situación se repetiría. Una respuesta corta y tranquila le dice que ya la procesaste y que vienes enfocado en lo que sigue.",
    ejemplo: { titulo: "Respuesta modelo", texto: "La empresa redujo personal en mi área y mi puesto se eliminó. Allí aprendí a manejar inventario y a coordinar despachos, y eso es justo lo que quiero seguir haciendo en una empresa como esta." },
    error: "Dar detalles de conflictos o hablar mal de la empresa anterior.",
  },
  {
    id: "tiempo-sin-trabajo", etapa: "salida", minutos: 2,
    titulo: "Un tiempo sin trabajar en tu CV",
    resumen: "Un espacio en blanco no te descalifica. Explicarlo mal, sí puede.",
    pasos: [
      "No lo escondas cambiando fechas. Las referencias y la TSS lo pueden mostrar.",
      "Ponle nombre en una línea: cuidado de un familiar, estudios, emprendimiento, salud, mudanza.",
      "Si hiciste algo en ese tiempo (cursos, trabajos por tu cuenta, voluntariado), inclúyelo.",
      "En la entrevista: una frase de qué pasó y otra de por qué hoy estás listo para volver.",
    ],
    mirada: "Lo que preocupa a quien selecciona no es el tiempo, es la duda. Un espacio explicado con calma se olvida en segundos; uno escondido se convierte en la pregunta de toda la entrevista.",
    ejemplo: { titulo: "Cómo decirlo", texto: "Entre 2024 y 2025 me dediqué al cuidado de mi madre. En ese tiempo terminé un curso de Excel en INFOTEP y hoy tengo disponibilidad completa para volver a trabajar." },
    error: "Inventar un trabajo para tapar el espacio.",
  },
];

/* ───────── 01 · Cómo se decide quién pasa (proceso de selección por dentro) ───────── */
export const PROCESO: { t: string; mira: string; tu: string }[] = [
  { t: "Lectura rápida del CV", mira: "El puesto que buscas, tu experiencia más reciente y si cumples los requisitos indispensables.", tu: "Adapta el CV a la vacante y pon el puesto en el asunto." },
  { t: "Llamada de filtro", mira: "Si de verdad te interesa, tu salario esperado, si puedes llegar al lugar y tu disponibilidad.", tu: "Contesta con tu nombre y ten tu rango de salario listo." },
  { t: "Pruebas", mira: "Razonamiento, conocimientos del puesto o rasgos de personalidad que el puesto necesita.", tu: "Descansa, lee las instrucciones y responde con consistencia." },
  { t: "Entrevistas", mira: "Gestión Humana mira competencias y motivación; el supervisor, lo técnico y cómo encajarías en el equipo.", tu: "Lleva 3 historias con resultados y 2 preguntas para el final." },
  { t: "Referencias y documentos", mira: "Que lo que contaste coincida con lo que dicen quienes te conocen trabajando.", tu: "Avisa a tus referencias y ten tus documentos al día." },
  { t: "Oferta", mira: "Que aceptes, que llegues el día acordado y que te quedes.", tu: "Pide la oferta por escrito, calcula tu neto y compara con calma." },
];

/* ───────── 03 · Mitos que hacen perder oportunidades ───────── */
export const MITOS: { mito: string; realidad: string; d: string }[] = [
  { mito: "Si no cumplo todo, no aplico", realidad: "Aplico si cumplo lo indispensable", d: "La lista de requisitos describe un perfil ideal. Lo indispensable es lo que no se negocia." },
  { mito: "Un CV largo se ve más completo", realidad: "Una página que se entiende rápido", d: "La primera lectura dura segundos. Lo importante tiene que estar arriba." },
  { mito: "Dar seguimiento es molestar", realidad: "Un seguimiento a tiempo es interés", d: "Un mensaje corto a los 7 días hábiles te pone de nuevo en la lista." },
  { mito: "Si no me llamaron, no sirvo", realidad: "El silencio tiene muchos motivos", d: "Vacantes que se cubren por dentro, que se congelan o que reciben cientos de CVs." },
  { mito: "En la prueba hay que caer bien", realidad: "En la prueba hay que ser consistente", d: "Responder como crees que quieren deja respuestas que se contradicen." },
];

/* ───────── 04 · La mente en la búsqueda ───────── */
export const MENTE: { t: string; d: string; fuente: string }[] = [
  { t: "Ponle hora y lugar", d: "«El lunes a las 8:00, en la mesa de la cocina, adapto 2 CVs» se cumple mucho más que «esta semana aplico». Decidir cuándo y dónde convierte la intención en acción.", fuente: "Gollwitzer, 1999" },
  { t: "Mide lo que depende de ti", d: "Las respuestas de las empresas no las controlas. Las aplicaciones adaptadas, los seguimientos y las horas de práctica sí. Lleva esa cuenta y celebra esa cuenta.", fuente: "Liu et al., 2014" },
  { t: "Cuida tu ánimo como parte del trabajo", d: "Buscar empleo desgasta y el desempleo afecta la salud de forma medible. Dormir, moverte y hablar con alguien de confianza no es perder tiempo: sostiene la búsqueda.", fuente: "McKee-Ryan et al., 2005" },
  { t: "Cuéntale a tu gente qué buscas", d: "Los programas que más ayudan a conseguir empleo incluyen apoyo de otras personas. Di en concreto qué puesto buscas: «busco trabajo» no le da a nadie una pista.", fuente: "Liu et al., 2014" },
  { t: "Llámale entusiasmo a los nervios", d: "Antes de una entrevista el cuerpo se activa. Decirte «estoy entusiasmado» en vez de «tengo que calmarme» ayudó a rendir mejor en los estudios.", fuente: "Brooks, 2014" },
];

/** Plan de la semana que la persona puede marcar (se guarda en su equipo). */
export const SEMANA: string[] = [
  "Elegí 5 vacantes donde cumplo lo indispensable",
  "Adapté mi CV y el asunto a cada una",
  "Anoté empresa, puesto y fecha de cada aplicación",
  "Di seguimiento a las que pasaron 7 días hábiles",
  "Practiqué en voz alta «háblame de ti»",
  "Le conté a 3 personas qué puesto busco",
  "Hice algo por mí que no fue buscar empleo",
];

/* ───────── Fuentes (APA 7) ───────── */
export const FUENTES: string[] = [
  "Brooks, A. W. (2014). Get excited: Reappraising pre-performance anxiety as excitement. Journal of Experimental Psychology: General, 143(3), 1144–1158.",
  "Código de Trabajo de la República Dominicana, Ley núm. 16-92 (1992).",
  "Gollwitzer, P. M. (1999). Implementation intentions: Strong effects of simple plans. American Psychologist, 54(7), 493–503.",
  "Ladders. (2018). Eye-tracking study: How recruiters review resumes. Ladders, Inc.",
  "Liu, S., Huang, J. L., & Wang, M. (2014). Effectiveness of job search interventions: A meta-analytic review. Psychological Bulletin, 140(4), 1009–1041.",
  "McKee-Ryan, F., Song, Z., Wanberg, C. R., & Kinicki, A. J. (2005). Psychological and physical well-being during unemployment: A meta-analytic study. Journal of Applied Psychology, 90(1), 53–76.",
  "Mohr, T. S. (2014, 25 de agosto). Why women don't apply for jobs unless they're 100% qualified. Harvard Business Review.",
  "Schmidt, F. L., & Hunter, J. E. (1998). The validity and utility of selection methods in personnel psychology. Psychological Bulletin, 124(2), 262–274.",
];

/** Formato que usa la portada (tarjetas de «Consejos para tu búsqueda»). */
const NOMBRE_ETAPA: Record<Etapa, string> = { cv: "CV", aplicar: "Aplicar", entrevista: "Entrevista", oferta: "Oferta", primer: "Primer empleo", salida: "Salida" };
export const consejosPortada = ["cv-una-pagina", "hablame-de-ti", "cuanto-quieres-ganar", "sin-experiencia"]
  .map((id) => GUIAS.find((g) => g.id === id)!)
  .map((g) => ({ id: g.id, titulo: g.titulo, resumen: g.resumen, minutos: g.minutos, categoria: NOMBRE_ETAPA[g.etapa] }));
