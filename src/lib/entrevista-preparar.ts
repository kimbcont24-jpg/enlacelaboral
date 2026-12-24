/**
 * Contenido del Centro de preparación (/entrevista) que no son preguntas (24 dic 2026).
 * Las normas se leyeron en su fuente el 24 dic 2026. La reforma del Código de Trabajo seguía en el Congreso: si se promulga, revisar DERECHOS.
 */
export const REVISADO = "24 de diciembre de 2026";

export type Paso = { t: string; a?: string };
/** Qué hacer primero según el tiempo que queda. «a» lleva a la parte de la página donde se hace. */
export const PLANES: { id: string; t: string; corto: string; nota: string; pasos: Paso[] }[] = [
  { id: "hoy", t: "Es hoy", corto: "Hoy", nota: "Con 20 minutos alcanza para lo que más pesa.", pasos: [
    { t: "Relee la vacante y busca los 3 requisitos que más se repiten." },
    { t: "Di en voz alta tu presentación de un minuto. Dos veces.", a: "preguntas" },
    { t: "Escoge una historia de trabajo o de estudio que te sirva para varias preguntas.", a: "preguntas" },
    { t: "Anota tu rango de salario.", a: "salario" },
    { t: "Haz el minuto de respiración antes de entrar.", a: "nervios" },
  ] },
  { id: "manana", t: "Es mañana", corto: "Mañana", nota: "Una hora hoy y a dormir temprano.", pasos: [
    { t: "Busca qué hace la empresa, a quién le vende y qué ha publicado este mes." },
    { t: "Prepara un ejemplo real para cada uno de los 3 requisitos principales de la vacante." },
    { t: "Practica las preguntas de tu puesto con el cronómetro.", a: "preguntas" },
    { t: "Revisa cómo será la entrevista (teléfono, video, grupo) y qué cambia.", a: "formatos" },
    { t: "Calcula cuánto pedir y lo mínimo que aceptarías.", a: "salario" },
    { t: "Deja lista la ropa, los documentos y la ruta." },
  ] },
  { id: "semana", t: "Tengo varios días", corto: "Varios días", nota: "Un rato cada día rinde más que todo la noche antes.", pasos: [
    { t: "Escribe 5 historias tuyas: un problema, un logro, un error, un desacuerdo y algo que aprendiste rápido.", a: "preguntas" },
    { t: "Practica con alguien que te interrumpa y te haga repreguntas." },
    { t: "Grábate con el celular y escúchate una vez. Fíjate en las muletillas y en cuánto te extiendes." },
    { t: "Avísales a tus referencias que pueden llamarlas y cuéntales para qué puesto es." },
    { t: "Compara lo que pagan puestos parecidos.", a: "salario" },
    { t: "Lee qué no te pueden exigir, para que no te tome por sorpresa.", a: "derechos" },
  ] },
];

/** Una misma historia con las 4 partes, para que se vea la forma. */
export const HISTORIA = [
  "Un viernes por la tarde un cliente recibió un pedido incompleto y llamó molesto.",
  "A mí me tocaba atender los reclamos y encontrar la causa.",
  "Revisé el conduce, vi que faltó una caja y coordiné con el chofer otra entrega.",
  "La recibió esa misma tarde. Desde entonces revisamos dos veces los pedidos grandes.",
];

/** Preguntas que la persona puede hacer al final, y qué le dice la respuesta. */
export const PARA_ELLOS: { p: string; dice: string }[] = [
  { p: "¿Qué espera la empresa de esta persona en los primeros tres meses?", dice: "Si no lo saben, es probable que el puesto tampoco esté claro." },
  { p: "¿Es un puesto nuevo o reemplazan a alguien?", dice: "Si varias personas han salido en poco tiempo, pregunta por qué." },
  { p: "¿Cómo es un día normal y cuál es el horario real?", dice: "Fíjate si coincide con lo que decía la vacante." },
  { p: "¿Con quién trabajaría y a quién le reporto?", dice: "Conocer a tu supervisor antes de aceptar vale mucho." },
  { p: "¿Cuáles son los próximos pasos y para cuándo decidirían?", dice: "Te da una fecha para dar seguimiento sin desesperarte." },
];

