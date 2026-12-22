import { GLIFOS } from "../components/insignias/glifos";
import { IDS_PRUEBA, infoPrueba, type PruebaInsignia } from "./insignias-datos";
import { h, marca, render, type Nodo } from "./og";

/**
 * Imágenes de vista previa (1200×630) de las páginas del sitio, para WhatsApp, Facebook, LinkedIn y Telegram.
 * Diseños aprobados por Kim el 7 dic 2026 (lienzo «Enlace Laboral · Imagen para compartir»).
 *
 * Fijas (archivo en public/og/paginas, se generan con `npx tsx scripts/og-paginas.mts`):
 *   portada (L) · vacantes (A) · empresas (I) · cv (E) · entrevista (J) · insignias (H)
 * Dinámicas (las arma el servidor en /og/empleos/<slug>.png):
 *   provincia y combinación puesto + provincia (F) · área, puesto y colección (K) · empresa (M)
 */

const NOCHE = "#06172E", NOCHE2 = "#040F20", NAVY = "#0B2E5C", AZUL = "#1E6FF0", AZUL_E = "#1A5FD6", CIELO = "#8EC1FF", ORO = "#FFC93C";
const U = "Unbounded", F = "Figtree";

const div = (style: Record<string, unknown>, ...hijos: unknown[]) => h("div", { style }, ...hijos);
const span = (style: Record<string, unknown>, texto: string) => h("span", { style }, texto);

/** «Enlace Laboral» con el ícono. */
const logo = (tam: number, c1 = "#fff", c2 = CIELO, conMarca = true) =>
  div({ alignItems: "center", gap: 12 },
    conMarca ? marca(Math.round(tam * 1.3), c1 === "#fff" ? "#ffffff" : c1, c2) : null,
    div({ fontFamily: F, fontSize: tam, fontWeight: 800, letterSpacing: -0.5, color: c1 }, span({}, "Enlace"), span({ color: c2, marginLeft: tam * 0.26 }, "Laboral")));

const pildora = (texto: string, fondo: string, color: string, borde = false) =>
  div({ padding: "10px 20px", borderRadius: 999, fontSize: 21, fontWeight: 800, fontFamily: F, ...(borde ? { border: "2px solid rgba(255,255,255,0.4)", color: "#fff" } : { background: fondo, color }) }, texto);

/** Tamaño de letra para que el texto quepa en `ancho` en hasta `lineas` líneas (Unbounded Black ≈ 0,8 em por letra). */
function encajar(texto: string, ancho: number, max: number, min: number, lineas = 1, factor = 0.8): number {
  const palabraLarga = Math.max(...texto.split(/\s+/).map((p) => p.length), 1);
  const porPalabra = ancho / (palabraLarga * factor);
  const porTotal = (ancho * lineas) / (texto.length * factor * 1.08);
  return Math.round(Math.max(min, Math.min(max, porPalabra, porTotal)));
}

const titular = (tam: number, color: string, texto: string, extra: Record<string, unknown> = {}) =>
  div({ fontFamily: U, fontWeight: 900, fontSize: tam, lineHeight: 1.02, letterSpacing: -Math.round(tam * 0.035), color, ...extra }, texto);

/* ───────── L · Portada ───────── */
export const portada = (): Nodo =>
  div({ width: 1200, height: 630, flexDirection: "column", justifyContent: "space-between", padding: "44px 56px 46px", background: NOCHE, color: "#fff", fontFamily: F },
    div({ justifyContent: "space-between", alignItems: "center" }, logo(26), div({ fontSize: 22, fontWeight: 800, color: CIELO }, "enlacelaboralrd.com")),
    div({ flexDirection: "column", marginLeft: -8 },
      div({ fontFamily: U, fontWeight: 900, fontSize: 180, lineHeight: 0.92, letterSpacing: -8, color: NOCHE, WebkitTextStroke: `3px ${CIELO}` }, "EMPLEOS"),
      div({ fontFamily: U, fontWeight: 900, fontSize: 180, lineHeight: 0.92, letterSpacing: -8, color: ORO }, "EN RD.")),
    div({ fontSize: 28, fontWeight: 600, color: "rgba(255,255,255,0.88)" }, "Vacantes con información clara, en un solo lugar."));

