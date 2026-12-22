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
/** El ranking del país se publica con 100 duelos de 8 personas (las dos cifras están en `duelo_ranking`; la base solo devuelve la primera). */
export const PERSONAS_MINIMO = 8;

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

export type Par = [EmpresaDuelo, EmpresaDuelo];
export type Voto = { gana: EmpresaDuelo; pierde: EmpresaDuelo; lado: 0 | 1 };

const alAzar = (a: EmpresaDuelo, b: EmpresaDuelo): Par => (Math.random() < 0.5 ? [a, b] : [b, a]);

/**
 * Un duelo entre dos de las `libres` (las que no han salido en la partida). Prefiere las que tienen menos duelos, para que
 * el ranking sea justo, y mezcla duelos del mismo sector (los más reñidos) con duelos entre sectores.
 * Si viene `fija`, una de las dos es esa.
 */
export function parNuevo(libres: EmpresaDuelo[], fija?: EmpresaDuelo): Par {
  const max = Math.max(1, ...libres.map((e) => e.duelos));
  const peso = (e: EmpresaDuelo) => 1 + (max - e.duelos) / max * 2;
  const elegir = (lista: EmpresaDuelo[]) => {
    const total = lista.reduce((s, e) => s + peso(e), 0);
    let r = Math.random() * total;
    for (const e of lista) { r -= peso(e); if (r <= 0) return e; }
    return lista[lista.length - 1]!;
  };
  const a = fija ?? elegir(libres);
  const otras = libres.filter((e) => e.id !== a.id);
  const mismo = otras.filter((e) => e.sector === a.sector);
  return alAzar(a, elegir(mismo.length && Math.random() < 0.55 ? mismo : otras));
}

/** Los primeros duelos son con empresas nuevas; los demás, entre las que la persona fue eligiendo. */
export const NUEVOS = 5;

/**
 * De la ronda 6 a la 10 se enfrentan las elegidas: un cruce, dos semifinales, el tercer lugar y la final.
 * Así el top 3 sale de lo que la persona prefirió de verdad (antes eran las tres primeras que tocó).
 */
export function parEntreElegidas(v: Voto[]): Par {
  const gana = (i: number) => v[i]!.gana, pierde = (i: number) => v[i]!.pierde;
  switch (v.length) {
    case 5: return alAzar(gana(0), gana(1));
    case 6: return alAzar(gana(2), gana(3));
    case 7: return alAzar(gana(5), gana(4));
    case 8: return alAzar(pierde(6), pierde(7));
    default: return alAzar(gana(6), gana(7));
  }
}

/** Ganadora de la final, la otra finalista y la que ganó el tercer lugar. */
export const podio = (v: Voto[]): EmpresaDuelo[] => (v.length < RONDAS ? [] : [v[9]!.gana, v[9]!.pierde, v[8]!.gana]);

/** Qué se está jugando en cada ronda. */
export function ayudaRonda(n: number): string {
  if (n < NUEVOS) return "Toca una, sin pensarlo mucho.";
  if (n === 5) return "Ahora se enfrentan tus elegidas.";
  if (n < 8) return "Semifinal: la que elijas pasa a la final.";
  if (n === 8) return "Estas dos van por el tercer lugar.";
  return "La final: elige tu número 1.";
}

export type Marcador = { mio: number; otro: number; enVotos: boolean; frase: string; parte: number };

/**
 * Lo que se ve al votar. Con pocos votos en ese duelo se muestra el conteo («2 votos» contra «1 voto»), nunca un porcentaje:
 * con dos o tres personas un 67 % engaña. `parte` (0 a 100) es hasta dónde se corre la línea que separa a las dos empresas.
 */
export function marcador(igual: number, par: number): Marcador {
  const otro = par - igual;
  if (par < 4) {
    const frase = par <= 1 ? "¡Abriste el marcador!" : otro === 0 ? "Todos eligen lo mismo que tú" : igual === otro ? "Van empatadas" : igual > otro ? "Tu elegida va ganando" : "Tu elegida va perdiendo";
    return { mio: igual, otro, enVotos: true, frase, parte: ((igual + 1) / (par + 2)) * 100 };
  }
  const p = Math.round((igual / par) * 100);
  const frase = p >= 75 ? "Piensas igual que la mayoría" : p === 50 ? "Van empatadas" : p > 50 ? "eligió lo mismo que tú" : p >= 30 ? "Duelo reñido: vas con la minoría" : "¡Contra la corriente!";
  return { mio: p, otro: 100 - p, enVotos: false, frase, parte: p };
}
