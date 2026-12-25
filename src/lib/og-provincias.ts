import { AZUL, AZUL2, BLANCO, CIELO, CLARO, GRIS, GRIS2, HIELO, NAVY, NOCHE, SOL, SOL2, SOL3, VERDE, VERDE2, c, e, g, p, r, suelo, t, type Objeto } from "./og-objetos";

/**
 * Algo propio de cada provincia para la imagen de sus enlaces (og-grupos.ts). Dibujos propios, planos, en 640×630, pegados al borde derecho.
 * La clave es el slug de /empleos/<slug>. «Remoto» usa la casa de og-objetos.
 */
const ROJO = "#e5483a", ROJO2 = "#c23527", CAFE = "#7a4522", CAFE2 = "#5b3216", ARENA = "#f3d9a4", ARENA2 = "#e2bd78", MAR = "#1fa9c9", MAR2 = "#1488a8", HOJA = "#7cc75a";
const rep = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join("");
const hojaPalma = (a: number, k = 1, f = VERDE, f2 = VERDE2) => g(`rotate(${a}) scale(${k})`, p("M0 0Q70 -74 196 -28Q176 -12 160 -14Q158 6 140 -2Q132 18 114 6Q104 26 88 10Q74 28 60 12Q40 22 0 0z", f), p("M0 0Q86 -36 196 -28Q176 -12 160 -14Q158 6 140 -2Q132 18 114 6Q104 26 88 10Q74 28 60 12Q40 22 0 0z", f2));
const palma = (x: number, y: number, k = 1) => g(`translate(${x} ${y}) scale(${k})`, hojaPalma(200), hojaPalma(-24), g("scale(-1 1)", hojaPalma(-18), hojaPalma(28)), hojaPalma(30), hojaPalma(-68, 0.86), c(-10, 14, 15, CAFE), c(16, 18, 15, CAFE2));
const nube = (x: number, y: number, k: number) => g(`translate(${x} ${y}) scale(${k})`, r(-90, -10, 190, 50, BLANCO, 25), c(-30, -14, 42, BLANCO), c(34, -26, 54, BLANCO));

const LEJOS = "#5b8fd6", LEJOS2 = "#3f73bd", PINO = "#17764a", PINO2 = "#0f5c38", ESPUMA = "#8fe0ee", PIEDRA = "#9aa9bd", PIEDRA2 = "#74859c";
const sol = (x: number, y: number, k = 1) => c(x, y, 84 * k, "#fff0c4") + c(x, y, 62 * k, BLANCO);
/** Una montaña: la punta en (x, y), medio ancho `w`, alto `a`, con su lado de sombra. */
const monte = (x: number, y: number, w: number, a: number, f: string, f2: string) => p(`M${x - w} ${y + a}L${x - w * 0.13} ${y + a * 0.09}Q${x} ${y - a * 0.06} ${x + w * 0.13} ${y + a * 0.09}L${x + w} ${y + a}z`, f) + p(`M${x} ${y + a * 0.015}Q${x + w * 0.07} ${y + a * 0.02} ${x + w * 0.13} ${y + a * 0.09}L${x + w} ${y + a}H${x + w * 0.34}Q${x + w * 0.3} ${y + a * 0.42} ${x} ${y + a * 0.015}z`, f2);
const pino = (x: number, y: number, k: number) => g(`translate(${x} ${y}) scale(${k})`, r(-11, 10, 22, 56, CAFE, 4), p("M0 -210L56 -110H28L74 -40H36L90 24H-90L-36 -40H-74L-28 -110H-56z", PINO), p("M0 -210L56 -110H28L74 -40H36L90 24H0z", PINO2));
const arbol = (x: number, y: number, k: number) => g(`translate(${x} ${y}) scale(${k})`, r(-9, -20, 18, 60, CAFE, 4), c(-34, -48, 38, PINO), c(34, -48, 38, PINO2), c(0, -80, 46, VERDE), c(12, -44, 36, VERDE2));
const roca = (x: number, y: number, k: number) => g(`translate(${x} ${y}) scale(${k})`, p("M-60 24Q-66 -10 -34 -28Q0 -48 34 -28Q66 -8 60 24Q0 40 -60 24z", PIEDRA2), p("M-54 14Q-54 -10 -28 -24Q0 -40 26 -26Q20 2 -54 14z", PIEDRA));
const ondas = (x: number, y: number, n = 2, f = ESPUMA, w = 9) => t(`M${x} ${y}q24-13 48 0${"t48 0".repeat(n - 1)}`, f, w);
const casita = (x: number, y: number, k: number, f: string, f2: string, techo = ROJO, techo2 = ROJO2) => g(`translate(${x} ${y}) scale(${k})`, r(-50, -60, 100, 60, f), r(20, -60, 30, 60, f2), p("M-64 -56L-34 -106H40L64 -56z", techo), p("M20 -56L40 -106L64 -56z", techo2), r(-14, -42, 24, 42, CAFE, 3), r(-42, -42, 20, 20, SOL, 3));
const tronco = (x: number, y: number, x2: number, y2: number, dx: number) => p(`M${x - 16} ${y}Q${x + dx - 14} ${(y + y2) / 2} ${x2 - 11} ${y2}H${x2 + 13}Q${x + dx + 18} ${(y + y2) / 2} ${x + 20} ${y}z`, CAFE);
const ave = (x: number, y: number, k = 1) => g(`translate(${x} ${y}) scale(${k})`, t("M-34 -8Q-18 -26 0 0Q18 -26 34 -8", NOCHE, 8));

