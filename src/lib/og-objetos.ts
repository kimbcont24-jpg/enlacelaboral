/**
 * Objetos de los oficios para la imagen de las vacantes (og-vacante.ts). Dibujos propios, planos, en 640×630, pegados al borde derecho.
 * Cada uno trae los fondos con los que se ve bien; la vacante elige uno según su id. «@PANTALLA@» se cambia por el salario.
 */
export const NAVY = "#0a2f5c", NOCHE = "#06182f", AZUL = "#1d6ff2", AZUL2 = "#1457c8", CLARO = "#4b8dff", CIELO = "#8ec1ff", HIELO = "#dceaff", SOL = "#ffc83d", SOL2 = "#f0a91e", SOL3 = "#d98f0c", BLANCO = "#ffffff", GRIS = "#c9d6ea", GRIS2 = "#8fa3bf", VERDE = "#1f9d61", VERDE2 = "#157a49";
export const r = (x: number, y: number, w: number, a: number, f: string, rx = 0, x2 = "") => `<rect x="${x}" y="${y}" width="${w}" height="${a}" rx="${rx}" fill="${f}" ${x2}/>`;
export const c = (x: number, y: number, ra: number, f: string, x2 = "") => `<circle cx="${x}" cy="${y}" r="${ra}" fill="${f}" ${x2}/>`;
export const e = (x: number, y: number, rx: number, ry: number, f: string, x2 = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${x2}/>`;
export const p = (d: string, f: string, x2 = "") => `<path d="${d}" fill="${f}" ${x2}/>`;
export const t = (d: string, s: string, w: number, x2 = "") => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x2}/>`;
export const g = (tr: string, ...d: string[]) => `<g transform="${tr}">${d.join("")}</g>`;
export const suelo = (cx = 330, rx = 250, y = 594) => e(cx, y, rx, 20, "#000", 'opacity="0.13"');
/** Signo de peso centrado en (x, y). */
export const peso = (x: number, y: number, k: number, f: string) => g(`translate(${x} ${y}) scale(${k})`, t("M22 -22C18 -34 -22 -36 -22 -16C-22 4 22 -4 22 16C22 36 -20 36 -24 20M0 -48V48", f, 12));
const SEG: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg" };
const CAJA: Record<string, number[]> = { a: [6, 0, 26, 8], b: [32, 6, 8, 27], c: [32, 39, 8, 27], d: [6, 64, 26, 8], e: [-2, 39, 8, 27], f: [-2, 6, 8, 27], g: [6, 32, 26, 8] };
export const digito = (n: string, x: number, y: number, k: number, f: string) => g(`translate(${x} ${y}) scale(${k})`, ...[...(SEG[n] ?? "")].map((q) => { const [a, b, w, al] = CAJA[q]!; return r(a!, b!, w!, al!, f, 3); }));
/** Número de calculadora alineado a la derecha: el salario de la vacante o un cero. */
export const pantalla = (salario: string) => {
  const n = salario.match(/[\d,]+/)?.[0] ?? "0"; let x = 0, out = "";
  for (const ch of [...n].reverse()) { if (ch === ",") { x -= 14; out += r(x, 64, 9, 18, "#16351f", 3); x -= 4; } else { x -= 52; out += digito(ch, x, 0, 1, "#16351f"); } }
  return out;
};
export const engrane = (cx: number, cy: number, r1: number, r2: number, n: number) => {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n, s = Math.PI / n;
    const q = (ra: number, an: number) => `${(cx + ra * Math.cos(an)).toFixed(1)} ${(cy + ra * Math.sin(an)).toFixed(1)}`;
    d += `${i ? "L" : "M"}${q(r1, a - s * 0.62)}L${q(r2, a - s * 0.4)}L${q(r2, a + s * 0.4)}L${q(r1, a + s * 0.62)}`;
  }
  return d + "Z";
};
const cajaCarton = (x: number, y: number, w: number, a: number, f: string, l: string, cinta: string, extra = "") => r(x, y, w, a, f, 8) + r(x + w * 0.76, y, w * 0.24, a, l, 8) + r(x + w * 0.42, y, w * 0.13, a * 0.36, cinta) + extra;
const codigo = (x: number, y: number) => r(x, y, 108, 74, BLANCO, 5) + [0, 10, 18, 32, 40, 54, 66, 74].map((d, i) => r(x + 13 + d, y + 13, i % 3 ? 4 : 7, 32, NOCHE)).join("") + r(x + 13, y + 53, 58, 7, CIELO, 3);

