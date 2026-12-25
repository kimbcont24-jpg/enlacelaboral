// Dibuja los modelos de las páginas (lib/og-variantes) para revisarlos: npx tsx scripts/probar-variantes.mts [página,página] → /tmp/var/<página>-<n>.png y /tmp/var/alto-<página>-<n>.png
// Con vacantes de ejemplo en /tmp/reales.json ([{titulo,empresa,lugar,salario}]) salen también las que llevan datos del día.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import satori from "satori";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { cuentaPropias, estadoGrupo, nodoEstado, nodoVariante } from "../src/lib/og-variantes.ts";
import { esPagina, modelosDe, PAGINAS_CON_MODELOS } from "../src/lib/variantes.ts";
const buf = (f: string) => { const b = readFileSync("public/og/" + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const fonts = ([["Figtree", "figtree-600.woff", 600], ["Figtree", "figtree-800.woff", 800], ["Unbounded", "unbounded-900.woff", 900], ["Sofia Condensed", "sofia-condensed-900.woff", 900]] as const).map(([name, f, weight]) => ({ name, data: buf(f), weight, style: "normal" as const }));
await initWasm(readFileSync("public/og/resvg.wasm"));
mkdirSync("/tmp/var", { recursive: true });
const solo = process.argv[2]?.split(","), reales = existsSync("/tmp/reales.json") ? JSON.parse(readFileSync("/tmp/reales.json", "utf8")) : [];
let cuantas = 0, mx = 0, lento = 0;
const guardar = async (n: string, nodo: unknown, w: number, h: number) => { const t0 = performance.now(), r = new Resvg(await satori(nodo as never, { width: w, height: h, fonts } as never)), im = r.render(), g = im.asPng(); im.free(); r.free(); lento = Math.max(lento, performance.now() - t0); mx = Math.max(mx, g.length); cuantas++; writeFileSync(`/tmp/var/${n}.png`, g); };
for (const id of PAGINAS_CON_MODELOS) {
  const ms = modelosDe(id), propias = cuentaPropias(id);
  if (propias.length !== ms.filter((m) => m.nombre !== "Anterior").length - 3 || propias.some((x, i) => (x === "ambas") !== ms[i + 1]!.alta)) throw new Error(`Los modelos de «${id}» no cuadran con lib/variantes.ts`);
  if (solo && !solo.includes(id)) continue;
  for (const m of ms) {
    if (m.n > 1 && m.nombre !== "Anterior") await guardar(`${id}-${m.n}`, nodoVariante(id, m.n, { total: Number(process.env.TOTAL ?? 2787), reales }), 1200, 630);
    if (m.alta) await guardar(`alto-${id}-${m.n}`, nodoEstado(id, m.n), 1080, 1920);
  }
}
if (!solo || solo.some((x) => !esPagina(x))) {
  const Em = await import("../src/lib/empleos.ts"), G = await import("../src/lib/og-grupos.ts"), { todosLosGrupos } = await import("../src/lib/grupos.ts");
  for (const { landing } of todosLosGrupos()) if (!solo || solo.includes(landing.slug)) await guardar(`grupo-${landing.slug}`, estadoGrupo(G.datosGrupo(landing, 37 + (landing.slug.length * 53) % 900)), 1080, 1920);
  void Em;
}
console.log(cuantas, "imágenes · la más pesada", Math.round(mx / 1024), "KB · la más lenta", Math.round(lento), "ms");
