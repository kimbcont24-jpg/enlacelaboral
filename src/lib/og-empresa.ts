import { monograma } from "./monograma";
import { h, type Nodo } from "./og";
import type { LogoListo } from "./og-logo";
import { AZUL, AZUL2, BLANCO, CIELO, HIELO, NAVY, NOCHE, SOL, SOL2 } from "./og-objetos";
import { anchoDe, bloque, div, elegir, lienzo, logo, oscuro, placa, S, semilla, svg, tintaDe } from "./og-vacante";

/** Imagen de una empresa (1200×630): su letrero colgado, con su logo o sus siglas, y cuántas vacantes tiene. 24 dic 2026. */
export type DatosEmpresa = { nombre: string; slug: string; total: number; logo: LogoListo | null };
const LADO = 430;

export function empresa(d: DatosEmpresa): Nodo {
  const n = semilla(d.slug), [bg, letrero, tinta] = elegir([[SOL, NAVY, BLANCO], [AZUL, SOL, NOCHE], [NAVY, AZUL, BLANCO], [CIELO, NAVY, SOL], [HIELO, AZUL, BLANCO], [AZUL, NAVY, SOL]], n >>> 6) as [string, string, string];
  const t = tintaDe(bg), resalta = oscuro(bg) ? SOL : AZUL2, hay = d.total > 0, siglas = monograma(d.nombre), tam = Math.min(300, Math.floor(330 / anchoDe(siglas)));
  const cifra = d.total.toLocaleString("en-US"), vac = d.total === 1 ? "vacante abierta" : "vacantes abiertas";
  // Barra, cadenas y tornillos del letrero.
  const herraje = `<rect x="560" y="40" width="660" height="20" fill="${NOCHE}"/>` + [752, 1048].map((x) => `<g fill="none" stroke="${oscuro(bg) ? CIELO : NOCHE}" stroke-width="7">${[0, 1, 2].map((i) => `<ellipse cx="${x}" cy="${70 + i * 22}" rx="8" ry="14"/>`).join("")}</g>`).join("") + `<rect x="606" y="30" width="22" height="40" rx="5" fill="${NOCHE}"/>`;
  return lienzo(bg,
    div({ position: "absolute", left: 0, top: 0 }, svg(1200, 630, herraje)),
    div({ position: "absolute", left: 685, top: 118, width: LADO, height: LADO, transform: "rotate(-1.5deg)" },
      div({ position: "absolute", left: 14, top: 16, width: LADO, height: LADO, borderRadius: 52, background: "rgba(0,0,0,0.18)" }),
      div({ position: "absolute", left: 0, top: 0, width: LADO, height: LADO, borderRadius: 52, background: d.logo ? d.logo.fondo : letrero, border: `12px solid ${d.logo ? (bg === NAVY ? BLANCO : NOCHE) : letrero === SOL ? NOCHE : BLANCO}`, alignItems: "center", justifyContent: "center", overflow: "hidden" },
        d.logo ? h("img", { src: d.logo.src, width: 368, height: 368, style: { width: 368, height: 368, objectFit: "contain" } }) : div({ fontFamily: S, fontWeight: 900, fontSize: tam, lineHeight: 0.8, letterSpacing: -tam * 0.012, color: tinta, paddingBottom: tam * 0.04 }, siglas)),
      ...[[34, 34], [LADO - 48, 34]].map(([x, y]) => div({ position: "absolute", left: x, top: y, width: 14, height: 14, borderRadius: 99, background: d.logo ? "rgba(6,24,47,0.35)" : SOL2 }))),
    hay ? div({ position: "absolute", right: 34, top: 520, transform: "rotate(5deg)" }, div({ padding: "10px 24px 16px", borderRadius: 16, background: "#1f9d61", color: BLANCO, fontFamily: S, fontWeight: 900, fontSize: 54, lineHeight: 1 }, "Contratando")) : null,
    div({ position: "absolute", left: 52, top: 42, bottom: 48, width: 580, flexDirection: "column", justifyContent: "space-between" },
      logo(30, t, oscuro(bg) ? CIELO : bg === SOL || bg === CIELO ? NAVY : AZUL),
      div({ flexDirection: "column", gap: 18 }, bloque(d.nombre.replace(/\s*\(\s*v[ií]a\s[^)]*\)?/i, ""), 570, 232, 170, t),
        d.total > 1 ? div({ alignItems: "flex-end", gap: 16 }, div({ fontFamily: S, fontWeight: 900, fontSize: 122, lineHeight: 0.8, height: 92, color: resalta }, cifra), div({ fontSize: 34, fontWeight: 800, color: t }, vac)) : div({ fontSize: 34, fontWeight: 800, color: hay ? resalta : t }, hay ? "tiene 1 vacante abierta" : "Conoce la empresa y sus opiniones")),
      div({ alignItems: "center", gap: 22 }, placa(hay ? "Aplica gratis" : "Mira su perfil", 46, oscuro(bg) ? SOL : NOCHE, oscuro(bg) ? NOCHE : BLANCO), div({ fontSize: 27, fontWeight: 800, color: t }, "enlacelaboralrd.com"))));
}