/* ───────── A · /vacantes ───────── */
export const vacantes = (): Nodo =>
  div({ width: 1200, height: 630, position: "relative", overflow: "hidden", backgroundColor: NOCHE, backgroundImage: "radial-gradient(circle at 82% 46%, rgba(30,111,240,0.55) 0%, rgba(30,111,240,0) 52%)", color: "#fff", fontFamily: F },
    div({ position: "absolute", right: -150, top: 40, width: 560, height: 560, borderRadius: 999, border: "2px solid rgba(142,193,255,0.18)" }),
    div({ position: "absolute", right: -130, top: 96 }, marca(439, "#ffffff", CIELO)),
    div({ position: "absolute", left: 72, top: 60, bottom: 56, width: 660, flexDirection: "column", justifyContent: "space-between" },
      logo(30),
      div({ flexDirection: "column", gap: 22 },
        div({ flexDirection: "column" }, titular(74, "#fff", "Vacantes de"), titular(74, "#fff", "empleo"), titular(74, CIELO, "en RD.")),
        div({ fontSize: 27, lineHeight: 1.3, color: "rgba(255,255,255,0.82)", maxWidth: 650 }, "Vacantes nuevas todos los días en todo el país.")),
      div({ gap: 12 }, pildora("Aplica en 1 minuto", CIELO, NOCHE), pildora("Sin crear cuenta", "", "", true), pildora("Gratis", "", "", true))),
    div({ position: "absolute", right: 56, bottom: 50, fontSize: 22, fontWeight: 800 }, "enlacelaboralrd.com"));

/* ───────── I · /empresas ───────── */
// satori no dibuja texto con color transparente, así que el relleno es del mismo color del fondo.
const filasEmpleo = (color: string, tam: number, filas: number) =>
  Array.from({ length: filas }, (_, i) =>
    div({ fontFamily: U, fontWeight: 900, fontSize: tam, lineHeight: 1.02, whiteSpace: "nowrap", color: AZUL_E, WebkitTextStroke: `2px ${color}`, marginLeft: i % 2 ? -180 : 0 }, "EMPLEO · EMPLEO · EMPLEO · EMPLEO"));

export const empresas = (): Nodo =>
  div({ width: 1200, height: 630, position: "relative", overflow: "hidden", background: AZUL_E, color: "#fff", fontFamily: F },
    div({ position: "absolute", left: -200, top: -90, width: 1700, flexDirection: "column", transform: "rotate(-8deg)" }, ...filasEmpleo("rgba(255,201,60,0.30)", 120, 6)),
    div({ position: "absolute", left: 64, top: 56, width: 820, flexDirection: "column", gap: 18, padding: "40px 44px 44px", background: NAVY, boxShadow: `18px 18px 0 ${ORO}` },
      logo(26),
      div({ flexDirection: "column" }, titular(80, ORO, "Publica tus"), titular(80, ORO, "vacantes"), titular(80, ORO, "gratis.")),
      div({ fontSize: 26, fontWeight: 600 }, "Recibe las aplicaciones en tu correo.")),
    div({ position: "absolute", right: 56, bottom: 48, fontSize: 24, fontWeight: 800 }, "enlacelaboralrd.com/empresas"));

/* ───────── E · /cv ───────── */
export const cv = (): Nodo =>
  div({ width: 1200, height: 630, position: "relative", overflow: "hidden", background: AZUL_E, color: "#fff", fontFamily: F },
    div({ position: "absolute", right: -170, bottom: -150, opacity: 0.13 }, marca(596, "#ffffff", "#ffffff")),
    div({ position: "absolute", left: 72, top: 58, right: 72, bottom: 54, flexDirection: "column", justifyContent: "space-between" },
      logo(28, "#fff", "#fff"),
      div({ flexDirection: "column", gap: 22 },
        div({ flexDirection: "column" }, titular(118, "#fff", "Crea tu CV", { lineHeight: 0.98, letterSpacing: -5 }), titular(118, "#fff", "gratis.", { lineHeight: 0.98, letterSpacing: -5 })),
        div({ fontSize: 30, fontWeight: 600 }, "Llénalo en minutos y descárgalo en PDF.")),
      div({ justifyContent: "space-between", alignItems: "flex-end" },
        div({ gap: 12 }, pildora("Descarga en PDF", "#fff", NAVY), pildora("Sin crear cuenta", "#fff", NAVY)),
        div({ fontSize: 24, fontWeight: 800 }, "enlacelaboralrd.com/cv"))));