export type Objeto = { fondos: string[]; piso?: boolean; dibujo: string };
export const OBJETOS: Record<string, Objeto> = {
  camion: { fondos: [SOL, CIELO], piso: true, dibujo:
    r(118, 28, 470, 440, BLANCO, 18) + r(118, 28, 470, 26, HIELO, 12) + r(540, 40, 48, 420, HIELO) + r(140, 500, 84, 96, NOCHE, 16) + r(482, 500, 84, 96, NOCHE, 16) +
    p("M158 180q4-36 40-36H508q36 0 40 36L568 330V528H138V330z", AZUL) + p("M508 144q36 0 40 36L568 330V528H510z", AZUL2) +
    p("M182 190q2-18 20-18H504q18 0 20 18L538 318H168z", NOCHE) + p("M200 172H318L250 318H168L182 190q2-18 18-18z", "#1c4a80") + p("M352 172H392L324 318H284z", "#1c4a80") + t("M240 316L330 272M400 316L490 272", CIELO, 7) +
    r(84, 214, 40, 104, NOCHE, 12) + r(582, 214, 40, 104, NOCHE, 12) + t("M120 250H152M586 250H556", NOCHE, 12) +
    r(262, 356, 182, 98, NOCHE, 14) + [376, 398, 420].map((y) => r(278, y, 150, 9, CIELO, 4)).join("") + c(200, 404, 33, BLANCO) + c(200, 404, 21, SOL) + c(506, 404, 33, BLANCO) + c(506, 404, 21, SOL) +
    r(122, 478, 462, 62, BLANCO, 16) + r(122, 512, 462, 28, HIELO, 14) + r(288, 488, 130, 42, SOL, 6) + r(302, 503, 102, 12, NAVY, 6) },
  sarten: { fondos: [SOL, AZUL], dibujo: g("translate(46 0)",
    g("rotate(38 330 290)", r(292, -330, 76, 400, NOCHE, 38), r(308, -320, 18, 360, "#1b3a63", 9), r(280, 24, 100, 64, GRIS, 14)),
    c(318, 356, 268, "#000", 'opacity="0.12"'), c(318, 336, 262, GRIS), c(318, 336, 246, NOCHE), c(318, 336, 216, "#0e2747"),
    p("M168 330C150 246 226 176 300 196C344 150 452 176 468 252C520 300 502 398 436 414C414 480 318 506 268 458C206 462 170 402 168 330z", BLANCO), p("M436 414C414 480 318 506 268 458C206 462 170 402 168 330C190 400 240 420 290 414C330 440 400 430 436 414z", HIELO),
    c(322, 326, 76, SOL2), c(318, 318, 72, SOL), t("M270 300a52 52 0 0 1 42-34", BLANCO, 13)) },
  cajas: { fondos: [AZUL, NAVY], piso: true, dibujo:
    cajaCarton(46, 332, 280, 256, SOL2, SOL3, "#fbe2a2", codigo(66, 490)) + cajaCarton(340, 300, 330, 288, SOL, SOL2, "#fff0c4", t("M384 544V504M371 517L384 504L397 517M424 544V504M411 517L424 504L437 517M370 560H438", NOCHE, 7)) +
    g("rotate(-5 300 210)", cajaCarton(150, 96, 300, 212, SOL, SOL2, "#fff0c4", codigo(172, 212))) + cajaCarton(470, 124, 210, 176, SOL2, SOL3, "#fbe2a2") },
  silla: { fondos: [HIELO, SOL], dibujo: suelo(330, 250, 592) +
    t("M330 470V540M330 540L150 578M330 540L510 578M330 540V590M330 540L232 594M330 540L428 594", NOCHE, 18) + [150, 232, 330, 428, 510].map((x, i) => c(x, [588, 602, 604, 602, 588][i]!, 15, NOCHE)).join("") + r(306, 440, 48, 76, GRIS2, 8) + r(306, 300, 48, 110, NOCHE, 8) +
    p("M190 70Q194 22 246 18Q330 8 414 18Q466 22 470 70L484 290Q484 336 438 340Q330 350 222 340Q176 336 176 290z", AZUL) + p("M414 18Q466 22 470 70L484 290Q484 336 438 340Q420 342 400 343Q424 180 400 17z", AZUL2) + t("M226 122Q318 134 408 122M218 214Q318 228 412 214", AZUL2, 7) +
    p("M96 250h44a16 16 0 0 1 16 16v14H80v-14a16 16 0 0 1 16-16z", NOCHE) + t("M118 280V392Q118 424 160 424", NOCHE, 18) + p("M520 250h44a16 16 0 0 1 16 16v14H504v-14a16 16 0 0 1 16-16z", NOCHE) + t("M542 280V392Q542 424 500 424", NOCHE, 18) +
    p("M150 392Q150 372 176 370Q330 358 484 370Q510 372 510 392V420Q510 452 474 454H186Q150 452 150 420z", "#3b86ff") + p("M150 414H510V420Q510 452 474 454H186Q150 452 150 420z", AZUL2) },
  calculadora: { fondos: [NAVY, SOL], dibujo: g("rotate(9 330 330)",
    p("M196 -60H470V150H196z", BLANCO), p("M440 -60H470V150H440z", HIELO), ...[[-20, 120], [14, 86], [48, 142]].map(([y, w]) => r(222, y!, 62, 11, CIELO, 5) + r(446 - w!, y!, w!, 11, NAVY, 5)), r(222, 80, 224, 5, CIELO),
    r(118, 122, 440, 600, "#000", 44, 'opacity="0.2"'), r(104, 108, 440, 600, AZUL, 44), r(104, 108, 440, 24, CLARO, 12), r(140, 146, 368, 124, NOCHE, 20), r(152, 158, 344, 100, "#cfe6d2", 12), g("translate(480 172)", "@PANTALLA@"),
    ...[0, 1, 2, 3].flatMap((f) => [0, 1, 2, 3].map((k) => { const x = 140 + k * 94, y = 296 + f * 86; const col = k === 3 ? SOL : f === 0 ? CIELO : BLANCO, so = k === 3 ? SOL3 : f === 0 ? "#5f9be8" : "#b9cdee"; return r(x, y + 8, 84, 66, so, 16) + r(x, y, 84, 66, col, 16); })),
    ...["789", "456", "123"].flatMap((fila, f) => [...fila].map((n, k) => digito(n, 169 + k * 94, 307 + (f + 1) * 86, 0.62, NAVY))), ...[0, 1, 2, 3].map((f) => t(`M456 ${329 + f * 86}H476${f < 2 ? `M466 ${319 + f * 86}V${339 + f * 86}` : ""}`, NAVY, 7))) },
  audifonos: { fondos: [CIELO, SOL], dibujo:
    t("M150 372V300A186 186 0 0 1 522 300V372", NAVY, 62) + t("M150 372V300A186 186 0 0 1 336 114", "#1a4c88", 24) + t("M206 150A190 190 0 0 1 466 150", BLANCO, 40) + t("M520 470Q520 580 366 584", NOCHE, 20) + r(268, 556, 122, 54, NOCHE, 27) + r(282, 568, 60, 12, "#2d5384", 6) +
    r(170, 318, 74, 206, BLANCO, 34) + r(428, 318, 74, 206, BLANCO, 34) + r(214, 318, 30, 206, HIELO, 15) + r(428, 318, 30, 206, HIELO, 15) + p("M178 306V536H146Q74 526 74 421Q74 316 146 306z", AZUL) + p("M494 306V536H526Q598 526 598 421Q598 316 526 306z", AZUL) + p("M526 306Q598 316 598 421Q598 526 526 536Q560 500 560 421Q560 342 526 306z", AZUL2) + c(134, 421, 30, SOL) + c(540, 421, 30, SOL) },

  estetoscopio: { fondos: [HIELO, SOL], dibujo:
    t("M196 78V214Q196 330 306 330Q416 330 416 214V78", NAVY, 30) + t("M196 78Q196 44 236 40M416 78Q416 44 376 40", GRIS2, 20) + c(244, 40, 21, NOCHE) + c(368, 40, 21, NOCHE) + t("M306 330V438Q306 566 416 566Q512 566 512 470V410", NAVY, 30) + t("M298 340V438Q298 500 326 534", "#2b5c98", 9) +
    p("M270 316H342L326 366H286z", GRIS2) + c(516, 336, 104, "#000", 'opacity="0.1"') + c(512, 326, 102, BLANCO) + c(512, 326, 84, AZUL) + c(512, 326, 62, BLANCO) + p("M499 290H525V313H548V339H525V362H499V339H476V313H499z", AZUL) },
  muela: { fondos: [CIELO, AZUL], dibujo: suelo(320, 170) +
    p("M320 116C246 56 112 74 112 218C112 322 166 362 182 470C190 536 208 586 244 586C292 586 270 436 320 436C370 436 348 586 396 586C432 586 450 536 458 470C474 362 528 322 528 218C528 74 394 56 320 116z", BLANCO) +
    p("M452 92C510 116 528 168 528 218C528 322 474 362 458 470C450 536 432 586 396 586C384 586 377 578 373 566C420 520 400 420 444 330C480 256 486 160 452 92z", HIELO) + t("M172 190Q178 140 222 124", GRIS, 16) +
    g("rotate(-24 480 480)", r(270, 470, 420, 44, SOL, 22), r(284, 420, 128, 54, BLANCO, 6), ...[0, 1, 2, 3].map((i) => r(288 + i * 31, 416, 25, 56, i % 2 ? AZUL2 : NAVY, 5))) },
  capsula: { fondos: [AZUL, SOL], dibujo:
    g("rotate(-38 320 290)", r(96, 200, 460, 188, "#000", 94, 'opacity="0.14"'), r(84, 184, 460, 188, BLANCO, 94), p("M314 184H450A94 94 0 0 1 450 372H314z", NAVY), p("M314 330H524Q500 372 450 372H314z", NOCHE), p("M104 330H314V372H178Q128 372 104 330z", HIELO), r(150, 214, 120, 20, HIELO, 10), r(350, 214, 110, 20, "#3767a3", 10)) +
    c(482, 500, 84, "#000", 'opacity="0.12"') + c(476, 490, 82, CIELO) + c(476, 484, 82, BLANCO) + t("M424 484H528", GRIS, 10) + c(170, 118, 56, CIELO) + c(170, 113, 56, BLANCO) + t("M136 113H204", GRIS, 8) },
  matraz: { fondos: [NAVY, AZUL], dibujo: suelo(320, 240) +
    p("M262 60H378V240L540 520Q566 590 490 592H150Q74 590 100 520L262 240z", BLANCO, 'opacity="0.24"') + p("M196 354H444L540 520Q566 590 490 592H150Q74 590 100 520z", SOL) + p("M430 354H444L540 520Q566 590 490 592H400Q476 560 452 490z", SOL2) + e(320, 354, 124, 17, "#ffe08d") +
    t("M262 66V240L100 520Q74 590 150 592H490Q566 590 540 520L378 240V66", BLANCO, 14) + r(238, 36, 164, 34, BLANCO, 17) + c(250, 470, 26, "#fff0c4") + c(330, 520, 17, "#fff0c4") + c(352, 430, 20, "#fff0c4") + c(320, 296, 15, SOL) + c(300, 216, 11, SOL) + t("M430 440H462M446 480H486M466 520H510", BLANCO, 9) },
  casco: { fondos: [AZUL, NAVY], dibujo: e(330, 500, 270, 22, "#000", 'opacity="0.18"') +
    p("M106 420C106 236 206 130 330 130S554 236 554 420z", SOL) + p("M470 176C524 226 554 312 554 420H440C446 320 440 226 400 144Q440 152 470 176z", SOL2) + p("M284 420V130Q284 96 330 96T376 130V420z", "#ffd970") + p("M352 100Q376 106 376 130V420H350z", SOL2) + t("M196 410V276M464 410V276", SOL3, 16) + t("M150 330Q164 240 226 190", "#ffe49a", 14) +
    p("M70 420H590Q612 420 612 446Q612 478 580 480Q330 510 80 480Q48 478 48 446Q48 420 70 420z", SOL) + p("M48 446Q330 484 612 446Q612 478 580 480Q330 510 80 480Q48 478 48 446z", SOL2) },
  llave: { fondos: [SOL, AZUL], dibujo:
    g("translate(16 20) rotate(30 325 300)", p("M262 34V126L325 164L388 126V34Q474 74 474 160Q474 248 384 282V760H266V282Q176 248 176 160Q176 74 262 34z", "#000", 'opacity="0.13" transform="translate(14 14)"'), p("M262 34V126L325 164L388 126V34Q474 74 474 160Q474 248 384 282V760H266V282Q176 248 176 160Q176 74 262 34z", GRIS), p("M388 34Q474 74 474 160Q474 248 384 282V760H346V270Q430 230 430 160Q430 100 388 76z", GRIS2), r(296, 330, 34, 400, "#a9bbd6", 17)) +
    g("translate(476 482) rotate(12)", p("M-98 0L-49 -85H49L98 0L49 85H-49z", NOCHE, 'transform="translate(0 10)"'), p("M-98 0L-49 -85H49L98 0L49 85H-49z", NAVY), c(0, 0, 46, NOCHE), t("M-30 -20A36 36 0 0 1 0 -36", CIELO, 8)) },
  engranajes: { fondos: [AZUL, NAVY, CIELO], dibujo:
    p(engrane(278, 262, 168, 212, 11), "#000", 'opacity="0.14" transform="translate(12 14)"') + p(engrane(278, 262, 168, 212, 11), SOL) + c(278, 262, 118, SOL2) + c(278, 262, 104, SOL) + c(278, 262, 58, NOCHE) + t("M196 200A104 104 0 0 1 262 160", "#ffe49a", 14) +
    p(engrane(494, 470, 102, 138, 9), "#000", 'opacity="0.14" transform="translate(10 12)"') + p(engrane(494, 470, 102, 138, 9), BLANCO) + c(494, 470, 66, HIELO) + c(494, 470, 36, NOCHE) },
  bombillo: { fondos: [NAVY, AZUL], dibujo:
    [[320, 6, 320, 40], [92, 96, 122, 120], [548, 96, 518, 120], [610, 290, 570, 290]].map(([a, b, x, y]) => t(`M${a} ${b}L${x} ${y}`, SOL, 15)).join("") +
    p("M320 76C200 76 122 166 122 270C122 356 176 396 206 450Q214 466 216 484H424Q426 466 434 450C464 396 518 356 518 270C518 166 440 76 320 76z", SOL) + p("M420 106C480 142 518 202 518 270C518 356 464 396 434 450Q426 466 424 484H360C376 400 470 340 462 240C458 180 440 136 420 106z", SOL2) + t("M172 270Q172 176 256 138", "#fff0c4", 17) +
    p("M352 176L246 320H314L286 432L398 282H328z", NAVY) + r(212, 496, 216, 34, GRIS, 12) + r(222, 538, 196, 32, GRIS2, 12) + p("M244 578H396Q384 616 320 618Q256 616 244 578z", NOCHE) },
  aire: { fondos: [AZUL, CIELO], dibujo:
    r(66, 92, 540, 214, "#000", 34, 'opacity="0.12"') + r(56, 78, 540, 214, BLANCO, 34) + p("M56 218H596V258Q596 292 562 292H90Q56 292 56 258z", HIELO) + r(96, 236, 460, 28, NOCHE, 14) + r(110, 246, 432, 8, "#2d5384", 4) + r(486, 112, 76, 44, NOCHE, 8) + digito("1", 494, 118, 0.42, SOL) + digito("8", 524, 118, 0.42, SOL) + r(96, 118, 130, 14, HIELO, 7) +
    t("M150 340Q120 390 156 430T150 520M500 340Q470 390 506 430T500 520", BLANCO, 16) + g("translate(326 454)", ...[0, 60, 120].map((a) => g(`rotate(${a})`, t("M0 -112V112M-30 -92L0 -62L30 -92M-30 92L0 62L30 92", BLANCO, 17)))) },
  martillo: { fondos: [HIELO, CIELO, SOL], dibujo:
    g("rotate(32 320 310)", r(284, 170, 80, 520, "#000", 24, 'opacity="0.12" transform="translate(14 8)"'), r(284, 170, 80, 520, AZUL, 24), r(338, 170, 26, 520, AZUL2, 13), r(284, 400, 80, 300, NOCHE, 24), ...[440, 480, 520].map((y) => r(298, y, 52, 10, "#2d5384", 5)),
      p("M250 60H420Q520 62 566 170Q500 140 420 176H250z", GRIS), p("M250 130H470Q440 150 420 176H250z", GRIS2), r(120, 50, 118, 136, NOCHE, 16), r(226, 74, 50, 88, "#44607f"), r(134, 64, 22, 108, "#2d5384", 10)) },
  montacargas: { fondos: [AZUL, NAVY, CIELO], piso: true, dibujo: g("translate(48 41) scale(.93)", 
    r(196, 60, 30, 520, NOCHE, 6) + r(170, 60, 16, 520, "#2d5384", 6) + r(20, 540, 190, 18, GRIS, 6) + r(184, 440, 20, 118, GRIS) + cajaCarton(24, 372, 150, 168, BLANCO, HIELO, GRIS) + cajaCarton(38, 232, 128, 140, BLANCO, HIELO, GRIS) +
    t("M250 330V110H470L520 330", NOCHE, 20) + r(232, 90, 260, 26, NOCHE, 10) + p("M330 290H400Q420 290 424 310L436 380H330z", "#2d5384") + t("M290 356L318 296", NOCHE, 14) +
    p("M226 372H420L450 330H570Q620 336 624 420V520Q624 548 596 548H254Q226 548 226 520z", SOL) + p("M226 470H624V520Q624 548 596 548H254Q226 548 226 520z", SOL2) + r(486, 366, 100, 14, SOL3, 7) + r(486, 392, 100, 14, SOL3, 7) + c(310, 540, 58, NOCHE) + c(310, 540, 24, GRIS) + c(536, 540, 58, NOCHE) + c(536, 540, 24, GRIS)) },
  laptop: { fondos: [SOL, AZUL, CIELO], dibujo: suelo(326, 300, 548) +
    r(78, 92, 496, 356, NOCHE, 28) + r(100, 114, 452, 312, "#0e2f5a", 12) + c(126, 140, 8, SOL) + c(150, 140, 8, CIELO) + c(174, 140, 8, BLANCO) +
    [[130, 176, 90, SOL], [232, 176, 150, BLANCO], [164, 212, 120, CIELO], [296, 212, 84, SOL], [164, 248, 200, BLANCO], [198, 284, 90, SOL], [300, 284, 150, CIELO], [198, 320, 130, BLANCO], [164, 356, 76, CIELO], [130, 390, 60, SOL]].map(([x, y, w, f]) => r(x as number, y as number, w as number, 17, f as string, 8)).join("") + r(202, 388, 14, 24, BLANCO, 3) +
    p("M30 448H622L612 498Q606 524 576 524H76Q46 524 40 498z", GRIS) + p("M36 484H616L612 498Q606 524 576 524H76Q46 524 40 498z", GRIS2) + p("M256 448H396L388 468H264z", GRIS2) },
  spray: { fondos: [SOL, CIELO], dibujo: suelo(300, 170) +
    p("M186 330Q186 262 246 244V196H362V244Q422 262 422 330V556Q422 592 386 592H222Q186 592 186 556z", AZUL) + p("M362 244Q422 262 422 330V556Q422 592 386 592H340Q376 560 376 500V330Q376 280 340 250z", AZUL2) + r(206, 370, 160, 140, BLANCO, 14) + p("M286 388C262 424 246 440 246 462A40 40 0 0 0 326 462C326 440 310 424 286 388z", CIELO) + r(236, 176, 136, 34, NOCHE, 8) +
    p("M204 82Q204 60 228 60H418Q452 60 452 92V122H380Q376 150 372 178H238V140Q204 138 204 110z", BLANCO) + p("M204 100H452V122H380Q376 150 372 178H340Q346 130 330 122H210Q204 118 204 110z", GRIS) + p("M400 122H428Q430 178 458 210Q464 224 450 230Q412 214 400 122z", NOCHE) + r(446, 72, 44, 36, NOCHE, 6) +
    [[528, 72, 15], [572, 40, 20], [580, 104, 12], [540, 128, 10], [612, 82, 13]].map(([x, y, ra]) => c(x!, y!, ra!, BLANCO)).join("") + c(520, 420, 48, BLANCO, 'opacity="0.55"') + c(576, 330, 28, BLANCO, 'opacity="0.55"') + c(500, 540, 26, BLANCO, 'opacity="0.55"') + t("M494 410A28 28 0 0 1 514 392", BLANCO, 7) },
  radio: { fondos: [SOL, AZUL, CIELO], dibujo:
    g("rotate(8 330 330)", r(236, -60, 44, 250, NOCHE, 20), r(212, 90, 92, 90, "#1b3a63", 16), r(352, 118, 58, 60, "#1b3a63", 12), r(422, 136, 40, 42, SOL3, 10), r(200, 176, 292, 520, "#000", 40, 'opacity="0.14"'), r(188, 164, 292, 540, NOCHE, 40), r(440, 164, 40, 540, "#020c1a", 20), r(164, 290, 30, 120, "#1b3a63", 12), r(222, 198, 206, 104, CIELO, 14), t("M246 278V262M268 278V248M290 278V234M312 278V220", NAVY, 12), r(346, 222, 56, 26, NAVY, 5), ...[0, 1, 2, 3, 4, 5].map((i) => r(232, 334 + i * 24, 186, 11, "#2d5384", 5)), r(222, 506, 60, 44, SOL, 12), r(296, 506, 60, 44, GRIS, 12), r(370, 506, 60, 44, GRIS, 12)) + t("M94 92Q60 140 94 188M52 62Q0 140 52 218", BLANCO, 17) },
  bolsa: { fondos: [SOL, CIELO, HIELO], dibujo: suelo(316, 260) +
    t("M224 250V170Q224 72 318 72T412 170V250", NOCHE, 22) + p("M110 206H526L566 566Q568 594 540 594H96Q68 594 70 566z", AZUL) + p("M470 206H526L566 566Q568 594 540 594H470Q500 570 496 530z", AZUL2) + c(224, 258, 17, NOCHE) + c(412, 258, 17, NOCHE) + t("M224 250V170Q224 72 318 72T412 170V250", BLANCO, 20) +
    g("rotate(12 380 420)", p("M260 366L316 320H470Q490 320 490 340V474Q490 494 470 494H316L260 448z", BLANCO), c(302, 407, 14, AZUL), peso(400, 407, 1.15, NAVY)) },
  etiqueta: { fondos: [AZUL, NAVY], dibujo: t("M150 176Q40 100 90 -20", BLANCO, 12) +
    g("rotate(38 330 320)", p("M80 320L196 160H560Q600 160 600 200V440Q600 480 560 480H196z", "#000", 'opacity="0.15" transform="translate(10 16)"'), p("M80 320L196 160H560Q600 160 600 200V440Q600 480 560 480H196z", SOL), p("M80 320L196 480H560Q600 480 600 440V420H172z", SOL2), c(188, 320, 30, NOCHE), t("M250 200H556V440H250", "#fff0c4", 7, 'stroke-dasharray="4 18"')) + peso(392, 368, 2.5, NOCHE) },
  megafono: { fondos: [SOL, AZUL, CIELO], dibujo: suelo(380, 190) +
    g("rotate(8 330 300)", p("M392 380H476L506 566Q510 594 482 594H440Q418 594 412 570z", NOCHE), p("M150 70L420 196V404L150 530z", BLANCO), p("M150 420L420 330V404L150 530z", GRIS), r(410, 190, 150, 220, NAVY, 44), p("M410 340H560V366Q560 410 516 410H410z", NOCHE), e(150, 300, 54, 232, HIELO), e(150, 300, 38, 190, "#b9d3fb"), c(146, 300, 40, NAVY), r(300, 236, 64, 26, GRIS, 13)) +
    t("M66 130L34 106M66 470L36 496", NOCHE, 17) },
  libros: { fondos: [AZUL, CIELO], piso: true, dibujo:
    r(70, 494, 490, 94, NAVY, 14) + p("M110 508H560V574H110Q90 541 110 508z", BLANCO) + t("M120 530H556M120 552H556", GRIS, 5) + r(110, 402, 430, 92, SOL, 14) + p("M110 416H506V480H110z", BLANCO) + t("M114 438H500M114 460H500", GRIS, 5) + r(496, 402, 44, 92, SOL2, 12) + r(90, 322, 400, 80, BLANCO, 14) + r(90, 322, 54, 80, HIELO, 12) + r(180, 350, 200, 22, NAVY, 11) +
    p("M300 128C246 84 158 112 158 208C158 282 214 326 256 324Q282 312 304 318Q326 312 352 324C394 326 446 282 446 208C446 112 356 84 300 128z", "#e5483a") + p("M396 116C430 134 446 168 446 208C446 282 394 326 352 324C340 319 330 317 320 316C400 296 424 200 396 116z", "#c23527") + t("M302 128Q300 76 330 46", NOCHE, 13) + p("M318 92Q348 34 420 50Q396 108 318 92z", VERDE) + t("M192 196Q196 152 232 142", "#ff9d92", 13) },
  tijera: { fondos: [SOL, CIELO], dibujo: g("translate(-34 0)", 
    g("rotate(20 330 300)", p("M300 330L322 10Q352 40 356 330z", GRIS), p("M330 60L322 10Q352 40 356 330H334z", GRIS2), t("M320 320L250 440", AZUL, 34), c(224, 492, 62, "none", `stroke="${AZUL}" stroke-width="34"`)) +
    g("rotate(-20 330 300)", p("M304 330Q308 40 338 10L360 330z", BLANCO), p("M338 10L360 330H340L330 40z", GRIS), t("M340 320L410 440", NAVY, 34), c(436, 492, 62, "none", `stroke="${NAVY}" stroke-width="34"`)) + c(330, 318, 21, NOCHE) + c(330, 318, 8, GRIS)) +
    g("translate(4 -70) rotate(-6 560 300) scale(.94)", r(528, 90, 42, 400, NOCHE, 14), ...Array.from({ length: 15 }, (_, i) => r(564, 104 + i * 25, 56, 13, NOCHE, 5))) },
  campana: { fondos: [NAVY, AZUL], dibujo: suelo(330, 280, 566) +
    r(306, 120, 48, 60, GRIS2, 10) + c(330, 112, 38, BLANCO) + p("M100 440C100 270 200 170 330 170S560 270 560 440z", SOL) + p("M460 206C522 254 560 336 560 440H440C452 350 440 260 400 182Q434 190 460 206z", SOL2) + t("M156 400Q164 290 250 230", "#fff0c4", 20) + r(74, 440, 512, 34, GRIS, 14) + p("M54 480H606L590 540Q584 558 564 558H96Q76 558 70 540z", BLANCO) + p("M62 512H598L590 540Q584 558 564 558H96Q76 558 70 540z", GRIS) +
    t("M150 120L112 74M94 190L40 164M510 120L548 74M566 190L620 164", SOL, 17) },
  motocasco: { fondos: [SOL, CIELO], dibujo: suelo(340, 240, 540) +
    p("M96 330C96 166 214 66 350 66C494 66 590 170 590 320V452Q590 520 522 520H340Q300 520 288 486L272 440H140Q96 440 96 396z", AZUL) + p("M500 104C558 152 590 228 590 320V452Q590 520 522 520H430C520 440 550 260 500 104z", AZUL2) + p("M298 72Q324 66 350 66Q386 66 418 74Q452 190 430 330H380Q400 190 298 72z", BLANCO) +
    p("M86 300Q92 214 150 184H320Q362 184 362 226V304Q362 346 320 346H96Q82 330 86 300z", NOCHE) + p("M150 184H226L140 346H96Q82 330 86 300Q92 214 150 184z", "#1c4a80") + c(388, 262, 28, SOL) + c(388, 262, 11, NOCHE) + r(120, 384, 92, 16, NOCHE, 8) + r(120, 410, 92, 12, AZUL2, 6) + r(330, 470, 190, 18, SOL, 9) },
  mazo: { fondos: [NAVY, AZUL], dibujo: suelo(300, 250) + r(96, 546, 400, 44, SOL2, 14) + r(130, 508, 332, 44, SOL, 14) +
    g("rotate(-34 330 260)", r(300, 260, 56, 420, BLANCO, 26), r(336, 260, 20, 420, GRIS, 10), r(152, 118, 352, 176, SOL, 20), r(152, 230, 352, 64, SOL2, 20), r(128, 104, 58, 204, BLANCO, 18), r(470, 104, 58, 204, BLANCO, 18), r(168, 104, 18, 204, GRIS), r(510, 104, 18, 204, GRIS, 9), r(210, 144, 220, 18, "#ffe49a", 9)) },
  carpeta: { fondos: [SOL, CIELO, AZUL], dibujo:
    g("rotate(5 320 320)", r(122, 74, 410, 600, "#000", 34, 'opacity="0.13"'), r(110, 60, 410, 620, NAVY, 34), r(142, 104, 346, 580, BLANCO, 12), r(230, 34, 170, 72, GRIS, 18), r(284, 14, 62, 50, GRIS2, 20), c(315, 42, 13, NAVY),
      ...[0, 1, 2, 3].map((i) => { const y = 162 + i * 104; return r(174, y, 60, 60, i < 3 ? AZUL : HIELO, 14) + (i < 3 ? t(`M190 ${y + 31}L202 ${y + 43}L220 ${y + 19}`, BLANCO, 9) : "") + r(258, y + 8, [180, 150, 190, 130][i]!, 15, NAVY, 7) + r(258, y + 36, [120, 170, 100, 160][i]!, 12, GRIS, 6); })) +
    g("rotate(28 530 420)", r(500, 200, 54, 330, SOL2, 10), r(500, 200, 20, 330, "#ffe08d", 8), r(500, 170, 54, 44, NOCHE, 14), p("M500 530H554L527 596z", BLANCO), p("M518 574H536L527 596z", NOCHE)) },
  copa: { fondos: [AZUL, NAVY], dibujo: suelo(320, 170) +
    t("M460 40L300 300", SOL, 15) + p("M84 110H556L320 380z", BLANCO, 'opacity="0.26"') + p("M144 178H496L320 380z", SOL) + p("M430 178H496L320 380L300 356z", SOL2) + t("M84 110H556L320 380z", BLANCO, 15) + r(309, 374, 22, 190, BLANCO) + p("M196 590Q210 556 320 552T444 590z", BLANCO) + c(388, 160, 30, VERDE) + c(394, 154, 9, "#e5483a") +
    c(522, 96, 66, SOL2) + c(522, 96, 54, "#fff0c4") + [0, 60, 120, 180, 240, 300].map((a) => g(`rotate(${a} 522 96)`, p("M522 88L508 54Q522 46 536 54z", SOL2))).join("") },
  cafe: { fondos: [AZUL, CIELO, SOL], dibujo: suelo(290, 260) +
    t("M200 176Q170 130 200 92T200 20M290 176Q260 130 290 92T290 20M380 176Q350 130 380 92T380 20", BLANCO, 19) + t("M476 290H520Q596 290 596 366T520 442H462", BLANCO, 38) + p("M90 226H490V440Q490 556 374 556H206Q90 556 90 440z", BLANCO) + p("M430 226H490V440Q490 556 374 556H320Q430 540 430 430z", HIELO) + e(290, 228, 200, 38, GRIS) + e(290, 232, 176, 28, "#5b3216") + e(250, 226, 70, 9, "#8a5227") +
    r(30, 556, 520, 36, NAVY, 18) + c(270, 390, 60, NAVY) + g("rotate(30 270 390)", e(270, 390, 25, 38, SOL), t("M270 356Q258 390 270 424", NAVY, 7)) },
  muestrario: { fondos: [NAVY, HIELO], dibujo: g("translate(74 34) scale(.94)", 
    [[-38, AZUL], [-18, CIELO], [2, SOL], [22, "#e5483a"]].map(([a, f], i) => g(`rotate(${a} 330 570)`, r(262, 40, 136, 580, "#000", 18, 'opacity="0.10" transform="translate(5 3)"'), r(262, 40, 136, 580, BLANCO, 18), r(262, 40, 136, 400, f as string, 18), ...(i === 3 ? [r(262, 300, 136, 140, "#c23527"), r(286, 466, 88, 14, NAVY, 7), r(286, 492, 54, 11, GRIS, 5)] : []))).join("") + c(330, 570, 21, NOCHE) + c(330, 570, 9, GRIS)) },
  planta: { fondos: [SOL, HIELO, CIELO], dibujo: suelo(320, 170) +
    t("M320 420V200M320 340Q250 320 210 260M320 300Q400 280 440 210", VERDE2, 16) + p("M320 250C240 200 240 90 320 14C400 90 400 200 320 250z", VERDE) + p("M320 250C400 200 400 90 320 14z", VERDE2) + p("M236 300C150 320 80 270 64 170C170 160 236 210 236 300z", VERDE) + p("M236 300C216 236 150 196 64 170C170 160 236 210 236 300z", VERDE2) + p("M410 270C410 170 480 110 590 116C586 220 510 286 410 270z", VERDE) + p("M410 270C450 200 510 150 590 116C586 220 510 286 410 270z", VERDE2) +
    p("M176 440H464L436 566Q430 594 402 594H238Q210 594 204 566z", AZUL) + p("M410 440H464L436 566Q430 594 402 594H350Q396 560 410 440z", AZUL2) + r(152, 394, 336, 62, CLARO, 16) + r(430, 394, 58, 62, AZUL, 16) },
  registradora: { fondos: [SOL, CIELO], piso: true, dibujo:
    r(420, 60, 170, 90, NOCHE, 14) + r(490, 140, 28, 90, GRIS2) + r(434, 74, 142, 62, "#cfe6d2", 8) + peso(505, 105, 0.5, "#16351f") + p("M150 216H520L566 440H96z", AZUL) + p("M476 216H520L566 440H500z", AZUL2) + r(180, 116, 150, 110, BLANCO, 6) + t("M206 146H300M206 172H270M206 198H290", GRIS, 9) + r(166, 206, 178, 26, NOCHE, 10) +
    [0, 1, 2].flatMap((f) => [0, 1, 2, 3, 4].map((k) => r(170 - f * 8 + k * (62 + f * 3), 256 + f * 56, 48, 38, k === 4 ? SOL : BLANCO, 9))).join("") + r(64, 440, 534, 148, NAVY, 18) + r(64, 440, 534, 22, "#1a4c88", 10) + r(94, 486, 474, 74, NOCHE, 12) + r(286, 506, 90, 20, GRIS, 10) },
  // Recursos Humanos: el equipo que escoge a la gente, con los perfiles sobre la mesa y uno elegido
  equipo: { fondos: [SOL, AZUL, CIELO], dibujo: g("translate(56 24) scale(.92)",
    // él, a la izquierda
    g("translate(136 0)", p("M-112 470Q-118 300 -40 286H40Q118 300 112 470z", "#8a35e0"), p("M40 286Q118 300 112 470H40z", "#6a1fc0"), p("M-34 284L0 336L34 284z", BLANCO), r(-24, 236, 48, 66, "#7d4a2a", 20), e(0, 198, 60, 68, "#96592f"), c(-60, 204, 13, "#96592f"), c(60, 204, 13, "#96592f"), p("M-62 192Q-70 112 0 110T62 192Q50 158 30 156H-30Q-50 158 -62 192z", NOCHE), p("M-46 222Q-44 270 0 270T46 222Q30 240 0 240T-46 222z", NOCHE), t("M-16 244Q0 256 16 244", BLANCO, 7), c(-22, 202, 6, NOCHE), c(22, 202, 6, NOCHE)) +
    // ella, a la derecha
    g("translate(504 0)", p("M-70 180Q-76 104 0 102T70 180V292Q70 316 44 316H-44Q-70 316 -70 292z", "#5b3216"), p("M-112 470Q-118 304 -40 290H40Q118 304 112 470z", VERDE), p("M40 290Q118 304 112 470H40z", VERDE2), p("M-32 288Q0 338 32 288z", "#d99a6c"), r(-22, 240, 44, 62, "#c98757", 18), e(0, 204, 55, 64, "#e0a578"), p("M-58 196Q-58 128 6 128Q58 132 58 196Q36 176 22 152Q-8 186 -58 196z", "#5b3216"), c(-21, 208, 6, NOCHE), c(21, 208, 6, NOCHE), t("M-15 234Q0 248 15 234", "#a3392c", 7), c(-55, 226, 7, SOL), c(55, 226, 7, SOL)) +
    // la del centro, con sus rizos
    g("translate(320 0)", ...[[-66, 150, 40], [-82, 206, 40], [-70, 258, 34], [66, 150, 40], [82, 206, 40], [70, 258, 34], [-34, 106, 42], [34, 106, 42], [0, 92, 40]].map(([x, y, q]) => c(x!, y!, q!, "#2b160b")), p("M-128 480Q-134 314 -46 298H46Q134 314 128 480z", NAVY), p("M46 298Q134 314 128 480H58z", NOCHE), p("M-40 296L0 420L40 296z", BLANCO), r(-25, 244, 50, 72, "#a5663a", 20), p("M-25 292Q0 326 25 292V304Q0 340 -25 304z", "#a5663a"), e(0, 198, 64, 74, "#bd7a49"), p("M-66 186Q-62 122 0 120T66 186Q40 172 24 146Q-6 180 -66 186z", "#2b160b"), c(-25, 202, 7, NOCHE), c(25, 202, 7, NOCHE), c(-40, 224, 10, "#d98a63"), c(40, 224, 10, "#d98a63"), p("M-22 230Q0 236 22 230Q18 254 0 254T-22 230z", BLANCO), t("M-52 306L-6 430M52 306L6 430", SOL2, 9), r(-34, 420, 68, 50, BLANCO, 8)) +
    // la mesa con tres perfiles
    r(20, 462, 612, 150, "#000", 26, 'opacity=".13"') + r(8, 450, 612, 150, BLANCO, 26) + r(8, 450, 612, 22, HIELO, 11) +
    [[130, CIELO, "#96592f"], [314, SOL, "#bd7a49"], [498, "#a9dcc0", "#e0a578"]].map(([x, f, piel], i) => g(`translate(${x} ${i === 1 ? 512 : 534})`, i === 1 ? r(-92, -84, 184, 150, "#000", 22, 'opacity=".14"') + r(-94, -92, 184, 150, BLANCO, 22) : "", r(i === 1 ? -84 : -72, i === 1 ? -82 : -44, i === 1 ? 164 : 144, i === 1 ? 130 : 90, f as string, 16), g(i === 1 ? "translate(-34 -18) scale(1.1)" : "translate(-32 0) scale(.78)", c(0, -14, 21, piel as string), p("M-34 42Q-34 14 0 14T34 42z", i === 1 ? NAVY : BLANCO)), r(i === 1 ? 12 : 4, i === 1 ? -46 : -24, i === 1 ? 54 : 52, 12, i === 1 ? NAVY : BLANCO, 6), r(i === 1 ? 12 : 4, i === 1 ? -22 : -2, i === 1 ? 40 : 36, 12, BLANCO, 6))).join("") +
    c(404, 432, 34, BLANCO) + c(404, 432, 28, VERDE) + t("M391 433L401 443L419 421", BLANCO, 9) +
    // lo que buscan en la gente
    g("translate(228 56)", p("M-46 -40H46Q58 -40 58 -28V20Q58 32 46 32H22L4 54V32H-46Q-58 32 -58 20V-28Q-58 -40 -46 -40z", BLANCO), p("M0 20C-34 -2 -26 -26 -10 -26Q0 -26 0 -14Q0 -26 10 -26C26 -26 34 -2 0 20z", "#e5483a")) +
    g("translate(424 50)", p("M-46 -40H46Q58 -40 58 -28V20Q58 32 46 32H-4L-22 54V32H-46Q-58 32 -58 20V-28Q-58 -40 -46 -40z", BLANCO), g("scale(.26) translate(0 -14)", p("M0 -100L29 -38L97 -30L47 16L60 83L0 50L-60 83L-47 16L-97 -30L-29 -38z", SOL2, `stroke="${SOL2}" stroke-width="16" stroke-linejoin="round"`)))) },
  curriculum: { fondos: [AZUL, SOL, NAVY], dibujo:
    g("rotate(-5 280 320)", r(82, 64, 390, 540, "#000", 20, 'opacity="0.13"'), r(70, 50, 390, 550, BLANCO, 20), r(104, 88, 118, 138, CIELO, 14), c(163, 138, 27, BLANCO), p("M116 226Q118 174 163 174T210 226z", BLANCO), r(248, 100, 170, 24, NAVY, 12), r(248, 142, 126, 15, GRIS, 7), r(248, 170, 146, 15, GRIS, 7), ...[270, 298, 326, 382, 410, 438, 494, 522].map((y, i) => r(104, y, [310, 280, 200, 310, 240, 290, 170, 220][i]!, 14, i % 3 ? HIELO : GRIS, 7))) +
    g("rotate(-42 440 400)", r(414, 520, 52, 210, NOCHE, 24), r(424, 494, 32, 50, GRIS2)) + c(440, 390, 128, "#000", 'opacity="0.10"') + c(440, 380, 126, SOL2) + c(440, 380, 98, HIELO) + c(440, 354, 32, NAVY) + p("M378 440Q382 394 440 394T502 440Q476 474 440 474T378 440z", NAVY) + t("M370 350A78 78 0 0 1 410 314", BLANCO, 13) },
  casa: { fondos: [CIELO, SOL], piso: true, dibujo:
    r(446, 90, 62, 150, NOCHE, 6) + r(110, 270, 430, 318, BLANCO, 6) + r(470, 270, 70, 318, HIELO) + p("M326 60L616 300Q626 318 602 322H50Q26 318 36 300z", NAVY) + p("M326 60L616 300Q626 318 602 322H520L300 82z", NOCHE) + r(266, 400, 120, 188, AZUL, 10) + r(286, 424, 80, 56, CIELO, 8) + c(364, 510, 9, SOL) +
    [[142, 370], [424, 370]].map(([x, y]) => r(x!, y!, 92, 92, NAVY, 10) + r(x! + 10, y! + 10, 72, 72, SOL2, 5) + t(`M${x! + 46} ${y! + 8}V${y! + 84}M${x! + 8} ${y! + 46}H${x! + 84}`, NAVY, 8)).join("") + c(326, 214, 38, BLANCO) + p("M326 238C300 220 300 196 316 196Q326 196 326 206Q326 196 336 196C352 196 352 220 326 238z", "#e5483a") + c(136, 550, 38, VERDE) + c(590, 548, 46, VERDE2) },
  plano: { fondos: [SOL, HIELO], dibujo:
    g("rotate(-6 320 310)", r(64, 100, 520, 420, "#000", 8, 'opacity="0.13"'), r(50, 84, 520, 420, AZUL, 8), ...Array.from({ length: 9 }, (_, i) => r(98 + i * 52, 84, 2, 420, CLARO)), ...Array.from({ length: 7 }, (_, i) => r(50, 134 + i * 52, 520, 2, CLARO)), t("M110 150H400V230M400 300V440H110V150M110 300H230M290 300H400M260 150V210", BLANCO, 12), t("M230 300A60 60 0 0 1 290 240V300", BLANCO, 5), t("M440 150V440M430 150H450M430 440H450", BLANCO, 5), r(540, 70, 48, 450, BLANCO, 24), r(566, 70, 22, 450, GRIS, 11)) +
    g("rotate(38 420 430)", r(386, 210, 60, 330, SOL, 6), r(386, 210, 20, 330, "#ffe08d"), r(428, 210, 18, 330, SOL2), r(386, 176, 60, 40, "#e5483a", 10), p("M386 540H446L416 610z", "#fff0c4"), p("M406 588H426L416 610z", NOCHE)) },
  barras: { fondos: [NAVY, AZUL, HIELO], piso: true, dibujo:
    [[70, 400, CIELO, "#6ba6ee"], [204, 318, BLANCO, GRIS], [338, 220, CLARO, AZUL2], [472, 110, SOL, SOL2]].map(([x, y, f, s]) => r(x as number, y as number, 106, 588 - (y as number), f as string, 10) + r((x as number) + 78, y as number, 28, 588 - (y as number), s as string, 8)).join("") + t("M84 300L236 212L342 130L500 26M430 22L506 22L496 96", "#e5483a", 18) },
  maleta: { fondos: [CIELO, SOL], piso: true, dibujo:
    t("M236 130V34H412V130", NOCHE, 22) + c(196, 580, 24, NOCHE) + c(452, 580, 24, NOCHE) + r(120, 124, 408, 444, AZUL, 46) + p("M470 124H482Q528 124 528 170V522Q528 568 482 568H470z", AZUL2) + [196, 260, 324, 388, 452].map((x) => r(x - 7, 156, 14, 380, AZUL2, 7)).join("") + r(278, 108, 92, 34, NOCHE, 12) +
    g("rotate(-10 230 250)", r(160, 206, 150, 84, SOL, 12), t("M186 250L214 236L260 246L286 236", NAVY, 9)) + g("rotate(8 400 400)", c(400, 390, 66, BLANCO), p("M400 348C376 348 360 366 360 386C360 412 400 440 400 440S440 412 440 386C440 366 424 348 400 348z", "#e5483a"), c(400, 386, 14, BLANCO)) + g("rotate(-6 230 460)", r(170, 424, 128, 76, NAVY, 38), t("M200 462H268", BLANCO, 12)) },
  cama: { fondos: [NAVY, SOL, CIELO], piso: true, dibujo:
    r(60, 130, 540, 330, AZUL2, 40) + t("M180 170V300M300 170V300M420 170V300M520 170V300", AZUL, 10) + r(104, 252, 210, 124, HIELO, 40) + r(346, 252, 210, 124, HIELO, 40) + r(104, 244, 210, 118, BLANCO, 40) + r(346, 244, 210, 118, BLANCO, 40) + p("M48 370Q48 340 84 340H576Q612 340 612 370V560H48z", BLANCO) + p("M48 430H612V560H48z", SOL2) + p("M48 418Q330 446 612 418V470Q330 496 48 470z", SOL) + r(66, 552, 40, 40, NOCHE, 6) + r(554, 552, 40, 40, NOCHE, 6) },
  calendario: { fondos: [AZUL, CIELO, SOL], dibujo:
    g("rotate(6 320 320)", r(82, 104, 480, 480, "#000", 36, 'opacity="0.13"'), r(68, 88, 480, 480, BLANCO, 36), p("M68 216V124Q68 88 104 88H512Q548 88 548 124V216z", NAVY), ...[170, 308, 446].map((x) => r(x - 14, 44, 28, 92, GRIS, 14)), ...[0, 1, 2, 3].flatMap((f) => [0, 1, 2, 3, 4].map((k) => { const x = 98 + k * 86, y = 242 + f * 78, listo = f * 5 + k < 9; return r(x, y, 70, 62, listo ? HIELO : f === 1 && k === 4 ? SOL : "#eef3fa", 12) + (listo ? t(`M${x + 21} ${y + 32}L${x + 32} ${y + 43}L${x + 50} ${y + 20}`, AZUL, 8) : ""); }))) },
  hilo: { fondos: [CIELO, SOL], dibujo: suelo(270, 170) +
    p("M130 90H410Q430 90 426 112L404 160H136L114 112Q110 90 130 90z", BLANCO) + p("M136 520H404L426 570Q430 592 410 592H130Q110 592 114 570z", BLANCO) + p("M340 90H410Q430 90 426 112L404 160H330z", GRIS) + p("M330 520H404L426 570Q430 592 410 592H340z", GRIS) + r(136, 160, 268, 360, AZUL, 10) + r(330, 160, 74, 360, AZUL2, 10) + Array.from({ length: 9 }, (_, i) => t(`M140 ${188 + i * 38}L400 ${176 + i * 38}`, i % 2 ? CLARO : AZUL2, 8)).join("") +
    t("M402 480Q500 500 520 380T548 96", AZUL, 9) + g("rotate(14 540 300)", p("M524 70Q540 30 556 70L548 560L540 600L532 560z", NOCHE), e(540, 92, 5, 24, CIELO)) },
  celular: { fondos: [AZUL, SOL, NAVY], dibujo:
    g("rotate(9 320 320)", r(162, 34, 320, 640, "#000", 52, 'opacity="0.14"'), r(148, 18, 320, 660, NOCHE, 52), r(166, 36, 284, 640, BLANCO, 38), r(258, 48, 100, 22, NOCHE, 11), c(206, 108, 23, SOL), r(242, 94, 120, 13, NAVY, 6), r(242, 114, 80, 10, GRIS, 5), r(166, 146, 284, 270, CIELO), p("M166 416V340L250 262L330 344L372 306L450 380V416z", AZUL), c(382, 204, 30, SOL), c(308, 282, 46, BLANCO), p("M294 256L334 282L294 308z", NAVY), p("M212 484C176 460 178 430 198 430Q212 430 212 446Q212 430 226 430C246 430 248 460 212 484z", "#e5483a"), t("M282 434H314Q328 434 328 448V460Q328 474 314 474H302L286 488V474Q270 472 270 458V448Q270 434 284 434", NAVY, 8), r(190, 512, 210, 13, NAVY, 6), r(190, 538, 150, 12, GRIS, 6)) +
    g("rotate(-12 100 200)", p("M36 150H156Q180 150 180 174V226Q180 250 156 250H116L86 282V250H60Q36 250 36 226z", "#e5483a"), p("M108 230C78 210 80 178 96 178Q108 178 108 192Q108 178 120 178C136 178 138 210 108 230z", BLANCO)) + g("rotate(10 560 400)", c(552, 420, 52, SOL2), t("M530 420H574M552 398V442", BLANCO, 13)) },
  monedas: { fondos: [AZUL, NAVY], piso: true, dibujo: (() => {
    const pila = (x: number, n: number) => Array.from({ length: n }, (_, i) => { const y = 556 - i * 42; return p(`M${x} ${y}V${y + 22}A86 20 0 0 0 ${x + 172} ${y + 22}V${y}z`, i % 2 ? SOL2 : SOL3) + e(x + 86, y, 86, 20, SOL) ; }).join("");
    return pila(60, 4) + pila(246, 7) + pila(432, 10) + c(180, 210, 108, SOL3) + c(172, 202, 108, SOL) + c(172, 202, 84, SOL2) + c(172, 202, 76, SOL) + peso(172, 202, 1.45, NAVY); })() },
  volante: { fondos: [CIELO, SOL], dibujo:
    c(336, 338, 236, "none", 'stroke="#000" stroke-width="50" opacity="0.12"') + c(326, 322, 236, "none", `stroke="${NOCHE}" stroke-width="50"`) + t("M118 240A224 224 0 0 1 240 114", "#2d5384", 12) + p("M112 300Q220 250 326 250T540 300V350Q470 340 420 390Q380 440 372 540H280Q272 440 232 390Q182 340 112 350z", AZUL) + p("M326 250Q440 250 540 300V350Q470 340 420 390Q380 440 372 540H326z", AZUL2) + c(326, 346, 66, NAVY) + c(326, 346, 48, SOL) + g("translate(326 346) scale(.5)", t("M-40 10L-20 -24H20L40 10M-52 10H52V36H-52z", NAVY, 12)) },
  reloj: { fondos: [SOL, HIELO], dibujo: suelo(320, 180) +
    t("M196 520L160 590M444 520L480 590", NOCHE, 28) + p("M100 190A96 96 0 0 1 250 76z", AZUL) + p("M540 190A96 96 0 0 0 390 76z", AZUL2) + t("M320 60V96", NOCHE, 24) + c(320, 330, 232, NAVY) + c(320, 330, 196, BLANCO) + [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((a) => g(`rotate(${a} 320 330)`, r(a % 90 ? 316 : 312, 150, a % 90 ? 8 : 16, a % 90 ? 22 : 34, a % 90 ? GRIS2 : NAVY, 4))).join("") + t("M320 330V216", NOCHE, 18) + t("M320 330L404 382", AZUL, 18) + c(320, 330, 19, SOL2) },
};
