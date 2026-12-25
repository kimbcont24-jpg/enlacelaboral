/**
 * Qué modelos de imagen tiene cada página para compartir (25 dic 2026). Solo nombres y números: lo usan el servidor y el panel.
 * Los dibujos están en lib/og-variantes.ts, en el mismo orden. Si agregas uno allá, ponle nombre aquí (scripts/probar-variantes.mts avisa si no cuadran).
 */
type Modelo = { nombre: string; /** Tiene versión vertical para estados. */ alta?: false };
const M = (...l: (string | [string])[]): Modelo[] => l.map((x) => (typeof x === "string" ? { nombre: x } : { nombre: x[0], alta: false }));
/** Los que van entre corchetes solo existen en horizontal. */
const PROPIOS = {
  portada: M("Postales", "Conversación", "Oficios", "Guagua", "Clasificados", "Carnet", "Lunes", "Mapa", ["Tablero de hoy"], ["Número de hoy"]),
  vacantes: M("Mural", "Silla libre", ["Tablero de hoy"], ["Número de hoy"], "Oficios"),
  cv: M("Hoja de vida", "CV viejo", "Lupa"),
  empresas: M("Se solicita", "Candidatos", "Silla libre", "Equipo"),
  entrevista: M("Háblame de ti", "Puerta", "Sillas"),
  "regalia-pascual": M("Regalo", "Calculadora"),
  "gestion-humana": M("Equipo"), insignias: M("Medalla"), blog: M("Café"), duelo: M("Trofeo"),
} satisfies Record<string, Modelo[]>;
const DEMAS = ["salarios", "banco-de-talento", "salario-neto", "liquidacion", "verificar-oferta", "encuestas", "comparar-ofertas", "brujula", "generador-flyers", "herramientas", "explorar", "pulso", "empresas-claras", "empresas-contratando", "empresas-sonadas", "jornadas", "alianzas", "nosotros", "contacto", "cuenta", "descubrir", "empleo-para-todos", "emprende", "impulso", "recursos", "seguridad", "talento-listo", "consegui-empleo", "consultoras", "directo", "legal"] as const;
export type IdPagina = keyof typeof PROPIOS | (typeof DEMAS)[number];
export const PAGINAS_CON_MODELOS = [...(Object.keys(PROPIOS) as IdPagina[]), ...DEMAS];
const conocidas = new Set<string>(PAGINAS_CON_MODELOS);
export const esPagina = (x: string): x is IdPagina => conocidas.has(x);

/**
 * El modelo que sale cuando el enlace va solo (sin ?c=wa3). Para cambiarlo: poner aquí otro número, correr `npx tsx scripts/og-principales.mts`
 * y `npx tsx scripts/og-minis.mts`, y subir el número de la página en VERSION_PROPIA (lib/og-meta.ts). La imagen de antes sigue en public/og/anteriores.
 */
export const PRINCIPAL: Partial<Record<IdPagina, number>> = { portada: 2, vacantes: 2, cv: 2, empresas: 2, entrevista: 2, "regalia-pascual": 2 };
export type ModeloPagina = { n: number; nombre: string; alta: boolean };
/** El 1 es la imagen de siempre; luego los propios y, al final, los dos que tienen todas: Cartel y Colores. */
export function modelosDe(id: IdPagina): ModeloPagina[] {
  const propios = (PROPIOS as Record<string, Modelo[]>)[id], p = propios ?? M("Otro color");
  return [{ n: 1, nombre: "Principal", alta: !propios }, ...p.map((m, i) => ({ n: i + 2, nombre: m.nombre, alta: m.alta !== false })), { n: p.length + 2, nombre: "Cartel", alta: false }, { n: p.length + 3, nombre: "Colores", alta: false }, ...(PRINCIPAL[id] ? [{ n: p.length + 4, nombre: "Anterior", alta: false }] : [])];
}

/** Página del sitio que corresponde a una dirección. */
export function paginaDeRuta(ruta: string): IdPagina | null {
  const x = ruta.replace(/\/+$/, "").replace(/^\/(herramientas\/)?/, "");
  const id = x === "" ? "portada" : x;
  return esPagina(id) ? id : null;
}

/** Sube este número cuando cambie un dibujo, para que WhatsApp y Facebook vuelvan a buscar la imagen. */
const VERSION = "2";
export const imagenModelo = (id: IdPagina, n: number) => (modelosDe(id).find((m) => m.n === n)?.nombre === "Anterior" ? `/og/anteriores/${id}.png?v=${VERSION}` : `/og/p/${id}-${n}.png?v=${VERSION}`);
export const estadoModelo = (id: IdPagina, n: number) => `/og/estado/${id}-${n}.png?v=${VERSION}`;
/** El modelo que pide un enlace: ?c=wa12 → 12. */
export const modeloDeEnlace = (c: string | null) => Number(c?.match(/^(?:wa|es|gr|fb|li|tg)([1-9]\d?)$/)?.[1] ?? 0);
