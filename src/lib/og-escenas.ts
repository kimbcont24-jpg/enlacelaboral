import type { Nodo } from "./og";
import { EXTRAS } from "./og-extras";
import { sello } from "./og-grupos";
import { AZUL, AZUL2, BLANCO, c, CIELO, CLARO, e, g, GRIS, GRIS2, HIELO, NAVY, NOCHE, OBJETOS, p, r, SOL, SOL2, suelo, t, VERDE } from "./og-objetos";
import { PROVINCIAS } from "./og-provincias";
import { anchoDe, bloque, dibujo, div, F, lienzo, logo, placa, S, svg } from "./og-vacante";
import { RD_MAPA } from "./rd-mapa";

/**
 * Escenas propias para compartir (25 dic 2026): la portada, las vacantes, el CV, las empresas y la entrevista tenían la imagen más básica.
 * Cada escena ocupa 640×630, como los dibujos de og-objetos, y se puede agrandar (`k`) para la versión vertical de los estados.
 * El texto que va dentro del dibujo es texto de verdad (satori), porque dentro de un SVG no se vería.
 */
export type Escena = (k: number) => Nodo;
const ROJO = "#e5483a", ROJO2 = "#c23527", PAPEL = "#fbf3df", PAPEL2 = "#eadfc2", CORCHO = "#d9a566", CORCHO2 = "#c08a49", MADERA = "#8a5a2e", PIEL = ["#96592f", "#e0a578", "#bd7a49", "#7d4a2a"];
const rep = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join("");
const caja = (k: number, ...x: unknown[]) => div({ position: "relative", width: 640 * k, height: 630 * k }, ...x);
const capa = (k: number, d: string) => div({ position: "absolute", left: 0, top: 0 }, svg(Math.round(640 * k), Math.round(630 * k), d, "0 0 640 630"));
/** Texto dentro de una escena. (x, y) y `w` van en las medidas del dibujo. */
const letra = (k: number, x: number, y: number, w: number, tam: number, color: string, txt: string, o: { giro?: number; al?: "center" | "flex-start"; f?: string; peso?: number; inter?: number } = {}) =>
  div({ position: "absolute", left: x * k, top: y * k, width: w * k, flexDirection: "column", alignItems: o.al ?? "center", fontFamily: o.f ?? S, fontWeight: o.peso ?? (o.f === F ? 800 : 900), fontSize: tam * k, lineHeight: o.inter ?? 0.92, color, ...(o.giro ? { transform: `rotate(${o.giro}deg)` } : {}) }, ...txt.split("|").map((l) => div({ whiteSpace: "nowrap" }, l)));
const obj = (n: string) => OBJETOS[n] ?? EXTRAS[n] ?? PROVINCIAS[n]!;
/** Un dibujo ya hecho, usado como escena. */
export const deDibujo = (n: string): Escena => (k) => caja(k, div({ position: "absolute", left: 0, top: 0 }, dibujo(obj(n), "", k)));

/* ───────── Postales: varias provincias como sellos regados ───────── */
const SUELTOS: [string, string, number, number, number, number][] = [
  // [provincia, fondo del sello, x, y, giro, tamaño]
  ["santiago", CIELO, -14, -52, -8, 0.42], ["puerto-plata", CIELO, 212, -70, 5, 0.42], ["la-vega", CIELO, 432, -40, -5, 0.42], ["samana", CIELO, 6, 398, 7, 0.44], ["hermanas-mirabal", CIELO, 440, 404, 8, 0.44], ["distrito-nacional", CIELO, 222, 412, -6, 0.44], ["la-altagracia", CIELO, 408, 176, 4, 0.48], ["santo-domingo", SOL, 104, 150, -4, 0.56],
];
export const postales: Escena = (k) => caja(k, ...SUELTOS.map(([s, f, x, y, a, q]) => div({ position: "absolute", left: x * k, top: y * k, transform: `rotate(${a}deg)` }, sello(s, f, q * k))));

