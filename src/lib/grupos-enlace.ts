/** Lo que necesitan las páginas para leer un enlace compartido. Va aparte de lib/grupos porque lo usa el `head` de las rutas, que viaja en el arranque del sitio: aquí no entran los íconos. */

/** Deja la búsqueda lista para mostrarse: sin signos raros, corta y con la primera letra en mayúscula. Vacía si no sirve. */
export function busquedaLimpia(q: string | undefined): string {
  const t = (q ?? "").replace(/[^\p{L}\p{N}+#/ ]/gu, " ").replace(/\s+/g, " ").trim();
  if (t.length < 3 || t.length > 40 || t.split(" ").length > 5) return "";
  return t[0]!.toUpperCase() + t.slice(1);
}


/* ───────── Diseños y canales del enlace: ?c=wa2 ───────── */

export const DISENOS = [{ n: 1, nombre: "Dibujo" }, { n: 2, nombre: "Vacantes" }, { n: 3, nombre: "Número" }, { n: 4, nombre: "Colores" }, { n: 5, nombre: "Diagonal" }, { n: 6, nombre: "Ola blanca" }, { n: 7, nombre: "Azul" }, { n: 8, nombre: "Amarillo" }, { n: 9, nombre: "Provincias" }, { n: 10, nombre: "Del área 1" }, { n: 11, nombre: "Del área 2" }] as const;
export type Diseno = (typeof DISENOS)[number]["n"];

/** Del 5 en adelante son los modelos anteriores al 24 dic 2026, que Kim pidió conservar. */
export const esAnterior = (d: Diseno | undefined) => (d ?? 0) >= 5 && d! < 10;
/** Áreas con tarjetas propias (lib/og-areas, modelos 10 y 11) y cuál sale cuando el enlace no pide modelo. */
export const PRINCIPAL_AREA: Record<string, 10 | 11> = { "recursos-humanos": 11, salud: 10, tecnologia: 11, "contabilidad-y-finanzas": 11 };
/** El modelo que sale sin pedirlo. */
export const principalDe = (slug: string): Diseno => PRINCIPAL_AREA[slug] ?? 1;
/** Qué diseños tiene cada grupo: las provincias, el sello y el suyo de antes; el 9 (nombres de ciudades) solo va donde hay provincia. */
export const disenosDe = (tipo: string, slug = "") => (tipo === "provincia" ? [{ n: 1, nombre: "Sello" }, { n: 9, nombre: "Ciudades" }] as { n: Diseno; nombre: string }[] : [...DISENOS].sort((a, b) => Number(b.n >= 10) - Number(a.n >= 10)).filter((d) => (d.n >= 10 ? !!PRINCIPAL_AREA[slug] : d.n !== 9 || tipo === "combinacion")).map((d) => ({ n: d.n as Diseno, nombre: d.n === 9 ? "Ciudades" : d.nombre })));

/** De dónde llega la gente. La clave va corta en el enlace para que se vea limpio en el canal. */
export const CANALES = { wa: "Canal de WhatsApp", es: "Estado de WhatsApp", gr: "Grupos de WhatsApp", fb: "Facebook", li: "LinkedIn", tg: "Telegram" } as const;
export type Canal = keyof typeof CANALES;

export function leerMarca(c: unknown): { canal: Canal; diseno: Diseno | undefined } | null {
  const m = typeof c === "string" ? c.match(/^(wa|es|gr|fb|li|tg)([1-9]|1[01])?$/) : null;
  return m ? { canal: m[1] as Canal, diseno: m[2] ? (Number(m[2]) as Diseno) : undefined } : null;
}
export const marcaEnlace = (canal: Canal, diseno?: Diseno) => `${canal}${diseno ?? ""}`;

/** El contador guarda nombres de hasta 40 letras (ver lib/canal-uso, que corta igual). */
export const claveGrupo = (slug: string) => slug.slice(0, 40);
