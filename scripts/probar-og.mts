// Banco de pruebas de las imágenes para compartir: npx tsx scripts/probar-og.mts <qué> [filtro]  → /tmp/og/<qué>-NN.png y /tmp/og/<qué>.png (todas juntas).
// Lee /tmp/filas.json (vacantes en el formato de la base). <qué>: provincias · grupos · combos · empresas · paginas · blog · ig
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import satori from "satori";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
const buf = (f: string) => { const b = readFileSync("public/og/" + f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const fonts = ([["Figtree", "figtree-600.woff", 600], ["Figtree", "figtree-800.woff", 800], ["Unbounded", "unbounded-900.woff", 900], ["Sofia Condensed", "sofia-condensed-900.woff", 900]] as const).map(([name, f, weight]) => ({ name, data: buf(f), weight, style: "normal" as const }));
await initWasm(readFileSync("public/og/resvg.wasm"));
const [, , que = "grupos", filtro = ""] = process.argv;
const { rowToVacante } = await import("../src/lib/vacantes.ts");
const V = JSON.parse(readFileSync("/tmp/filas.json", "utf8")).map(rowToVacante);
const M: [string, unknown][] = [];
let W = 1200, H = 630;
if (["provincias", "grupos", "combos"].includes(que)) {
  const E = await import("../src/lib/empleos.ts"), G = await import("../src/lib/og-grupos.ts"), { todosLosGrupos } = await import("../src/lib/grupos.ts"), { realesDe } = G;
  const ls = que === "combos" ? E.combosActivos(V).map((c: any) => c.landing).filter((_: any, i: number) => process.env.TODO || i % 9 === 0) : todosLosGrupos().map((g: any) => g.landing).filter((l: any) => (l.tipo === "provincia") === (que === "provincias"));
  if (que === "provincias") ls.push(E.landingsProvincia.find((l: any) => /Remoto/.test(l.nombre)));
  ls.forEach((l: any, i: number) => { const x = E.filtrarLanding(l, V); const dis = que === "grupos" ? ((i % 4) + 1) : Number(process.env.D) || undefined; M.push([l.slug, G.nodoGrupo(G.datosGrupo(l, x.length * (l.tipo === "provincia" ? 4 : 1), realesDe(l, x)), (Number(process.env.D) || dis) as any)]); });
} else {
  const X = await import("./probar-og-mas.mts"); const r = await X.muestras(que, V); W = r.W; H = r.H; M.push(...r.M);
}
mkdirSync("/tmp/og", { recursive: true });
const pngs: [string, Uint8Array][] = []; let tm = 0, mx = 0;
for (const [n, nodo] of M.filter(([n]) => !filtro || filtro.split(",").includes(n))) {
  const t0 = performance.now();
  const r = new Resvg(await satori(nodo as never, { width: W, height: H, fonts } as never), { fitTo: { mode: "width", value: W } }), im = r.render(), g = im.asPng(); im.free(); r.free();
  tm += performance.now() - t0; mx = Math.max(mx, g.length); writeFileSync(`/tmp/og/${que}-${n}.png`, g); pngs.push([n, g]);
}
console.log(pngs.length, "imágenes,", Math.round(tm / pngs.length), "ms c/u, máx", Math.round(mx / 1024), "KB");
writeFileSync("/tmp/og/lista.json", JSON.stringify(pngs.map(([n]) => `/tmp/og/${que}-${n}.png`)));
