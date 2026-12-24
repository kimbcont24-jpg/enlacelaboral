// Imagen de vista previa de cada página → public/og/paginas/<id>.png y las ilustraciones del blog → public/ilustraciones/<id>.svg. Uso: npx tsx scripts/og-fijas.mts [id,id]
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import satori from "satori";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { ILUSTRACIONES } from "../src/lib/blog-dibujos.ts";
import { FONDOS_BLOG } from "../src/lib/blog-temas.ts";
import { portadaBlog } from "../src/lib/og-blog.ts";
import { FICHAS, pagina, type IdFicha } from "../src/lib/og-fijas.ts";
const buf = (f: string) => { const b = readFileSync(`public/og/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const fonts = [["Figtree", "figtree-600.woff", 600], ["Figtree", "figtree-800.woff", 800], ["Sofia Condensed", "sofia-condensed-900.woff", 900]].map(([name, f, weight]) => ({ name, data: buf(f as string), weight, style: "normal" }));
await initWasm(readFileSync("public/og/resvg.wasm"));
const solo = process.argv[2]?.split(",");
for (const [id, nodo] of [...Object.keys(FICHAS).map((i) => [i, pagina(i as IdFicha)] as const), ["blog", portadaBlog()] as const]) {
  if (solo && !solo.includes(id)) continue;
  const p = new Resvg(await satori(nodo as never, { width: 1200, height: 630, fonts } as never), { fitTo: { mode: "width", value: 1200 } }).render().asPng();
  writeFileSync(`public/og/paginas/${id}.png`, p);
}
mkdirSync("public/ilustraciones", { recursive: true });
for (const [id, o] of Object.entries(ILUSTRACIONES)) {
  if (FONDOS_BLOG[id] !== o.fondo) throw new Error(`El fondo de «${id}» no coincide con lib/blog-temas.ts`);
  writeFileSync(`public/ilustraciones/${id}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 630">${o.dibujo}</svg>`);
}
console.log("listo");
