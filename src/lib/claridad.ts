import type { Vacante } from "@/lib/vacantes";

export type Claridad = { nivel: "Alta" | "Media" | "Baja"; puntos: number; total: number; tiene: string[]; falta: string[] };

/**
 * Índice de claridad: cuánta información útil trae la vacante.
 * Se calcula con lo que la vacante realmente dice; no es una opinión sobre la empresa.
 */
export function claridad(job: Vacante): Claridad {
  const criterios: [string, boolean][] = [
    ["Salario publicado", job.salarioMin > 0],
    ["Empresa identificada", job.empresa !== "Empresa no indicada"],
    ["Requisitos claros", job.requisitos.length > 0],
    ["Funciones u horario", job.descripcion.trim().length > 20],
    ["Cómo aplicar", job.aplicar.trim().length > 0 || job.fuente === "Enlace Laboral" || job.fuente === "Publicada por la empresa"],
    // El flyer original guardado también es una fuente que la persona puede ver y comprobar.
    ["Fuente verificable", job.fuenteUrl.trim().length > 0 || !!job.imagen?.trim() || job.fuente === "Publicada por la empresa"],
  ];
  const tiene = criterios.filter(([, ok]) => ok).map(([n]) => n);
  const falta = criterios.filter(([, ok]) => !ok).map(([n]) => n);
  const puntos = tiene.length;
  const nivel = puntos >= 5 ? "Alta" : puntos >= 3 ? "Media" : "Baja";
  return { nivel, puntos, total: criterios.length, tiene, falta };
}

/** Vacante con los 6 criterios completos: lleva el sello «Vacante clara». Mide información, no la empresa. */
export const esClara = (job: Vacante) => { const c = claridad(job); return c.puntos === c.total; };
export const SELLO_CLARA = "Vacante clara";

export const esNueva = (job: Vacante) => Date.now() - new Date(job.creado).getTime() < 24 * 3600 * 1000;

/** Días que le quedan visible a la vacante (30 desde que se publicó). */
export const diasRestantes = (job: Pick<Vacante, "creado">) => Math.max(0, Math.ceil(30 - (Date.now() - new Date(job.creado).getTime()) / 864e5));
/** Más de 30 días publicada: puede que la empresa ya no reciba candidatos. */
export const yaVencio = (job: Pick<Vacante, "creado">) => diasRestantes(job) <= 0;
export const venceTexto = (job: Pick<Vacante, "creado">) => {
  const d = diasRestantes(job);
  return d <= 0 ? "Ya venció" : d === 1 ? "Vence mañana" : `Vence en ${d} días`;
};

export const NIVELES = ["Primer empleo", "Operativo / técnico", "Profesional", "Gerencial"] as const;
/** Nivel aproximado, deducido del título y la experiencia pedida. No es un dato que la empresa haya declarado. */
export function nivelDe(job: Pick<Vacante, "titulo" | "experiencia">): (typeof NIVELES)[number] {
  const t = job.titulo.toLowerCase();
  if (/gerente|director|directora|jefe|jefa|encargad|head of|líder|lider|coordinador|coordinadora|supervisor|supervisora/.test(t)) return "Gerencial";
  if (job.experiencia === "Sin experiencia") return "Primer empleo";
  if (/t[eé]cnic|operari|operador|auxiliar|ayudante|mensajer|chofer|conductor|repartidor|cajer|vendedor|promotor|almacen|empacador|despachador|montacargas|estibador|seguridad|vigilan|guardi[aá]n|limpieza|conserje|camarist|camarer|pasiller|houseman|steward|botones|ama de llaves|lavander|jardiner|pintor|carpinter|plomer|alba[nñ]il|mec[aá]nic|electricist|soldador|cociner|panader|reposter|carnicer|mesero|mesera|bartender|barista|asistente|recepcion|digitador|teleoperador|agente de (servicio|call|ventas)|personal de/.test(t)) return "Operativo / técnico";
  return "Profesional";
}
