/**
 * Mensajes vivos de la barra de arriba (24 dic 2026, pedido de Kim: «dice lo mismo siempre y no le hacen caso»).
 * Los escribe el sitio con números reales de las vacantes abiertas (/api/aviso-vivo) y se mezclan con los que Kim pone a mano.
 * Este archivo va en todas las páginas: solo reglas livianas. Los conteos están en lib/aviso-vivo-datos (servidor).
 */
import type { MensajeAviso } from "@/lib/controles";

export type IconoAviso = "megafono" | "rayo" | "brote" | "dinero" | "casa" | "idioma" | "edificio" | "mapa" | "cv" | "escudo" | "charla" | "medalla" | "regreso" | "regalo" | "publicar";
export type TonoAviso = "azul" | "verde" | "rojo" | "morado";
export type MensajeVivo = MensajeAviso & { id: string; icono: IconoAviso; tono: TonoAviso; grupo: "nuevo" | "dato" | "ayuda" | "empresa" };
/** `dia`: día de RD en que se contaron. `dias`: vacantes que entraron en cada uno de los últimos 7 días. */
export type AvisoVivo = { dia: string; dias: Record<string, number>; mensajes: MensajeVivo[] };
/** Un mensaje listo para la barra: los de Kim llegan sin id ni ícono propios. */
export type MensajeBarra = MensajeAviso & Partial<Pick<MensajeVivo, "id" | "icono" | "tono">>;

/** Cuántos vivos salen por página, además de los de Kim. */
const VIVOS_POR_PAGINA = 4;

