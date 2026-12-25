// Lo que el sitio guarda en `contenido_sitio` (textos, aviso de arriba, apariencia, portada, espacios de marca),
// leído UNA sola vez por página (19 dic 2026).
//
// Antes cada pieza hacía su propia consulta a la base al abrir cualquier página (hasta 5 a la vez) y el aviso
// de arriba aparecía tarde, empujando todo hacia abajo. Ahora:
//  1) El servidor lo incluye en la página (copia en memoria de 1 minuto), así el aviso y los textos salen
//     desde el primer momento.
//  2) En el navegador todas las piezas comparten una única consulta para confirmar que nada cambió.
import { supabase } from "@/integrations/supabase/client";

export type ContenidoSitio = Record<string, string>;

const EN_SERVIDOR = typeof window === "undefined";
const COMPARTIDA_MS = 30_000;
const MEMORIA_SERVIDOR_MS = 60_000;
const ESPERA_SERVIDOR_MS = 1200;

let consulta: { t: number; p: Promise<ContenidoSitio> } | null = null;
/** Lo que vino en la página (navegador) o lo último leído (servidor). Sirve para pintar sin esperar. */
let inicial: ContenidoSitio | null = null;

/** Textos editables desde el panel (ver lib/contenido.ts, que comprueba que esta lista esté completa). */
export const CLAVES_TEXTOS = ["hero_badge", "hero_titulo", "hero_subtitulo", "especialista_cita", "especialista_firma", "reclutadores_titulo", "reclutadores_texto", "pago_datos", "pago_whatsapp"] as const;
/** Lo que además necesita el sitio público. Las claves internas del panel (metas, etc.) no se piden ni viajan. */
const CLAVES_SITIO = ["apariencia", "diseno_vacante", "portada_vacantes", "aliadas_seguimiento", "espacios_marcas"];
/** Lo que va dentro de la página para el primer pintado: aviso, interruptores, textos y apariencia (lo demás se pide después). */
const enPagina = (clave: string) => clave.startsWith("ctl_") || clave.startsWith("aviso_") || clave === "apariencia" || (CLAVES_TEXTOS as readonly string[]).includes(clave);

async function leer(): Promise<ContenidoSitio> {
  const { data, error } = await supabase.from("contenido_sitio").select("clave,valor").or(`clave.like.ctl_*,clave.like.aviso_*,clave.in.(${[...CLAVES_TEXTOS, ...CLAVES_SITIO].join(",")})`);
  if (error) throw error;
  const m: ContenidoSitio = {};
  for (const r of data ?? []) m[r.clave] = r.valor ?? "";
  return m;
}

/** Todo el contenido, de la base. Las piezas que lo piden casi a la vez comparten la misma consulta. */
export function contenidoSitio(): Promise<ContenidoSitio> {
  const vida = EN_SERVIDOR ? MEMORIA_SERVIDOR_MS : COMPARTIDA_MS;
  if (consulta && Date.now() - consulta.t < vida) return consulta.p;
  const p = leer();
  const esta = { t: Date.now(), p };
  consulta = esta;
  // Navegador: lo recién leído es lo que usan las piezas que se monten después (al pasar a otra página).
  p.then((m) => { if (!EN_SERVIDOR) inicial = m; }, () => { if (consulta === esta) consulta = null; });
  return p;
}

/** Después de guardar algo desde el panel: la próxima lectura va a la base. */
export function olvidarContenidoSitio() {
  consulta = null;
}

/** Solo servidor: el contenido para incluirlo en la página. Si la base tarda, la página sale sin él (como antes). */
export async function contenidoParaPagina(): Promise<ContenidoSitio | undefined> {
  if (!EN_SERVIDOR) return undefined;
  try {
    const todo = await Promise.race([contenidoSitio(), new Promise<undefined>((ok) => setTimeout(() => ok(undefined), ESPERA_SERVIDOR_MS))]);
    return todo ? Object.fromEntries(Object.entries(todo).filter(([clave]) => enPagina(clave))) : undefined;
  } catch { return undefined; }
}

/**
 * Lo que vino en la página queda a mano para pintar sin esperar.
 * Servidor: en cada página se usa exactamente lo que se le mandó a esa página (así servidor y navegador pintan lo mismo).
 * Navegador: solo la primera vez; después manda lo último que se leyó de la base.
 */
export function sembrarContenido(m: ContenidoSitio | undefined | null) {
  if (EN_SERVIDOR) { inicial = m ?? null; return; }
  if (m && !inicial) inicial = m;
}

/** Lo que se puede usar sin esperar (o null si la página vino sin contenido). */
export function contenidoInicial(): ContenidoSitio | null {
  return inicial;
}
