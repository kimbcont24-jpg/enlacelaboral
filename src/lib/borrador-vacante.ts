import type { Borrador } from "@/lib/extraer";
import type { Compromiso } from "@/lib/inclusion";
import type { Pregunta } from "@/lib/preguntas";

/**
 * La vacante a medias se guarda sola en este navegador: si la persona cierra o se va la luz, sigue donde iba.
 * No sale de su equipo hasta que publica.
 */
export type VacanteAMedias = { b: Partial<Borrador>; preguntas?: Pregunta[]; compromisos?: Compromiso[]; paso?: 1 | 2 | 3; cuando: number };

const clave = (empresa: string) => `panel-vacante-a-medias-${empresa}`;
const DURA = 30 * 864e5;

export function leerAMedias(empresa: string): VacanteAMedias | null {
  try {
    const x = JSON.parse(localStorage.getItem(clave(empresa)) ?? "null") as VacanteAMedias | null;
    if (!x || Date.now() - x.cuando > DURA || !(x.b.titulo || x.b.descripcion)) return null;
    return x;
  } catch { return null; }
}
export function guardarAMedias(empresa: string, x: Omit<VacanteAMedias, "cuando">) {
  try {
    if (!x.b.titulo?.trim() && !x.b.descripcion?.trim()) localStorage.removeItem(clave(empresa));
    else localStorage.setItem(clave(empresa), JSON.stringify({ ...x, cuando: Date.now() }));
  } catch { /* sin almacenamiento: no se guarda, pero se puede seguir */ }
}
export const borrarAMedias = (empresa: string) => { try { localStorage.removeItem(clave(empresa)); } catch { /* nada */ } };