export const PROVINCIAS: Record<string, Objeto> = {
  // Monumento a los Héroes de la Restauración
  santiago: { fondos: [AZUL, CIELO], piso: true, dibujo: g("translate(20 44) scale(.925)", 
    r(60, 552, 540, 40, GRIS) + r(100, 516, 460, 40, HIELO) + r(140, 484, 380, 36, BLANCO) + r(176, 356, 308, 130, NAVY) + rep(7, (i) => r(180 + i * 46, 356, 24, 130, i > 4 ? GRIS : BLANCO)) + r(160, 336, 340, 26, HIELO, 4) + r(196, 300, 268, 40, BLANCO) + r(410, 300, 54, 40, GRIS) +
    p("M256 304L282 126H378L404 304z", BLANCO) + p("M346 126H378L404 304H360z", GRIS) + [168, 204, 240].map((y) => r(318, y, 24, 22, NAVY, 3)).join("") + r(264, 108, 132, 24, HIELO, 4) + r(290, 76, 80, 36, BLANCO, 4) + r(350, 76, 20, 36, GRIS) + r(306, 62, 48, 16, SOL2, 3) +
    p("M314 62L320 20Q330 8 340 20L346 62z", SOL) + c(330, 4, 11, SOL) + t("M322 24L300 44M338 22L362 -14", SOL, 9) + c(94, 540, 36, VERDE) + c(56, 556, 30, VERDE2) + c(566, 538, 38, VERDE) + c(604, 556, 32, VERDE2)) },
  // La Zona Colonial: la calle con la torre del Palacio Consistorial (de una foto de Kim, 24 dic 2026)
  "distrito-nacional": { fondos: [CIELO], dibujo: (() => {
    const FLOR = "#e83e8c", FLOR2 = "#b81f68", CR = "#ffe2ab", CR2 = "#f0c37a", HIERRO = "#0b1f3a";
    /** Las dos paredes en perspectiva: x de la pared y h de 0 (alero) a 1 (acera). */
    const iz = (x: number, h: number) => { const k = (x + 40) / 236, a = -90 + 250 * k, b = 730 - 246 * k; return `${x} ${Math.round(a + (b - a) * h)}`; };
    const de = (x: number, h: number) => { const k = (700 - x) / 236, a = -20 + 246 * k, b = 670 - 186 * k; return `${x} ${Math.round(a + (b - a) * h)}`; };
    const pared = (q: typeof iz, x: number, x2: number, h: number, h2: number, f: string, ex = "") => p(`M${q(x, h)}L${q(x2, h)}L${q(x2, h2)}L${q(x, h2)}z`, f, ex);
    const flores = (x: number, y: number, k = 1) => g(`translate(${x} ${y}) scale(${k})`, ([[-30, 2, 20], [30, 4, 20], [0, -8, 23], [-14, 26, 18], [20, 28, 17], [4, 50, 15], [-20, 54, 11], [12, 74, 10]] as [number, number, number][]).map(([a, b, q], i) => c(a, b, q, i % 2 ? FLOR2 : FLOR)).join(""), ([[-22, -14], [24, -14], [-38, 20], [38, 24], [-4, 40], [-8, 72]] as [number, number][]).map(([a, b], i) => c(a, b, 7, i % 2 ? HOJA : VERDE)).join(""));
    const copa = (x: number, y: number, k: number) => g(`translate(${x} ${y}) scale(${k})`, r(-7, -30, 14, 90, CAFE, 4), c(-36, -62, 40, VERDE), c(38, -58, 40, VERDE2), c(0, -100, 48, VERDE), c(10, -56, 42, VERDE2), c(-14, -92, 34, HOJA), c(-40, -66, 20, HOJA));
    const arco = (x: number, y: number, w: number, a: number, f = NAVY) => p(`M${x - w / 2 - 5} ${y + a}V${y + w / 2}A${w / 2 + 5} ${w / 2 + 5} 0 0 1 ${x + w / 2 + 5} ${y + w / 2}V${y + a}z`, BLANCO) + p(`M${x - w / 2} ${y + a}V${y + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${y + w / 2}V${y + a}z`, f);
    const cuerpo = (w: number, y: number, y2: number) => r(330 - w / 2, y, w, y2 - y, CR) + r(330 + w * 0.2, y, w * 0.3, y2 - y, CR2) + r(330 - w / 2, y, 8, y2 - y, BLANCO) + r(330 + w / 2 - 8, y, 8, y2 - y, "#e6ebf2");
    const repisa = (w: number, y: number, a = 13) => r(330 - w / 2, y, w, a, BLANCO, 3) + r(330 + w * 0.2, y, w * 0.3, a, GRIS, 3);
    return nube(210, 110, 0.75) + nube(470, 70, 0.7) + nube(480, 200, 0.45) +
      // Palacio Consistorial
      r(330, 352, 170, 140, CR) + r(330, 342, 170, 14, BLANCO) + r(330, 420, 170, 8, BLANCO) + arco(412, 368, 22, 48) + arco(450, 368, 22, 48) + arco(412, 440, 24, 50, CAFE) + arco(450, 440, 24, 50, CAFE) +
      cuerpo(126, 384, 492) + arco(330, 404, 50, 88, "#c8552b") + r(300, 446, 60, 6, BLANCO) + repisa(150, 374, 15) + cuerpo(112, 290, 374) + arco(306, 306, 24, 62) + arco(350, 306, 24, 62) + repisa(130, 278) + cuerpo(100, 180, 278) + c(330, 214, 23, BLANCO) + c(330, 214, 17, "#f4f7fb") + t("M330 214V202M330 214L339 218", NOCHE, 4) + arco(308, 244, 16, 30) + arco(352, 244, 16, 30) +
      repisa(132, 168, 14) + t("M270 142H390", HIERRO, 5) + rep(11, (i) => r(270 + i * 11.7, 142, 3, 27, HIERRO)) + r(300, 88, 60, 80, CR) + r(342, 88, 18, 80, CR2) + arco(316, 100, 17, 60) + arco(345, 100, 17, 60) + repisa(80, 78, 12) + p("M296 78Q298 38 330 34Q362 38 364 78z", "#e6ebf2") + p("M334 34Q362 38 364 78H342Q346 50 334 34z", GRIS) + t("M316 76Q316 50 328 36", GRIS, 4) + r(324, 20, 12, 18, "#e6ebf2", 4) + c(330, 15, 8, SOL) +
      t("M396 380L418 262", HIERRO, 5) + g("translate(472 268) rotate(5)", r(-54, 0, 54, 36, BLANCO), r(-54, 0, 23, 14, AZUL2), r(-23, 0, 23, 14, ROJO), r(-54, 22, 23, 14, ROJO), r(-23, 22, 23, 14, AZUL2)) +
      // Calle y acera
      p("M180 484H276L330 700H-60z", "#eab08c") + [0, 1, 2, 3, 4].map((i) => t(`M${192 - i * 34 - i * i * 7} ${500 + i * 15 + i * i * 6}H${281 + i * 4 + i * i * 1.5}`, "#cf8c66", 3 + i)).join("") + t("M212 486L60 660M244 486L196 660", "#cf8c66", 4) + p("M276 484H480L720 690H330z", "#5d6f88") + t("M372 500L402 545M416 566L470 648", BLANCO, 7) + p("M430 484H480L720 690H620z", "#eab08c") +
      // Casas de la izquierda
      pared(iz, 150, 196, 0, 1, MAR) + pared(iz, 150, 196, 0, 0.05, BLANCO) + pared(iz, 164, 182, 0.2, 0.42, BLANCO) + pared(iz, 164, 182, 0.58, 1, NAVY) + pared(iz, 74, 150, 0, 1, "#ff8a6b") + pared(iz, 74, 150, 0, 0.05, BLANCO) + pared(iz, 98, 126, 0.24, 0.5, "#17764a") + pared(iz, 96, 128, 0.62, 1, CAFE) + pared(iz, 101, 123, 0.65, 1, CAFE2) +
      pared(iz, -40, 74, 0, 1, "#ffd08a") + pared(iz, -40, 74, 0, 0.05, BLANCO) + pared(iz, -40, 74, 0.94, 1, "#e2a24e") + pared(iz, -2, 48, 0.5, 0.82, BLANCO) + pared(iz, 4, 42, 0.52, 0.8, NAVY) + [10, 19, 28, 37].map((x) => t(`M${iz(x, 0.51)}L${iz(x, 0.81)}`, "#c9d4e3", 4)).join("") + t(`M${iz(4, 0.66)}L${iz(42, 0.66)}`, "#c9d4e3", 4) +
      // Balcón con trinitarias
      p("M84 326L216 316V330L150 352L84 342z", BLANCO) + p("M96 344L190 336L150 372L96 380z", "#e6ebf2") + rep(10, (i) => t(`M${90 + i * 13.6} ${270 + i * 0.2}V${325 - i}`, HIERRO, 4)) + t("M84 270L216 264", HIERRO, 8) + flores(126, 292, 0.78) + flores(196, 290, 0.82) +
      // Casas de la derecha
      pared(de, 464, 520, 0, 1, "#f2803a") + pared(de, 464, 520, 0, 0.06, BLANCO) + pared(de, 484, 502, 0.2, 0.46, NAVY) + pared(de, 480, 504, 0.6, 1, CAFE2) + pared(de, 520, 616, 0, 1, SOL) + pared(de, 520, 616, 0, 0.07, BLANCO) + pared(de, 520, 616, 0.5, 0.53, BLANCO) + ([[534, 556], [578, 602]] as [number, number][]).map(([x, y]) => pared(de, x - 4, y + 4, 0.15, 0.46, BLANCO) + pared(de, x, y, 0.17, 0.45, "#17764a") + pared(de, x - 4, y + 4, 0.58, 1, BLANCO) + pared(de, x, y, 0.6, 1, ROJO)).join("") + pared(de, 616, 700, 0, 1, "#ff9fb5") + pared(de, 616, 700, 0, 0.07, BLANCO) + pared(de, 616, 700, 0.5, 0.53, BLANCO) + pared(de, 632, 668, 0.15, 0.45, BLANCO) + pared(de, 637, 663, 0.17, 0.44, AZUL) +
      copa(478, 486, 0.42) + copa(516, 510, 0.6) + copa(584, 560, 0.92) +
      // Gente, bolardos y farol
      ([[222, 492, 0.6, AZUL], [240, 490, 0.55, ROJO]] as [number, number, number, string][]).map(([x, y, k, f]) => g(`translate(${x} ${y}) scale(${k})`, r(-9, 0, 18, 30, NOCHE, 5), r(-12, -30, 24, 34, f, 8), c(0, -42, 11, "#8d5a3b"))).join("") +
      ([[283, 524, 0.42], [291, 552, 0.58], [302, 592, 0.8], [317, 646, 1.1]] as [number, number, number][]).map(([x, y, k]) => g(`translate(${x} ${y}) scale(${k})`, r(-9, -76, 18, 78, HIERRO, 5), r(-9, -76, 18, 11, SOL, 4))).join("") +
      t("M-10 236V356M-8 254H86M-6 340Q50 336 76 258", HIERRO, 10) + t("M6 316Q34 316 32 294T8 288M40 274Q44 296 58 292", HIERRO, 6) + g("translate(92 216)", t("M0 36V20", HIERRO, 10), p("M-42 -62H42L24 26H-24z", "#fff0c4"), p("M6 -62H42L24 26H4z", SOL, 'opacity="0.55"'), t("M-42 -62L-24 26H24L42 -62M0 -62V26", HIERRO, 6), p("M-52 -60Q-34 -104 0 -108Q34 -104 52 -60z", HIERRO), r(-8, -124, 16, 20, HIERRO, 5));
  })() },
  // El Obelisco del Malecón al atardecer (idea y foto de Kim, 24 dic 2026). Los colores del mural son propios.
  "santo-domingo": { fondos: [SOL], dibujo:
    r(-20, 190, 700, 200, "#ff9a5c", 0, 'opacity="0.55"') + r(-20, 270, 700, 120, "#f4716a", 0, 'opacity="0.5"') + sol(476, 226, 1.05) + p("M40 120Q110 96 180 116T320 104Q250 140 170 134T40 120z", BLANCO, 'opacity="0.55"') + p("M400 70Q470 50 540 66T640 58Q590 92 510 86T400 70z", BLANCO, 'opacity="0.55"') +
    ([[-20, 250, 70], [58, 290, 46], [112, 230, 60], [180, 282, 50], [238, 262, 44], [380, 286, 52], [440, 256, 48], [496, 300, 60], [560, 268, 44], [606, 236, 70]] as [number, number, number][]).map(([x, y, w], i) => r(x, y, w, 400 - y, i % 2 ? LEJOS2 : LEJOS, 3) + rep(3, (j) => rep(Math.floor(w / 18), (k) => r(x + 8 + k * 16, y + 14 + j * 24, 7, 11, "#ffe39a", 1)))).join("") +
    p("M-40 380Q20 340 80 372T200 368T330 372T460 366T580 372T700 360V460H-40z", VERDE2) + p("M-40 400Q60 370 160 398T360 396T540 400T700 390V480H-40z", VERDE) +
    r(-20, 424, 700, 240, NAVY) + r(-20, 418, 700, 14, "#dfe6ee") + t("M-10 480H150M500 480H660", BLANCO, 6, 'stroke-dasharray="34 24"') +
    tronco(70, 440, 78, 250, -10) + palma(80, 248, 0.62) + tronco(590, 440, 584, 230, 10) + palma(582, 228, 0.66) + tronco(182, 432, 186, 320, -4) + palma(187, 318, 0.4) +
    r(438, 412, 212, 82, SOL, 14) + r(438, 468, 212, 26, SOL3, 8) + [0, 1, 2, 3].map((i) => r(452 + i * 46, 424, 38, 32, NOCHE, 5)).join("") + c(486, 496, 17, NOCHE) + c(486, 496, 7, GRIS) + c(604, 496, 17, NOCHE) + c(604, 496, 7, GRIS) +
    e(326, 566, 232, 74, "#dfe6ee") + e(326, 558, 232, 74, ROJO) + e(326, 558, 196, 60, NOCHE) + e(326, 558, 160, 46, ROJO) + p("M326 558L190 536A160 46 0 0 1 250 518zM326 558L402 518A160 46 0 0 1 462 536zM326 558L462 580A160 46 0 0 1 402 598zM326 558L250 598A160 46 0 0 1 190 580z", NOCHE) + p("M266 556L280 530H374L388 556Q326 582 266 556z", "#dfe6ee") + p("M346 530H374L388 556Q366 566 346 568z", GRIS2) +
    p("M284 544L300 78L327 22L354 78L370 544z", CIELO) +
    p("M297 152L355 124L357 178L295 214z", "#ff8fa3") + p("M295 214L357 178L360 250L292 268z", SOL) + p("M292 268L360 250L362 316L290 344z", AZUL) + p("M290 344L362 316L365 398L288 408z", "#ff8fa3") + p("M288 408L365 398L368 474L286 486z", MAR) + p("M286 486L368 474L370 544H284z", ROJO) +
    c(324, 170, 13, BLANCO) + t("M302 240Q314 222 326 236T352 226", ROJO, 8) + p("M326 274Q344 296 326 320Q308 296 326 274z", BLANCO) + t("M298 372Q312 354 326 370T356 360", BLANCO, 8) + c(312, 446, 12, SOL) + c(342, 440, 9, BLANCO) + t("M294 520Q310 500 326 516T360 508", SOL, 8) +
    p("M327 22L354 78L370 544H340z", NOCHE, 'opacity="0.2"') + p("M327 22L354 78H300z", BLANCO) + p("M327 22L354 78H334z", GRIS) +
    r(70, 590, 120, 38, BLANCO, 12) + p("M92 592L108 564H154L172 592z", HIELO) + t("M130 566V592", GRIS2, 5) + c(98, 628, 13, NOCHE) + c(164, 628, 13, NOCHE) },
  // Punta Cana: palma, sombrilla y mar
  "la-altagracia": { fondos: [CIELO, SOL], dibujo:
    c(476, 150, 78, "#fff0c4") + c(476, 150, 58, BLANCO) + r(-20, 392, 700, 110, MAR) + t("M60 430q24-16 48 0t48 0M330 424q24-16 48 0t48 0M500 452q24-16 48 0t48 0", "#8fe0ee", 9) + p("M-40 520Q120 462 330 486T700 470V660H-40z", ARENA) + p("M300 660Q470 540 700 560V660z", ARENA2) +
    p("M150 560Q136 340 236 170L262 182Q184 350 200 560z", CAFE) + t("M160 500L196 494M158 440L198 432M164 380L204 376M178 320L216 322M200 264L234 272", CAFE2, 8) + palma(250, 172, 1.12) +
    t("M476 330L444 572", BLANCO, 13) + p("M330 372Q376 252 494 268Q606 284 618 412z", ROJO) + p("M330 372Q376 252 494 268Q420 292 404 382z", BLANCO) + p("M494 268Q560 300 540 402L474 392Q486 310 494 268z", BLANCO) + p("M494 268Q606 284 618 412L580 407Q574 310 494 268z", ROJO2) + p("M404 382Q420 292 494 268Q486 310 474 392z", ROJO) +
    p("M330 584L520 560L606 500L620 512L540 588L346 610z", BLANCO) + t("M380 604V626M540 588V616", CAFE, 11) },
  // Altos de Chavón
  "la-romana": { fondos: [SOL, AZUL], piso: true, dibujo: g("translate(24 44) scale(.925)", 
    p("M118 588V268L330 120L542 268V588z", "#c9b08a") + p("M330 120L542 268V588H460V210z", "#a98f68") + p("M232 206V96Q232 20 330 20T428 96V206L330 140z", "#dcc6a2") + p("M396 40Q428 60 428 96V206L396 184z", "#a98f68") + p("M296 142V92Q296 58 330 58T364 92V142z", NOCHE) + p("M314 116Q316 88 330 88T346 116L352 124H308z", SOL2) + r(324, -26, 12, 48, NOCHE, 3) + r(308, -14, 44, 11, NOCHE, 3) +
    p("M98 282L330 118L562 282L542 306L330 156L118 306z", "#b5482f") + c(330, 262, 42, "#dcc6a2") + c(330, 262, 30, NOCHE) + t("M330 234V290M302 262H358", "#dcc6a2", 6) +
    p("M250 588V446Q250 362 330 362T410 446V588z", "#dcc6a2") + p("M270 588V450Q270 384 330 384T390 450V588z", CAFE) + r(326, 386, 8, 202, CAFE2) + c(312, 492, 7, SOL) + c(348, 492, 7, SOL) + [[146, 340, 56], [186, 372, 44], [146, 424, 72], [160, 500, 48], [440, 350, 60], [462, 430, 52], [436, 510, 70]].map(([x, y, w]) => r(x!, y!, w!, 22, x! > 400 ? "#8f7752" : "#dcc6a2", 8)).join("") +
    p("M70 596Q28 420 74 330Q120 420 84 596z", VERDE2) + p("M590 596Q552 440 590 356Q632 440 604 596z", VERDE)) },
  // El teleférico y la loma Isabel de Torres
  "puerto-plata": { fondos: [CIELO, SOL], dibujo:
    p("M-40 660L170 300Q220 250 270 300L330 372L420 270Q470 220 520 280L700 560V660z", VERDE) + p("M220 268Q250 270 270 300L330 372L420 270Q470 220 520 280L700 560V660H380Q300 420 220 268z", VERDE2) + nube(110, 440, 0.9) + nube(560, 500, 0.8) +
    t("M-20 190L680 -10", NOCHE, 10) + g("translate(0 -6)", c(300, 98, 17, NOCHE) + c(364, 80, 17, NOCHE) + t("M300 98L364 80M332 90V170", NOCHE, 15) + r(196, 166, 290, 250, "#000", 44, 'opacity="0.14"') + r(182, 154, 290, 250, ROJO, 44) + p("M428 154Q472 154 472 198V360Q472 404 428 404H400Q440 390 440 340V210Q440 170 428 154z", ROJO2) + r(204, 196, 74, 112, NOCHE, 14) + r(290, 196, 74, 112, NOCHE, 14) + r(376, 196, 74, 112, NOCHE, 14) + [204, 290, 376].map((x) => p(`M${x + 14} 196H${x + 44}L${x + 14} 280H${x}V210Q${x} 196 ${x + 14} 196z`, "#1c4a80")).join("") + r(182, 330, 290, 22, SOL) + r(240, 140, 176, 22, NOCHE, 10)) },
  // Las playas de Samaná, con la cola de la ballena al fondo
  samana: { fondos: [CIELO, AZUL], dibujo:
    sol(520, 104, 0.8) + nube(330, 86, 0.6) + p("M700 214Q610 150 540 176Q490 190 456 236Q420 262 380 292H700z", PINO) + p("M700 250Q640 206 590 226T500 292H700z", VERDE) +
    r(-20, 288, 700, 380, "#1488c4") + p("M-40 350Q120 330 330 354T700 344V660H-40z", MAR) + p("M-40 416Q140 392 330 424T700 404V660H-40z", "#43cbd8") +
    g("translate(236 150) scale(.48)", p("M268 400Q300 340 288 262Q200 250 130 150Q104 108 60 96Q150 40 250 92Q312 126 330 196Q348 126 410 92Q510 40 600 96Q556 108 530 150Q460 250 372 262Q360 340 400 400z", NAVY), p("M330 196Q348 126 410 92Q510 40 600 96Q556 108 530 150Q460 250 372 262Q360 340 400 400H350Q340 320 330 196z", NOCHE), e(334, 404, 150, 26, BLANCO)) + ondas(250, 392, 2) + ondas(500, 344, 2) + ondas(420, 420, 3) + ondas(230, 448, 1) +
    p("M-40 470Q120 440 300 480T700 452V660H-40z", "#c6f4ee") + p("M-40 490Q120 462 300 502T700 474V660H-40z", BLANCO) + p("M-40 512Q120 486 300 526T700 498V660H-40z", "#fbe9c4") + p("M-40 600Q180 566 400 600T700 576V660H-40z", "#f0d49a") +
    tronco(40, 650, 128, 196, -30) + t("M24 580L62 586M28 508L66 514M44 436L80 444M68 364L102 372M94 292L126 300", CAFE2, 7) + palma(128, 188, 0.9) + [[560, 232, 0.2, 40], [612, 214, 0.24, 46], [654, 226, 0.2, 40]].map(([x, y, k, h]) => t(`M${x} ${y! + h!}L${x} ${y}`, CAFE, 6) + palma(x!, y!, k!)).join("") + g("translate(470 548)", e(8, 44, 96, 12, "#dcbc7c"), t("M0 44L-14 -60", CAFE2, 8), p("M-92 -26Q-84 -104 -18 -108Q54 -106 72 -48z", SOL), p("M-42 -34Q-44 -90 -18 -108Q14 -92 22 -44z", BLANCO), c(-18, -110, 6, CAFE2)) + g("translate(300 596) scale(.55)", c(0, 0, 26, "#ff8f6b"), p("M0 -50L14 -16L50 -14L22 8L32 44L0 24L-32 44L-22 8L-50 -14L-14 -16z", "#ff8f6b")) },
  // Las montañas de Jarabacoa y Constanza
  "la-vega": { fondos: [CIELO, SOL], dibujo:
    c(486, 128, 84, "#fff0c4") + c(486, 128, 62, BLANCO) + nube(150, 120, 0.8) +
    p("M-40 470L150 210Q176 176 204 210L330 370L440 236Q466 204 494 236L700 470V660H-40z", "#5b8fd6") + p("M178 186Q192 192 204 210L330 370L300 470H240Q250 300 178 186z", "#3f73bd") + p("M468 214Q482 220 494 236L700 470H560Q560 320 468 214z", "#3f73bd") +
    p("M-40 470Q80 360 230 410T480 400T700 430V660H-40z", VERDE) + p("M-40 560Q140 460 340 510T700 500V660H-40z", HOJA) +
    ([[70, 470, 1], [590, 470, 1.08], [150, 520, 0.74], [510, 510, 0.7]] as [number, number, number][]).map(([x, y, k]) => g(`translate(${x} ${y}) scale(${k})`, r(-11, 10, 22, 56, CAFE, 4), p("M0 -210L56 -110H28L74 -40H36L90 24H-90L-36 -40H-74L-28 -110H-56z", "#17764a"), p("M0 -210L56 -110H28L74 -40H36L90 24H0z", "#0f5c38"))).join("") +
    r(388, 330, 34, 70, "#8f5a28", 4) + r(232, 414, 200, 130, ARENA2) + r(372, 414, 60, 130, "#c99f58") + rep(4, (i) => r(232, 436 + i * 28, 200, 6, "#c99f58")) + p("M332 316L464 424H200z", ROJO) + p("M332 316L464 424H372z", ROJO2) + r(300, 456, 60, 88, CAFE, 6) + c(348, 502, 5, SOL) + r(250, 452, 36, 40, SOL, 5) + r(376, 452, 38, 40, SOL, 5) + t("M268 452V492M395 452V492", CAFE, 5) + c(405, 306, 13, BLANCO, 'opacity="0.9"') + c(424, 280, 18, BLANCO, 'opacity="0.8"') + c(450, 248, 24, BLANCO, 'opacity="0.7"') +
    p("M296 544H364Q392 590 470 650H190Q280 590 296 544z", ARENA) + ([[60, 590, ROJO], [110, 610, SOL], [150, 580, BLANCO], [500, 588, SOL], [550, 608, ROJO], [600, 580, BLANCO]] as [number, number, string][]).map(([x, y, f]) => [0, 72, 144, 216, 288].map((q) => g(`rotate(${q} ${x} ${y})`, c(x, y - 11, 8, f))).join("") + c(x, y, 6, SOL3)).join("") },
  // El puente sobre el río Higuamo
  "san-pedro-de-macoris": { fondos: [CIELO, SOL], dibujo:
    sol(130, 140, 0.9) + nube(520, 110, 0.7) + p("M-40 420Q60 340 170 372T400 364T700 350V480H-40z", VERDE) + p("M360 380Q520 330 700 350V480H360z", VERDE2) + r(-20, 436, 700, 220, MAR) + r(-20, 540, 700, 120, MAR2) +
    [0, 1, 2, 3, 4, 5].map((i) => t(`M330 ${84 + i * 34}L${40 + i * 48} 392M330 ${84 + i * 34}L${620 - i * 48} 392`, BLANCO, 6)).join("") +
    p("M300 560L318 60Q330 44 342 60L360 560z", BLANCO) + p("M330 50Q338 50 342 60L360 560H332z", GRIS) + r(120, 400, 26, 130, GRIS) + r(516, 400, 26, 130, GRIS2) + r(-20, 384, 700, 30, NAVY) + r(-20, 384, 700, 9, SOL) + r(-20, 414, 700, 8, NOCHE) +
    r(176, 352, 74, 32, ROJO, 8) + r(188, 336, 44, 24, ROJO2, 8) + r(194, 341, 14, 14, HIELO, 3) + r(212, 341, 14, 14, HIELO, 3) + c(194, 384, 9, NOCHE) + c(234, 384, 9, NOCHE) + r(430, 340, 100, 44, SOL, 8) + [440, 464, 488].map((x) => r(x, 348, 18, 16, NOCHE, 3)).join("") + c(452, 384, 9, NOCHE) + c(508, 384, 9, NOCHE) +
    ondas(40, 470, 2) + ondas(420, 484, 3) + ondas(60, 600, 3) + p("M400 556H600Q590 604 552 604H446Q412 600 400 556z", ROJO) + p("M400 556H600L596 572H405z", BLANCO) + t("M500 556V486", CAFE, 9) + p("M508 486L566 540H508z", BLANCO) + ondas(390, 616, 4) },
  // Playa Palenque: el kiosco de la playa
  "san-cristobal": { fondos: [CIELO, SOL], dibujo:
    sol(150, 150) + nube(440, 100, 0.8) + r(-20, 330, 700, 160, MAR) + ondas(40, 376, 3) + ondas(210, 420, 2) + ondas(520, 372, 2) + p("M-40 480Q120 440 330 462T700 446V660H-40z", ARENA) + p("M-40 590Q180 540 380 574T700 556V660H-40z", ARENA2) +
    tronco(110, 560, 150, 250, -30) + palma(152, 246, 0.86) +
    r(318, 290, 16, 260, CAFE) + r(566, 290, 16, 260, CAFE2) + r(334, 300, 232, 130, NOCHE, 0, 'opacity="0.2"') + r(300, 424, 300, 20, CAFE2, 6) + r(312, 444, 276, 112, ROJO) + [0, 1, 2].map((i) => r(340 + i * 92, 444, 46, 112, BLANCO)).join("") + r(540, 444, 48, 112, "#000", 0, 'opacity="0.12"') +
    p("M264 316Q360 260 420 176H480Q540 260 636 316Q600 338 576 322Q548 344 520 324Q486 346 450 326Q414 346 380 324Q352 344 324 322Q296 338 264 316z", SOL3) + p("M450 176H480Q540 260 636 316Q600 338 576 322Q548 344 520 324Q500 336 478 334Q500 250 450 176z", "#b9780c") + t("M400 232L370 296M446 200V300M500 232L532 296", CAFE, 6) +
    c(380, 402, 24, VERDE) + r(377, 366, 6, 26, ROJO, 3) + c(436, 402, 24, SOL) + r(490, 380, 24, 44, HIELO, 5) + r(526, 372, 24, 52, SOL, 5) },
  // La reserva Loma Quita Espuela: la loma entre nubes, el río y un rancho
  duarte: { fondos: [CIELO, SOL, HIELO], dibujo:
    sol(520, 106, 0.85) + monte(90, 170, 240, 220, LEJOS, LEJOS2) + monte(590, 190, 210, 200, LEJOS, LEJOS2) + monte(310, 70, 300, 330, PINO, PINO2) + p("M306 78Q330 150 300 210T330 340L250 400H60z", VERDE, 'opacity=".55"') +
    nube(170, 214, 0.92) + nube(470, 236, 0.86) + nube(320, 178, 0.5) + p("M-40 380Q110 316 290 356T700 334V660H-40z", VERDE) + p("M360 366Q540 316 700 334V660H420z", VERDE2) +
    [[30, 372, 0.8], [100, 356, 0.62], [600, 350, 0.8], [650, 372, 0.7]].map(([x, y, k]) => arbol(x!, y!, k!)).join("") + t("M536 412Q548 340 546 262", CAFE, 14) + palma(546, 262, 0.42) +
    p("M330 352Q380 392 300 430Q190 480 250 546Q290 600 200 660H560Q590 570 450 520Q370 484 430 440Q470 396 372 352z", MAR) + p("M352 352Q420 392 352 440Q280 490 350 550Q410 600 370 660H560Q590 570 450 520Q370 484 430 440Q470 396 372 352z", "#3cc6d6") + ondas(300, 470, 1) + ondas(290, 540, 2) + ondas(280, 606, 3) +
    roca(236, 520, 0.6) + roca(480, 506, 0.56) + roca(196, 618, 0.85) + roca(566, 606, 0.9) + roca(400, 452, 0.36) +
    g("translate(118 520)", e(6, 6, 116, 14, VERDE2), r(-70, -86, 140, 90, "#c98a4b"), r(28, -86, 42, 90, "#a56c33"), r(-22, -58, 42, 62, CAFE2, 3), r(-60, -62, 28, 28, SOL, 3), r(-98, -84, 11, 92, CAFE, 3), r(88, -84, 11, 92, CAFE2, 3), p("M-122 -76L-56 -160H60L124 -76z", "#d9a441"), p("M28 -76L60 -160L124 -76z", "#b9812b"), t("M-86 -84L-44 -150M-44 -84L-16 -150M0 -84L8 -150M46 -84L36 -150", "#b9812b", 6)) +
    c(560, 452, 9, "#ff8fb1") + c(596, 474, 8, SOL) + c(528, 470, 7, BLANCO) + c(30, 590, 9, "#ff8fb1") + c(70, 606, 8, SOL) },
  // Los ríos de Bonao, con su puente colgante
  "monsenor-nouel": { fondos: [CIELO, SOL], dibujo:
    sol(500, 116, 0.8) + nube(130, 100, 0.7) + monte(170, 130, 250, 300, LEJOS, LEJOS2) + monte(470, 180, 260, 260, LEJOS, LEJOS2) + p("M-40 400Q80 300 220 360T460 350T700 330V660H-40z", VERDE) + p("M400 366Q560 320 700 330V660H440z", VERDE2) +
    p("M276 366Q330 430 250 480Q130 550 70 660H600Q560 560 440 500Q360 450 372 366z", MAR) + p("M330 366Q372 440 330 490Q290 560 330 660H600Q560 560 440 500Q360 450 372 366z", MAR2) + ondas(290, 470, 1) + ondas(200, 560, 2) + ondas(380, 550, 2) + ondas(250, 616, 3) +
    arbol(60, 420, 1.1) + arbol(590, 424, 1.15) + arbol(150, 396, 0.7) + arbol(500, 392, 0.7) + r(98, 330, 20, 120, CAFE, 4) + r(528, 330, 20, 120, CAFE2, 4) +
    t("M108 344Q324 440 538 344", CAFE2, 8) + t("M108 410Q324 500 538 410", CAFE, 20) + [160, 214, 268, 324, 380, 434, 486].map((x) => { const q = 1 - ((x - 323) / 215) ** 2; return t(`M${x} ${344 + 47 * q}V${410 + 44 * q}`, CAFE2, 6); }).join("") + t("M128 414Q324 496 518 414", "#c99f58", 6, 'stroke-dasharray="2 20"') +
    roca(110, 600, 1) + roca(560, 590, 1.1) + roca(300, 520, 0.55) + roca(440, 604, 0.6) },
  // El columpio de Montaña Redonda
  "el-seibo": { fondos: [CIELO, SOL], dibujo:
    c(500, 120, 60, BLANCO, 'opacity="0.85"') + r(-20, 380, 700, 90, MAR) + p("M-40 470Q60 380 200 420T440 400T700 440V660H-40z", HOJA) + p("M-40 560Q140 440 330 480T700 520V660H-40z", VERDE) + p("M330 480Q520 490 700 520V660H300Q420 560 330 480z", VERDE2) +
    t("M140 556L196 40M250 548L196 40M470 548L526 40M580 556L526 40", CAFE, 21) + t("M176 40H546", CAFE2, 26) + t("M300 48L262 396M446 48L408 396", NOCHE, 8) + g("rotate(4 336 400)", r(236, 392, 200, 26, SOL2, 8), r(236, 408, 200, 12, SOL3, 6)) + nube(110, 330, 0.62) + nube(590, 290, 0.5) },
  // La bahía de Azua: yola de pescadores y cactus del sur
  azua: { fondos: [SOL, CIELO], dibujo:
    c(330, 210, 104, "#fff0c4") + c(330, 210, 78, BLANCO) + nube(120, 110, 0.7) + nube(520, 90, 0.6) +
    p("M-40 330L90 214Q116 194 142 216L270 330z", "#5b8fd6") + p("M400 330L520 226Q544 208 568 228L700 330z", "#5b8fd6") + p("M116 204Q130 204 142 216L270 330H190Q180 250 116 204z", "#3f73bd") + p("M544 216Q556 218 568 228L700 330H620Q610 260 544 216z", "#3f73bd") +
    r(-40, 326, 740, 340, MAR) + t("M40 372q24-13 48 0t48 0M480 380q24-13 48 0t48 0M220 356q20-11 40 0t40 0", "#8fe0ee", 9) +
    t("M424 300L520 470", CAFE, 12) + p("M126 398Q320 440 530 376Q520 470 440 496H226Q150 480 126 398z", ROJO) + p("M126 398Q320 440 530 376L524 408Q320 470 136 430z", BLANCO) + p("M146 452Q320 486 510 440Q490 480 440 496H226Q170 484 146 452z", AZUL2) + r(240, 398, 34, 26, CAFE, 4) + r(360, 394, 34, 26, CAFE, 4) +
    t("M120 500q26-14 52 0t52 0t52 0t52 0t52 0t52 0t52 0", "#8fe0ee", 11) +
    p("M-40 560Q140 500 330 540T700 520V680H-40z", ARENA) + p("M-40 610Q180 560 380 600T700 580V680H-40z", ARENA2) +
    ([[70, 590, 1], [578, 580, 0.86]] as [number, number, number][]).map(([x, y, k]) => g(`translate(${x} ${y}) scale(${k})`, t("M-4 -90H-52V-150M4 -60H54V-128", VERDE, 32) + r(-24, -230, 48, 240, VERDE, 24) + r(2, -230, 22, 240, VERDE2, 11) + t("M-10 -196V-20", HOJA, 6) + c(0, -232, 13, ROJO) + c(-52, -164, 9, ROJO) + c(54, -142, 9, ROJO))).join("") },
  // Salto de agua
  "monte-plata": { fondos: [CIELO, SOL], dibujo:
    p("M-40 120Q80 40 200 100L240 180V600H-40z", VERDE) + p("M700 90Q560 20 440 96L400 180V600H700z", VERDE2) + p("M120 170Q190 150 250 190V600H100z", "#6b5a45") + p("M540 160Q460 150 390 190V600H560z", "#54452f") + p("M236 170H404V560H236z", "#bfe9f5") + p("M236 170Q320 130 404 170V200H236z", BLANCO) + [[258, 210, 250], [294, 190, 330], [330, 230, 260], [366, 200, 320]].map(([x, y, a]) => r(x!, y!, 14, a!, BLANCO, 7)).join("") +
    e(320, 580, 330, 66, MAR) + e(320, 548, 150, 34, BLANCO) + c(226, 540, 28, BLANCO) + c(414, 540, 30, BLANCO) + c(280, 520, 30, BLANCO) + c(360, 518, 34, BLANCO) + t("M80 596q26-14 52 0t52 0M440 600q26-14 52 0t52 0", "#8fe0ee", 10) + c(80, 500, 58, HOJA) + c(20, 540, 60, VERDE) + c(576, 496, 60, VERDE) + c(630, 540, 56, HOJA) + p("M196 100Q170 20 90 10Q100 90 196 100z", HOJA) + p("M452 96Q470 10 560 -4Q556 80 452 96z", VERDE) },
  // El río Yaque del Norte entre los sembrados
  valverde: { fondos: [CIELO, SOL], dibujo:
    sol(150, 130, 0.9) + nube(470, 100, 0.8) + monte(110, 210, 220, 170, LEJOS, LEJOS2) + monte(350, 170, 260, 210, LEJOS, LEJOS2) + monte(570, 220, 200, 160, LEJOS, LEJOS2) + r(-20, 350, 700, 310, VERDE) +
    p("M-40 350H200L120 420H-40z", HOJA) + p("M-40 420H120L20 520H-40z", SOL) + p("M430 350H700V410H470z", HOJA) + p("M470 410H700V490H540z", SOL2) + p("M540 490H700V660H620z", HOJA) + p("M200 350H300L260 420H120z", VERDE2) +
    [0, 1, 2, 3].map((i) => t(`M${-20 + i * 46} 408L${40 + i * 40} 360`, VERDE, 7)).join("") + [0, 1, 2].map((i) => t(`M${500 + i * 60} 480L${490 + i * 56} 418`, SOL3, 7)).join("") + [0, 1, 2].map((i) => t(`M${450 + i * 76} 402L${440 + i * 72} 358`, VERDE, 7)).join("") +
    p("M330 350Q440 390 330 430Q150 480 190 560Q210 610 160 660H480Q520 580 400 530Q340 500 430 450Q540 390 372 350z", MAR) + p("M356 350Q490 390 380 440Q270 490 330 550Q400 600 360 660H480Q520 580 400 530Q340 500 430 450Q540 390 372 350z", MAR2) + ondas(250, 500, 1) + ondas(240, 580, 2) + ondas(270, 630, 2) +
    [[70, 640, 1], [590, 640, 0.95]].map(([x, y, k]) => g(`translate(${x} ${y}) scale(${k})`, p("M-14 20Q-8 -60 -12 -110H14Q10 -60 18 20z", HOJA), g("translate(0 -110)", [-150, -112, -68, -30].map((a, i) => g(`rotate(${a})`, p("M0 0Q50 -46 150 -14Q60 40 0 0z", i % 2 ? PINO : VERDE2), t("M6 0Q70 -12 136 -12", HOJA, 5))).join("")), t("M10 -104Q44 -90 40 -62", CAFE, 8), [0, 1, 2].map((i) => t(`M${28 + i * 12} -56q-6 16 4 30`, SOL, 13)).join(""))).join("") },
  // Las dunas de Baní
  peravia: { fondos: [CIELO, HIELO], dibujo:
    sol(480, 130) + nube(170, 110, 0.85) + monte(90, 210, 180, 130, LEJOS, LEJOS2) + monte(260, 240, 150, 100, LEJOS, LEJOS2) + r(-20, 310, 700, 90, MAR) + ondas(300, 340, 3) + ondas(520, 362, 2) +
    p("M-40 380Q90 330 210 372T470 380T700 340V660H-40z", "#f7e2b4") + p("M-40 470Q60 400 190 330Q250 390 350 430T700 440V660H-40z", ARENA) + p("M190 330Q250 390 350 430T700 440V520Q420 560 300 500Q200 440 190 330z", ARENA2) +
    p("M-40 560Q180 540 330 470Q400 420 470 400Q500 470 700 510V660H-40z", "#f7cf7e") + p("M470 400Q500 470 700 510V660H420Q560 560 470 400z", SOL3, 'opacity="0.75"') + t("M20 610Q160 600 290 540M90 640Q230 620 350 556M-10 520Q70 490 130 440", SOL3, 7, 'opacity="0.6"') +
    [[330, 600], [352, 570], [366, 538], [386, 510], [398, 480]].map(([x, y], i) => e(x! + (i % 2 ? 9 : -9), y!, 9 - i, 5, CAFE, 'opacity="0.55"')).join("") + g("translate(110 420)", t("M0 40Q-6 10 -30 -6M0 40V-20M0 40Q8 8 34 -4", VERDE2, 9)) + g("translate(590 600)", t("M0 40Q-6 0 -36 -16M0 40V-34M0 40Q8 0 40 -14M0 40Q-20 20 -46 18", VERDE2, 10)) },
  // La costa de San Rafael: la montaña cae al mar
  barahona: { fondos: [SOL, CIELO], dibujo:
    sol(500, 130) + nube(400, 250, 0.6) + r(-20, 330, 700, 330, MAR) + p("M330 330H700V430Q520 400 330 330z", MAR2) + ondas(470, 380, 3, ESPUMA) + ondas(400, 440, 2) + ondas(520, 500, 2) + ondas(420, 560, 3) +
    p("M-40 60Q60 20 130 90Q200 110 240 200Q330 250 372 340Q300 420 240 500L200 660H-40z", VERDE) + p("M130 90Q200 110 240 200Q330 250 372 340Q300 420 240 500L200 660H120Q240 420 200 300Q190 180 130 90z", VERDE2) + t("M20 130Q70 230 40 330M110 200Q140 270 120 350", PINO, 12) +
    p("M372 340Q400 380 330 440Q270 500 300 580Q310 630 290 660H150Q190 560 240 480Q300 400 372 340z", BLANCO) + p("M352 356Q366 384 306 430Q240 500 262 580Q270 630 250 660H130Q170 560 220 480Q280 400 352 356z", ARENA) +
    t("M-30 420Q100 400 170 450Q180 500 60 560T-40 640", GRIS2, 40) + t("M-30 420Q100 400 170 450Q180 500 60 560T-40 640", BLANCO, 5, 'stroke-dasharray="18 18"') +
    [[60, 380], [110, 384], [196, 400], [250, 372], [24, 500]].map(([x, y], i) => arbol(x!, y!, 0.5 + (i % 3) * 0.08)).join("") + p("M470 486H580Q572 520 546 520H498Q478 516 470 486z", ROJO) + r(470, 482, 110, 10, BLANCO, 4) + t("M526 482V400", CAFE, 8) + p("M534 404L584 470H534zM518 414V470H480z", BLANCO) },
  // Las playas de Gaspar Hernández: hamaca entre palmas
  espaillat: { fondos: [SOL, CIELO], dibujo:
    sol(326, 230, 1.1) + ave(200, 120) + ave(260, 90, 0.7) + r(-20, 330, 700, 170, MAR) + r(-20, 330, 700, 40, MAR2) + ondas(250, 390, 3) + ondas(180, 440, 2) + p("M-40 486Q60 456 170 480T400 476T700 470V520H-40z", BLANCO) + p("M-40 504Q60 474 170 498T400 494T700 488V660H-40z", ARENA) + p("M-40 610Q200 566 420 590T700 574V660H-40z", ARENA2) +
    tronco(110, 600, 96, 170, 26) + tronco(540, 600, 556, 200, -26) + t("M106 540L142 536M112 470L148 466M112 400L146 396M106 330L138 326M508 540L548 544M506 470L544 474M514 400L548 404M528 330L560 334", CAFE2, 7) + palma(98, 166, 0.92) + palma(556, 196, 0.86) +
    t("M130 384L200 430M530 392L460 432", BLANCO, 7) + p("M190 424Q326 590 470 426Q440 560 326 566Q220 556 190 424z", ROJO) + p("M222 470Q250 540 300 562L340 566Q270 530 244 484zM350 566Q410 556 440 484L420 500Q390 550 350 566z", BLANCO) + t("M190 424Q326 540 470 426", ROJO2, 9) },
  // El Morro
  "monte-cristi": { fondos: [SOL, CIELO], dibujo:
    c(150, 190, 82, BLANCO, 'opacity="0.9"') + p("M60 470L176 250Q186 226 214 224H500Q530 224 544 250L680 470z", "#c98a4b") + p("M420 224H500Q530 224 544 250L680 470H470z", "#a56c33") + p("M176 250Q186 226 214 224H500Q530 224 544 250L556 270Q500 262 470 282T390 270T300 286T210 268T164 272z", HOJA) + t("M230 300L200 450M300 310L286 460M376 300L380 450M450 310L486 450M530 300L590 440", "#8f5a28", 11) +
    p("M-40 460Q60 430 160 460T360 456T560 460T720 456V660H-40z", MAR) + p("M-40 540Q60 510 160 540T360 536T560 540T720 536V660H-40z", MAR2) + t("M80 500q26-14 52 0t52 0M400 504q26-14 52 0t52 0M220 590q26-14 52 0t52 0", "#8fe0ee", 10) + p("M430 560H560Q548 604 500 604H460Q438 600 430 560z", BLANCO) + t("M492 556V430", CAFE, 9) + p("M500 436V544H574z", BLANCO) + p("M484 456V544H440z", ROJO) },
  // La presa de Monción entre pinos
  "santiago-rodriguez": { fondos: [CIELO, SOL], dibujo:
    sol(140, 120, 0.85) + nube(470, 90, 0.75) + monte(100, 160, 230, 220, LEJOS, LEJOS2) + monte(560, 130, 250, 250, LEJOS, LEJOS2) + monte(340, 170, 220, 200, LEJOS, LEJOS2) + r(-20, 330, 700, 110, MAR) + ondas(180, 356, 2) + ondas(370, 350, 2) +
    p("M110 372Q330 420 550 372L500 590Q330 620 160 590z", "#dfe6ee") + p("M400 396Q480 390 550 372L500 590Q450 602 400 604z", GRIS2) + p("M100 360Q330 410 560 360V384Q330 434 100 384z", BLANCO) + t("M150 440Q330 480 510 440M160 500Q330 536 500 500", GRIS, 6) +
    [250, 330, 410].map((x) => r(x - 24, 410, 48, 34, NOCHE, 8) + p(`M${x - 18} 440H${x + 18}L${x + 26} 610H${x - 26}z`, "#bfe9f5") + t(`M${x - 4} 460V590M${x + 10} 480V600`, BLANCO, 6)).join("") +
    p("M-40 330Q60 320 120 372L180 600L200 660H-40z", VERDE) + p("M700 320Q600 320 540 372L480 600L460 660H700z", VERDE2) + p("M150 600Q330 580 510 600L560 660H110z", MAR2) + [230, 290, 350, 410, 450].map((x, i) => c(x, 612 + (i % 2) * 8, 26, BLANCO)).join("") + ondas(200, 646, 5) +
    pino(50, 450, 0.8) + pino(110, 540, 0.72) + pino(30, 610, 0.95) + pino(600, 440, 0.82) + pino(550, 540, 0.7) + pino(620, 610, 0.95) },
  // La montaña de Hondo Valle, con su carretera
  "elias-pina": { fondos: [SOL, CIELO], dibujo:
    sol(170, 150) + nube(480, 90, 0.8) + monte(80, 230, 230, 240, LEJOS, LEJOS2) + monte(560, 190, 230, 280, LEJOS, LEJOS2) + monte(350, 110, 330, 420, VERDE, VERDE2) + p("M-40 500Q140 420 330 470T700 450V660H-40z", HOJA) +
    t("M330 660Q340 590 470 560Q590 526 440 490Q230 458 300 410Q440 380 400 340Q300 312 340 276Q384 256 360 220", ARENA, 24) + t("M330 660Q340 590 470 560", ARENA, 44) + t("M470 560Q590 526 440 490", ARENA, 34) +
    nube(150, 400, 0.7) + nube(560, 370, 0.7) + casita(170, 560, 1.15, CIELO, "#6fa6ea") + casita(590, 480, 0.7, SOL, SOL2) + pino(70, 560, 0.62) + pino(40, 620, 0.8) + pino(250, 540, 0.4) + pino(600, 610, 0.86) + pino(500, 640, 0.6) + pino(250, 380, 0.24) + pino(460, 420, 0.28) + pino(490, 440, 0.24) + pino(290, 330, 0.18) +
    g("translate(400 470)", r(-34, -26, 60, 24, ROJO, 6), p("M-20 -26L-10 -44H14L22 -26z", HIELO), c(-20, 0, 8, NOCHE), c(14, 0, 8, NOCHE)) },
  // El faro del Cabo Francés Viejo, en Cabrera
  "maria-trinidad-sanchez": { fondos: [CIELO, SOL], dibujo:
    sol(150, 140) + ave(300, 130) + ave(250, 200, 0.7) + r(-20, 380, 700, 280, MAR) + p("M-40 520Q80 490 200 516T460 520V660H-40z", MAR2) + ondas(40, 420, 3) + ondas(20, 480, 2) + ondas(190, 460, 1) +
    p("M700 270H440Q330 276 320 320Q350 380 330 440Q370 500 340 560L360 660H700z", "#a98f68") + p("M700 340H470Q440 430 480 500Q460 580 490 660H700z", "#8f7752") + t("M356 420Q400 430 420 420M370 520Q410 530 430 516M520 440H580M530 560H600", "#dcc6a2", 9) + p("M700 250H430Q310 250 304 306Q330 340 380 322Q430 350 480 326Q540 352 600 326L700 344z", VERDE) + p("M520 250H700V344L600 326Q560 344 520 338z", VERDE2) +
    p("M432 270L450 100H526L544 270z", BLANCO) + p("M500 100H526L544 270H506z", GRIS) + p("M445 146L448 116H528L531 146zM438 212L441 178H535L538 212z", ROJO) + p("M502 116H528L531 146H503zM504 178H535L538 212H505z", ROJO2) + r(474, 230, 26, 40, NAVY, 10) + r(436, 88, 104, 16, NOCHE, 5) + r(456, 44, 64, 46, NOCHE, 4) + r(463, 50, 22, 34, "#fff0c4", 2) + r(491, 50, 22, 34, "#fff0c4", 2) + p("M450 48Q456 16 488 10Q520 16 526 48z", ROJO) + arbol(612, 262, 0.7) +
    p("M250 606Q280 540 330 566Q350 530 384 560Q410 580 392 620H250z", BLANCO) + c(262, 560, 9, BLANCO) + c(300, 526, 11, BLANCO) + ondas(20, 580, 3) + ondas(90, 626, 3) },
  // La cordillera y la presa de Sabaneta
  "san-juan": { fondos: [CIELO, AZUL], dibujo:
    sol(130, 120, 0.8) + monte(90, 220, 230, 220, LEJOS, LEJOS2) + monte(590, 200, 220, 240, LEJOS, LEJOS2) + monte(350, 70, 290, 370, VERDE, VERDE2) + monte(200, 210, 170, 220, PINO, PINO2) + t("M318 150Q300 210 262 250M352 170Q340 220 350 262", HOJA, 9) +
    nube(180, 280, 0.9) + nube(520, 290, 1) + nube(350, 330, 0.9) + p("M-40 400Q100 340 260 372T700 360V480H-40z", VERDE) + p("M400 372Q560 350 700 360V480H400z", VERDE2) + r(-20, 420, 700, 240, MAR) + p("M200 420H500L430 520H270z", "#7ab6e8", 'opacity="0.6"') + ondas(80, 460, 2) + ondas(440, 470, 3) + ondas(240, 540, 3) + ondas(420, 590, 2) +
    p("M-40 660V540Q80 520 170 580Q230 620 240 660z", HOJA) + p("M700 660V530Q580 520 500 590Q450 630 450 660z", HOJA) + pino(60, 560, 1.05) + pino(160, 610, 0.66) + pino(590, 560, 1.1) + pino(490, 620, 0.6) },
  // Las mariposas sobre las pozas turquesa de Río Partido
  "hermanas-mirabal": { fondos: [CIELO, SOL, HIELO], dibujo:
    sol(500, 96, 0.7) + monte(120, 90, 260, 260, PINO, PINO2) + monte(540, 130, 240, 230, PINO, PINO2) + monte(330, 120, 200, 220, VERDE, VERDE2) + c(20, 330, 90, VERDE) + c(110, 316, 64, VERDE2) + c(620, 330, 96, VERDE) + c(536, 316, 62, VERDE2) +
    p("M-40 356Q90 310 222 330L250 470L-40 560z", "#e7e2d3") + p("M700 350Q560 306 424 330L396 470L700 560z", "#e7e2d3") + p("M222 330L250 470L120 520L150 400z", "#c9c2ae") + p("M424 330L396 470L530 520L500 400z", "#c9c2ae") + t("M20 390Q90 366 140 376M640 392Q580 366 520 378", "#c9c2ae", 9) +
    p("M222 326Q320 300 424 326L402 480H246z", "#5fd6e0") + [[246, 332, 130], [286, 322, 150], [326, 320, 140], [364, 324, 152]].map(([x, y, a]) => r(x!, y!, 16, a!, BLANCO, 8)).join("") +
    p("M-40 540Q120 452 326 456T700 540V660H-40z", "#1fbcca") + p("M-40 588Q140 520 330 520T700 590V660H-40z", "#17a3b8") + e(324, 474, 108, 22, BLANCO) + c(250, 470, 20, BLANCO) + c(398, 470, 20, BLANCO) + ondas(110, 548, 2) + ondas(410, 546, 2) + ondas(250, 604, 3) + roca(60, 610, 0.9) + roca(596, 612, 0.95) + roca(130, 636, 0.55) +
    [[158, 190, 0.7, -14, "#8a35e0", "#6a1fc0", "#cc9cff"], [512, 236, 0.5, 18, SOL, SOL3, "#fff0c4"], [520, 474, 0.44, -10, ROJO, ROJO2, "#ff9d92"]].map(([x, y, k, a, f, f2, f3]) => g(`translate(${x} ${y}) rotate(${a}) scale(${k})`,
      p("M0 -10C-40 -150 -190 -190 -186 -80C-184 0 -90 30 0 20z", f as string), p("M0 -10C40 -150 190 -190 186 -80C184 0 90 30 0 20z", f as string), p("M0 10C-100 20 -160 80 -110 140C-60 180 -10 100 0 40z", f2 as string), p("M0 10C100 20 160 80 110 140C60 180 10 100 0 40z", f2 as string),
      p("M-20 -20C-60 -110 -150 -130 -146 -76C-142 -24 -80 -4 -20 -6z", f3 as string), p("M20 -20C60 -110 150 -130 146 -76C142 -24 80 -4 20 -6z", f3 as string), c(-82, 92, 21, f3 as string), c(82, 92, 21, f3 as string),
      t("M0 -60Q-14 -110 -46 -130M0 -60Q14 -110 46 -130", NOCHE, 8), r(-11, -66, 22, 156, NOCHE, 11), c(0, -66, 16, NOCHE))).join("") },
  // Bahía de las Águilas: agua transparente, arena blanca, farallones y cactus
  pedernales: { fondos: [CIELO, SOL], dibujo:
    sol(196, 110, 0.85) + nube(420, 80, 0.62) + ave(300, 150, 0.8) + ave(356, 122, 0.6) +
    r(-20, 236, 700, 430, "#1488c4") + p("M-40 296Q120 276 330 300T700 290V660H-40z", MAR) + p("M-40 366Q140 340 330 372T700 356V660H-40z", "#3cc6d6") + p("M-40 450Q120 424 300 452T700 424V660H-40z", "#7fe3e2") +
    p("M700 96H560Q520 100 508 130L488 176Q452 182 440 214L424 262Q470 276 520 270T700 286z", "#e9c58c") + p("M700 96H610Q596 150 612 196T600 276L700 286z", "#cf9f61") + t("M540 140L522 244M582 130L570 256M640 140L650 262M476 204L466 256", "#b9854a", 9) + p("M700 70Q620 60 566 92Q530 96 520 122Q590 116 700 128z", VERDE) + p("M484 178Q458 170 438 208Q470 204 500 196z", VERDE2) +
    p("M700 408Q560 420 470 486Q400 540 250 560Q90 574 -40 640V680H700z", "#c6f4ee") + p("M700 432Q576 444 492 508Q420 562 262 584Q110 598 -40 660V680H700z", BLANCO) + p("M700 462Q600 470 520 532Q446 588 290 608Q150 622 40 680H700z", "#fbeed0") +
    e(236, 436, 122, 16, "#1488a8", 'opacity=".3"') + p("M112 366Q236 392 366 356Q348 416 300 420H176Q132 414 112 366z", BLANCO) + p("M118 380Q236 406 360 372L352 390Q236 420 128 396z", AZUL) + t("M176 384H214M262 384H300", CAFE, 9) + t("M290 384L352 446", CAFE2, 7) + ondas(60, 330, 2) + ondas(300, 480, 2) + ondas(60, 510, 2) +
    [[560, 566, 0.86], [452, 612, 0.5]].map(([x, y, k]) => g(`translate(${x} ${y}) scale(${k})`, e(6, 24, 74, 14, "#e2bd78"), t("M0 20V-150M-2 -30H-50V-92M2 -60H50V-124", PINO, 34), t("M8 14V-146M58 -66V-120M-42 -34V-88", VERDE, 8), c(0, -170, 11, "#ff8fb1"))).join("") },
  // El lago Enriquillo y la isla Cabritos
  independencia: { fondos: [SOL, CIELO], dibujo:
    sol(330, 226, 1.2) + monte(60, 160, 260, 200, LEJOS, LEJOS2) + monte(590, 150, 250, 210, LEJOS, LEJOS2) + r(-20, 350, 700, 310, MAR) + r(-20, 500, 700, 160, MAR2) + [0, 1, 2, 3].map((i) => r(276 + i * 10, 366 + i * 24, 108 - i * 20, 9, "#fff0c4", 5)).join("") +
    p("M330 414Q380 372 450 380Q540 366 610 410Q640 424 610 432H350Q316 430 330 414z", ARENA2) + p("M350 410Q390 366 450 376Q540 360 596 408Q520 396 470 404Q410 396 350 410z", VERDE) + [[420, 380, 0.34], [500, 376, 0.42], [560, 392, 0.3]].map(([x, y, k]) => g(`translate(${x} ${y}) scale(${k})`, t("M-4 -70H-52V-130M4 -50H54V-118", PINO, 32), r(-24, -200, 48, 220, PINO, 24))).join("") +
    ondas(40, 400, 3) + ondas(420, 470, 3) + ondas(60, 470, 2) + ondas(420, 560, 4) +
    p("M-40 660V566Q60 520 170 560Q260 590 300 660z", ARENA) + p("M-40 660V610Q80 580 200 660z", ARENA2) + [0, 1, 2, 3, 4, 5].map((i) => p(`M${128 + i * 22} ${590 - i * 20}H${270 + i * 10}L${280 + i * 10} ${576 - i * 20}H${142 + i * 22}z`, i % 2 ? "#c99f58" : SOL3)).join("") + r(262, 480, 12, 96, CAFE) + r(326, 440, 12, 80, CAFE2) + t("M252 484L332 444", CAFE, 9) +
    t("M560 640V500M560 570L610 520M560 540L516 500M610 520V486", CAFE2, 13) + ave(150, 110) + ave(210, 76, 0.7) + ave(470, 90, 0.8) },
  // La sierra y el balneario Las Marías, en Neiba
  bahoruco: { fondos: [SOL, CIELO], dibujo:
    sol(480, 120, 0.85) + nube(130, 90, 0.7) + monte(110, 150, 240, 240, PINO, PINO2) + monte(540, 190, 230, 220, PINO, PINO2) + monte(320, 90, 260, 310, VERDE, VERDE2) + p("M-40 390Q100 340 330 366T700 360V660H-40z", HOJA) +
    arbol(60, 400, 1) + arbol(590, 396, 1.05) + arbol(170, 380, 0.7) + tronco(470, 420, 476, 290, 8) + palma(476, 288, 0.46) +
    e(326, 526, 300, 120, PIEDRA2) + e(326, 516, 300, 118, PIEDRA) + e(326, 522, 262, 92, MAR2) + e(326, 532, 256, 82, MAR) + e(326, 560, 170, 40, "#5cc9de") + ondas(130, 520, 2) + ondas(420, 500, 2) + ondas(170, 580, 2) + ondas(440, 566, 1) +
    [[52, 500, 0.62], [92, 582, 0.7], [600, 510, 0.66], [556, 590, 0.76], [200, 622, 0.6], [420, 626, 0.66], [150, 436, 0.5], [510, 440, 0.5]].map(([x, y, k]) => roca(x!, y!, k!)).join("") +
    g("translate(320 528)", e(0, 8, 66, 30, "#000", 'opacity="0.14"'), '<ellipse cx="0" cy="0" rx="50" ry="22" fill="none" stroke="#ffffff" stroke-width="26"/>', '<ellipse cx="0" cy="0" rx="50" ry="22" fill="none" stroke="#e5483a" stroke-width="26" stroke-dasharray="30 29.5"/>') },
  // Los Haitises: mogotes en el agua
  "hato-mayor": { fondos: [CIELO, SOL], dibujo:
    sol(330, 130, 0.9) + ave(180, 90) + ave(240, 130, 0.7) + ave(470, 100, 0.8) + r(-20, 360, 700, 300, MAR) + r(-20, 510, 700, 150, MAR2) +
    ([[330, 366, 0.62], [70, 420, 1.15], [580, 430, 1.25]] as [number, number, number][]).map(([x, y, k]) => g(`translate(${x} ${y}) scale(${k})`, e(0, 8, 150, 16, MAR2), p("M-124 0Q-134 -36 -112 -66H112Q134 -36 118 0Q60 14 0 8T-124 0z", "#dcc6a2"), p("M30 -66H112Q134 -36 118 0Q80 12 44 8Q60 -30 30 -66z", "#a98f68"), p("M-60 4Q-60 -36 -30 -36T0 6z", NOCHE), p("M-134 -56Q-150 -110 -112 -140Q-110 -200 -54 -206Q-10 -250 46 -212Q100 -206 108 -146Q150 -116 134 -56Q100 -36 70 -54Q30 -34 0 -54Q-40 -34 -70 -54Q-104 -36 -134 -56z", VERDE), p("M46 -212Q100 -206 108 -146Q150 -116 134 -56Q100 -36 70 -54Q50 -42 34 -44Q80 -130 46 -212z", VERDE2), [[-70, -120], [-20, -170], [0, -100], [-96, -84]].map(([a, b]) => t(`M${a! - 16} ${b}q16 -20 32 0`, HOJA, 8)).join(""))).join("") +
    ondas(230, 420, 2) + ondas(260, 470, 3) + ondas(30, 500, 2) + ondas(500, 510, 2) +
    p("M170 540H470Q456 604 400 604H246Q190 600 170 540z", ROJO) + p("M170 540H470L465 562H177z", BLANCO) + r(222, 462, 8, 80, CAFE) + r(398, 462, 8, 80, CAFE) + r(200, 444, 230, 22, SOL, 8) + ([[266, "#8d5a3b", AZUL], [316, "#5b3a26", SOL2], [364, "#b57a52", BLANCO]] as [number, string, string][]).map(([x, f, ro]) => c(x, 496, 16, f) + r(x - 18, 512, 36, 30, ro, 9)).join("") + ondas(150, 616, 7) },
  // El valle de Ocoa entre montañas
  "san-jose-de-ocoa": { fondos: [CIELO, SOL], dibujo:
    sol(330, 130, 0.9) + monte(90, 90, 230, 330, VERDE, VERDE2) + monte(570, 70, 240, 350, VERDE, VERDE2) + monte(330, 210, 200, 210, PINO, PINO2) + nube(110, 270, 0.75) + nube(540, 250, 0.85) + nube(330, 330, 0.55) +
    p("M-40 420Q120 350 330 390T700 370V660H-40z", HOJA) + p("M-40 420Q60 376 150 382L60 500H-40z", VERDE) + p("M480 380Q600 366 700 370V480H560z", VERDE) + [0, 1, 2].map((i) => t(`M${-20 + i * 44} 480L${40 + i * 38} 400M${520 + i * 46} 390L${580 + i * 44} 462`, HOJA, 8)).join("") +
    t("M330 396Q420 450 300 500T340 660", BLANCO, 74) + t("M330 396Q420 450 300 500T340 660", MAR, 56) + ondas(300, 560, 1, ESPUMA, 7) + ondas(320, 616, 1, ESPUMA, 7) +
    casita(150, 480, 0.8, BLANCO, GRIS) + casita(490, 470, 0.8, CIELO, "#6fa6ea", AZUL, AZUL2) + casita(110, 590, 1.05, SOL, SOL2, AZUL, AZUL2) + casita(520, 600, 1.1, "#ffb3a8", "#f08f82") + arbol(230, 440, 0.45) + arbol(590, 500, 0.6) + arbol(30, 540, 0.6) + arbol(420, 560, 0.5) + arbol(206, 610, 0.6) + arbol(620, 610, 0.6) },
  // El mercado de Dajabón
  dajabon: { fondos: [SOL, CIELO], piso: true, dibujo:
    r(96, 200, 20, 388, CAFE) + r(530, 200, 20, 388, CAFE) + r(116, 240, 414, 190, NOCHE, 0, 'opacity="0.16"') +
    [0, 1, 2, 3, 4, 5].map((i) => { const x = 56 + i * 90, a = 104 + i * 74; return p(`M${a} 70H${a + 74}L${x + 90} 210H${x}z`, i % 2 ? BLANCO : ROJO) + p(`M${x} 208H${x + 90}V226A45 40 0 0 1 ${x} 226z`, i % 2 ? HIELO : ROJO2); }).join("") + r(96, 56, 458, 22, CAFE2, 8) +
    [[176, 400, "#ff9a26"], [226, 384, "#ff9a26"], [276, 400, "#ff9a26"], [200, 350, "#ff9a26"], [252, 344, "#ff9a26"], [370, 400, VERDE], [424, 388, HOJA], [478, 400, VERDE], [398, 346, HOJA], [452, 340, VERDE]].map(([x, y, f]) => c(x as number, y as number, 32, f as string)).join("") +
    r(70, 420, 506, 30, SOL3, 8) + p("M86 450H560L540 588H106z", AZUL) + p("M470 450H560L540 588H456z", AZUL2) + r(140, 480, 250, 74, BLANCO, 12) + t("M172 506H350M172 532H300", CIELO, 12) + p("M20 588V500Q20 480 44 480H84Q104 480 104 500V588z", ARENA2) + e(62, 480, 40, 15, ROJO2) + c(46, 470, 16, ROJO) + c(74, 468, 17, ROJO) + c(60, 454, 15, ROJO) },
  // La presa de Hatillo
  "sanchez-ramirez": { fondos: [SOL, CIELO], dibujo:
    sol(480, 140) + nube(170, 100, 0.8) + monte(120, 200, 240, 170, LEJOS, LEJOS2) + monte(370, 230, 220, 140, LEJOS, LEJOS2) + monte(600, 210, 180, 160, LEJOS, LEJOS2) + r(-20, 350, 700, 310, MAR) + r(-20, 500, 700, 160, MAR2) +
    ([[130, 400, 1], [430, 384, 0.7], [580, 440, 0.95]] as [number, number, number][]).map(([x, y, k]) => g(`translate(${x} ${y}) scale(${k})`, e(0, 10, 128, 15, MAR2), p("M-116 8Q-70 -58 0 -54T116 8Q0 22 -116 8z", HOJA), p("M10 -54Q80 -50 116 8Q60 18 20 14Q50 -20 10 -54z", VERDE)) + arbol(x - 30 * k, y - 42 * k, 0.62 * k) + arbol(x + 34 * k, y - 34 * k, 0.5 * k)).join("") +
    ondas(260, 430, 2) + ondas(30, 470, 3) + ondas(360, 480, 2) +
    t("M352 470Q440 380 540 420", CAFE, 8) + t("M540 420V560", BLANCO, 4) + c(540, 564, 9, ROJO) + r(296, 470, 52, 66, SOL, 14) + t("M322 490L360 472", "#8d5a3b", 16) + c(322, 444, 25, "#8d5a3b") + e(322, 430, 48, 11, SOL3) + p("M296 430Q300 398 322 398T348 430z", SOL3) +
    p("M150 526H450Q432 594 380 594H226Q170 590 150 526z", AZUL) + p("M150 526H450L444 548H157z", BLANCO) + r(196, 500, 46, 28, ROJO, 5) + ondas(130, 608, 7) + t("M60 580q20-12 34 0q-14 12 -34 0l-14 -10v20z", BLANCO, 5) },
};
void CLARO;
