import { esInstitucionEstado, esSectorPublico, esZonaFranca } from "@/lib/colecciones";
import { slug } from "@/lib/empleos";
import { CONSULTORA, puntajeClaridad, selloDe, type Sello } from "@/lib/motivar-empresas";
import { FUENTES_ALIADAS } from "@/lib/portada";
import type { Vacante } from "@/lib/vacantes";

/**
 * Directorio «Empresas contratando» (/empresas-contratando).
 * Agrupa las vacantes publicadas por empresa y deja solo lo que la página necesita,
 * para que el listado pese poco aunque haya cientos de vacantes.
 */

export type Sector = "publico" | "zona-franca" | "privado";

export type FilaDirectorio = {
  slug: string;
  nombre: string;
  vacantes: number;
  /** Vacantes publicadas en los últimos 7 días. */
  nuevas: number;
  /** Fecha ISO de su vacante más reciente. */
  ultima: string;
  areas: string[];
  provincias: string[];
  puestos: string[];
  /** % de sus vacantes que dicen el sueldo. */
  conSueldo: number;
  /** Sueldo mínimo más alto publicado (0 si no publica). */
  topSueldo: number;
  sinExperiencia: number;
  remotas: number;
  sector: Sector;
  /** Publica directo con Enlace (correo, formulario, WhatsApp o panel). */
  aliada: boolean;
  /** Consultora o reclutadora que publica para otras empresas. */
  recluta: boolean;
  puntaje: number;
  /** false = publicó en Enlace, pero no tiene vacantes de los últimos 30 días («Sin vacantes abiertas ahora»). */
  abierta: boolean;
  sello: Pick<Sello, "nivel" | "t" | "color" | "fondo" | "borde" | "siguiente"> | null;
  /** Portal de empleo (https://…) o correo de reclutamiento (mailto:…) de la empresa, para las que no tienen vacantes en Enlace. */
  portal?: string | null;
};

const SIETE_DIAS = 7 * 864e5;
const ordenPorCuenta = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
const provinciaCorta = (p: string) => p.replace(/\s*\(.*?\)\s*/g, "").trim();

/** «Empresa de construcción (vía X)», «Hospital privado (vía X)»: describe al cliente, no lo nombra (ninguna palabra con mayúscula después de la primera). */
export const clienteSinNombre = (e: string) => /^\s*(una\s+)?empresa\b/i.test(e) || !/\s\p{Lu}/u.test(e.replace(/\(.*?\)/g, "").trim());

export function directorioEmpresas(jobs: Vacante[], ahora = Date.now()): FilaDirectorio[] {
  const grupos = new Map<string, { nombre: string; js: Vacante[] }>();
  const reclutas = new Set<string>();
  const sumar = (nombre: string, j: Vacante) => {
    const k = slug(nombre);
    if (!k) return;
    const g = grupos.get(k) ?? { nombre, js: [] };
    if (!g.js.includes(j)) g.js.push(j);
    grupos.set(k, g);
  };
  for (const j of jobs) {
    const e = j.empresa?.trim();
    // Las vacantes de una consultora van a su perfil, aunque sean para un cliente (21 dic 2026).
    if (j.recluta) { reclutas.add(slug(j.recluta)); sumar(j.recluta, j); }
    if (!e || e === "Empresa no indicada" || /confidencial/i.test(e)) continue;
    // Con consultora, el cliente solo tiene fila propia si se dice su nombre («Breathless… (vía X)»), no una descripción («Empresa ferretera (vía X)»).
    if (j.recluta ? slug(e) === slug(j.recluta) || clienteSinNombre(e) : j.reclutador && clienteSinNombre(e)) continue;
    sumar(e, j);
  }

  return [...grupos.entries()].map(([s, g]) => {
    const areas = new Map<string, number>();
    const provs = new Map<string, number>();
    const puestos = new Map<string, number>();
    let ultima = "";
    let nuevas = 0;
    for (const j of g.js) {
      if (j.area) areas.set(j.area, (areas.get(j.area) ?? 0) + 1);
      const p = provinciaCorta(j.provincia || "");
      if (p && !/^toda/i.test(p)) provs.set(p, (provs.get(p) ?? 0) + 1);
      const t = j.titulo.trim();
      if (t) puestos.set(t, (puestos.get(t) ?? 0) + 1);
      if (!ultima || j.creado > ultima) ultima = j.creado;
      if (ahora - new Date(j.creado).getTime() < SIETE_DIAS) nuevas++;
    }
    const puntaje = puntajeClaridad(g.js);
    const sello = selloDe(puntaje, g.js.length);
    // Una consultora que recluta para el Estado no es una institución del Estado.
    const publico = reclutas.has(s) ? 0 : g.js.filter(esSectorPublico).length;
    const franca = g.js.filter(esZonaFranca).length;
    return {
      slug: s,
      nombre: g.nombre,
      vacantes: g.js.length,
      nuevas,
      ultima,
      areas: ordenPorCuenta(areas),
      provincias: ordenPorCuenta(provs),
      puestos: ordenPorCuenta(puestos).slice(0, 4),
      conSueldo: Math.round((g.js.filter((j) => j.salarioMin > 0).length / g.js.length) * 100),
      topSueldo: Math.max(0, ...g.js.map((j) => j.salarioMin || 0)),
      sinExperiencia: g.js.filter((j) => /sin experiencia/i.test(j.experiencia)).length,
      remotas: g.js.filter((j) => /remoto/i.test(j.modalidad) || /remoto/i.test(j.provincia)).length,
      sector: publico * 2 > g.js.length ? "publico" : franca * 2 > g.js.length ? "zona-franca" : "privado",
      aliada: g.js.some((j) => FUENTES_ALIADAS.includes(j.fuente)),
      recluta: reclutas.has(s) || CONSULTORA.test(g.nombre),
      puntaje,
      abierta: true,
      sello: sello ? { nivel: sello.nivel, t: sello.t, color: sello.color, fondo: sello.fondo, borde: sello.borde, siguiente: sello.siguiente } : null,
    } satisfies FilaDirectorio;
  });
}

