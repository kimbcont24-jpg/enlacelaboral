import { monograma } from "./monograma";
import { h, type Nodo } from "./og";
import type { LogoListo } from "./og-logo";
import { AZUL, AZUL2, BLANCO, CIELO, HIELO, NAVY, NOCHE, SOL, SOL2, VERDE2 } from "./og-objetos";
import { anchoDe, bloque, div, elegir, lienzo, linea, logo, oscuro, placa, S, salarioCorto, semilla, svg, tintaDe, tituloCorto } from "./og-vacante";

/** Imagen de una empresa (1200×630): su letrero colgado, con su logo o sus siglas, y cuántas vacantes tiene. 24 dic 2026. */
export type PuestoReal = { titulo: string; lugar: string; salario: string };
export type DatosEmpresa = { nombre: string; slug: string; total: number; logo: LogoListo | null; puestos?: PuestoReal[]; aliada?: boolean };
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

/* ───────── 2 · Sus puestos (24 dic 2026) ───────── */
const limpio = (n: string) => n.replace(/\s*\(\s*v[ií]a\s[^)]*\)?/i, "");
/** Hasta tres puestos distintos, primero los que dicen el salario. */
export function puestosDe(l: { titulo: string; provincia: string; salario: string; salarioMin: number }[]): PuestoReal[] {
  const ya = new Set<string>(), out: PuestoReal[] = [];
  for (const v of [...l].sort((a, b) => Number(b.salarioMin > 0) - Number(a.salarioMin > 0))) {
    const t = tituloCorto(v.titulo), k = t.toLowerCase();
    if (ya.has(k) || t.length > 48) continue;
    ya.add(k);
    out.push({ titulo: t, lugar: (v.provincia.match(/\(([^)]+)\)/)?.[1] ?? v.provincia).replace("Remoto desde RD", "Remoto"), salario: v.salarioMin > 0 ? salarioCorto(v.salario) : "" });
    if (out.length === 3) break;
  }
  return out;
}
/** Logo o siglas en un cuadro con esquinas redondas. */
const placaLogo = (d: DatosEmpresa, lado: number, fondo: string, tinta: string) => {
  const sig = monograma(d.nombre), tam = Math.min(lado * 0.7, Math.floor((lado * 0.76) / anchoDe(sig)));
  return div({ width: lado, height: lado, borderRadius: lado * 0.18, background: d.logo ? d.logo.fondo : fondo, alignItems: "center", justifyContent: "center", overflow: "hidden", flexShrink: 0 },
    d.logo ? h("img", { src: d.logo.src, width: lado * 0.84, height: lado * 0.84, style: { width: lado * 0.84, height: lado * 0.84, objectFit: "contain" } }) : div({ fontFamily: S, fontWeight: 900, fontSize: tam, lineHeight: 0.8, letterSpacing: -tam * 0.012, color: tinta, paddingBottom: tam * 0.04 }, sig));
};
export function empresaPuestos(d: DatosEmpresa): Nodo {
  const bg = elegir([NAVY, AZUL, SOL, CIELO], semilla(d.slug) >>> 9), t = tintaDe(bg), l = d.puestos ?? [], alto = 158, y0 = l.length === 2 ? 132 : 38;
  const ficha = (v: PuestoReal) => div({ position: "relative", width: 560, height: alto },
    div({ position: "absolute", left: 9, top: 11, width: 560, height: alto, borderRadius: 26, background: "rgba(0,0,0,0.16)" }),
    div({ position: "absolute", left: 0, top: 0, width: 560, height: alto, borderRadius: 26, background: BLANCO, padding: "16px 26px 18px", flexDirection: "column", justifyContent: "space-between" },
      div({ height: 78, alignItems: "center" }, bloque(v.titulo, 508, 78, 62, NAVY, 0.88)),
      div({ justifyContent: "space-between", alignItems: "center", width: 508 }, linea(v.lugar, v.salario ? 492 - anchoDe(v.salario) * 40 : 500, 25, "#4a5f7d"), v.salario ? div({ fontFamily: S, fontWeight: 900, fontSize: 40, lineHeight: 1, color: VERDE2, whiteSpace: "nowrap" }, v.salario) : null)));
  return lienzo(bg,
    ...l.map((v, i) => div({ position: "absolute", left: [606, 590, 612][i], top: y0 + i * 188, transform: `rotate(${[2.2, -1.6, 1.8][i]}deg)` }, ficha(v))),
    div({ position: "absolute", left: 52, top: 42, bottom: 48, width: 500, flexDirection: "column", justifyContent: "space-between" },
      logo(30, t, oscuro(bg) ? CIELO : NAVY),
      div({ flexDirection: "column", gap: 20 }, placaLogo(d, 132, oscuro(bg) ? SOL : NAVY, oscuro(bg) ? NOCHE : BLANCO), bloque(limpio(d.nombre), 500, 168, 116, t), div({ fontSize: 34, fontWeight: 800, color: oscuro(bg) ? SOL : t }, `tiene ${d.total.toLocaleString("en-US")} vacantes abiertas`)),
      div({ alignItems: "center", gap: 22 }, placa("Aplica gratis", 46, oscuro(bg) ? SOL : NOCHE, oscuro(bg) ? NOCHE : BLANCO), div({ fontSize: 25, fontWeight: 800, color: t }, "enlacelaboralrd.com"))));
}

