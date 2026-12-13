import { supabase } from "@/integrations/supabase/client";

/**
 * Banco de Talento (12 dic 2026). Cualquier persona, con o sin cuenta, se inscribe para que Enlace
 * la recomiende a empresas verificadas. El texto del consentimiento dice la finalidad completa:
 * si cambia, se sube la VERSION y cada ficha guarda la versión que aceptó.
 */
export const BANCO_VERSION = "v2-2026-12-13";

export const BANCO_CONSENTIMIENTO =
  "Quiero formar parte del Banco de Talento de Enlace Laboral. Autorizo a Enlace Laboral a guardar estos datos y a recomendar mi perfil a empresas verificadas que buscan personal, incluidas las empresas que usan los servicios de pago de Enlace. Las empresas ven mi perfil sin mi teléfono ni mi correo; mi contacto solo se comparte cuando yo acepte una oportunidad concreta. Un sistema automático ordena los perfiles según el puesto, pero ninguna empresa recibe mi contacto sin mi sí, una persona del equipo revisa cada lista antes de entregarla y puedo pedir que una persona revise mi caso. Puedo pausar o borrar mi inscripción cuando quiera.";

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
/** Datos que usan los agentes de Talento Listo para escoger con precisión (12 dic 2026). */
export const SALARIOS = ["Hasta RD$20,000", "RD$20,000 a 30,000", "RD$30,000 a 45,000", "RD$45,000 a 70,000", "Más de RD$70,000"] as const;
export const TURNOS = ["Diurno", "Nocturno", "Rotativo", "Fines de semana", "Medio tiempo"] as const;
export const INGLES = ["No", "Básico", "Intermedio", "Avanzado o bilingüe"] as const;
export const LICENCIAS = ["No tengo", "Carro", "Moto", "Pesada"] as const;

export type FichaBanco = {
  nombre: string; correo: string; whatsapp: string; provincia: string; area: string; puesto: string;
  nivel: string; experiencia: string; estudios: string; habilidades: string; disponibilidad: string;
  modalidad: string; movilidad: boolean | null; resumen: string; linkedin: string;
  salario_esperado: string; turnos: string[]; ingles: string; licencia: string; vehiculo: boolean | null; otros_puestos: string;
};

export const fichaVacia: FichaBanco = {
  nombre: "", correo: "", whatsapp: "", provincia: "", area: "", puesto: "", nivel: "", experiencia: "",
  estudios: "", habilidades: "", disponibilidad: "", modalidad: "", movilidad: null, resumen: "", linkedin: "",
  salario_esperado: "", turnos: [], ingles: "", licencia: "", vehiculo: null, otros_puestos: "",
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

export type MiFicha = {
  nombre: string; puesto: string; area: string; provincia: string; estado: "activo" | "oculto" | "colocado"; acepta_alertas: boolean; creado: string; token: string;
  /** Última vez que confirmó que sigue buscando (Talento Listo: vigente = 30 días). */
  ultimo_si?: string; considerado?: number; interesado?: number;
};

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

// ── Doble sí: solicitudes de empresas ──────────────────────────────────────────────────────────

export type Oportunidad = {
  id: string; estado: "pendiente" | "aceptada" | "rechazada" | "vencida"; creada: string; mensaje: string | null;
  empresa: string; verificada: boolean; vacante_id: string; titulo: string; provincia: string; modalidad: string;
  salario_min: number | null; salario_max: number | null;
};

export async function misOportunidades(token: string): Promise<Oportunidad[]> {
  const { data } = await supabase.rpc("banco_mis_solicitudes" as never, { p_token: token || null } as never);
  return (data as Oportunidad[] | null) ?? [];
}

export async function responderOportunidad(token: string, id: string, acepta: boolean): Promise<string> {
  const { data, error } = await supabase.rpc("banco_responder" as never, { p_token: token || null, p_solicitud: id, p_acepta: acepta } as never);
  return error ? "error" : String(data);
}

export type ResumenBanco = { total: number; conectados: number; areas: { area: string; n: number }[] };
export async function resumenBanco(): Promise<ResumenBanco | null> {
  const { data, error } = await supabase.rpc("banco_resumen" as never);
  return error ? null : (data as ResumenBanco);
}

export type PerfilBanco = {
  id: string; nombre: string; puesto: string; area: string; nivel: string | null; provincia: string; experiencia: string | null;
  estudios: string | null; habilidades: string | null; disponibilidad: string | null; modalidad: string | null; movilidad: boolean | null;
  resumen: string | null; desde: string; coincide: number | null; solicitud: string | null;
};

export async function buscarEnBanco(q: string, provincia: string, area: string, vacante: string) {
  return supabase.rpc("banco_buscar" as never, { p_q: q.trim() || null, p_provincia: provincia || null, p_area: area || null, p_vacante: vacante || null } as never) as unknown as Promise<{ data: PerfilBanco[] | null; error: { message: string } | null }>;
}

export async function solicitarPerfil(elegible: string, vacante: string, mensaje: string) {
  const { error } = await supabase.rpc("banco_solicitar" as never, { p_elegible: elegible, p_vacante: vacante, p_mensaje: mensaje } as never);
  return error?.message ?? null;
}

export const textoExperiencia = (v: string | null) => EXPERIENCIAS.find((x) => x.v === v)?.t ?? "";

/** Normaliza para comparar provincias y áreas sin tildes. */
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Vacantes publicadas que encajan con la ficha: misma área y (misma provincia, remotas o todo el país). Primero las de su puesto. */
export function vacantesQueEncajan<T extends { area: string; provincia: string; titulo: string; modalidad: string }>(jobs: T[], f: { area: string; provincia: string; puesto: string }): T[] {
  const palabras = norm(f.puesto).split(/[^a-zñü]+/).filter((w) => w.length > 3);
  const prov = norm(f.provincia).split(" (")[0];
  const lugar = (j: T) => { const p = norm(j.provincia); return p.includes(prov) || p.includes("toda") || p.includes("remoto") || norm(j.modalidad) === "remoto"; };
  const puntos = (j: T) => (palabras.some((w) => norm(j.titulo).includes(w)) ? 2 : 0) + (j.area === f.area ? 1 : 0);
  return jobs.filter((j) => lugar(j) && puntos(j) > 0).sort((a, b) => puntos(b) - puntos(a));
}
