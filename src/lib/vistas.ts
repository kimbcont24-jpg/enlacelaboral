import { supabase } from "@/integrations/supabase/client";

/** Cuenta una vista por persona y sesión, para que la empresa sepa cuánta gente vio su vacante. */
export function registrarVista(id: string, estado: string) {
  if (estado !== "publicada" || typeof window === "undefined") return;
  const k = `enlace-visto-${id}`;
  try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch { /* sin almacenamiento */ }
  // Ojo: la consulta de Supabase solo se envía cuando se espera (then); sin esto nunca salía (28 nov 2026).
  void supabase.rpc("registrar_vista", { p_vacante: id }).then(({ error }) => {
    if (error) { try { sessionStorage.removeItem(k); } catch { /* nada */ } }
  });
}

/**
 * Vistas de una vacante. `siempre` nunca se reinicia (cuenta desde el 28 nov 2026, cuando empezó el registro).
 * `total` = últimos 30 días (se mantiene el nombre para no romper lo que ya lo usa), `antes` = los 30 días previos.
 */
export type Vistas = { siempre: number; total: number; antes: number; semana: number; porDia: Record<string, number> };

/** Todas las vistas de las vacantes de la empresa, desde siempre, agrupadas por vacante. */
export async function cargarVistas(): Promise<Record<string, Vistas>> {
  const { data, error } = await supabase.rpc("vistas_mis_vacantes", { p_dias: 3650 });
  if (error || !data) return {};
  const dia = (d: number) => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
  const hace7 = dia(7), hace30 = dia(30), hace60 = dia(60);
  const out: Record<string, Vistas> = {};
  for (const f of data) {
    const v = (out[f.vacante_id] ??= { siempre: 0, total: 0, antes: 0, semana: 0, porDia: {} });
    v.siempre += f.n;
    if (f.dia >= hace30) v.total += f.n;
    else if (f.dia >= hace60) v.antes += f.n;
    if (f.dia >= hace7) v.semana += f.n;
    v.porDia[f.dia] = (v.porDia[f.dia] ?? 0) + f.n;
  }
  return out;
}

/** Suma de todas las vacantes. */
export function sumarVistas(vs: Record<string, Vistas>) {
  const t = { siempre: 0, mes: 0, antes: 0, semana: 0 };
  for (const v of Object.values(vs)) { t.siempre += v.siempre; t.mes += v.total; t.antes += v.antes; t.semana += v.semana; }
  return t;
}

const HITOS = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];

/**
 * Próxima meta de vistas. Psicología: una meta cercana y visible (efecto de meta próxima)
 * motiva más que un número suelto; el total acumulado nunca baja, así que solo se ve progreso.
 */
export function hitoVistas(n: number) {
  const siguiente = HITOS.find((h) => h > n) ?? Math.ceil((n + 1) / 100000) * 100000;
  const anterior = [...HITOS].reverse().find((h) => h <= n) ?? 0;
  return { anterior, siguiente, falta: siguiente - n, pct: Math.round(((n - anterior) / Math.max(1, siguiente - anterior)) * 100) };
}
