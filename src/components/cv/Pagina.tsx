import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

import { HojaCV, type Color, type Fuente, type Plantilla } from "@/components/cv/Hojas";
import type { CV } from "@/lib/cv";

type Estilo = { plantilla: Plantilla; color: Color; fuente: Fuente };

/**
 * Ajuste de la hoja a páginas A4 completas.
 * - `f` y `u`: letra base y espacio base en px. Suben si el CV es corto y bajan un poco si se pasa por poco.
 * - `aire`: espacio extra (px) antes de cada sección, para repartir lo que sobre de la página.
 * - `paginas` y `saltos`: si no cabe en una, cuántas hojas ocupa y cuánto baja cada bloque (`data-b`) para no quedar partido.
 */
export type Ajuste = { f: number; u: number; aire: number; paginas: number; saltos: number[] };
const BASE = 13.8;
export const SIN_AJUSTE: Ajuste = { f: BASE, u: BASE, aire: 0, paginas: 1, saltos: [] };

/** Alto de una A4 en px de pantalla (297 mm). */
export const ALTO_A4 = (297 / 25.4) * 96;
const OBJETIVO = ALTO_A4 - 8;
const AIRE_MAX = 62;
const MARGEN_ARRIBA = 50, MARGEN_ABAJO = 44;

/** Un solo control: -1 = lo más apretado que sigue leyéndose bien (9.4 pt), 0 = normal, 1 = holgado. */
const medida = (t: number) => (t < 0 ? { f: BASE * (1 + 0.09 * t), u: BASE * (1 + 0.38 * t) } : { f: BASE * (1 + 0.12 * t), u: BASE * (1 + 0.7 * t) });

function variables(w: HTMLElement, a: Pick<Ajuste, "f" | "u" | "aire">) {
  w.style.setProperty("--cf", `${a.f}px`);
  w.style.setProperty("--cu", `${a.u}px`);
  w.style.setProperty("--aire", `${a.aire}px`);
}
const bloquesDe = (w: HTMLElement) => [...w.querySelectorAll<HTMLElement>(".cv-hoja [data-b]")];
function ponerSaltos(w: HTMLElement, saltos: number[]) {
  bloquesDe(w).forEach((b, i) => { const s = saltos[i]; b.style.marginTop = s ? `${s}px` : ""; });
}

/** Baja a la página siguiente todo bloque que quedaría partido. Los títulos (`data-b="c"`) bajan con lo que sigue. */
function paginar(w: HTMLElement, hoja: HTMLElement): { paginas: number; saltos: number[] } {
  const bs = bloquesDe(w), saltos: number[] = bs.map(() => 0);
  const y0 = hoja.getBoundingClientRect().top;
  const caja = (b: HTMLElement) => { const r = b.getBoundingClientRect(); return { a: r.top - y0, z: r.bottom - y0 }; };
  bs.forEach((b, i) => {
    let j = i;
    while (bs[j]!.dataset["b"] === "c" && j < bs.length - 1) j++;
    const { a } = caja(b), z = caja(bs[j]!).z;
    const p = Math.floor(a / ALTO_A4), inicio = p * ALTO_A4 + (p > 0 ? MARGEN_ARRIBA : 0), fin = (p + 1) * ALTO_A4 - MARGEN_ABAJO;
    let s = 0;
    if (p > 0 && a < inicio - 0.5) s = inicio - a;
    else if (z > fin && z - a < ALTO_A4 * 0.6) s = (p + 1) * ALTO_A4 + MARGEN_ARRIBA - a;
    if (s > 0) {
      const previo = parseFloat(getComputedStyle(b).marginTop) || 0;
      saltos[i] = Math.round((previo + s) * 10) / 10;
      b.style.marginTop = `${saltos[i]}px`;
      // Si el margen se funde con otro, el bloque baja menos de lo pedido: se completa.
      const falta = a + s - caja(b).a;
      if (falta > 0.6) { saltos[i] = Math.round((saltos[i]! + falta) * 10) / 10; b.style.marginTop = `${saltos[i]}px`; }
    }
  });
  const ultimo = Math.max(...bs.map((b) => caja(b).z), 1);
  return { paginas: Math.max(1, Math.ceil(ultimo / ALTO_A4)), saltos };
}

