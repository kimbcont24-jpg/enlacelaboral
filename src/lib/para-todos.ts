// «Empleo para todas las personas»: cuántas vacantes hay en cada caso y cuáles se enseñan primero (22 dic 2026).
//
// La misma cuenta la usan el servidor (la manda dentro de la página, ver lib/paquete-portada) y el navegador cuando la persona
// elige su provincia. Sin listas aparte: lo que dice el número es lo que sale en /vacantes con el mismo filtro.
import { COMPROMISOS, enCamino, etiquetaCompromiso, revisarVacante, type Compromiso } from "@/lib/inclusion";
import { propiasPrimero, type Vacante } from "@/lib/vacantes";

export type FilaCaso = Pick<Vacante, "id" | "titulo" | "empresa" | "provincia" | "salario">;
export type CuentaCaso = { n: number; filas: FilaCaso[] };
export type ResumenParaTodos = {
  /** Cuándo se armó: si la página llega vieja de la CDN, el navegador pide una al día (/api/para-todos). */
  hora: number;
  total: number;
  /** Las que no piden edad, sexo, foto, estado civil, rasgos físicos ni religión. */
  limpias: number;
  casos: Record<Compromiso, CuentaCaso>;
};

const FILAS = 4;

/** Las de un caso (y una provincia). Primero las que llevan la marca, después lo más reciente. */
export function contarCaso(jobs: Vacante[], id: Compromiso, provincia = ""): CuentaCaso {
  const suyas = propiasPrimero(jobs.filter((j) => enCamino(j, id) && (!provincia || j.provincia === provincia)));
  const marca = etiquetaCompromiso(id);
  const orden = [...suyas.filter((j) => j.categorias.includes(marca)), ...suyas.filter((j) => !j.categorias.includes(marca))];
  return { n: suyas.length, filas: orden.slice(0, FILAS).map(({ id, titulo, empresa, provincia, salario }) => ({ id, titulo, empresa, provincia, salario })) };
}

export function contarParaTodos(jobs: Vacante[]): ResumenParaTodos {
  return {
    hora: Date.now(), total: jobs.length,
    limpias: jobs.filter((j) => !revisarVacante(j).length).length,
    casos: Object.fromEntries(COMPROMISOS.map((c) => [c.id, contarCaso(jobs, c.id)])) as Record<Compromiso, CuentaCaso>,
  };
}
