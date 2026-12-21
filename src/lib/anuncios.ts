/**
 * Anuncios automáticos de Google (AdSense) · preparado el 21 dic 2026.
 *
 * Todo está APAGADO hasta que existan las variables en Vercel (Production):
 *
 *   VITE_ADSENSE_CLIENT = ca-pub-XXXXXXXXXXXXXXXX   ← lo da AdSense al crear la cuenta
 *     Con solo esta variable: se publica /ads.txt, la etiqueta de verificación en <head>
 *     y las páginas de privacidad y cookies explican los anuncios. Es lo necesario para SOLICITAR.
 *
 *   VITE_ADSENSE_SLOT = 1234567890   ← lo da AdSense al crear un «bloque de anuncios» (después de la aprobación)
 *     Con esta segunda variable se cargan los anuncios en los espacios permitidos (componente <Anuncio />).
 *
 * Para apagar todo: borrar las variables y volver a publicar.
 *
 * Reglas (decisión del proyecto): nunca anuncios dentro de aplicar, en la ficha de la vacante, en la portada,
 * en paneles, cuentas ni páginas legales. Solo en blog, listados, herramientas, recursos, salarios y Observatorio.
 */
const leer = (v: unknown) => String(v ?? "").trim();

const cliente = leer(import.meta.env["VITE_ADSENSE_CLIENT"]);
const bloque = leer(import.meta.env["VITE_ADSENSE_SLOT"]);

/** ID de editor (ca-pub-…). Vacío si no está bien escrito. */
export const ADSENSE_CLIENT = /^ca-pub-\d{10,20}$/.test(cliente) ? cliente : "";

/** ID del bloque de anuncios adaptable. */
export const ADSENSE_SLOT = ADSENSE_CLIENT && /^\d{6,20}$/.test(bloque) ? bloque : "";

/** Hay cuenta de AdSense conectada (verificación, ads.txt y textos legales). */
export const ADSENSE_CONECTADO = !!ADSENSE_CLIENT;

/** Además se muestran anuncios en los espacios permitidos. */
export const ANUNCIOS_VISIBLES = !!ADSENSE_SLOT;

/** Contenido de /ads.txt (formato oficial de Google). */
export const ADS_TXT = ADSENSE_CLIENT ? `google.com, ${ADSENSE_CLIENT.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n` : "";
