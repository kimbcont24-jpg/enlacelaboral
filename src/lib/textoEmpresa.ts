/**
 * Texto original de una vacante que envió una empresa desde /empresas.
 *
 * Regla (21 dic 2026, pedido de Kim): lo que la empresa escribió se publica COMPLETO, tal cual.
 * El lector automático (lib/extraer) solo llena los filtros (área, experiencia, sueldo…);
 * nunca decide qué parte del texto se ve.
 */

/** Líneas internas del formulario: plan, permisos, ficha confidencial. No son parte de la vacante. */
const INTERNA = /^(Plan|Autoriza compartir en redes|Enviada con flyer|Compromisos de inclusi[oó]n|Publicar como confidencial|Ficha confidencial):/i;
/** Encabezado que arma el formulario con sus campos (ya van en título, empresa y provincia). */
const CABECERA_FORM = /^(Puesto|Empresa|Ubicaci[oó]n):/i;

/** El texto que escribió la empresa, sin las líneas internas ni el encabezado del formulario. */
export function textoOriginal(texto: string): string {
  const lineas = (texto ?? "").replace(/\r/g, "").split("\n");
  // El formulario pone «Puesto / Empresa / Ubicación / (ficha)» arriba y una línea en blanco.
  let i = 0;
  while (i < lineas.length && (CABECERA_FORM.test(lineas[i]!.trim()) || INTERNA.test(lineas[i]!.trim()))) i++;
  const cuerpo = lineas.slice(i).filter((l) => !INTERNA.test(l.trim()));
  return cuerpo.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Compara sin viñetas ni numeración («1)», «-», «•»), tildes, signos ni mayúsculas. */
const clave = (s: string) => s.replace(/^\s*(?:[-•*▪●✓✔·]+|\d+\s*[.)-])\s*/, "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");

/**
 * Candado: líneas del original que NO aparecen en lo que se va a publicar.
 * Si devuelve algo, no se publica sin revisar.
 */
export function lineasFaltantes(original: string, publicado: string): string[] {
  const pub = clave(publicado);
  return original
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => clave(l).length >= 3 && !pub.includes(clave(l)));
}
