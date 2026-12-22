/**
 * Medicina estética (22 dic 2026, lo vio Kim): un instituto de cirugía plástica o una clínica estética es de salud,
 * pero su sector se lee «Medicina estética». Va en un archivo aparte y sin dependencias porque también lo usa la
 * página de la vacante. La odontología estética sigue en odontología.
 */
export const ESTETICA = /cirug[ií]a pl[aá]stica|cirujan[oa]s? pl[aá]stic|\best[eé]tic[oa]s?\b/i;
const DENTAL = /odont|dental/i;

export const SECTOR_ESTETICA = "Medicina estética";

/** ¿El nombre es de cirugía plástica o de un centro estético? */
export const esEstetica = (nombre: string) => ESTETICA.test(nombre) && !DENTAL.test(nombre);

/** El sector como lo lee la gente. La lista del panel solo tiene «Salud», así que una de estética se precisa por su nombre. */
export const sectorVisible = (nombre: string, sector?: string | null) => (sector === "Salud" && esEstetica(nombre) ? SECTOR_ESTETICA : sector ?? null);
