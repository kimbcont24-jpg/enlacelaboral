/**
 * Siglas para el ícono de una empresa que no ha subido su logo (21 dic 2026).
 * «Banco BHD» → BHD · «Centro Cuesta Nacional (CCN)» → CCN · «Motor Plan» → MP · «Grupo Rica» → Ri · «Arajet» → Ar.
 */
const SOBRAN = new Set("de del la las los el lo y e en para por con al a un una the of and by an for at srl sa sas eirl inc llc ltd corp co rd dr usa".split(" "));
/** Dicen poco de la empresa: se saltan si hay otra palabra («Grupo Ramos» → Ra). */
const GENERICAS = new Set(["grupo", "group", "compania", "empresas"]);
const FIJOS: Record<string, string> = { "neuro stem talent": "NST", puntacana: "PC" };
/** Combinaciones que se leen mal en un ícono: se usa otra forma. */
const EVITAR = new Set(["SS", "KK", "PU", "NO"]);
/** Siglas propias: de 2 a 4 mayúsculas, con o sin «&» (BHD, KFC, APAP, G&T). */
const SIGLA = /^\p{Lu}[\p{Lu}&]{1,3}$/u;

const plano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function monograma(nombre: string): string {
  const fijo = FIJOS[plano(nombre).trim()];
  if (fijo) return fijo;
  const entre = nombre.match(/\((\p{Lu}[\p{Lu}&]{1,3})\)/u)?.[1];
  if (entre && !SOBRAN.has(plano(entre))) return entre;
  const base = nombre.replace(/\([^)]*\)?/g, " ").replace(/[,\s]+(?:s\.?\s?r\.?\s?l|s\.?\s?a\.?(?:\s?s)?|e\.?\s?i\.?\s?r\.?\s?l)\.?\s*$/i, "");
  const partes = base.split(/[^\p{L}\p{N}&'’]+/u).map((t) => t.replace(/^[&'’]+|[&'’]+$/g, "")).filter(Boolean);
  if (!partes.length) return (nombre.match(/[\p{L}\p{N}]/u)?.[0] ?? "?").toUpperCase();

  // «E.T. Heinsen», «T. M Group»: letras sueltas al principio.
  const sueltas = partes.findIndex((t) => t.length > 1);
  if (sueltas >= 2) return partes.slice(0, Math.min(sueltas, 3)).join("").toUpperCase();

  let palabras = partes.filter((t) => t.length > 1 && /^\p{L}/u.test(t) && !SOBRAN.has(plano(t)));
  // En un nombre escrito todo en mayúsculas no se distingue una sigla de una palabra, salvo que sea lo único que hay.
  const gritado = base === base.toUpperCase();
  const sigla = gritado ? (palabras.length === 1 ? palabras.find((t) => SIGLA.test(t)) : undefined) : palabras.find((t) => SIGLA.test(t));
  if (sigla) return sigla;

  if (palabras.length > 1) palabras = palabras.filter((t) => !GENERICAS.has(plano(t)));
  if (!palabras.length) palabras = partes;
  const [una, otra] = palabras.map(plano) as [string, string?];
  const dos = otra ? (una[0]! + otra[0]!).toUpperCase() : "";
  if (dos && !EVITAR.has(dos)) return dos;
  const sola = FIJOS[una] ?? una[0]!.toUpperCase() + una.slice(1, 2);
  return EVITAR.has(sola.toUpperCase()) ? sola[0]! : sola;
}

/** Ancho aproximado de cada letra de Unbounded en negrita (en em), para que todas las siglas llenen igual su ícono. */
const ancho = (c: string) => (c === " " ? 0.3 : /[MWmw]/.test(c) ? 1.28 : /[IiljÍíÌì1]/.test(c) ? 0.36 : /[tfr]/.test(c) ? 0.6 : /\p{Ll}/u.test(c) ? 0.8 : 0.93);
/** Lo que ocupa un texto en esa letra, en em. */
export const anchoTexto = (texto: string) => [...texto].reduce((s, c) => s + ancho(c), 0);
/**
 * Reparte el nombre en las líneas con las que la letra sale más grande («Centro / Médico Real»). `ancho` es la línea más
 * larga, en em; `razon`, el espacio disponible (ancho entre alto). Así todos los nombres llenan su lado, largos o cortos.
 */
export function componerNombre(nombre: string, razon = 3): { lineas: string[]; ancho: number } {
  const p = nombre.split(/\s+/).filter(Boolean);
  let mejor = { lineas: [nombre], ancho: anchoTexto(nombre), nota: 0 };
  // Cada bit dice si después de esa palabra se baja de línea (son 5 palabras a lo sumo).
  for (let corte = 0; corte < 1 << (p.length - 1); corte++) {
    const lineas = p.slice(1).reduce((l, t, i) => { if (corte & (1 << i)) l.push(t); else l[l.length - 1] += ` ${t}`; return l; }, [p[0] ?? ""]);
    const ancho = Math.max(...lineas.map(anchoTexto));
    const nota = Math.min(razon / ancho, 1 / lineas.length) * (1 - 0.05 * (lineas.length - 1));
    // Si dos repartos dan la misma letra, gana el más parejo («Hard Rock Hotel / Punta Cana», no «Hard / Rock Hotel Punta Cana»).
    if (nota > mejor.nota + 1e-6 || (nota > mejor.nota - 1e-6 && ancho < mejor.ancho)) mejor = { lineas, ancho, nota };
  }
  return mejor;
}
/** Tamaño de letra (sobre un ícono de 48) según lo que ocupan las siglas. */
export const tamanoMonograma = (siglas: string) => Math.min(19, (siglas.length > 2 ? 36 : 33) / anchoTexto(siglas));

/**
 * Color de cada empresa, siempre el mismo en todo el sitio: 0 azul, 1 verde, 2 amarillo, 3 lila, 4 turquesa, 5 rosado.
 * Sale de su nombre. A las más vistas se les pone a mano, para que no salgan varias del mismo color juntas.
 */
const TONO_FIJO: Record<string, number> = {
  arajet: 3, "banco bhd": 1, "grupo ramos": 4, "claro rd": 5, claro: 5, pepsico: 0, "supermercados bravo": 3, kfc: 5, "grupo rica": 2, "centro cuesta nacional": 1, "melia hotels international": 3,
};
export function tonoEmpresa(nombre: string): number {
  const n = nombre.trim();
  const fijo = TONO_FIJO[plano(n).replace(/\s*\([^)]*\)/g, "").trim()];
  if (fijo !== undefined) return fijo;
  let h = 0;
  for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h % 6;
}