/* ───────── El mapa con lo que hay en cada lugar ───────── */
const burbuja = (x: number, y: number, ra: number, n: string, fondo: string) => {
  const id = `b${n.replace(/\W/g, "")}`, l = ra * 2;
  return p(`M${x - ra * 0.34} ${y + ra * 0.86}L${x} ${y + ra * 1.5}L${x + ra * 0.34} ${y + ra * 0.86}z`, NOCHE) + c(x, y, ra + 9, NOCHE) + `<defs><clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${ra}"/></clipPath></defs><g clip-path="url(#${id})"><rect x="${x - ra}" y="${y - ra}" width="${l}" height="${l}" fill="${fondo}"/><svg x="${x - ra}" y="${y - ra}" width="${l}" height="${l}" viewBox="0 0 640 630">${obj(n).dibujo.replace("@PANTALLA@", "")}</svg></g>`;
};
export const mapa: Escena = (k) => caja(k, capa(k,
  g("translate(-176 74) scale(.86 .86)", p(RD_MAPA.contorno, "#000", 'opacity="0.16" transform="translate(16 22)"'), p(RD_MAPA.contorno, BLANCO), p(RD_MAPA.contorno, "none", `stroke="${HIELO}" stroke-width="10"`)) +
  burbuja(176, 132, 74, "samana", CIELO) + burbuja(398, 124, 66, "cafe", SOL) + burbuja(560, 270, 68, "maleta", CIELO) + burbuja(96, 338, 60, "planta", SOL) + burbuja(276, 322, 84, "santo-domingo", SOL) + burbuja(444, 420, 72, "casco", AZUL)));

/* ───────── Conversación: así se piden y se pasan las vacantes en RD ───────── */
const globo = (k: number, x: number, y: number, w: number, a: number, mio: boolean, ...x2: unknown[]) => div({ position: "absolute", left: x * k, top: y * k, width: w * k, height: a * k, borderRadius: 30 * k, ...(mio ? { borderBottomRightRadius: 6 * k, background: SOL } : { borderTopLeftRadius: 6 * k, background: BLANCO }) }, ...x2);
export const chat: Escena = (k) => caja(k,
  div({ position: "absolute", left: 40 * k, top: 22 * k, width: 560 * k, height: 700 * k, borderRadius: 62 * k, background: NOCHE }),
  div({ position: "absolute", left: 58 * k, top: 40 * k, width: 524 * k, height: 660 * k, borderRadius: 46 * k, background: "#bcd9ff", overflow: "hidden" },
    div({ position: "absolute", left: 0, top: 0, width: 524 * k, height: 92 * k, background: NAVY, alignItems: "center", padding: `0 ${26 * k}px`, gap: 16 * k },
      svg(Math.round(58 * k), Math.round(58 * k), c(29, 29, 29, SOL) + c(29, 24, 11, PIEL[2]!) + p("M9 52Q10 36 29 36T49 52Q40 58 29 58T9 52z", ROJO), "0 0 58 58"),
      div({ fontSize: 28 * k, fontWeight: 800, color: BLANCO }, "La familia"))),
  globo(k, 80, 158, 396, 124, false, letra(k, 24, 18, 350, 47, NOCHE, "¿Alguien sabe|de un trabajo?", { al: "flex-start" })),
  globo(k, 142, 306, 420, 330, true,
    div({ position: "absolute", left: 14 * k, top: 14 * k, width: 392 * k, height: 188 * k, borderRadius: 20 * k, background: AZUL, overflow: "hidden" },
      div({ position: "absolute", right: -26 * k, top: 0 }, svg(Math.round(192 * k), Math.round(189 * k), obj("maleta").dibujo, "0 0 640 630")),
      div({ position: "absolute", left: 20 * k, top: 18 * k }, logo(17 * k, BLANCO, CIELO)),
      letra(k, 20, 68, 220, 54, BLANCO, "Vacantes|en RD", { al: "flex-start" })),
    letra(k, 24, 216, 370, 44, NOCHE, "Mira aquí. Ya apliqué|y es gratis.", { al: "flex-start" })));

/* ───────── Clasificados: el periódico y el lapicero rojo ───────── */
export const clasificados: Escena = (k) => {
  const col = (x: number, y: number, w: number, n: number) => rep(n, (i) => r(x, y + i * 17, i % 4 === 3 ? w * 0.6 : w, 7, "#b9ac8b", 3));
  const dib = r(96, 34, 480, 640, "#000", 6, 'opacity="0.15"') + r(80, 18, 480, 640, PAPEL, 6) + p("M80 18H560V24H80z", PAPEL2) + r(108, 108, 424, 5, NOCHE) + r(108, 118, 424, 2, NOCHE) +
    r(316, 136, 2, 480, "#cfc29f") + r(108, 268, 192, 2, "#cfc29f") + r(334, 404, 198, 2, "#cfc29f") +
    col(108, 146, 190, 6) + col(108, 470, 190, 9) + col(334, 146, 198, 3) + col(334, 422, 198, 11) + r(334, 210, 198, 178, "none", 0, `stroke="${NOCHE}" stroke-width="4"`) + r(108, 288, 190, 162, NOCHE);
  return caja(k, div({ position: "absolute", left: 0, top: 0, transform: "rotate(-6deg)" }, caja(k, capa(k, dib),
    letra(k, 80, 42, 480, 66, NOCHE, "CLASIFICADOS"),
    letra(k, 108, 308, 190, 50, PAPEL, "SE BUSCA|PERSONAL"), letra(k, 108, 410, 190, 16, PAPEL, "Presentarse temprano", { f: F }),
    letra(k, 334, 234, 198, 60, NOCHE, "EMPLEO|URGENTE"), letra(k, 334, 352, 198, 17, NOCHE, "Llevar CV en mano", { f: F }))),
    capa(k, t("M282 262C300 130 590 92 612 232C626 372 344 452 290 342C262 282 300 196 402 164", ROJO, 11) + g("rotate(34 560 440)", r(536, 372, 50, 330, ROJO, 10), r(566, 372, 20, 330, ROJO2, 8), r(536, 408, 50, 14, BLANCO), p("M538 374L553 326H569L584 374z", GRIS), p("M553 328L561 304L569 328z", NOCHE))));
};

