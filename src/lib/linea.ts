/* ───────── Línea gráfica de Instagram · Enlace Laboral RD (aprobada por Kim el 13 dic 2026) ─────────
 * Basada en las referencias que Kim trajo (ola navy del Chofer y la familia de piezas), con el logo real,
 * íconos de oficio dibujados a mano, Figtree grande, etiqueta amarilla, subrayado, curvas suaves y botón.
 * Un solo archivo para vacantes (src/lib/ig.ts) y contenido (src/lib/feed.ts), así todo combina.
 * 1080×1350 (4:5). Render: satori → resvg. Emojis: Twemoji (paquete local o CDN).
 */
import satori from "satori";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { marca } from "./og";

export type N = { type: string; props: Record<string, unknown> };
export const h = (type: string, props: Record<string, unknown>, ...c: unknown[]): N => {
  const k = c.flat().filter((x) => x !== null && x !== false && x !== undefined);
  const style = type === "div" ? { display: "flex", ...((props["style"] as Record<string, unknown> | undefined) ?? {}) } : props["style"];
  return { type, props: { ...props, style, children: k.length === 0 ? undefined : k.length === 1 ? k[0] : k } };
};
const box = (s: Record<string, unknown>, ...c: unknown[]) => h("div", { style: s }, ...c);
export const NAVY = "#0a2f5c", AZUL = "#1d6ff2", SOL = "#ffc83d", CELESTE = "#e3edff", CIELO = "#8ec1ff", VERDE = "#0f7a43", ROJO = "#ce1126";
export const W = 1080, H = 1350;
const svg = (w: number, hh: number, vb: string, ...c: unknown[]) => h("svg", { width: w, height: hh, viewBox: vb, fill: "none" }, ...c);
const st = (d: string, color: string, sw: number) => h("path", { d, stroke: color, "stroke-width": sw, "stroke-linecap": "round", "stroke-linejoin": "round", fill: "none" });

/* ── Render ── */
let fuentes: { name: string; data: ArrayBuffer; weight: 600 | 700 | 800; style: "normal" }[] | null = null;
let wasm: Promise<void> | null = null;
async function preparar(origen: string) {
  if (!fuentes) {
    const cargar = async (f: string) => { const r = await fetch(`${origen}/og/${f}`); if (!r.ok) throw new Error(`fuente ${f}`); return r.arrayBuffer(); };
    fuentes = [
      { name: "Figtree", data: await cargar("figtree-600.woff"), weight: 600, style: "normal" },
      { name: "Figtree", data: await cargar("figtree-800.woff"), weight: 800, style: "normal" },
    ];
  }
  if (!wasm) wasm = fetch(`${origen}/og/resvg.wasm`).then((r) => r.arrayBuffer()).then((b) => initWasm(b)).catch((e) => { wasm = null; throw e; });
  await wasm;
}
const emojiCache = new Map<string, string>();
async function emoji(seg: string): Promise<string> {
  const cp = [...seg].map((x) => x.codePointAt(0)!.toString(16)).filter((x) => x !== "fe0f").join("-");
  if (!emojiCache.has(cp)) {
    try { const fs = await import("node:fs"); const f = `node_modules/@twemoji/svg/${cp}.svg`; if (fs.existsSync(f)) { emojiCache.set(cp, fs.readFileSync(f, "utf8")); return emojiCache.get(cp)!; } } catch { /* sin fs */ }
    const r = await fetch(`https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/${cp}.svg`).catch(() => null);
    emojiCache.set(cp, r && r.ok ? await r.text() : "<svg xmlns='http://www.w3.org/2000/svg'/>");
  }
  return emojiCache.get(cp)!;
}
export async function renderLinea(nodo: N, origen: string): Promise<Uint8Array> {
  await preparar(origen);
  const s = await satori(nodo as never, { width: W, height: H, fonts: fuentes!, loadAdditionalAsset: async (code: string, seg: string) => (code === "emoji" ? `data:image/svg+xml;base64,${Buffer.from(await emoji(seg)).toString("base64")}` : seg) });
  return new Resvg(s, { fitTo: { mode: "width", value: W } }).render().asPng();
}

/* ── Íconos de oficio y de tema, dibujados a mano (200×200, trazo grueso) ── */
function engrane(cx: number, cy: number, r1: number, r2: number, n: number) {
  let d = "";
  for (let i = 0; i < n * 2; i++) {
    const a0 = (Math.PI * i) / n, a1 = (Math.PI * (i + 1)) / n, r = i % 2 ? r1 : r2;
    const p = (a: number) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
    d += `${i === 0 ? "M" : "L"}${p(a0 + 0.08)} L${p(a1 - 0.08)} `;
  }
  return d + "Z";
}
export const OFICIO: Record<string, (c: string, sw: number) => unknown[]> = {
  volante: (c, sw) => [h("circle", { cx: 100, cy: 100, r: 72, stroke: c, "stroke-width": sw }), h("circle", { cx: 100, cy: 100, r: 17, stroke: c, "stroke-width": sw }),
    st("M30 94 C 62 78, 138 78, 170 94", c, sw), st("M30 112 C 52 108, 72 106, 83 104", c, sw), st("M170 112 C 148 108, 128 106, 117 104", c, sw),
    st("M88 115 C 84 136, 80 152, 78 170", c, sw), st("M112 115 C 116 136, 120 152, 122 170", c, sw)],
  caja: (c, sw) => [st("M34 128 h132 a8 8 0 0 1 8 8 v24 a8 8 0 0 1 -8 8 h-132 a8 8 0 0 1 -8 -8 v-24 a8 8 0 0 1 8 -8z", c, sw), st("M52 128 L60 80 H140 L148 128", c, sw),
    st("M92 80 V62 M108 80 V62", c, sw), st("M70 34 h60 a6 6 0 0 1 6 6 v16 a6 6 0 0 1 -6 6 h-60 a6 6 0 0 1 -6 -6 v-16 a6 6 0 0 1 6 -6z", c, sw),
    st("M74 96 h10 M95 96 h10 M116 96 h10 M72 112 h10 M95 112 h10 M118 112 h10", c, sw * 0.9), st("M84 148 h32", c, sw)],
  audifonos: (c, sw) => [st("M40 124 V104 a60 60 0 0 1 120 0 V124", c, sw), st("M34 114 h18 a8 8 0 0 1 8 8 v34 a8 8 0 0 1 -8 8 h-18 a8 8 0 0 1 -8 -8 v-34 a8 8 0 0 1 8 -8z", c, sw),
    st("M148 114 h18 a8 8 0 0 1 8 8 v34 a8 8 0 0 1 -8 8 h-18 a8 8 0 0 1 -8 -8 v-34 a8 8 0 0 1 8 -8z", c, sw), st("M166 164 C 166 182, 150 186, 118 186", c, sw), h("circle", { cx: 110, cy: 186, r: 7, fill: c })],
  engranaje: (c, sw) => [st(engrane(100, 100, 58, 78, 9), c, sw), h("circle", { cx: 100, cy: 100, r: 24, stroke: c, "stroke-width": sw })],
  maletin: (c, sw) => [st("M44 72 h112 a14 14 0 0 1 14 14 v68 a14 14 0 0 1 -14 14 h-112 a14 14 0 0 1 -14 -14 v-68 a14 14 0 0 1 14 -14z", c, sw),
    st("M76 72 V56 a10 10 0 0 1 10 -10 h28 a10 10 0 0 1 10 10 V72", c, sw), st("M30 112 H86 M114 112 H170", c, sw), st("M88 104 h24 v18 h-24z", c, sw)],
  laptop: (c, sw) => [st("M44 50 h112 a8 8 0 0 1 8 8 v74 H36 v-74 a8 8 0 0 1 8 -8z", c, sw), st("M22 132 H178 l-8 18 a8 8 0 0 1 -7 4 H37 a8 8 0 0 1 -7 -4z", c, sw), st("M86 142 h28", c, sw)],
  camion: (c, sw) => [st("M20 54 h96 v86 H20z", c, sw), st("M116 82 h36 l28 30 v28 h-64z", c, sw), h("circle", { cx: 54, cy: 150, r: 16, stroke: c, "stroke-width": sw }), h("circle", { cx: 148, cy: 150, r: 16, stroke: c, "stroke-width": sw })],
  cruz: (c, sw) => [st("M78 30 h44 v48 h48 v44 h-48 v48 h-44 v-48 h-48 v-44 h48z", c, sw)],
  gorro: (c, sw) => [st("M60 100 a30 30 0 0 1 10 -56 a34 34 0 0 1 60 0 a30 30 0 0 1 10 56 v50 H60z", c, sw), st("M60 128 h80", c, sw)],
  casco: (c, sw) => [st("M30 140 h140 v20 H30z", c, sw), st("M46 140 a54 54 0 0 1 108 0", c, sw), st("M86 88 v-30 h28 v30", c, sw)],
  escudo: (c, sw) => [st("M100 22 L162 46 V98 C162 140 134 168 100 180 C66 168 38 140 38 98 V46 Z", c, sw), st("M72 102 l20 20 l38 -40", c, sw)],
  bombillo: (c, sw) => [st("M100 28 a52 52 0 0 1 32 93 c-6 5 -9 11 -9 18 v8 h-46 v-8 c0 -7 -3 -13 -9 -18 a52 52 0 0 1 32 -93z", c, sw), st("M80 166 h40 M86 184 h28", c, sw)],
  documento: (c, sw) => [st("M56 22 h62 l36 36 v120 h-98z", c, sw), st("M118 22 v36 h36", c, sw), st("M78 92 h54 M78 116 h54 M78 140 h36", c, sw)],
  calculadora: (c, sw) => [st("M66 18 h68 a14 14 0 0 1 14 14 v136 a14 14 0 0 1 -14 14 h-68 a14 14 0 0 1 -14 -14 v-136 a14 14 0 0 1 14 -14z", c, sw), st("M74 42 h52 v30 h-52z", c, sw), st("M78 100 h4 M98 100 h4 M118 100 h4 M78 124 h4 M98 124 h4 M118 124 h4 M78 148 h4 M98 148 h24", c, sw * 1.3)],
  chat: (c, sw) => [st("M40 44 h120 a16 16 0 0 1 16 16 v66 a16 16 0 0 1 -16 16 h-62 l-34 26 v-26 h-24 a16 16 0 0 1 -16 -16 v-66 a16 16 0 0 1 16 -16z", c, sw), st("M70 92 h4 M98 92 h4 M126 92 h4", c, sw * 1.5)],
  corazon: (c, sw) => [st("M100 170 C 40 130, 22 96, 30 70 C 38 42, 76 34, 100 62 C 124 34, 162 42, 170 70 C 178 96, 160 130, 100 170 Z", c, sw)],
  calendario: (c, sw) => [st("M36 46 h128 a10 10 0 0 1 10 10 v108 a10 10 0 0 1 -10 10 h-128 a10 10 0 0 1 -10 -10 v-108 a10 10 0 0 1 10 -10z", c, sw), st("M26 86 H174 M68 30 v28 M132 30 v28", c, sw), st("M64 118 h4 M98 118 h4 M132 118 h4 M64 146 h4 M98 146 h4", c, sw * 1.4)],
};
const OFICIOS: [RegExp, string][] = [
  [/chofer|conductor|motoriz|mensajer|reparto|delivery|transport|patana/i, "volante"],
  [/cajer|caja\b|cobro|ventanill/i, "caja"],
  [/contab|contable|financ|impuesto|costos|auditor|n[oó]mina|analista/i, "calculadora"],
  [/servicio al cliente|call center|representante|recepcion|atenci[oó]n|telemercadeo/i, "audifonos"],
  [/mec[aá]nic|electric|mantenim|t[eé]cnico|operario|operador|producci[oó]n|industrial|planta|calidad/i, "engranaje"],
  [/desarroll|software|programad|sistemas|developer|tecnolog|datos|soporte|inform[aá]tic/i, "laptop"],
  [/almac|bodega|inventario|log[ií]stic|despacho|estibador|empaque/i, "camion"],
  [/m[eé]dic|enfermer|farmac|salud|laboratorio|bioanal/i, "cruz"],
  [/cocin|chef|panad|steward|camarer|mesero|bartender|ayudante de cocina/i, "gorro"],
  [/ingenier|arquitect|construc|obra|maestro de obra|seguridad industrial/i, "casco"],
];
export const oficioDe = (titulo: string) => OFICIOS.find(([r]) => r.test(titulo))?.[1] ?? "maletin";
const TEMAS: [RegExp, string][] = [
  [/\bcv\b|curr[ií]cul|hoja de vida/i, "documento"], [/entrevista|pregunt|reclutador/i, "chat"], [/salario|sueldo|regal[ií]a|pago|dinero|neto/i, "calculadora"],
  [/estafa|fraude|cobra|alerta|cuidado/i, "escudo"], [/semana|enero|diciembre|año|calendario|fecha/i, "calendario"], [/ansiedad|bienestar|descans|calma|emoci/i, "corazon"],
  [/empleo|trabajo|carrera|puesto/i, "maletin"],
];
export const temaDe = (t: string) => TEMAS.find(([r]) => r.test(t))?.[1] ?? "bombillo";

