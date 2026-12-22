import { supabase } from "@/integrations/supabase/client";

/**
 * Conteo anónimo de Nexa (22 dic 2026): cuántas veces se usa cada cosa por día y qué preguntas no supo responder.
 * No se guarda quién fue. De lo que no supo se guarda la frase, solo si no trae números largos, correos ni enlaces, y se borra a los 60 días.
 * Mientras la base no tenga la función `nexa_contar` (sql/2026-12-22-nexa-uso.sql) la llamada falla en silencio y nada cambia para la persona.
 */
export type UsoNexa = "abrio" | "busco" | "encontro" | "sin_vacantes" | "neto" | "oferta" | "derechos" | "practica" | "practica_fin" | "vacante" | "cv" | "voz" | "guia" | "aplicar" | "ver_todas" | "no_supo";
const NO_CONTAR = "enlace-no-contar";

export function contarNexa(que: UsoNexa, frase = "") {
  if (typeof window === "undefined" || !/(^|\.)enlacelaboralrd\.com$/.test(location.hostname)) return; // ni pruebas ni copias
  try { if (localStorage.getItem(NO_CONTAR)) return; } catch { /* sin almacenamiento */ }
  const f = frase.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 80);
  const limpia = que === "no_supo" && !/\d{4,}|@|https?:|www\./.test(f) ? f : "";
  void supabase.rpc("nexa_contar" as never, { p_que: que, p_frase: limpia, p_movil: window.matchMedia("(max-width: 767px)").matches } as never).then(() => undefined, () => undefined);
}

export type NumerosNexa = { desde: string | null; usos: Partial<Record<UsoNexa, number>>; antes: Partial<Record<UsoNexa, number>>; movil: number; preguntas: { frase: string; n: number }[]; serie: { dia: string; abrio: number; busco: number }[] };
export async function numerosNexa(dias: number): Promise<NumerosNexa> {
  const { data, error } = await supabase.rpc("nexa_numeros" as never, { p_dias: dias } as never);
  if (error || !data) throw error ?? new Error("sin datos");
  return data as unknown as NumerosNexa;
}
