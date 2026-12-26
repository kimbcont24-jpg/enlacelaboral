import type { Nodo } from "./og";
import type { DatosGrupo } from "./og-grupos";
import { BLANCO, CIELO, NOCHE, SOL, SOL2, SOL3, c, digito, g, p, peso, r, t } from "./og-objetos";
import { anchoDe, bloque, div, F, lienzo, logo, placa, S, svg } from "./og-vacante";

/**
 * Tarjetas propias de las áreas que más gente traen (25 dic 2026): Recursos Humanos, Salud, Tecnología y Contabilidad.
 * Cada área tiene su color y dos modelos. La cantidad la cuenta el servidor, igual que en og-grupos.
 */
const N = (d: DatosGrupo) => (d.total >= 3 ? d.total.toLocaleString("en-US") : "");
const abs = (left: number, top: number, st: Record<string, unknown>, ...x: unknown[]) => div({ position: "absolute", left, top, ...st }, ...x);
const letra = (x: string, tam: number, color: string, mas: Record<string, unknown> = {}) => div({ fontFamily: S, fontWeight: 900, fontSize: tam, lineHeight: 0.86, letterSpacing: -tam * 0.012, color, whiteSpace: "nowrap", ...mas }, x);
const fig = (x: string, tam: number, color: string) => div({ fontFamily: F, fontSize: tam, fontWeight: 800, color, whiteSpace: "nowrap", letterSpacing: -0.4 }, x);
const web = (color: string, tam = 27) => fig("enlacelaboralrd.com", tam, color);
const fondo = (s: string) => abs(0, 0, {}, svg(1200, 630, s));
/** Logo, cantidad, área y botón: la columna de lectura. */
const columna = (d: DatosGrupo, o: { tinta: string; acento: string; logo2: string; boton: string; tb: string; x?: number; ancho?: number }) => {
  const w = o.ancho ?? 540, n = N(d);
  return abs(o.x ?? 52, 42, { width: w, height: 540, flexDirection: "column", justifyContent: "space-between" }, logo(30, o.tinta, o.logo2),
    div({ flexDirection: "column", gap: 14 }, n ? letra(n, Math.min(226, Math.floor(w / anchoDe(n))), o.acento, { lineHeight: 0.76 }) : null, fig(n ? "vacantes de" : "Vacantes de", 40, o.tinta), bloque(d.nombre, w, n ? 150 : 330, n ? 150 : 200, o.tinta)),
    div({ alignItems: "center", gap: 22 }, placa("Aplica gratis", 46, o.boton, o.tb), web(o.tinta)));
};

/* ───────── Recursos Humanos · morado ───────── */
const MOR = "#5b1fb8", MOR2 = "#3b0f80", LILA = "#d8bcff", LILA2 = "#b98af5", NOCHEM = "#22074f";
const hoja = (tr: string, foto: string, sil: string, papel = BLANCO) => g(tr,
  r(16, 20, 400, 560, "#000", 26, 'opacity=".2"'), r(0, 0, 400, 560, papel, 26), r(32, 32, 144, 168, foto, 18), `<clipPath id="k"><rect x="32" y="32" width="144" height="168" rx="18"/></clipPath>`,
  `<g clip-path="url(#k)">${c(104, 100, 37, sil)}${p("M36 214Q36 148 104 148T172 214z", sil)}</g>`,
  r(200, 48, 164, 30, sil, 10), r(200, 94, 120, 17, LILA, 8), r(200, 124, 146, 17, LILA, 8), r(200, 154, 90, 17, LILA, 8),
  ...[0, 1, 2].map((i) => r(32, 236 + i * 104, 118, 20, sil, 8) + r(32, 270 + i * 104, 336, 14, "#e6dbf7", 7) + r(32, 296 + i * 104, [290, 316, 240][i]!, 14, "#e6dbf7", 7)));
