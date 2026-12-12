import { supabase } from "@/integrations/supabase/client";

/**
 * Banco de Talento (12 dic 2026). Cualquier persona, con o sin cuenta, se inscribe para que Enlace
 * la recomiende a empresas verificadas. El texto del consentimiento dice la finalidad completa:
 * si cambia, se sube la VERSION y cada ficha guarda la versión que aceptó.
 */
export const BANCO_VERSION = "v1-2026-12";

export const BANCO_CONSENTIMIENTO =
  "Quiero formar parte del Banco de Talento de Enlace Laboral. Autorizo a Enlace Laboral a guardar estos datos y a recomendar mi perfil a empresas verificadas que buscan personal, incluidas las empresas que usan los servicios de pago de Enlace. Las empresas ven mi perfil sin mi teléfono ni mi correo; mi contacto solo se comparte cuando yo acepte una oportunidad concreta. Puedo pausar o borrar mi inscripción cuando quiera.";

export const BANCO_ALERTAS = "También quiero que me avisen de vacantes que encajen con mi perfil.";

export const BANCO_META = 1000;

export const EXPERIENCIAS = [
  { v: "sin", t: "Sin experiencia" },
  { v: "menos1", t: "Menos de 1 año" },
  { v: "1a3", t: "De 1 a 3 años" },
  { v: "3a5", t: "De 3 a 5 años" },
  { v: "mas5", t: "Más de 5 años" },
] as const;

export const ESTUDIOS = ["Bachiller", "Técnico", "Estudiante universitario", "Grado universitario", "Maestría o más"] as const;
export const DISPONIBILIDAD = ["Inmediata", "En 15 días", "En 1 mes o más", "Solo trabajo ahora, pero escucho ofertas"] as const;
export const MODALIDAD = ["Presencial", "Híbrido", "Remoto", "Me da igual"] as const;

export type FichaBanco = {
  nombre: string; correo: string; whatsapp: string; provincia: string; area: string; puesto: string;
  nivel: string; experiencia: string; estudios: string; habilidades: string; disponibilidad: string;
  modalidad: string; movilidad: boolean | null; resumen: string; linkedin: string;
};

export const fichaVacia: FichaBanco = {
  nombre: "", correo: "", whatsapp: "", provincia: "", area: "", puesto: "", nivel: "", experiencia: "",
  estudios: "", habilidades: "", disponibilidad: "", modalidad: "", movilidad: null, resumen: "", linkedin: "",
};

const CLAVE_TOKEN = "enlace-banco-token";
export const leerTokenBanco = () => { try { return localStorage.getItem(CLAVE_TOKEN) ?? ""; } catch { return ""; } };
const guardarToken = (t: string) => { try { localStorage.setItem(CLAVE_TOKEN, t); } catch { /* nada */ } };
const borrarToken = () => { try { localStorage.removeItem(CLAVE_TOKEN); } catch { /* nada */ } };

export type ResultadoInscripcion = { ok: true; token: string } | { ok: false; motivo: "ya_inscrito" | "error" | "contacto_usado" };

export async function inscribirBanco(f: FichaBanco, alertas: boolean, origen: string): Promise<ResultadoInscripcion> {
  const token = leerTokenBanco();
  const { data, error } = await supabase.rpc("banco_inscribir" as never, {
    p: { ...f, acepta: true, alertas, origen, version: BANCO_VERSION, token: token || null },
  } as never);
  if (error) return { ok: false, motivo: /duplicate|unique/i.test(error.message) ? "contacto_usado" : "error" };
  if (data === "ya_inscrito") return { ok: false, motivo: "ya_inscrito" };
  guardarToken(String(data));
  return { ok: true, token: String(data) };
}

export type MiFicha = { nombre: string; puesto: string; area: string; provincia: string; estado: "activo" | "oculto" | "colocado"; acepta_alertas: boolean; creado: string; token: string };

/** Con enlace privado (t) o, si no hay, con lo guardado en este equipo o la cuenta. */
export async function miFicha(t?: string): Promise<MiFicha | null> {
  const token = t || leerTokenBanco() || null;
  const { data } = await supabase.rpc("banco_mio" as never, { p_token: token } as never);
  let fila = (data as MiFicha[] | null)?.[0] ?? null;
  if (!fila && token) {
    const r = await supabase.rpc("banco_mio" as never, { p_token: null } as never);
    fila = (r.data as MiFicha[] | null)?.[0] ?? null;
  }
  if (fila?.token) guardarToken(fila.token);
  return fila;
}

export async function salirBanco(token: string, accion: "ocultar" | "activar" | "borrar") {
  const { data, error } = await supabase.rpc("banco_salir" as never, { p_token: token, p_accion: accion } as never);
  if (!error && data && accion === "borrar") borrarToken();
  return !error && !!data;
}

export async function totalBanco(): Promise<number | null> {
  const { data, error } = await supabase.rpc("banco_total" as never);
  return error ? null : Number(data);
}

export const enlacePrivado = (token: string) => `https://enlacelaboralrd.com/banco-de-talento?t=${token}`;
