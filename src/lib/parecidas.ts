// Vacantes parecidas a una vacante, sin bajar la lista completa (19 dic 2026).
//
// Antes, la página de cada vacante bajaba TODA la lista de vacantes abiertas (≈500 KB) solo para mostrar
// 4 parecidas. Ahora el servidor hace esa misma cuenta con su copia en memoria y manda únicamente las que
// se van a mostrar (/api/vacantes-parecidas). Si la lista ya está en el navegador (la persona viene de
// /vacantes o de la portada), se calcula aquí mismo y no se pide nada.
//
// Las tres funciones de cálculo son las mismas en el servidor y en el navegador: el resultado no cambia.
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { palabras, relevancia } from "@/lib/buscar";
import { raices } from "@/lib/radar-salarial";
import { completar, fetchPublicadas, LISTA_FRESCA_MS, rowToVacante, type FilaLiviana, type Vacante } from "@/lib/vacantes";

type Base = Pick<Vacante, "id" | "titulo" | "area" | "provincia">;

/** Parecidas: primero misma área y misma provincia, luego misma área, luego misma provincia; con palabras del título en común suma. */
export function parecidasA(job: Base, jobs: Vacante[], max = 4): Vacante[] {
  const ps = palabras(job.titulo).filter((w) => w.length > 3);
  const puntos = (j: Vacante) => (j.area === job.area ? 2 : 0) + (j.provincia === job.provincia ? 1.5 : 0) + (ps.length && relevancia(j, ps.slice(0, 1)) >= 2 ? 1 : 0);
  return jobs.filter((j) => j.id !== job.id).map((j) => [j, puntos(j)] as const).filter(([, n]) => n >= 1.5).sort((a, b) => b[1] - a[1] || b[0].creado.localeCompare(a[0].creado)).slice(0, max).map(([j]) => j);
}

/** Cuántas «otras» viajan: la ventana de Aplicar muestra 3 a las que la persona aún no ha aplicado. */
export const MAX_OTRAS = 8;
/** Otras de la misma área o provincia, en el orden de la lista (para «también puedes aplicar a…»). */
export function otrasDe(job: Base, jobs: Vacante[], max = MAX_OTRAS): Vacante[] {
  const salida: Vacante[] = [];
  for (const j of jobs) {
    if (j.id !== job.id && (j.area === job.area || j.provincia === job.provincia)) { salida.push(j); if (salida.length >= max) break; }
  }
  return salida;
}

export type InfoCerrada = { titulo: string; area: string; provincia: string };
/** Abiertas parecidas a una vacante que ya cerró (por palabras del puesto, área y provincia). */
export function parecidasACerrada(info: InfoCerrada, jobs: Vacante[], id: string, max = 5): Vacante[] {
  const st = new Set(raices(info.titulo));
  return jobs
    .filter((j) => j.id !== id)
    .map((j) => ({ j, p: raices(j.titulo).filter((s) => st.has(s)).length * 3 + (j.area === info.area ? 2 : 0) + (j.provincia === info.provincia ? 1 : 0) }))
    .filter((x) => x.p >= 3)
    .sort((a, b) => b.p - a.p)
    .slice(0, max)
    .map((x) => x.j);
}

/** Lo que contesta /api/vacantes-parecidas: los ids en orden y, una sola vez, las filas de esas vacantes. */
export type RespuestaParecidas = { parecidas: string[]; otras?: string[]; info?: InfoCerrada | null; filas: FilaLiviana[] };

async function pedir(id: string, cerrada: boolean): Promise<{ parecidas: Vacante[]; otras: Vacante[]; info: InfoCerrada | null }> {
  const r = await fetch(`/api/vacantes-parecidas?id=${encodeURIComponent(id)}${cerrada ? "&cerrada=1" : ""}`);
  if (!r.ok) throw new Error(`parecidas ${r.status}`);
  const d = (await r.json()) as RespuestaParecidas;
  const porId = new Map((d.filas ?? []).map((f) => [f.id, rowToVacante(completar(f))] as const));
  const lista = (ids?: string[]) => (ids ?? []).map((x) => porId.get(x)).filter((j): j is Vacante => !!j);
  return { parecidas: lista(d.parecidas), otras: lista(d.otras), info: d.info ?? null };
}

/** La lista completa solo si YA está en memoria (no la pide). */
function useListaEnMemoria(): Vacante[] | undefined {
  return useQuery({ queryKey: ["vacantes"], queryFn: fetchPublicadas, enabled: false, staleTime: LISTA_FRESCA_MS, gcTime: 30 * 60_000 }).data;
}

/** Parecidas a una vacante abierta (página de la vacante) y «otras» para la ventana de Aplicar. */
export function useParecidas(job: Base | null): { parecidas: Vacante[]; otras: Vacante[] } {
  const lista = useListaEnMemoria();
  const id = job?.id ?? "";
  // Las copias de respaldo («r-…») solo existen cuando la base está caída: no se le preguntan al servidor.
  const q = useQuery({ queryKey: ["parecidas", id], queryFn: () => pedir(id, false), enabled: !!job && !lista && /^[0-9a-f-]{36}$/i.test(id), staleTime: LISTA_FRESCA_MS, retry: 1 });
  return useMemo(() => {
    if (!job) return { parecidas: [], otras: [] };
    // Con la lista en memoria no hay tope: la ventana de Aplicar elige igual que siempre.
    if (lista) return { parecidas: parecidasA(job, lista), otras: otrasDe(job, lista, Infinity) };
    return { parecidas: q.data?.parecidas ?? [], otras: q.data?.otras ?? [] };
  }, [job, lista, q.data]);
}

/** Datos de una vacante cerrada y las abiertas que más se le parecen (enlace viejo de WhatsApp o Facebook). */
export function useCerrada(id: string): { info: InfoCerrada | null; parecidas: Vacante[] } {
  const lista = useListaEnMemoria();
  const valido = /^[0-9a-f-]{36}$/i.test(id);
  const q = useQuery({ queryKey: ["cerrada", id], queryFn: () => pedir(id, true), enabled: valido, staleTime: LISTA_FRESCA_MS, retry: 1 });
  const info = q.data?.info ?? null;
  const parecidas = useMemo(() => (info && lista ? parecidasACerrada(info, lista, id) : q.data?.parecidas ?? []), [info, lista, q.data, id]);
  return { info, parecidas };
}