/* ───────── J · /entrevista ───────── */
const punto = () => div({ width: 6, height: 6, borderRadius: 99, background: CIELO });
export const entrevista = (): Nodo =>
  div({ width: 1200, height: 630, position: "relative", overflow: "hidden", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: "54px 64px 46px", backgroundColor: "#020A16", backgroundImage: "radial-gradient(ellipse 520px 330px at 50% 22%, rgba(56,132,255,0.75) 0%, rgba(30,111,240,0.25) 45%, rgba(30,111,240,0) 75%)", color: "#fff", fontFamily: F },
    div({ position: "absolute", left: -150, top: 280, width: 1500, height: 1500, borderRadius: 9999, border: "2px solid rgba(142,193,255,0.16)" }),
    marca(165, "#ffffff", CIELO),
    div({ flexDirection: "column", alignItems: "center" }, titular(74, "#fff", "Prepárate para", { letterSpacing: -3 }), titular(74, CIELO, "tu entrevista.", { letterSpacing: -3 })),
    div({ alignItems: "center", gap: 14 },
      div({ fontSize: 22, fontWeight: 800 }, "Enlace Laboral"), punto(),
      div({ fontSize: 24, fontWeight: 600, color: "rgba(255,255,255,0.85)" }, "Preguntas frecuentes y cómo hablar de salario"), punto(),
      div({ fontSize: 24, fontWeight: 800, color: CIELO }, "enlacelaboralrd.com")));

/* ───────── H · /insignias (22 dic 2026) ─────────
 * La insignia grande, con sus 16 marcas, y las ocho habilidades abajo. Las letras son Bricolage, como en la página. */
const B = "Bricolage Grotesque, Unbounded";
const enAro = (r: number, g: number) => { const t = (g * Math.PI) / 180; return `${(60 + r * Math.cos(t)).toFixed(2)},${(60 + r * Math.sin(t)).toFixed(2)}`; };
const marcaAro = (i: number) => { const a = -90 + Math.floor(i / 4) * 90 + 4.6 + (i % 4) * 21.05; return `M${enAro(55.4, a)}A55.4,55.4 0 0 1 ${enAro(55.4, a + 17.65)}`; };
const disco = (id: PruebaInsignia, tam: number) =>
  h("svg", { width: tam, height: tam, viewBox: "15 15 90 90" },
    h("circle", { cx: 60, cy: 60, r: 45, fill: infoPrueba(id)?.color }), h("path", { d: GLIFOS[id], fill: "#fff", transform: "translate(60 60) scale(1.6)" }));

