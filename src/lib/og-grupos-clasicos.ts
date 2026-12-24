import { nombreCorto, tituloLanding, type Landing } from "./empleos";
import { iconoBusqueda, piezaGrupo, trazosDe } from "./grupos";
import type { TrazosIcono } from "./iconos-grupos";
import { h, type Nodo } from "./og";
import { AZUL, AZUL_E, CIELO, div, encajar, F, logo, NAVY, NOCHE, ORO, pildora, titular, U } from "./og-paginas";

/**
 * Los modelos de grupos y provincias anteriores al 24 dic 2026. Kim pidió conservarlos junto a los nuevos (og-grupos.ts):
 * en Admin → Compartir por grupos salen como «Anteriores». 5 diagonal · 6 ola blanca · 7 azul · 8 amarillo · 9 provincias.
 */
/* ───────── F · Provincia (y puesto + provincia) ───────── */
const PROVINCIAS_FONDO = ["SANTIAGO · SANTO DOMINGO · LA VEGA", "PUNTA CANA · SAN PEDRO · MOCA · BANÍ", "PUERTO PLATA · LA ROMANA · HIGÜEY", "SAN CRISTÓBAL · AZUA · BONAO · NAGUA", "SAN FRANCISCO · MAO · BARAHONA", "SANTIAGO · SANTO DOMINGO · LA VEGA"];
const SANGRIA = [0, -260, -80, -340, -150, -300];

