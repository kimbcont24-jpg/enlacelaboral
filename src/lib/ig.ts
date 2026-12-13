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

const NAVY = "#0a2f5c", AZUL = "#1d6ff2", CIELO = "#8ec1ff", HIELO = "#f3f7fd", VERDE = "#0f7a43", GRIS = "#5b6678";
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
/* ── Utilidades de texto ── */
export const lugarCorto = (p: string) => (p.match(/\(([^)]+)\)/)?.[1] ?? p).trim();
/* ───────── Rediseño 12 dic 2026 · un solo sistema con tres estilos que se alternan ─────────
 * Pedido de Kim: más variedad y dinamismo, siempre con los colores de la marca (navy, azul, amarillo, cielo).
 * AFICHE (bloque sólido azul o amarillo, letras gigantes, sello de salario) · NOCHE (navy con brillos y tarjetas
 * suaves) · RECORTE (blanco con franja de color). Dentro de cada carrusel rotan 5 variantes para que la
 * cuadrícula se mueva, y la portada cambia de estilo cada día.
 */
const SOL = "#ffc83d", NOCHE = "linear-gradient(165deg, #12407e 0%, #0a2f5c 55%, #061d3c 100%)";
const U9 = { fontFamily: "Unbounded", fontWeight: 900 } as const;
const caja = (style: Record<string, unknown>, ...c: unknown[]) => h("div", { style }, ...c);
const tamT = (t: string, base: number) => { const n = t.length; return n <= 14 ? base : n <= 24 ? base * 0.86 : n <= 36 ? base * 0.74 : n <= 52 ? base * 0.62 : base * 0.52; };
const pin = (tam: number, color: string) => h("svg", { width: tam, height: tam, viewBox: "0 0 24 24", fill: "none", stroke: color, "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" },
  h("path", { d: "M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" }), h("circle", { cx: "12", cy: "10", r: "3" }));
const pie = (tinta: string, c2: string, izq = 72) => caja({ position: "absolute", left: izq, right: 72, bottom: 56, alignItems: "center", justifyContent: "space-between" },
  caja({ alignItems: "center", gap: 14 }, marca(44, tinta, c2), caja({ fontSize: 28, fontWeight: 800, color: tinta }, "enlacelaboralrd.com")),
  caja({ fontSize: 24, fontWeight: 600, color: tinta, opacity: 0.75 }, "@enlacelaboralrd"));
const quien = (d: DatosIG) => d.empresa !== SIN ? d.empresa : "Empresa en RD";
const tamSal = (s: string, extra = 0) => s.length <= 12 ? 48 + extra : s.length <= 16 ? 38 : 30;

/* 1 · AFICHE SOL — amarillo, titular gigante navy, sello de salario girado */
function aficheSol(d: DatosIG): Nodo {
  return caja({ width: W, height: H, flexDirection: "column", background: SOL, color: NAVY, fontFamily: "Figtree", position: "relative", overflow: "hidden", padding: "88px 72px 560px", justifyContent: "center" },
    caja({ alignItems: "center", gap: 22 }, caja({ width: 100, height: 100, borderRadius: 999, background: NAVY, alignItems: "center", justifyContent: "center", flexShrink: 0 }, icono(iconoDe(d.titulo), 56, SOL, 1.8)),
      caja({ fontSize: 36, fontWeight: 800, display: "block", lineClamp: 1, maxWidth: 800 }, `${quien(d)} busca`)),
    caja({ ...U9, fontSize: tamT(d.titulo, 112), lineHeight: 1.0, letterSpacing: -4, marginTop: 46, display: "block", lineClamp: 4, maxWidth: 936 }, d.titulo),
    caja({ flexDirection: "column", gap: 10, marginTop: 40, fontSize: 38, fontWeight: 800 },
      caja({ alignItems: "center", gap: 12 }, pin(40, NAVY), lugarCorto(d.provincia)), caja({ paddingLeft: 52 }, `${d.modalidad}, ${d.tipo.toLowerCase()}`)),
    d.conSalario
      ? caja({ position: "absolute", right: 60, bottom: 170, width: 360, height: 360, borderRadius: 999, background: NAVY, color: "#fff", flexDirection: "column", alignItems: "center", justifyContent: "center", transform: "rotate(-8deg)", padding: "0 30px" },
          caja({ fontSize: 30, fontWeight: 800, color: SOL }, "Salario"), caja({ ...U9, fontSize: tamSal(d.salario), letterSpacing: -1.5, textAlign: "center", display: "block" }, d.salario))
      : caja({ position: "absolute", right: 60, bottom: 190, padding: "26px 36px", borderRadius: 12, background: NAVY, color: "#fff", fontSize: 38, fontWeight: 800, transform: "rotate(-5deg)" }, "Aplica gratis"),
    pie(NAVY, AZUL));
}

