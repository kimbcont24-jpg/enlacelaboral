/**
 * Contenido del Centro de preparación (/entrevista) que no son preguntas (24 dic 2026).
 * Las normas se leyeron en su fuente el 24 dic 2026. La reforma del Código de Trabajo seguía en el Congreso: si se promulga, revisar DERECHOS.
 */
export const REVISADO = "24 de diciembre de 2026";

/**
 * Kim, 24 dic: ni un muro de texto ni un telegrama. La información va completa, pero sale de a poco:
 * una idea corta a la vista («k») y su explicación al tocarla («d»). «a» lleva a donde se hace: una pestaña, «historias», «nexa» (la práctica) o «decir:g1» (una sola pregunta).
 */
export type Idea = { k: string; d: string };
export type Paso = { t: string; d: string; a?: string };
export const PLANES: { id: string; t: string; nota: string; pasos: Paso[] }[] = [
  { id: "hoy", t: "Es hoy", nota: "Tranquilo. Con 20 minutos alcanza para lo que más pesa.", pasos: [
    { t: "Relee la vacante", d: "Busca los 3 requisitos que más se repiten." },
    { t: "Di tu presentación", d: "Un minuto, en voz alta, dos veces.", a: "decir:g1" },
    { t: "Anota tu rango", d: "Así no improvisas cuando pregunten por dinero.", a: "salario" },
    { t: "Respira", d: "Un minuto justo antes de entrar.", a: "nervios" },
  ] },
  { id: "manana", t: "Es mañana", nota: "Una hora hoy y a dormir temprano.", pasos: [
    { t: "Investiga la empresa", d: "Qué hace, a quién le vende y qué publicó este mes." },
    { t: "Practica tus respuestas", d: "Un ejemplo real para cada requisito de la vacante.", a: "nexa" },
    { t: "Pregunta cómo será", d: "Por teléfono, video o en grupo se prepara distinto.", a: "formatos" },
    { t: "Calcula cuánto pedir", d: "Y también lo mínimo que aceptarías.", a: "salario" },
  ] },
  { id: "semana", t: "Varios días", nota: "Un rato cada día rinde más que todo la noche antes.", pasos: [
    { t: "Escribe 5 historias", d: "Un problema, una mejora, un error, un desacuerdo y algo que aprendiste rápido.", a: "historias" },
    { t: "Grábate una vez", d: "Fíjate en las muletillas y en cuánto te extiendes.", a: "nexa" },
    { t: "Avisa a tus referencias", d: "Cuéntales para qué puesto podrían llamarlas." },
    { t: "Conoce tus derechos", d: "Para que nada te tome por sorpresa.", a: "derechos" },
  ] },
];

/** Una misma historia con las 4 partes, para que se vea la forma. */
export const HISTORIA = [
  "Un viernes por la tarde un cliente recibió un pedido incompleto y llamó molesto.",
  "A mí me tocaba atender los reclamos y encontrar la causa.",
  "Revisé el conduce, vi que faltó una caja y coordiné con el chofer otra entrega.",
  "La recibió esa misma tarde. Desde entonces revisamos dos veces los pedidos grandes.",
];

/** Las cinco historias que cubren casi toda entrevista. «q» es la pregunta con la que Nexa la pide; «sirve», otras donde también vale. */
export const MOLDES: { id: string; t: string; ayuda: string; q: { id: string; p: string }; sirve: string[] }[] = [
  { id: "problema", t: "Un problema que resolviste", ayuda: "Algo que salió mal y quedó bien por lo que hiciste.", q: { id: "g6", p: "Cuéntame de un problema difícil que resolviste." }, sirve: ["Un cliente molesto", "Trabajar bajo presión", "Tus fortalezas"] },
  { id: "logro", t: "Algo que mejoraste", ayuda: "No tiene que ser grande. Una hoja, un orden, una idea.", q: { id: "t-iniciativa", p: "Cuéntame de algo que mejoraste sin que te lo pidieran." }, sirve: ["Por qué escogerte a ti", "Tus fortalezas", "Tu iniciativa"] },
  { id: "error", t: "Un error tuyo", ayuda: "Uno real que ya arreglaste. Lo que cuenta es lo que cambiaste después.", q: { id: "g11", p: "Cuéntame de una vez que te equivocaste en el trabajo." }, sirve: ["Tu mayor debilidad", "Qué has aprendido"] },
  { id: "desacuerdo", t: "Un desacuerdo", ayuda: "Con un compañero, un cliente o un supervisor. Sin hablar mal de nadie.", q: { id: "t-equipo", p: "Cuéntame de una vez que no estabas de acuerdo con un compañero." }, sirve: ["Trabajo en equipo", "Un jefe difícil", "Un malentendido"] },
  { id: "aprender", t: "Algo que aprendiste rápido", ayuda: "Un sistema, un oficio, una materia.", q: { id: "h-aprender", p: "Cuéntame de algo que tuviste que aprender rápido." }, sirve: ["Lo que no sabes de la vacante", "Dónde te ves en unos años"] },
];