export const insignias = (): Nodo =>
  div({ width: 1200, height: 630, position: "relative", overflow: "hidden", background: "#06004b", color: "#fff", fontFamily: F },
    div({ position: "absolute", left: 642, top: -25 },
      h("svg", { width: 680, height: 680, viewBox: "0 0 120 120" },
        h("defs", {}, h("linearGradient", { id: "oro", gradientUnits: "userSpaceOnUse", x1: 18, y1: 6, x2: 102, y2: 114 }, h("stop", { offset: "0", stopColor: "#fff4b8" }), h("stop", { offset: ".42", stopColor: "#f9c400" }), h("stop", { offset: "1", stopColor: "#b57800" })),
          h("radialGradient", { id: "vio", cx: ".34", cy: ".26", r: ".92" }, h("stop", { offset: "0", stopColor: "#7d63ff" }), h("stop", { offset: ".5", stopColor: "#5B39F9" }), h("stop", { offset: "1", stopColor: "#3520a8" }))),
        ...Array.from({ length: 16 }, (_, i) => h("path", { d: marcaAro(i), fill: "none", stroke: "url(#oro)", strokeWidth: 6.6 })),
        h("circle", { cx: 60, cy: 60, r: 47, fill: "none", stroke: "#f9c400", strokeOpacity: 0.5, strokeWidth: 0.6 }),
        h("circle", { cx: 60, cy: 60, r: 41.5, fill: "url(#vio)" }),
        h("path", { d: GLIFOS.servicio_cliente, fill: "#fff", transform: "translate(60 60) scale(1.42)" }))),
    div({ position: "absolute", left: 64, top: 54, bottom: 54, width: 600, flexDirection: "column", justifyContent: "space-between" },
      logo(29),
      div({ flexDirection: "column", gap: 22 },
        div({ flexDirection: "column", fontFamily: B, fontWeight: 800, fontSize: 98, lineHeight: 0.94, letterSpacing: -4.6 }, div({}, "Demuestra"), div({}, "lo que sabes"), div({}, "hacer")),
        div({ fontSize: 29, fontWeight: 600, lineHeight: 1.3, color: "#dcd6ff", maxWidth: 520 }, "Pruebas gratis con situaciones de trabajo. Gana una insignia para tu CV.")),
      div({ gap: 11 }, ...IDS_PRUEBA.map((id) => disco(id, 60)))));

/* ───────── F · Provincia (y puesto + provincia) ───────── */
const PROVINCIAS_FONDO = ["SANTIAGO · SANTO DOMINGO · LA VEGA", "PUNTA CANA · SAN PEDRO · MOCA · BANÍ", "PUERTO PLATA · LA ROMANA · HIGÜEY", "SAN CRISTÓBAL · AZUA · BONAO · NAGUA", "SAN FRANCISCO · MAO · BARAHONA", "SANTIAGO · SANTO DOMINGO · LA VEGA"];
const SANGRIA = [0, -260, -80, -340, -150, -300];

export function provincia(linea1: string, linea2: string, apoyo: string): Nodo {
  const t2 = encajar(linea2, 1060, 82, 46, 2);
  const t1 = Math.min(82, encajar(linea1, 1060, 82, 46, 1));
  return div({ width: 1200, height: 630, position: "relative", overflow: "hidden", background: "#071A33", color: "#fff", fontFamily: F },
    div({ position: "absolute", left: -120, top: -60, width: 1500, flexDirection: "column", gap: 6, transform: "rotate(-7deg)" },
      ...PROVINCIAS_FONDO.map((t, i) => div({ fontFamily: U, fontWeight: 900, fontSize: 92, lineHeight: 1.05, whiteSpace: "nowrap", color: "#071A33", WebkitTextStroke: "1.5px rgba(142,193,255,0.22)", marginLeft: SANGRIA[i] }, t))),
    div({ position: "absolute", left: 72, top: 64, bottom: 56, width: 1060, flexDirection: "column", justifyContent: "space-between" },
      logo(28),
      div({ flexDirection: "column", gap: 20 },
        div({ flexDirection: "column" }, titular(t1, "#fff", linea1, { letterSpacing: -3 }), titular(t2, ORO, linea2, { letterSpacing: -3 })),
        div({ fontSize: 28, fontWeight: 600, lineHeight: 1.3, color: "rgba(255,255,255,0.88)", maxWidth: 780 }, apoyo)),
      div({ alignItems: "center", gap: 16 }, pildora("Aplica gratis en 1 minuto", ORO, "#071A33"), div({ fontSize: 23, fontWeight: 800 }, "enlacelaboralrd.com"))));
}

