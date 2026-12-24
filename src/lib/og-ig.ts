import type { Nodo } from "./og";
import { AZUL, AZUL2, BLANCO, CIELO, GRIS, HIELO, NAVY, NOCHE, OBJETOS, SOL, SOL2, VERDE2, pantalla, type Objeto } from "./og-objetos";
import { anchoDe, bloque, dibujo, div, elegir, empresaCorta, linea, logo, lugarCorto, lugarN, objetoDe, oscuro, placa, S, salarioCorto, semilla, svg, tintaDe, tituloCorto, type DatosVacante } from "./og-vacante";

/**
 * Vacantes de Instagram y Facebook en vertical (1080×1350), con el estilo de las imágenes de WhatsApp. 24 dic 2026.
 * Carrusel: portada (siete que se turnan) → vacantes (cuatro diseños) → lista (tres) → cierre (tres). Las usa lib/ig.ts.
 */
const W = 1080, H = 1350, F = "Figtree";
const lienzo = (bg: string, ...c: unknown[]) => div({ width: W, height: H, position: "relative", overflow: "hidden", background: bg, fontFamily: F }, ...c);
const abs = (s: Record<string, unknown>, ...c: unknown[]) => div({ position: "absolute", ...s }, ...c);
const c2 = (bg: string) => (oscuro(bg) ? CIELO : bg === HIELO || bg === BLANCO ? AZUL : NAVY);
const cabeza = (bg: string, derecha?: Nodo | null) => abs({ left: 64, right: 64, top: 58, justifyContent: "space-between", alignItems: "center" }, logo(38, tintaDe(bg), c2(bg)), derecha ?? null);
const piso = (o: Objeto, y = 1290) => (o.piso ? abs({ left: 0, top: y, width: W, height: H - y, background: "rgba(0,0,0,0.13)" }) : null);
const boton = (bg: string, x = "Aplica gratis", tam = 62) => placa(x, tam, oscuro(bg) ? SOL : NOCHE, oscuro(bg) ? NOCHE : BLANCO);
const usuario = (color: string, tam = 32) => div({ fontSize: tam, fontWeight: 800, color, whiteSpace: "nowrap" }, "enlacelaboralrd.com");
const objDe = (d: { titulo: string; area?: string }, n = 0) => OBJETOS[objetoDe(d.titulo, d.area, n)]!;
const gigante = (x: string, ancho: number, max: number, color: string) => { const t = Math.min(max, Math.floor(ancho / (anchoDe(x) * 1.0))); return div({ fontFamily: S, fontWeight: 900, fontSize: t, lineHeight: 0.8, height: Math.round(t * 0.76), letterSpacing: -t * 0.014, color, whiteSpace: "nowrap" }, x); };

/** Dibujo suelto en medio de la pieza: se ve también lo que sobresale por arriba (el mango del sartén, el papel de la calculadora). `y` es donde empieza el cuadro normal. */
const suelto = (o: Objeto, salario: string, x: number, y: number, k: number) => abs({ left: x, top: Math.round(y - 170 * k) }, svg(Math.round(640 * k), Math.round(800 * k), o.dibujo.replace("@PANTALLA@", pantalla(salario)), "0 -170 640 800"));

