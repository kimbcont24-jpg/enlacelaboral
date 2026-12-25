import { supabase } from "@/integrations/supabase/client";

/**
 * Conteo anónimo de /entrevista (24 dic 2026): qué parte se usa y para qué área. Solo suma por día.
 * Nunca se envía el puesto escrito, las respuestas, el salario ni nada que identifique a la persona.
 */
export type PasoEntrevista = "entro" | "puesto" | "practico" | "respondio" | "termino" | "copio" | "salario" | "respiro" | "ayuda" | "voz" | "repitio";

export function contarEntrevista(paso: PasoEntrevista, rol = "") {
  if (typeof window === "undefined" || !/(^|\.)enlacelaboralrd\.com$/.test(location.hostname)) return; // ni pruebas ni copias
  const k = `enlace-ent-uso-${paso}-${rol}`;
  try { if (localStorage.getItem("enlace-no-contar") || sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch { /* sin almacenamiento */ }
  void supabase.rpc("entrevista_contar" as never, { p_paso: paso, p_rol: rol, p_movil: window.matchMedia("(max-width: 767px)").matches } as never).then(() => undefined, () => undefined);
}

export type NumerosEntrevista = { desde: string | null; pasos: Partial<Record<PasoEntrevista, number>>; roles: { rol: string; n: number }[] };
export async function numerosEntrevista(dias: number): Promise<NumerosEntrevista> {
  const { data, error } = await supabase.rpc("entrevista_numeros" as never, { p_dias: dias } as never);
  if (error || !data) throw error ?? new Error("sin datos");
  return data as unknown as NumerosEntrevista;
}