/** Busca el tamaño más cómodo con el que el CV cabe en una página y reparte el espacio que sobre. */
function calcular(w: HTMLElement): Ajuste | null {
  const hoja = w.querySelector<HTMLElement>(".cv-hoja");
  if (!hoja) return null;
  ponerSaltos(w, []);
  const con = (t: number, aire = 0) => { variables(w, { ...medida(t), aire }); return hoja.getBoundingClientRect().height; };
  if (con(0) < 60) return null; // oculto (por ejemplo, al imprimir)

  if (con(-1) > OBJETIVO) { // no cabe en una: tamaño normal y páginas bien cortadas
    let mejor: Ajuste | null = null;
    for (const t of [0, -0.4, -0.8]) { // se aprieta solo si con eso se ahorra una hoja casi vacía
      ponerSaltos(w, []); con(t);
      const p = paginar(w, hoja);
      if (!mejor || p.paginas < mejor.paginas) mejor = { ...medida(t), aire: 0, ...p };
    }
    // Trayectoria larga: el espacio que sobra en la última hoja se usa para que todo respire (sin sumar otra hoja).
    if (mejor && mejor.f >= BASE) for (const t of [0.8, 0.6, 0.4, 0.2]) {
      ponerSaltos(w, []); con(t);
      const p = paginar(w, hoja);
      if (p.paginas <= mejor.paginas) { mejor = { ...medida(t), aire: 0, ...p }; break; }
    }
    return mejor;
  }
  const buscar = (bajo: number, alto: number, cabe: (x: number) => boolean) => {
    if (cabe(alto)) return alto;
    for (let i = 0; i < 8; i++) { const m = (bajo + alto) / 2; if (cabe(m)) bajo = m; else alto = m; }
    return bajo;
  };
  const t = buscar(-1, 1, (x) => con(x) <= OBJETIVO);
  const aire = buscar(0, AIRE_MAX, (x) => con(t, x) <= OBJETIVO);
  // Al redondear puede saltar una línea: se comprueba con los valores finales y se cede un poco si hace falta.
  const m = medida(t);
  let f = Math.floor(m.f * 100) / 100, u = Math.floor(m.u * 100) / 100, a = Math.floor(aire * 10) / 10;
  for (let i = 0; i < 12; i++) {
    variables(w, { f, u, aire: a });
    if (hoja.getBoundingClientRect().height <= OBJETIVO) break;
    f = Math.round(f * 99.5) / 100; u = Math.round(u * 97) / 100; a = Math.floor(a * 8) / 10;
  }
  return { f, u, aire: a, paginas: 1, saltos: [] };
}

const iguales = (a: Ajuste, b: Ajuste) => a.paginas === b.paginas && Math.abs(a.f - b.f) < 0.03 && Math.abs(a.u - b.u) < 0.05 && Math.abs(a.aire - b.aire) < 0.5 && a.saltos.length === b.saltos.length && a.saltos.every((x, i) => Math.abs(x - b.saltos[i]!) < 0.5);

/** Mide el CV en una copia oculta y devuelve el ajuste para llenar la página. */
export function useAjuste(cv: CV, estilo: Estilo) {
  const ref = useRef<HTMLDivElement>(null);
  const [ajuste, setAjuste] = useState<Ajuste>(SIN_AJUSTE);
  const medir = useCallback(() => {
    const w = ref.current;
    const a = w && calcular(w);
    if (a) setAjuste((p) => (iguales(p, a) ? p : a));
  }, []);
  useLayoutEffect(() => { medir(); }, [cv, estilo, medir]);
  // Las letras del diseño se descargan al usarse: al llegar, se mide otra vez.
  useEffect(() => {
    let vivo = true;
    const otra = () => { if (vivo) medir(); };
    void document.fonts?.ready.then(otra);
    document.fonts?.addEventListener?.("loadingdone", otra);
    return () => { vivo = false; document.fonts?.removeEventListener?.("loadingdone", otra); };
  }, [medir, estilo]);
  const medidor = (
    <div aria-hidden="true" className="cv-medidor no-print">
      <div ref={ref} className="cv-ajuste"><HojaCV cv={cv} plantilla={estilo.plantilla} color={estilo.color} fuente={estilo.fuente} /></div>
    </div>
  );
  return { ajuste, medidor };
}

/** La hoja tal como sale en el PDF: A4 completa, con el ajuste aplicado. */
export function HojaPagina({ cv, estilo, ajuste, id }: { cv: CV; estilo: Estilo; ajuste: Ajuste; id?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { if (ref.current) ponerSaltos(ref.current, ajuste.saltos); }); // también tras cada cambio del contenido
  const s = { "--cf": `${ajuste.f}px`, "--cu": `${ajuste.u}px`, "--aire": `${ajuste.aire}px`, "--paginas": ajuste.paginas } as CSSProperties;
  return (
    <div ref={ref} id={id} className="cv-ajuste cv-pagina-llena" style={s}>
      <HojaCV cv={cv} plantilla={estilo.plantilla} color={estilo.color} fuente={estilo.fuente} />
    </div>
  );
}
