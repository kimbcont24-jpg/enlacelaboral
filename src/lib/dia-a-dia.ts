/**
 * «Un día en este trabajo» (25 dic 2026). Casi 9 de cada 10 vacantes no traen una lista de funciones.
 * Aquí está lo que SUELE hacerse en cada oficio, profesión y nivel. No sale de la vacante ni lo escribió la empresa: la página siempre lo dice.
 *
 * De dónde sale: las tareas se contrastaron con la Clasificación Nacional de Ocupaciones (CNO-2019) de la República Dominicana.
 * El último campo de cada guía es su código en la CNO; vacío, no hay un grupo que la describa bien.
 * «Te puede gustar si», «Lo que más pesa» y la pregunta son orientación de Enlace.
 *
 * Peso: las guías están en ./dias, por familia. A quien visita le llega solo la de su vacante.
 *
 * Cada línea: id|nombre|frase|paso 1|paso 2|paso 3|paso 4|te puede gustar si|lo que más pesa|pregunta|código CNO.
 * Un paso puede empezar con su momento («Hora fuerte: …»); si no, usa el de MOMENTOS. Tras los dos puntos va mayúscula: así se distingue de una enumeración.
 * Para sumar una guía: su línea en ./dias y su regla en ./dia-quien.ts. Luego: npx tsx scripts/pruebas/dia-a-dia.ts
 * No poner sueldos, horarios fijos ni requisitos: eso lo dice cada vacante.
 */
import { guiaDe, type Familia } from "@/lib/dia-quien";

export type Dia = {
  id: string;
  /** Cómo se nombra el oficio en la página. */
  nombre: string;
  /** El trabajo en una frase. */
  frase: string;
  /** Cuatro momentos de un día normal: [momento, qué se hace]. */
  pasos: [string, string][];
  gusta: string;
  pesa: string;
  /** Lo que conviene preguntar en la entrevista para saber cómo es en esa empresa. */
  pregunta: string;
  /** Código en la CNO-2019, si lo hay. */
  cno: string;
};

const MOMENTOS = ["Al llegar", "En la mañana", "Durante el día", "Al cerrar"];

export const FAMILIAS: Record<Familia, () => Promise<{ default: string }>> = {
  mandos: () => import("./dias/mandos"),
  oficina: () => import("./dias/oficina"),
  ventas: () => import("./dias/ventas"),
  tecnologia: () => import("./dias/tecnologia"),
  obra: () => import("./dias/obra"),
  salud: () => import("./dias/salud"),
  hotel: () => import("./dias/hotel"),
  servicios: () => import("./dias/servicios"),
  industria: () => import("./dias/industria"),
};

export function leerGuia(linea: string): Dia {
  const [id = "", nombre = "", frase = "", p1 = "", p2 = "", p3 = "", p4 = "", gusta = "", pesa = "", pregunta = "", cno = ""] = linea.split("|");
  const pasos = [p1, p2, p3, p4].map((p, i): [string, string] => {
    const m = p.match(/^([^:.,]{3,24}): ([A-ZÁÉÍÓÚÑ].+)$/);
    return m ? [m[1]!, m[2]!] : [MOMENTOS[i]!, p];
  });
  return { id, nombre, frase, pasos, gusta, pesa, pregunta, cno };
}

/** El día a día del puesto de esta vacante, o null si no lo conocemos bien: es mejor callar que describir otro trabajo. */
export async function diaDe(titulo: string): Promise<Dia | null> {
  const g = guiaDe(titulo);
  if (!g) return null;
  const linea = (await FAMILIAS[g[0]]()).default.split("\n").find((l) => l.startsWith(`${g[1]}|`));
  return linea ? leerGuia(linea) : null;
}
