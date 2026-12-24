import { supabase } from "@/integrations/supabase/client";
import { anonId } from "@/lib/motivar-empresas";

/**
 * «Aporta tu sueldo» y lista de espera de empresas (/salarios). Reglas en la base: sql/2026-12-24-salarios-aportes.sql.
 * - Anónimo: nunca se pide la empresa ni el nombre. Se guarda el mes, no la fecha, y nadie ve aportes uno por uno.
 * - Un área muestra su cifra solo con 10 aportes o más. La persona puede borrar el suyo cuando quiera.
 * - Fuera de enlacelaboralrd.com (copias de prueba) nada se guarda: se simula y la pantalla lo dice.
 */
export const esCopia = () => typeof window !== "undefined" && !/(^|\.)enlacelaboralrd\.com$/.test(window.location.hostname);

export type AporteArea = { area: string; n: number; mediana: number | null };
export type Aportes = { minimo: number; total: number; areas: AporteArea[] };
export type Resp = { ok: boolean; motivo?: string };
export type NuevoAporte = { area: string; puesto: string; provincia: string; experiencia: string; monto: number };

const llamar = async <T,>(f: string, args?: object): Promise<T | null> => {
  const { data, error } = await supabase.rpc(f as never, args as never);
  return error ? null : (data as unknown as T);
};

export const cargarAportes = async (): Promise<Aportes | null> => (esCopia() ? { minimo: 10, total: 0, areas: [] } : llamar<Aportes>("salario_aportes_publico"));

const CLAVE = "enlace-aporte-sueldo";
/** Área del aporte hecho en este navegador (el monto no se guarda aquí). */
export const miAporte = (): string | null => { try { return localStorage.getItem(CLAVE); } catch { return null; } };

export async function aportar(a: NuevoAporte): Promise<Resp> {
  const anon = anonId();
  if (!anon) return { ok: false, motivo: "navegador" };
  const r = esCopia() ? { ok: true } : ((await llamar<Resp>("salario_aportar", { p_anon: anon, p_area: a.area, p_puesto: a.puesto, p_provincia: a.provincia, p_experiencia: a.experiencia, p_monto: Math.round(a.monto), p_acepta: true })) ?? { ok: false, motivo: "conexion" });
  if (r.ok) { try { localStorage.setItem(CLAVE, a.area); } catch { /* sin almacenamiento */ } }
  return r;
}

export async function borrarAporte(): Promise<boolean> {
  const ok = esCopia() || (await llamar<boolean>("salario_aporte_borrar", { p_anon: anonId() ?? "" })) === true;
  if (ok) { try { localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ } }
  return ok;
}

export async function apuntarEmpresa(d: { empresa: string; nombre: string; correo: string; puesto: string }): Promise<Resp> {
  if (esCopia()) return { ok: true };
  return (await llamar<Resp>("salario_lista_apuntar", { p_empresa: d.empresa, p_nombre: d.nombre, p_correo: d.correo, p_puesto: d.puesto, p_acepta: true })) ?? { ok: false, motivo: "conexion" };
}

export const MOTIVO: Record<string, string> = {
  navegador: "Tu navegador no deja guardar la respuesta. Prueba con otro.",
  permiso: "Marca la casilla para poder guardarlo.",
  area: "Escoge tu área.",
  monto: "Escribe un sueldo mensual entre RD$8,000 y RD$600,000.",
  datos: "En el puesto escribe solo el cargo, sin correos, teléfonos ni enlaces.",
  faltan: "Escribe el nombre de la empresa y el tuyo.",
  correo: "Revisa el correo: parece que le falta algo.",
  limite: "Hoy recibimos muchos. Inténtalo mañana.",
  conexion: "No se pudo guardar. Inténtalo otra vez en unos minutos.",
};

/** Cuántas personas usan cada cosa (Vercel). Nunca el monto, el puesto ni el área. */
export function medirSalarios(que: "sueldo_comparar" | "sueldo_aportar" | "sueldo_juego" | "sueldo_compartir" | "sueldo_empresa") {
  try { if (localStorage.getItem("enlace-no-contar")) return; } catch { /* se cuenta igual */ }
  try { (window as unknown as { va?: (t: string, e: object) => void }).va?.("event", { name: que }); } catch { /* medir no estorba */ }
}

/* ───────── Panel ───────── */
export type FilaLista = { id: string; empresa: string; nombre: string; correo: string; puesto: string | null; acepto_en: string };
export type PanelSalarios = Aportes & { este_mes: number; lista: FilaLista[] };
export const cargarPanel = () => llamar<PanelSalarios>("salario_panel");
export async function quitarDeLista(id: string): Promise<boolean> {
  const { error } = await supabase.rpc("salario_lista_quitar" as never, { p_id: id } as never);
  return !error;
}