/* ───────── La guagua, de frente ───────── */
const cabeza = (x: number, y: number, q: number, piel: string, ropa: string, pelo: string) => g(`translate(${x} ${y}) scale(${q})`, p("M-60 112Q-62 44 0 42T60 112z", ropa), r(-14, 20, 28, 34, piel, 12), e(0, -8, 34, 40, piel), pelo, c(-12, -6, 4.5, NOCHE), c(12, -6, 4.5, NOCHE), t("M-10 12Q0 20 10 12", NOCHE, 4));
const CORTO = p("M-36 -10Q-38 -54 0 -54T36 -10Q24 -30 0 -30T-36 -10z", "#1c120a"), RIZOS = [[-30, -28, 20], [30, -28, 20], [-36, 2, 17], [36, 2, 17], [0, -44, 23]].map(([x, y, q]) => c(x!, y!, q!, "#2b160b")).join(""), GORRA = p("M-36 -14Q-36 -56 0 -56T36 -14z", AZUL) + r(-44, -20, 88, 11, AZUL2, 5);
export const guagua: Escena = (k) => caja(k, capa(k, suelo(320, 280, 604) + r(108, 528, 92, 78, NOCHE, 18) + r(440, 528, 92, 78, NOCHE, 18) +
  t("M84 214H50V290M556 214H590V290", NOCHE, 14) + r(22, 276, 50, 86, NOCHE, 14) + r(568, 276, 50, 86, NOCHE, 14) +
  r(76, 26, 488, 536, SOL, 54) + p("M510 26Q564 26 564 80V508Q564 562 510 562H492V26z", SOL2) + r(110, 48, 420, 92, NOCHE, 20) +
  r(104, 160, 432, 214, NAVY, 26) + `<defs><clipPath id="vid"><rect x="116" y="172" width="408" height="190" rx="18"/></clipPath></defs><g clip-path="url(#vid)">${r(116, 172, 408, 190, "#cfe6ff")}${cabeza(192, 262, 1.02, PIEL[0]!, BLANCO, GORRA)}${cabeza(322, 278, 0.94, PIEL[2]!, ROJO, RIZOS)}${cabeza(446, 272, 0.98, PIEL[1]!, VERDE, CORTO)}${p("M430 172H476L346 362H300z", BLANCO, 'opacity="0.22"')}${t("M132 372Q132 318 192 318T252 372", NOCHE, 13)}</g>` +
  r(76, 396, 488, 58, AZUL) + r(492, 396, 72, 58, AZUL2) + c(142, 500, 33, NOCHE) + c(142, 500, 25, "#fff6d8") + c(498, 500, 33, NOCHE) + c(498, 500, 25, "#fff6d8") + r(216, 478, 208, 48, NOCHE, 12) + rep(5, (i) => r(230 + i * 38, 488, 26, 28, GRIS2, 5)) + r(60, 540, 520, 32, NOCHE, 14)),
  letra(k, 110, 60, 420, 74, SOL, "A TRABAJAR"), letra(k, 76, 404, 488, 46, BLANCO, "TODO RD"));