/* 2 · AFICHE AZUL — azul eléctrico, ícono gigante cortado, salario en tarjeta amarilla */
function aficheAzul(d: DatosIG): Nodo {
  return caja({ width: W, height: H, flexDirection: "column", background: AZUL, color: "#fff", fontFamily: "Figtree", position: "relative", overflow: "hidden", padding: "88px 72px 340px", justifyContent: "center" },
    caja({ position: "absolute", right: -170, top: -120, opacity: 0.18 }, icono(iconoDe(d.titulo), 680, "#fff", 1.1)),
    caja({ alignSelf: "flex-start", fontSize: 32, fontWeight: 800, color: NAVY, background: SOL, padding: "14px 28px", borderRadius: 10 }, "Se busca"),
    caja({ ...U9, fontSize: tamT(d.titulo, 112), lineHeight: 1.0, letterSpacing: -4, marginTop: 44, display: "block", lineClamp: 4, maxWidth: 936 }, d.titulo),
    caja({ fontSize: 40, fontWeight: 800, marginTop: 36, color: SOL, display: "block", lineClamp: 1, maxWidth: 936 }, quien(d)),
    caja({ alignItems: "center", gap: 12, fontSize: 34, fontWeight: 600, marginTop: 16 }, pin(36, "#fff"), `${lugarCorto(d.provincia)}, ${d.modalidad.toLowerCase()}`),
    caja({ position: "absolute", left: 72, right: 72, bottom: 160, alignItems: "center", justifyContent: "space-between", padding: "32px 40px", borderRadius: 14, background: "#fff", color: NAVY },
      d.conSalario
        ? caja({ flexDirection: "column" }, caja({ fontSize: 26, fontWeight: 800, color: VERDE }, "Salario"), caja({ ...U9, fontSize: tamSal(d.salario, 8), color: VERDE, letterSpacing: -2 }, d.salario))
        : caja({ flexDirection: "column" }, caja({ fontSize: 26, fontWeight: 800, color: AZUL }, "Requisitos completos en"), caja({ fontSize: 40, fontWeight: 800 }, "enlacelaboralrd.com")),
      caja({ fontSize: 30, fontWeight: 800, color: "#fff", background: NAVY, padding: "18px 28px", borderRadius: 10 }, "Link en la bio")),
    pie("#fff", SOL));
}

