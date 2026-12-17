import { supabase } from "@/integrations/supabase/client";
import { anonId } from "@/lib/motivar-empresas";

/**
 * Duelo de empresas (16 dic 2026). Base: sql/2026-12-16-duelo-empresas.sql.
 * Dos empresas, la persona toca en cuál prefiere trabajar. Cada voto mueve una puntuación tipo ajedrez (Elo).
 */

export type EmpresaDuelo = { id: number; nombre: string; sector: string; duelos: number };
export type ResultadoVoto = { ok: true; igual: number; par: number; posicion: number; pct_victorias: number | null } | { ok: false; motivo: string };
export type RankingDuelo = { votos: number; personas: number; minimo: number; listo: boolean; items: { nombre: string; sector: string; puntos: number; pct: number; duelos: number }[] };

export const RONDAS = 10;

export async function cargarPool(): Promise<EmpresaDuelo[]> {
  const { data, error } = await supabase.rpc("duelo_pool" as never);
  return error || !Array.isArray(data) ? [] : (data as unknown as EmpresaDuelo[]);
}

export async function votar(ganador: number, perdedor: number): Promise<ResultadoVoto> {
  const anon = anonId();
  if (!anon) return { ok: false, motivo: "navegador" };
  const { data, error } = await supabase.rpc("duelo_votar" as never, { p_anon: anon, p_ganador: ganador, p_perdedor: perdedor } as never);
  if (error || !data) return { ok: false, motivo: "conexion" };
  return data as unknown as ResultadoVoto;
}

export async function cargarRankingDuelo(): Promise<RankingDuelo | null> {
  const { data, error } = await supabase.rpc("duelo_ranking" as never);
  return error || !data ? null : (data as unknown as RankingDuelo);
}

/**
 * Arma los duelos de una partida: prefiere empresas con menos duelos (para que el ranking sea justo),
 * mezcla duelos del mismo sector (los más reñidos) con duelos entre sectores, y no repite empresa en la partida
 * hasta agotar el grupo.
 */
export function armarPartida(pool: EmpresaDuelo[], rondas = RONDAS): [EmpresaDuelo, EmpresaDuelo][] {
  if (pool.length < 2) return [];
  const max = Math.max(1, ...pool.map((e) => e.duelos));
  const peso = (e: EmpresaDuelo) => 1 + (max - e.duelos) / max * 2;
  const usadas = new Set<number>();
  const elegir = (lista: EmpresaDuelo[]) => {
    const total = lista.reduce((s, e) => s + peso(e), 0);
    let r = Math.random() * total;
    for (const e of lista) { r -= peso(e); if (r <= 0) return e; }
    return lista[lista.length - 1]!;
  };
  const pares: [EmpresaDuelo, EmpresaDuelo][] = [];
  for (let i = 0; i < rondas; i++) {
    let libres = pool.filter((e) => !usadas.has(e.id));
    if (libres.length < 2) { usadas.clear(); libres = pool; }
    const a = elegir(libres);
    usadas.add(a.id);
    const mismo = libres.filter((e) => e.id !== a.id && e.sector === a.sector);
    const otros = libres.filter((e) => e.id !== a.id);
    const b = elegir(mismo.length && Math.random() < 0.55 ? mismo : otros);
    usadas.add(b.id);
    pares.push(Math.random() < 0.5 ? [a, b] : [b, a]);
  }
  return pares;
}

/** Color fijo por sector (para que la tarjeta se reconozca de un vistazo). */
export const COLOR_SECTOR: Record<string, string> = {
  Banca: "#0a3d91", Seguros: "#1b6f8f", Telecom: "#c8102e", Consumo: "#b45309", Comercio: "#0f7a43", Turismo: "#0891b2",
  "Energía y minería": "#7c5a00", Industria: "#475569", Servicios: "#6d28d9", Salud: "#be185d", Estado: "#0a2f5c",
  Tecnología: "#1d4ed8", Logística: "#9a3412", Restaurantes: "#b91c1c",
};
export const colorSector = (s: string) => COLOR_SECTOR[s] ?? "#0a2f5c";

/** Siglas para el monograma: «Banco Popular Dominicano» → «BP», «Claro» → «C», «CEDIMAT» → «CE». */
export function siglas(nombre: string): string {
  const limpio = nombre.replace(/\(.*?\)/g, "").replace(/[^\p{L}\p{N}& ]/gu, " ").trim();
  // Si el nombre tiene unas siglas propias (BHD, KFC, APAP, CEDIMAT), se usan esas (máximo 3 letras).
  const propia = limpio.split(/\s+/).find((p) => /^[A-ZÁÉÍÓÚÑ]{2,}$/.test(p));
  if (propia) return propia.slice(0, 3);
  const palabras = limpio.split(/\s+/).filter((p) => p.length > 2 && !/^(de|del|la|las|los|y)$/i.test(p));
  if (palabras.length >= 2) return (palabras[0]![0]! + palabras[1]![0]!).toUpperCase();
  return (palabras[0] ?? limpio).slice(0, 1).toUpperCase();
}

/** Frase al votar, según cuánta gente eligió lo mismo en ese duelo. */
export function fraseVoto(igual: number, par: number): { grande: string; texto: string } {
  if (par < 4) return { grande: "¡Primera huella!", texto: "Eres de las primeras personas en este duelo." };
  const p = Math.round((igual / par) * 100);
  if (p >= 75) return { grande: `${p} %`, texto: "Piensas igual que la mayoría." };
  if (p >= 50) return { grande: `${p} %`, texto: "eligió lo mismo que tú." };
  if (p >= 30) return { grande: `${p} %`, texto: "Duelo reñido: vas con la minoría." };
  return { grande: `${p} %`, texto: "¡Contra la corriente! Pocos eligieron igual." };
}
