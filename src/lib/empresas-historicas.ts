import { supabase } from "@/integrations/supabase/client";
import { clienteSinNombre } from "@/lib/directorio-empresas";
import { empresaIndexable, filtrarLanding, landingEmpresa, resolverLanding, type Landing } from "@/lib/empleos";
import { conLimite, type Vacante } from "@/lib/vacantes";

/**
 * La página de empleos de una empresa no se borra cuando se queda sin vacantes (24 dic 2026).
 * Cuenta todas las vacantes que ha tenido en Enlace, abiertas y cerradas. Como esa cifra solo sube,
 * la página principal para Google tampoco cambia cada vez que la empresa baja de 3 abiertas.
 */
export type EmpresaHistorica = { slug: string; nombre: string; total: number; ultima: string };
export type HistoriaEmpresa = { total: number; areas: string[]; provincia: string | null; puestos: { titulo: string; area: string | null; provincia: string | null; fecha: string }[] };

const MEMORIA_MS = 30 * 60_000;
let copia: { hasta: number; m: Map<string, EmpresaHistorica> } | null = null;

export function aMapa(filas: EmpresaHistorica[]): Map<string, EmpresaHistorica> {
  return new Map(filas.filter((f) => !/sisalril/i.test(f.nombre)).map((f) => [f.slug, f]));
}

/** Empresas con 3 vacantes o más desde siempre, con 30 minutos en memoria. Si la base falla, sirve la última copia. */
export async function empresasHistoricas(): Promise<Map<string, EmpresaHistorica>> {
  if (copia && copia.hasta > Date.now()) return copia.m;
  try {
    const { data, error } = await conLimite(supabase.rpc("empresas_historicas" as never), 3000);
    if (error) throw error;
    const m = aMapa((data ?? []) as unknown as EmpresaHistorica[]);
    if (m.size) copia = { hasta: Date.now() + MEMORIA_MS, m };
    return m;
  } catch (e) {
    console.error("empresas_historicas", e);
    return copia?.m ?? new Map();
  }
}

/** Puestos que se han visto de la empresa (sin sueldos ni contactos). Solo se pide cuando no tiene vacantes abiertas. */
export async function historiaEmpresa(slug: string): Promise<HistoriaEmpresa | null> {
  try {
    const { data, error } = await conLimite(supabase.rpc("empresa_historia" as never, { p_slug: slug } as never), 4000);
    if (error) throw error;
    const h = data as unknown as HistoriaEmpresa | null;
    return h && h.total > 0 ? h : null;
  } catch (e) {
    console.error("empresa_historia", e);
    return null;
  }
}

/** Como `resolverLanding`, pero también encuentra empresas que hoy no tienen vacantes. */
export function resolverConHistoria(s: string, jobs: Vacante[], historicas: Map<string, EmpresaHistorica>): Landing | null {
  const l = resolverLanding(s, jobs);
  if (l) return l;
  const h = historicas.get(s);
  return h ? landingEmpresa(h.nombre) : null;
}

/** ¿La página /empleos/<slug> de esta empresa se deja indexar? */
export function empresaVaAGoogle(l: Landing, abiertas: number, historicas: Map<string, EmpresaHistorica>): boolean {
  // «Entidad bancaria (vía X)» describe al cliente de una consultora: no es una empresa.
  if (/\(\s*v[ií]a\s/i.test(l.nombre) && clienteSinNombre(l.nombre)) return false;
  return empresaIndexable(l.nombre, Math.max(abiertas, historicas.get(l.slug)?.total ?? 0));
}

/**
 * ¿La página principal de esta empresa para Google es /empleos/<slug>? Si lo es, su perfil (/empresa/<slug>) la señala como canónica;
 * si no, /empleos/<slug> lleva noindex y la principal es el perfil. Nunca compiten las dos.
 */
export function empleosEsPrincipal(s: string, jobs: Vacante[], historicas: Map<string, EmpresaHistorica>): boolean {
  const l = resolverConHistoria(s, jobs, historicas);
  return l?.tipo === "empresa" && empresaVaAGoogle(l, filtrarLanding(l, jobs).length, historicas);
}

/** Vacantes abiertas parecidas a lo que la empresa suele buscar: su misma área y, primero, su provincia. */
export function parecidasA(h: HistoriaEmpresa | null, jobs: Vacante[], n = 6): Vacante[] {
  if (!h) return [];
  const areas = h.areas.filter((a) => a !== "Otros");
  const punto = (j: Vacante) => (areas.length - areas.indexOf(j.area)) * 2 + (j.provincia === h.provincia ? 3 : 0);
  const una = new Set<string>();
  return jobs.filter((j) => areas.includes(j.area)).sort((a, b) => punto(b) - punto(a))
    // Una por empresa, para que no salga la misma seis veces.
    .filter((j) => { const k = j.recluta ?? j.empresa; if (una.has(k)) return false; una.add(k); return true; }).slice(0, n);
}