/* 3 · NOCHE — navy con brillos, ícono en baldosa cielo, chips y salario en píldora amarilla */
function noche(d: DatosIG): Nodo {
  const chip = (t: string) => caja({ fontSize: 30, fontWeight: 800, padding: "14px 26px", borderRadius: 999, border: "2px solid rgba(142,193,255,0.55)" }, t);
  return caja({ width: W, height: H, flexDirection: "column", background: NOCHE, color: "#fff", fontFamily: "Figtree", position: "relative", overflow: "hidden", padding: "96px 76px 150px", justifyContent: "center" },
    caja({ position: "absolute", right: -260, top: -240, width: 780, height: 780, borderRadius: 999, background: "radial-gradient(circle, rgba(29,111,242,0.6) 0%, rgba(29,111,242,0) 70%)" }),
    caja({ position: "absolute", left: -320, bottom: -320, width: 780, height: 780, borderRadius: 999, background: "radial-gradient(circle, rgba(255,200,61,0.22) 0%, rgba(255,200,61,0) 70%)" }),
    caja({ width: 150, height: 150, borderRadius: 44, background: CIELO, alignItems: "center", justifyContent: "center" }, icono(iconoDe(d.titulo), 88, NAVY, 1.6)),
    caja({ fontSize: 38, fontWeight: 800, color: CIELO, marginTop: 50, display: "block", lineClamp: 1, maxWidth: 928 }, `${quien(d)} está contratando`),
    caja({ ...U9, fontSize: tamT(d.titulo, 100), lineHeight: 1.04, letterSpacing: -3.5, marginTop: 18, display: "block", lineClamp: 4, maxWidth: 928 }, d.titulo),
    caja({ gap: 12, marginTop: 40, flexWrap: "wrap", maxWidth: 928 }, chip(lugarCorto(d.provincia)), chip(d.modalidad), chip(d.tipo)),
    caja({ marginTop: 52, alignSelf: "flex-start", flexDirection: "column", padding: "28px 42px", borderRadius: 36, background: SOL, color: NAVY },
      d.conSalario ? caja({ ...U9, fontSize: tamSal(d.salario, 14), letterSpacing: -2 }, d.salario) : caja({ ...U9, fontSize: 52, letterSpacing: -2 }, "Aplica gratis"),
      caja({ fontSize: 28, fontWeight: 800, marginTop: 6 }, d.conSalario ? "Salario publicado, aplica gratis" : "Link en la bio")),
    pie("#fff", CIELO, 76));
}

/* 4 · RECORTE — blanco limpio con franja azul, datos ordenados y ícono de fondo */
function recorte(d: DatosIG): Nodo {
  const dato = (k: string, v: string) => caja({ gap: 24, fontSize: 34, alignItems: "flex-start" }, caja({ width: 170, fontWeight: 600, color: GRIS, flexShrink: 0 }, k), caja({ fontWeight: 800, display: "block", maxWidth: 680 }, v));
  return caja({ width: W, height: H, flexDirection: "column", background: "#fff", color: NAVY, fontFamily: "Figtree", position: "relative", overflow: "hidden", padding: "96px 80px 340px 112px", justifyContent: "center" },
    caja({ position: "absolute", left: 0, top: 0, bottom: 0, width: 30, background: AZUL }),
    caja({ position: "absolute", right: -150, bottom: 110, opacity: 0.08 }, icono(iconoDe(d.titulo), 600, AZUL, 1.2)),
    caja({ fontSize: 34, fontWeight: 800, color: AZUL }, "Vacante nueva"),
    caja({ ...U9, fontSize: tamT(d.titulo, 104), lineHeight: 1.02, letterSpacing: -4, marginTop: 24, display: "block", lineClamp: 4, maxWidth: 888 }, d.titulo),
    caja({ fontSize: 40, fontWeight: 800, marginTop: 30, display: "block", lineClamp: 1, maxWidth: 888 }, quien(d)),
    caja({ flexDirection: "column", marginTop: 46, gap: 18 }, dato("Dónde", lugarCorto(d.provincia)), dato("Horario", `${d.tipo}, ${d.modalidad.toLowerCase()}`)),
    caja({ position: "absolute", left: 112, right: 80, bottom: 160, alignItems: "center", justifyContent: "space-between", padding: "32px 40px", borderRadius: 24, background: d.conSalario ? "#e7f6ee" : HIELO },
      d.conSalario
        ? caja({ flexDirection: "column" }, caja({ fontSize: 28, fontWeight: 600, color: VERDE }, "Salario"), caja({ ...U9, fontSize: tamSal(d.salario, 10), letterSpacing: -2, color: VERDE }, d.salario))
        : caja({ fontSize: 36, fontWeight: 800 }, "Requisitos en la web"),
      caja({ fontSize: 30, fontWeight: 800, color: "#fff", background: NAVY, padding: "18px 28px", borderRadius: 14 }, "Aplica gratis")),
    pie(NAVY, AZUL, 112));
}