/* ───────── El carnet que falta ───────── */
export const gafete: Escena = (k) => caja(k, capa(k, p("M196 -40H268L356 96H296z", AZUL2) + p("M444 -40H372L284 96H344z", NAVY) + r(280, 84, 80, 34, GRIS2, 9) + r(304, 106, 32, 44, GRIS, 8)),
  div({ position: "absolute", left: 0, top: 0, transform: "rotate(3deg)" }, caja(k, capa(k, r(132, 146, 412, 520, "#000", 38, 'opacity="0.15"') + r(114, 130, 412, 520, BLANCO, 38) + p("M114 168Q114 130 152 130H488Q526 130 526 168V226H114z", NAVY) + r(276, 146, 88, 18, BLANCO, 9) +
    r(204, 252, 232, 214, HIELO, 26, `stroke="${AZUL}" stroke-width="5" stroke-dasharray="15 12"`) + `<defs><clipPath id="fo"><rect x="206" y="254" width="228" height="210" rx="24"/></clipPath></defs><g clip-path="url(#fo)">${c(320, 334, 46, "#8fbcf5") + p("M222 480Q222 398 320 398T418 480z", "#8fbcf5")}</g>`),
    div({ position: "absolute", left: 114 * k, top: 172 * k, width: 412 * k, justifyContent: "center" }, logo(26 * k, BLANCO, CIELO)),
    div({ position: "absolute", left: 114 * k, top: 424 * k, width: 412 * k, justifyContent: "center" }, div({ padding: `${6 * k}px ${20 * k}px`, borderRadius: 99, background: AZUL, color: BLANCO, fontSize: 24 * k, fontWeight: 800 }, "Tu foto aquí")),
    letra(k, 114, 494, 412, 72, NOCHE, "TU NOMBRE"), letra(k, 114, 568, 412, 27, AZUL2, "Empiezo el lunes", { f: F }))));

/* ───────── Lunes, primer día ───────── */
export const lunes: Escena = (k) => caja(k, div({ position: "absolute", left: 0, top: 0, transform: "rotate(5deg)" }, caja(k, capa(k, r(94, 72, 460, 500, "#000", 34, 'opacity="0.15"') + r(78, 54, 460, 500, HIELO, 34) + r(78, 54, 460, 484, BLANCO, 34) + p("M78 88Q78 54 112 54H504Q538 54 538 88V196H78z", ROJO) + p("M504 54Q538 54 538 88V196H470V54z", ROJO2) + [178, 308, 438].map((x) => c(x, 88, 15, "#8c2318") + r(x - 9, 14, 18, 82, NOCHE, 9)).join("") + p("M538 452V504Q538 538 504 538H446Q520 528 538 452z", GRIS) + p("M538 452Q486 470 446 538Q452 478 470 462T538 452z", HIELO)),
  letra(k, 78, 110, 460, 86, BLANCO, "LUNES"), letra(k, 78, 214, 460, 128, NOCHE, "PRIMER|DÍA"), letra(k, 106, 466, 330, 27, AZUL2, "Llegar temprano", { f: F }))));

/* ───────── El mural de anuncios ───────── */
const NOTAS: [string, string, number, number, number, string][] = [["sarten", SOL, 44, 40, -5, "Cocina"], ["volante", CIELO, 246, 24, 3, "Chofer"], ["registradora", "#ff9d8f", 446, 46, 6, "Caja"], ["audifonos", BLANCO, 32, 322, 4, "Call center"], ["estetoscopio", "#a9dcc0", 238, 334, -4, "Salud"], ["laptop", SOL, 440, 318, -3, "Tecnología"]];
export const mural: Escena = (k) => caja(k, capa(k, r(8, 10, 660, 616, "#000", 18, 'opacity="0.15" transform="translate(-8 12)"') + r(8, 6, 660, 616, MADERA, 18) + r(30, 28, 640, 572, CORCHO, 6) + rep(70, (i) => c(46 + ((i * 137) % 600), 44 + ((i * 89) % 540), 3 + (i % 3), CORCHO2))),
  ...NOTAS.map(([n, f, x, y, a, txt]) => div({ position: "absolute", left: x * k, top: y * k, width: 178 * k, height: 250 * k, transform: `rotate(${a}deg)` },
    div({ position: "absolute", left: 6 * k, top: 8 * k, width: 178 * k, height: 250 * k, background: "rgba(0,0,0,0.18)" }), div({ position: "absolute", left: 0, top: 0, width: 178 * k, height: 250 * k, background: f }),
    div({ position: "absolute", left: 14 * k, top: 34 * k }, svg(Math.round(150 * k), Math.round(148 * k), obj(n).dibujo, "0 0 640 630")),
    letra(k, 0, 196, 178, 41, NOCHE, txt), div({ position: "absolute", left: 74 * k, top: -8 * k }, svg(Math.round(34 * k), Math.round(38 * k), c(18, 20, 14, "#000", 'opacity="0.2"') + c(16, 16, 14, ROJO) + c(12, 11, 5, "#ff9d8f"), "0 0 34 38")))));

