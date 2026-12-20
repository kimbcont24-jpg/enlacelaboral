import type { QueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { slug } from "@/lib/empleos";
import { conLimite } from "@/lib/vacantes";

/**
 * Historial de empresas (20 dic 2026, pedido de Kim): las secciones por sector (/salud…) muestran a una institución
 * aunque hoy no tenga vacantes abiertas (CEDIMAT tenía 9 cerradas y había desaparecido de /salud).
 * Viene de la función pública `empresas_historial(p_dias)`: vacantes publicadas o cerradas del último año,
 * agrupadas por empresa (sin confidenciales). Solo datos que ya fueron públicos.
 */
export type EmpresaHistorial = { empresa: string; total: number; abiertas: number; ultima: string; provincia: string; areas: string[]; titulos: string[] };

async function cargar(): Promise<EmpresaHistorial[]> {
  const { data, error } = await supabase.rpc("empresas_historial" as never, { p_dias: 365 } as never);
  if (error) throw error;
  return ((data ?? []) as EmpresaHistorial[]).map((f) => ({ ...f, areas: f.areas ?? [], titulos: f.titulos ?? [], provincia: f.provincia ?? "" }));
}

/** Para el loader de cada sección: si la base tarda o falla, la página sale igual, solo con las vacantes abiertas. */
export function historialEmpresas(qc: QueryClient): Promise<EmpresaHistorial[]> {
  return conLimite(qc.fetchQuery({ queryKey: ["empresas-historial"], queryFn: cargar, staleTime: 30 * 60_000, gcTime: 60 * 60_000 }), 4000)
    .catch(() => [] as EmpresaHistorial[]);
}

/**
 * Clave para reconocer la misma empresa escrita distinto: «FarmaValue RD S. R. L.» = «FarmaValue».
 * Quita la forma jurídica, «RD»/«República Dominicana» y todo lo que no sea letra o número.
 */
export const claveEmpresa = (nombre: string) =>
  slug(nombre.replace(/\b(s\.?\s*r\.?\s*l\.?|s\.?\s*a\.?\s*s\.?|s\.?\s*a\.?|e\.?\s*i\.?\s*r\.?\s*l\.?|inc\.?|ltd\.?|corp\.?)(?=\s|$|,)/gi, " ")
    .replace(/\b(rd|r\.\s*d\.|rep[uú]blica dominicana|dominicana)\b/gi, " ")).replace(/-/g, "");

/** Nombres genéricos que no son una institución real («Institución salud», «Centro médico»). */
export const NOMBRE_GENERICO = /^\s*(una\s+)?(importante\s+)?(instituci[oó]n|centro|empresa|cl[ií]nica|hospital|laboratorio|farmacia)(\s+(de\s+)?(la\s+)?(salud|m[eé]dic[oa]|privad[oa]|cl[ií]nico))*\s*$/i;
