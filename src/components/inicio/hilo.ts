/**
 * El hilo del inicio: una sola línea que une la página, de las vacantes al logo (22 dic 2026; elegido por Kim).
 *
 * En las vacantes pasa finito y claro por detrás de las tarjetas. Al salir de ellas toma color y en cada tramo dibuja algo
 * distinto: el aro de historia nueva de Instagram, el país, las paradas de las secciones, las ramas de las áreas, la gráfica
 * del observatorio; tacha lo prohibido, subraya «búsqueda», dibuja las cuatro herramientas, sube el podio y sostiene el logo.
 * Se dibuja mientras la persona baja y ahí se queda: al subir no se borra ni se mueve.
 *
 * Es solo adorno: este archivo baja aparte cuando la página ya está lista (ver useHilo en routes/index.tsx). Sin él, con
 * «reducir movimiento» o sin JavaScript, todo se ve completo. No toca lo que pinta React: solo llena los <svg class="ini-hilo">
 * vacíos y marca con data-ya lo que ya encendió. Los elementos se buscan por data-hilo; el tramo, por data-h.
 */
import { ISLA } from "@/components/inicio/isla";

const NS = "http://www.w3.org/2000/svg";
type P = [number, number];
/** Cuánto se ha leído (px dentro del tramo) → cuánto se ha dibujado. */
type Tabla = P[];
type Encender = { e: Element; l: number; ya?: boolean };
type Pieza = { d: string; T: Tabla; L: number; p?: P[]; c?: string; g?: number; al?: Encender[]; e?: SVGPathElement; R?: number; v?: number };
type Caja = { l: number; t: number; r: number; b: number; w: number; h: number; x: number; y: number };
type Ctx = { W: number; H: number; /** Por dónde entra el hilo. */ x: number; movil: boolean; izq: number; der: number; el: Element; uno: (q: string) => Element | null; caja: (q: string | Element) => Caja; todas: (q: string) => Element[] };
type Salida = { sale: number; pz: Pieza[]; /** Hasta dónde llega de verdad, si la última pieza sigue de largo. */ fin?: number };
type Tramo = { el: Element; n: string; svg: SVGSVGElement; pz: Pieza[]; p: number; top: number };

const n1 = (v: number) => Math.round(v * 10) / 10;
const entre = (v: number, a: number, b: number) => Math.max(0, Math.min(1, (v - a) / (b - a || 1)));
const blando = (t: number) => t * t * (3 - 2 * t);
/** Un trazo libre: qué dibuja y entre qué alturas de la lectura. */
const trazo = (d: string, a: number, b: number, x: Partial<Pieza> = {}): Pieza => ({ d, T: [[a, 0], [b, 1]], L: 1, ...x });
const baja = (x: number, y: number, X: number, Y: number) => `M${n1(x)} ${n1(y)}C${n1(x)} ${n1((y + Y) / 2)} ${n1(X)} ${n1((y + Y) / 2)} ${n1(X)} ${n1(Y)}`;

