/* ───────── Instagram v2 · piezas de vacantes con variedad (28 nov 2026) ─────────
 * Antes: una sola plantilla navy para todo → la cuadrícula se veía estática y «de máquina».
 * Ahora: 4 estilos que se alternan dentro de cada carrusel (Cartel, Bloque, Clasificado, Cerca de ti),
 * un ícono de línea según el área del puesto y titulares en Unbounded. Portada con color que cambia por día.
 * Mirada psicológica: el ojo se detiene con contraste y novedad; la persona se reconoce por su oficio
 * (ícono) y por su lugar («¿Estás en Santiago?»); una sola idea grande por pieza baja la carga mental.
 */
import satori from "satori";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { marca } from "./og";

export type DatosIG = { id: string; titulo: string; empresa: string; provincia: string; modalidad: string; tipo: string; salario: string; conSalario: boolean };
export type ResumenIG = { titulo: string; empresa: string; provincia: string; salario: string };

const NAVY = "#0a2f5c", AZUL = "#1d6ff2", CIELO = "#8ec1ff", HIELO = "#f3f7fd", PAPEL = "#f6f1e7", VERDE = "#0f7a43", ORO = "#ffd166", GRIS = "#5b6678";
const SIN = "Empresa no indicada";
const W = 1080, H = 1350;

type Nodo = { type: string; props: Record<string, unknown> };
const h = (type: string, props: Record<string, unknown>, ...children: unknown[]): Nodo => {
  const hijos = children.flat().filter((c) => c !== null && c !== false && c !== undefined);
  const style = type === "div" ? { display: "flex", ...((props["style"] as Record<string, unknown> | undefined) ?? {}) } : props["style"];
  return { type, props: { ...props, style, children: hijos.length === 0 ? undefined : hijos.length === 1 ? hijos[0] : hijos } };
};