/* ───────── K · Área, puesto o colección ───────── */
export function area(linea1: string, linea2: string): Nodo {
  const t = Math.min(encajar(linea2, 540, 76, 40, 3), encajar(linea1, 540, 76, 40, 1));
  return div({ width: 1200, height: 630, position: "relative", overflow: "hidden", background: NOCHE, color: "#fff", fontFamily: F },
    // La diagonal va como SVG: satori no aplica clip-path.
    div({ position: "absolute", left: 0, top: 0 },
      h("svg", { width: 1200, height: 630, viewBox: "0 0 1200 630" },
        h("polygon", { points: "768,0 1200,0 1200,630 552,630", fill: AZUL }),
        h("polygon", { points: "749,0 768,0 552,630 533,630", fill: ORO }))),
    div({ position: "absolute", right: -90, top: 150 }, marca(439, "#ffffff", "#ffffff")),
    div({ position: "absolute", left: 64, top: 60, bottom: 54, width: 560, flexDirection: "column", justifyContent: "space-between" },
      logo(27),
      div({ flexDirection: "column" }, titular(t, "#fff", linea1, { letterSpacing: -3 }), titular(t, ORO, linea2, { letterSpacing: -3, maxWidth: 540 })),
      div({ fontSize: 23, fontWeight: 800 }, "enlacelaboralrd.com")),
    div({ position: "absolute", right: 56, top: 60, padding: "12px 22px", borderRadius: 999, background: NOCHE, fontSize: 22, fontWeight: 800 }, "Aplica gratis en 1 minuto"));
}

/* ───────── M · Empresa ───────── */
/**
 * Fondo de íconos repetidos, como una sola imagen SVG: con 100+ íconos sueltos resvg se cae («unreachable»).
 * Se arma con los trazos de `marca()` y <use>.
 */
const PATRON = (() => {
  const m = marca(60, "#ffffff", CIELO) as unknown as { props: { viewBox: string; children: { props: { d: string; fill: string } }[] } };
  const trazos = m.props.children.map((c) => `<path d="${c.props.d}" fill="${c.props.fill}"/>`).join("");
  const usos: string[] = [];
  for (let f = 0; f < 9; f++) for (let c = 0; c < 13; c++) usos.push(`<use href="#m" x="${c * 110 + (f % 2 ? 55 : 0)}" y="${f * 86}"/>`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="760" viewBox="0 0 1400 760"><defs><g id="m"><svg width="76" height="60" viewBox="${m.props.viewBox}">${trazos}</svg></g></defs><g opacity="0.07">${usos.join("")}</g></svg>`;
  return `data:image/svg+xml;base64,${typeof btoa === "function" ? btoa(svg) : Buffer.from(svg).toString("base64")}`;
})();

export function empresa(nombre: string): Nodo {
  const t = encajar(nombre, 600, 76, 38, 2, 0.82);
  const patron = h("img", { src: PATRON, width: 1400, height: 760, style: { width: 1400, height: 760 } });
  return div({ width: 1200, height: 630, position: "relative", overflow: "hidden", background: NOCHE, color: "#fff", fontFamily: F },
    div({ position: "absolute", left: -100, top: -65, transform: "rotate(-8deg)" }, patron),
    div({ position: "absolute", right: 70, top: 115, width: 400, height: 400, borderRadius: 96, background: AZUL, transform: "rotate(8deg)", boxShadow: "0 24px 44px rgba(30,111,240,0.45)", alignItems: "center", justifyContent: "center" }, marca(212, "#ffffff", "#ffffff")),
    div({ position: "absolute", left: 72, top: 62, bottom: 54, width: 600, flexDirection: "column", justifyContent: "space-between" },
      logo(28, "#fff", CIELO, false),
      div({ flexDirection: "column", gap: 20 },
        div({ flexDirection: "column", gap: 10 },
          div({ fontFamily: U, fontWeight: 900, fontSize: t, lineHeight: 1.04, letterSpacing: -2, color: CIELO, maxWidth: 600 }, nombre),
          div({ fontFamily: U, fontWeight: 900, fontSize: 44, lineHeight: 1.1, letterSpacing: -2 }, "tiene vacantes abiertas")),
        div({ fontSize: 27, fontWeight: 600, lineHeight: 1.3, color: "rgba(255,255,255,0.85)" }, "Mira sus vacantes y aplica en Enlace Laboral.")),
      div({ alignItems: "center", gap: 16 }, pildora("Aplica gratis en 1 minuto", CIELO, NOCHE), div({ fontSize: 22, fontWeight: 800 }, "enlacelaboralrd.com"))));
}

export const FIJAS = { portada, vacantes, empresas, cv, entrevista, insignias } as const;

export const imagenPagina = (nodo: Nodo, origen: string) => render(nodo, 1200, 630, origen);