/** Une puntos con esquinas redondas. Bajar va al paso del scroll; cruzar de lado gasta un poco más. */
function ruta(pts: P[], { r = 18, t = pts[0]![1], ...x }: Partial<Pieza> & { r?: number; t?: number } = {}): Pieza {
  const p = pts.filter((a, i) => !i || Math.hypot(a[0] - pts[i - 1]![0], a[1] - pts[i - 1]![1]) > 0.5);
  const punto = (b: P, a: P, q: number, l: number) => `${n1(b[0] + ((a[0] - b[0]) * q) / l)} ${n1(b[1] + ((a[1] - b[1]) * q) / l)}`;
  const T: Tabla = [[t, 0]];
  let d = `M${n1(p[0]![0])} ${n1(p[0]![1])}`, L = 0;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1]!, b = p[i]!, c = p[i + 1], u = Math.hypot(b[0] - a[0], b[1] - a[1]);
    L += u;
    t = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? t + Math.min(170, u * 0.24) : Math.max(t + u * 0.2, b[1]);
    T.push([t, L]);
    if (c) { const v = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(r, u / 2, v / 2); d += `L${punto(b, a, q, u)}Q${n1(b[0])} ${n1(b[1])} ${punto(b, c, q, v)}`; } else d += `L${n1(b[0])} ${n1(b[1])}`;
  }
  return { d, T, L: L || 1, p, ...x };
}
/** A qué largo del recorrido queda un punto. */
function donde(R: Pieza, x: number, y: number): number {
  const p = R.p!;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1]!, b = p[i]!, u = R.T[i]![1] - R.T[i - 1]![1] || 1;
    const s = ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / (u * u), lejos = Math.abs((x - a[0]) * (b[1] - a[1]) - (y - a[1]) * (b[0] - a[0])) / u;
    if (s > -0.02 && s < 1.02 && lejos < 4) return R.T[i - 1]![1] + s * u;
  }
  return 0;
}
const filasDe = <T extends Caja>(l: T[]) => l.reduce<T[][]>((F, t) => { const f = F.at(-1); if (f && Math.abs(f[0]!.t - t.t) < 12) f.push(t); else F.push([t]); return F; }, []);
/** Pasa por detrás de cada fila, de un lado al otro, y baja por el margen. Devuelve si terminó a la derecha. */
const serpiente = (k: Ctx, ys: number[], p: P[], der: boolean) => { for (const y of ys) { p.push([der ? k.der : k.izq, y], [der ? k.izq : k.der, y]); der = !der; } return der; };

/** Dibujos de una sola línea, en una hoja de 200 × 150: CV, insignia, entrevista y sueldo. Empiezan (i) y terminan (f) donde los toma el hilo. */
type Dibujo = { d: string; i: P; f: P };
const DIBUJO: Dibujo[] = [
  { d: "M50 0L50 134Q50 144 60 144L142 144Q152 144 152 134L152 44L118 8L74 8C62 8 60 22 66 32C70 40 78 46 88 46C100 46 104 24 90 22C76 20 72 46 88 46C104 46 110 58 104 66L74 66C66 66 66 84 74 84L128 84C136 84 136 102 128 102L74 102C66 102 66 120 74 120L112 120C150 120 160 104 200 100", i: [50, 0], f: [200, 100] },
  { d: "M0 100C22 100 40 106 54 134L70 124L84 140L92 101C70 97 56 80 56 58C56 33 76 14 100 14C124 14 144 33 144 58C144 80 130 97 108 101L116 140L130 124L146 134C160 106 178 100 200 100M80 58L94 73L122 43", i: [0, 100], f: [200, 100] },
  { d: "M0 100C12 100 16 88 16 78L16 34Q16 14 36 14L128 14Q148 14 148 34L148 68Q148 88 128 88L70 88L44 112L46 88C34 88 30 76 34 62C40 38 48 38 52 52C56 66 62 66 68 52C74 38 80 38 84 52C88 66 94 66 100 52C106 38 112 38 118 52C124 66 132 58 140 62C160 66 186 60 186 84L186 108Q186 122 172 122L168 122L172 142L148 122L112 122Q98 122 98 110C98 100 112 98 126 102C150 108 170 100 200 100", i: [0, 100], f: [200, 100] },
  { d: "M0 100C16 100 30 96 34 84C24 44 58 8 100 8C142 8 172 40 172 76C172 114 140 144 100 144C62 144 32 116 32 78C32 46 56 26 84 28C118 30 126 52 112 52C104 40 78 40 78 58C78 78 124 70 124 94C124 114 92 118 80 100M101 30L101 122C101 156 60 160 0 160", i: [0, 100], f: [0, 160] },
];
/** En celular el hilo baja: cada dibujo empieza arriba y termina abajo. */
const DIBUJO_M: Dibujo[] = [
  { d: DIBUJO[0]!.d.replace(/L112 120C.*$/, "L112 120C126 120 126 134 118 150"), i: [50, 0], f: [118, 150] },
  { d: "M100 0L100 14C124 14 144 33 144 58C144 82 124 102 100 102C76 102 56 82 56 58C56 33 76 14 100 14M86 99L74 140L88 131L100 150M114 99L126 140L112 131L100 150M80 58L94 73L122 43", i: [100, 0], f: [100, 150] },
  { d: "M118 0C118 10 110 14 100 14L36 14Q16 14 16 34L16 68Q16 88 36 88L46 88L44 112L70 88L128 88Q148 88 148 68L148 34Q148 14 128 14C90 14 36 26 34 62C40 38 48 38 52 52C56 66 62 66 68 52C74 38 80 38 84 52C88 66 94 66 100 52C106 38 112 38 118 52C124 66 136 62 150 62L172 62Q186 62 186 76L186 108Q186 122 172 122L112 122Q98 122 98 108L98 94C98 126 118 126 118 150", i: [118, 0], f: [118, 150] },
  { d: "M100 0L100 8C142 8 174 40 174 76C174 114 142 144 100 144C58 144 26 114 26 76C26 40 58 8 100 8C114 8 124 34 122 52C114 34 78 36 78 56C78 78 124 70 124 94C124 120 84 122 78 100M100 28L100 150", i: [100, 0], f: [100, 150] },
];
/** Aire a la izquierda de cada dibujo en su hoja. */
const ORILLA = [50, 54, 16, 26];
const LILA = "#8b5cf6", CLARO = { c: "#d2dff5", g: 2 };
const COLOR: Record<string, string> = { todas: "#ffd84d", emp: "#0a2f5c", cierre: "#8ec1ff" };
/** El país en dos mitades, de la costa norte a Santo Domingo, y sus dos islas. */
const TIERRA = ISLA.map((t) => t.split(" ").map((q) => q.split(",").map(Number) as P));

