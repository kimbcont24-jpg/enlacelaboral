import { supabase } from "@/integrations/supabase/client";
import { anonId } from "@/lib/motivar-empresas";

/**
 * Encuestas breves a candidatos («Pregunta de la semana»). Regla en la base: sql/2026-12-13-encuestas.sql.
 * - Anónimas: solo el id al azar del navegador. Un voto por pregunta (se puede cambiar).
 * - Los resultados se ven al responder, nunca antes (para no influir en la respuesta).
 * - Preguntas de empresa: si el nombre no es una empresa conocida, queda en revisión hasta que la administradora lo apruebe.
 */

export type ResultadoEncuesta = { total: number; items: { t: string; n: number }[] };
export type Encuesta = {
  id: string;
  pregunta: string;
  ayuda: string | null;
  tipo: "opciones" | "empresa";
  opciones: string[];
  mia: string | null;
  mia_estado: "ok" | "pendiente" | "rechazada" | null;
  resultado: ResultadoEncuesta | null;
};

export async function cargarEncuestas(): Promise<Encuesta[]> {
  const { data, error } = await supabase.rpc("encuestas_publicas" as never, { p_anon: anonId() ?? "" } as never);
  if (error || !Array.isArray(data)) return [];
  return data as unknown as Encuesta[];
}

export type Respuesta = { ok: true; estado: "ok" | "pendiente"; mia: string; resultado: ResultadoEncuesta } | { ok: false; motivo: string };

export async function responderEncuesta(id: string, respuesta: string): Promise<Respuesta> {
  const anon = anonId();
  if (!anon) return { ok: false, motivo: "navegador" };
  const { data, error } = await supabase.rpc("encuesta_responder" as never, { p_anon: anon, p_id: id, p_respuesta: respuesta } as never);
  if (error || !data) return { ok: false, motivo: "conexion" };
  return data as unknown as Respuesta;
}

export async function sugerirEmpresas(q: string): Promise<string[]> {
  if (q.trim().length < 2) return [];
  const { data } = await supabase.rpc("encuesta_empresas" as never, { p_q: q } as never);
  return Array.isArray(data) ? (data as unknown as string[]) : [];
}

export const MOTIVOS: Record<string, string> = {
  navegador: "Tu navegador no deja guardar la respuesta. Prueba con otro.",
  cerrada: "Esta pregunta ya cerró.",
  vacia: "Escribe una respuesta.",
  opcion: "Escoge una de las opciones.",
  datos: "Escribe solo el nombre de la empresa, sin correos, teléfonos ni enlaces.",
  limite: "Ya respondiste muchas por hoy. Vuelve mañana.",
  conexion: "No se pudo guardar. Revisa tu conexión e inténtalo otra vez.",
};

export const pct = (n: number, total: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

/* ───────── Panel de administración ───────── */

export type EncuestaAdmin = {
  id: string; pregunta: string; ayuda: string | null; tipo: "opciones" | "empresa"; opciones: string[];
  activa: boolean; orden: number; minimo: number; created_at: string;
  resultado: ResultadoEncuesta; semana: number;
  pendientes: { clave: string; t: string; n: number }[];
};

export async function encuestasAdmin(): Promise<EncuestaAdmin[]> {
  const { data, error } = await supabase.rpc("encuestas_admin" as never);
  if (error) throw error;
  return (data ?? []) as unknown as EncuestaAdmin[];
}

export async function moderarNombre(encuestaId: string, clave: string, aprobar: boolean, nombre?: string): Promise<boolean> {
  const { error } = await supabase.rpc("encuesta_moderar" as never, { p_encuesta: encuestaId, p_clave: clave, p_aprobar: aprobar, p_nombre: nombre ?? "" } as never);
  return !error;
}

export async function guardarEncuesta(e: { id?: string; pregunta: string; ayuda: string | null; tipo: "opciones" | "empresa"; opciones: string[]; activa: boolean; orden: number }): Promise<boolean> {
  const fila = { pregunta: e.pregunta.trim(), ayuda: e.ayuda?.trim() || null, tipo: e.tipo, opciones: e.tipo === "opciones" ? e.opciones.map((o) => o.trim()).filter(Boolean) : [], activa: e.activa, orden: e.orden };
  const q = e.id
    ? supabase.from("encuestas" as never).update(fila as never).eq("id", e.id)
    : supabase.from("encuestas" as never).insert(fila as never);
  const { error } = await q;
  return !error;
}

export async function cambiarActiva(id: string, activa: boolean): Promise<boolean> {
  const { error } = await supabase.from("encuestas" as never).update({ activa } as never).eq("id", id);
  return !error;
}

export async function borrarEncuesta(id: string): Promise<boolean> {
  const { error } = await supabase.from("encuestas" as never).delete().eq("id", id);
  return !error;
}
