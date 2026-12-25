// Guarda como imagen fija el modelo principal de cada página (PRINCIPAL en lib/variantes.ts) → public/og/paginas/<página>.png, y la portada también como respaldo.
// Uso: npx tsx scripts/og-principales.mts   (después: npx tsx scripts/og-minis.mts). OJO: og-paginas.mts dibuja las de antes; no correrlo sin SOLO=insignias.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import satori from "satori";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { nodoVariante } from "../src/lib/og-variantes.ts";
import { PRINCIPAL, type IdPagina } from "../src/lib/variantes.ts";
const buf = (f: string) => { const b = readFileSync("public/og/" + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const fonts = ([["Figtree", "figtree-600.woff", 600], ["Figtree", "figtree-800.woff", 800], ["Sofia Condensed", "sofia-condensed-900.woff", 900]] as const).map(([name, f, weight]) => ({ name, data: buf(f), weight, style: "normal" as const }));
await initWasm(readFileSync("public/og/resvg.wasm"));
for (const [id, n] of Object.entries(PRINCIPAL)) {
  const p = new Resvg(await satori(nodoVariante(id as IdPagina, n, { total: 0, reales: [] }) as never, { width: 1200, height: 630, fonts } as never)).render().asPng();
  writeFileSync(`public/og/paginas/${id}.png`, p);
  console.log(id, Math.round(p.length / 1024), "KB");
}
copyFileSync("public/og/paginas/portada.png", "public/og/enlace-laboral-rd.png");