/* ───────── 3 · Empresa aliada: solo con cuenta verificada (lo comprueba el servidor) ───────── */
export function empresaAliada(d: DatosEmpresa): Nodo {
  const n = semilla(d.slug), bg = elegir([AZUL, NAVY], n >>> 4), colores = [SOL, CIELO, BLANCO, bg === AZUL ? NAVY : AZUL];
  // Papelitos de celebración, siempre en el mismo lugar para la misma empresa y lejos del texto.
  const papel = Array.from({ length: 46 }, (_, i) => { const r = semilla(`${d.slug}${i}`), x = 650 + (r % 540), y = (r >>> 10) % 620, c = colores[i % 4]; return i % 3 ? `<rect x="${x}" y="${y}" width="${12 + (r % 9)}" height="${22 + (r % 11)}" rx="3" fill="${c}" transform="rotate(${r % 180} ${x} ${y})"/>` : `<circle cx="${x}" cy="${y}" r="${7 + (r % 6)}" fill="${c}"/>`; }).join("");
  // Medalla dentada con sus dos cintas.
  const dientes = Array.from({ length: 48 }, (_, i) => { const a = (i * Math.PI) / 24, r = i % 2 ? 236 : 216; return `${(300 + r * Math.cos(a)).toFixed(1)},${(262 + r * Math.sin(a)).toFixed(1)}`; }).join(" ");
  const medalla = `<path d="M196 420 150 604l62-26 40 46 48-176z" fill="#e5483a"/><path d="M404 420l46 184-62-26-40 46-48-176z" fill="#c93a2d"/><polygon points="${dientes}" fill="${SOL2}"/><circle cx="300" cy="262" r="202" fill="${SOL}"/><circle cx="300" cy="262" r="172" fill="${BLANCO}"/>`;
  return lienzo(bg, div({ position: "absolute", left: 0, top: 0 }, svg(1200, 630, papel)),
    div({ position: "absolute", left: 596, top: 0 }, svg(600, 630, medalla)),
    div({ position: "absolute", left: 596 + 300 - 122, top: 262 - 122 }, placaLogo({ ...d }, 244, BLANCO, NAVY)),
    div({ position: "absolute", left: 52, top: 42, bottom: 48, width: 560, flexDirection: "column", justifyContent: "space-between" },
      logo(30, BLANCO, CIELO),
      div({ flexDirection: "column", alignItems: "flex-start", gap: 20 }, placa("Empresa aliada", 58, SOL, NOCHE), bloque(limpio(d.nombre), 540, 216, 150, BLANCO),
        div({ fontSize: 33, fontWeight: 800, color: CIELO }, d.total > 1 ? `${d.total.toLocaleString("en-US")} vacantes abiertas hoy` : d.total === 1 ? "1 vacante abierta hoy" : "Conoce su perfil")),
      div({ alignItems: "center", gap: 22 }, placa(d.total ? "Aplica gratis" : "Mira su perfil", 46, BLANCO, NOCHE), div({ fontSize: 27, fontWeight: 800, color: BLANCO }, "enlacelaboralrd.com"))));
}
/** 1 letrero · 2 sus puestos (con dos o más) · 3 empresa aliada. Si no le toca el que pide el enlace, sale el letrero. */
export const nodoEmpresa = (d: DatosEmpresa, diseno?: number): Nodo => (diseno === 2 && (d.puestos?.length ?? 0) >= 2 ? empresaPuestos(d) : diseno === 3 && d.aliada ? empresaAliada(d) : empresa(d));
