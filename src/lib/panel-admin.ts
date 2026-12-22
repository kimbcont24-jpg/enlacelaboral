/** Datos del panel de administración (sql/2026-12-21-panel-potente.sql): pulso, jornada, búsqueda y fichas. */
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export type Pulso = Record<"borradores" | "reportes" | "revision" | "pedidos" | "aplicaciones" | "opiniones" | "marca" | "contrataciones" | "encuestas" | "avisos" | "ternas" | "si", number>;
export const PULSO_CERO: Pulso = { borradores: 0, reportes: 0, revision: 0, pedidos: 0, aplicaciones: 0, opiniones: 0, marca: 0, contrataciones: 0, encuestas: 0, avisos: 0, ternas: 0, si: 0 };

export type TipoFicha = "vacante" | "empresa" | "persona";
export type RefFicha = { tipo: TipoFicha; ref: string };

export type Evento = { t: string; tipo: "aplicacion" | "empresa" | "borrador" | "banco" | "alerta" | "contratacion"; texto: string | null; detalle: string | null; ficha: TipoFicha | "borrador" | null; ref: string | null };
export type DatosJornada = {
  generado: string;
  hoy: Record<"aplicaciones" | "alertas" | "cuentas" | "banco" | "vacantes", [number, number]>;
  borradores: { id: string; titulo: string | null; empresa: string | null; creado: string; nombre: string | null; correo: string | null; telefono: string | null; duda: string | null }[];
  revision: { id: string; titulo: string; empresa: string | null; creado: string }[];
  sin_verificar: { id: string; nombre: string; slug: string; creado: string; contacto: string | null; telefono: string | null }[];
  reportes: { id: string; titulo: string; empresa: string | null; n: number; motivo: string | null; creado: string }[];
  candidatos_esperando: { id: string; nombre: string; slug: string; n: number; desde: string; contacto: string | null; telefono: string | null; puestos: string[] }[];
  por_vencer: { id: string; titulo: string; empresa: string | null; vence: string; vistas: number }[];
  vivo: Evento[];
};
export type Hallazgos = {
  vacantes: { id: string; titulo: string; empresa: string | null; provincia: string | null; estado: string; creado: string }[];
  empresas: { slug: string; nombre: string; vacantes: number; cuenta: boolean; verificada: boolean }[];
  personas: { ref: string; nombre: string; contacto: string; aplicaciones: number; banco: boolean }[];
  borradores: { id: string; titulo: string | null; empresa: string | null; creado: string }[];
};
export type FichaVacanteDatos = {
  id: string; titulo: string; empresa: string | null; slug: string; provincia: string | null; area: string | null; estado: string; creado: string; verificada_at: string | null;
  destacada: boolean; destacada_hasta: string | null; salario_min: number | null; salario_max: number | null; correos: string[] | null; fuente: string | null;
  vistas: number; vistas_7: number; serie: number[]; reportes: number; total_apps: number;
  aplicaciones: { nombre: string; contacto: string; etapa: string; creado: string; enviada: string | null }[];
};
export type FichaEmpresaDatos = {
  slug: string; nombre: string; cuenta: { id: string; verificada: boolean; plan: string | null; contacto: string | null; correo: string | null; telefono: string | null; desde: string; ingreso: string | null } | null;
  total: number; activas: number; con_salario: number; vistas: number; vistas_30: number; aplicaciones: number; sin_revisar: number; seguidores: number; correos: string[];
  vacantes: { id: string; titulo: string; estado: string; creado: string; provincia: string | null; vistas: number; aplicaciones: number }[];
};
export type FichaPersonaDatos = {
  contacto: string; nombre: string;
  banco: { puesto: string | null; area: string | null; provincia: string | null; nivel: string | null; experiencia: string | null; whatsapp: string | null; estado: string | null; creado: string } | null;
  aplicaciones: { vacante_id: string; titulo: string; empresa: string | null; etapa: string; creado: string; enviada: string | null }[];
};

async function pedir<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(fn as never, args as never);
  if (error) throw error;
  return data as unknown as T;
}

export const pedirPulso = (marcaVisto: string | null) => pedir<Pulso>("panel_pulso", { p_marca_visto: marcaVisto || null });
export const pedirFicha = <T,>(f: RefFicha) => pedir<T | null>("panel_ficha", { p_tipo: f.tipo, p_ref: f.ref });

export function useJornada() {
  return useQuery({ queryKey: ["panel_jornada"], queryFn: () => pedir<DatosJornada>("panel_jornada"), refetchInterval: 60_000, staleTime: 20_000 });
}
export function useHallazgos(q: string) {
  const texto = q.trim();
  return useQuery({ queryKey: ["panel_buscar", texto.toLowerCase()], queryFn: () => pedir<Hallazgos>("panel_buscar", { p_q: texto }), enabled: texto.length >= 2, staleTime: 60_000, retry: 0 });
}

/** Número de RD o internacional listo para wa.me; null si no parece un teléfono. */
export function whatsapp(tel: string | null | undefined, texto = ""): string | null {
  const d = (tel ?? "").replace(/\D/g, "");
  if (d.length < 10) return null;
  return `https://wa.me/${/^8[024]9\d{7}$/.test(d) ? `1${d}` : d}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;
}

export function mensajeCandidatos(e: { contacto: string | null; nombre: string; n: number }): string {
  const nombre = (e.contacto ?? "").trim().split(/\s+/)[0];
  const saluda = nombre && nombre.toLowerCase() !== e.nombre.trim().split(/\s+/)[0]?.toLowerCase() ? `Hola, ${nombre}.` : "Hola.";
  const uno = e.n === 1;
  return `${saluda} Le escribimos de Enlace Laboral RD. ${e.nombre} tiene ${e.n} candidato${uno ? "" : "s"} sin revisar en su panel. Responderle${uno ? "" : "s"} pronto ayuda a no perder buen talento. Puede verlo${uno ? "" : "s"} aquí: https://enlacelaboralrd.com/panel?s=candidatos. Si necesita ayuda para entrar, con gusto le apoyamos.`;
}

/* ── Memoria del día (solo en este dispositivo) ── */
export type MemoriaDia = { dia: string; hechas: string[]; pospuestas: string[] };
const CLAVE_DIA = "admin-jornada";
const hoyRD = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Santo_Domingo" });
export function leerDia(): MemoriaDia {
  const vacio = { dia: hoyRD(), hechas: [], pospuestas: [] };
  try { const m = JSON.parse(localStorage.getItem(CLAVE_DIA) ?? "null") as MemoriaDia | null; return m && m.dia === vacio.dia ? m : vacio; } catch { return vacio; }
}
export function guardarDia(m: MemoriaDia) { try { localStorage.setItem(CLAVE_DIA, JSON.stringify(m)); } catch { /* sin almacenamiento */ } }

const CLAVE_RECIENTES = "admin-recientes";
export type Reciente = RefFicha & { titulo: string };
export function leerRecientes(): Reciente[] { try { const r = JSON.parse(localStorage.getItem(CLAVE_RECIENTES) ?? "[]"); return Array.isArray(r) ? r as Reciente[] : []; } catch { return []; } }
export function recordar(r: Reciente) {
  try { localStorage.setItem(CLAVE_RECIENTES, JSON.stringify([r, ...leerRecientes().filter((x) => x.tipo !== r.tipo || x.ref !== r.ref)].slice(0, 6))); } catch { /* nada */ }
}