/** Colores que cambian a lo largo del trazo: van en una hoja aparte, que solo existe si hay hilo. */
const TINTAS: [string, string, [number, string][]][] = [
  ["gi", 'x1="0" y1="1" x2="1" y2="0"', [[0, "#f9a825"], [0.45, "#e1306c"], [0.7, "#c13584"], [1, "#5851db"]]],
  ["gi1", 'gradientUnits="userSpaceOnUse"', [[0, "#1d6ff2"], [0.45, "#5851db"], [1, "#c13584"]]],
  ["gi2", 'gradientUnits="userSpaceOnUse"', [[0, "#d6336c"], [0.5, "#5851db"], [1, "#1d6ff2"]]],
  ["ga", "", [[0, "#8b5cf6"], [0.6, "#7a5af5"], [1, "#1d6ff2"]]],
  ["gb", "", [[0, "#1d6ff2"], [0.35, "#7a5af5"], [1, "#a586f7"]]],
  ["gv", 'gradientUnits="userSpaceOnUse"', [[0, "#8b5cf6"], [1, "#1d6ff2"]]],
];
const url = (id: string) => `url(#ini-${id})`;
const tinta = (id: string, ...c: number[]) => ["x1", "y1", "x2", "y2"].forEach((a, i) => document.getElementById(`ini-${id}`)?.setAttribute(a, String(n1(c[i]!))));