/* ── Íconos de línea (Lucide, licencia ISC) ── */
type Forma = [string, Record<string, string>];
const ICONOS: Record<string, Forma[]> = {"truck": [["path", {"d": "M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"}], ["path", {"d": "M15 18H9"}], ["path", {"d": "M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"}], ["circle", {"cx": "17", "cy": "18", "r": "2"}], ["circle", {"cx": "7", "cy": "18", "r": "2"}]], "package": [["path", {"d": "M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"}], ["path", {"d": "M12 22V12"}], ["polyline", {"points": "3.29 7 12 12 20.71 7"}], ["path", {"d": "m7.5 4.27 9 5.15"}]], "megaphone": [["path", {"d": "M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"}], ["path", {"d": "M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"}], ["path", {"d": "M8 6v8"}]], "wallet": [["path", {"d": "M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"}], ["path", {"d": "M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"}]], "chef-hat": [["path", {"d": "M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z"}], ["path", {"d": "M6 17h12"}]], "stethoscope": [["path", {"d": "M11 2v2"}], ["path", {"d": "M5 2v2"}], ["path", {"d": "M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"}], ["path", {"d": "M8 15a6 6 0 0 0 12 0v-3"}], ["circle", {"cx": "20", "cy": "10", "r": "2"}]], "calculator": [["rect", {"width": "16", "height": "20", "x": "4", "y": "2", "rx": "2"}], ["line", {"x1": "8", "x2": "16", "y1": "6", "y2": "6"}], ["line", {"x1": "16", "x2": "16", "y1": "14", "y2": "18"}], ["path", {"d": "M16 10h.01"}], ["path", {"d": "M12 10h.01"}], ["path", {"d": "M8 10h.01"}], ["path", {"d": "M12 14h.01"}], ["path", {"d": "M8 14h.01"}], ["path", {"d": "M12 18h.01"}], ["path", {"d": "M8 18h.01"}]], "laptop": [["path", {"d": "M18 5a2 2 0 0 1 2 2v8.526a2 2 0 0 0 .212.897l1.068 2.127a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45l1.068-2.127A2 2 0 0 0 4 15.526V7a2 2 0 0 1 2-2z"}], ["path", {"d": "M20.054 15.987H3.946"}]], "clipboard-list": [["rect", {"width": "8", "height": "4", "x": "8", "y": "2", "rx": "1", "ry": "1"}], ["path", {"d": "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"}], ["path", {"d": "M12 11h4"}], ["path", {"d": "M12 16h4"}], ["path", {"d": "M8 11h.01"}], ["path", {"d": "M8 16h.01"}]], "shield-check": [["path", {"d": "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"}], ["path", {"d": "m9 12 2 2 4-4"}]], "headset": [["path", {"d": "M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Zm0 0a9 9 0 1 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z"}], ["path", {"d": "M21 16v2a4 4 0 0 1-4 4h-5"}]], "wrench": [["path", {"d": "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"}]], "graduation-cap": [["path", {"d": "M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"}], ["path", {"d": "M22 10v6"}], ["path", {"d": "M6 12.5V16a6 3 0 0 0 12 0v-3.5"}]], "briefcase": [["path", {"d": "M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"}], ["rect", {"width": "20", "height": "14", "x": "2", "y": "6", "rx": "2"}]], "hard-hat": [["path", {"d": "M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5"}], ["path", {"d": "M14 6a6 6 0 0 1 6 6v3"}], ["path", {"d": "M4 15v-3a6 6 0 0 1 6-6"}], ["rect", {"x": "2", "y": "15", "width": "20", "height": "4", "rx": "1"}]], "factory": [["path", {"d": "M12 16h.01"}], ["path", {"d": "M16 16h.01"}], ["path", {"d": "M3 19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5a.5.5 0 0 0-.769-.422l-4.462 2.844A.5.5 0 0 1 15 10.5v-2a.5.5 0 0 0-.769-.422L9.77 10.922A.5.5 0 0 1 9 10.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z"}], ["path", {"d": "M8 16h.01"}]], "bed-double": [["path", {"d": "M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"}], ["path", {"d": "M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"}], ["path", {"d": "M12 4v6"}], ["path", {"d": "M2 18h20"}]], "scale": [["path", {"d": "M12 3v18"}], ["path", {"d": "m19 8 3 8a5 5 0 0 1-6 0zV7"}], ["path", {"d": "M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1"}], ["path", {"d": "m5 8 3 8a5 5 0 0 1-6 0zV7"}], ["path", {"d": "M7 21h10"}]], "pen-tool": [["path", {"d": "M15.707 21.293a1 1 0 0 1-1.414 0l-1.586-1.586a1 1 0 0 1 0-1.414l5.586-5.586a1 1 0 0 1 1.414 0l1.586 1.586a1 1 0 0 1 0 1.414z"}], ["path", {"d": "m18 13-1.375-6.874a1 1 0 0 0-.746-.776L3.235 2.028a1 1 0 0 0-1.207 1.207L5.35 15.879a1 1 0 0 0 .776.746L13 18"}], ["path", {"d": "m2.3 2.3 7.286 7.286"}], ["circle", {"cx": "11", "cy": "11", "r": "2"}]], "users": [["path", {"d": "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"}], ["path", {"d": "M16 3.128a4 4 0 0 1 0 7.744"}], ["path", {"d": "M22 21v-2a4 4 0 0 0-3-3.87"}], ["circle", {"cx": "9", "cy": "7", "r": "4"}]], "zap": [["path", {"d": "M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"}]], "flask-conical": [["path", {"d": "M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"}], ["path", {"d": "M6.453 15h11.094"}], ["path", {"d": "M8.5 2h7"}]], "brush-cleaning": [["path", {"d": "m16 22-1-4"}], ["path", {"d": "M19 14a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2h-3a1 1 0 0 1-1-1V4a2 2 0 0 0-4 0v5a1 1 0 0 1-1 1H6a2 2 0 0 0-2 2v1a1 1 0 0 0 1 1"}], ["path", {"d": "M19 14H5l-1.973 6.767A1 1 0 0 0 4 22h16a1 1 0 0 0 .973-1.233z"}], ["path", {"d": "m8 22 1-4"}]]};
const AREAS: [RegExp, string][] = [
  [/chofer|conductor|motoriz|mensajer|reparto|distribuci|transport|patana|delivery/i, "truck"],
  [/almac|bodega|inventario|suministro|estibador|empaque|log[ií]stic|gondoler|mercader/i, "package"],
  [/cajer|cobro|n[oó]mina|contab|contable|financ|impuesto|costos|ingresos|auditor/i, "calculator"],
  [/promotor|venta|vendedor|comercial|trade|sdr|sales|asesor/i, "megaphone"],
  [/cocin|chef|carnic|panad|delicatessen|steward|camarer|mesero|bartender/i, "chef-hat"],
  [/m[eé]dic|enfermer|farmac|salud|laboratorio|bioanal/i, "stethoscope"],
  [/desarroll|software|programad|sistemas|developer|tecnolog|intelligence|datos/i, "laptop"],
  [/seguridad|vigilan|vtp|guardia/i, "shield-check"],
  [/servicio al cliente|call center|tel[eé]fono|recepcion|representante/i, "headset"],
  [/mec[aá]nic|electric|mantenim|t[eé]cnico|molde|armador|pintura|equipos/i, "wrench"],
  [/housekeeping|houseman|camarista|pasiller|hotel/i, "bed-double"],
  [/limpieza|conserje|lavador|dom[eé]stic/i, "brush-cleaning"],
  [/maestr|profesor|docente|acad[eé]mic/i, "graduation-cap"],
  [/operario|producci[oó]n|operador|calidad|industrial|planta/i, "factory"],
  [/ingenier|arquitect|construc|agr[oó]nomo|obra/i, "hard-hat"],
  [/abogad|legal|jur[ií]dic/i, "scale"],
  [/contenido|editor|dise[ñn]|prensa|marketing|creativ/i, "pen-tool"],
  [/humana|rrhh|recursos humanos|talento|reclut/i, "users"],
];
export const iconoDe = (titulo: string) => AREAS.find(([r]) => r.test(titulo))?.[1] ?? "briefcase";
const icono = (nombre: string, tam: number, color: string, grosor = 1.4) =>
  h("svg", { width: tam, height: tam, viewBox: "0 0 24 24", fill: "none", stroke: color, "stroke-width": grosor, "stroke-linecap": "round", "stroke-linejoin": "round" },
    ...(ICONOS[nombre] ?? ICONOS["briefcase"]!).map(([t, a]) => h(t, a)));