/* ───────── La silla libre ───────── */
export const sillaLibre: Escena = (k) => caja(k, div({ position: "absolute", left: 0, top: 0 }, dibujo(OBJETOS["silla"]!, "", k)),
  div({ position: "absolute", left: 0, top: 0, transform: "rotate(-5deg)" }, caja(k, capa(k, t("M226 108L330 40L434 108", NOCHE, 6) + r(180, 114, 312, 172, "#000", 16, 'opacity="0.18"') + r(172, 104, 312, 172, BLANCO, 16) + r(184, 116, 288, 148, "none", 10, `stroke="${ROJO}" stroke-width="6"`) + c(226, 118, 8, NOCHE) + c(434, 118, 8, NOCHE)), letra(k, 172, 128, 312, 68, ROJO, "PUESTO|LIBRE", { inter: 0.94 }))));

/* ───────── La hoja de vida ───────── */
const hojaBuena = (k: number, x: number, y: number, a: number) => div({ position: "absolute", left: x * k, top: y * k, transform: `rotate(${a}deg)`, width: 400 * k, height: 540 * k },
  div({ position: "absolute", left: 0, top: 0 }, svg(Math.round(420 * k), Math.round(560 * k), r(14, 16, 400, 540, "#000", 18, 'opacity="0.15"') + r(0, 0, 400, 540, BLANCO, 18) + p("M0 18Q0 0 18 0H138V540H18Q0 540 0 522z", NAVY) + c(69, 80, 48, SOL) + `<g transform="translate(69 90) scale(.82)">${p("M-46 46Q-46 14 0 14T46 46Q24 60 0 60T-46 46z", AZUL) + r(-10, 0, 20, 22, PIEL[2]!, 8) + e(0, -20, 26, 30, PIEL[2]!) + [[-22, -38, 15], [22, -38, 15], [0, -48, 17], [-28, -18, 12], [28, -18, 12]].map(([q, w, z]) => c(q!, w!, z!, "#2b160b")).join("") + c(-9, -18, 3.5, NOCHE) + c(9, -18, 3.5, NOCHE) + t("M-8 -5Q0 2 8 -5", NOCHE, 3)}</g>` +
    [0, 1, 2].map((i) => r(24, 176 + i * 24, [90, 74, 82][i]!, 9, CIELO, 4)).join("") + [0.9, 0.7, 0.8].map((q, i) => r(24, 292 + i * 34, 90, 11, "#1f4a80", 5) + r(24, 292 + i * 34, 90 * q, 11, SOL, 5)).join("") +
    [0, 1].map((j) => c(172, 196 + j * 152, 9, AZUL) + r(170, 214 + j * 152, 4, 106, HIELO) + [0, 1, 2, 3].map((i) => r(194, 190 + j * 152 + i * 26, i ? [0, 170, 150, 110][i]! : 128, i ? 9 : 15, i ? GRIS : NAVY, 4)).join("")).join("") + r(164, 496, 82, 26, HIELO, 13) + r(254, 496, 66, 26, HIELO, 13) + r(328, 496, 50, 26, HIELO, 13), "0 0 420 560")),
  letra(k, 162, 34, 230, 53, NOCHE, "TU NOMBRE", { al: "flex-start" }), letra(k, 162, 94, 230, 22, AZUL2, "Lo que sabes hacer", { al: "flex-start", f: F }), letra(k, 162, 150, 200, 31, NOCHE, "Experiencia", { al: "flex-start" }), letra(k, 24, 252, 100, 28, BLANCO, "Habilidades", { al: "flex-start" }));
export const hoja: Escena = (k) => caja(k, hojaBuena(k, 116, 44, 5), capa(k, c(94, 474, 70, "#000", 'opacity="0.14" transform="translate(6 8)"') + c(94, 474, 70, VERDE) + t("M62 476L86 500L128 450", BLANCO, 17)));
/** El papel arrugado al fondo y el CV bueno delante. */
export const antesDespues: Escena = (k) => caja(k, capa(k, suelo(134, 130, 566) + g("translate(136 446) scale(1.16)", p("M-96 28L-84 -40L-44 -88L16 -98L70 -72L100 -14L88 46L48 88L-20 96L-70 74z", "#f3f5f8"), p("M-84 -40L-44 -88L16 -98L-10 -46L-46 -20z", GRIS), p("M70 -72L100 -14L88 46L44 12L30 -34z", GRIS2), p("M-96 28L-46 -20L-20 34L-70 74z", "#dfe5ee"), p("M-20 34L44 12L48 88L-20 96z", GRIS), t("M-46 -20L-10 -46L30 -34L44 12L-20 34z", "#aebccf", 5), t("M-60 40L-36 50M-8 60L22 54M-20 -72L6 -80", NAVY, 6)) + t("M60 300Q70 206 156 190M126 158L162 188L132 224", NOCHE, 12)), hojaBuena(k, 232, 48, 6));

