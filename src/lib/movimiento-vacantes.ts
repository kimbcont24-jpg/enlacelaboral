import { supabase } from "@/integrations/supabase/client";
import { SELECT, rowToVacante, type Vacante, type VacanteRow } from "@/lib/vacantes";

/**
 * Movimiento de cada vacante para el panel (25 dic 2026): vistas, vistas de la semana y aplicaciones.
 * La suma y el orden los hace la base (`admin_vacantes_movimiento`, solo admin); aquí llegan solo las que se ven.
 */
export type GrupoVacante = "visibles" | "vencidas" | "revision" | "pausada" | "cerrada" | "todas";
export type OrdenVacante = "recientes" | "mas" | "semana" | "menos" | "apps" | "frias";
export type FiltroMovimiento = { q: string; grupo: GrupoVacante; orden: OrdenVacante };
/** `via`: formulario = se aplica en Enlace · correo = en Enlace o directo a la empresa · fuera = Enlace no ve si aplicaron. */
export type MovVacante = { id: string; v: number; s: number; a: number; via: "formulario" | "correo" | "fuera" };
export type Movimientos = { total: number; vistas: number; semana: number; apps: number; sin_vistas: number; grupos: Record<string, number>; porId: Record<string, MovVacante> };

export const POR_PAGINA = 50;
export const FILTRO_INICIAL: FiltroMovimiento = { q: "", grupo: "visibles", orden: "recientes" };
/** Desde aquí un 0 ya dice algo: con pocas vistas es normal que nadie haya aplicado. */
export const VISTAS_PARA_JUZGAR = 30;

export async function pedirMovimiento(f: FiltroMovimiento, n: number): Promise<{ mov: Movimientos; vacantes: Vacante[] }> {
  const { data, error } = await supabase.rpc("admin_vacantes_movimiento" as never, { p_q: f.q, p_estado: f.grupo, p_orden: f.orden, p_desde: 0, p_n: n } as never);
  if (error || !data) throw new Error(error?.message ?? "sin datos");
  const { filas, ...resto } = data as unknown as Omit<Movimientos, "porId"> & { filas: MovVacante[] };
  const ids = filas.map((x) => x.id);
  const tandas: string[][] = [];
  for (let i = 0; i < ids.length; i += 100) tandas.push(ids.slice(i, i + 100));
  const partes = await Promise.all(tandas.map((t) => supabase.from("vacantes").select(SELECT).in("id", t)));
  const mal = partes.find((p) => p.error);
  if (mal) throw new Error(mal.error!.message);
  const fila = new Map(partes.flatMap((p) => (p.data ?? []) as unknown as VacanteRow[]).map((r) => [r.id, r]));
  return {
    mov: { ...resto, porId: Object.fromEntries(filas.map((x) => [x.id, x])) },
    vacantes: ids.flatMap((id) => { const r = fila.get(id); return r ? [rowToVacante(r)] : []; }),
  };
}
