/**
 * Guía «Cómo hablar de salario» del Centro de preparación para entrevistas (/entrevista).
 * Frases para decir con tus palabras. Sin cifras inventadas: los montos salen del Radar salarial o de lo que la persona escribe.
 */
export type Situacion = { id: string; titulo: string; pasa: string; frase: string; clave: string };

export const SITUACIONES: Situacion[] = [
  {
    id: "aspiras",
    titulo: "Te preguntan: «¿Cuánto aspiras a ganar?»",
    pasa: "Quieren saber si conoces el mercado y si tu aspiración cabe en su presupuesto.",
    frase: "Por lo que he visto en vacantes parecidas, aspiro a entre [RD$ mínimo] y [RD$ máximo] al mes. Estoy en disposición de conversarlo según los beneficios.",
    clave: "El primer número que se dice marca la conversación. Que la parte baja de tu rango sea lo mínimo que aceptarías, no la del medio.",
  },
  {
    id: "sin-salario",
    titulo: "La vacante no dice cuánto pagan",
    pasa: "Es lo más común: más de 9 de cada 10 vacantes no publican el salario.",
    frase: "Para confirmar que estamos en la misma página, ¿me podría decir el rango salarial del puesto?",
    clave: "Preguntarlo en la primera llamada es normal y profesional. Te ahorra ir a tres entrevistas para descubrir que no te alcanza.",
  },
  {
    id: "antes",
    titulo: "Te piden tu cifra antes de explicarte el puesto",
    pasa: "Quieren que digas un número primero, sin que sepas qué incluye el trabajo.",
    frase: "Con gusto se la digo. Primero me gustaría entender bien las funciones y el horario para darle una cifra justa. ¿Me cuenta un poco más?",
    clave: "Si insisten, da tu rango. Lo importante es no dar un número a ciegas.",
  },
  {
    id: "menos",
    titulo: "Te ofrecen menos de lo que esperabas",
    pasa: "La primera oferta casi nunca es la última. Muchas empresas dejan un margen.",
    frase: "Gracias por la oferta, me interesa mucho el puesto. Esperaba algo más cerca de [RD$ cifra] por [tu experiencia / lo que pagan puestos parecidos]. ¿Hay espacio para acercarnos?",
    clave: "Después de preguntar, haz silencio y espera. Esa pausa incómoda también es parte de negociar.",
  },
  {
    id: "otras",
    titulo: "Te dicen que el salario no se puede mover",
    pasa: "A veces el sueldo está fijo por política de la empresa. Lo demás no siempre.",
    frase: "Entiendo. ¿Podríamos ver otras cosas? Por ejemplo, ayuda de transporte, el horario, o revisar el salario a los [3 o 6] meses según mi desempeño, por escrito.",
    clave: "Pasaje, horario, días libres, capacitación y una fecha para revisar el sueldo también son dinero y calidad de vida.",
  },
  {
    id: "oferta",
    titulo: "Te hacen la oferta",
    pasa: "Es el momento de aclarar todo, antes de firmar o de renunciar a otro trabajo.",
    frase: "¡Muchas gracias! ¿Me la pueden enviar por escrito, con el salario, el horario, los beneficios y la fecha de inicio? ¿Puedo confirmarles mañana?",
    clave: "Pedir un día para pensarlo es normal. Una empresa seria no te presiona a decir que sí en el momento.",
  },
];

/** Lo que hay que confirmar antes de aceptar una oferta. */
export const ANTES_DE_ACEPTAR: { k: string; t: string; d: string; to?: "/herramientas/salario-neto" | "/herramientas/comparar-ofertas" | "/herramientas/verificar-oferta"; enlace?: string }[] = [
  { k: "Bruto o neto", t: "¿Es salario bruto o neto?", d: "El bruto es antes de descuentos. Calcula lo que te llega de verdad después de AFP, SFS e ISR.", to: "/herramientas/salario-neto", enlace: "Calcular mi neto" },
  { k: "Seguro y AFP", t: "¿Te inscriben en la TSS desde el primer día?", d: "La pensión (AFP) y el seguro de salud (SFS) son obligatorios. Pregúntalo sin pena." },
  { k: "Horario real", t: "¿Cuál es el horario real?", d: "Incluye fines de semana, turnos rotativos y horas extra. ¿Se pagan las horas extra?" },
  { k: "Llegar cuesta", t: "¿Cuánto te cuesta llegar?", d: "Pasaje, combustible y horas en el tapón. Compara la oferta con lo que tienes hoy.", to: "/herramientas/comparar-ofertas", enlace: "Comparar ofertas" },
  { k: "Bonos", t: "¿Hay comisiones o bonos?", d: "Pide que te expliquen cómo se calculan. No los cuentes como sueldo fijo." },
  { k: "¿Te cobran?", t: "¿Te pidieron dinero para contratarte?", d: "Ninguna empresa seria cobra por entrevistar, por el uniforme o por «procesar» tu contrato.", to: "/herramientas/verificar-oferta", enlace: "Verificar la oferta" },
];

export const ERRORES_SALARIO = [
  "Decir «lo que ustedes me quieran pagar».",
  "Dar una cifra sin haber mirado cuánto pagan puestos parecidos.",
  "Usar tus deudas o gastos personales como razón. Habla de tu experiencia y del mercado.",
  "Aceptar en el momento por nervios, sin saber cuánto te llega neto.",
];

/** Rango para decir en la entrevista a partir del resumen del Radar. Siempre en múltiplos de RD$500. */
export function rangoSugerido(r: { n: number; mediana: number; p75: number }): { desde: number; hasta: number } {
  const r500 = (n: number) => Math.round(n / 500) * 500;
  if (r.n >= 10) return { desde: r500(r.mediana), hasta: r500(Math.max(r.p75, r.mediana * 1.1)) };
  return { desde: r500(r.mediana), hasta: r500(r.mediana * 1.15) };
}