export const FORMATOS: { id: string; t: string; que: string; haz: string[]; ojo: string }[] = [
  { id: "telefono", t: "Teléfono", que: "Suele ser el primer filtro. Dura unos 10 o 15 minutos y confirma experiencia, disponibilidad y salario.", haz: ["Si te llaman en mal momento, pide que te llamen en 10 minutos.", "Ten a mano tu CV, la vacante y tu rango de salario.", "Habla de pie y despacio: la voz sale más clara.", "Antes de colgar, confirma el nombre de quien llamó y qué sigue."], ojo: "No des tu número de cuenta, claves ni códigos que te lleguen al celular. Ninguna entrevista los necesita." },
  { id: "video", t: "Video", que: "Igual que en persona, pero también se nota la conexión, la luz y el lugar.", haz: ["Prueba el enlace, la cámara y el micrófono el día antes.", "Pon la luz de frente y el celular fijo, a la altura de los ojos.", "Mira a la cámara cuando respondes.", "Ten datos móviles por si se va el internet, y un teléfono para avisar."], ojo: "Se nota cuando alguien lee la respuesta. Ten 4 palabras clave anotadas, no un texto." },
  { id: "grupal", t: "En grupo", que: "Ponen a varios candidatos a resolver un caso. Observan cómo participas y cómo tratas a los demás.", haz: ["Habla temprano, aunque sea para ordenar la tarea.", "Llama a los demás por su nombre y apóyate en lo que dijeron.", "Si alguien no ha hablado, pregúntale qué piensa.", "Cuida el tiempo y ofrece resumir al final."], ojo: "Hablar más que todos no da puntos. Interrumpir los quita." },
  { id: "panel", t: "Varios entrevistadores", que: "Dos o más personas te entrevistan a la vez. Por lo general, Gestión Humana y quien sería tu supervisor.", haz: ["Saluda a cada quien y retén los nombres.", "Mira primero a quien preguntó y luego a los demás.", "Con el supervisor, da más detalle técnico.", "Si dos preguntan a la vez, responde una y retoma la otra."], ojo: "Que tomen notas mientras hablas es normal. Muchas empresas puntúan cada respuesta." },
  { id: "pruebas", t: "Pruebas", que: "Pueden ser técnicas (Excel, manejo, un caso) o psicométricas, que miden razonamiento o forma de trabajar.", haz: ["Pregunta qué tipo de prueba es y cuánto dura.", "Duerme bien y lee las instrucciones completas.", "En las de personalidad, contesta como eres. Muchas repiten ideas para ver si eres consistente.", "Si una pregunta te tranca, pasa a la siguiente y vuelve."], ojo: "Una prueba corta es normal. Si te piden un proyecto completo que la empresa va a usar, pregunta si es pagado." },
];

/** Lo que no deberían pedirte. Cada norma lleva su fuente. */
export const DERECHOS: { t: string; ley: string; di: string; fuente: string; url: string }[] = [
  { t: "Dinero para darte el puesto", ley: "El empleador no puede exigir ni aceptar dinero por admitirte en el trabajo.", di: "Gracias, pero no pago para entrar a un empleo. ¿El proceso puede seguir sin ese cobro?", fuente: "Código de Trabajo, art. 47", url: "https://transparencia.mt.gob.do/images/docs/publicaciones/codigo-de-trabajo.pdf" },
  { t: "Una prueba de VIH", ley: "Está prohibido pedirla para entrar, quedarte o ascender, directamente o por medio de otra persona.", di: "Entiendo que esa prueba no se puede pedir para un empleo. Con gusto me hago las demás que exija el puesto.", fuente: "Ley 135-11, art. 6", url: "https://sns.gob.do/descargas/1023/leyes/45050/ley-135-11-marco-juridico-vih-sida-3.pdf" },
  { t: "Tu historial de crédito", ley: "El Ministerio de Trabajo considera discriminatorio consultarlo para elegir a quién contratar.", di: "Prefiero no autorizar esa consulta. Puedo darles referencias de mis trabajos anteriores.", fuente: "Resolución 02/2015, Ministerio de Trabajo", url: "https://mt.gob.do/transparencia/wp-content/uploads/sites/2/2025/05/RESOLUCION_SOBRE_DISCRIMINACION_ASUNTO_DE_CREDITO_2015.pdf" },
  { t: "Tu edad, religión, política o si piensas tener hijos", ley: "El Código prohíbe excluir por sexo, edad, raza, religión u opinión política, entre otras razones. Lo que sí cuenta son las calificaciones que exige el puesto.", di: "Si le preocupa el horario, puedo cumplirlo sin problema. ¿Quiere que le cuente cómo me organizo?", fuente: "Código de Trabajo, Principio VII", url: "https://transparencia.mt.gob.do/images/docs/publicaciones/codigo-de-trabajo.pdf" },
];
