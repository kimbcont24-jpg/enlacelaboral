import type { Dia } from "@/lib/dia-a-dia";
import type { Vacante } from "@/lib/vacantes";

/** Lo que Nexa sabe de la página donde está la persona. Es un archivo mínimo: lo cargan la vacante y el robot; la conversación baja aparte. */
export const contextoNexa: { vacante: Vacante | null; /** Lo que suele hacerse en ese oficio, en general. */ dia: Dia | null; pendiente: string } = { vacante: null, dia: null, pendiente: "" };

/** Abre a Nexa; con `texto`, llega con esa pregunta ya hecha. */
export function abrirNexa(texto = "") {
  contextoNexa.pendiente = texto;
  window.dispatchEvent(new Event("abrir-nexa"));
}
