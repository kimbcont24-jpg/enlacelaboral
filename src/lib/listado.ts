// El orden y los filtros del listado de /vacantes, en un solo lugar (19 dic 2026).
//
// Lo usan la página (en el navegador) y el servidor, que ahora manda con la página las primeras 30 vacantes ya
// ordenadas: así el listado se ve desde el primer momento en vez de «Cargando vacantes…» hasta que baja la lista
// completa. Como es la misma función, lo que manda el servidor es exactamente lo que después arma el navegador.
import { filtrarJobs, filtrosVacios, type Filtros } from "@/components/site/Filtros";
import { palabras, relevancia } from "@/lib/buscar";
import { claridad } from "@/lib/claridad";
import { esDeLinkedIn, fetchPublicadas, propiasPrimero, type Vacante } from "@/lib/vacantes";

export type Orden = "reciente" | "salario" | "claridad" | "parati";
export type BusquedaListado = { q?: string; provincia?: string; area?: string; modalidad?: string; tipo?: string; experiencia?: string; salarioMin?: string; incl?: string; fecha?: string; claras?: string };

// En la dirección se escribe «semana» (un «7» suelto se vería como %227%22); el filtro usa 7 días.
export const fechaFiltro = (f?: string) => (f === "semana" ? "7" : f);

/** Los filtros con los que abre la página según la dirección. */
export const filtrosDeBusqueda = (s: BusquedaListado): Filtros => ({ ...filtrosVacios, area: s.area ?? "", provincia: s.provincia ?? "", modalidad: s.modalidad ?? "", tipo: s.tipo ?? "", experiencia: s.experiencia ?? "", salarioMin: s.salarioMin ?? "", incl: s.incl ?? "", fecha: fechaFiltro(s.fecha) ?? "", conSalario: "", ...(s.claras === "si" ? { claras: "si" } : {}) });

// Las claves con que se ordena cada vacante (día de publicación en hora de RD y claridad) se calculan una sola vez.
// Antes se recalculaban en cada comparación: ordenar ~2,600 vacantes eran decenas de miles de fechas y de cuentas de
// claridad, cada vez que se abría el listado o se tocaba un filtro. El orden que sale es exactamente el mismo.
const CLAVES = new WeakMap<Vacante, { dia: number; clara: number; puntos: number }>();
function claves(j: Vacante) {
  let c = CLAVES.get(j);
  if (!c) {
    const cl = claridad(j);
    // Día calendario de RD (UTC−4) como número: ordena igual que la fecha escrita «2026-12-19».
    c = { dia: Math.floor((new Date(j.creado).getTime() - 4 * 3600e3) / 864e5), clara: Number(cl.puntos === cl.total), puntos: cl.puntos };
    CLAVES.set(j, c);
  }
  return c;
}

/** Cuántas destacadas abren el listado (Kim, 23 dic 2026). Antes salían todas arriba y tapaban las de hoy con vacantes de semanas. */
export const DESTACADAS_ARRIBA = 3;
const diaHoy = () => Math.floor((Date.now() - 4 * 3600e3) / 864e5);

/**
 * Las destacadas que abren hoy: una por empresa, y cada día le toca a las tres empresas siguientes, para que todas tengan su turno.
 * Las demás conservan su etiqueta y van en su lugar por fecha. Las de LinkedIn no abren el listado.
 */
export function destacadasDelDia(lista: Vacante[], dia = diaHoy()): Vacante[] {
  const porEmpresa = new Map<string, Vacante[]>();
  for (const j of lista) {
    if (!j.destacada || esDeLinkedIn(j)) continue;
    const k = j.empresa.trim().toLowerCase();
    const g = porEmpresa.get(k);
    if (g) g.push(j); else porEmpresa.set(k, [j]);
  }
  // Orden fijo por nombre: así el turno no salta cuando entra una vacante nueva de la misma empresa.
  const empresas = [...porEmpresa.keys()].sort();
  const n = empresas.length, cuantas = Math.min(DESTACADAS_ARRIBA, n);
  return Array.from({ length: cuantas }, (_, i) => {
    const paso = dia * DESTACADAS_ARRIBA + i, g = porEmpresa.get(empresas[paso % n]!)!;
    // Si la empresa tiene varias, en cada vuelta sale otra.
    return g[Math.floor(paso / n) % g.length]!;
  });
}

