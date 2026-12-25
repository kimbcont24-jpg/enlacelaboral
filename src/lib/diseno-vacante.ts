import { supabase } from "@/integrations/supabase/client";
import { contenidoSitio, olvidarContenidoSitio } from "@/lib/contenido-sitio";

/**
 * Diseño de la página de cada vacante, editable desde Admin → Ajustes → Apariencia → Página de la vacante (25 dic 2026).
 * Se guarda como JSON en `contenido_sitio`:
 *  - `diseno_vacante`: lo que ven los visitantes. Vacío = la página de siempre (la del código).
 *  - `diseno_vacante_borrador` y `diseno_vacante_versiones`: solo del panel; no viajan con las páginas públicas.
 * Aquí solo hay secciones, orden, estilos y títulos. Los datos los pone cada vacante: nada de esto los cambia.
 */
export type TipoSeccion = "cab" | "dat" | "res" | "har" | "dia" | "pid" | "ofr" | "hor" | "don" | "fly" | "pas" | "apl" | "gua" | "seg" | "com" | "emp" | "par" | "ale" | "ban" | "ali" | "red" | "nex" | "avi" | "tex";
export type SeccionDiseno = { id: string; t: TipoSeccion; /** estilo */ v: number; /** m = centro, l = al lado */ c: "m" | "l"; /** títulos y textos cambiados */ x: Record<string, string> };
export type Aspecto = { ac: "oro" | "cielo" | "lila" | "menta"; fo: "gris" | "blanco" | "cielo"; es: "6" | "16" | "26"; bo: "linea" | "sombra" | "nada"; ai: "14" | "24" | "38"; tx: "1" | "1.1"; st: "si" | "no" };
export type DisenoVacante = { g: Aspecto; s: SeccionDiseno[] };
export type VersionDiseno = { id: string; n: string; d: DisenoVacante };

type Ficha = { nombre: string; ayuda: string; estilos: string[]; textos?: Record<string, [etiqueta: string, original: string]>; /** se puede poner más de una vez */ repite?: boolean };

