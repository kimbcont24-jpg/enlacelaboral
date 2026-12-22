/**
 * Insignias de habilidad en el navegador: lo que la persona ganó (va en su CV y viaja con su cuenta), las pruebas que
 * dejó a medias y su resultado por área, que es privado y se queda en este dispositivo.
 */
import { useEffect, useState } from "react";
import { cvVacio, guardarCV, leerCV, EVENTO_CV, EVENTO_CV_REMOTO, type CV } from "./cv";
import { esInsignia, infoPrueba, pruebasParaPuesto, type Insignia, type InfoPrueba, type Nivel, type PruebaInsignia } from "./insignias-datos";

export * from "./insignias-datos";

/** Prueba pedida y todavía sin resultado (solo en este navegador). */
export type Pendiente = { ref: string; prueba: PruebaInsignia; url: string; pedida: string };
/** Resultado privado: lo ve la persona, nunca la empresa. */
export type ResultadoPrivado = { ref: string; prueba: PruebaInsignia; nivel: Nivel | null; fecha: string; puntos: number; maximo: number; areas: { area: string; puntos: number; maximo: number }[]; alertas: string[] };

const CLAVE_PEND = "enlace-insignias-pendientes";
const CLAVE_RES = "enlace-insignias-resultados";
export const EVENTO_INSIGNIAS = "enlace-insignias-cambio";

function leerLista<T extends { ref: string; prueba: PruebaInsignia }>(clave: string): T[] {
  try {
    const l = JSON.parse(localStorage.getItem(clave) ?? "[]") as T[];
    return Array.isArray(l) ? l.filter((p) => p && typeof p.ref === "string" && infoPrueba(p.prueba)) : [];
  } catch {
    return [];
  }
}
function guardarLista(clave: string, l: unknown[]) {
  try { localStorage.setItem(clave, JSON.stringify(l)); } catch { /* sin almacenamiento */ }
  window.dispatchEvent(new Event(EVENTO_INSIGNIAS));
}

export const leerPendientes = () => leerLista<Pendiente>(CLAVE_PEND);
export function agregarPendiente(p: Pendiente) {
  guardarLista(CLAVE_PEND, [p, ...leerPendientes().filter((x) => x.ref !== p.ref && x.prueba !== p.prueba)].slice(0, 12));
}
export function quitarPendiente(ref: string) {
  guardarLista(CLAVE_PEND, leerPendientes().filter((x) => x.ref !== ref));
}

export const leerResultados = () => leerLista<ResultadoPrivado>(CLAVE_RES).filter((r) => Array.isArray(r.areas));
/** Guarda el último resultado de cada prueba. */
export function guardarResultado(r: ResultadoPrivado) {
  guardarLista(CLAVE_RES, [r, ...leerResultados().filter((x) => x.prueba !== r.prueba)].slice(0, 12));
}

export function insigniasDe(cv: CV | null): Insignia[] {
  const l = cv?.insignias;
  return Array.isArray(l) ? l.filter(esInsignia) : [];
}

/** Guarda la insignia en el CV: una por prueba, se queda la de mejor nivel (o la más nueva si empatan). */
export function guardarInsignia(i: Insignia) {
  const cv = leerCV() ?? cvVacio;
  const otras = insigniasDe(cv).filter((x) => x.prueba !== i.prueba);
  const previa = insigniasDe(cv).find((x) => x.prueba === i.prueba);
  const gana = previa && previa.nivel === "destacado" && i.nivel === "solido" ? previa : i;
  guardarCV({ ...cv, insignias: [...otras, gana] });
  window.dispatchEvent(new Event(EVENTO_INSIGNIAS));
  // Las pantallas con el CV abierto (Mi CV) lo vuelven a leer para no pisar la insignia.
  window.dispatchEvent(new Event(EVENTO_CV_REMOTO));
}

/** Insignias del CV, pruebas a medias y resultados, al día con los cambios de otras pestañas o de la cuenta. */
export function useInsignias() {
  const [estado, setEstado] = useState<{ ganadas: Insignia[]; pendientes: Pendiente[]; resultados: ResultadoPrivado[]; listo: boolean }>({ ganadas: [], pendientes: [], resultados: [], listo: false });
  useEffect(() => {
    const leer = () => setEstado({ ganadas: insigniasDe(leerCV()), pendientes: leerPendientes(), resultados: leerResultados(), listo: true });
    leer();
    const evs = [EVENTO_INSIGNIAS, EVENTO_CV, EVENTO_CV_REMOTO, "storage"];
    evs.forEach((e) => window.addEventListener(e, leer));
    return () => evs.forEach((e) => window.removeEventListener(e, leer));
  }, []);
  return estado;
}

/** Pruebas que más le sirven según el puesto que busca (las demás van después). */
export const ordenarPorPuesto = (puesto: string): InfoPrueba[] => pruebasParaPuesto(puesto).orden;