/* ───────── Vacantes ───────── */
function escena(d: DatosVacante, n: number, k = 0): Nodo {
  const o = objDe(d, n), bg = elegir(o.fondos, (n >>> 8) + k), t = tintaDe(bg), empresa = empresaCorta(d.empresa), sal = salarioCorto(d.salario);
  return lienzo(bg, piso(o, 1302), suelto(o, d.salario, 354, 635, 1.135), cabeza(bg, lugarN(lugarCorto(d), 36, t)),
    abs({ left: 62, top: 158, width: 960, flexDirection: "column", gap: 20 }, bloque(tituloCorto(d.titulo), 950, 400, 250, t), empresa ? linea(empresa, 940, 42, t, true) : null),
    abs({ left: 62, bottom: 64, width: 480, flexDirection: "column", alignItems: "flex-start", gap: 20 }, sal ? placa(sal, sal.length > 12 ? 60 : 82, BLANCO, NAVY) : null, boton(bg, "Aplica gratis", sal ? 60 : 74)));
}
function carnet(d: DatosVacante, n: number, k = 0): Nodo {
  const [bg, sombra] = elegir([[SOL, SOL2], [AZUL, AZUL2], [CIELO, "#6aa5ee"]], (n >>> 8) + k) as [string, string], empresa = empresaCorta(d.empresa), sal = salarioCorto(d.salario);
  const cinta = `<path d="M330 -20H440L590 190H500z" fill="${NAVY}"/><path d="M750 -20H640L490 190H580z" fill="${NOCHE}"/><rect x="478" y="172" width="124" height="40" rx="10" fill="${GRIS}"/><rect x="518" y="204" width="44" height="54" rx="10" fill="#93a7c4"/>`;
  const silueta = `<circle cx="190" cy="150" r="82" fill="#9cc2f7"/><path d="M26 400Q26 250 190 250T354 400z" fill="#9cc2f7"/>`;
  return lienzo(bg, abs({ left: 0, top: 0 }, svg(W, 300, cinta)),
    abs({ left: 110, top: 226, width: 860, height: 1050, transform: "rotate(-2deg)" }, abs({ left: 20, top: 24, width: 860, height: 1050, borderRadius: 60, background: sombra }),
      abs({ left: 0, top: 0, width: 860, height: 1050, borderRadius: 60, background: BLANCO, overflow: "hidden" }, abs({ left: 0, top: 0, width: 860, height: 132, background: NAVY }), abs({ left: 360, top: 26, width: 140, height: 30, borderRadius: 15, background: bg }),
        abs({ left: 48, right: 48, top: 66, justifyContent: "space-between", alignItems: "center" }, logo(34, BLANCO, CIELO), div({ fontSize: 28, fontWeight: 800, color: BLANCO }, "@enlacelaboralrd")),
        abs({ left: 48, top: 168, width: 388, height: 400, borderRadius: 30, background: HIELO, overflow: "hidden", border: `6px dashed ${AZUL}` }, abs({ left: 0, top: 0 }, svg(376, 388, silueta, "0 0 380 392")), abs({ left: 0, bottom: 24, width: 376, justifyContent: "center" }, div({ padding: "10px 30px", borderRadius: 99, background: AZUL, color: BLANCO, fontSize: 38, fontWeight: 800 }, "Tu foto aquí"))),
        abs({ left: 470, top: 168, width: 350, height: 400, borderRadius: 30, background: objDe(d, n).fondos.includes(bg) ? bg : objDe(d, n).fondos[0], overflow: "hidden" }, abs({ left: 0, top: 24 }, dibujo(objDe(d, n), d.salario, 0.56))),
        abs({ left: 50, top: 602, width: 764, height: 412, flexDirection: "column", justifyContent: "space-between" }, div({ flexDirection: "column", gap: 14 }, empresa ? linea(empresa, 756, 40, AZUL, true) : null, bloque(tituloCorto(d.titulo), 760, empresa ? 230 : 280, 190, NAVY)),
          div({ alignItems: "center", gap: 26 }, sal ? placa(sal, sal.length > 12 ? 58 : 74, SOL, NOCHE) : placa("Aplica gratis", 62, NOCHE, BLANCO), lugarN(lugarCorto(d), 36, NOCHE, AZUL))))));
}
function cartel(d: DatosVacante, n: number, k = 0): Nodo {
  const o = objDe(d, n), empresa = empresaCorta(d.empresa), sal = salarioCorto(d.salario);
  const pares = ([[SOL, NOCHE, SOL], [AZUL, SOL, NOCHE], [NAVY, SOL, NOCHE], [HIELO, AZUL, BLANCO], [CIELO, NAVY, BLANCO]] as [string, string, string][]).filter(([b]) => o.fondos.includes(b));
  const [bg, banda, tb] = elegir(pares, (n >>> 8) + k), t = tintaDe(bg);
  return lienzo(bg, cabeza(bg, lugarN(lugarCorto(d), 36, t)), abs({ left: 60, top: 150, width: 960, height: 510, alignItems: "center" }, bloque(tituloCorto(d.titulo).toUpperCase(), 958, 510, 400, t, 0.9)),
    suelto(o, d.salario, 619, 661, 0.72), empresa ? abs({ left: 62, top: 748, width: 520 }, linea(empresa, 510, 44, t, true)) : null, abs({ left: 62, top: empresa ? 846 : 760 }, boton(bg, "Aplica gratis", 64)),
    abs({ left: 0, bottom: 0, width: W, height: 236, background: banda, color: tb, alignItems: "center", justifyContent: "space-between", padding: "0 62px" },
      sal ? gigante(sal, 956, 220, tb) : div({ width: 956, justifyContent: "space-between", alignItems: "center" }, div({ fontFamily: S, fontWeight: 900, fontSize: 118, lineHeight: 1 }, "Te buscan a ti"), usuario(tb, 32))));
}
function sueldo(d: DatosVacante, n: number, k = 0): Nodo {
  const o = objDe(d, n), bg = elegir(o.fondos, (n >>> 8) + k), t = tintaDe(bg), empresa = empresaCorta(d.empresa), resalta = oscuro(bg) ? SOL : bg === HIELO ? AZUL : NAVY;
  const [a, b] = salarioCorto(d.salario).split(" a ") as [string, string?];
  return lienzo(bg, piso(o, b ? 1317 : 1311), b ? suelto(o, d.salario, 568, 846, 0.8) : suelto(o, d.salario, 472, 752, 0.95), cabeza(bg, lugarN(lugarCorto(d), 36, t)),
    abs({ left: 58, top: 158, width: 970, flexDirection: "column", gap: 26 }, b ? div({ flexDirection: "column", gap: 22 }, gigante(a, 960, 260, resalta), gigante(`a RD$${b.replace("RD$", "")}`, 960, 260, resalta)) : gigante(a, 964, 380, resalta)),
    abs({ left: 62, top: b ? 610 : 520, width: 960, flexDirection: "column", gap: 16 }, bloque(tituloCorto(d.titulo), 950, 210, 170, t), empresa ? linea(empresa, 940, 42, t) : null), abs({ left: 62, bottom: 70 }, boton(bg, "Aplica gratis", 66)));
}
const DIS = { escena, carnet, cartel, sueldo };
/** La posición en el carrusel decide el diseño, para que dos seguidas nunca salgan iguales; el día cambia por cuál empieza. */
export function vacante(d: DatosVacante, posicion: number, dia: number): Nodo {
  const n = semilla(d.id), monto = Number((d.salario.match(/[\d,]+/)?.[0] ?? "0").replace(/,/g, ""));
  const turno = (["escena", "cartel", "escena", "carnet"] as const)[(posicion + dia) % 4]!;
  // El salario gigante, solo si llama la atención por sí mismo.
  const dis = monto >= 35_000 && posicion % 3 === dia % 3 ? "sueldo" : turno;
  return DIS[dis](d, n, posicion);
}

