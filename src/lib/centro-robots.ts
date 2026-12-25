/** Centro de robots, lista negra, correos por conseguir y cola de WhatsApp (sql/2026-12-25-*.sql). Solo administradora. */
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(fn as never, args as never);
  if (error) throw new Error(error.message);
  return data as unknown as T;
}
export const mensajeError = (e: unknown, porDefecto: string) => (e instanceof Error && e.message && e.message.length < 160 && !/function|schema|permission|fetch/i.test(e.message) ? e.message : porDefecto);

export type Robot = {
  clave: string; nombre: string; que: string; grupo: string; tipo: "base" | "claude" | "sitio"; horario: string; es_redes: boolean; protegido: boolean;
  encendido: boolean; quiere: boolean | null; pausado_hasta: string | null; ultima_at: string | null; ok: boolean | null; nota: string | null; proxima_at: string | null;
  dias: [number, number][] | null;
};
export type PanelRobots = { ajustes: { avisar_fallas: boolean; resumen: boolean; sync_at: string | null }; celulares: number; robots: Robot[] };
export const useRobots = () => useQuery({ queryKey: ["robots_panel"], queryFn: () => rpc<PanelRobots>("robots_panel"), refetchInterval: 60_000, staleTime: 15_000 });

/** Lo que dice la base cuando algo falla, en palabras de todos los días. */
export function enCristiano(nota: string | null): string {
  const n = nota ?? "";
  if (/statement timeout|canceling statement/i.test(n)) return "Tardó más de lo permitido y se cortó.";
  if (/does not exist|no existe/i.test(n)) return "Busca algo que ya no existe en la base.";
  if (/permission denied/i.test(n)) return "Le falta un permiso en la base.";
  if (/duplicate key|unique constraint/i.test(n)) return "Quiso guardar algo que ya estaba.";
  if (/connection|could not connect/i.test(n)) return "No pudo conectarse.";
  return n && n.length < 140 && !/[{}]|SQL|CONTEXT/i.test(n) ? n : "Se detuvo antes de terminar.";
}
export type EstadoRobot = "falla" | "bien" | "apagado" | "cambio" | "espera";
export function estadoDe(r: Robot): EstadoRobot {
  if (r.quiere !== null && r.quiere !== r.encendido) return "cambio";
  if (!r.encendido) return "apagado";
  if (r.ok === false) return "falla";
  return r.ultima_at ? "bien" : "espera";
}

export type Negra = { id: string; nombre: string; alias: string[]; donde: "fuente" | "todo"; motivo: string; activo: boolean; bloqueadas: number; ultima_at: string | null; creado: string; publicadas: number };
export const useNegra = () => useQuery({ queryKey: ["lista_negra"], queryFn: () => rpc<Negra[]>("lista_negra_ver"), staleTime: 30_000 });

export type PuestoSin = { puesto: string; provincia: string | null; enlace: string | null; visto: string };
export type SinCorreo = {
  pendientes: { clave: string; empresa: string; n: number; visto: string; puestos: PuestoSin[] }[];
  conseguidos: { clave: string; empresa: string; correo: string; at: string; esperan: number; publicadas: number }[];
};
export const useSinCorreo = () => useQuery({ queryKey: ["sin_correo"], queryFn: () => rpc<SinCorreo>("sin_correo_ver"), staleTime: 30_000 });

export type Cola = {
  empresas: { clave: string; id: string; nombre: string; n: number; desde: string; contacto: string | null; telefono: string | null; correo: string | null; ultimo: string | null }[];
  borradores: { clave: string; nombre: string | null; telefono: string; titulos: (string | null)[]; duda: string | null }[];
  reclutadores: number; enviados_hoy: number;
};
export const useCola = () => useQuery({ queryKey: ["cola_whatsapp"], queryFn: () => rpc<Cola>("cola_whatsapp"), staleTime: 30_000 });