const estrella = (x: number, y: number, r1: number, r2: number, n: number) => Array.from({ length: n * 2 }, (_, i) => { const a = (Math.PI * i) / n, q = i % 2 ? r1 : r2; return `${i ? "L" : "M"}${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`; }).join("") + "Z";
export function rrhhElegida(d: DatosGrupo): Nodo {
  return lienzo(MOR, fondo(p("M690 0H1200V630H520z", MOR2) + hoja("translate(610 150) rotate(-15)", LILA2, MOR2, "#cdb0f7") + hoja("translate(860 20) rotate(13)", LILA2, MOR2, "#e6d6ff") + hoja("translate(708 46) rotate(-3)", SOL, NOCHEM) +
    p(estrella(1040, 440, 122, 142, 16), "#000", 'opacity=".22" transform="translate(8 12)"') + p(estrella(1040, 440, 122, 142, 16), SOL) + c(1040, 440, 100, "none", `stroke="${NOCHEM}" stroke-width="6"`) + t("M990 444L1026 480L1094 404", NOCHEM, 28)),
    columna(d, { tinta: BLANCO, acento: SOL, logo2: LILA, boton: SOL, tb: NOCHEM }));
}
const sillita = (x: number, a: string, b: string, pata: string) => g(`translate(${x} 366)`, t("M34 150V290M166 150V290", pata, 14), r(22, 0, 156, 128, a, 30), r(22, 92, 156, 36, b, 18), r(84, 120, 32, 40, pata), r(6, 150, 188, 46, a, 20), r(6, 174, 188, 22, b, 11));
export function rrhhFila(d: DatosGrupo): Nodo {
  const n = N(d);
  return lienzo(LILA, fondo(r(0, 596, 1200, 34, LILA2) + [0, 1, 2, 3, 4].map((i) => sillita(28 + i * 236, i === 3 ? SOL : MOR, i === 3 ? SOL2 : MOR2, NOCHEM)).join("") +
    g("translate(764 352) rotate(-7) scale(.92)", r(8, 10, 142, 190, "#000", 12, 'opacity=".2"'), r(0, 0, 142, 190, BLANCO, 12), r(14, 14, 50, 58, LILA, 8), c(39, 36, 13, MOR), p("M18 72Q18 53 39 53T60 72z", MOR), r(74, 20, 54, 11, NOCHEM, 5), r(74, 40, 40, 8, LILA2, 4), ...[0, 1, 2, 3, 4].map((i) => r(14, 90 + i * 18, [112, 96, 108, 80, 100][i]!, 8, LILA2, 4)))),
    abs(52, 38, {}, logo(30, NOCHEM, MOR)), abs(48, 100, { width: 800, flexDirection: "column" }, letra("¿Y a ti quién", 150, NOCHEM), letra("te contrata?", 150, NOCHEM)),
    abs(848, 38, { width: 300, flexDirection: "column", alignItems: "flex-end", gap: 10 }, n ? letra(n, 170, MOR, { lineHeight: 0.8 }) : null, fig(n ? "vacantes de" : "Vacantes de", 27, NOCHEM), fig(d.nombre, 30, NOCHEM)),
    abs(600, 300, { width: 548, justifyContent: "flex-end" }, web(MOR2, 27)));
}

