// Saca de lucide-react (licencia ISC) los trazos de los íconos que usan las imágenes para compartir (/og/empleos/<slug>.png).
// Se guardan en src/lib/iconos-grupos.ts para no cargar la librería entera en el servidor.
// Uso: node scripts/iconos-grupos.mjs   (después de agregar un nombre a la lista)
import { readFileSync, writeFileSync } from "node:fs";
const NOMBRES = `badge-dollar-sign truck calculator palmtree utensils wrench factory briefcase-business users laptop headset stethoscope megaphone spray-can shield-check hard-hat graduation-cap scale scissors sprout
car bike wallet-cards shopping-bag shopping-cart concierge-bell file-pen-line folder-open receipt-text chart-column-increasing package cog bed-double coffee chef-hat heart-pulse microscope pill book-open drafting-compass code-xml life-buoy palette clipboard-list crown
zap snowflake droplets hammer croissant beef forklift store hand-helping hand-coins landmark badge-check search-check party-popper pen-tool keyboard brain banknote ship database plane kanban ruler
building-2 container sparkles eye languages house trending-up star user-round-check user-round-cog wrench map-pin briefcase`.split(/\s+/);
const out = {};
for (const n of new Set(NOMBRES)) {
  const ruta = (x) => new URL(`../node_modules/lucide-react/dist/esm/icons/${x}.js`, import.meta.url);
  let m = await import(ruta(n));
  // Nombre viejo de un ícono: el archivo solo apunta al nuevo.
  if (!m.__iconNode) m = await import(ruta(readFileSync(ruta(n), "utf8").match(/from '\.\/(.+?)\.js'/)[1]));
  out[n] = m.__iconNode.map(([t, a]) => { const { key, ...r } = a; return [t, r]; });
}
writeFileSync("src/lib/iconos-grupos.ts", `/** Generado con scripts/iconos-grupos.mjs. Íconos de Lucide (ISC), 24×24, solo trazo. */
export type TrazosIcono = [string, Record<string, string | number>][];
export const ICONOS_GRUPO: Record<string, TrazosIcono> = ${JSON.stringify(out)};
`);
console.log(Object.keys(out).length, "íconos");
