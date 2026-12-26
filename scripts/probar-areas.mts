// Tarjetas de las áreas: npx tsx scripts/probar-areas.mts → /tmp/areas/<área>-<modelo>.png
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import satori from "satori";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
const buf = (f: string) => readFileSync("public/og/" + f);
const fonts = ([["Figtree", "figtree-600.woff", 600], ["Figtree", "figtree-800.woff", 800], ["Sofia Condensed", "sofia-condensed-900.woff", 900]] as const).map(([name, f, weight]) => ({ name, data: buf(f), weight, style: "normal" as const }));
await initWasm(buf("resvg.wasm"));
mkdirSync("/tmp/areas", { recursive: true });
const E = await import("../src/lib/empleos"), G = await import("../src/lib/og-grupos"), V = await import("../src/lib/og-variantes");
const D: [string, number][] = [["recursos-humanos", 131], ["salud", 105], ["tecnologia", 105], ["contabilidad-y-finanzas", 217], ["salud-en-santiago", 12]];
for (const [clave, n] of D) for (const m of [undefined, 10, 11, 1, 4, "e"] as const) {
  const l = E.resolverLanding(clave, [])!, total = Number(process.env.N ?? n), d = G.datosGrupo(l, total), e = m === "e";
  const s = await satori((e ? V.estadoGrupo(d) : G.nodoGrupo(d, m as never)) as never, { width: e ? 1080 : 1200, height: e ? 1920 : 630, fonts } as never);
  const g = new Resvg(s, { fitTo: { mode: "width", value: e ? 1080 : 1200 } }).render().asPng();
  writeFileSync(`/tmp/areas/${clave}-${m ?? 0}.png`, g); console.log(clave, d.nombre, m ?? "sin modelo", Math.round(g.length / 1024), "KB");
}
