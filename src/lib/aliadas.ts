import { useQuery } from "@tanstack/react-query";
import { useCallback } from "react";

import { supabase } from "@/integrations/supabase/client";
import { slug } from "@/lib/empleos";

/**
 * Empresas aliadas: las que registraron su cuenta en Enlace y están verificadas (o reclamaron su perfil).
 * Cuentan como aliadas en TODAS las secciones por sector (Turismo, Industria, Salud, Primer Empleo,
 * Mandos Medios, Directivos y las que se creen), aunque sus vacantes las haya cargado Enlace.
 * La lista viene de la función pública `empresas_aliadas_slugs()` (solo slugs, sin datos de la cuenta).
 */
async function cargarAliadas(): Promise<string[]> {
  const { data, error } = await supabase.rpc("empresas_aliadas_slugs" as never);
  if (error) throw error;
  return ((data ?? []) as unknown[]).map((x) => (typeof x === "string" ? x : String(Object.values(x as Record<string, unknown>)[0] ?? ""))).filter(Boolean);
}

const VACIO = new Set<string>();

/** Devuelve `esAliada(nombre, fuente?)`: verdadero si la empresa está registrada o si publicó directo con su cuenta. */
export function useAliadas() {
  const q = useQuery({ queryKey: ["empresas-aliadas"], queryFn: cargarAliadas, staleTime: 10 * 60_000, gcTime: 60 * 60_000, retry: 1, select: (l) => new Set(l) });
  const set = q.data ?? VACIO;
  const esAliada = useCallback((nombre: string, fuente?: string | null) => fuente === "Publicada por la empresa" || (!!nombre && set.has(slug(nombre))), [set]);
  return { esAliada, listas: q.isSuccess };
}
