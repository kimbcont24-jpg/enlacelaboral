// Miniaturas (480 px, WebP de 5 a 15 KB) de las imágenes fijas → public/og/mini/<id>.webp, para Admin → Crecer → Todos los diseños.
// Uso: npx tsx scripts/og-minis.mts  (correr después de og-fijas.mts, og-paginas.mts u og-regalia.mts)
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import satori from "satori";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import encode, { init } from "@jsquash/webp/encode.js";
import { modeloDuelo } from "../src/lib/og.ts";
const leer = (f: string) => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer; };
await initWasm(leer("public/og/resvg.wasm"));
await init(await WebAssembly.compile(leer("node_modules/@jsquash/webp/codec/enc/webp_enc_simd.wasm")));
mkdirSync("public/og/mini", { recursive: true });
const guardar = async (id: string, svg: string) => {
  const im = new Resvg(svg, { fitTo: { mode: "width", value: 480 } }).render();
  writeFileSync(`public/og/mini/${id}.webp`, new Uint8Array(await encode({ data: new Uint8ClampedArray(im.pixels), width: im.width, height: im.height, colorSpace: "srgb" } as ImageData, { quality: 82 })));
};
const deArchivo = (id: string, f: string) => guardar(id, `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><image width="1200" height="630" href="data:image/png;base64,${readFileSync(f).toString("base64")}"/></svg>`);
for (const f of readdirSync("public/og/paginas")) await deArchivo(f.replace(".png", ""), `public/og/paginas/${f}`);
await deArchivo("regalia-pascual", `public/og/${readdirSync("public/og").filter((f) => f.startsWith("regalia-pascual-")).sort().at(-1)}`);
const fonts = ([["Figtree", "figtree-600.woff", 600], ["Figtree", "figtree-800.woff", 800], ["Unbounded", "unbounded-900.woff", 900]] as const).map(([name, f, weight]) => ({ name, data: leer(`public/og/${f}`), weight, style: "normal" as const }));
await guardar("duelo", await satori(modeloDuelo([]) as never, { width: 1200, height: 630, fonts }));
console.log(readdirSync("public/og/mini").length, "miniaturas");