function provincia(linea1: string, linea2: string, apoyo: string): Nodo {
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

/* ───────── Grupos para compartir (22 dic 2026) ─────────
 * Un oficio, área u oportunidad, con su ícono. Cuatro diseños para que el canal no repita siempre la misma imagen:
 * 1 diagonal (la K del 7 dic, ahora con ícono) · 2 ola blanca · 3 azul · 4 amarillo. Los colores y la ola son de la línea aprobada en Instagram.
 */
const icono = (t: TrazosIcono, tam: number, color: string, grosor = 1.7) =>
  h("svg", { width: tam, height: tam, viewBox: "0 0 24 24", fill: "none", stroke: color, "stroke-width": grosor, "stroke-linecap": "round", "stroke-linejoin": "round" }, ...t.map(([e, a]) => h(e, a)));
type Pieza = { linea1: string; linea2: string; trazos: TrazosIcono };
const dosLineas = (p: Pieza, ancho: number, c1: string, c2: string, max = 82) => {
  // Oficio + provincia: las dos partes pueden ser largas, así que cada una se reparte en hasta 2 o 3 líneas.
  if (p.linea2.startsWith("en ")) {
    const a = encajar(p.linea1, ancho, 74, 38, 3), b = encajar(p.linea2, ancho, 66, 38, 2);
    return div({ flexDirection: "column", gap: 10 }, titular(a, c1, p.linea1, { letterSpacing: -3, maxWidth: ancho }), titular(Math.min(a, b), c2, p.linea2, { letterSpacing: -2, maxWidth: ancho }));
  }
  const t = encajar(p.linea2, ancho, max, 40, 3), t1 = Math.min(t, encajar(p.linea1, ancho, max, 40, 1));
  return div({ flexDirection: "column", gap: 4 }, titular(t1, c1, p.linea1, { letterSpacing: -3 }), titular(t, c2, p.linea2, { letterSpacing: -3, maxWidth: ancho }));
};
const lienzo = (fondo: string, color: string, ...c: unknown[]) => div({ width: 1200, height: 630, position: "relative", overflow: "hidden", background: fondo, color, fontFamily: F }, ...c);
const capa = (...c: unknown[]) => div({ position: "absolute", left: 0, top: 0 }, h("svg", { width: 1200, height: 630, viewBox: "0 0 1200 630" }, ...c));
const columna = (ancho: number, ...c: unknown[]) => div({ position: "absolute", left: 64, top: 56, bottom: 52, width: ancho, flexDirection: "column", justifyContent: "space-between" }, ...c);
const web = (color?: string) => div({ fontSize: 24, fontWeight: 800, ...(color ? { color } : {}) }, "enlacelaboralrd.com");

const grupoDiagonal = (p: Pieza): Nodo => lienzo(NOCHE, "#fff",
  capa(h("polygon", { points: "768,0 1200,0 1200,630 552,630", fill: AZUL }), h("polygon", { points: "749,0 768,0 552,630 533,630", fill: ORO })),
  div({ position: "absolute", left: 776, top: 172 }, icono(p.trazos, 360, "#ffffff", 1.6)),
  columna(560, logo(27), dosLineas(p, 540, "#fff", ORO, 76), web()),
  div({ position: "absolute", right: 48, top: 52, padding: "12px 22px", borderRadius: 999, background: NOCHE, fontSize: 22, fontWeight: 800 }, "Aplica gratis en 1 minuto"));

const grupoOla = (p: Pieza): Nodo => lienzo("#ffffff", NAVY,
  capa(h("path", { d: "M815 0 C 690 150, 900 300, 770 470 C 730 525, 725 580, 745 630 L1200 630 L1200 0 Z", fill: ORO }),
    h("path", { d: "M845 0 C 720 150, 930 300, 800 470 C 760 525, 755 580, 775 630 L1200 630 L1200 0 Z", fill: NAVY })),
  div({ position: "absolute", left: 878, top: 188, width: 254, height: 254, borderRadius: 999, border: `10px solid ${ORO}`, alignItems: "center", justifyContent: "center" }, icono(p.trazos, 142, "#ffffff", 1.8)),
  columna(690, logo(29, NAVY, AZUL), dosLineas(p, 640, NAVY, AZUL), div({ alignItems: "center", gap: 20 }, pildora("Aplica gratis", ORO, NAVY), web(NAVY))));

const grupoAzul = (p: Pieza): Nodo => lienzo(AZUL_E, "#fff",
  div({ position: "absolute", left: 700, top: -70, opacity: 0.16 }, icono(p.trazos, 760, "#ffffff", 1.2)),
  div({ position: "absolute", right: 74, top: 158, width: 314, height: 314, borderRadius: 78, background: "#ffffff", transform: "rotate(7deg)", boxShadow: `16px 18px 0 ${NAVY}`, alignItems: "center", justifyContent: "center" }, icono(p.trazos, 188, AZUL_E, 1.9)),
  columna(690, logo(29, "#fff", "#fff"), dosLineas(p, 660, "#fff", ORO), div({ alignItems: "center", gap: 20 }, pildora("Aplica gratis, sin cuenta", "#fff", AZUL_E), web())));

const grupoOro = (p: Pieza): Nodo => lienzo(ORO, NOCHE,
  div({ position: "absolute", left: 742, top: 24, width: 640, height: 640, borderRadius: 9999, background: NOCHE }),
  div({ position: "absolute", left: 838, top: 178 }, icono(p.trazos, 290, ORO, 1.7)),
  columna(660, logo(29, NOCHE, AZUL_E), dosLineas(p, 640, NOCHE, NOCHE), div({ alignItems: "center", gap: 20 }, pildora("Mira las vacantes", NOCHE, "#fff"), web())));

const GRUPO = { 5: grupoDiagonal, 6: grupoOla, 7: grupoAzul, 8: grupoOro };
type Clasico = keyof typeof GRUPO;

/** Página /empleos/<slug> con uno de los modelos anteriores. Las provincias solo tienen el suyo. */
export function clasico(l: Landing, diseno: number): Nodo {
  const donde = l.tipo === "provincia" ? nombreCorto(l.nombre) : l.tipo === "combo" ? nombreCorto(l.provincia.nombre) : "";
  if (l.tipo === "provincia") return l.nombre === "Remoto desde RD" ? provincia("Empleos", "remotos desde RD", "Vacantes para trabajar desde casa, con información clara.") : provincia("Empleos en", donde, `Vacantes disponibles en ${donde}, con información clara.`);
  if (l.tipo === "combo" && diseno === 9) return provincia(tituloLanding(l.base), `en ${donde}`, `Vacantes disponibles en ${donde}, con información clara.`);
  return (GRUPO[diseno as Clasico] ?? grupoDiagonal)(piezaGrupo(l));
}
/** Lo que alguien buscó en el listado, con uno de los modelos anteriores. */
export function clasicoBusqueda(q: string, prov: Landing | undefined, diseno: number): Nodo {
  if (prov) { const donde = nombreCorto(prov.nombre); return provincia(`Vacantes: ${q}`, `en ${donde}`, `Vacantes disponibles en ${donde}, con información clara.`); }
  return (GRUPO[diseno as Clasico] ?? grupoDiagonal)({ linea1: "Vacantes de", linea2: q, trazos: trazosDe(iconoBusqueda(q)) });
}