/* ───────── Salud · petróleo, menta y coral ───────── */
const PET = "#043b40", PET2 = "#07525a", PET3 = "#0b6b74", MENTA = "#7ff2d1", CORAL = "#ff5d5d", CORAL2 = "#e23f48", NOCHES = "#02232a";
const COR = "M0 210C-70 150 -250 40 -250 -90C-250 -180 -185 -235 -118 -235C-62 -235 -20 -205 0 -160C20 -205 62 -235 118 -235C185 -235 250 -180 250 -90C250 40 70 150 0 210z";
export function saludPulso(d: DatosGrupo): Nodo {
  const co = (k: number, f: string) => p(COR, f, `transform="translate(880 326) scale(${k})"`);
  return lienzo(PET, fondo(co(2.05, "#054549") + co(1.62, PET2) + co(1.27, PET3) + co(0.96, CORAL) + `<clipPath id="m"><rect x="880" y="0" width="320" height="630"/></clipPath><g clip-path="url(#m)">${co(0.96, CORAL2)}</g>` +
    t("M600 318H742L778 254L826 420L886 172L934 370L962 318H1220", NOCHES, 40, 'opacity=".22" transform="translate(4 9)"') + t("M600 318H742L778 254L826 420L886 172L934 370L962 318H1220", BLANCO, 24)),
    columna(d, { tinta: BLANCO, acento: MENTA, logo2: MENTA, boton: MENTA, tb: NOCHES }));
}
export function saludUniforme(d: DatosGrupo): Nodo {
  const n = N(d), T = "#0f8b8d", T2 = "#0b6f74", T3 = "#19a5a4", PIEL = "#8a5232", PIEL2 = "#6f3f25";
  return lienzo(MENTA, fondo(
    p("M770 -20H990V150L880 384L770 150z", PIEL) + p("M770 -20H990V40Q880 130 770 40z", PIEL2) +
    p("M560 640Q556 250 610 176Q640 136 770 92L880 316L990 92Q1120 136 1150 176Q1204 250 1200 640z", T) + p("M990 92Q1120 136 1150 176Q1204 250 1200 640H1080Q1110 300 990 92z", T2) +
    p("M770 92L880 316L990 92L1022 104L880 392L738 104z", T3) + t("M880 392V640", T2, 6) + t("M668 400Q650 500 656 640", T2, 6) +
    // estetoscopio al cuello
    t("M764 66Q706 210 742 330Q770 420 742 480", NOCHES, 24) + t("M996 66Q1056 210 1016 320Q1000 380 1000 420", NOCHES, 24) + c(742, 500, 56, "#000", 'opacity=".2" transform="translate(6 9)"') + c(742, 500, 56, BLANCO) + c(742, 500, 42, CORAL) + c(742, 500, 24, BLANCO) + t("M1000 420L964 480M1000 420L1036 480", "#c9d6ea", 13) + c(962, 486, 14, NOCHES) + c(1038, 486, 14, NOCHES)),
    // carnet
    abs(842, 398, { width: 244, height: 196, transform: "rotate(-4deg)" }, abs(6, 9, { width: 244, height: 196, borderRadius: 20, background: "rgba(0,0,0,.2)" }), abs(0, 0, { width: 244, height: 196, borderRadius: 20, background: BLANCO, overflow: "hidden", flexDirection: "column", alignItems: "center" },
      div({ width: 244, height: 50, background: CORAL, alignItems: "center", justifyContent: "center" }, div({ width: 62, height: 13, borderRadius: 7, background: MENTA })), div({ height: 146, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2 }, letra("Tu nombre", 62, NOCHES), letra("aquí", 62, T)))),
    abs(52, 42, { width: 500, height: 540, flexDirection: "column", justifyContent: "space-between" }, logo(30, NOCHES, T2), bloque("¿Trabajas en salud?", 500, 300, 176, NOCHES),
      div({ flexDirection: "column", gap: 16 }, fig(n ? `${n} vacantes abiertas en RD` : "Vacantes abiertas en RD", 35, NOCHES), div({ alignItems: "center", gap: 20 }, placa("Aplica gratis", 46, NOCHES, BLANCO), web(NOCHES, 25)))));
}