/* ── Marca ── */
const eslabon = (tam: number, c1: string, c2: string) => h("div", { style: { width: tam, height: tam, alignItems: "center", justifyContent: "center" } },
  h("div", { style: { position: "absolute", left: 0, top: tam * 0.1, width: tam * 0.34, height: tam * 0.34, borderRadius: 999, background: c1 } }),
  h("div", { style: { position: "absolute", left: tam * 0.28, top: tam * 0.3, width: tam * 0.72, height: tam * 0.58, borderRadius: tam * 0.14, border: `${Math.round(tam * 0.12)}px solid ${c2}` } }));
const firma = (c1: string, c2: string, tam = 30) => h("div", { style: { alignItems: "center", gap: 12 } },
  marca(tam * 1.5, c1, c2),
  h("div", { style: { fontSize: tam, fontWeight: 800, letterSpacing: -0.5, fontFamily: "Figtree" } }, h("span", { style: { color: c1 } }, "Enlace"), h("span", { style: { color: c2, marginLeft: 8 } }, "Laboral")));

/* ── Utilidades de texto ── */
export const lugarCorto = (p: string) => (p.match(/\(([^)]+)\)/)?.[1] ?? p).trim();
const tamUnb = (t: string, g: number) => { const n = t.length; return n <= 12 ? g : n <= 20 ? g * 0.84 : n <= 32 ? g * 0.7 : n <= 48 ? g * 0.58 : g * 0.5; };
const titular = (t: string, tam: number, color: string, extra: Record<string, unknown> = {}) =>
  h("div", { style: { fontFamily: "Unbounded", fontSize: tam, lineHeight: 1.08, letterSpacing: -1, color, display: "block", lineClamp: 4, ...extra } }, t);
