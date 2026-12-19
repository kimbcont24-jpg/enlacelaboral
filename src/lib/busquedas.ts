// Lo más buscado esta semana: se cuentan las palabras buscadas por día, sin guardar quién buscó.
// En la portada solo salen términos buscados al menos 3 veces en 7 días y que además coinciden con
// alguna vacante abierta (así nadie puede «inflar» una palabra rara o grosera a fuerza de buscarla).
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Vacante } from "@/lib/vacantes";

const YA = "enlace-busquedas-contadas";

/** Cuenta una búsqueda (una vez por término y sesión del navegador, para que recargar no sume). */
export function contarBusqueda(q: string | undefined) {
  const t = (q ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  if (typeof window === "undefined" || t.length < 2 || t.length > 40) return;
  try {
    const vistos = new Set<string>(JSON.parse(sessionStorage.getItem(YA) ?? "[]") as string[]);
    if (vistos.has(t)) return;
    vistos.add(t);
    sessionStorage.setItem(YA, JSON.stringify([...vistos].slice(-50)));
  } catch { /* sin almacenamiento: se cuenta igual */ }
  void supabase.rpc("registrar_busqueda" as never, { p_termino: t } as never).then(() => undefined, () => undefined);
}

const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** De los términos de la semana, los que coinciden con vacantes abiertas (vacío si no hay suficientes). Misma cuenta en servidor y navegador. */
export function terminosValidos(terminos: string[], jobs: Pick<Vacante, "titulo" | "area">[], max = 6, minimo = 4): string[] {
  if (!terminos.length || !jobs.length) return [];
  const textos = jobs.map((j) => sinTildes(`${j.titulo} ${j.area}`));
  const validos = terminos.filter((t) => { const s = sinTildes(t); return textos.some((x) => x.includes(s)); }).slice(0, max).map(mayuscula);
  return validos.length >= minimo ? validos : [];
}

/** Los términos más buscados de la semana, tal cual los devuelve la base. */
export async function terminosSemana(): Promise<string[]> {
  const { data, error } = await supabase.rpc("mas_buscado_semana" as never, { p_max: 10 } as never);
  if (error) throw error;
  return ((data ?? []) as unknown as { termino: string; veces: number }[]).map((f) => f.termino);
}

/**
 * Hasta `max` términos reales de la semana que coinciden con vacantes abiertas. Vacío si no hay suficientes.
 * `inicial`: los que vinieron dentro de la página; se muestran mientras llegan la lista y los términos.
 */
export function useMasBuscado(jobs: Vacante[], max = 6, minimo = 4, inicial?: string[] | null): string[] {
  const q = useQuery({ queryKey: ["mas-buscado"], queryFn: terminosSemana, staleTime: 15 * 60_000, retry: false });
  if (inicial && (!jobs.length || q.data === undefined)) return inicial;
  return terminosValidos(q.data ?? [], jobs, max, minimo);
}
