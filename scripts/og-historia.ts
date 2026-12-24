import { monograma } from "../src/lib/monograma";
import { h, type Nodo } from "../src/lib/og";
import type { DatosEmpresa } from "../src/lib/og-empresa";
import { EXTRAS } from "../src/lib/og-extras";
import { sello, type DatosGrupo, type VacanteReal } from "../src/lib/og-grupos";
import { AZUL, AZUL2, BLANCO, CIELO, HIELO, NAVY, NOCHE, OBJETOS, SOL, VERDE2 } from "../src/lib/og-objetos";
import { PROVINCIAS } from "../src/lib/og-provincias";
import { anchoDe, bloque, dibujo, div, elegir, linea, logo, oscuro, placa, S, semilla, tintaDe, tituloCorto } from "../src/lib/og-vacante";

/**
 * Historias de Instagram (1080×1920) de los grupos (/empleos/chofer) y de las empresas aliadas. 24 dic 2026.
 * Instagram no deja poner enlaces tocables desde su API: la dirección va escrita grande y se invita al enlace del perfil.
 * Nada importante en los 250 px de arriba ni de abajo. Las genera scripts/compartir-redes.mts.
 */
const W = 1080, H = 1920, F = "Figtree", X = 70, ANCHO = W - X * 2;
const abs = (s: Record<string, unknown>, ...c: unknown[]) => div({ position: "absolute", ...s }, ...c);
const gigante = (x: string, ancho: number, max: number, color: string) => { const t = Math.min(max, Math.floor(ancho / (anchoDe(x) * 1.02))); return div({ fontFamily: S, fontWeight: 900, fontSize: t, lineHeight: 0.8, height: Math.round(t * 0.76), letterSpacing: -t * 0.012, color, whiteSpace: "nowrap" }, x); };
const marco = (bg: string, ruta: string, llamado: string, ...c: unknown[]) => {
  const pie = oscuro(bg) ? SOL : NOCHE, t = oscuro(bg) ? NOCHE : BLANCO, dir = `enlacelaboralrd.com/empleos/${ruta}`;
  return div({ width: W, height: H, position: "relative", overflow: "hidden", background: bg, fontFamily: F }, ...c,
    abs({ left: X, right: X, top: 256, justifyContent: "space-between", alignItems: "center" }, logo(40, tintaDe(bg), oscuro(bg) ? CIELO : bg === HIELO ? AZUL : NAVY), div({ fontSize: 32, fontWeight: 800, color: tintaDe(bg) }, "Aplica gratis")),
    abs({ left: 0, top: 1420, width: W, height: 500, background: pie }),
    abs({ left: X, top: 1456, width: ANCHO, flexDirection: "column", gap: 16 }, gigante(llamado, ANCHO, 92, t), div({ fontSize: Math.min(44, Math.floor(ANCHO / (dir.length * 0.56))), fontWeight: 800, color: oscuro(bg) ? NAVY : SOL, whiteSpace: "nowrap" }, dir), div({ fontSize: 30, fontWeight: 600, color: t }, "O toca el enlace de nuestro perfil.")));
};
const tarjeta = (v: VacanteReal, i: number) => div({ width: ANCHO, height: 142, borderRadius: 30, background: BLANCO, padding: "0 32px", alignItems: "center", justifyContent: "space-between", boxShadow: "0 12px 0 rgba(6,24,47,0.16)", transform: `rotate(${[-1, 0.8, -0.6][i]}deg)` },
  div({ flexDirection: "column", gap: 6, width: v.salario ? 540 : 870 }, bloque(tituloCorto(v.titulo), v.salario ? 530 : 860, 76, 64, NAVY, 0.9), linea([v.empresa, v.lugar].filter(Boolean).join(" · "), v.salario ? 530 : 860, 27, "#4a5f7d")),
  v.salario ? div({ fontFamily: S, fontWeight: 900, fontSize: Math.min(62, Math.floor(310 / anchoDe(v.salario))), color: VERDE2, whiteSpace: "nowrap" }, v.salario) : null);

export function historiaGrupo(d: DatosGrupo, gancho: string): Nodo {
  const n = semilla(d.clave), prov = d.provincia ? PROVINCIAS[d.provincia] : undefined, o = OBJETOS[d.objeto] ?? EXTRAS[d.objeto] ?? OBJETOS["silla"]!;
  const bg = prov ? elegir([AZUL, NAVY], n >>> 9) : elegir(o.fondos, n >>> 6), t = tintaDe(bg), resalta = oscuro(bg) ? SOL : AZUL2, l = (d.reales ?? []).slice(0, 3);
  return marco(bg, d.clave, "Encuentra la tuya aquí",
    prov ? abs({ left: 690, top: 530, transform: "rotate(5deg)" }, sello(d.provincia!, elegir(prov.fondos, n), 0.6)) : abs({ left: 560, top: 450 }, dibujo(o, "", 0.78)),
    abs({ left: X, top: 350, width: ANCHO }, bloque(gancho, ANCHO, 130, 104, t, 0.92)),
    abs({ left: X, top: 510, width: 540, flexDirection: "column", gap: 20 }, gigante(d.total.toLocaleString("en-US"), 500, 280, resalta), div({ fontSize: 42, fontWeight: 800, color: t }, d.antes ? `vacantes ${d.antes}` : "vacantes"), bloque(d.nombre, 530, 112, 130, t)),
    abs({ left: X, top: 944, width: ANCHO, flexDirection: "column", gap: 14 }, ...l.map(tarjeta)));
}

export function historiaEmpresa(d: DatosEmpresa, reales: VacanteReal[]): Nodo {
  const bg = elegir([SOL, AZUL, NAVY, CIELO], semilla(d.slug) >>> 6), t = tintaDe(bg), siglas = monograma(d.nombre), l = reales.slice(0, 3), alto = l.length * 160;
  const uno = d.total === 1;
  return marco(bg, d.slug, uno ? "Mira la vacante aquí" : "Mira sus vacantes aquí",
    abs({ left: X, top: 350, width: 540, height: 400, flexDirection: "column", alignItems: "flex-start", justifyContent: "center", gap: 22 }, div({ fontSize: 40, fontWeight: 800, color: t }, "Empresa aliada"), bloque(d.nombre, 530, 230, 130, t), placa(`${d.total} ${uno ? "vacante" : "vacantes"}`, 64, "#1f9d61", BLANCO)),
    abs({ left: 660, top: 380, width: 350, height: 350, borderRadius: 48, background: d.logo ? d.logo.fondo : oscuro(bg) ? SOL : NAVY, border: `10px solid ${bg === NAVY ? BLANCO : NOCHE}`, alignItems: "center", justifyContent: "center", overflow: "hidden" },
      d.logo ? h("img", { src: d.logo.src, width: 290, height: 290, style: { width: 290, height: 290, objectFit: "contain" } }) : div({ fontFamily: S, fontWeight: 900, fontSize: Math.min(240, Math.floor(260 / anchoDe(siglas))), lineHeight: 0.8, color: oscuro(bg) ? NOCHE : BLANCO }, siglas)),
    abs({ left: X, top: 800, height: 600, width: ANCHO, flexDirection: "column", justifyContent: "center", gap: 26 }, gigante(uno ? "¿Te ves aquí?" : "¿Cuál va contigo?", ANCHO, l.length > 2 ? 120 : 150, t), div({ flexDirection: "column", gap: 14, height: alto }, ...l.map((v, i) => tarjeta({ ...v, empresa: "" }, i)))));
}