export const SECCIONES: Record<TipoSeccion, Ficha> = {
  cab: { nombre: "Encabezado", ayuda: "Empresa, puesto y datos", estilos: ["Color claro", "Azul compacto", "Blanco", "Azul grande"] },
  dat: { nombre: "Datos rápidos", ayuda: "Área, nivel y fechas", estilos: ["En una línea", "Tarjetas blancas", "Tarjetas de color"] },
  res: { nombre: "De qué trata", ayuda: "El resumen de la vacante", estilos: ["En tarjeta", "Letra grande"], textos: { h: ["Título", "De qué trata"] } },
  har: { nombre: "Lo que harás", ayuda: "Funciones del puesto", estilos: ["Con puntos", "Tarjetas de color", "Numeradas"], textos: { h: ["Título", "Lo que harás"] } },
  dia: { nombre: "Un día en este trabajo", ayuda: "Lo cuenta Nexa", estilos: ["Línea del día", "Nexa conversa", "Corta", "Automática: corta o completa"], textos: { h: ["Título", "Un día en este trabajo"], b: ["Botón", "Que Nexa me cuente"] } },
  pid: { nombre: "Lo que piden", ayuda: "Requisitos para marcar", estilos: ["Renglones", "Casillas grandes"], textos: { h: ["Título", "Lo que piden"], s: ["Texto corto", "Marca lo que ya tienes. Solo lo ves tú."] } },
  ofr: { nombre: "Lo que ofrecen", ayuda: "Beneficios", estilos: ["Renglones", "Etiquetas"], textos: { h: ["Título", "Lo que ofrecen"] } },
  hor: { nombre: "Horario", ayuda: "Días y horas", estilos: ["Tarjeta", "Franja de color"], textos: { h: ["Título", "Horario"] } },
  don: { nombre: "Dónde es", ayuda: "Lugar y cercanía", estilos: ["Tarjeta", "Franja de color"], textos: { h: ["Título", "Dónde es"] } },
  fly: { nombre: "Flyer", ayuda: "El anuncio original", estilos: ["Pequeño, para ampliar", "Grande"], textos: { h: ["Título", "Publicación original"], s: ["Texto corto", "Este es el anuncio original de la vacante."], b: ["Botón", "Ver el flyer completo"] } },
  pas: { nombre: "Cómo aplicar", ayuda: "Los tres pasos", estilos: ["Línea de pasos", "Tarjetas", "Renglones"], textos: { h: ["Título", "Cómo aplicar"], s: ["Texto corto", "Tres pasos, sin crear cuenta."] } },
  apl: { nombre: "Sueldo y aplicar", ayuda: "Sueldo, contacto y botón", estilos: ["Aplicar primero", "Sueldo primero", "Amarilla"], textos: { n: ["Nota del correo", "El correo ya va escrito. Solo adjunta tu CV en PDF."] } },
  gua: { nombre: "Guardar y compartir", ayuda: "Guardar, compartir y reportar", estilos: ["En tarjeta", "Solo botones"] },
  seg: { nombre: "Antes de aplicar", ayuda: "Consejos contra estafas", estilos: ["Franja corta", "Lista completa", "Franja azul"], textos: { h: ["Título de la franja", "Aplicar siempre es gratis"], s: ["Texto de la franja", "Si te piden dinero, no sigas y repórtalo."] } },
  com: { nombre: "Qué tan completa está", ayuda: "Los 6 datos clave", estilos: ["Barra", "Barra y lista"] },
  emp: { nombre: "La empresa", ayuda: "Quién contrata", estilos: ["Tarjeta", "Franja de color"], textos: { s: ["Texto corto", "Mira sus vacantes y lo que opina la gente."], b: ["Botón", "Ver la empresa"] } },
  par: { nombre: "Vacantes parecidas", ayuda: "Otras opciones", estilos: ["Renglones", "Tarjetas"], textos: { h: ["Título", "Vacantes parecidas"] } },
  ale: { nombre: "Alertas por correo", ayuda: "Recibir empleos", estilos: ["Color claro", "Azul", "Blanca"], textos: { h: ["Título", "Recibe empleos como este"], s: ["Texto corto", "Vacantes nuevas de tu área en un solo correo. Gratis y sin cuenta."] } },
  ban: { nombre: "Banco de Talento", ayuda: "Que te busquen a ti", estilos: ["Color claro", "Azul"], textos: { h: ["Título", "¿Esta no es para ti? Deja que te busquen"], s: ["Texto corto", "Banco de Talento: gratis, en 1 minuto."], b: ["Botón", "Quiero entrar"] } },
  ali: { nombre: "Aliado", ayuda: "La marca de Espacios de marcas", estilos: ["Clara", "Franja azul", "Tarjeta grande"] },
  red: { nombre: "WhatsApp e Instagram", ayuda: "Canales de Enlace", estilos: ["Botones"] },
  nex: { nombre: "Pregúntale a Nexa", ayuda: "Dudas de la vacante", estilos: ["Franja", "Azul"], textos: { h: ["Título", "¿Dudas con esta vacante?"], s: ["Texto corto", "Nexa te dice qué piden y si encajas."], b: ["Botón", "Preguntar"] } },
  avi: { nombre: "Aviso destacado", ayuda: "Sale igual en todas las vacantes", estilos: ["Amarillo", "Azul"], textos: { h: ["Aviso", ""] }, repite: true },
  tex: { nombre: "Texto libre", ayuda: "Sale igual en todas las vacantes", estilos: ["En tarjeta", "Sin tarjeta"], textos: { h: ["Título", ""], d: ["Texto", ""] }, repite: true },
};

export const ASPECTO: { [K in keyof Aspecto]: { nombre: string; opciones: [Aspecto[K], string][] } } = {
  ac: { nombre: "Color de apoyo", opciones: [["cielo", "Cielo"], ["oro", "Amarillo"], ["lila", "Lila"], ["menta", "Menta"]] },
  fo: { nombre: "Fondo de la página", opciones: [["gris", "Gris suave"], ["blanco", "Blanco"], ["cielo", "Cielo"]] },
  es: { nombre: "Esquinas", opciones: [["6", "Rectas"], ["16", "Suaves"], ["26", "Redondas"]] },
  bo: { nombre: "Tarjetas", opciones: [["linea", "Línea fina"], ["sombra", "Sombra"], ["nada", "Sin borde"]] },
  ai: { nombre: "Espacio entre secciones", opciones: [["14", "Junto"], ["24", "Normal"], ["38", "Amplio"]] },
  tx: { nombre: "Tamaño de letra", opciones: [["1", "Normal"], ["1.1", "Grande"]] },
  st: { nombre: "Botón Aplicar fijo en el celular", opciones: [["si", "Sí"], ["no", "No"]] },
};
export const COLOR_APOYO: Record<Aspecto["ac"], string> = { oro: "#fff1b8", cielo: "#dceaff", lila: "#eae3ff", menta: "#d9f3e6" };
export const COLOR_FONDO: Record<Aspecto["fo"], string> = { gris: "var(--background)", blanco: "#ffffff", cielo: "#edf4ff" };