/* ───────── Tecnología · noche, azul eléctrico y amarillo ───────── */
const TECLA = "#17386b", TECLA2 = "#0b2146", CIAN = "#4de1ff", AE = "#1d6ff2", TINTA = "#050f22";
export function techEnter(d: DatosGrupo): Nodo {
  const tecla = (x: number, y: number, w: number, a: number, txt: unknown, f = TECLA, s = TECLA2) => abs(x, y, { width: w, height: a + 18, borderRadius: 26, background: s }, abs(0, 0, { width: w, height: a, borderRadius: 26, background: f, alignItems: "center", justifyContent: "center" }, txt));
  const l = (x: string, col: string = CIELO) => letra(x, 92, col, { lineHeight: 1 });
  const filas: [string, number][] = [["TREWQ", 0], ["YUIOP", 46], ["GHJKL", 184], ["BNM,.", 20]];
  return lienzo(TINTA, abs(566, -92, { width: 1000, height: 900, transform: "rotate(-11deg)" },
    ...filas.flatMap(([f, dx], i) => [...f].map((ch, k) => (i === 2 && k > 0) || (i === 3 && k > 1) ? null : tecla(dx + k * 146, i * 164, 130, 134, i ? l(ch) : null))),
    tecla(330, 328, 400, 298, div({ flexDirection: "column", alignItems: "flex-start", gap: 6, width: 320 }, letra("Enter", 142, NOCHE, { lineHeight: 0.9 }), svg(190, 84, t("M176 8V44H20M52 14L20 44L52 74", NOCHE, 16))), SOL, SOL3),
    tecla(-40, 656, 620, 134, null), tecla(596, 656, 250, 134, l("Alt"))),
    columna(d, { tinta: BLANCO, acento: SOL, logo2: CIELO, boton: AE, tb: BLANCO }));
}
export function techCodigo(d: DatosGrupo): Nodo {
  const n = N(d), z = 142, ln = (k: number, y: number, x: number, ...tr: [string, string][]) => [abs(30, y + 46, { width: 40, justifyContent: "flex-end" }, fig(String(k), 32, "#3f6190")), abs(100 + x, y, {}, ...tr.map(([s, col]) => letra(s, z, col, { lineHeight: 1, whiteSpace: "pre" })))];
  return lienzo(TINTA, abs(0, 0, { width: 1200, height: 84, background: "#0c2145" }), abs(0, 84, { width: 84, height: 446, background: "#081731" }), abs(36, 22, {}, logo(29, BLANCO, CIELO)), abs(360, 0, { width: 270, height: 84, background: TINTA, borderTop: `6px solid ${SOL}`, alignItems: "center", justifyContent: "center" }, fig("tu-empleo.js", 28, BLANCO)),
    abs(84, 244, { width: 1116, height: 142, background: "#0d2349" }),
    ...ln(1, 100, 0, ["if", "#ff8ad4"], [" (", BLANCO], ["buscasTrabajo", CIAN], [") {", BLANCO]), ...ln(2, 242, 76, ["aplica", SOL], ["(", BLANCO], ["“gratis”", "#7ff2a8"], [");", BLANCO]), ...ln(3, 384, 0, ["}", BLANCO]), abs(170, 416, { width: 16, height: 86, background: SOL }),
    abs(0, 530, { width: 1200, height: 100, background: AE, alignItems: "center", justifyContent: "space-between", padding: "0 40px" }, letra(n ? `${n} vacantes de ${d.nombre}` : `Vacantes de ${d.nombre}`, 66, BLANCO, { lineHeight: 1 }), web(BLANCO, 29)));
}

/* ───────── Contabilidad y Finanzas · verde y papel ───────── */
const VE = "#0b7a4b", VE3 = "#03341f", PAPEL = "#eefbe9", RAYA = "#bfe3c6";
export function contaPantalla(d: DatosGrupo): Nodo {
  const n = String(d.total >= 3 ? d.total : 0), k = Math.min(2.5, 9 / n.length), w = 48 * k, x0 = 560 - n.length * w;
  const tec = (x: number, y: number, a: string, b: string, s: string) => r(x, y + 11, 122, 100, b, 22) + r(x, y, 122, 100, a, 22) + s;
  const nums = ["789", "456", "123"], signo = ["M-20 -20L20 20M20 -20L-20 20", "M-24 0H24", "M-24 0H24M0 -24V24"];
  return lienzo(VE, fondo(g("translate(16 -36) rotate(-7 300 340)", r(18, 52, 604, 800, "#000", 54, 'opacity=".22"'), r(0, 30, 604, 800, VE3, 54), r(34, 66, 536, 232, "#021d11", 28), r(48, 80, 508, 204, "#d6f5b0", 18), [...n].map((ch, i) => digito(ch, x0 + i * w - 16, 182 - 36 * k, k, "#12351f")).join(""),
    ...nums.flatMap((f, i) => [...f].map((ch, j) => tec(38 + j * 136, 330 + i * 124, PAPEL, "#9cc9a8", digito(ch, 38 + j * 136 + 40, 330 + i * 124 + 18, 0.9, VE3)))),
    ...signo.map((s, i) => tec(446, 330 + i * 124, SOL, SOL3, t(s, VE3, 13, `transform="translate(507 ${380 + i * 124})"`))))),
    abs(690, 42, { width: 460, height: 540, flexDirection: "column", justifyContent: "space-between" }, logo(30, BLANCO, "#a8ecc0"), div({ flexDirection: "column", gap: 12 }, fig(n === "0" ? "Vacantes de" : "vacantes de", 46, SOL), bloque(d.nombre, 460, 320, 148, BLANCO)),
      div({ flexDirection: "column", alignItems: "flex-start", gap: 14 }, placa("Aplica gratis", 52, SOL, VE3), web(BLANCO, 29))));
}
export function contaDebeHaber(d: DatosGrupo): Nodo {
  const n = N(d), celda = (x: number, y: number, s: string, col: string, tam: number) => abs(x, y, { width: 580, justifyContent: "center" }, letra(s, tam, col, { lineHeight: 1 }));
  return lienzo(PAPEL, fondo([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => r(0, 100 + i * 52, 1200, 3, RAYA)).join("") + r(40, 284, 1120, 14, VE3, 7) + r(593, 104, 14, 420, VE3, 7)),
    abs(0, 0, { width: 1200, height: 84, background: PAPEL }), abs(44, 24, {}, logo(30, VE3, VE)), abs(870, 28, { width: 286, justifyContent: "flex-end" }, web(VE3, 27)),
    celda(16, 82, "Debe", VE3, 214), celda(604, 82, "haber", VE, 214), celda(16, 300, "trabajo", VE3, 198), celda(604, 300, "para ti", VE, 198),
    abs(0, 532, { width: 1200, height: 98, background: VE3, alignItems: "center", justifyContent: "space-between", padding: "0 44px" }, letra(n ? `${n} vacantes de ${d.nombre}` : `Vacantes de ${d.nombre}`, 62, BLANCO, { lineHeight: 1 }), placa("Aplica gratis", 44, SOL, VE3)));
}

