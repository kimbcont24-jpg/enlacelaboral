// Imágenes de vista previa de las páginas (1200×630). Las fijas se guardan en public/og/paginas/<nombre>.png.
// Uso: npx tsx scripts/og-paginas.mts            → genera las fijas
//      MUESTRAS=1 npx tsx scripts/og-paginas.mts → además guarda muestras de las dinámicas en /tmp/og-muestras
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import satori from "satori";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { ICONOS_GRUPO } from "../src/lib/iconos-grupos.ts";
import { FIJAS, provincia, grupo, empresa } from "../src/lib/og-paginas.ts";

const buf = (f: string) => { const b = readFileSync(`public/og/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const fonts = [
  { name: "Figtree", data: buf("figtree-600.woff"), weight: 600 as const, style: "normal" as const },
  { name: "Figtree", data: buf("figtree-800.woff"), weight: 800 as const, style: "normal" as const },
  { name: "Unbounded", data: buf("unbounded-900.woff"), weight: 900 as const, style: "normal" as const },
  // Solo la usa la de /insignias.
  { name: "Bricolage Grotesque", data: (() => { const b = readFileSync("node_modules/@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff"); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); })(), weight: 800 as const, style: "normal" as const },
];
await initWasm(readFileSync("public/og/resvg.wasm"));
const png = async (nodo: unknown) => new Resvg(await satori(nodo as never, { width: 1200, height: 630, fonts }), { fitTo: { mode: "width", value: 1200 } }).render().asPng();

mkdirSync("public/og/paginas", { recursive: true });
// SOLO=insignias npx tsx scripts/og-paginas.mts → regenera una sola.
for (const [nombre, fn] of Object.entries(FIJAS)) {
  if (process.env.SOLO && process.env.SOLO !== nombre) continue;
  const p = await png(fn());
  writeFileSync(`public/og/paginas/${nombre}.png`, p);
  console.log("ok", nombre, p.length);
}
if (process.env.MUESTRAS) {
  mkdirSync("/tmp/og-muestras", { recursive: true });
  const muestras: [string, unknown][] = [
    ["prov-santiago", provincia("Empleos en", "Santiago", "Vacantes disponibles en Santiago, con información clara.")],
    ["prov-larga", provincia("Empleos en", "San Pedro de Macorís", "Vacantes disponibles en San Pedro de Macorís, con información clara.")],
    ["combo", provincia("Empleos de choferes", "en Santiago", "Vacantes de choferes en Santiago, con información clara.")],
    ...([1, 2, 3, 4] as const).map((d): [string, unknown] => [`grupo-${d}`, grupo({ linea1: "Empleos de", linea2: "Conserjería y limpieza", trazos: ICONOS_GRUPO["spray-can"]! }, d)]),
    ["empresa-corta", empresa("Grupo Ramos")],
    ["empresa-larga", empresa("Banco Popular Dominicano de Ahorros y Préstamos")],
  ];
  for (const [n, nodo] of muestras) writeFileSync(`/tmp/og-muestras/${n}.png`, await png(nodo));
  console.log("muestras en /tmp/og-muestras");
}