/** Fila que devuelve la función `directorio_historial()` de la base. */
export type FilaHistorial = { empresa: string; total: number; ultima: string; areas: string[] | null; provincias: string[] | null; puestos: string[] | null; portal?: string | null; sector?: string | null };

/**
 * Empresas que ya publicaron en Enlace pero hoy no tienen vacantes en las listas (más de 30 días o cerradas).
 * Salen en el directorio como «Sin vacantes abiertas ahora», sin mostrar ninguna vacante vieja.
 */
export function filasHistorial(historial: FilaHistorial[], activas: FilaDirectorio[]): FilaDirectorio[] {
  const ya = new Set(activas.map((f) => f.slug));
  const filas: FilaDirectorio[] = [];
  for (const h of historial) {
    const nombre = h.empresa?.trim();
    if (!nombre || nombre === "Empresa no indicada" || /confidencial/i.test(nombre) || /^\s*empresa\s*(\(|$)/i.test(nombre)) continue;
    const s = slug(nombre);
    if (!s || ya.has(s)) continue;
    ya.add(s);
    filas.push({
      slug: s, nombre, vacantes: 0, nuevas: 0, ultima: h.ultima,
      areas: (h.areas ?? []).filter(Boolean), provincias: (h.provincias ?? []).map(provinciaCorta).filter((p) => p && !/^toda/i.test(p)),
      puestos: (h.puestos ?? []).filter(Boolean), conSueldo: 0, topSueldo: 0, sinExperiencia: 0, remotas: 0,
      sector: h.sector === "publico" || h.sector === "zona-franca" ? h.sector : !h.sector && esInstitucionEstado(nombre) ? "publico" : "privado", aliada: false, recluta: CONSULTORA.test(nombre), puntaje: 0, abierta: false, sello: null,
      portal: /^(https:\/\/|mailto:)/i.test(h.portal ?? "") ? h.portal : null,
    });
  }
  return filas;
}

export const FILTROS = [
  { id: "", t: "Todas" },
  { id: "nuevas", t: "Nuevas esta semana" },
  { id: "sueldo", t: "Dicen el sueldo" },
  { id: "aliadas", t: "Publican directo" },
  { id: "sin-experiencia", t: "Primer empleo" },
  { id: "remoto", t: "Desde casa" },
  { id: "consultoras", t: "Consultoras" },
  { id: "publico", t: "Sector público" },
  { id: "zona-franca", t: "Zonas francas" },
] as const;
export type FiltroId = (typeof FILTROS)[number]["id"];

export const ORDENES = [
  { id: "vacantes", t: "Más vacantes" },
  { id: "recientes", t: "Más recientes" },
  { id: "claras", t: "Más claras" },
  { id: "az", t: "A – Z" },
] as const;
export type OrdenId = (typeof ORDENES)[number]["id"];

export function pasaFiltro(f: FilaDirectorio, filtro: string): boolean {
  switch (filtro) {
    case "nuevas": return f.nuevas > 0;
    case "sueldo": return f.conSueldo > 0;
    case "aliadas": return f.aliada;
    case "sin-experiencia": return f.sinExperiencia > 0;
    case "remoto": return f.remotas > 0;
    case "consultoras": return f.recluta;
    case "publico": return f.sector === "publico";
    case "zona-franca": return f.sector === "zona-franca";
    default: return true;
  }
}

export function ordenar(filas: FilaDirectorio[], orden: string): FilaDirectorio[] {
  const az = (a: FilaDirectorio, b: FilaDirectorio) => a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" });
  const copia = [...filas];
  switch (orden) {
    case "recientes": return copia.sort((a, b) => b.ultima.localeCompare(a.ultima) || az(a, b));
    case "claras": return copia.sort((a, b) => b.puntaje - a.puntaje || b.vacantes - a.vacantes || az(a, b));
    case "az": return copia.sort(az);
    default: return copia.sort((a, b) => b.vacantes - a.vacantes || b.ultima.localeCompare(a.ultima) || az(a, b));
  }
}

/** Letra del índice A–Z (sin acentos; números y símbolos van a «#»). */
export function letraDe(nombre: string): string {
  const c = nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : c === "Ñ" ? "N" : "#";
}

export const sinAcentos = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Paquete compacto para mandar el directorio al navegador.
 * Antes cada empresa viajaba como objeto con nombres de campo (≈580 KB en total);
 * así viaja como una fila de valores y las áreas y provincias como números de una lista.
 */
export type PaqueteDirectorio = { a: string[]; p: string[]; f: (string | number)[][] };

const SECTORES: Sector[] = ["privado", "publico", "zona-franca"];

export function empacar(filas: FilaDirectorio[]): PaqueteDirectorio {
  const a: string[] = [], p: string[] = [];
  const ia = new Map<string, number>(), ip = new Map<string, number>();
  const idx = (lista: string[], m: Map<string, number>, v: string) => { let i = m.get(v); if (i === undefined) { i = lista.length; lista.push(v); m.set(v, i); } return i; };
  const f = filas.map((x) => {
    const fila: (string | number)[] = [
      x.nombre, x.vacantes, x.nuevas, x.ultima.slice(0, 16),
      x.areas.map((v) => idx(a, ia, v)).join("."), x.provincias.map((v) => idx(p, ip, v)).join("."), x.puestos.slice(0, 4).join("|"),
      x.conSueldo, x.topSueldo, x.sinExperiencia, x.remotas, SECTORES.indexOf(x.sector),
      (x.aliada ? 1 : 0) | (x.recluta ? 2 : 0) | (x.abierta ? 4 : 0), x.puntaje,
    ];
    if (x.portal) fila.push(x.portal);
    return fila;
  });
  return { a, p, f };
}

export function desempacar({ a, p, f }: PaqueteDirectorio): FilaDirectorio[] {
  const lista = (s: unknown, dic: string[]) => (s ? String(s).split(".").map((i) => dic[Number(i)]!).filter(Boolean) : []);
  return f.map((r) => {
    const [nombre, vacantes, nuevas, ultima, ar, pr, pu, conSueldo, topSueldo, sinExperiencia, remotas, sector, banderas, puntaje, portal] = r as [string, number, number, string, string, string, string, number, number, number, number, number, number, number, string?];
    const abierta = (banderas & 4) > 0;
    const s = abierta ? selloDe(puntaje, vacantes) : null;
    return {
      slug: slug(nombre), nombre, vacantes, nuevas, ultima: ultima.length === 16 ? `${ultima}:00Z` : ultima,
      areas: lista(ar, a), provincias: lista(pr, p), puestos: pu ? pu.split("|") : [],
      conSueldo, topSueldo, sinExperiencia, remotas, sector: SECTORES[sector] ?? "privado",
      aliada: (banderas & 1) > 0, recluta: (banderas & 2) > 0, abierta, puntaje,
      sello: s ? { nivel: s.nivel, t: s.t, color: s.color, fondo: s.fondo, borde: s.borde, siguiente: s.siguiente } : null,
      portal: portal ?? null,
    };
  });
}
