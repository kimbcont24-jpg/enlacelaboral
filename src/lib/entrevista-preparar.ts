/**
 * Contenido del Centro de preparación (/entrevista) que no son preguntas (24 dic 2026).
 * Las normas se leyeron en su fuente el 24 dic 2026. La reforma del Código de Trabajo seguía en el Congreso: si se promulga, revisar DERECHOS.
 */
export const REVISADO = "24 de diciembre de 2026";

/** Textos cortos a propósito (Kim, 24 dic: «menos letras»). Lo largo vive detrás de un toque. «a» lleva a la pestaña donde se hace. */
export type Paso = { t: string; a?: string };
export const PLANES: { id: string; t: string; pasos: Paso[] }[] = [
  { id: "hoy", t: "Es hoy", pasos: [
    { t: "Relee la vacante" },
    { t: "Practica tu presentación", a: "preguntas" },
    { t: "Anota tu rango de salario", a: "salario" },
    { t: "Respira un minuto", a: "nervios" },
  ] },
  { id: "manana", t: "Es mañana", pasos: [
    { t: "Investiga la empresa" },
    { t: "Practica las de tu puesto", a: "preguntas" },
    { t: "Mira cómo será", a: "formatos" },
    { t: "Calcula cuánto pedir", a: "salario" },
  ] },
  { id: "semana", t: "Varios días", pasos: [
    { t: "Prepara 3 historias tuyas", a: "preguntas" },
    { t: "Grábate y escúchate" },
    { t: "Avisa a tus referencias" },
    { t: "Conoce tus derechos", a: "derechos" },
  ] },
];

/** Una misma historia con las 4 partes, para que se vea la forma. */
export const HISTORIA = [
  "Un cliente recibió un pedido incompleto.",
  "Me tocaba atender los reclamos.",
  "Encontré el error y coordiné otra entrega.",
  "La recibió esa misma tarde.",
];

export const PARA_ELLOS = [
  "¿Qué esperan de esta persona en los primeros tres meses?",
  "¿Es un puesto nuevo o reemplazan a alguien?",
  "¿Cuáles son los próximos pasos?",
];

export const FORMATOS: { id: string; t: string; haz: string[]; ojo: string }[] = [
  { id: "telefono", t: "Teléfono", haz: ["Ten tu CV a mano", "Habla despacio", "Pregunta qué sigue"], ojo: "Nunca des claves ni códigos." },
  { id: "video", t: "Video", haz: ["Prueba cámara y enlace antes", "Luz de frente", "Mira a la cámara"], ojo: "Se nota cuando lees la respuesta." },
  { id: "grupal", t: "En grupo", haz: ["Participa temprano", "Escucha a los demás", "Ofrece resumir al final"], ojo: "Interrumpir resta puntos." },
  { id: "panel", t: "Varias personas", haz: ["Saluda a cada una", "Mira a todos al responder", "Contesta una pregunta a la vez"], ojo: "Es normal que tomen notas." },
  { id: "pruebas", t: "Pruebas", haz: ["Pregunta de qué tipo es", "Lee bien las instrucciones", "Contesta como eres"], ojo: "Un proyecto completo debería ser pagado." },
];

const CODIGO = "https://transparencia.mt.gob.do/images/docs/publicaciones/codigo-de-trabajo.pdf";
/** Lo que no deberían pedirte. Cada norma lleva su fuente. */
export const DERECHOS: { t: string; ley: string; di: string; fuente: string; url: string }[] = [
  { t: "Dinero por el puesto", ley: "El empleador no puede exigirlo ni aceptarlo.", di: "Gracias, pero no pago para entrar a un empleo.", fuente: "Código de Trabajo, art. 47", url: CODIGO },
  { t: "Prueba de VIH", ley: "Está prohibido pedirla para contratarte.", di: "Entiendo que esa prueba no se puede pedir para un empleo.", fuente: "Ley 135-11, art. 6", url: "https://sns.gob.do/descargas/1023/leyes/45050/ley-135-11-marco-juridico-vih-sida-3.pdf" },
  { t: "Historial de crédito", ley: "Consultarlo para contratar se considera discriminación.", di: "Prefiero no autorizar esa consulta. Puedo darles referencias.", fuente: "Resolución 02/2015, Ministerio de Trabajo", url: "https://mt.gob.do/transparencia/wp-content/uploads/sites/2/2025/05/RESOLUCION_SOBRE_DISCRIMINACION_ASUNTO_DE_CREDITO_2015.pdf" },
  { t: "Edad, religión o política", ley: "No pueden excluirte por eso.", di: "Prefiero hablar de mi experiencia para el puesto.", fuente: "Código de Trabajo, Principio VII", url: CODIGO },
];