/** Cuántas de las primeras son las destacadas del día (para saber dónde empiezan las más nuevas). */
export function cuantasAbren(lista: Vacante[]): number {
  let n = 0;
  while (n < DESTACADAS_ARRIBA && lista[n]?.destacada) n++;
  return n;
}

export function resultadosListado(jobs: Vacante[], filtros: Filtros, query: string, orden: Orden, afin: Map<string, { puntos: number }>): Vacante[] {
  const filtradas = filtrarJobs(jobs, filtros, query);
  // Con búsqueda escrita, primero las que lo dicen en el título y luego las que lo mencionan en el texto.
  const ps = palabras(query);
  const rel = new Map(ps.length ? filtradas.map((j) => [j.id, relevancia(j, ps)] as const) : []);
  const porRel = (a: { id: string }, b: { id: string }) => (rel.get(b.id) ?? 0) - (rel.get(a.id) ?? 0);
  const list = ps.length ? [...filtradas].sort(porRel) : filtradas;
  if (orden === "parati") return propiasPrimero([...list].sort((a, b) => porRel(a, b) || (afin.get(b.id)?.puntos ?? 0) - (afin.get(a.id)?.puntos ?? 0) || b.creado.localeCompare(a.creado)));
  if (orden === "salario") return [...list].sort((a, b) => b.salarioMin - a.salarioMin);
  if (orden === "claridad") return [...list].sort((a, b) => claves(b).puntos - claves(a).puntos);
  // Más recientes: dentro del mismo día, las vacantes claras 6/6 salen primero (premio a la transparencia).
  // Las de LinkedIn no ocupan las primeras 6 y entran de una en una entre las propias (pedido de Kim, 28 nov).
  const recientes = [...list].sort((a, b) => porRel(a, b) || claves(b).dia - claves(a).dia || claves(b).clara - claves(a).clara || b.creado.localeCompare(a.creado));
  // Con una búsqueda escrita, solo abren las destacadas que responden tan bien como la mejor.
  const tope = ps.length && recientes[0] ? rel.get(recientes[0].id) ?? 0 : 0;
  const arriba = destacadasDelDia(ps.length ? recientes.filter((j) => (rel.get(j.id) ?? 0) === tope) : recientes);
  if (!arriba.length) return propiasPrimero(recientes);
  const ids = new Set(arriba.map((j) => j.id));
  return [...arriba, ...propiasPrimero(recientes.filter((j) => !ids.has(j.id)), 6 - arriba.length)];
}

/** Cuántas se muestran de entrada (y cuántas suma «Ver más»). */
export const TANDA_LISTADO = 30;

export type PrimerasListado = { lista: Vacante[]; total: number; todas: number };

/**
 * Solo servidor: la primera tanda del listado para esa dirección, con el total de resultados.
 * Si la lista no está a tiempo (1.5 s), no se manda nada y la página carga como antes.
 */
export async function primerasDelListado(s: BusquedaListado): Promise<PrimerasListado | null> {
  if (typeof window !== "undefined") return null;
  try {
    const jobs = await Promise.race([fetchPublicadas(), new Promise<null>((ok) => setTimeout(() => ok(null), 1500))]);
    if (!jobs || !jobs.length) return null;
    const r = resultadosListado(jobs, filtrosDeBusqueda(s), s.q ?? "", "reciente", new Map());
    return { lista: r.slice(0, TANDA_LISTADO), total: r.length, todas: jobs.length };
  } catch { return null; }
}
