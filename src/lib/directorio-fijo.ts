import { supabase } from "@/integrations/supabase/client";
import { conLimite } from "@/lib/vacantes";

export type FilaFija = { empresa: string; portal: string | null; sector: string | null };

const MEMORIA_MS = 30 * 60_000;
let copia: { hasta: number; filas: FilaFija[] } | null = null;

/** Empresas e instituciones fijas del directorio (función `directorio_fijo()`), con 30 minutos en memoria. Si la base falla, sirve la última copia. */
export async function directorioFijo(): Promise<FilaFija[]> {
  if (copia && copia.hasta > Date.now()) return copia.filas;
  try {
    const { data, error } = await conLimite(supabase.rpc("directorio_fijo" as never), 5000);
    if (error) throw error;
    const filas = (data ?? []) as unknown as FilaFija[];
    if (filas.length) copia = { hasta: Date.now() + MEMORIA_MS, filas };
    return filas;
  } catch (e) {
    console.error("directorio_fijo", e);
    return copia?.filas ?? [];
  }
}
