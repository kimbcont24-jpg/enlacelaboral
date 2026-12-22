import { supabase } from "@/integrations/supabase/client";
import type { Contexto } from "@/components/insignias/Material";
import { IDS_PRUEBA, infoPrueba, type Nivel, type PruebaInsignia } from "./insignias-datos";
import type { PuntosArea } from "./insignias-areas";

/**
 * Pruebas de insignias de Enlace Laboral. Segunda generación (22 dic 2026): situaciones de trabajo por áreas.
 *
 * El banco de situaciones y la corrección están SOLO en la base de datos (funciones insignia2_*): el navegador
 * recibe el enunciado, el material y las opciones ya mezcladas, y nunca sabe cuál es la buena.
 * Las pruebas de la primera generación (12 preguntas) siguen siendo válidas y verificables: `version` dice cuál es cuál.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type EstadoInsignia = {
  ref: string;
  prueba: PruebaInsignia;
  estado: "pendiente" | "en_curso" | "terminada" | "vencida" | "cancelada";
  nivel: Nivel | null;
  nombre: string | null;
  fecha: string | null;
  /** 1: prueba de 12 preguntas (hasta dic 2026). 2: 16 situaciones por áreas. */
  version: 1 | 2;
  items: number;
};

export type SituacionPrueba = { id: string; enunciado: string; contexto?: Contexto | null; opciones: string[] };
export type PruebaAbierta =
  | { estado: "en_curso"; version?: number; prueba: PruebaInsignia; nombre: string; minutos: number; inicio: string; limite: string; ahora: string; preguntas: SituacionPrueba[] }
  | { estado: "terminada" | "vencida" | "no_existe"; prueba?: PruebaInsignia; version?: number };
export type EntregaTerminada = { estado: "terminada"; version?: number; nivel: Nivel | null; aciertos: number; total: number; puntos?: number; maximo?: number; areas?: PuntosArea[]; alertas: string[]; segundos?: number };
export type Entrega = EntregaTerminada | { estado: "vencida" };

async function rpc<T>(fn: string, args: Record<string, unknown>, fallo: string): Promise<T> {
  const { data, error } = await supabase.rpc(fn as never, args as never);
  if (error) {
    // Los mensajes propios de la base (límites, datos) se muestran tal cual; lo demás, genérico.
    const propio = (error as { code?: string }).code === "P0001";
    throw new Error(propio && error.message ? error.message : fallo);
  }
  return data as T;
}

/** Pruebas encendidas en Admin → Insignias. Si no se puede leer, se muestran todas (la base decide al empezar). */
export async function pruebasActivas(): Promise<PruebaInsignia[]> {
  try {
    const l = await rpc<string[]>("insignia2_pruebas", {}, "");
    const ok = (Array.isArray(l) ? l : []).filter((x): x is PruebaInsignia => !!infoPrueba(x));
    return ok.length ? ok : [...IDS_PRUEBA];
  } catch {
    return [...IDS_PRUEBA];
  }
}

export async function pedirInsignia(data: { prueba: PruebaInsignia; nombre: string; correo: string }) {
  const nombre = data.nombre.trim();
  const correo = data.correo.trim().toLowerCase();
  if (nombre.length < 2) throw new Error("Escribe tu nombre.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) throw new Error("Escribe un correo válido.");
  const fallo = "No se pudo abrir la prueba. Revisa tu internet e intenta de nuevo.";
  const r = await rpc<{ ref: string; reused: boolean }>("insignia2_iniciar", { p_prueba: data.prueba, p_nombre: nombre, p_correo: correo }, fallo);
  if (!r || !UUID.test(r.ref)) throw new Error(fallo);
  return { ref: r.ref, url: `/insignias/prueba/${r.ref}`, reusada: r.reused === true };
}

export async function abrirPrueba(ref: string): Promise<PruebaAbierta> {
  if (!UUID.test(ref)) return { estado: "no_existe" };
  return rpc<PruebaAbierta>("insignia2_preguntas", { p_ref: ref }, "No se pudo cargar la prueba. Revisa tu internet.");
}

export async function entregarPrueba(ref: string, respuestas: Record<string, number>, salidas: number): Promise<Entrega> {
  return rpc<Entrega>("insignia2_entregar", { p_ref: ref, p_respuestas: respuestas, p_salidas: salidas }, "No se pudo entregar. Revisa tu internet y vuelve a intentarlo: tus respuestas siguen guardadas.");
}

const ESTADOS: Record<string, EstadoInsignia["estado"]> = {
  sent: "pendiente", in_progress: "en_curso", completed: "terminada", expired: "vencida", cancelled: "cancelada",
};

export async function consultarInsignias(refsPedidas: string[]): Promise<EstadoInsignia[]> {
  const refs = refsPedidas.filter((r) => UUID.test(r)).slice(0, 20);
  if (!refs.length) return [];
  const lista = await rpc<Record<string, unknown>[]>("insignia2_estado", { p_refs: refs }, "No se pudo revisar ahora.");
  return (Array.isArray(lista) ? lista : [])
    .filter((b) => typeof b["ref"] === "string" && infoPrueba(String(b["test_key"])))
    .map((b) => ({
      ref: String(b["ref"]),
      prueba: b["test_key"] as PruebaInsignia,
      estado: ESTADOS[String(b["status"])] ?? "pendiente",
      nivel: b["level"] === "destacado" || b["level"] === "solido" ? b["level"] : null,
      // Solo el primer nombre: la página de verificación es pública.
      nombre: typeof b["first_name"] === "string" && b["first_name"] ? String(b["first_name"]).slice(0, 40) : null,
      fecha: typeof b["completed_at"] === "string" ? String(b["completed_at"]) : null,
      version: b["version"] === 2 ? 2 : 1,
      items: typeof b["items"] === "number" ? b["items"] : 12,
    }));
}

/** Comprobar la insignia de un CV impreso: la serie y el primer nombre tienen que coincidir. Devuelve la referencia o null. */
export async function buscarPorSerie(serie: string, nombre: string): Promise<string | null> {
  const r = await rpc<string | null>("insignia2_buscar", { p_serie: serie.trim().slice(0, 20), p_nombre: nombre.trim().slice(0, 60) }, "No se pudo comprobar ahora. Intenta de nuevo en un momento.");
  return typeof r === "string" && UUID.test(r) ? r : null;
}
