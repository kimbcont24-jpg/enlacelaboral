import { supabase } from "@/integrations/supabase/client";

/**
 * Conteo anónimo del creador de CV (21 dic 2026). Solo suma por día: el paso, el diseño y si fue desde el celular.
 * Nunca se envía nada de lo que la persona escribe ni algo que la identifique.
 */
export type PasoUso = "entro" | "empezo" | "listo" | "pdf" | "word" | "imagen" | "imprimir" | "compartir" | "carta" | "aplicar";
const NO_CONTAR = "enlace-no-contar";

/** El equipo no se cuenta: se marca el equipo donde se abre el panel de administración. */
export function noContarEsteEquipo() { try { localStorage.setItem(NO_CONTAR, "1"); } catch { /* sin almacenamiento */ } }

export function contarCV(paso: PasoUso, diseno = "") {
  if (typeof window === "undefined" || !/(^|\.)enlacelaboralrd\.com$/.test(location.hostname)) return; // ni pruebas ni copias
  const k = `enlace-cv-uso-${paso}-${diseno}`;
  try { if (localStorage.getItem(NO_CONTAR) || sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch { /* sin almacenamiento */ }
  // Con .then: la consulta de Supabase solo sale cuando se espera.
  void supabase.rpc("cv_contar" as never, { p_paso: paso, p_diseno: diseno, p_movil: window.matchMedia("(max-width: 767px)").matches } as never).then(() => undefined, () => undefined);
}

export type NumerosCV = { desde: string | null; pasos: Partial<Record<PasoUso, number>>; antes: Partial<Record<PasoUso, number>>; movil: Partial<Record<PasoUso, number>>; disenos: Record<string, number>; serie: { dia: string; entro: number; descargas: number }[] };
export async function numerosCV(dias: number): Promise<NumerosCV> {
  const { data, error } = await supabase.rpc("cv_numeros" as never, { p_dias: dias } as never);
  if (error || !data) throw error ?? new Error("sin datos");
  return data as unknown as NumerosCV;
}