/** Preguntas que la persona puede hacer al final, y qué le dice la respuesta. */
export const PARA_ELLOS: (Idea & { p: string })[] = [
  { k: "Los primeros meses", p: "¿Qué espera la empresa de esta persona en los primeros tres meses?", d: "Si no lo saben, es probable que el puesto tampoco esté claro." },
  { k: "Quién estaba antes", p: "¿Es un puesto nuevo o reemplazan a alguien?", d: "Si varias personas han salido en poco tiempo, pregunta por qué." },
  { k: "Un día normal", p: "¿Cómo es un día normal y cuál es el horario real?", d: "Fíjate si coincide con lo que decía la vacante." },
  { k: "Tu supervisor", p: "¿Con quién trabajaría y a quién le reporto?", d: "Conocer a tu supervisor antes de aceptar vale mucho." },
  { k: "Qué sigue", p: "¿Cuáles son los próximos pasos y para cuándo decidirían?", d: "Te da una fecha para dar seguimiento sin desesperarte." },
];

export const FORMATOS: { id: string; t: string; que: string; ideas: Idea[]; ojo: string }[] = [
  { id: "telefono", t: "Teléfono", que: "Suele ser el primer filtro. Dura 10 o 15 minutos y confirma experiencia, disponibilidad y salario.", ideas: [
    { k: "Mal momento", d: "Si te llaman en la guagua o en el trabajo, pide que te llamen en 10 minutos. Es normal." },
    { k: "Todo a mano", d: "Ten cerca tu CV, la vacante y tu rango de salario." },
    { k: "Habla de pie", d: "Y despacio. La voz sale más clara y con más energía." },
    { k: "Antes de colgar", d: "Confirma el nombre de quien llamó y qué sigue." },
  ], ojo: "No des claves, cuentas ni códigos que te lleguen al celular. Ninguna entrevista los necesita." },
  { id: "video", t: "Video", que: "Es igual que en persona, pero también se nota la conexión, la luz y el lugar.", ideas: [
    { k: "Prueba antes", d: "El enlace, la cámara y el micrófono, desde el día anterior." },
    { k: "Luz de frente", d: "Ponte mirando a la ventana, con el celular fijo a la altura de los ojos." },
    { k: "Mira a la cámara", d: "Para la otra persona, eso es mirarla a los ojos." },
    { k: "Plan B", d: "Ten datos móviles y un teléfono para avisar si se va el internet." },
  ], ojo: "Se nota cuando alguien lee la respuesta. Anota 4 palabras clave, no un texto." },
  { id: "grupal", t: "En grupo", que: "Varios candidatos resuelven un caso. Observan cómo participas y cómo tratas a los demás.", ideas: [
    { k: "Habla temprano", d: "Aunque sea para ordenar la tarea. Mientras más esperas, más cuesta." },
    { k: "Usa los nombres", d: "Llama a los demás por su nombre y apóyate en lo que dijeron." },
    { k: "Incluye al callado", d: "Pregúntale qué piensa. Eso también es liderazgo." },
    { k: "Cuida el tiempo", d: "Avisa cuánto queda y ofrece resumir al final." },
  ], ojo: "Hablar más que todos no da puntos. Interrumpir los quita." },
  { id: "panel", t: "Varias personas", que: "Dos o más te entrevistan a la vez, por lo general Gestión Humana y quien sería tu supervisor.", ideas: [
    { k: "Saluda a cada uno", d: "Y trata de retener los nombres." },
    { k: "Reparte la mirada", d: "Primero a quien preguntó, luego a los demás." },
    { k: "Más detalle técnico", d: "Cuando pregunte el supervisor, cuéntale cómo lo haces paso a paso." },
    { k: "Una a la vez", d: "Si dos preguntan juntos, responde una y retoma la otra." },
  ], ojo: "Que tomen notas mientras hablas es normal. Muchas empresas puntúan cada respuesta." },
  { id: "pruebas", t: "Pruebas", que: "Pueden ser técnicas, como Excel o un caso, o psicométricas, que miden razonamiento o forma de trabajar.", ideas: [
    { k: "Pregunta antes", d: "Qué tipo de prueba es y cuánto dura." },
    { k: "Lee completo", d: "Muchos errores vienen de empezar sin leer las instrucciones." },
    { k: "Contesta como eres", d: "Las de personalidad repiten ideas para ver si eres consistente." },
    { k: "¿Te trancaste?", d: "Pasa a la siguiente y vuelve al final." },
  ], ojo: "Una prueba corta es normal. Si te piden un proyecto completo que van a usar, pregunta si es pagado." },
];