/* ── Piezas comunes ── */
const mini = (d: string[], tam: number, c = "#fff") => h("svg", { width: tam, height: tam, viewBox: "0 0 24 24", fill: "none", stroke: c, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" }, ...d.map((x) => h("path", { d: x })));
const PIN = ["M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0", "M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"];
const RELOJ = ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M12 6v6l4 2"];
const EMPRESA = ["M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z", "M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2", "M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2", "M10 6h4", "M10 10h4", "M10 14h4", "M10 18h4"];
const CHECK = ["M5 12.5l4.5 4.5L19 7.5"];
const EQUIS = ["M6.5 6.5l11 11", "M17.5 6.5l-11 11"];
const mano = () => svg(150, 130, "0 0 150 130",
  h("circle", { cx: 88, cy: 38, r: 32, fill: NAVY }), st("M88 22 v32 M98 28 c-4 -5 -20 -5 -20 3 c0 9 20 4 20 13 c0 8 -16 8 -20 3", "#fff", 5.5),
  h("path", { d: "M10 92 L36 78 C 48 72, 62 72, 74 78 L102 78 C 112 78, 112 92, 102 92 L80 92 L122 70 C 130 66, 138 76, 132 84 L98 114 C 94 117, 90 118, 86 118 L36 118 L22 124 Z", fill: NAVY }));
const flecha = (c: string, t = 48) => h("svg", { width: t, height: t, viewBox: "0 0 24 24", fill: "none", stroke: c, "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" }, h("path", { d: "M5 12h14" }), h("path", { d: "m13 5 7 7-7 7" }));
const globo = (c: string, t = 46) => h("svg", { width: t, height: t, viewBox: "0 0 24 24", fill: "none", stroke: c, "stroke-width": 2, "stroke-linecap": "round" }, h("circle", { cx: 12, cy: 12, r: 10 }), h("path", { d: "M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" }), h("path", { d: "M2 12h20" }));
const logo = (oscuro: boolean, tam = 96) => box({ alignItems: "center", gap: Math.round(tam * 0.23) }, marca(tam, oscuro ? "#fff" : NAVY, oscuro ? CIELO : AZUL),
  box({ flexDirection: "column", fontSize: Math.round(tam * 0.56), fontWeight: 600, lineHeight: 1.0, letterSpacing: -1, color: oscuro ? "#fff" : NAVY }, box({}, "Enlace"), box({}, "Laboral RD")));
const web = (color: string, left = 80) => box({ position: "absolute", left, bottom: 62, alignItems: "center", gap: 20, fontSize: 40, fontWeight: 600, color }, globo(color), "enlacelaboralrd.com");
const chip = (t: string, bg = SOL, tinta = NAVY, fs = 46) => box({ alignSelf: "flex-start", fontSize: fs, fontWeight: 800, background: bg, color: tinta, padding: "10px 38px", borderRadius: 999 }, t);
const boton = (t: string, bg: string, tinta: string, fs = 52) => box({ alignSelf: "flex-start", alignItems: "center", gap: 24, padding: "26px 58px", borderRadius: 999, background: bg, color: tinta, fontSize: fs, fontWeight: 800, boxShadow: "0 14px 30px rgba(6,29,60,0.25)" }, t, flecha(tinta));
const subr = (c = SOL, w = 220) => box({ width: w, height: 8, borderRadius: 8, background: c, marginTop: 34 });
const trazo = (w: number, c = SOL) => svg(w, 44, `0 0 ${w} 44`, st(`M8 32 C ${w * 0.3} 8, ${w * 0.66} 4, ${w - 8} 16`, c, 12));
const circ = (d: string[], bg = NAVY, t = 78, c = "#fff") => box({ width: t, height: t, borderRadius: 999, background: bg, alignItems: "center", justifyContent: "center", flexShrink: 0 }, mini(d, Math.round(t * 0.5), c));
const dato = (d: string[], t: string, tinta: string, bg = NAVY, fs = 42, max = 470) => box({ alignItems: "center", gap: 24, fontSize: fs, fontWeight: 600, color: tinta }, circ(d, bg), box({ display: "block", maxWidth: max }, t));
const aro = (oficio: string, left: number, top: number, d = 260, color = "#fff") => box({ position: "absolute", left, top, width: d, height: d, borderRadius: 999, border: `11px solid ${color}`, alignItems: "center", justifyContent: "center" }, svg(Math.round(d * 0.73), Math.round(d * 0.73), "0 0 200 200", ...(OFICIO[oficio] ?? OFICIO["maletin"]!)(color, 10)));
const icono = (k: string, d: number, color: string, conAro = false) => conAro
  ? box({ width: d, height: d, borderRadius: 999, border: `10px solid ${color}`, alignItems: "center", justifyContent: "center", flexShrink: 0 }, svg(Math.round(d * 0.7), Math.round(d * 0.7), "0 0 200 200", ...(OFICIO[k] ?? OFICIO["bombillo"]!)(color, 10)))
  : svg(d, d, "0 0 200 200", ...(OFICIO[k] ?? OFICIO["bombillo"]!)(color, 9));
const E = (e: string, tam: number) => box({ fontSize: tam, lineHeight: 1 }, e);
const defs = () => h("defs", {},
  h("linearGradient", { id: "g1", x1: "0", y1: "0", x2: "1", y2: "1" }, h("stop", { offset: "0", "stop-color": "#2f7bff" }), h("stop", { offset: "1", "stop-color": "#1450c0" })),
  h("linearGradient", { id: "g2", x1: "0", y1: "0", x2: "0.6", y2: "1" }, h("stop", { offset: "0", "stop-color": "#123f86" }), h("stop", { offset: "0.55", "stop-color": NAVY }), h("stop", { offset: "1", "stop-color": "#061d3c" })),
  h("radialGradient", { id: "l1" }, h("stop", { offset: "0", "stop-color": "#4d8dff", "stop-opacity": "0.55" }), h("stop", { offset: "1", "stop-color": "#4d8dff", "stop-opacity": "0" })),
  h("radialGradient", { id: "l2" }, h("stop", { offset: "0", "stop-color": "#ffc83d", "stop-opacity": "0.30" }), h("stop", { offset: "1", "stop-color": "#ffc83d", "stop-opacity": "0" })));
const capa = (...c: unknown[]) => box({ position: "absolute", left: 0, top: 0 }, svg(W, H, `0 0 ${W} ${H}`, defs(), ...c));
const F_NAVY = "linear-gradient(160deg, #134489 0%, #0a2f5c 55%, #061d3c 100%)";
const F_AZUL = "linear-gradient(160deg, #2f80ff 0%, #1d6ff2 50%, #1452c2 100%)";
const F_SOL = "linear-gradient(160deg, #ffd45e 0%, #ffc83d 60%, #f5b82a 100%)";
const lienzo = (bg: string, tinta: string, ...c: unknown[]) => box({ width: W, height: H, flexDirection: "column", background: bg, color: tinta, fontFamily: "Figtree", position: "relative", overflow: "hidden", padding: "72px 0 0 72px" }, ...c);
const columna = (w: number, ...c: unknown[]) => box({ flexDirection: "column", flex: 1, justifyContent: "center", paddingTop: 40, paddingBottom: 130, width: w }, ...c);
const tamT = (t: string) => t.length <= 7 ? 178 : t.length <= 11 ? 138 : t.length <= 18 ? 100 : t.length <= 30 ? 84 : t.length <= 46 ? 72 : 62;
/** Baja el tamaño si la palabra más larga no cabe en el ancho (Figtree 800 ≈ 0.58 em por letra). */
export const cabe = (t: string, ancho: number, fs: number) => Math.min(fs, Math.floor(ancho / (Math.max(...t.split(/\s+/).map((w) => w.length), 1) * 0.58)));

/* ═══════════════ VACANTES ═══════════════ */
export type Vac = { titulo: string; empresa?: string; lugar: string; jornada: string; modalidad?: string; salario?: string; desde?: boolean; oficio: string };
const salarioCard = (v: Vac, bg: string, ancho: number) => box({ alignItems: "center", gap: 28, padding: "24px 36px", borderRadius: 40, background: bg, width: ancho, color: NAVY, boxShadow: "0 16px 36px rgba(6,29,60,0.14)" },
  mano(), box({ width: 4, height: 110, borderRadius: 4, background: NAVY }),
  box({ flexDirection: "column" }, box({ fontSize: 40, fontWeight: 600 }, v.salario && v.desde ? "Salario desde" : "Salario"),
    box({ fontSize: !v.salario ? 56 : v.salario.length > 12 ? 40 : 66, fontWeight: 800, letterSpacing: -1.5, lineHeight: 1.05, display: "block", maxWidth: ancho - 290 }, v.salario || "A conversar")));

/** V1 · OLA — blanco con ola navy a la derecha (la referencia del Chofer) */
export function vacOla(v: Vac): N {
  const largo = v.titulo.length > 18;
  return lienzo("#fff", NAVY,
    capa(h("circle", { cx: 560, cy: -40, r: 250, fill: "#eef4ff" }), h("circle", { cx: 520, cy: 1420, r: 210, fill: "#eef4ff" }),
      h("path", { d: "M748 0 C 676 220, 668 420, 712 600 C 760 790, 800 1010, 700 1350 L1080 1350 L1080 0 Z", fill: "url(#g1)" }),
      h("path", { d: "M818 0 C 746 230, 742 430, 782 610 C 826 800, 866 1020, 770 1350 L1080 1350 L1080 0 Z", fill: "url(#g2)" }),
      h("path", { d: "M900 0 C 860 200, 900 360, 960 470 C 1020 590, 1060 640, 1080 650 L1080 0 Z", fill: "rgba(29,111,242,0.18)" }),
      st("M680 1350 C 820 1250, 940 1200, 1080 1168", SOL, 16)),
    aro(v.oficio, 790, 520), logo(false),
    columna(580, chip("Vacante"), box({ fontSize: cabe(v.titulo, 580, tamT(v.titulo)), fontWeight: 800, lineHeight: 1.0, letterSpacing: largo ? -2 : -5, marginTop: 26, display: "block" }, v.titulo), subr(),
      box({ flexDirection: "column", gap: 16, marginTop: 34 }, v.empresa ? dato(EMPRESA, v.empresa, NAVY) : null, dato(PIN, v.lugar, NAVY), dato(RELOJ, v.jornada, NAVY)),
      box({ marginTop: 40 }, salarioCard(v, CELESTE, 600)), box({ marginTop: 40 }, boton("Aplica ahora", NAVY, "#fff"))),
    web(NAVY));
}
/** V2 · NAVY — navy con curvas azules, ícono en aro, datos en píldoras, botón amarillo */
export function vacNavy(v: Vac): N {
  const largo = v.titulo.length > 10;
  const pild = (d: string[], t: string) => box({ alignItems: "center", gap: 14, fontSize: 36, fontWeight: 600, padding: "16px 30px", borderRadius: 999, background: "rgba(255,255,255,0.12)", border: "2px solid rgba(255,255,255,0.18)" }, mini(d, 36), t);
  return lienzo(F_NAVY, "#fff",
    capa(h("circle", { cx: 1000, cy: 120, r: 330, stroke: "rgba(142,193,255,0.18)", "stroke-width": 4 }),
      h("path", { d: "M1080 760 C 900 820, 760 980, 720 1350 L1080 1350 Z", fill: "url(#g1)", opacity: 0.9 }),
      h("path", { d: "M1080 900 C 960 960, 860 1100, 840 1350 L1080 1350 Z", fill: NAVY, opacity: 0.55 }),
      st("M560 1350 C 700 1240, 860 1170, 1080 1130", SOL, 14)),
    aro(v.oficio, largo ? 760 : 700, largo ? 760 : 300, largo ? 230 : 300), logo(true),
    columna(largo ? 900 : 600,
      box({ fontSize: cabe(v.titulo, largo ? 900 : 600, tamT(v.titulo) + (largo ? 10 : 8)), fontWeight: 800, lineHeight: 1.0, letterSpacing: largo ? -2 : -5, display: "block", maxWidth: 900 }, v.titulo),
      v.empresa ? box({ fontSize: 46, fontWeight: 800, color: CIELO, marginTop: 22, display: "block", maxWidth: 640 }, v.empresa) : null,
      box({ gap: 14, marginTop: 30, flexWrap: "wrap", maxWidth: 640 }, pild(PIN, v.lugar), pild(RELOJ, v.jornada)),
      box({ marginTop: 40 }, salarioCard(v, CELESTE, 600)), box({ marginTop: 40 }, boton("Aplica ahora", SOL, NAVY))),
    web("#fff"));
}
/** V3 · AZUL — azul eléctrico, «Se busca», ícono arriba, salario en barra blanca con botón */
export function vacAzul(v: Vac): N {
  const largo = v.titulo.length > 18;
  return lienzo(F_AZUL, "#fff",
    capa(h("circle", { cx: 980, cy: 260, r: 300, stroke: "rgba(255,255,255,0.16)", "stroke-width": 4 }), h("circle", { cx: 1060, cy: 1300, r: 360, fill: "rgba(10,47,92,0.22)" })),
    aro(v.oficio, 770, 170, 240), logo(true),
    columna(940, chip("Se busca"),
      box({ fontSize: cabe(v.titulo, largo ? 900 : 640, tamT(v.titulo) + (largo ? 10 : 20)), fontWeight: 800, lineHeight: 1.0, letterSpacing: largo ? -2 : -5, marginTop: 26, display: "block", maxWidth: largo ? 900 : 640 }, v.titulo),
      v.empresa ? box({ fontSize: 48, fontWeight: 800, marginTop: 26, display: "block", maxWidth: 900 }, v.empresa) : null,
      box({ flexDirection: "column", gap: 14, marginTop: 26 }, dato(PIN, `${v.lugar}${v.modalidad ? " | " + v.modalidad : ""}`, "#fff", "rgba(255,255,255,0.18)", 42, 800), dato(RELOJ, v.modalidad ? v.jornada.split(",")[0]! : v.jornada, "#fff", "rgba(255,255,255,0.18)", 42, 800)),
      box({ marginTop: 50, alignItems: "center", justifyContent: "space-between", padding: "22px 22px 22px 44px", borderRadius: 999, background: "#fff", width: 936, boxShadow: "0 20px 44px rgba(6,29,60,0.3)" },
        box({ flexDirection: "column" }, box({ fontSize: 30, fontWeight: 600, color: "#46597a" }, v.salario && v.desde ? "Salario desde" : "Salario"),
          box({ fontSize: v.salario && v.salario.length > 12 ? 40 : 64, fontWeight: 800, letterSpacing: -1.5, color: NAVY, lineHeight: 1.05 }, v.salario || "A conversar")),
        box({ alignItems: "center", gap: 16, padding: "24px 40px", borderRadius: 999, background: NAVY, color: "#fff", fontSize: 40, fontWeight: 800 }, "Aplica ahora", flecha("#fff")))),
    web("#fff"));
}
/** V4 · BLANCA — blanco con círculo celeste e ícono navy, curva navy en la esquina */
export function vacBlanca(v: Vac): N {
  const largo = v.titulo.length > 18;
  return lienzo("#fff", NAVY,
    capa(h("circle", { cx: 960, cy: 560, r: 400, fill: "#e8f0ff" }), h("circle", { cx: 960, cy: 560, r: 300, fill: "#dbe8ff" }),
      h("path", { d: "M1080 1080 C 940 1120, 820 1220, 780 1350 L1080 1350 Z", fill: "url(#g2)" }), st("M700 1350 C 820 1260, 940 1210, 1080 1190", SOL, 12)),
    box({ position: "absolute", left: 750, top: 420 }, svg(290, 290, "0 0 200 200", ...(OFICIO[v.oficio] ?? OFICIO["maletin"]!)(NAVY, 8))), logo(false),
    columna(640, box({ fontSize: cabe(v.titulo, 620, largo ? tamT(v.titulo) : tamT(v.titulo) + 14), fontWeight: 800, lineHeight: 1.0, letterSpacing: largo ? -2 : -5, display: "block", maxWidth: largo ? 640 : 620 }, v.titulo),
      v.empresa ? box({ fontSize: 46, fontWeight: 800, marginTop: 22, display: "block", maxWidth: 620 }, v.empresa) : null,
      box({ marginTop: 34, alignSelf: "flex-start", padding: "18px 36px", borderRadius: 26, background: "linear-gradient(135deg, #e3edff 0%, #cfe0ff 100%)", fontSize: v.salario && v.salario.length > 12 ? 44 : 70, fontWeight: 800, letterSpacing: -2, boxShadow: "0 14px 30px rgba(29,111,242,0.18)" }, v.salario || "Salario a conversar"),
      box({ flexDirection: "column", gap: 16, marginTop: 34 }, dato(PIN, v.lugar, NAVY), dato(RELOJ, v.jornada, NAVY)),
      box({ marginTop: 40 }, boton("Aplica ahora", NAVY, "#fff"))),
    web(NAVY));
}
export const VERSIONES_VACANTE = [vacOla, vacNavy, vacAzul, vacBlanca];

/** PORTADA del carrusel de vacantes */
export function portadaVacantes(n: number, fecha: string): N {
  return lienzo(F_NAVY, "#fff",
    capa(h("path", { d: "M1080 600 C 820 640, 600 860, 560 1350 L1080 1350 Z", fill: "url(#g1)" }), h("path", { d: "M1080 760 C 880 800, 720 980, 700 1350 L1080 1350 Z", fill: "url(#g2)" })),
    box({ position: "absolute", left: 760, top: 900 }, svg(260, 260, "0 0 200 200", ...OFICIO["maletin"]!("#fff", 9))), logo(true),
    box({ flexDirection: "column", marginTop: 130 },
      box({ alignItems: "center", gap: 36 },
        box({ fontSize: n > 9 ? 300 : 400, fontWeight: 800, lineHeight: 0.8, letterSpacing: -20, color: SOL }, String(n)),
        box({ flexDirection: "column", fontSize: 108, fontWeight: 800, lineHeight: 1.0, letterSpacing: -4 }, box({}, n === 1 ? "Vacante" : "Vacantes"), box({}, n === 1 ? "nueva hoy" : "nuevas hoy"))),
      box({ fontSize: 58, fontWeight: 600, marginTop: 70, lineHeight: 1.2, display: "block", maxWidth: 700 }, "¡Encuentra tu próxima oportunidad!"),
      trazo(380),
      box({ fontSize: 38, fontWeight: 600, color: CIELO, marginTop: 44 }, `${fecha} · Desliza »`)),
    web("#fff"));
}
/** LISTA «Vacantes disponibles» (penúltima lámina del carrusel) */
export function listaVacantes(items: string[]): N {
  return lienzo("#fff", NAVY, capa(h("circle", { cx: 1100, cy: 1250, r: 330, fill: "#e8f0ff" }), h("circle", { cx: 1060, cy: -60, r: 230, fill: "#f1f6ff" })), logo(false),
    columna(936, chip("Vacantes disponibles", SOL, NAVY, 48),
      box({ flexDirection: "column", gap: 30, marginTop: 50 }, ...items.slice(0, 6).map((t) => box({ alignItems: "center", gap: 28, fontSize: t.length > 34 ? 42 : 48, fontWeight: 600 }, circ(CHECK, NAVY, 66), box({ display: "block", maxWidth: 820, lineHeight: 1.2 }, t)))),
      box({ marginTop: 60 }, boton("Aplica ahora", NAVY, "#fff"))),
    web(NAVY));
}
const personas = (c: string) => svg(300, 200, "0 0 300 200", ...([[70, 70, 24, 42], [150, 50, 30, 52], [230, 70, 24, 42]] as const).flatMap(([x, y, r, a]) => [h("circle", { cx: x, cy: y, r, stroke: c, "stroke-width": 10 }), st(`M${x - a} ${y + a * 2.6} a${a} ${a} 0 0 1 ${a * 2} 0`, c, 10)]));
/** CIERRE del carrusel de vacantes */
export function cierreVacantes(): N {
  return box({ width: W, height: H, flexDirection: "column", background: "#fff", color: NAVY, fontFamily: "Figtree", position: "relative", overflow: "hidden", alignItems: "center", justifyContent: "center", padding: "0 80px 80px" },
    capa(h("circle", { cx: 1080, cy: 0, r: 300, fill: "#eef4ff" }), h("circle", { cx: 0, cy: 1350, r: 260, fill: "#eef4ff" }),
      h("path", { d: "M1080 1020 C 940 1060, 830 1180, 800 1350 L1080 1350 Z", fill: "url(#g2)" }), st("M720 1350 C 840 1250, 960 1200, 1080 1180", SOL, 12)),
    personas(NAVY),
    box({ fontSize: 86, fontWeight: 800, lineHeight: 1.1, letterSpacing: -3, textAlign: "center", marginTop: 40, display: "block", maxWidth: 860 }, "Encuentra más oportunidades en:"),
    box({ alignItems: "center", gap: 22, marginTop: 56, padding: "30px 60px", borderRadius: 999, background: NAVY, color: "#fff", fontSize: 58, fontWeight: 800, boxShadow: "0 18px 40px rgba(6,29,60,0.3)" }, globo("#fff", 60), "enlacelaboralrd.com"),
    box({ fontSize: 40, fontWeight: 600, marginTop: 40, color: "#36496a", textAlign: "center" }, "Aplicar es gratis. Ninguna empresa seria cobra por contratarte."),
    box({ fontSize: 44, fontWeight: 800, marginTop: 40 }, "#EmpleosRD"),
    box({ position: "absolute", left: 80, top: 72 }, logo(false, 84)));
}

/* ═══════════════ CONTENIDO ═══════════════ */
export type Fondo = "blanco" | "navy" | "azul" | "sol";
const BG: Record<Fondo, string> = { blanco: "#fff", navy: F_NAVY, azul: F_AZUL, sol: F_SOL };
const os = (f: Fondo) => f === "navy" || f === "azul";
const tintaDe = (f: Fondo) => (os(f) ? "#fff" : NAVY);
const suaveDe = (f: Fondo) => (os(f) ? "rgba(255,255,255,0.88)" : f === "sol" ? "#1f3557" : "#36496a");
const acentoDe = (f: Fondo) => (os(f) ? SOL : f === "sol" ? NAVY : AZUL);
const chipDe = (t: string, f: Fondo, fs = 44) => (f === "sol" ? chip(t, NAVY, "#fff", fs) : chip(t, SOL, NAVY, fs));
const subrDe = (f: Fondo) => subr(f === "sol" ? NAVY : SOL);
const botonDe = (t: string, f: Fondo) => (os(f) ? boton(t, SOL, NAVY) : boton(t, NAVY, "#fff"));
const decor = (f: Fondo) => f === "blanco"
  ? capa(h("circle", { cx: 1060, cy: -40, r: 260, fill: "#eef4ff" }), h("path", { d: "M1080 1080 C 940 1120, 820 1220, 780 1350 L1080 1350 Z", fill: "url(#g2)" }), st("M700 1350 C 820 1260, 940 1210, 1080 1190", SOL, 12))
  : f === "sol"
    ? capa(h("circle", { cx: 1040, cy: 80, r: 300, fill: "rgba(255,255,255,0.28)" }), h("path", { d: "M1080 1080 C 940 1120, 820 1220, 780 1350 L1080 1350 Z", fill: "url(#g2)" }))
    : capa(h("circle", { cx: 1000, cy: 140, r: 320, stroke: "rgba(255,255,255,0.16)", "stroke-width": 4 }), h("path", { d: "M1080 1000 C 920 1050, 800 1180, 760 1350 L1080 1350 Z", fill: f === "navy" ? "url(#g1)" : "url(#g2)", opacity: 0.9 }), st("M640 1350 C 780 1250, 920 1200, 1080 1170", SOL, 14));
const pieza = (f: Fondo, pagina: string | null, ...c: unknown[]) => box({ width: W, height: H, flexDirection: "column", background: BG[f], color: tintaDe(f), fontFamily: "Figtree", position: "relative", overflow: "hidden", padding: "72px 72px 0" },
  decor(f), logo(os(f), 84),
  pagina ? box({ position: "absolute", right: 72, top: 96, fontSize: 32, fontWeight: 800, padding: "10px 24px", borderRadius: 999, background: os(f) ? "rgba(255,255,255,0.14)" : "rgba(10,47,92,0.08)" }, pagina) : null,
  box({ flexDirection: "column", flex: 1, justifyContent: "center", paddingBottom: 150 }, ...c),
  box({ position: "absolute", left: 72, bottom: 62, fontSize: 36, fontWeight: 600 }, "@enlacelaboralrd"));
const titulo = (t: string, base: number, extra: Record<string, unknown> = {}) => box({ fontSize: cabe(t, (extra["maxWidth"] as number | undefined) ?? 936, t.length <= 20 ? base : t.length <= 40 ? base * 0.92 : t.length <= 60 ? base * 0.8 : base * 0.7), fontWeight: 800, lineHeight: 1.05, letterSpacing: -3, display: "block", maxWidth: 936, ...extra }, t);
const texto = (t: string, color: string, fs = 44) => box({ fontSize: t.length > 170 ? fs - 6 : fs, fontWeight: 600, lineHeight: 1.36, color, display: "block", maxWidth: 936 }, t);
/** Texto con un fragmento resaltado en otro color (palabra por palabra) */
function resalte(t: string, r: string | undefined, color: string, fs: number, extra: Record<string, unknown> = {}): N {
  const i = r ? t.indexOf(r) : -1;
  const trozos: [string, boolean][] = i < 0 ? [[t, false]] : [[t.slice(0, i), false], [r!, true], [t.slice(i + r!.length), false]];
  const grupos: N[][] = [];
  for (const [x, on] of trozos) {
    const pegado = !/^\s/.test(x);
    x.split(/\s+/).filter(Boolean).forEach((w, j) => {
      const sp = h("span", { style: on ? { color } : {} }, w);
      // La puntuación que sigue al resaltado («ritmo,») va pegada a la palabra anterior.
      if (j === 0 && pegado && grupos.length && /^[.,;:!?»)]/.test(w)) grupos[grupos.length - 1]!.push(sp); else grupos.push([sp]);
    });
  }
  const pal = grupos.map((g) => (g.length === 1 ? g[0]! : box({}, ...g)));
  fs = cabe(t, 936, fs);
  return box({ flexWrap: "wrap", columnGap: Math.round(fs * 0.26), fontSize: fs, fontWeight: 800, lineHeight: 1.08, letterSpacing: -3, maxWidth: 936, ...extra }, ...pal);
}

export function cPortada(f: Fondo, tema: string, t: string, sub: string | undefined, ic: string, pagina: string | null, resaltar?: string): N {
  return pieza(f, pagina, chipDe(tema, f), resalte(t, resaltar, acentoDe(f), t.length <= 30 ? 116 : t.length <= 50 ? 100 : 86, { marginTop: 30 }), subrDe(f),
    sub ? box({ marginTop: 34 }, texto(sub, suaveDe(f))) : null,
    box({ marginTop: 56, alignItems: "center", justifyContent: "space-between", width: 936 }, botonDe("Desliza", f), icono(ic, 220, tintaDe(f), os(f))));
}
export function cPunto(f: Fondo, n: number, t: string, txt: string, pagina: string | null): N {
  return pieza(f, pagina, box({ width: 160, height: 160, borderRadius: 999, background: f === "sol" ? NAVY : SOL, color: f === "sol" ? SOL : NAVY, fontSize: 96, fontWeight: 800, alignItems: "center", justifyContent: "center" }, String(n)),
    titulo(t, 96, { marginTop: 44 }), subrDe(f), box({ marginTop: 36 }, texto(txt, suaveDe(f), 46)));
}
export function cFrase(f: Fondo, t: string, resaltar?: string, firma?: string): N {
  const fondo = f === "blanco" || f === "sol" ? f : "navy";
  const luces = fondo === "navy" ? capa(h("circle", { cx: 900, cy: 260, r: 380, fill: "url(#l1)" }), h("circle", { cx: 980, cy: 900, r: 260, fill: "url(#l2)" }), h("circle", { cx: 120, cy: 1200, r: 300, fill: "url(#l1)" }), h("circle", { cx: 1000, cy: 1300, r: 200, fill: "url(#l2)" })) : decor(fondo);
  const fs = t.length <= 50 ? 112 : t.length <= 90 ? 92 : t.length <= 140 ? 76 : 64;
  return box({ width: W, height: H, flexDirection: "column", background: BG[fondo], color: tintaDe(fondo), fontFamily: "Figtree", position: "relative", overflow: "hidden", padding: "72px 72px 0" },
    luces,
    box({ flexDirection: "column", flex: 1, justifyContent: "center", paddingBottom: 120 },
      box({ fontSize: 240, fontWeight: 800, lineHeight: 0.7, height: 120, color: acentoDe(fondo) }, "“"),
      resalte(t, resaltar, acentoDe(fondo), fs, { marginTop: 20 }), trazo(560, fondo === "sol" ? NAVY : SOL),
      firma ? box({ fontSize: 38, fontWeight: 600, marginTop: 20, color: suaveDe(fondo) }, firma) : null,
      box({ marginTop: 70 }, logo(fondo === "navy", 96))),
    box({ position: "absolute", right: 72, bottom: 70, fontSize: 32, fontWeight: 600, color: os(fondo) ? CIELO : "#46597a" }, "@enlacelaboralrd"));
}
export function cMito(f: Fondo, m: string, r: string): N {
  const tarjeta = (rot: string, t: string, color: string, bg: string, d: string[], tachar: boolean) => box({ flexDirection: "column", gap: 18, padding: "40px 44px", borderRadius: 40, background: bg, boxShadow: "0 16px 36px rgba(6,29,60,0.12)", width: 936 },
    box({ alignItems: "center", gap: 18, fontSize: 40, fontWeight: 800, color }, circ(d, color, 64), rot),
    box({ fontSize: t.length > 120 ? 38 : t.length > 80 ? 44 : 52, fontWeight: 800, lineHeight: 1.22, display: "block", color: NAVY, textDecoration: tachar ? "line-through" : "none", textDecorationColor: "rgba(206,17,38,0.6)" }, t));
  return pieza(f, null, chipDe("Mito o realidad", f), box({ flexDirection: "column", gap: 30, marginTop: 40 },
    tarjeta("Mito", m, ROJO, "#fdecee", EQUIS, true), tarjeta("Realidad", r, VERDE, f === "blanco" ? CELESTE : "#ffffff", CHECK, false)));
}
export function cSenal(f: Fondo, n: number, t: string, buena: string, alerta: string, pagina: string | null): N {
  const fila = (rot: string, txt: string, color: string, bg: string, d: string[]) => box({ alignItems: "center", gap: 26, padding: "36px 40px", borderRadius: 40, background: bg, width: 936, color: NAVY, boxShadow: "0 16px 36px rgba(6,29,60,0.12)" },
    circ(d, color, 76), box({ flexDirection: "column", flex: 1, gap: 8 }, box({ fontSize: 34, fontWeight: 800, color }, rot), box({ fontSize: txt.length > 80 ? 38 : 44, fontWeight: 800, lineHeight: 1.24, display: "block" }, txt)));
  return pieza(f, pagina, box({ alignItems: "center", gap: 26 }, box({ width: 120, height: 120, borderRadius: 999, background: f === "sol" ? NAVY : SOL, color: f === "sol" ? SOL : NAVY, fontSize: 64, fontWeight: 800, alignItems: "center", justifyContent: "center", flexShrink: 0 }, String(n)), titulo(t, 76, { maxWidth: 780 })),
    box({ flexDirection: "column", gap: 26, marginTop: 50 }, fila("Buena señal", buena, VERDE, "#ffffff", CHECK), fila("Señal de alerta", alerta, ROJO, "#fdecee", EQUIS)));
}
export function cLista(f: Fondo, t: string, items: string[]): N {
  return pieza(f, null, titulo(t, 92), subrDe(f),
    box({ flexDirection: "column", gap: 22, marginTop: 44 }, ...items.slice(0, 6).map((it, k) => box({ alignItems: "center", gap: 26, fontSize: it.length > 40 ? 38 : 44, fontWeight: 700 },
      box({ width: 70, height: 70, borderRadius: 999, background: f === "sol" ? NAVY : os(f) ? SOL : NAVY, color: f === "sol" ? "#fff" : os(f) ? NAVY : "#fff", fontSize: 36, fontWeight: 800, alignItems: "center", justifyContent: "center", flexShrink: 0 }, String(k + 1)),
      box({ display: "block", maxWidth: 830, lineHeight: 1.22 }, it)))));
}
export function cCierre(f: Fondo, t: string, txt: string | undefined, pagina: string | null): N {
  const c = tintaDe(f);
  return box({ width: W, height: H, flexDirection: "column", background: BG[f], color: c, fontFamily: "Figtree", position: "relative", overflow: "hidden", alignItems: "center", justifyContent: "center", padding: "0 80px 100px" },
    decor(f), marca(170, os(f) ? "#fff" : NAVY, os(f) ? CIELO : AZUL),
    box({ fontSize: t.length <= 30 ? 92 : 76, fontWeight: 800, lineHeight: 1.08, letterSpacing: -3, textAlign: "center", marginTop: 50, display: "block", maxWidth: 900 }, t),
    txt ? box({ fontSize: 42, fontWeight: 600, lineHeight: 1.36, textAlign: "center", marginTop: 30, color: suaveDe(f), display: "block", maxWidth: 860 }, txt) : null,
    box({ gap: 22, marginTop: 56 }, box({ padding: "24px 44px", borderRadius: 999, background: os(f) ? SOL : NAVY, color: os(f) ? NAVY : "#fff", fontSize: 44, fontWeight: 800 }, "Guárdalo"),
      box({ padding: "20px 40px", borderRadius: 999, border: `4px solid ${c}`, fontSize: 44, fontWeight: 800 }, "Compártelo")),
    pagina ? box({ position: "absolute", right: 72, top: 96, fontSize: 32, fontWeight: 800, padding: "10px 24px", borderRadius: 999, background: os(f) ? "rgba(255,255,255,0.14)" : "rgba(10,47,92,0.08)" }, pagina) : null,
    box({ position: "absolute", left: 72, top: 72 }, logo(os(f), 84)),
    box({ position: "absolute", left: 72, bottom: 62, fontSize: 36, fontWeight: 600 }, "@enlacelaboralrd"));
}
export function cDato(f: Fondo, kicker: string, grande: string, txt: string, pagina: string | null): N {
  return pieza(f, pagina, chipDe(kicker, f), box({ fontSize: grande.length <= 5 ? 280 : grande.length <= 8 ? 210 : 150, fontWeight: 800, lineHeight: 1, letterSpacing: -10, color: acentoDe(f), marginTop: 30 }, grande),
    subrDe(f), box({ marginTop: 36 }, texto(txt, tintaDe(f), 52)));
}
export function cCuenta(f: Fondo, t: string, formula: [string, string], ejemplos: [string, string][], nota: string | undefined, pagina: string | null): N {
  return pieza(f, pagina, titulo(t, 84),
    box({ flexDirection: "column", marginTop: 40, padding: "40px 44px", borderRadius: 40, background: "#fff", color: NAVY, width: 936, boxShadow: "0 20px 44px rgba(6,29,60,0.16)" },
      box({ alignItems: "center", justifyContent: "space-between", gap: 24 }, box({ fontSize: 40, fontWeight: 800, lineHeight: 1.25, display: "block", maxWidth: 560 }, formula[0]), box({ padding: "18px 30px", borderRadius: 24, background: NAVY, color: "#fff", fontSize: 44, fontWeight: 800, flexShrink: 0 }, formula[1])),
      ...ejemplos.map(([a, b]) => box({ alignItems: "center", justifyContent: "space-between", gap: 24, paddingTop: 26, marginTop: 26, borderTop: "3px dashed rgba(10,47,92,0.16)" },
        box({ fontSize: 36, fontWeight: 600, color: "#46597a", display: "block", maxWidth: 520 }, a), box({ fontSize: 46, fontWeight: 800, color: VERDE, flexShrink: 0 }, b)))),
    nota ? box({ marginTop: 26 }, texto(nota, suaveDe(f), 32)) : null);
}
export function cGuion(f: Fondo, t: string, lineas: { rotulo: string; texto: string }[], nota: string | undefined, pagina: string | null): N {
  return pieza(f, pagina, titulo(t, 84),
    box({ flexDirection: "column", gap: 24, marginTop: 40, width: 936 }, ...lineas.slice(0, 3).map((x, k) => box({ flexDirection: "column", gap: 14, padding: "30px 36px", marginLeft: k % 2 ? 70 : 0, marginRight: k % 2 ? 0 : 70, borderRadius: 36, borderBottomLeftRadius: k % 2 ? 36 : 8, borderBottomRightRadius: k % 2 ? 8 : 36, background: "#fff", color: NAVY, boxShadow: "0 14px 30px rgba(6,29,60,0.14)" },
      chip(x.rotulo, k % 2 ? NAVY : SOL, k % 2 ? "#fff" : NAVY, 30), box({ fontSize: x.texto.length > 110 ? 36 : 40, fontWeight: 600, lineHeight: 1.34, display: "block" }, x.texto)))),
    nota ? box({ marginTop: 26 }, texto(nota, suaveDe(f), 32)) : null);
}
export function cExpectativa(f: Fondo, t: string | undefined, a: string, b: string, emojis?: [string, string]): N {
  const c = (rot: string, txt: string, e: string, bg: string) => box({ flexDirection: "column", padding: "40px 44px", borderRadius: 40, background: bg, position: "relative", width: 936, boxShadow: "0 16px 36px rgba(6,29,60,0.14)" },
    box({ fontSize: 38, fontWeight: 800, color: AZUL }, rot), box({ fontSize: txt.length > 70 ? 46 : 54, fontWeight: 800, lineHeight: 1.18, marginTop: 14, display: "block", maxWidth: 680, color: NAVY }, txt), box({ position: "absolute", right: 40, top: -50 }, E(e, 140)));
  return pieza(f, null, t ? titulo(t, 92) : null,
    box({ flexDirection: "column", gap: 70, marginTop: 90 }, c("Lo que imaginas", a, emojis?.[0] ?? "😎", f === "blanco" ? CELESTE : "#ffffff"), c("Lo que pasa", b, emojis?.[1] ?? "🫠", "#ffe9a8")));
}
export function cPov(f: Fondo, t: string, e: string, remate?: string): N {
  return pieza(f, null, box({ fontSize: 190, fontWeight: 800, color: acentoDe(f), letterSpacing: -8, lineHeight: 1 }, "POV:"), titulo(t, 84, { marginTop: 30 }),
    box({ marginTop: 50, alignItems: "center", gap: 40 }, E(e, 220),
      remate ? box({ flexDirection: "column", padding: "30px 36px", borderRadius: 32, background: "#fff", color: NAVY, maxWidth: 620, boxShadow: "0 14px 30px rgba(6,29,60,0.14)" }, box({ fontSize: 34, fontWeight: 800, color: AZUL }, "Tip"), box({ fontSize: remate.length > 110 ? 34 : 40, fontWeight: 600, lineHeight: 1.3, display: "block" }, remate)) : null));
}
export function cChat(f: Fondo, t: string | undefined, contacto: string | undefined, msgs: { de: "yo" | "otro"; texto: string }[]): N {
  return pieza(f, null, t ? titulo(t, 88) : null,
    box({ flexDirection: "column", marginTop: 44, borderRadius: 44, overflow: "hidden", background: "#efe7dd", boxShadow: "0 24px 50px rgba(6,29,60,0.22)", width: 936 },
      box({ alignItems: "center", gap: 20, padding: "26px 32px", background: "#075e54", color: "#fff" }, box({ width: 70, height: 70, borderRadius: 999, background: "#fff", alignItems: "center", justifyContent: "center" }, marca(38, NAVY, AZUL)),
        box({ flexDirection: "column" }, box({ fontSize: 36, fontWeight: 800 }, contacto ?? "Reclutadora"), box({ fontSize: 26, fontWeight: 600, opacity: 0.8 }, "en línea"))),
      box({ flexDirection: "column", gap: 18, padding: "34px 30px 40px" }, ...msgs.slice(0, 6).map((m) => box({ alignSelf: m.de === "yo" ? "flex-end" : "flex-start", maxWidth: 700, padding: "22px 28px", borderRadius: 28, borderTopRightRadius: m.de === "yo" ? 6 : 28, borderTopLeftRadius: m.de === "yo" ? 28 : 6, background: m.de === "yo" ? "#d9fdd3" : "#fff", color: "#111b21", fontSize: m.texto.length > 60 ? 34 : 38, fontWeight: 600, lineHeight: 1.3, display: "block" }, m.texto)))));
}
export function cNiveles(f: Fondo, t: string, niveles: { texto: string; emoji: string }[]): N {
  return pieza(f, null, titulo(t, 84),
    box({ flexDirection: "column", gap: 18, marginTop: 44, width: 936 }, ...niveles.slice(0, 5).map((nv, k, arr) => box({ alignItems: "center", gap: 28, padding: "24px 32px", borderRadius: 32, background: k === arr.length - 1 ? SOL : "#fff", color: NAVY, boxShadow: "0 12px 26px rgba(6,29,60,0.12)" },
      box({ width: 110, justifyContent: "center", flexShrink: 0 }, E(nv.emoji, 64 + k * 10)), box({ fontSize: nv.texto.length > 40 ? 36 : 42, fontWeight: 800, lineHeight: 1.22, display: "block", flex: 1 }, nv.texto)))));
}
export function cVersus(f: Fondo, p: string, a: { texto: string; emoji: string }, b: { texto: string; emoji: string }, cta?: string): N {
  const op = (l: string, x: { texto: string; emoji: string }) => box({ flexDirection: "column", alignItems: "center", gap: 24, flex: 1, padding: "50px 30px", borderRadius: 44, background: "#fff", color: NAVY, boxShadow: "0 20px 44px rgba(6,29,60,0.22)" },
    E(x.emoji, 170), box({ fontSize: x.texto.length > 30 ? 38 : 44, fontWeight: 800, lineHeight: 1.2, textAlign: "center", display: "block" }, x.texto), box({ width: 76, height: 76, borderRadius: 999, background: NAVY, color: "#fff", fontSize: 40, fontWeight: 800, alignItems: "center", justifyContent: "center" }, l));
  return pieza(f, null, chipDe("Esto o aquello", f), titulo(p, 110, { marginTop: 30 }),
    box({ gap: 30, marginTop: 50, width: 936, position: "relative" }, op("A", a), op("B", b), box({ position: "absolute", left: 418, top: 150, width: 100, height: 100, borderRadius: 999, background: SOL, color: NAVY, fontSize: 40, fontWeight: 800, alignItems: "center", justifyContent: "center", border: "6px solid #fff" }, "VS")),
    box({ marginTop: 40, fontSize: 40, fontWeight: 800, color: acentoDe(f) }, cta ?? "Responde A o B en los comentarios 👇"));
}
export function cQuiz(f: Fondo, kicker: string | undefined, p: string, ops: string[], cta: string | undefined, pagina: string | null): N {
  const borde = os(f) ? "#fff" : NAVY;
  return pieza(f, pagina, chipDe(kicker ?? "Pon a prueba lo que sabes", f, 40), titulo(p, 88, { marginTop: 30 }),
    box({ flexDirection: "column", gap: 20, marginTop: 44, width: 936 }, ...ops.slice(0, 4).map((o, k) => box({ alignItems: "center", gap: 26, padding: "24px 32px", borderRadius: 999, border: `4px solid ${borde}`, fontSize: o.length > 34 ? 38 : 44, fontWeight: 800 },
      box({ width: 70, height: 70, borderRadius: 999, background: borde, color: os(f) ? NAVY : "#fff", alignItems: "center", justifyContent: "center", fontSize: 36, flexShrink: 0 }, "ABCD"[k]!), box({ display: "block", maxWidth: 760 }, o)))),
    box({ marginTop: 40, fontSize: 38, fontWeight: 800, color: acentoDe(f) }, cta ?? "Comenta tu respuesta y desliza »"));
}
export function cRespuesta(f: Fondo, c: string, txt: string, pagina: string | null): N {
  return pieza(f, pagina, box({ alignItems: "center", gap: 20, fontSize: 44, fontWeight: 800, color: acentoDe(f) }, circ(CHECK, VERDE, 84), "Respuesta correcta"),
    titulo(c, 104, { marginTop: 30 }), subrDe(f),
    box({ marginTop: 40, padding: "40px 44px", borderRadius: 40, background: "#fff", color: NAVY, fontSize: txt.length > 160 ? 38 : 44, fontWeight: 600, lineHeight: 1.38, display: "block", width: 936, boxShadow: "0 16px 36px rgba(6,29,60,0.14)" }, txt));
}
export function cTip(f: Fondo, t: string, txt: string): N {
  const fondo: Fondo = f === "blanco" ? "sol" : f;
  return pieza(fondo, null, box({ alignItems: "center", gap: 24 }, icono("bombillo", 150, tintaDe(fondo)), chipDe("Tip del día", fondo, 56)),
    titulo(t, 112, { marginTop: 44 }), subrDe(fondo), box({ marginTop: 36 }, texto(txt, suaveDe(fondo), 46)));
}
export function cHerramienta(f: Fondo, tema: string, t: string, puntos: string[], ruta: string, ic: string): N {
  const o = os(f);
  return pieza(f, null, chipDe(tema, f), box({ alignItems: "center", justifyContent: "space-between", width: 936, marginTop: 30 }, titulo(t, 112, { maxWidth: 640 }), icono(ic, 240, tintaDe(f), o)),
    box({ flexDirection: "column", gap: 18, marginTop: 40 }, ...puntos.slice(0, 4).map((p) => box({ alignItems: "center", gap: 24, fontSize: 46, fontWeight: 600 }, circ(CHECK, o ? SOL : NAVY, 66, o ? NAVY : "#fff"), box({ display: "block", maxWidth: 830 }, p)))),
    box({ marginTop: 50, alignItems: "center", gap: 20, alignSelf: "flex-start", padding: "26px 44px", borderRadius: 999, background: o ? "#fff" : NAVY, color: o ? NAVY : "#fff", fontSize: ruta.length > 24 ? 40 : 44, fontWeight: 800, boxShadow: "0 14px 30px rgba(6,29,60,0.25)" }, ruta, flecha(o ? NAVY : "#fff")));
}
export function cAlerta(f: Fondo, t: string, senales: string[]): N {
  const fondo: Fondo = f === "blanco" || f === "sol" ? "navy" : f;
  return pieza(fondo, null, box({ alignItems: "center", gap: 26 }, icono("escudo", 150, SOL), chip("Alerta de estafa", SOL, NAVY, 50)),
    titulo(t, 100, { marginTop: 40 }),
    box({ flexDirection: "column", gap: 18, marginTop: 44, padding: "36px 40px", borderRadius: 40, background: "#fff", color: NAVY, width: 936 }, ...senales.slice(0, 4).map((s) => box({ alignItems: "center", gap: 22, fontSize: s.length > 44 ? 38 : 42, fontWeight: 700 }, circ(EQUIS, ROJO, 56), box({ display: "block", maxWidth: 760 }, s)))));
}

/* ═══════════════ ENCUESTAS («Pregunta de la semana», 13 dic 2026) ═══════════════ */
const votaEn = (f: Fondo) => box({ marginTop: 36, alignItems: "center", gap: 18, alignSelf: "flex-start", padding: "24px 40px", borderRadius: 999, background: os(f) ? SOL : NAVY, color: os(f) ? NAVY : "#fff", fontSize: 40, fontWeight: 800, boxShadow: "0 14px 30px rgba(6,29,60,0.25)" }, globo(os(f) ? NAVY : "#fff", 46), "enlacelaboralrd.com/encuestas");

/** Invitación a votar: la pregunta con sus opciones (o el espacio para escribir). */
export function cEncuesta(f: Fondo, pregunta: string, tipo: "opciones" | "empresa" | "salario", opciones: string[]): N {
  const borde = os(f) ? "#fff" : NAVY;
  const muchas = opciones.length > 4;
  const cuerpo = tipo === "opciones"
    ? box({ flexWrap: "wrap", gap: 16, marginTop: 36, width: 936 }, ...opciones.slice(0, 6).map((o, k) => box({ alignItems: "center", gap: muchas ? 16 : 24, width: muchas ? 460 : 936, padding: muchas ? "16px 20px" : "18px 28px", borderRadius: muchas ? 28 : 999, border: `4px solid ${borde}`, fontSize: muchas ? 32 : 42, fontWeight: 800 },
        box({ width: muchas ? 50 : 58, height: muchas ? 50 : 58, borderRadius: 999, background: borde, color: os(f) ? NAVY : "#fff", alignItems: "center", justifyContent: "center", fontSize: 28, flexShrink: 0 }, "ABCDEF"[k]!), box({ display: "block", maxWidth: muchas ? 350 : 780, lineHeight: 1.15 }, o))))
    : box({ flexDirection: "column", marginTop: 50, gap: 18, width: 936 },
        box({ alignItems: "center", gap: 22, padding: "36px 40px", borderRadius: 36, background: "#fff", color: "#7f93b3", fontSize: 48, fontWeight: 700, boxShadow: "0 16px 36px rgba(6,29,60,0.14)" },
          tipo === "salario" ? box({ fontWeight: 800, color: NAVY }, "RD$") : icono("maletin", 70, NAVY), tipo === "salario" ? "______ al mes" : "Escribe la empresa…"),
        box({ fontSize: 36, fontWeight: 600, color: suaveDe(f) }, tipo === "salario" ? "Y te mostramos cuánto esperan los demás en tu área." : "Solo el nombre de la empresa. Nunca de personas."));
  return pieza(f, null, chipDe("Pregunta de la semana", f), titulo(pregunta, muchas ? 84 : 96, { marginTop: 30 }), subrDe(f), cuerpo, votaEn(f),
    box({ marginTop: 18, fontSize: 32, fontWeight: 600, color: suaveDe(f) }, "Anónimo · 10 segundos · ves los resultados al votar"));
}

/** Resultados: barras con el porcentaje (o el sueldo típico por área). */
export function cResultadoEncuesta(f: Fondo, pregunta: string, tipo: "opciones" | "empresa" | "salario", items: { t: string; v: number; etiqueta: string }[], total: number): N {
  const max = Math.max(1, ...items.map((i) => i.v));
  const filas = items.slice(0, tipo === "opciones" ? 6 : 5);
  return pieza(f, null, chipDe(tipo === "salario" ? "Lo que esperan ganar" : "Resultados", f), titulo(pregunta, 80, { marginTop: 26 }),
    box({ flexDirection: "column", gap: 14, marginTop: 34, width: 936 }, ...filas.map((i, k) => box({ position: "relative", height: 86, borderRadius: 28, background: os(f) ? "rgba(255,255,255,0.12)" : f === "sol" ? "rgba(255,255,255,0.55)" : CELESTE, overflow: "hidden", alignItems: "center", justifyContent: "space-between", padding: "0 32px" },
      box({ position: "absolute", left: 0, top: 0, bottom: 0, width: Math.max(40, Math.round((i.v / max) * 936)), background: k === 0 ? SOL : os(f) ? "rgba(255,255,255,0.28)" : f === "sol" ? "#fff" : "#bcd5fb", borderRadius: 28 }),
      box({ position: "relative", fontSize: i.t.length > 26 ? 34 : 40, fontWeight: 800, color: k === 0 ? NAVY : tintaDe(f), maxWidth: 660, display: "block" }, `${tipo === "empresa" ? `${k + 1}. ` : ""}${i.t}`),
      box({ position: "relative", fontSize: 44, fontWeight: 800, color: k === 0 ? NAVY : tintaDe(f) }, i.etiqueta)))),
    box({ marginTop: 26, fontSize: 34, fontWeight: 600, color: suaveDe(f) }, `Según ${total.toLocaleString("es-DO")} candidatos de Enlace Laboral`),
    votaEn(f));
}

/* ───────── «Foto con gancho» (pedido de Kim, 14 dic 2026) ─────────
 * Foto real a sangre (de bancos libres para uso comercial) con el texto en franjas blancas, la palabra clave en
 * azul y, si una línea entera va resaltada, franja amarilla. Sirve de portada de carrusel y de meme con foto.
 * `foto` llega como data URL (scripts/contenido.mts la descarga). Si no hay foto, usa el fondo navy.
 */
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function franja(t: string, resaltar: string[], fs: number): N {
  const entera = resaltar.some((r) => r.trim().toLowerCase() === t.trim().toLowerCase());
  const marcas = resaltar.filter((r) => r && !entera && t.toLowerCase().includes(r.toLowerCase()));
  const trozos = marcas.length ? t.split(new RegExp(`(${marcas.map(escRe).join("|")})`, "i")).filter(Boolean) : [t];
  return box({ alignSelf: "flex-start", padding: `${Math.round(fs * 0.12)}px ${Math.round(fs * 0.3)}px`, background: entera ? SOL : "#fff", color: NAVY, fontSize: fs, fontWeight: 800, lineHeight: 1.12, letterSpacing: -1.5, borderRadius: 6 },
    ...trozos.map((x) => h("span", { style: marcas.some((m) => m.toLowerCase() === x.toLowerCase()) ? { color: AZUL, whiteSpace: "pre" } : { whiteSpace: "pre" } }, x)));
}
export function cFoto(foto: string | null, lineas: string[], resaltar: string[] = [], arriba: string[] = [], pagina: string | null = null, posicion: "abajo" | "arriba" = "abajo"): N {
  const largo = Math.max(...lineas.map((l) => l.length), 1);
  const fs = largo <= 14 ? 92 : largo <= 18 ? 82 : largo <= 22 ? 70 : largo <= 27 ? 60 : 52;
  const fsA = Math.min(fs, 66);
  const primera = pagina?.startsWith("1/") && pagina !== "1/1";
  const bloque = box({ flexDirection: "column", gap: 10 }, ...lineas.slice(0, 5).map((l, i) => i === Math.min(lineas.length, 5) - 1 && primera
    ? box({ alignItems: "center", gap: 18 }, franja(l, resaltar, fs), box({ width: fs * 1.05, height: fs * 1.05, borderRadius: 999, background: SOL, alignItems: "center", justifyContent: "center" }, flecha(NAVY, Math.round(fs * 0.7))))
    : franja(l, resaltar, fs)));
  const sombraAbajo = "linear-gradient(180deg, rgba(6,29,60,0) 0%, rgba(6,29,60,0) 45%, rgba(6,29,60,0.55) 75%, rgba(6,29,60,0.82) 100%)";
  const sombraArriba = "linear-gradient(0deg, rgba(6,29,60,0) 0%, rgba(6,29,60,0) 45%, rgba(6,29,60,0.55) 75%, rgba(6,29,60,0.8) 100%)";
  const textoArriba = posicion === "arriba" ? lineas : arriba;
  return box({ width: W, height: H, position: "relative", overflow: "hidden", background: F_NAVY, fontFamily: "Figtree" },
    foto ? h("img", { src: foto, width: W, height: H, style: { position: "absolute", left: 0, top: 0, width: W, height: H, objectFit: "cover" } }) : null,
    box({ position: "absolute", left: 0, top: 0, width: W, height: H, backgroundImage: posicion === "arriba" ? sombraArriba : sombraAbajo }),
    textoArriba.length ? box({ position: "absolute", left: 0, top: 0, width: W, height: 560, backgroundImage: "linear-gradient(180deg, rgba(6,29,60,0.75) 0%, rgba(6,29,60,0) 100%)" }) : box({ position: "absolute", left: 0, top: 0, width: W, height: 260, backgroundImage: "linear-gradient(180deg, rgba(6,29,60,0.6) 0%, rgba(6,29,60,0) 100%)" }),
    box({ position: "absolute", left: 64, top: 60 }, logo(true, 72)),
    pagina ? box({ position: "absolute", right: 64, top: 74, fontSize: 30, fontWeight: 800, color: "#fff", padding: "8px 22px", borderRadius: 999, background: "rgba(6,29,60,0.55)" }, pagina) : null,
    textoArriba.length ? box({ position: "absolute", left: 64, top: 210, flexDirection: "column", gap: 10 }, ...textoArriba.slice(0, 4).map((l) => franja(l, resaltar, fsA))) : null,
    posicion === "abajo" ? box({ position: "absolute", left: 64, bottom: 130 }, bloque) : null,
    box({ position: "absolute", left: 64, bottom: 56, fontSize: 32, fontWeight: 600, color: "#fff" }, "@enlacelaboralrd"));
}
