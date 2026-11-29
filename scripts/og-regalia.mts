// Imagen de vista previa (1200×630) de la calculadora de regalía pascual, para WhatsApp, Facebook, LinkedIn y Google.
// Es un archivo fijo (no gasta servidor). Uso: ANIO=2026 npx tsx scripts/og-regalia.mts → public/og/regalia-pascual-<año>.png
import { readFileSync, writeFileSync } from "node:fs";
import satori from "satori";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { marca } from "../src/lib/og.ts";

const ANIO = String(process.env.ANIO ?? new Date().getFullYear());
const NAVY = "#0a2f5c", ORO = "#ffd84d", CIELO = "#8ec1ff";
const buf = (f: string) => { const b = readFileSync(`public/og/${f}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
type Nodo = { type: string; props: Record<string, unknown> };
const h = (type: string, style: Record<string, unknown>, ...children: unknown[]): Nodo => ({ type, props: { style: { display: "flex", ...style }, children: children.length === 1 ? children[0] : children } });

const pastilla = (t: string) => h("div", { padding: "10px 22px", borderRadius: 999, border: "2px solid rgba(255,255,255,0.32)", fontSize: 25, fontWeight: 600 }, t);
const modelo = h("div", { width: 1200, height: 630, flexDirection: "column", background: "linear-gradient(135deg, #0d3a70 0%, #071f3d 100%)", fontFamily: "Figtree", color: "#fff", position: "relative", overflow: "hidden" },
  h("div", { position: "absolute", right: -170, top: -210, width: 560, height: 560, borderRadius: 999, background: "rgba(29,111,242,0.30)" }),
  h("div", { position: "absolute", right: -60, bottom: -190, width: 420, height: 420, borderRadius: 999, border: "44px solid rgba(142,193,255,0.13)" }),
  h("div", { position: "absolute", left: 0, top: 0, width: 14, height: 630, background: ORO }),
  h("div", { alignItems: "center", justifyContent: "space-between", padding: "44px 64px 0 72px" },
    h("div", { alignItems: "center", gap: 12 }, marca(54, "#ffffff", CIELO),
      h("div", { fontSize: 34, fontWeight: 800, letterSpacing: -1 }, h("span", { display: "block" }, "Enlace"), h("span", { display: "block", color: CIELO, marginLeft: 9 }, "Laboral"))),
    h("div", { padding: "9px 20px", borderRadius: 999, background: ORO, color: NAVY, fontSize: 20, fontWeight: 800, letterSpacing: 3 }, "CALCULADORA GRATIS")),
  h("div", { flex: 1, alignItems: "center", justifyContent: "space-between", padding: "0 64px 0 72px", gap: 40 },
    h("div", { flexDirection: "column", maxWidth: 740 },
      h("div", { fontSize: 31, fontWeight: 800, color: CIELO }, "¿Cuánto te toca de"),
      h("div", { fontFamily: "Unbounded", fontSize: 78, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2.5, color: ORO, marginTop: 8 }, "regalía"),
      h("div", { fontFamily: "Unbounded", fontSize: 78, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2.5, color: ORO }, `pascual ${ANIO}?`),
      h("div", { fontSize: 31, fontWeight: 600, marginTop: 20 }, "Calcula tu doble sueldo en segundos.")),
    h("div", { flexDirection: "column", alignItems: "center", justifyContent: "center", width: 300, height: 270, borderRadius: 44, flexShrink: 0, background: ORO, color: NAVY, transform: "rotate(4deg)", boxShadow: "0 30px 60px rgba(0,0,0,0.35)" },
      h("div", { fontSize: 21, fontWeight: 800, letterSpacing: 2, whiteSpace: "nowrap" }, "SE PAGA HASTA EL"),
      h("div", { fontFamily: "Unbounded", fontSize: 112, fontWeight: 700, lineHeight: 1, letterSpacing: -4, marginTop: 4 }, "20"),
      h("div", { fontSize: 25, fontWeight: 800, letterSpacing: 3, marginTop: 2, whiteSpace: "nowrap" }, "DE DICIEMBRE"))),
  h("div", { alignItems: "center", justifyContent: "space-between", padding: "0 64px 44px 72px" },
    h("div", { gap: 12 }, pastilla("Sin registro"), pastilla("Sin descuentos"), pastilla("Código de Trabajo")),
    h("div", { fontSize: 27, fontWeight: 800, color: ORO }, "enlacelaboralrd.com")));

await initWasm(readFileSync("public/og/resvg.wasm"));
const svg = await satori(modelo as never, { width: 1200, height: 630, fonts: [
  { name: "Figtree", data: buf("figtree-600.woff"), weight: 600, style: "normal" },
  { name: "Figtree", data: buf("figtree-800.woff"), weight: 800, style: "normal" },
  { name: "Unbounded", data: buf("unbounded-700.woff"), weight: 700, style: "normal" },
] });
const png = new Resvg(svg, { fitTo: { mode: "width", value: 1200 } }).render().asPng();
writeFileSync(`public/og/regalia-pascual-${ANIO}.png`, png);
console.log("ok", `public/og/regalia-pascual-${ANIO}.png`, png.length);