export const PENSAMIENTOS: { malo: string; bueno: string; d: string }[] = [
  { malo: "Estoy muy nervioso", bueno: "Estoy entusiasmado", d: "El cuerpo se siente igual. En un estudio, quienes se lo dijeron así rindieron mejor que quienes intentaron calmarse." },
  { malo: "Me voy a quedar en blanco", bueno: "Ya lo practiqué", d: "Y si pasa, di «deme un segundo para pensarlo». Nadie te lo toma a mal." },
  { malo: "Me están examinando", bueno: "Es una conversación", d: "Ellos también necesitan resolver algo. Tú también estás escogiendo." },
  { malo: "No cumplo con todo", bueno: "Me llamaron por algo", d: "Ya vieron tu CV y quisieron conocerte." },
];

const CODIGO = "https://transparencia.mt.gob.do/images/docs/publicaciones/codigo-de-trabajo.pdf";
/** «¿Te lo pueden pedir?»: la persona responde y después ve la explicación. Lo que tiene norma lleva su fuente. */
export const DERECHOS: { t: string; si: boolean; ley: string; di: string; fuente?: string; url?: string }[] = [
  { t: "Dinero para darte el puesto", si: false, ley: "El empleador no puede exigir ni aceptar dinero por admitirte en el trabajo.", di: "Gracias, pero no pago para entrar a un empleo.", fuente: "Código de Trabajo, art. 47", url: CODIGO },
  { t: "Referencias de trabajos anteriores", si: true, ley: "Es normal que las pidan. Avísales antes a esas personas para que esperen la llamada.", di: "Claro. Le paso dos contactos que conocen mi trabajo." },
  { t: "Una prueba de VIH", si: false, ley: "Está prohibido pedirla para entrar, quedarte o ascender, directamente o por medio de otra persona.", di: "Entiendo que esa prueba no se puede pedir para un empleo.", fuente: "Ley 135-11, art. 6", url: "https://sns.gob.do/descargas/1023/leyes/45050/ley-135-11-marco-juridico-vih-sida-3.pdf" },
  { t: "Tu historial de crédito", si: false, ley: "El Ministerio de Trabajo considera discriminatorio consultarlo para elegir a quién contratar.", di: "Prefiero no autorizar esa consulta. Puedo darles referencias de mis trabajos.", fuente: "Resolución 02/2015, Ministerio de Trabajo", url: "https://mt.gob.do/transparencia/wp-content/uploads/sites/2/2025/05/RESOLUCION_SOBRE_DISCRIMINACION_ASUNTO_DE_CREDITO_2015.pdf" },
  { t: "Una prueba práctica del puesto", si: true, ley: "Es normal si es corta y tiene que ver con el trabajo.", di: "Con gusto. ¿Cuánto dura y qué van a evaluar?" },
  { t: "Tu religión o tu partido", si: false, ley: "El Código prohíbe excluir por religión, opinión política, sexo, edad o raza, entre otras razones. Lo que cuenta son las calificaciones que exige el puesto.", di: "Prefiero hablar de mi experiencia para el puesto.", fuente: "Código de Trabajo, Principio VII", url: CODIGO },
];