/* ───────── Se solicita personal ───────── */
export const solicita: Escena = (k) => caja(k, capa(k, r(40, 40, 640, 620, NAVY, 14) + r(62, 62, 640, 600, "#a9d2ff", 8) + p("M62 320L330 62H470L62 470z", BLANCO, 'opacity="0.28"') + p("M250 662L700 220V330L370 662z", BLANCO, 'opacity="0.2"') + rep(7, (i) => p(`M${30 + i * 98} 0H${128 + i * 98}V96A49 40 0 0 1 ${30 + i * 98} 96z`, i % 2 ? BLANCO : ROJO)) + p("M30 0H716V22H30z", "#000", 'opacity="0.12"')),
  div({ position: "absolute", left: 0, top: 0, transform: "rotate(-4deg)" }, caja(k, capa(k, r(128, 190, 430, 344, "#000", 14, 'opacity="0.2"') + r(116, 176, 430, 344, SOL, 14) + r(132, 192, 398, 312, "none", 8, `stroke="${NOCHE}" stroke-width="7"`) + p("M96 170L190 150L198 190L104 210z", BLANCO, 'opacity="0.75"') + p("M470 152L566 170L558 212L462 192z", BLANCO, 'opacity="0.75"')),
    letra(k, 116, 224, 430, 60, NOCHE, "SE SOLICITA"), letra(k, 116, 288, 430, 104, NOCHE, "PERSONAL"), letra(k, 116, 414, 430, 54, ROJO2, "INFORMACIÓN AQUÍ"))));
/** El correo de la empresa, lleno de candidatos. */
export const bandeja: Escena = (k) => {
  const fila = (y: number, i: number) => r(66, y, 508, 100, i ? BLANCO : "#fff3cd", 18) + c(122, y + 50, 32, [SOL, CIELO, "#a9dcc0", "#ffb3a8"][i]!) + c(122, y + 42, 13, PIEL[i]!) + p(`M98 ${y + 70}Q100 ${y + 56} 122 ${y + 56}T146 ${y + 70}Q136 ${y + 82} 122 ${y + 82}T98 ${y + 70}z`, NAVY) + r(174, y + 60, [230, 190, 250, 210][i]!, 11, GRIS, 5) + c(542, y + 50, 9, i < 3 ? AZUL : GRIS);
  return caja(k, capa(k, r(52, 48, 560, 640, "#000", 34, 'opacity="0.15"') + r(38, 32, 564, 640, HIELO, 34) + p("M38 66Q38 32 72 32H568Q602 32 602 66V130H38z", NAVY) + [0, 1, 2, 3].map((i) => fila(150 + i * 114, i)).join("")),
    letra(k, 66, 56, 360, 54, BLANCO, "Candidatos", { al: "flex-start" }), div({ position: "absolute", left: 474 * k, top: 54 * k, padding: `${4 * k}px ${18 * k}px`, borderRadius: 99, background: ROJO, color: BLANCO, fontSize: 28 * k, fontWeight: 800 }, "4 hoy"),
    ...["Cajera", "Chofer", "Auxiliar contable", "Vendedora"].map((x, i) => letra(k, 174, 168 + i * 114, 340, 36, NOCHE, x, { al: "flex-start" })));
};

/* ───────── Háblame de ti ───────── */
export const hablame: Escena = (k) => caja(k, capa(k, p("M74 40H566Q610 40 610 84V312Q610 356 566 356H280L176 446V356H74Q30 356 30 312V84Q30 40 74 40z", "#000", 'opacity="0.15" transform="translate(10 14)"') + p("M74 40H566Q610 40 610 84V312Q610 356 566 356H280L176 446V356H74Q30 356 30 312V84Q30 40 74 40z", BLANCO) +
  p("M330 484H566Q592 484 592 510V566Q592 592 566 592H556V636L506 592H330Q304 592 304 566V510Q304 484 330 484z", SOL) + [386, 448, 510].map((x) => c(x, 538, 14, NOCHE)).join("")),
  letra(k, 30, 72, 580, 138, NOCHE, "HÁBLAME|DE TI", { inter: 0.9 }));