/* ───────── Portadas ───────── */
export type Resumen = { titulo: string; empresa: string; provincia: string; salario: string; area?: string };
const cuantas = (l: Resumen[]) => `${l.length} ${l.length === 1 ? "vacante" : "vacantes"}`;
const desliza = (color: string) => div({ alignItems: "center", gap: 16, fontSize: 38, fontWeight: 800, color, whiteSpace: "nowrap" }, "Desliza", svg(64, 40, `<path d="M4 20H56M40 4L58 20L40 36" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`));
/** Dibujos distintos de las vacantes de hoy. */
const dibujosDe = (l: Resumen[], cuantos: number) => { const s = new Set<string>(); l.forEach((v, i) => { for (const k of [i, i + 2, i + 4]) if (s.size <= l.length) s.add(objetoDe(v.titulo, v.area, k)); }); return [...s, "cajas", "laptop", "audifonos", "carpeta", "llave", "maleta"].filter((x, i, a) => a.indexOf(x) === i).slice(0, cuantos).map((x) => OBJETOS[x]!); };

const mosaico = (l: Resumen[], fecha: string): Nodo => {
  const os = dibujosDe(l, 6), usados: string[] = [];
  const casilla = (o: Objeto, i: number) => { const f = o.fondos.find((x) => x !== usados[i - 1] && x !== usados[i - 3]) ?? o.fondos[0]!; usados.push(f); return abs({ left: (i % 3) * 360, top: 150 + Math.floor(i / 3) * 354, width: 360, height: 354, background: f, overflow: "hidden" }, abs({ left: 0, top: 0 }, dibujo(o, "", 0.5625))); };
  return lienzo(NOCHE, ...os.map(casilla), cabeza(NAVY, div({ fontSize: 30, fontWeight: 800, color: CIELO }, fecha)), abs({ left: 62, top: 892, flexDirection: "column", gap: 16 }, gigante("Hoy te buscan", 956, 300, BLANCO), div({ fontSize: 46, fontWeight: 800, color: SOL }, `${cuantas(l)} de hoy, con su enlace para aplicar`)), abs({ left: 62, right: 62, bottom: 62, justifyContent: "space-between", alignItems: "center" }, usuario(BLANCO), desliza(SOL)));
};
const cifra = (l: Resumen[], fecha: string): Nodo => {
  const os = dibujosDe(l, 2), x = String(l.length);
  return lienzo(SOL, cabeza(SOL, div({ fontSize: 30, fontWeight: 800, color: NOCHE }, fecha)), abs({ left: 40, top: 164, fontFamily: S, fontWeight: 900, fontSize: 1010, lineHeight: 0.8, height: 760, letterSpacing: -14, color: AZUL2 }, x),
    abs({ left: 500, top: 220 }, dibujo(os.find((o) => o.fondos.includes(SOL)) ?? os[0]!, "", 0.94)), abs({ left: 0, bottom: 0, width: W, height: 450, background: NOCHE }), abs({ left: 62, top: 940, flexDirection: "column", gap: 20 }, gigante(l.length === 1 ? "vacante de hoy" : "vacantes de hoy", 956, 260, BLANCO), div({ fontSize: 42, fontWeight: 800, color: SOL }, "Una puede ser la tuya")), abs({ left: 62, right: 62, bottom: 62, justifyContent: "space-between", alignItems: "center" }, usuario(BLANCO), desliza(SOL)));
};
const franjas = (l: Resumen[], fecha: string): Nodo => {
  const v = l.slice(0, 5), al = 900 / v.length, cs: [string, string][] = [[AZUL, BLANCO], [SOL, NOCHE], [CIELO, NOCHE], [BLANCO, NAVY], [AZUL2, SOL]];
  return lienzo(NAVY, cabeza(NAVY, div({ fontSize: 30, fontWeight: 800, color: CIELO }, fecha)), abs({ left: 62, top: 142 }, gigante("Hoy se busca", 956, 220, SOL)),
    ...v.map((x, i) => abs({ left: 0, top: 344 + i * al, width: W, height: al + 1, background: cs[i]![0], alignItems: "center", padding: "0 62px", justifyContent: "space-between" }, bloque(tituloCorto(x.titulo), x.salario ? 660 : 940, al - 44, 130, cs[i]![1]), x.salario ? div({ fontFamily: S, fontWeight: 900, fontSize: 64, lineHeight: 1, color: cs[i]![1], whiteSpace: "nowrap" }, x.salario) : null)),
    abs({ left: 62, right: 62, bottom: 32, justifyContent: "space-between", alignItems: "center" }, usuario(BLANCO), desliza(SOL)));
};
const pizarra = (l: Resumen[], fecha: string): Nodo => {
  const v = l.slice(0, 4), pos = [[70, 420, -4], [552, 392, 3], [92, 806, 3], [560, 826, -3]], cs = [SOL, BLANCO, CIELO, SOL];
  return lienzo("#d9a066", abs({ left: 0, top: 0 }, svg(W, H, `<rect width="1080" height="1350" fill="#c98f55"/><rect x="26" y="26" width="1028" height="1298" fill="#dcab74"/>${Array.from({ length: 90 }, (_, i) => `<circle cx="${(i * 197) % 1030 + 25}" cy="${(i * 331) % 1300 + 25}" r="${3 + (i % 4)}" fill="#c98f55" opacity="0.6"/>`).join("")}`)),
    abs({ left: 60, top: 60, width: 960, height: 292, background: NAVY, borderRadius: 14, transform: "rotate(-1deg)", flexDirection: "column", justifyContent: "center", padding: "0 44px", gap: 20 }, gigante("Hoy contratan", 860, 220, BLANCO), div({ width: 868, justifyContent: "space-between", alignItems: "center", fontSize: 32, fontWeight: 800, color: SOL }, div({}, fecha), logo(28, BLANCO, CIELO))),
    ...v.map((x, i) => abs({ left: pos[i]![0], top: pos[i]![1], width: 440, height: 380, transform: `rotate(${pos[i]![2]}deg)` }, abs({ left: 10, top: 14, width: 440, height: 380, background: "rgba(0,0,0,0.2)" }), abs({ left: 0, top: 0, width: 440, height: 380, background: cs[i], flexDirection: "column", justifyContent: "space-between", padding: "58px 34px 30px" }, bloque(tituloCorto(x.titulo), 374, 196, 92, NOCHE, 0.92), div({ flexDirection: "column", gap: 4 }, x.salario ? div({ fontFamily: S, fontWeight: 900, fontSize: 56, lineHeight: 1, color: cs[i] === CIELO ? NAVY : cs[i] === SOL ? NAVY : VERDE2 }, x.salario) : null, div({ fontSize: 28, fontWeight: 800, color: NAVY }, x.provincia))),
      abs({ left: 200, top: -14 }, svg(40, 48, `<circle cx="20" cy="20" r="18" fill="#e5483a"/><circle cx="14" cy="14" r="6" fill="#ff9d92"/>`)))),
    abs({ left: 62, right: 62, bottom: 50, justifyContent: "space-between", alignItems: "center" }, usuario(NOCHE), desliza(NOCHE)));
};
const protagonista = (l: Resumen[], fecha: string): Nodo => {
  const o = dibujosDe(l, 1)[0]!, bg = o.fondos[0]!, t = tintaDe(bg), resto = l.length - 1;
  return lienzo(bg, piso(o, 1103), suelto(o, "", 242, 556, 0.93), cabeza(bg, div({ fontSize: 30, fontWeight: 800, color: t }, fecha)), abs({ left: 62, top: 146, width: 960, flexDirection: "column", gap: 16 }, div({ fontSize: 46, fontWeight: 800, color: t }, "Hoy están buscando"), bloque(tituloCorto(l[0]!.titulo), 950, 320, 250, oscuro(bg) ? SOL : NAVY)),
    abs({ left: 0, bottom: 0, width: W, height: 208, background: oscuro(bg) ? SOL : NOCHE, alignItems: "center", justifyContent: "space-between", padding: "0 62px" }, div({ fontFamily: S, fontWeight: 900, fontSize: 92, lineHeight: 1, color: oscuro(bg) ? NOCHE : BLANCO, whiteSpace: "nowrap" }, resto > 0 ? `y ${resto} ${resto === 1 ? "puesto" : "puestos"} más` : "¿Eres tú?"), desliza(oscuro(bg) ? NOCHE : SOL)));
};
const silla = (l: Resumen[], fecha: string): Nodo => lienzo(AZUL, abs({ left: 0, top: 1080, width: W, height: 270, background: AZUL2 }), abs({ left: 0, top: 0 }, svg(W, H, `<path d="M540 -40L170 1180H910z" fill="#fff" opacity="0.13"/><ellipse cx="540" cy="1182" rx="370" ry="64" fill="#fff" opacity="0.2"/>`)),
  abs({ left: 200, top: 584 }, dibujo({ ...OBJETOS["silla"]!, dibujo: OBJETOS["silla"]!.dibujo.replaceAll(AZUL2, SOL2).replaceAll(AZUL, SOL).replaceAll("#3b86ff", "#ffd970") }, "", 1.0)), cabeza(AZUL, div({ fontSize: 30, fontWeight: 800, color: BLANCO }, fecha)), abs({ left: 62, top: 160, flexDirection: "column", gap: 22 }, gigante("Este puesto", 956, 260, BLANCO), gigante("te espera", 956, 260, SOL)),
  abs({ left: 62, right: 62, bottom: 56, justifyContent: "space-between", alignItems: "center" }, placa(`${cuantas(l)} de hoy`, 60, SOL, NOCHE), desliza(BLANCO)));