const etiqueta = (t: string, color: string, extra: Record<string, unknown> = {}) =>
  h("div", { style: { fontSize: 24, fontWeight: 800, letterSpacing: 4, color, ...extra } }, t.toUpperCase());

/* 1 · CARTEL — papel crema, ícono gigante cortado por el borde, titular grande abajo */
function cartel(d: DatosIG): Nodo {
  const ic = iconoDe(d.titulo);
  return h("div", { style: { width: W, height: H, flexDirection: "column", background: PAPEL, fontFamily: "Figtree", color: NAVY, position: "relative", overflow: "hidden" } },
    h("div", { style: { position: "absolute", right: -170, top: 150 } }, icono(ic, 700, AZUL, 1.1)),
    h("div", { style: { justifyContent: "space-between", alignItems: "center", padding: "64px 72px 0" } },
      firma(NAVY, AZUL), etiqueta(`Se busca · ${lugarCorto(d.provincia)}`, NAVY, { padding: "12px 22px", border: `3px solid ${NAVY}`, borderRadius: 999, fontSize: 22, background: PAPEL })),
    h("div", { style: { flex: 1 } }),
    h("div", { style: { flexDirection: "column", padding: "0 72px" } },
      d.empresa !== SIN ? h("div", { style: { fontSize: 34, fontWeight: 800, color: AZUL, marginBottom: 18 } }, d.empresa) : null,
      titular(d.titulo, tamUnb(d.titulo, 118), NAVY, { maxWidth: 936 }),
      h("div", { style: { fontSize: 32, fontWeight: 600, color: GRIS, marginTop: 26 } }, `${d.modalidad} · ${d.tipo}`)),
    h("div", { style: { justifyContent: "space-between", alignItems: "center", padding: "44px 72px 64px" } },
      d.conSalario
        ? h("div", { style: { flexDirection: "column", padding: "20px 32px", borderRadius: 22, background: VERDE, color: "#fff", transform: "rotate(-3deg)" } },
            h("div", { style: { fontSize: 20, fontWeight: 800, letterSpacing: 3 } }, "SALARIO"), h("div", { style: { fontSize: 50, fontWeight: 800 } }, d.salario))
        : h("div", { style: { padding: "22px 34px", borderRadius: 22, background: NAVY, color: "#fff", fontSize: 34, fontWeight: 800, transform: "rotate(-3deg)" } }, "Aplica gratis"),
      h("div", { style: { fontSize: 30, fontWeight: 800, color: NAVY } }, "enlacelaboralrd.com")));
}