/* 5 · CERCA DE TI — navy sólido, la pregunta por el lugar en amarillo para que la persona se reconozca */
function cerca(d: DatosIG): Nodo {
  const lugar = lugarCorto(d.provincia);
  return caja({ width: W, height: H, flexDirection: "column", background: NAVY, color: "#fff", fontFamily: "Figtree", position: "relative", overflow: "hidden", padding: "96px 72px 340px", justifyContent: "center" },
    caja({ position: "absolute", right: -60, top: 60 }, pin(420, "rgba(142,193,255,0.16)")),
    caja({ ...U9, fontSize: lugar.length > 16 ? 76 : 104, lineHeight: 1.0, letterSpacing: -4, color: SOL, display: "block", maxWidth: 936 }, `¿Estás en ${lugar}?`),
    caja({ fontSize: 40, fontWeight: 600, color: CIELO, marginTop: 44, display: "block", lineClamp: 1, maxWidth: 936 }, `${quien(d)} busca`),
    caja({ ...U9, fontSize: tamT(d.titulo, 88), lineHeight: 1.05, letterSpacing: -3, marginTop: 16, display: "block", lineClamp: 4, maxWidth: 936 }, d.titulo),
    caja({ fontSize: 34, fontWeight: 600, marginTop: 30, color: "rgba(255,255,255,0.85)" }, `${d.modalidad}, ${d.tipo.toLowerCase()}`),
    caja({ position: "absolute", left: 72, right: 72, bottom: 160, alignItems: "center", justifyContent: "space-between", padding: "30px 40px", borderRadius: 14, background: "#fff", color: NAVY },
      d.conSalario
        ? caja({ flexDirection: "column" }, caja({ fontSize: 26, fontWeight: 800, color: VERDE }, "Salario"), caja({ ...U9, fontSize: tamSal(d.salario, 6), letterSpacing: -2, color: VERDE }, d.salario))
        : caja({ fontSize: 38, fontWeight: 800 }, "Aplica gratis"),
      caja({ fontSize: 30, fontWeight: 800, color: AZUL }, "Link en la bio")),
    pie("#fff", SOL));
}

const ESTILOS = [aficheSol, noche, recorte, aficheAzul, cerca];
export const NOMBRES_ESTILOS = ["Afiche sol", "Noche", "Recorte", "Afiche azul", "Cerca de ti"];

