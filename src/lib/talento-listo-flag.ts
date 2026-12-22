/**
 * Interruptor de lanzamiento. En false (pedido de Kim, 12 dic 2026: «lo activamos en enero») se ocultan todas las
 * entradas públicas: banda en /empresas, pie del sitio, tarjeta del Banco de Talento, bloque del correo de aplicaciones
 * y sitemap; /talento-listo muestra «Muy pronto» (vista previa completa con ?vista=1). El admin sigue funcionando.
 * Para lanzarlo: cambiar a true.
 */
export const TALENTO_LISTO_ACTIVO = false;
/** Dónde se guarda el pedido a medias cuando la empresa va a entrar a su cuenta (se lee al abrir el panel). */
export const VOLVER_TL = "enlace-volver-talento-listo";
