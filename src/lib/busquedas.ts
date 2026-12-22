// Lo más buscado esta semana: se cuentan las palabras buscadas por día, sin guardar quién buscó.
// En la portada solo salen términos buscados al menos 3 veces en 7 días y que además coinciden con
// alguna vacante abierta (así nadie puede «inflar» una palabra rara o grosera a fuerza de buscarla).
// Las calcula el servidor y viajan dentro del inicio (lib/paquete-portada): el navegador no pregunta nada.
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

/**
 * Completa lo que la gente escribe a medias para abarcar más («cajer» por cajero y cajera): si no es una palabra de ningún
 * título, toma la más repetida que empieza así. «cajer» → «cajero».
 */
function completar(t: string, palabras: Map<string, number>): string {
  const s = sinTildes(t);
  if (s.length < 4 || /\s/.test(s) || palabras.has(s)) return t;
  let mejor = "", veces = 0;
  for (const [p, n] of palabras) if (n > veces && p.startsWith(s) && p.length <= s.length + 2) { mejor = p; veces = n; }
  return mejor || t;
}

/**
 * De los términos de la semana, los que coinciden con vacantes abiertas (vacío si no hay suficientes). Misma cuenta en servidor y navegador.
 * No se repiten por una tilde («médico» y «medico» son lo mismo: queda el que la lleva) ni salen cortados.
 */
export function terminosValidos(terminos: string[], jobs: Pick<Vacante, "titulo" | "area">[], max = 6, minimo = 4): string[] {
  if (!terminos.length || !jobs.length) return [];
  const textos = jobs.map((j) => sinTildes(`${j.titulo} ${j.area}`));
  const palabras = new Map<string, number>();
  for (const j of jobs) for (const p of sinTildes(j.titulo).split(/[^a-zñ]+/)) if (p.length > 3) palabras.set(p, (palabras.get(p) ?? 0) + 1);
  const salen = new Map<string, string>();
  for (const cual of terminos) {
    const s = sinTildes(cual);
    if (!textos.some((x) => x.includes(s))) continue;
    const t = completar(cual, palabras), k = sinTildes(t), ya = salen.get(k);
    if (!ya || (ya === sinTildes(ya) && t !== k)) salen.set(k, t);
  }
  const validos = [...salen.values()].slice(0, max).map(mayuscula);
  return validos.length >= minimo ? validos : [];
}

/** Los términos más buscados de la semana, tal cual los devuelve la base. */
export async function terminosSemana(): Promise<string[]> {
  const { data, error } = await supabase.rpc("mas_buscado_semana" as never, { p_max: 10 } as never);
  if (error) throw error;
  return ((data ?? []) as unknown as { termino: string; veces: number }[]).map((f) => f.termino);
}