const celular = (l: Resumen[], fecha: string): Nodo => {
  const v = l.slice(0, 4);
  return lienzo(CIELO, cabeza(CIELO, div({ fontSize: 30, fontWeight: 800, color: NOCHE }, fecha)), abs({ left: 62, top: 146, flexDirection: "column", gap: 20 }, gigante("Te llegaron", 956, 210, NOCHE), gigante(cuantas(l), 956, 210, AZUL2)),
    abs({ left: 150, top: 540, width: 780, height: 1000, borderRadius: 90, background: "rgba(0,0,0,0.16)" }), abs({ left: 130, top: 520, width: 780, height: 1000, borderRadius: 90, background: NOCHE }), abs({ left: 156, top: 546, width: 728, height: 960, borderRadius: 66, background: AZUL }), abs({ left: 410, top: 562, width: 220, height: 40, borderRadius: 20, background: NOCHE }),
    ...v.map((x, i) => abs({ left: 96 - (i % 2) * 24 + 12, top: 636 + i * 148, width: 860, height: 132, borderRadius: 34, background: BLANCO, alignItems: "center", gap: 24, padding: "0 26px", boxShadow: "0 12px 20px rgba(6,24,47,0.22)" }, div({ width: 84, height: 84, borderRadius: 22, background: [SOL, HIELO, SOL, HIELO][i], alignItems: "center", justifyContent: "center", overflow: "hidden" }, dibujo(objDe(x, i), "", 0.125)),
      div({ flexDirection: "column", gap: 4, width: x.salario ? 470 : 690 }, bloque(tituloCorto(x.titulo), x.salario ? 460 : 680, 66, 58, NAVY, 0.94), div({ fontSize: 25, fontWeight: 800, color: "#4a5f7d" }, x.provincia)), x.salario ? div({ fontFamily: S, fontWeight: 900, fontSize: 50, color: VERDE2, whiteSpace: "nowrap" }, x.salario) : null)),
    abs({ left: 0, bottom: 0, width: W, height: 104, background: NOCHE, alignItems: "center", justifyContent: "space-between", padding: "0 62px" }, usuario(BLANCO), desliza(SOL)));
};
const PORTADAS = [mosaico, franjas, protagonista, celular, cifra, pizarra, silla];
export const TOTAL_PORTADAS = PORTADAS.length;
export const portada = (l: Resumen[], fecha: string, turno: number): Nodo => {
  const i = ((turno % PORTADAS.length) + PORTADAS.length) % PORTADAS.length;
  // La pizarra y el celular necesitan al menos tres vacantes para verse llenos.
  return (l.length < 3 && (i === 3 || i === 5) ? protagonista : PORTADAS[i]!)(l, fecha);
};