/** La puerta de la sala de entrevistas y la silla de espera. */
export const puerta: Escena = (k) => caja(k, capa(k, r(0, 586, 700, 60, "#000", 0, 'opacity="0.13"') + r(236, 26, 344, 562, NOCHE, 10) + r(258, 48, 300, 540, AZUL, 4) + r(510, 48, 48, 540, AZUL2) + r(300, 86, 216, 190, "#cfe6ff", 8) + p("M300 200L410 86H470L300 262z", BLANCO, 'opacity="0.5"') + r(300, 420, 216, 130, AZUL2, 8) + c(528, 352, 17, SOL) + r(494, 344, 40, 16, SOL2, 8) +
  // la silla con la carpeta
  r(36, 344, 24, 244, NOCHE, 8) + r(28, 330, 40, 130, SOL, 14) + r(36, 452, 158, 32, SOL, 12) + r(36, 470, 158, 14, SOL2, 7) + r(172, 480, 16, 108, NOCHE, 6) + r(46, 480, 16, 108, NOCHE, 6) + g("rotate(-5 130 420)", r(82, 356, 108, 92, BLANCO, 6), r(74, 370, 118, 84, ROJO, 8), r(74, 370, 50, 14, ROJO2, 6)) +
  t("M362 294L408 262L454 294", NOCHE, 5)), div({ position: "absolute", left: 296 * k, top: 290 * k, width: 224 * k, height: 104 * k, borderRadius: 14 * k, background: SOL, flexDirection: "column", alignItems: "center", justifyContent: "center", transform: "rotate(-3deg)" },
    div({ fontFamily: S, fontWeight: 900, fontSize: 48 * k, lineHeight: 0.95, color: NOCHE }, "ENTREVISTA"), div({ fontSize: 21 * k, fontWeight: 800, color: NOCHE }, "Pasa adelante")));

/* ───────── Regalía ───────── */
export const regalo: Escena = (k) => caja(k, capa(k, suelo(320, 270, 598) + r(84, 262, 472, 336, AZUL, 16) + r(470, 262, 86, 336, AZUL2, 14) + r(60, 210, 520, 86, CLARO, 16) + r(60, 270, 520, 26, AZUL2, 10) + r(280, 210, 80, 388, SOL) + r(338, 210, 22, 388, SOL2) +
  p("M320 214C200 214 128 150 150 84C176 22 292 74 320 214z", SOL) + p("M320 214C440 214 512 150 490 84C464 22 348 74 320 214z", SOL) + p("M320 214C240 200 188 156 196 116C214 80 294 128 320 214z", SOL2) + p("M320 214C400 200 452 156 444 116C426 80 346 128 320 214z", SOL2) + c(320, 206, 30, SOL2) +
  [[60, 60], [560, 40], [596, 170], [24, 180]].map(([x, y]) => t(`M${x! - 12} ${y}H${x! + 12}M${x} ${y! - 12}V${y! + 12}`, BLANCO, 7)).join("")),
  div({ position: "absolute", left: 118 * k, top: 372 * k, width: 404 * k, height: 124 * k, borderRadius: 20 * k, background: BLANCO, alignItems: "center", justifyContent: "center", transform: "rotate(-4deg)", fontFamily: S, fontWeight: 900, fontSize: 84 * k, color: NOCHE }, "SUELDO 13"));

/* ═════════ Imágenes completas, sin columna de texto ═════════ */
const web = (color: string, tam = 27, x = "enlacelaboralrd.com") => div({ fontSize: tam, fontWeight: 800, color, whiteSpace: "nowrap" }, x);
const OFICIOS: [string, string][] = [["camion", SOL], ["sarten", CIELO], ["estetoscopio", HIELO], ["laptop", SOL], ["tijera", CIELO], ["casco", AZUL], ["audifonos", CIELO], ["registradora", SOL], ["maleta", SOL], ["martillo", HIELO], ["libros", CIELO], ["hilo", CIELO], ["motocasco", SOL], ["cafe", AZUL], ["cajas", CIELO], ["planta", SOL], ["llave", CIELO], ["copa", AZUL], ["bombillo", NAVY], ["montacargas", CIELO], ["bolsa", SOL], ["megafono", CIELO], ["muela", SOL], ["cama", CIELO]];
const loseta = (i: number, lado: number, al: number, x: number, y: number) => { const [n, f] = OFICIOS[i % OFICIOS.length]!; return div({ position: "absolute", left: x, top: y, width: lado, height: al, background: f, overflow: "hidden" }, div({ position: "absolute", left: Math.round((lado - al * 0.94) / 2), top: Math.round(al * 0.04) }, svg(Math.round(al * 0.94), Math.round(al * 0.925), obj(n).dibujo, "0 0 640 630"))); };
/** Todos los oficios alrededor de la pregunta. */
export function losetas(titulo: string, texto: string): Nodo {
  return lienzo(NOCHE, ...Array.from({ length: 24 }, (_, i) => i).filter((i) => { const f = Math.floor(i / 6), q = i % 6; return !(f > 0 && f < 3 && q > 0 && q < 5); }).map((i) => loseta(i, 200, 158, (i % 6) * 200, Math.floor(i / 6) * 158 - 1)),
    div({ position: "absolute", left: 200, top: 157, width: 800, height: 316, background: NAVY, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }, logo(27, BLANCO, CIELO), bloque(titulo, 740, 150, 148, SOL, 0.9), div({ fontSize: 30, fontWeight: 800, color: BLANCO }, texto)));
}
export function losetasAlta(titulo: string, texto: string): Nodo {
  return div({ width: 1080, height: 1920, position: "relative", overflow: "hidden", background: NAVY, fontFamily: F }, ...[0, 1, 2, 3, 4, 5].map((i) => loseta(i, 360, 330, (i % 3) * 360, Math.floor(i / 3) * 330)), ...[6, 7, 8, 9, 13, 14].map((i, j) => loseta(i, 360, 330, (j % 3) * 360, 1260 + Math.floor(j / 3) * 330)),
    div({ position: "absolute", left: 0, top: 660, width: 1080, height: 600, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30 }, logo(42, BLANCO, CIELO), bloque(titulo, 980, 290, 250, SOL, 0.9), div({ fontSize: 42, fontWeight: 800, color: BLANCO, textAlign: "center" }, texto), placa("enlacelaboralrd.com", 76, SOL, NOCHE)));
}