/** Por dónde pasa el hilo en cada tramo (`pz`) y por dónde sale hacia el siguiente (`sale`). */
const TRAZOS: Record<string, (k: Ctx) => Salida> = {
  /* Vacantes de hoy: nace en el pulso y se va por detrás de la fila de tarjetas. */
  vac(k) {
    if (!k.uno("pulso")) return { sale: k.izq, pz: [] };
    const p = k.caja("pulso"), x = p.l + (k.movil ? 22 : 40), y = p.b + (k.movil ? 15 : 21), A: P[] = [[x, p.b - 8], [x, y], [k.izq, y]];
    if (k.movil || !k.uno("fila")) return { sale: k.izq, pz: [ruta([...A, [k.izq, k.H]], CLARO)] };
    const fila = k.caja("fila").t + 46;
    return { sale: k.W + 30, pz: [ruta([...A, [k.izq, fila], [k.W + 30, fila]], CLARO)] };
  },
  /* Más empleos: pasa por detrás de cada fila, llega al botón y de ahí sale con su color. */
  rec(k) {
    const F = filasDe(k.todas("[data-hilo=tarjetas]>li").filter((e) => (e as HTMLElement).offsetParent).map((e) => k.caja(e))), con = !!k.uno("mas"), b = k.caja(con ? "mas" : "ves"), ves = k.caja("ves"), M = b.x, ys = F.map((f) => f[0]!.t + 42), fuera = k.x > k.W;
    if (!F.length) return { sale: M, pz: [] };
    const p: P[] = [[k.x, fuera ? ys[0]! : 0]], der = k.movil ? false : serpiente(k, ys, p, fuera), y = con ? b.y : ves.b + 15;
    p.push([der ? k.der : k.izq, y], [con ? (der ? b.r + 5 : b.l - 5) : M, y]);
    return { sale: M, pz: [ruta(p, { ...CLARO, t: p[0]![1] - 40 }), ruta([[M, con ? ves.b + 9 : y], [M, k.H]], { t: y + 30 })] };
  },
  /* Instagram: dibuja el aro de «hay historia nueva» alrededor del logo. */
  ig(k) {
    const b = k.caja("banda"), i = k.caja("ig"), a = 6.5, l = i.l - a, t = i.t - a, r = i.r + a, z = i.b + a, q = 22, y = i.y, sube = b.t - 30;
    tinta("gi1", k.izq, 0, l, 0); tinta("gi2", 0, z, 0, b.b + 12);
    return { sale: i.x, pz: [ruta([[k.x, 0], [k.x, sube], [k.izq, sube], [k.izq, y - 20]]), trazo(`M${k.izq} ${n1(y - 20)}V${n1(y - 16)}Q${k.izq} ${n1(y)} ${k.izq + 16} ${n1(y)}H${n1(l)}`, y, y + 34, { c: url("gi1") }),
      trazo(`M${l} ${y}V${t + q}Q${l} ${t} ${l + q} ${t}H${r - q}Q${r} ${t} ${r} ${t + q}V${z - q}Q${r} ${z} ${r - q} ${z}H${l + q}Q${l} ${z} ${l} ${z - q}Z`, y + 34, y + 150, { c: url("gi") }), ruta([[i.x, z], [i.x, k.H]], { t: y + 130, c: url("gi2") })] };
  },
  /* Ferias: dibuja el país, de la costa norte a Santo Domingo. */
  fer(k) {
    const m = k.caja("isla"), s = m.w / 810, pt = ([x, y]: P): P => [m.l + (x - 160) * s, m.t + (y - 25) * s], camino = (a: P[]) => "M" + a.map((q) => pt(q).map(n1).join(" ")).join("L");
    const n = pt(TIERRA[0]![0]!), f = pt(TIERRA[0]!.at(-1)!), X = k.movil ? k.der : f[0], y = k.movil ? m.b + 12 : k.H - 1;
    return { sale: X, pz: [trazo(baja(k.x, 0, ...n), 0, n[1]), ...TIERRA.slice(0, 2).map((a) => trazo(camino(a), n[1], f[1] + 40)), ...TIERRA.slice(2).map((a) => trazo(camino(a) + "Z", f[1] + 10, f[1] + 70)), ruta([f, [f[0], y], [X, y], [X, k.H]], { t: f[1] + 40 })] };
  },
  /* Secciones: cada una es una parada que se enciende al pasar. */
  par(k) {
    const n = k.todas("[data-hilo=paradas] li").map((e) => ({ ...k.caja(e.querySelector("i")!), e })), der0 = k.x > k.W / 2, y = k.movil ? 20 : 26, p: P[] = [[k.x, 0], [k.x, y], [der0 ? k.der : k.izq, y]];
    const der = serpiente(k, filasDe(n).map((f) => f[0]!.y), p, der0), X = der ? k.der : k.izq, R = ruta([...p, [X, k.H]]);
    R.al = n.map((t) => ({ e: t.e, l: donde(R, t.x, t.y) }));
    return { sale: X, pz: [R] };
  },
  /* Empleos por área: baja por el centro y de él salen las ramas. */
  exp(k) {
    const L = k.caja("ramas"), x = k.movil ? k.izq : L.x, y = k.movil ? 20 : k.caja("exp-h").b + 11, R = ruta([[k.x, 0], [k.x, y], [x, y], [x, k.H]]);
    R.al = k.todas("[data-hilo=ramas]>li").map((e) => ({ e, l: donde(R, x, k.caja(e).b - 24) }));
    return { sale: x, pz: [R] };
  },
  /* Observatorio: del mismo hilo sale la gráfica, un punto por día. Sigue de largo por debajo de la curva azul. */
  obs(k) {
    const g = k.uno("graf"), dibujo = g?.querySelector("svg"), pz = [ruta([[k.x, 0], [k.x, k.H + 130]])];
    if (g && dibujo) {
      const c = k.caja(dibujo), dias = (g as HTMLElement).dataset["dias"]!.split(" ").map(Number), mas = Math.max(1, ...dias);
      pz.push(trazo("M" + dias.map((v, i) => `${n1(c.l + (i / (dias.length - 1)) * c.w)} ${n1(c.b - (v / mas) * c.h)}`).join("L"), c.t + 20, c.b + 130));
    }
    return { sale: k.x, fin: k.H, pz };
  },
  /* Lo prohibido: lo tacha palabra por palabra. */
  todas(k) {
    const w = k.todas("[data-hilo=tachar] span").map((e) => ({ ...k.caja(e), e: e.parentElement! })), F = filasDe(w), aire = k.movil ? 11 : 24, p: P[] = [[k.x, 0]];
    let x = k.x, der = !k.movil, y = 0;
    F.forEach((f, i) => { y = f[0]!.t + f[0]!.h * 0.54; p.push([x, y]); x = der ? k.izq : Math.min(k.der, Math.max(f.at(-1)!.r, F[i + 1]?.at(-1)!.r || 0) + aire); p.push([x, y]); der = !der; });
    const X = !der ? k.izq : k.movil ? k.der : Math.max(x, k.caja("programa").r + 24, k.caja(document.querySelector("[data-hilo=sub]") ?? k.el).r + 28), R = ruta([...p, [X, y], [X, k.H]]);
    R.al = w.map((b) => ({ e: b.e, l: donde(R, b.x, b.t + b.h * 0.54) }));
    return { sale: X, pz: [R] };
  },
  /* Consejos: subraya «búsqueda», pasa por la foto y dibuja las cuatro herramientas. */
  prep(k) {
    const c = k.todas("[data-hilo=dib]").map((e) => k.caja(e)), s = c[0]!.h / 150, u = k.caja("sub"), cita = k.uno("cita") as HTMLElement, ci = k.caja(cita), ar = k.caja("aro"), bl = k.caja("blog"), yu = u.b + (k.movil ? 2 : 5), pz: Pieza[] = [], lado = k.x < u.r;
    const D = k.movil ? DIBUJO_M : DIBUJO, o = c.map((b, i): P => [b.l + 2 - ORILLA[i]! * s, b.t]), pt = (i: number, q: P): P => [o[i]![0] + q[0] * s, o[i]![1] + q[1] * s];
    const pon = (d: string, x: number, y: number) => { let i = 0; return d.replace(/-?\d*\.?\d+/g, (m) => String(n1((i++ % 2 ? y : x) + Number(m) * s))); };
    cita.toggleAttribute("data-deizq", lado || k.movil);
    if (lado || k.movil) {
      const y0 = u.t - (k.movil ? 46 : 34), q = k.movil ? 9 : 18;
      pz.push(ruta([[k.x, 0], [k.x, y0], [k.izq, y0], [k.izq, ar.y], [ci.l + 3, ar.y]], { r: q }), trazo(`M${k.izq} ${n1(yu - q)}Q${k.izq} ${n1(yu)} ${k.izq + q} ${n1(yu)}H${n1(u.l - 3)}`, yu - q, yu + 6), trazo(`M${n1(u.l - 3)} ${n1(yu)}C${n1(u.l + u.w * 0.3)} ${n1(yu - 4)} ${n1(u.r - u.w * 0.25)} ${n1(yu - 5)} ${n1(u.r + 5)} ${n1(yu - 1)}`, yu + 6, yu + 70, { c: url("gb"), g: 4 }));
    } else pz.push(ruta([[k.x, 0], [k.x, yu - 1], [u.r + 5, yu - 1]], { r: 20 }), trazo(`M${n1(u.r + 5)} ${n1(yu - 1)}C${n1(u.r - u.w * 0.25)} ${n1(yu - 5)} ${n1(u.l + u.w * 0.3)} ${n1(yu - 4)} ${n1(u.l - 3)} ${n1(yu + 1)}`, yu + 8, yu + 60, { c: url("ga"), g: 4 }),
      trazo(`M${n1(u.l - 3)} ${n1(yu + 1)}C${n1(u.l - (u.l - ar.x) * 0.4)} ${n1(yu + 7)} ${n1(ar.x)} ${n1(yu + 3)} ${n1(ar.x)} ${n1(ci.t + 3)}`, yu + 60, yu + 130, { c: LILA }));
    pz.at(-1)!.al = [{ e: cita, l: 1 }];
    const y0 = c[0]!.t, largo = k.movil ? 0 : 360, paso = 0.25, e0 = pt(0, D[0]!.i);
    tinta("gv", 0, ci.b, 0, e0[1]);
    pz.push(trazo(baja(ar.x, ci.b - 2, ...e0), ci.b, Math.max(y0, ci.b + 30), { c: url("gv") }));
    c.forEach((b, i) => {
      const a = k.movil ? b.t - 10 : y0 + largo * i * paso, z = k.movil ? b.b + 34 : a + largo * paso * 0.78, f = pt(i, D[i]!.f);
      pz.push(trazo(pon(D[i]!.d, ...o[i]!), a, z));
      if (!c[i + 1]) return;
      const g = pt(i + 1, D[i + 1]!.i);
      pz.push(trazo(k.movil ? baja(...f, ...g) : `M${n1(f[0])} ${n1(f[1])}C${n1((f[0] + g[0]) / 2)} ${n1(f[1])} ${n1((f[0] + g[0]) / 2)} ${n1(g[1])} ${n1(g[0])} ${n1(g[1])}`, z, k.movil ? c[i + 1]!.t - 10 : y0 + largo * (i + 1) * paso));
    });
    const f = pt(3, D[3]!.f);
    if (k.movil) { pz.push(trazo(baja(...f, k.izq, f[1] + 56), c[3]!.b + 34, f[1] + 90), ruta([[k.izq, f[1] + 56], [k.izq, k.H]], { t: f[1] + 90 })); return { sale: k.izq, pz }; }
    const li = k.todas("[data-hilo=pasos]>li").map((e) => k.caja(e)), v = (li[2]!.r + li[3]!.l) / 2, X = k.W / 2 + 50, yb = bl.b + 34;
    pz.push(ruta([f, [v, f[1]], [v, yb], [X, yb], [X, k.H]], { t: y0 + largo }));
    return { sale: X, pz };
  },
  /* Empresas: sube los escalones del podio y sigue hacia el logo. */
  emp(k) {
    const g = k.caja(document.querySelector("[data-hilo=pende] svg") ?? k.el), X = g.l + g.w * 0.624;
    if (!k.uno("p3")) return { sale: X, pz: [ruta([[k.der, 0], [k.der, k.H - 90], [X, k.H - 90], [X, k.H]])] };
    const a = k.caja("p3"), b = k.caja("p1"), c = k.caja("p2"), n = k.caja("ranking"), x3 = a.l - 3, x1 = b.l - 3, x2 = k.movil ? k.izq : c.l - 3, y = k.movil ? n.b + 16 : c.b + 36;
    return { sale: X, pz: [ruta([[k.der, 0], [k.der, a.t], [x3, a.t], [x3, b.t], [x1, b.t], [x1, c.t], [x2, c.t], [x2, y], [X, y], [X, k.H]], { r: 14 })] };
  },
  /* Cierre: sostiene el logo. */
  cierre(k) { const g = k.caja(k.uno("pende")!.querySelector("svg")!), x = g.l + g.w * 0.624; return { sale: x, fin: g.t + g.h * 0.07, pz: [ruta([[x, 0], [x, g.t + g.h * 0.07]])] }; },
};

