import { filtrarLanding, landingCombo, nombreCorto, provinciasCombo, tituloLanding, type Landing } from "@/lib/empleos";
import type { FilaMetrica } from "@/lib/espacios-marcas";
import { piezaGrupo, todosLosGrupos, type TipoGrupo } from "@/lib/grupos";
import { claveGrupo, type Canal } from "@/lib/grupos-enlace";
import { supabase } from "@/integrations/supabase/client";
import type { Vacante } from "@/lib/vacantes";

/** Cuentas de Admin → Crecer → Compartir por grupos (23 dic 2026). */
export type Ficha = { slug: string; landing: Landing; tipo: TipoGrupo | "combinacion"; nombre: string; titulo: string; vacantes: Vacante[]; total: number; nuevas: number };

export const MINIMO = 3; // con menos vacantes no vale la pena llamar a un grupo
const TRES_DIAS = 3 * 864e5;
const ficha = (landing: Landing, tipo: Ficha["tipo"], nombre: string, vacantes: Vacante[]): Ficha => {
  const corte = Date.now() - TRES_DIAS;
  return { slug: landing.slug, landing, tipo, nombre, titulo: tituloLanding(landing), vacantes, total: vacantes.length, nuevas: vacantes.filter((v) => new Date(v.creado).getTime() >= corte).length };
};
const porTotal = (a: Ficha, b: Ficha) => b.total - a.total;

export const fichasDe = (jobs: Vacante[]): Ficha[] => todosLosGrupos().map((g) => ficha(g.landing, g.tipo, g.nombre, filtrarLanding(g.landing, jobs))).filter((f) => f.total >= MINIMO).sort(porTotal);

/** Un grupo cruzado con cada provincia. */
export function combinar(base: Ficha): Ficha[] {
  if (base.tipo === "provincia" || base.tipo === "combinacion") return [];
  const por = new Map<string, Vacante[]>();
  for (const v of base.vacantes) por.set(v.provincia, [...(por.get(v.provincia) ?? []), v]);
  return provinciasCombo.map((p) => ficha(landingCombo(base.landing, p), "combinacion", `${base.nombre} en ${nombreCorto(p.nombre)}`, por.get(p.nombre) ?? [])).filter((f) => f.total > 0).sort(porTotal);
}
export const todasLasCombinaciones = (fichas: Ficha[]) => fichas.flatMap(combinar).filter((f) => f.total >= MINIMO).sort(porTotal);

/* ───────── Lo compartido y lo que trajo ───────── */

export type Historia = { veces: number; ultimo: string; llegaron: number; porCanal: Partial<Record<Canal, { veces: number; llegaron: number }>> };
/** Del contador: `vistas` = gente que llegó por el enlace; `clics` = veces que Kim marcó «Ya lo compartí». */
export function historiaDe(filas: FilaMetrica[]): Map<string, Historia> {
  const m = new Map<string, Historia>();
  for (const f of filas) {
    const h = m.get(f.espacio) ?? { veces: 0, ultimo: "", llegaron: 0, porCanal: {} };
    const canal = f.marca.slice("canal-".length) as Canal, c = h.porCanal[canal] ?? { veces: 0, llegaron: 0 };
    c.veces += f.clics; c.llegaron += f.vistas; h.porCanal[canal] = c;
    h.veces += f.clics; h.llegaron += f.vistas;
    if (f.clics > 0 && f.dia > h.ultimo) h.ultimo = f.dia;
    m.set(f.espacio, h);
  }
  return m;
}
export async function marcarCompartido(slug: string, canal: Canal): Promise<void> {
  const { error } = await supabase.rpc("registrar_anuncio" as never, { p_marca: `canal-${canal}`, p_espacio: claveGrupo(slug), p_tipo: "clic" } as never);
  if (error) throw error;
}

export const hoyRD = (atras = 0) => new Date(Date.now() - atras * 864e5).toLocaleDateString("en-CA", { timeZone: "America/Santo_Domingo" });
export function haceCuanto(dia: string): string {
  if (!dia) return "Sin compartir";
  const d = Math.round((Date.parse(hoyRD()) - Date.parse(dia)) / 864e5);
  return d <= 0 ? "Compartido hoy" : d === 1 ? "Compartido ayer" : `Compartido hace ${d} días`;
}

/**
 * Qué compartir hoy: con vacantes nuevas, sin compartir en los últimos 7 días y distintos entre sí. Pesa más lo fresco que lo grande: si no, siempre ganarían Ventas y Supervisores
 * (si dos grupos tienen casi las mismas vacantes, sale uno solo). Lo que ya trajo gente sube.
 */
export function sugerencias(fichas: Ficha[], combos: Ficha[], historia: Map<string, Historia>, cuantas = 6): Ficha[] {
  const corte = hoyRD(6);
  const cupo: Record<Ficha["tipo"], number> = { oficio: 3, area: 1, oportunidad: 1, provincia: 0, combinacion: 1 };
  const nota = (f: Ficha) => { const h = historia.get(claveGrupo(f.slug)); return Math.min(f.nuevas, 12) * 3 + (f.nuevas / f.total) * 40 + Math.min(f.total, 80) / 4 + (h?.veces ? Math.min(h.llegaron / h.veces, 60) : 0); };
  // Los niveles juntan puestos muy distintos («Operativos», 800 vacantes): no llaman a nadie en particular.
  const candidatas = [...fichas, ...combos.filter((c) => c.total >= 8)].filter((f) => f.nuevas > 0 && f.landing.tipo !== "nivel" && !(f.landing.tipo === "combo" && f.landing.base.tipo === "nivel") && (historia.get(claveGrupo(f.slug))?.ultimo ?? "") < corte).map((f) => [f, nota(f)] as const).sort((a, b) => b[1] - a[1]);
  const elegidas: Ficha[] = [];
  for (const [f] of candidatas) {
    if (elegidas.length >= cuantas) break;
    if (!cupo[f.tipo]) continue;
    const ids = new Set(f.vacantes.map((v) => v.id));
    if (elegidas.some((e) => { const comunes = e.vacantes.filter((v) => ids.has(v.id)).length; return comunes / Math.min(e.total, f.total) > 0.4; })) continue;
    cupo[f.tipo]--; elegidas.push(f);
  }
  return elegidas;
}

export const iconoDe = (f: Ficha) => (f.tipo === "provincia" ? null : piezaGrupo(f.landing).trazos);
