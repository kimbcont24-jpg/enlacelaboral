/**
 * Saca a public/dibujos/<nombre>.svg los dibujos que ya se usan en las imágenes para compartir, para usarlos en las páginas (/explorar).
 * Correr otra vez si cambia un dibujo: npx esbuild scripts/dibujos-svg.ts --bundle --platform=node --outfile=/tmp/d.cjs && node /tmp/d.cjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { ARTE } from "../src/lib/og-areas";
import { EXTRAS } from "../src/lib/og-extras";
import { OBJETOS } from "../src/lib/og-objetos";
import { PROVINCIAS } from "../src/lib/og-provincias";

const FONDO: Record<string, string> = { "el-seibo": "#ffc83d", "la-vega": "#ffc83d", "san-pedro-de-macoris": "#ffc83d", pedernales: "#ffc83d", valverde: "#ffc83d" };
mkdirSync("public/dibujos", { recursive: true });
for (const [nombre, o] of [...Object.entries(PROVINCIAS), ...Object.entries(EXTRAS), ...Object.entries(OBJETOS)])
  writeFileSync(`public/dibujos/${nombre}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 630"><rect width="640" height="630" fill="${FONDO[nombre] ?? o.fondos[0]}"/>${o.dibujo}</svg>`);
// Los de las áreas con tarjeta propia, para el encabezado de /empleos/<área> (lib/dibujos.ts → ENCABEZADO)
for (const [clave, nombre] of [["recursos-humanos", "area-rrhh"], ["salud", "area-salud"], ["tecnologia", "area-tecnologia"], ["contabilidad-y-finanzas", "area-contabilidad"]] as const)
  writeFileSync(`public/dibujos/${nombre}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 630"><rect width="640" height="630" fill="${ARTE[clave]!.fondo}"/>${ARTE[clave]!.dibujo(0)}</svg>`);
