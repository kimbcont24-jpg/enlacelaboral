/* ───────── Instagram · piezas de vacantes (línea aprobada por Kim el 13 dic 2026) ─────────
 * Las plantillas viven en src/lib/linea.ts (las comparte el contenido del feed).
 * Carrusel: portada «N vacantes nuevas hoy» → vacantes (4 versiones que rotan: Ola, Navy, Azul, Blanca)
 * → lista «Vacantes disponibles» → cierre con el enlace.
 */
import { renderLinea, VERSIONES_VACANTE, portadaVacantes, listaVacantes, cierreVacantes, oficioDe, type Vac } from "./linea";

export type DatosIG = { id: string; titulo: string; empresa: string; provincia: string; modalidad: string; tipo: string; salario: string; conSalario: boolean };
export type ResumenIG = { titulo: string; empresa: string; provincia: string; salario: string };
const SIN = "Empresa no indicada";

export const lugarCorto = (p: string) => (p.match(/\(([^)]+)\)/)?.[1] ?? p).trim();
export const iconoDe = oficioDe;
export const NOMBRES_ESTILOS = ["Ola", "Navy", "Azul", "Blanca"];

const aVac = (d: DatosIG): Vac => ({
  titulo: d.titulo.trim(),
  empresa: d.empresa && d.empresa !== SIN ? d.empresa : undefined,
  lugar: lugarCorto(d.provincia),
  modalidad: d.modalidad,
  jornada: `${d.tipo}, ${d.modalidad.toLowerCase()}`,
  salario: d.conSalario ? d.salario.replace(/\s*[–-]\s*/, " - ") : "",
  oficio: oficioDe(d.titulo),
});

/** posicion = lugar en el carrusel; dia = número del día (cambia el punto de partida para que no se repita igual) */
export const vacanteIG2 = (d: DatosIG, posicion: number, dia: number, origen: string) => renderLinea(VERSIONES_VACANTE[(posicion + dia) % VERSIONES_VACANTE.length]!(aVac(d)), origen);
export const vacanteIGEstilo = (d: DatosIG, estilo: number, origen: string) => renderLinea(VERSIONES_VACANTE[estilo % VERSIONES_VACANTE.length]!(aVac(d)), origen);
export const portadaIG2 = (lista: ResumenIG[], fecha: string, _dia: number, origen: string) => renderLinea(portadaVacantes(lista.length, fecha), origen);
export const listaIG2 = (titulos: string[], origen: string) => renderLinea(listaVacantes(titulos), origen);
export const cierreIG2 = (origen: string) => renderLinea(cierreVacantes(), origen);
