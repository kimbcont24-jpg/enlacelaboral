/**
 * Embudo de aplicar (23 dic 2026): en qué paso se queda la gente. Va a Vercel Web Analytics como eventos propios.
 * El primer paso (ver la vacante) ya lo cuentan las visitas a la ruta /vacantes/[id].
 *
 * - aplicar_abrir   · tocó «Aplicar» y se abrió la ventana
 * - aplicar_salida  · se fue a aplicar fuera de Enlace (correo, WhatsApp, LinkedIn o el sitio de la empresa). Es intención: no sabemos si terminó
 * - aplicar_copiar  · copió el correo o el número de la empresa para escribirle por su cuenta
 * - aplicar_enviada · la aplicación quedó guardada en Enlace
 * - aplicar_error   · quiso enviarla y algo no lo dejó
 *
 * Solo números: nunca nombre, contacto, empresa ni vacante. Este archivo va en todas las páginas: por eso no importa nada.
 */
export type PasoEmbudo = "aplicar_abrir" | "aplicar_salida" | "aplicar_copiar" | "aplicar_enviada" | "aplicar_error";
const NO_CONTAR = "enlace-no-contar"; // el equipo donde se abre el panel de administración (lib/cv-uso)

export function medirPaso(paso: PasoEmbudo, datos: { via?: string; lugar?: "ficha" | "ventana"; motivo?: string } = {}) {
  try {
    if (localStorage.getItem(NO_CONTAR)) return;
  } catch { /* sin almacenamiento: se cuenta igual */ }
  try {
    (window as unknown as { va?: (tipo: string, evento: object) => void }).va?.("event", { name: paso, data: datos });
  } catch { /* medir nunca puede estorbar una aplicación */ }
}

/** Por dónde sale: LinkedIn se separa de los sitios de las empresas. */
export const viaDeEnlace = (url: string) => (/linkedin\.com/i.test(url) ? "linkedin" : "sitio");
