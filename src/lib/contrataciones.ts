import { supabase } from "@/integrations/supabase/client";
import { anonId } from "@/lib/motivar-empresas";

/**
 * Contrataciones: cómo nos enteramos de que alguien consiguió empleo por Enlace Laboral.
 * - El candidato lo cuenta (seguimiento a los 7 días, botón «¿Conseguiste empleo?» o al dejar las alertas).
 * - La empresa lo confirma (etapa «contratado» o al cerrar la vacante).
 * - La administradora lo registra a mano.
 * Nada de esto envía correos. Regla en la base: sql/2026-12-05-contrataciones.sql.
 */

export type Resultado = "sin_respuesta" | "entrevista" | "contratado" | "no_avanzo";
export type Momento = "seguimiento" | "boton" | "baja_alerta";
export type PorEnlace = "si" | "no" | "nose";

/** Respuesta anónima a «¿Cómo te fue?»: solo la vacante y el resultado, sin nombre ni contacto. */
export async function guardarResultado(vacanteId: string, resultado: Resultado, dias: number): Promise<void> {
  const anon = anonId();
  if (!anon) return;
  try { await supabase.rpc("resultado_aplicacion" as never, { p_vacante: vacanteId, p_anon: anon, p_resultado: resultado, p_dias: dias } as never); } catch { /* sin conexión: no pasa nada */ }
}

export type ReporteContratacion = {
  momento: Momento;
  vacanteId?: string;
  puesto?: string;
  empresa?: string;
  porEnlace?: PorEnlace;
  aplicoAt?: string;
  permiso?: boolean;
  nombre?: string;
  contacto?: string;
  comentario?: string;
};

export async function reportarContratacion(r: ReporteContratacion): Promise<boolean> {
  const anon = anonId();
  if (!anon) return false;
  const p = {
    anon,
    momento: r.momento,
    vacante_id: r.vacanteId ?? "",
    puesto: r.puesto ?? "",
    empresa: r.empresa ?? "",
    por_enlace: r.porEnlace ?? "si",
    aplico_at: r.aplicoAt ?? "",
    permiso: r.permiso ? "true" : "false",
    // Nombre y contacto solo viajan si la persona dio permiso.
    nombre: r.permiso ? (r.nombre ?? "") : "",
    contacto: r.permiso ? (r.contacto ?? "") : "",
    comentario: r.comentario ?? "",
  };
  const { data, error } = await supabase.rpc("reportar_contratacion" as never, { p } as never);
  return !error && data === true;
}

export type MotivoBaja = "empleo" | "muchos_correos" | "no_me_sirven" | "otro";
export const MOTIVOS_BAJA: { v: MotivoBaja; t: string }[] = [
  { v: "empleo", t: "Ya conseguí empleo" },
  { v: "muchos_correos", t: "Recibo demasiados correos" },
  { v: "no_me_sirven", t: "Las vacantes no eran para mí" },
  { v: "otro", t: "Otro motivo" },
];
export async function guardarMotivoBaja(token: string, motivo: MotivoBaja): Promise<void> {
  try { await supabase.rpc("baja_motivo" as never, { p_token: token, p_motivo: motivo } as never); } catch { /* nada */ }
}

export type CierreResultado = "enlace" | "otra_via" | "no_cubierta";
export async function guardarCierre(vacanteId: string, resultado: CierreResultado, cuantos: number): Promise<void> {
  try { await supabase.rpc("cierre_vacante" as never, { p_vacante: vacanteId, p_resultado: resultado, p_cuantos: cuantos } as never); } catch { /* nada */ }
}

/* ───────── Panel de administración ───────── */

export type Contratacion = {
  id: string; created_at: string; fuente: "candidato" | "empresa" | "admin"; momento: string; por_enlace: PorEnlace;
  vacante_id: string | null; aplicacion_id: string | null; empresa_id: string | null;
  puesto: string | null; empresa: string | null; area: string | null; provincia: string | null;
  aplico_at: string | null; cuantos: number; nombre: string | null; contacto: string | null;
  permiso_historia: boolean; comentario: string | null; vista: boolean;
};

export const FUENTES: Record<Contratacion["fuente"], { t: string; nota: string; clase: string }> = {
  empresa: { t: "Confirmada por la empresa", nota: "La empresa lo marcó en su panel", clase: "bg-success/10 text-success" },
  candidato: { t: "La contó el candidato", nota: "La persona lo dijo en el sitio", clase: "bg-[#1d6ff2]/10 text-[#1557c4]" },
  admin: { t: "Registrada por ti", nota: "La anotaste a mano", clase: "bg-[#c27803]/10 text-[#8a5200]" },
};
export const MOMENTOS: Record<string, string> = {
  seguimiento: "Respondió «¿Cómo te fue?»",
  boton: "Botón «¿Conseguiste empleo?»",
  baja_alerta: "Al dejar las alertas",
  etapa: "Etapa «Contratado» del panel",
  cierre: "Al cerrar la vacante",
  manual: "Registro manual",
};

/**
 * Personas contratadas sin contar dos veces: si la empresa y el candidato hablan de la misma vacante,
 * la del candidato no suma (queda como «coincide con la empresa»).
 */
export function resumir(filas: Contratacion[]) {
  const deEnlace = filas.filter((f) => f.por_enlace === "si");
  const vacantesEmpresa = new Set(deEnlace.filter((f) => f.fuente === "empresa" && f.vacante_id).map((f) => f.vacante_id));
  const coincide = (f: Contratacion) => f.fuente === "candidato" && !!f.vacante_id && vacantesEmpresa.has(f.vacante_id);
  const cuentan = deEnlace.filter((f) => !coincide(f));
  const suma = (l: Contratacion[]) => l.reduce((n, f) => n + (f.cuantos || 1), 0);
  const dias = deEnlace.filter((f) => f.aplico_at).map((f) => Math.max(0, Math.round((new Date(f.created_at).getTime() - new Date(f.aplico_at!).getTime()) / 864e5)));
  const hace30 = Date.now() - 30 * 864e5;
  return {
    total: suma(cuentan),
    porEmpresa: suma(cuentan.filter((f) => f.fuente === "empresa")),
    porCandidato: suma(cuentan.filter((f) => f.fuente === "candidato")),
    porAdmin: suma(cuentan.filter((f) => f.fuente === "admin")),
    ambas: deEnlace.filter(coincide).length,
    ultimos30: suma(cuentan.filter((f) => new Date(f.created_at).getTime() >= hace30)),
    diasPromedio: dias.length ? Math.round(dias.reduce((a, b) => a + b, 0) / dias.length) : null,
    historias: filas.filter((f) => f.permiso_historia).length,
    otraVia: filas.filter((f) => f.por_enlace !== "si").length,
    coincide,
    cuentan,
  };
}

export function agrupar(filas: Contratacion[], campo: "empresa" | "area" | "provincia", max = 6): { nombre: string; n: number }[] {
  const m = new Map<string, number>();
  for (const f of filas) { const k = (f[campo] ?? "").trim(); if (k) m.set(k, (m.get(k) ?? 0) + (f.cuantos || 1)); }
  return [...m].map(([nombre, n]) => ({ nombre, n })).sort((a, b) => b.n - a.n).slice(0, max);
}