/* ───────── Lista ───────── */
export function lista(l: Resumen[], turno: number): Nodo {
  const [bg, marco, tinta, numero, tn] = elegir([[AZUL, BLANCO, NAVY, SOL, NOCHE], [SOL, NOCHE, BLANCO, SOL, NOCHE], [NAVY, SOL, NOCHE, NOCHE, SOL]], turno) as [string, string, string, string, string], v = l.slice(0, 9), al = Math.min(124, 872 / v.length);
  return lienzo(bg, cabeza(bg), abs({ left: 62, top: 140 }, gigante("¿Cuál es la tuya?", 956, 220, oscuro(bg) ? BLANCO : NOCHE)),
    abs({ left: 62, top: 318, width: 956, height: al * v.length + 36, borderRadius: 40, background: marco, flexDirection: "column", padding: "18px 34px" }, ...v.map((x, i) => div({ height: al, width: 888, alignItems: "center", gap: 24, ...(i ? { borderTop: `3px solid ${marco === BLANCO ? HIELO : "rgba(128,140,160,0.28)"}` } : {}) },
      div({ width: 62, height: 62, borderRadius: 18, background: numero, color: tn, fontFamily: S, fontWeight: 900, fontSize: 48, lineHeight: 1, alignItems: "center", justifyContent: "center", paddingBottom: 6 }, String(i + 1)),
      div({ width: x.salario ? 540 : 790, alignItems: "center" }, bloque(tituloCorto(x.titulo), x.salario ? 536 : 786, al - 22, 66, tinta, 0.92)), x.salario ? div({ width: 238, justifyContent: "flex-end", fontFamily: S, fontWeight: 900, fontSize: 52, color: marco === BLANCO ? VERDE2 : tinta, whiteSpace: "nowrap" }, x.salario) : null))),
    abs({ left: 62, right: 62, bottom: 48, justifyContent: "space-between", alignItems: "center" }, div({ fontSize: 32, fontWeight: 800, color: tintaDe(bg) }, "Enlace en el perfil"), usuario(tintaDe(bg))));
}