let cuenta = 0;
export const nuevaSeccion = (t: TipoSeccion, v = 0, c: "m" | "l" = "m"): SeccionDiseno => ({ id: `${t}${Date.now().toString(36)}${cuenta++}`, t, v, c, x: {} });

const g0: Aspecto = { ac: "cielo", fo: "gris", es: "16", bo: "linea", ai: "24", tx: "1", st: "si" };
const armar = (g: Partial<Aspecto>, m: [TipoSeccion, number?][], l: [TipoSeccion, number?][]): DisenoVacante => ({
  g: { ...g0, ...g },
  s: [...m.map(([t, v = 0]) => ({ id: `${t}0`, t, v, c: "m" as const, x: {} })), ...l.map(([t, v = 0]) => ({ id: `${t}0`, t, v, c: "l" as const, x: {} }))],
});

export const PUNTOS_DE_PARTIDA: { id: string; nombre: string; ayuda: string; diseno: () => DisenoVacante }[] = [
  { id: "kim", nombre: "Tu diseño del taller", ayuda: "Lo que escogiste, con Nexa y los ajustes", diseno: () => armar({}, [["cab", 2], ["dat"], ["res"], ["har", 2], ["dia", 3], ["pid", 1], ["ofr"], ["fly"], ["pas"], ["ali", 1], ["emp", 1], ["par"], ["ale"], ["ban", 1]], [["apl"], ["hor"], ["don"], ["seg"], ["com"], ["gua", 1]]) },
  { id: "ligera", nombre: "Ligera", ayuda: "Lo mínimo para decidir y aplicar", diseno: () => armar({ fo: "blanco" }, [["cab", 2], ["res", 1], ["har"], ["pid", 1], ["ofr", 1], ["seg"], ["par"]], [["apl"], ["hor"], ["don"], ["gua", 1]]) },
  { id: "azul", nombre: "Azul grande", ayuda: "Con el encabezado azul de hoy", diseno: () => armar({ es: "26", bo: "sombra" }, [["cab", 3], ["dat", 1], ["res"], ["har"], ["dia", 3], ["pid"], ["ofr"], ["pas", 1], ["fly", 1], ["seg", 1], ["ali", 2], ["ban"], ["par", 1], ["ale", 2]], [["apl", 1], ["hor"], ["don"], ["com", 1], ["gua"], ["red"]]) },
];
export const disenoInicial = () => PUNTOS_DE_PARTIDA[0]!.diseno();

/** Deja solo lo que la página sabe pintar. Lo que no se entiende se ignora: un dato dañado nunca rompe una vacante. */
export function limpiarDiseno(x: unknown): DisenoVacante | null {
  const o = (x && typeof x === "object" ? x : {}) as { g?: Record<string, unknown>; s?: unknown };
  if (!Array.isArray(o.s)) return null;
  const g = { ...g0 } as Record<string, string>;
  for (const [k, { opciones }] of Object.entries(ASPECTO)) { const v = o.g?.[k]; if ((opciones as [string, string][]).some(([a]) => a === v)) g[k] = v as string; }
  const ids = new Set<string>();
  const usadas = new Set<string>();
  const s: SeccionDiseno[] = [];
  for (const q of o.s.slice(0, 40) as Partial<SeccionDiseno>[]) {
    const f = q && typeof q.t === "string" && Object.hasOwn(SECCIONES, q.t) ? SECCIONES[q.t] : null;
    if (!f || !q.t || (!f.repite && usadas.has(q.t))) continue;
    usadas.add(q.t);
    let id = typeof q.id === "string" && /^[\w-]{1,40}$/.test(q.id) ? q.id : `${q.t}${s.length}`;
    while (ids.has(id)) id += "b";
    ids.add(id);
    const textos: Record<string, string> = {};
    for (const k of Object.keys(f.textos ?? {})) { const v = q.x?.[k]; if (typeof v === "string") textos[k] = v.slice(0, k === "d" ? 600 : 160); }
    s.push({ id, t: q.t, v: Number.isInteger(q.v) && q.v! >= 0 && q.v! < f.estilos.length ? q.v! : 0, c: q.c === "l" && q.t !== "cab" ? "l" : "m", x: textos });
  }
  // Sin puesto o sin forma de aplicar, la página no sirve: esas dos secciones están siempre.
  if (!usadas.has("cab")) s.unshift({ id: "cab-fija", t: "cab", v: 2, c: "m", x: {} });
  if (!usadas.has("apl")) s.push({ id: "apl-fija", t: "apl", v: 0, c: "l", x: {} });
  return { g: g as unknown as Aspecto, s };
}
/** Las dos que no se pueden quitar. */
export const FIJAS: TipoSeccion[] = ["cab", "apl"];