const n = (x: number) => x.toLocaleString("es-DO");
const soloRuta = (u: string) => u.split(/[?#]/)[0]!.replace(/\/+$/, "") || "/";

/** Páginas de quien contrata: ahí no tiene sentido hablarle a quien busca empleo. */
const deEmpresas = (ruta: string) => /^\/(empresas|panel|consultoras|talento-listo|gestion-humana)(\/|$)/.test(ruta);

/** Lo nuevo desde la última visita. Cuenta solo días completos posteriores: nunca promete de más. */
export function mensajeRegreso(v: AvisoVivo, ultima: string | null): MensajeVivo | null {
  if (!ultima || ultima >= v.dia || !/^\d{4}-\d{2}-\d{2}$/.test(ultima)) return null;
  const total = Object.entries(v.dias).reduce((s, [d, c]) => (d > ultima ? s + c : s), 0);
  if (total < 5) return null;
  return { id: "regreso", grupo: "nuevo", icono: "regreso", tono: "verde", etiqueta: "Para ti", texto: `Desde tu última visita entraron **${n(total)} vacantes nuevas**.`, enlace: "/vacantes?fecha=semana", boton: "Ponerme al día" };
}

/**
 * Arma la barra de esta página: primero lo nuevo, luego lo de Kim intercalado con datos y herramientas que cambian cada día.
 * Nunca invita a la página en la que ya está la persona.
 */
export function mezclarAvisos(deKim: MensajeAviso[], v: AvisoVivo | null | undefined, ruta: string, regreso: MensajeVivo | null = null): MensajeBarra[] {
  const aqui = soloRuta(ruta);
  const cabe = (m: MensajeAviso) => !m.enlace || soloRuta(m.enlace) !== aqui;
  const manuales: MensajeBarra[] = deKim.filter(cabe);
  if (!v) return manuales.length ? manuales : deKim;

  const vivos = v.mensajes.filter(cabe);
  const turno = Math.floor(Date.parse(`${v.dia}T00:00:00Z`) / 864e5);
  // Cada día empieza en otro mensaje del grupo; así en una semana salen todos.
  const girar = (g: MensajeVivo["grupo"], cuantos: number) => { const l = vivos.filter((m) => m.grupo === g); return l.map((_, i) => l[(turno * cuantos + i) % l.length]!).slice(0, cuantos); };

  let escogidos: MensajeVivo[];
  if (deEmpresas(aqui)) escogidos = girar("empresa", 3);
  else {
    const primero = regreso && cabe(regreso) ? [regreso] : girar("nuevo", 1);
    escogidos = [...primero, ...girar("dato", 2), ...girar(turno % 4 === 0 ? "empresa" : "ayuda", 1)].slice(0, VIVOS_POR_PAGINA);
  }
  const salida: MensajeBarra[] = [];
  for (let i = 0; i < Math.max(escogidos.length, manuales.length); i++) {
    if (escogidos[i]) salida.push(escogidos[i]!);
    if (manuales[i]) salida.push(manuales[i]!);
  }
  return salida.length ? salida : deKim;
}

/** «Entraron **20 vacantes**» → partes, para resaltar lo que va entre asteriscos. */
export const partesAviso = (t: string): { t: string; fuerte: boolean }[] => t.split(/\*\*(.+?)\*\*/g).map((x, i) => ({ t: x, fuerte: i % 2 === 1 })).filter((x) => x.t);

const EN_SERVIDOR = typeof window === "undefined";
let memoria: { hasta: number; dato: AvisoVivo | undefined } | null = null;

const valido = (d: unknown): d is AvisoVivo => !!d && Array.isArray((d as AvisoVivo).mensajes) && typeof (d as AvisoVivo).dia === "string";

/** Navegador: los mensajes de ahora (copia de la CDN, 2 KB, no toca la base). */
export async function pedirAvisoVivo(): Promise<AvisoVivo | null> {
  const r = await fetch("/api/aviso-vivo");
  if (!r.ok) return null;
  const d: unknown = await r.json();
  return valido(d) ? d : null;
}

/** Solo servidor: los mensajes para incluirlos en la página. Si la CDN no contesta enseguida, la página sale sin ellos. */
export async function avisoVivoParaPagina(origen: string): Promise<AvisoVivo | undefined> {
  if (!EN_SERVIDOR) return undefined;
  if (memoria && memoria.hasta > Date.now()) return memoria.dato;
  try {
    const r = await fetch(`${origen}/api/aviso-vivo`, { signal: AbortSignal.timeout(350) });
    const d: unknown = r.ok ? await r.json() : null;
    if (!valido(d)) throw new Error("sin mensajes");
    memoria = { hasta: Date.now() + 5 * 60_000, dato: d };
    return d;
  } catch {
    // Medio minuto sin volver a preguntar: así una falla no le suma espera a cada página.
    memoria = { hasta: Date.now() + 30_000, dato: memoria?.dato };
    return memoria.dato;
  }
}

/** Lo que vino con la página (servidor: el de esa página; navegador: solo la primera vez). */
let inicial: AvisoVivo | null = null;
export function sembrarAvisoVivo(v: AvisoVivo | undefined | null) {
  if (EN_SERVIDOR) { inicial = v ?? null; return; }
  if (v && !inicial) inicial = v;
}
export const avisoVivoInicial = () => inicial;

/** Vistas y clics de cada mensaje: solo números, una vez por visita. Usa el contador que ya existe, con la marca `aviso-arriba`. */
export function contarAviso(id: string, tipo: "vista" | "clic") {
  if (!/(^|\.)enlacelaboralrd\.com$/.test(location.hostname)) return; // ni pruebas ni copias
  const k = `enlace-aviso-${tipo}-${id}`;
  try { if (localStorage.getItem("enlace-no-contar") || sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch { /* sin almacenamiento */ }
  const env = import.meta.env;
  void fetch(`${env["VITE_SUPABASE_URL"]}/rest/v1/rpc/registrar_anuncio`, {
    method: "POST", keepalive: true,
    headers: { apikey: String(env["VITE_SUPABASE_PUBLISHABLE_KEY"]), "Content-Type": "application/json" },
    body: JSON.stringify({ p_marca: "aviso-arriba", p_espacio: id, p_tipo: tipo }),
  }).catch(() => undefined);
}

/** Nombre con que se cuenta un mensaje de Kim: su texto, corto y sin acentos. */
export const idAviso = (m: MensajeBarra) => m.id ?? `kim-${m.texto.normalize("NFD").replace(/[^a-zA-Z0-9 ]/g, "").toLowerCase().trim().replace(/ +/g, "-").slice(0, 34)}`;
