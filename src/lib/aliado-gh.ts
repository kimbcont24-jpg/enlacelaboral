/**
 * Neuro STEM Talent dentro de Enlace Gestión Humana (/gestion-humana) · 22 dic 2026.
 * Todo lo que se dice aquí sale de neurostemtalent.com (radiografía en /diagnostico, minicurso y rutas en /academia).
 * Si cambia allá, se cambia aquí. Las piezas están en components/gestion-humana/AliadoGH.tsx.
 */

/**
 * Las seis áreas de la radiografía, en el orden en que salen allá. `duele` es como se dice en el pasillo y `pregunta`
 * es una de las dos que hace la radiografía sobre esa área, con sus mismas palabras.
 */
export const AREAS_RX = [
  { id: "atraccion", duele: "No llegan candidatos", area: "Atracción de talento", pregunta: "Cuando necesitas contratar, ¿de dónde sale la mayoría de tus candidatos?" },
  { id: "seleccion", duele: "Escogemos mal", area: "Selección y evaluación", pregunta: "¿Cómo se toma la decisión final de contratar a alguien?" },
  { id: "experiencia", duele: "La gente entra y se va", area: "Experiencia del colaborador", pregunta: "¿Qué pasa durante los primeros 90 días de una persona nueva?" },
  { id: "desarrollo", duele: "Los jefes no saben dirigir", area: "Desarrollo y liderazgo", pregunta: "¿Cómo se prepara a quienes pasan a liderar equipos?" },
  { id: "datos", duele: "Nadie encuentra un dato", area: "Datos de personas", pregunta: "¿Dónde vive la información de las personas de tu empresa?" },
  { id: "tecnologia", duele: "Todo se hace a mano", area: "Tecnología y datos", pregunta: "¿Qué parte de tus procesos de talento se hace de forma manual y repetitiva?" },
] as const;

export const URL_MINICURSO = "https://www.neurostemtalent.com/academia/minicurso";
export const URL_RUTAS = "https://www.neurostemtalent.com/academia/rutas";
export const URL_FICHA = "https://www.neurostemtalent.com/evidencia/ejemplo";

/** Nombre con que se cuentan las vistas y los clics de cada pieza (van detrás del id de la marca: «marca--gh-minicurso»). */
export const PIEZAS_GH: Record<string, string> = {
  "gh-minicurso": "Enlace Gestión Humana: minicurso entre las vacantes",
  "gh-radiografia": "Enlace Gestión Humana: radiografía",
  "gh-rutas": "Enlace Gestión Humana: rutas de Neuro Academia",
  "gh-finalista": "Enlace Gestión Humana: finalista de ejemplo",
};

/**
 * Lo que la gente toca en «¿Dónde le duele a tu Gestión Humana?» se guarda en el mismo contador, como «marca--rx-seleccion».
 * No es una visita a la marca: el panel lo muestra aparte y no lo suma a los clics.
 */
const DOLOR = "--rx-";
export const claveDolor = (marca: string, id: string) => `${marca}${DOLOR}${id}`.slice(0, 40);
export const esDolor = (clave: string) => clave.includes(DOLOR);
export const nombreDolor = (clave: string) => { const id = clave.split(DOLOR)[1]; return AREAS_RX.find((a) => a.id === id)?.duele ?? id ?? clave; };