export const CLAVE_DISENO = "diseno_vacante";
const CLAVE_BORRADOR = "diseno_vacante_borrador";
const CLAVE_VERSIONES = "diseno_vacante_versiones";
const leer = <T,>(v: string | undefined | null, f: (x: unknown) => T): T | null => { try { return v?.trim() ? f(JSON.parse(v)) : null; } catch { return null; } };

/** El diseño publicado, para la página de la vacante. Si no hay o la base tarda, la página sale como siempre. */
export async function disenoPublicado(): Promise<DisenoVacante | null> {
  try {
    const c = await Promise.race([contenidoSitio(), new Promise<null>((ok) => setTimeout(() => ok(null), 1200))]);
    return leer(c?.[CLAVE_DISENO], limpiarDiseno);
  } catch { return null; }
}

/** Lo guardado en el panel (borrador, versiones y lo publicado). */
export async function leerTaller(): Promise<{ publicado: DisenoVacante | null; borrador: DisenoVacante | null; versiones: VersionDiseno[] }> {
  const { data, error } = await supabase.from("contenido_sitio").select("clave,valor").in("clave", [CLAVE_DISENO, CLAVE_BORRADOR, CLAVE_VERSIONES]);
  if (error) throw error;
  const v = (k: string) => data?.find((r) => r.clave === k)?.valor;
  const versiones = leer(v(CLAVE_VERSIONES), (x) => (Array.isArray(x) ? x : []).flatMap((q: Partial<VersionDiseno>) => { const d = limpiarDiseno(q?.d); return d && typeof q.id === "string" && typeof q.n === "string" ? [{ id: q.id, n: q.n.slice(0, 80), d }] : []; }));
  return { publicado: leer(v(CLAVE_DISENO), limpiarDiseno), borrador: leer(v(CLAVE_BORRADOR), limpiarDiseno), versiones: versiones ?? [] };
}

/** Solo el borrador: para «Abrir en una pestaña». */
export async function leerBorrador(): Promise<DisenoVacante | null> {
  const { data } = await supabase.from("contenido_sitio").select("valor").eq("clave", CLAVE_BORRADOR).maybeSingle();
  return leer(data?.valor, limpiarDiseno);
}

async function guardar(clave: string, valor: string) {
  const { error } = await supabase.from("contenido_sitio").upsert({ clave, valor, updated_at: new Date().toISOString() });
  if (!error) olvidarContenidoSitio();
  return error;
}
export const guardarBorrador = (d: DisenoVacante) => guardar(CLAVE_BORRADOR, JSON.stringify(d));
export const guardarVersiones = (v: VersionDiseno[]) => guardar(CLAVE_VERSIONES, JSON.stringify(v.slice(0, 12)));
/** null = volver a la página de siempre. */
export const publicarDiseno = (d: DisenoVacante | null) => guardar(CLAVE_DISENO, d ? JSON.stringify(d) : "");

/** Mensajes entre el panel y la vacante que se ve dentro de él (misma dirección; se comprueba en los dos lados). */
export type AlTaller = { enlace: "vacante"; tipo: "lista" | "toca"; id?: string; faltan?: string[] };
export type DelTaller = { enlace: "taller"; diseno: DisenoVacante; sel: string | null; probar: boolean; ir?: boolean };