/* 2 · BLOQUE — mitad de color sólido con el ícono, mitad blanca con los datos */
function bloque(d: DatosIG): Nodo {
  const ic = iconoDe(d.titulo);
  const chip = (t: string) => h("div", { style: { padding: "12px 24px", borderRadius: 999, background: HIELO, color: NAVY, fontSize: 28, fontWeight: 600 } }, t);
  return h("div", { style: { width: W, height: H, flexDirection: "column", background: "#fff", fontFamily: "Figtree", color: NAVY, overflow: "hidden" } },
    h("div", { style: { height: 680, background: AZUL, flexDirection: "column", position: "relative", overflow: "hidden" } },
      h("div", { style: { position: "absolute", right: -90, top: 170 } }, icono(ic, 500, "rgba(255,255,255,0.95)", 1.1)),
      h("div", { style: { justifyContent: "space-between", alignItems: "center", padding: "64px 72px 0" } },
        firma("#fff", CIELO), etiqueta("Nueva vacante", "#fff", { fontSize: 22 })),
      h("div", { style: { fontFamily: "Unbounded", fontSize: 128, color: "#fff", letterSpacing: -4, padding: "90px 64px 0", lineHeight: 0.95, flexDirection: "column" } },
        h("div", {}, "Se"), h("div", {}, "busca"))),
    h("div", { style: { flexDirection: "column", flex: 1, padding: "56px 72px 0" } },
      d.empresa !== SIN ? h("div", { style: { fontSize: 32, fontWeight: 800, color: AZUL, marginBottom: 14 } }, d.empresa) : null,
      titular(d.titulo, tamUnb(d.titulo, 108), NAVY, { maxWidth: 936, lineClamp: 3 }),
      h("div", { style: { gap: 12, marginTop: 30, flexWrap: "wrap" } }, chip(lugarCorto(d.provincia)), chip(d.modalidad), chip(d.tipo))),
    h("div", { style: { justifyContent: "space-between", alignItems: "center", padding: "0 72px 60px" } },
      d.conSalario ? h("div", { style: { fontSize: 48, fontWeight: 800, color: VERDE } }, d.salario) : h("div", { style: { fontSize: 32, fontWeight: 800 } }, "Aplica gratis"),
      h("div", { style: { fontSize: 28, fontWeight: 600, color: GRIS } }, "enlacelaboralrd.com")));
}

/* 3 · CLASIFICADO — como el aviso del periódico: «SE BUSCA», filas con datos y un sello */
function clasificado(d: DatosIG): Nodo {
  const fila = (k: string, v: string, color = NAVY) => h("div", { style: { alignItems: "flex-end", gap: 14, paddingBottom: 18, marginBottom: 18, borderBottom: "2px dashed rgba(10,47,92,0.28)" } },
    h("div", { style: { fontSize: 26, fontWeight: 800, letterSpacing: 3, color: GRIS, width: 230 } }, k.toUpperCase()),
    h("div", { style: { fontSize: 38, fontWeight: 800, color, display: "block", lineClamp: 1, maxWidth: 630 } }, v));
  return h("div", { style: { width: W, height: H, padding: 40, background: NAVY, fontFamily: "Figtree" } },
    h("div", { style: { flex: 1, flexDirection: "column", background: PAPEL, borderRadius: 28, padding: "56px 60px", color: NAVY, position: "relative", overflow: "hidden" } },
      h("div", { style: { justifyContent: "space-between", alignItems: "center" } }, firma(NAVY, AZUL, 28), etiqueta("Clasificado de empleo", GRIS, { fontSize: 20 })),
      h("div", { style: { fontFamily: "Unbounded", fontSize: 176, letterSpacing: -6, lineHeight: 1, marginTop: 40 } }, "SE BUSCA"),
      h("div", { style: { height: 8, background: NAVY, marginTop: 18 } }), h("div", { style: { height: 3, background: NAVY, marginTop: 6 } }),
      h("div", { style: { fontSize: d.titulo.length > 34 ? 60 : 76, fontWeight: 800, lineHeight: 1.05, marginTop: 44, display: "block", lineClamp: 3, maxWidth: 940, letterSpacing: -1.5 } }, d.titulo),
      h("div", { style: { flexDirection: "column", marginTop: 44 } },
        d.empresa !== SIN ? fila("Empresa", d.empresa) : null,
        fila("Dónde", lugarCorto(d.provincia)),
        fila("Horario", `${d.tipo} · ${d.modalidad}`),
        fila("Salario", d.conSalario ? d.salario : "Pregunta al aplicar", d.conSalario ? VERDE : GRIS)),
      h("div", { style: { flex: 1 } }),
      h("div", { style: { justifyContent: "space-between", alignItems: "flex-end" } },
        h("div", { style: { flexDirection: "column" } },
          h("div", { style: { fontSize: 26, fontWeight: 600, color: GRIS } }, "Requisitos y cómo aplicar en"),
          h("div", { style: { fontSize: 40, fontWeight: 800 } }, "enlacelaboralrd.com")),
        h("div", { style: { width: 200, height: 200, borderRadius: 999, border: `6px solid ${AZUL}`, color: AZUL, alignItems: "center", justifyContent: "center", flexDirection: "column", transform: "rotate(-12deg)" } },
          h("div", { style: { fontSize: 30, fontWeight: 800, letterSpacing: 2 } }, "APLICA"), h("div", { style: { fontSize: 44, fontWeight: 800, lineHeight: 1 } }, "GRATIS")))));
}