export const AREAS: Record<string, [(d: DatosGrupo) => Nodo, (d: DatosGrupo) => Nodo]> = {
  "recursos-humanos": [rrhhElegida, rrhhFila], salud: [saludPulso, saludUniforme], tecnologia: [techEnter, techCodigo], "contabilidad-y-finanzas": [contaPantalla, contaDebeHaber],
};

/* ───────── El dibujo solo (640×630): encabezado de /empleos/<área> y estados de WhatsApp ───────── */
const tecla = (x: number, y: number, w: number, a: number, f: string, s: string, ...x2: string[]) => r(x, y + 16, w, a, s, 24) + r(x, y, w, a, f, 24) + x2.join("");
const corazon = (k: number, f: string) => p(COR, f, `transform="translate(320 330) scale(${k})"`);
const pantallaConta = (n: number) => { const x = n >= 3 ? String(n) : "", k = Math.min(1.75, 6.6 / Math.max(1, x.length)), w = 48 * k; return x ? [...x].map((ch, i) => digito(ch, 506 - x.length * w + i * w, 128 - 36 * k, k, "#12351f")).join("") : peso(320, 128, 1.15, "#12351f"); };
type Arte = { fondo: string; tinta: string; acento: string; logo2: string; banda: string; boton: string; tb: string; dibujo: (n: number) => string };
export const ARTE: Record<string, Arte> = {
  "recursos-humanos": { fondo: MOR, tinta: BLANCO, acento: SOL, logo2: LILA, banda: NOCHEM, boton: SOL, tb: NOCHEM, dibujo: () =>
    hoja("translate(22 120) rotate(-13) scale(.8)", LILA2, MOR2, "#cdb0f7") + hoja("translate(300 28) rotate(12) scale(.8)", LILA2, MOR2, "#e6d6ff") + hoja("translate(126 46) rotate(-3) scale(.92)", SOL, NOCHEM) +
    p(estrella(486, 474, 112, 130, 16), "#000", 'opacity=".22" transform="translate(7 10)"') + p(estrella(486, 474, 112, 130, 16), SOL) + c(486, 474, 92, "none", `stroke="${NOCHEM}" stroke-width="6"`) + t("M440 478L473 511L535 441", NOCHEM, 26) },
  salud: { fondo: PET, tinta: BLANCO, acento: MENTA, logo2: MENTA, banda: MENTA, boton: NOCHES, tb: MENTA, dibujo: () =>
    corazon(1.2, PET3) + corazon(0.98, CORAL) + `<clipPath id="s"><rect x="320" y="0" width="320" height="630"/></clipPath><g clip-path="url(#s)">${corazon(0.98, CORAL2)}</g>` +
    t("M34 330H176L214 262L266 436L328 182L378 384L408 330H606", NOCHES, 40, 'opacity=".22" transform="translate(4 9)"') + t("M34 330H176L214 262L266 436L328 182L378 384L408 330H606", BLANCO, 25) },
  tecnologia: { fondo: TINTA, tinta: BLANCO, acento: SOL, logo2: CIELO, banda: AE, boton: SOL, tb: NOCHE, dibujo: () => g("rotate(-8 320 315)",
    tecla(56, 62, 160, 142, TECLA, TECLA2, t("M154 104L116 133L154 162", CIELO, 17)), tecla(236, 62, 160, 142, TECLA, TECLA2, t("M334 98L298 168", CIELO, 17)), tecla(416, 62, 160, 142, TECLA, TECLA2, t("M478 104L516 133L478 162", CIELO, 17)),
    tecla(56, 240, 160, 142, TECLA, TECLA2, t("M112 284L136 311L112 338M150 340H176", CIELO, 15)), tecla(56, 418, 160, 142, TECLA, TECLA2, t("M136 456V520M104 488H168", CIELO, 17)), tecla(236, 240, 340, 320, SOL, SOL3, t("M496 326V420H318M376 356L312 420L376 484", NOCHE, 34))) },
  "contabilidad-y-finanzas": { fondo: VE, tinta: BLANCO, acento: SOL, logo2: "#a8ecc0", banda: VE3, boton: SOL, tb: VE3, dibujo: (n) => g("rotate(-6 320 315)",
    r(96, 30, 472, 590, "#000", 46, 'opacity=".22"'), r(82, 14, 472, 590, VE3, 46), r(108, 42, 420, 172, "#021d11", 24), r(120, 54, 396, 148, "#d6f5b0", 14), pantallaConta(n),
    ...[["7", "8", "9", "x"], ["4", "5", "6", "-"], ["1", "2", "3", "+"]].flatMap((f, i) => f.map((ch, j) => { const x = 110 + j * 106, y = 240 + i * 114, s = j === 3; return tecla(x, y, 94, 86, s ? SOL : PAPEL, s ? SOL3 : "#9cc9a8", s ? t(["M-16 -16L16 16M16 -16L-16 16", "M-19 0H19", "M-19 0H19M0 -19V19"][i]!, VE3, 11, `transform="translate(${x + 47} ${y + 43})"`) : digito(ch, x + 31, y + 16, 0.76, VE3)); }))) },
};
/** Vertical (1080×1920) para estados: el texto queda entre 150 y 1,730, que es lo que la app no tapa. */
export function estadoArea(d: DatosGrupo): Nodo {
  const a = ARTE[d.clave]!, n = N(d), url = `enlacelaboralrd.com/empleos/${d.clave}`;
  const centro = (top: number, x: unknown) => abs(0, top, { width: 1080, justifyContent: "center" }, x);
  return div({ width: 1080, height: 1920, position: "relative", overflow: "hidden", background: a.fondo, fontFamily: F },
    centro(146, logo(40, a.tinta, a.logo2)),
    abs(0, 220, { width: 1080, height: 440, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }, n ? letra(n, 236, a.acento, { lineHeight: 0.8 }) : null, fig(n ? "vacantes de" : "Vacantes de", 48, a.tinta), letra(d.nombre, Math.min(180, Math.floor(980 / anchoDe(d.nombre))), a.tinta)),
    abs(138, 688, {}, svg(804, 792, a.dibujo(d.total), "0 0 640 630")),
    abs(0, 1510, { width: 1080, height: 410, background: a.banda, flexDirection: "column", alignItems: "center", paddingTop: 48, gap: 26 }, placa("Aplica gratis", 88, a.boton, a.tb), fig(url, Math.min(50, Math.floor(980 / (url.length * 0.56))), a.banda === MENTA ? NOCHES : BLANCO)));
}