export type Fila = { titulo: string; lugar: string; salario: string };
/** Texto en una sola línea: baja de tamaño hasta caber, nunca se corta. */
const enUna = (x: string, ancho: number, max: number, color: string) => div({ fontFamily: S, fontWeight: 900, fontSize: Math.min(max, Math.floor(ancho / anchoDe(x))), lineHeight: 1.2, color, whiteSpace: "nowrap" }, x);
/** Tablero de salidas con vacantes reales del día. */
export function salidas(l: Fila[], total: number): Nodo {
  const fila = (v: Fila, i: number) => div({ position: "absolute", left: 40, top: 158 + i * 78, width: 1120, height: 68, borderRadius: 10, background: "#0f2747", alignItems: "center", padding: "0 24px" },
    div({ width: 556 }, enUna(v.titulo, 540, 47, BLANCO)), div({ width: 236 }, enUna(v.lugar, 222, 40, CIELO)), div({ width: 280, justifyContent: "flex-end" }, v.salario ? enUna(v.salario, 280, 46, SOL) : div({ alignItems: "center", gap: 12, fontFamily: S, fontWeight: 900, fontSize: 42, color: "#5fe39a" }, svg(16, 16, c(8, 8, 8, "#5fe39a")), "Abierta")));
  return lienzo(NOCHE, div({ position: "absolute", left: 0, top: 0, width: 1200, height: 138, background: SOL }),
    div({ position: "absolute", left: 44, top: 0, height: 138, alignItems: "center", gap: 26 }, svg(82, 82, r(4, 20, 74, 54, NOCHE, 12) + r(26, 6, 30, 22, "none", 7, `stroke="${NOCHE}" stroke-width="8"`) + r(4, 42, 74, 7, SOL) + r(35, 38, 12, 16, SOL, 3), "0 0 82 82"), div({ fontFamily: S, fontWeight: 900, fontSize: 106, lineHeight: 1, letterSpacing: -1, color: NOCHE, whiteSpace: "nowrap" }, "VACANTES ABIERTAS")),
    total > 20 ? div({ position: "absolute", right: 44, top: 0, height: 138, flexDirection: "column", alignItems: "flex-end", justifyContent: "center", color: NOCHE }, div({ fontFamily: S, fontWeight: 900, fontSize: 86, lineHeight: 0.85 }, total.toLocaleString("en-US")), div({ fontSize: 24, fontWeight: 800 }, "en todo RD")) : null,
    ...l.slice(0, 5).map(fila), div({ position: "absolute", left: 44, right: 44, bottom: 20, justifyContent: "space-between", alignItems: "center" }, logo(28, BLANCO, CIELO), web(BLANCO, 28, "Aplica gratis · enlacelaboralrd.com")));
}
/** El número de vacantes abiertas, enorme, con los oficios debajo. */
export function contador(total: number): Nodo {
  const x = total.toLocaleString("en-US");
  return lienzo(AZUL, div({ position: "absolute", left: 48, top: 36, right: 48, justifyContent: "space-between", alignItems: "center" }, logo(30, BLANCO, CIELO), web(BLANCO)),
    div({ position: "absolute", left: 40, top: 92, height: 316, alignItems: "center" }, bloque(x, 660, 330, 400, SOL, 0.86)),
    div({ position: "absolute", left: 716, top: 100, height: 300, flexDirection: "column", justifyContent: "center" }, bloque("vacantes abiertas hoy en RD", 440, 290, 122, BLANCO, 0.9)),
    ...[0, 1, 3, 4, 7, 8].map((i, j) => loseta(i, 200, 210, j * 200, 420)));
}
