/* ───────── Instagram y Facebook · piezas de vacantes ─────────
 * Desde el 24 dic 2026 llevan el estilo de las imágenes de WhatsApp (dibujos de los oficios). Las plantillas viven en lib/og-ig.ts.
 * Carrusel: portada (7 que se turnan) → vacantes (4 diseños) → lista (3) → cierre (3). El contenido del feed sigue en lib/linea.ts.
 */
import { render } from "./og";
import { cierre, lista, portada, vacante, type Resumen } from "./og-ig";

export type DatosIG = { id: string; titulo: string; empresa: string; provincia: string; modalidad: string; salario: string; area?: string };
export type ResumenIG = Resumen;
const pieza = (nodo: Parameters<typeof render>[0], origen: string, salida?: number) => render(nodo, 1080, 1350, origen, salida);

/** `posicion` = lugar en el carrusel; `dia` = número del día, para que el mismo lugar no repita diseño al otro día. */
export const vacanteIG2 = (d: DatosIG, posicion: number, dia: number, origen: string, salida?: number) => pieza(vacante({ ...d, salario: d.salario.replace("–", "-") }, posicion, dia), origen, salida);
/** `turno` avanza en cada carrusel (hay dos al día), así la portada no se repite hasta que han salido las siete. */
export const portadaIG2 = (l: ResumenIG[], fecha: string, turno: number, origen: string) => pieza(portada(l, fecha, turno), origen);
export const listaIG2 = (l: ResumenIG[], turno: number, origen: string) => pieza(lista(l, turno), origen);
export const cierreIG2 = (turno: number, origen: string) => pieza(cierre(turno), origen);