/* 4 · CERCA DE TI — navy, pregunta por el lugar para que la persona se reconozca */
function cerca(d: DatosIG): Nodo {
  const ic = iconoDe(d.titulo);
  const lugar = lugarCorto(d.provincia);
  return h("div", { style: { width: W, height: H, flexDirection: "column", background: NAVY, fontFamily: "Figtree", color: "#fff", position: "relative", overflow: "hidden" } },
    h("div", { style: { position: "absolute", right: 40, bottom: 270 } }, icono(ic, 420, CIELO, 1.2)),
    h("div", { style: { justifyContent: "space-between", alignItems: "center", padding: "64px 72px 0" } }, firma("#fff", CIELO), etiqueta("Empleo", CIELO, { fontSize: 22 })),
    h("div", { style: { flexDirection: "column", padding: "90px 72px 0" } },
      h("div", { style: { fontFamily: "Unbounded", fontSize: lugar.length > 14 ? 74 : 96, lineHeight: 1.05, color: ORO, letterSpacing: -2, display: "block", maxWidth: 936 } }, `¿Estás en ${lugar}?`),
      h("div", { style: { fontSize: 40, fontWeight: 600, color: "rgba(255,255,255,0.85)", marginTop: 34 } }, d.empresa !== SIN ? `${d.empresa} busca:` : "Están buscando:"),
      titular(d.titulo, tamUnb(d.titulo, 100), "#fff", { marginTop: 18, maxWidth: d.titulo.length > 20 ? 936 : 640 })),
    h("div", { style: { flex: 1 } }),
    h("div", { style: { flexDirection: "column", padding: "0 72px 64px" } },
      h("div", { style: { fontSize: 32, fontWeight: 600, color: CIELO, marginBottom: 30 } }, `${d.modalidad} · ${d.tipo}`),
      h("div", { style: { alignItems: "center", justifyContent: "space-between", padding: "30px 38px", borderRadius: 26, background: "#fff", color: NAVY } },
        d.conSalario
          ? h("div", { style: { flexDirection: "column" } }, h("div", { style: { fontSize: 20, fontWeight: 800, letterSpacing: 3, color: VERDE } }, "SALARIO"), h("div", { style: { fontSize: 48, fontWeight: 800, color: VERDE } }, d.salario))
          : h("div", { style: { fontSize: 36, fontWeight: 800 } }, "Aplica gratis"),
        h("div", { style: { fontSize: 30, fontWeight: 800, color: AZUL } }, "enlacelaboralrd.com »"))));
}

const ESTILOS = [cartel, bloque, clasificado, cerca];
export const NOMBRES_ESTILOS = ["Cartel", "Bloque", "Clasificado", "Cerca de ti"];

