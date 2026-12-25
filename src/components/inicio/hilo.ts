/**
 * El hilo del inicio: una sola línea que une la página, de las vacantes al logo (22 dic 2026; elegido por Kim).
 *
 * En las vacantes pasa finito y claro por detrás de las tarjetas. Al salir de ellas toma color y en cada tramo dibuja algo
 * distinto: el aro de historia nueva de Instagram, el país, y tacha lo prohibido.
 * Donde hay listas y tarjetas (secciones, áreas, observatorio, consejos) baja tranquilo por el margen. Al final sube el podio y sostiene el logo.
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
type Pieza = { d: string; T: Tabla; L: number; p?: P[]; c?: string; g?: number; /** Relleno. */ f?: string; al?: Encender[]; e?: SVGPathElement; R?: number; v?: number };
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

const CLARO = { c: "#d2dff5", g: 2 };
const COLOR: Record<string, string> = { todas: "#ffd84d", emp: "#0a2f5c", cierre: "#8ec1ff" };
/** El país en dos mitades, de la costa norte a Santo Domingo, y sus dos islas. */
const TIERRA = ISLA.map((t) => t.split(" ").map((q) => q.split(",").map(Number) as P));

/** Colores que cambian a lo largo del trazo: van en una hoja aparte, que solo existe si hay hilo. */
const TINTAS: [string, string, [number, string][]][] = [
  ["gi", 'x1="0" y1="1" x2="1" y2="0"', [[0, "#f9a825"], [0.45, "#e1306c"], [0.7, "#c13584"], [1, "#5851db"]]],
  ["gi1", 'gradientUnits="userSpaceOnUse"', [[0, "#1d6ff2"], [0.45, "#5851db"], [1, "#c13584"]]],
  ["gi2", 'gradientUnits="userSpaceOnUse"', [[0, "#d6336c"], [0.5, "#5851db"], [1, "#1d6ff2"]]],
];
const url = (id: string) => `url(#ini-${id})`;
const tinta = (id: string, ...c: number[]) => ["x1", "y1", "x2", "y2"].forEach((a, i) => document.getElementById(`ini-${id}`)?.setAttribute(a, String(n1(c[i]!))));

/** Baja por el margen izquierdo y marca el título con un punto. Lo de `lista` se enciende cuando el hilo pasa a su altura. */
function margen(k: Ctx, lista = "", cruza = k.movil ? 20 : 26): Salida {
  const h = k.caja(k.el.querySelector(".ini-h2")!), x = k.izq, y = cruza, c = h.t + Math.min(h.h, 34) / 2, r = k.movil ? 4 : 5.5;
  // El observatorio sigue de largo por debajo de la curva azul del tramo que viene.
  const R = ruta([[k.x, 0], [k.x, y], [x, y], [x, k.H + (k.uno("sigue") ? 130 : 0)]]);
  if (lista) R.al = k.todas(lista).map((e) => ({ e, l: donde(R, x, Math.max(y, k.caja(e).t)) }));
  return { sale: x, pz: [R, trazo(`M${x - r} ${n1(c)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, c, c + 24, { f: "#ffd84d" })] };
}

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
  /* Secciones, áreas y observatorio: baja recto por el margen, con un punto en cada título. No cruza el contenido (25 dic 2026). */
  par: (k) => margen(k, "[data-hilo=paradas]>li"),
  exp: (k) => margen(k, "[data-hilo=ramas]>li"),
  obs: (k) => ({ ...margen(k), fin: k.H }),
  /* Lo prohibido: lo tacha palabra por palabra. */
  todas(k) {
    const w = k.todas("[data-hilo=tachar] span").map((e) => ({ ...k.caja(e), e: e.parentElement! })), F = filasDe(w), aire = k.movil ? 11 : 24, p: P[] = [[k.x, 0]];
    let x = k.x, der = k.x > k.W / 2, y = 0;
    F.forEach((f, i) => { y = f[0]!.t + f[0]!.h * 0.54; p.push([x, y]); x = der ? k.izq : Math.min(k.der, Math.max(f.at(-1)!.r, F[i + 1]?.at(-1)!.r || 0) + aire); p.push([x, y]); der = !der; });
    const X = !der ? k.izq : k.movil ? k.der : Math.max(x, k.caja("programa").r + 24), R = ruta([...p, [X, y], [X, k.H]]);
    R.al = w.map((b) => ({ e: b.e, l: donde(R, b.x, b.t + b.h * 0.54) }));
    return { sale: X, pz: [R] };
  },
  /* Consejos: sigue por el margen y, pasado el blog, busca el centro del duelo. */
  prep(k) {
    const S = margen(k, "", k.caja("t-consejos").t - 34), b = k.caja("blog").b + 34, X = k.W / 2 + 50;
    if (k.movil) return S;
    const [R, punto] = S.pz as [Pieza, Pieza];
    return { sale: X, pz: [ruta([...R.p!.slice(0, -1), [k.izq, b], [X, b], [X, k.H]]), punto] };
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
        e.setAttribute("d", z.d); e.setAttribute("stroke", z.c ?? COLOR[s.n] ?? "#1d6ff2"); e.setAttribute("stroke-width", String(z.g ?? 3)); e.setAttribute("fill", z.f ?? "none");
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
