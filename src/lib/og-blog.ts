import { ILUSTRACIONES } from "./blog-dibujos";
import type { Nodo } from "./og";
import { SOL } from "./og-objetos";
import { bloque, div, lienzo, logo, S, svg } from "./og-vacante";

/** Portada de revista de un artículo de «Entre líneas» (1200×630). 24 dic 2026. */
const TINTA = "#1b0b33", CLAROS = new Set(["#cc9cff", "#ffc83d"]);
export function articulo(d: { titulo: string; tema: string; autor: string; minutos: number; dibujo: string }): Nodo {
  const o = ILUSTRACIONES[d.dibujo] ?? ILUSTRACIONES["reclutamiento"]!, claro = CLAROS.has(o.fondo), tinta = claro ? TINTA : "#ffffff", acento = claro ? "#6d1fc4" : o.fondo === "#ff6b5e" ? TINTA : SOL;
  const raya = () => div({ width: 540, height: 5, background: tinta });
  return lienzo(o.fondo,
    div({ position: "absolute", left: 586, top: 0 }, svg(614, 604, o.dibujo, "0 0 640 630")),
    div({ position: "absolute", left: 50, top: 34, bottom: 40, width: 560, flexDirection: "column", justifyContent: "space-between" },
      div({ flexDirection: "column", gap: 12 },
        div({ fontFamily: S, fontWeight: 900, fontSize: 132, lineHeight: 0.84, letterSpacing: -2.4, color: tinta, whiteSpace: "nowrap" }, "Entre líneas"), raya(),
        div({ width: 540, justifyContent: "space-between", fontSize: 23, fontWeight: 800, color: tinta }, div({}, d.tema), div({}, d.minutos ? `${d.minutos} min` : "Blog"))),
      bloque(d.titulo, 548, 284, 104, acento, 0.92),
      div({ width: 540, justifyContent: "space-between", alignItems: "center" }, div({ fontSize: 24, fontWeight: 800, color: tinta }, d.autor), logo(23, tinta, tinta))));
}
/** La del blog completo (/blog). */
export const portadaBlog = () => articulo({ titulo: "El empleo en RD, explicado por una reclutadora", tema: "Reclutamiento, derechos y mente", autor: "Kimberly Contreras", minutos: 0, dibujo: "reclutamiento" });