/* PORTADA — color distinto cada día, lista de puestos como afiche */
const FONDOS: [string, string, string][] = [[PAPEL, NAVY, AZUL], [AZUL, "#fff", ORO], [HIELO, NAVY, AZUL], [NAVY, "#fff", ORO], [ORO, NAVY, NAVY]];
function portada(lista: ResumenIG[], fecha: string, dia: number): Nodo {
  const [fondo, tinta, acento] = FONDOS[dia % FONDOS.length]!;
  const claro = tinta === "#fff";
  return h("div", { style: { width: W, height: H, flexDirection: "column", background: fondo, fontFamily: "Figtree", color: tinta, padding: "64px 72px" } },
    h("div", { style: { justifyContent: "space-between", alignItems: "center" } }, firma(tinta, claro ? CIELO : AZUL), etiqueta(fecha, tinta, { fontSize: 20, letterSpacing: 3 })),
    h("div", { style: { fontFamily: "Unbounded", fontSize: 128, lineHeight: 1, letterSpacing: -5, marginTop: 80 } }, "Hoy"),
    h("div", { style: { fontFamily: "Unbounded", fontSize: 128, lineHeight: 1, letterSpacing: -5, color: acento } }, "buscan:"),
    h("div", { style: { flexDirection: "column", marginTop: 50, gap: 22 } },
      ...lista.slice(0, 5).map((v) => h("div", { style: { alignItems: "center", gap: 22 } },
        h("div", { style: { width: 64, height: 64, borderRadius: 18, background: claro ? "rgba(255,255,255,0.14)" : "#fff", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, icono(iconoDe(v.titulo), 38, claro ? "#fff" : NAVY, 1.8)),
        h("div", { style: { flexDirection: "column", flex: 1 } },
          h("div", { style: { fontSize: 40, fontWeight: 800, display: "block", lineClamp: 1, maxWidth: 820, letterSpacing: -0.5 } }, v.titulo),
          h("div", { style: { fontSize: 26, fontWeight: 600, opacity: 0.75, display: "block", lineClamp: 1, maxWidth: 820 } }, [v.empresa !== SIN ? v.empresa : "", lugarCorto(v.provincia), v.salario].filter(Boolean).join(" · ")))))),
    h("div", { style: { flex: 1 } }),
    h("div", { style: { justifyContent: "space-between", alignItems: "center" } },
      h("div", { style: { fontSize: 32, fontWeight: 800 } }, "Desliza »"),
      h("div", { style: { fontSize: 24, fontWeight: 800, padding: "14px 22px", borderRadius: 14, background: claro ? "rgba(255,255,255,0.14)" : "rgba(10,47,92,0.08)" } }, "Nadie serio cobra por contratarte")));
}

/* ── Render ── */
let fuentes: { name: string; data: ArrayBuffer; weight: 600 | 700 | 800; style: "normal" }[] | null = null;
let wasm: Promise<void> | null = null;
async function preparar(origen: string) {
  if (!fuentes) {
    const cargar = async (f: string) => { const r = await fetch(`${origen}/og/${f}`); if (!r.ok) throw new Error(`fuente ${f}`); return r.arrayBuffer(); };
    fuentes = [
      { name: "Figtree", data: await cargar("figtree-600.woff"), weight: 600, style: "normal" },
      { name: "Figtree", data: await cargar("figtree-800.woff"), weight: 800, style: "normal" },
      { name: "Unbounded", data: await cargar("unbounded-700.woff"), weight: 700, style: "normal" },
    ];
  }
  if (!wasm) wasm = fetch(`${origen}/og/resvg.wasm`).then((r) => r.arrayBuffer()).then((b) => initWasm(b));
  await wasm;
}
async function render(nodo: Nodo, origen: string) {
  await preparar(origen);
  const svg = await satori(nodo as never, { width: W, height: H, fonts: fuentes! });
  return new Resvg(svg, { fitTo: { mode: "width", value: W } }).render().asPng();
}
/** posicion = lugar en el carrusel; dia = número del día (cambia el punto de partida para que no repita igual) */
export const vacanteIG2 = (d: DatosIG, posicion: number, dia: number, origen: string) => render(ESTILOS[(posicion + dia) % ESTILOS.length]!(d), origen);
export const vacanteIGEstilo = (d: DatosIG, estilo: number, origen: string) => render(ESTILOS[estilo % ESTILOS.length]!(d), origen);
export const portadaIG2 = (lista: ResumenIG[], fecha: string, dia: number, origen: string) => render(portada(lista, fecha, dia), origen);
