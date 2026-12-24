/**
 * Interruptor de Enlace Plus (22 dic 2026). En false: nadie lo ve en el menú, el pie, Mi CV ni el sitemap, y /plus dice «Muy pronto»
 * (la vista completa se abre con /plus?vista=1). Para lanzarlo hacen falta dos pasos: poner esto en true y encender «Ventas» en el panel.
 * Va solo en este archivo para que el resto del sitio no cargue la sección.
 */
export const PLUS_ACTIVO = false;
/** Quien prueba con un código debe poder leer lo que acepta: las páginas legales enseñan la parte de Plus si el enlace lleva ?plus=1. */
export const verPlus = (busqueda: string) => PLUS_ACTIVO || /[?&]plus=/.test(busqueda);
export const NOMBRE_PLUS = "Enlace Plus";
/** Diseños de CV que pasan a ser de Plus. Los otros 8 se quedan gratis, incluidos el de primer empleo y el técnico. */
export const DISENOS_PLUS: readonly string[] = ["corporativo", "academico", "linea", "impacto", "nordico", "suizo", "creativo"];
/** Hasta ese día, los 15 diseños son gratis para todo el mundo. Quien use uno antes, lo conserva. */
export const DISENOS_GRATIS_HASTA = "2027-01-15";