/** Pone el hilo a andar en la página y devuelve cómo quitarlo. */
export function iniciarHilo(raiz: HTMLElement): () => void {
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.classList.contains("a11y-quieto");
  const secs: Tramo[] = [...raiz.querySelectorAll("[data-h]")].filter((el) => TRAZOS[(el as HTMLElement).dataset["h"]!]).map((el) => ({ el, n: (el as HTMLElement).dataset["h"]!, svg: el.querySelector<SVGSVGElement>("svg.ini-hilo")!, pz: [], p: -1e9, top: 0 }));
  const ultima = secs.at(-1);
  if (!ultima) return () => undefined;
  const todas = raiz.querySelector<HTMLElement>("[data-h=todas]"), pende = raiz.querySelector<HTMLElement>("[data-hilo=pende]"), trazas = [...(pende?.querySelectorAll(".traza path") ?? [])], cab = pende?.querySelector(".cab");
  const tintas = document.createElementNS(NS, "svg");
  tintas.setAttribute("aria-hidden", "true"); tintas.setAttribute("width", "0"); tintas.setAttribute("height", "0"); tintas.style.position = "absolute";
  tintas.innerHTML = `<defs>${TINTAS.map(([id, x, p]) => `<linearGradient id="ini-${id}" ${x}>${p.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`).join("")}</defs>`;
  raiz.prepend(tintas);
  let punta = quieto ? 1e9 : 0, pide = 0, cuelga = 0, antes = -1, vivo = true;

  function medir() {
    if (!vivo) return;
    const movil = innerWidth < 900, Y = scrollY;
    let x = innerWidth / 2, llega = -1e9;
    for (const s of secs) {
      const R = s.svg.getBoundingClientRect(), W = R.width, H = R.height;
      s.top = R.top + Y;
      const uno = (q: string) => s.el.querySelector(`[data-hilo="${q}"]`);
      const caja = (q: string | Element): Caja => { const e = typeof q === "string" ? uno(q) : q; if (!e) return { l: 0, t: 0, r: 0, b: 0, w: 0, h: 0, x: 0, y: 0 }; const b = e.getBoundingClientRect(), l = b.left - R.left, t = b.top - R.top; return { l, t, r: l + b.width, b: t + b.height, w: b.width, h: b.height, x: l + b.width / 2, y: t + b.height / 2 }; };
      const centro = s.el.querySelector(".ini-c");
      let pz: Pieza[] = [], sale = x, fin: number | undefined;
      // Un tramo que todavía no tiene contenido (sin internet o sin datos) se salta: el hilo sigue en el próximo.
      if (centro) try {
        const c = caja(centro), aire = parseFloat(getComputedStyle(centro).paddingLeft) || 0;
        ({ pz, sale, fin } = TRAZOS[s.n]!({ W, H, x, movil, caja, uno, el: s.el, todas: (q) => [...s.el.querySelectorAll(q)], izq: Math.round(Math.max(c.l + aire - 26, 7)), der: Math.round(Math.min(c.r - aire + 26, W - 7)) }));
      } catch { /* le falta algo que dibujar: igual, sigue en el próximo */ }
      x = sale;
      // No arranca aquí hasta que terminó de llegar desde el tramo de arriba: así nunca se ve cortado.
      for (const z of pz) z.T.forEach((q, i) => { q[0] = Math.max(q[0], llega - s.top + i * 6); });
      llega = s.top + (fin ?? pz.at(-1)?.T.at(-1)?.[0] ?? 0);
      if (s === ultima) cuelga = fin ?? 0;
      while (s.svg.children.length > pz.length) s.svg.lastChild!.remove();
      pz.forEach((z, i) => {
        const e = (z.e = (s.svg.children[i] as SVGPathElement | undefined) ?? s.svg.appendChild(document.createElementNS(NS, "path")));
        e.setAttribute("d", z.d); e.setAttribute("stroke", z.c ?? COLOR[s.n] ?? "#1d6ff2"); e.setAttribute("stroke-width", String(z.g ?? 3));
        z.R = Math.ceil(e.getTotalLength()) + 1;
      });
      s.pz = pz;
      dibuja(s);
    }
    cuadro();
  }
  const largoEn = (T: Tabla, p: number) => { let i = 1; while (i < T.length - 1 && T[i]![0] < p) i++; const [a, l] = T[i - 1]!, [b, m] = T[i]!; return l + (m - l) * entre(p, a, b); };
  function dibuja(s: Tramo) {
    for (const z of s.pz) {
      const l = largoEn(z.T, s.p), v = l / z.L, e = z.e!;
      if (v !== z.v) {
        z.v = v;
        if (v >= 1) { e.removeAttribute("stroke-dasharray"); e.removeAttribute("stroke-dashoffset"); } else { e.setAttribute("stroke-dasharray", `${z.R} ${z.R! + 9}`); e.setAttribute("stroke-dashoffset", String(n1(z.R! * (1 - v)))); }
        e.style.visibility = v > 0 ? "" : "hidden";
      }
      z.al?.forEach((a) => { if (!a.ya && l >= a.l - 0.001 && v > 0) { a.ya = true; a.e.setAttribute("data-ya", ""); } });
    }
  }
  function cuadro() {
    pide = 0;
    if (!vivo) return;
    const Y = scrollY, vh = innerHeight, meta = Y + vh * 0.78;
    // El azul de «Empleo para todas» llega curvo y se aplana.
    if (!quieto && todas) { const r = todas.getBoundingClientRect().top; if (r < vh * 1.2 && r > -vh) todas.style.setProperty("--r", `${((1 - blando(entre(vh - r, 0, vh * 0.7))) * Math.min(120, innerWidth * 0.1)).toFixed(1)}px`); }
    if (punta < meta) { const falta = meta - punta; punta = falta < 1 || falta > vh * 1.5 ? meta : punta + falta * 0.16; }
    for (const s of secs) { const p = punta - s.top; if (p > s.p && p > -60) { s.p = p; dibuja(s); } }
    // Al final, la línea sostiene el logo.
    if (!quieto && pende) {
      const c = entre(ultima!.p, cuelga - 20, cuelga + pende.offsetHeight * 0.75);
      if (c !== antes) { antes = c; trazas.forEach((t, i) => t.setAttribute("stroke-dashoffset", String(1 - entre(c, i < 2 ? 0 : 0.45, i < 2 ? 0.6 : 0.92)))); cab?.setAttribute("r", String(84 * blando(entre(c, 0.84, 1)))); pende.toggleAttribute("data-listo", c >= 1); }
    }
    if (punta < meta) pedir();
  }
  const pedir = () => { pide ||= requestAnimationFrame(cuadro); };

  raiz.setAttribute("data-hila", "");
  if (!quieto) { raiz.setAttribute("data-apaga", ""); trazas.forEach((t) => t.setAttribute("stroke-dasharray", "1 2")); }
  const mide = new ResizeObserver(() => medir());
  mide.observe(raiz);
  window.addEventListener("scroll", pedir, { passive: true });
  window.addEventListener("inicio:medir", medir);
  void document.fonts?.ready.then(() => medir());
  // Las palabras del consejo se encienden una a una al llegar.
  const cita = raiz.querySelector("[data-hilo=cita]");
  const io = new IntersectionObserver(([x]) => { if (x?.isIntersecting) { x.target.setAttribute("data-visto", ""); io.disconnect(); } }, { threshold: 0.4 });
  if (cita) io.observe(cita);

  return () => {
    vivo = false;
    cancelAnimationFrame(pide); mide.disconnect(); io.disconnect();
    window.removeEventListener("scroll", pedir); window.removeEventListener("inicio:medir", medir);
    tintas.remove(); raiz.removeAttribute("data-hila"); raiz.removeAttribute("data-apaga");
    for (const s of secs) s.svg.replaceChildren();
  };
}