/* PORTADA — cambia de estilo cada día: afiche azul, noche o recorte */
function portada(lista: ResumenIG[], fecha: string, dia: number): Nodo {
  const n = Math.min(lista.length, 5);
  const sub = (v: ResumenIG) => [v.empresa !== SIN ? v.empresa : "", lugarCorto(v.provincia)].filter(Boolean).join(", ");
  const filas = (borde: string, tinta2: string, sal: string) => lista.slice(0, 5).map((v, i) => caja({ alignItems: "center", justifyContent: "space-between", padding: "22px 0", borderTop: i ? `3px solid ${borde}` : "0px solid transparent", gap: 20 },
    caja({ flexDirection: "column", flex: 1 }, caja({ fontSize: 32, fontWeight: 800, lineHeight: 1.15, display: "block", lineClamp: 1, maxWidth: 680 }, v.titulo), caja({ fontSize: 24, fontWeight: 600, color: tinta2, marginTop: 4, display: "block", lineClamp: 1, maxWidth: 680 }, sub(v))),
    v.salario ? caja({ fontSize: 30, fontWeight: 800, color: sal, flexShrink: 0 }, v.salario) : null));
  const aviso = (bg: string, tinta: string) => caja({ alignSelf: "flex-start", marginTop: 30, fontSize: 26, fontWeight: 800, padding: "14px 24px", borderRadius: 10, background: bg, color: tinta }, "Ninguna empresa seria cobra por contratarte");
  const estilo = dia % 3;
  if (estilo === 0) // AFICHE AZUL
    return caja({ width: W, height: H, flexDirection: "column", background: AZUL, color: "#fff", fontFamily: "Figtree", position: "relative", padding: "80px 72px 0" },
      caja({ alignItems: "flex-end", gap: 30 }, caja({ ...U9, fontSize: 230, lineHeight: 0.8, letterSpacing: -10, color: SOL }, String(n)), caja({ fontSize: 30, fontWeight: 800, paddingBottom: 14, opacity: 0.9 }, fecha)),
      caja({ ...U9, fontSize: 80, lineHeight: 0.98, letterSpacing: -3.5, marginTop: 20 }, n === 1 ? "vacante nueva hoy" : "vacantes nuevas hoy"),
      caja({ flexDirection: "column", marginTop: 36, background: "#fff", color: NAVY, borderRadius: 10, padding: "8px 40px" }, ...filas("#e3ecfb", GRIS, VERDE)),
      aviso(SOL, NAVY), pie("#fff", SOL));
  if (estilo === 1) // NOCHE
    return caja({ width: W, height: H, flexDirection: "column", background: NOCHE, color: "#fff", fontFamily: "Figtree", position: "relative", overflow: "hidden", padding: "92px 76px 0" },
      caja({ position: "absolute", right: -260, top: -240, width: 780, height: 780, borderRadius: 999, background: "radial-gradient(circle, rgba(29,111,242,0.6) 0%, rgba(29,111,242,0) 70%)" }),
      caja({ fontSize: 34, fontWeight: 800, color: SOL }, fecha),
      caja({ ...U9, fontSize: 100, lineHeight: 1.0, letterSpacing: -4, marginTop: 18, display: "block" }, `${n} ${n === 1 ? "vacante nueva" : "vacantes nuevas"} para ti`),
      caja({ flexDirection: "column", gap: 14, marginTop: 50 }, ...lista.slice(0, 5).map((v) => caja({ alignItems: "center", gap: 20, padding: "20px 28px", borderRadius: 26, background: "rgba(255,255,255,0.08)", border: "2px solid rgba(142,193,255,0.25)" },
        caja({ width: 58, height: 58, borderRadius: 16, background: CIELO, alignItems: "center", justifyContent: "center", flexShrink: 0 }, icono(iconoDe(v.titulo), 34, NAVY, 1.8)),
        caja({ flexDirection: "column", flex: 1 }, caja({ fontSize: 30, fontWeight: 800, display: "block", lineClamp: 1, maxWidth: 560 }, v.titulo), caja({ fontSize: 22, fontWeight: 600, color: CIELO, display: "block", lineClamp: 1, maxWidth: 560 }, sub(v))),
        v.salario ? caja({ fontSize: 26, fontWeight: 800, color: NAVY, background: SOL, padding: "8px 18px", borderRadius: 999, flexShrink: 0 }, v.salario) : null))),
      aviso("rgba(255,255,255,0.12)", "#fff"), pie("#fff", CIELO, 76));
  return caja({ width: W, height: H, flexDirection: "column", background: "#fff", color: NAVY, fontFamily: "Figtree", position: "relative", overflow: "hidden", padding: "86px 80px 0 112px" }, // RECORTE
    caja({ position: "absolute", left: 0, top: 0, bottom: 0, width: 30, background: SOL }),
    caja({ alignItems: "center", gap: 36 }, caja({ ...U9, fontSize: 220, lineHeight: 1, letterSpacing: -8, color: AZUL }, String(n)),
      caja({ flexDirection: "column", ...U9, fontSize: 58, lineHeight: 1.05, letterSpacing: -2 }, caja({}, n === 1 ? "vacante nueva" : "vacantes nuevas"), caja({}, "hoy en RD"))),
    caja({ fontSize: 28, fontWeight: 600, color: GRIS, marginTop: 6 }, fecha),
    caja({ flexDirection: "column", marginTop: 40 }, ...filas("#eef2f7", GRIS, VERDE)),
    aviso("#fff4d1", NAVY), pie(NAVY, AZUL, 112));
}

/* ── Render ── */
let fuentes: { name: string; data: ArrayBuffer; weight: 600 | 700 | 800 | 900; style: "normal" }[] | null = null;
let wasm: Promise<void> | null = null;
async function preparar(origen: string) {
  if (!fuentes) {
    const cargar = async (f: string) => { const r = await fetch(`${origen}/og/${f}`); if (!r.ok) throw new Error(`fuente ${f}`); return r.arrayBuffer(); };
    fuentes = [
      { name: "Figtree", data: await cargar("figtree-600.woff"), weight: 600, style: "normal" },
      { name: "Figtree", data: await cargar("figtree-800.woff"), weight: 800, style: "normal" },
      { name: "Unbounded", data: await cargar("unbounded-700.woff"), weight: 700, style: "normal" },
      { name: "Unbounded", data: await cargar("unbounded-900.woff"), weight: 900, style: "normal" },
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