/* ───────── Cierre ───────── */
export function cierre(turno: number): Nodo {
  const [bg, obj, a, b, t2] = elegir([[SOL, "megafono", "Etiqueta a quien", "busca trabajo", "Un mensaje tuyo puede cambiarle el mes."], [NAVY, "reloj", "Mañana hay", "vacantes nuevas", "Síguenos para que no se te pase ninguna."], [CIELO, "curriculum", "¿Tu CV está", "al día?", "Hazlo gratis en minutos y descárgalo en PDF."]], turno) as [string, string, string, string, string], o = OBJETOS[obj]!, t = tintaDe(bg);
  return lienzo(bg, abs({ left: obj === "curriculum" ? 472 : 236, top: 556 }, dibujo(o, "", 0.95)), cabeza(bg), abs({ left: 62, top: 152, flexDirection: "column", gap: 24 }, gigante(a, 956, 200, t), gigante(b, 956, 220, oscuro(bg) ? SOL : AZUL2), div({ fontSize: 40, fontWeight: 800, color: t }, t2)),
    abs({ left: 0, bottom: 0, width: W, height: 196, background: oscuro(bg) ? SOL : NOCHE, alignItems: "center", justifyContent: "space-between", padding: "0 62px" }, div({ fontFamily: S, fontWeight: 900, fontSize: 84, lineHeight: 1, color: oscuro(bg) ? NOCHE : BLANCO }, "enlacelaboralrd.com"), div({ fontSize: 32, fontWeight: 800, color: oscuro(bg) ? NOCHE : SOL }, "Aplica gratis")));
}
