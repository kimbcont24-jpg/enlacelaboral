/**
 * Lector de flyers (21 dic 2026): PP-OCRv6 (PaddleOCR, licencia Apache 2.0) corriendo en el navegador.
 * Gratis, sin servidor y sin créditos. Los archivos están en /ocr/v6.
 *
 * Reemplaza a Tesseract como lector principal. Con 60 flyers reales de Enlace, Tesseract leía bien el correo
 * en 1 de cada 3 (confundía la @ con «e», «G» u «O»). Tesseract queda de respaldo (ver ocr.ts).
 *
 * Pasos: 1) buscar dónde hay texto, 2) leer cada renglón, 3) ordenar por columnas y unir párrafos.
 */
const BASE = "/ocr/v6";
/** Lado mayor con el que se buscan los textos. */
const LADO = 1280;

type Tensor = { data: Float32Array; dims: readonly number[]; dispose?: () => void };
type Sesion = { inputNames: readonly string[]; outputNames: readonly string[]; run: (x: Record<string, unknown>) => Promise<Record<string, Tensor>>; release: () => Promise<void> };
type Ort = {
  env: { wasm: { wasmPaths: string; numThreads: number }; logLevel?: string };
  Tensor: new (tipo: "float32", datos: Float32Array, dims: number[]) => unknown;
  InferenceSession: { create: (url: string, o: Record<string, unknown>) => Promise<Sesion> };
};

/** Un renglón leído, con su lugar en la imagen. */
export type Renglon = { t: string; c: number; /** Correo o teléfono en el que las relecturas no coincidieron. */ duda?: boolean; /** Tiene una viñeta (punto, check, guion) dibujada delante. */ vineta?: boolean; x0: number; y0: number; x1: number; y1: number };
export type LectorFlyer = { leer: (img: HTMLCanvasElement, onProgreso?: (n: number) => void, lado?: number) => Promise<Renglon[]>; cerrar: () => Promise<void> };

/** Letras que puede traer un flyer dominicano (el modelo también conoce chino y japonés: aquí se ignoran). */
const esLatina = (s: string) => [...s].every((c) => (c.codePointAt(0) ?? 0) < 0x250 || "–—‘’“”•…€™●".includes(c));

const PARECE_CONTACTO = /@|\.(?:com|do|net|org|gob|edu)\b|gmail|hotmail|outlook|\b8[o0-9]\d[\s().-]*\d{3}[\s.-]*\d{3,4}\b/i;
/** Lo que se compara entre lecturas: el correo si lo hay; si no, los dígitos del teléfono; si no, el texto. */
const datoClave = (t: string) => {
  const correo = /[\w.+-]+\s?@\s?[\w-]+(?:\.[\w-]+)*/.exec(t)?.[0];
  if (correo) return correo.replace(/\s/g, "").toLowerCase();
  const tel = t.replace(/\D/g, "");
  return tel.length >= 9 ? tel : t.toLowerCase().replace(/\s/g, "");
};

const respiro = () => new Promise<void>((ok) => setTimeout(ok, 0));

export async function crearLectorFlyer(): Promise<LectorFlyer> {
  const url = `${BASE}/ort.wasm.min.mjs`;
  const ort = (await import(/* @vite-ignore */ url)) as Ort;
  ort.env.wasm.wasmPaths = `${BASE}/`;
  ort.env.wasm.numThreads = 1;
  const opciones = { executionProviders: ["wasm"], graphOptimizationLevel: "all" };
  const letras = fetch(`${BASE}/letras.txt`).then((r) => { if (!r.ok) throw new Error("letras"); return r.text(); });
  const det = await ort.InferenceSession.create(`${BASE}/det.onnx`, opciones);
  const rec = await ort.InferenceSession.create(`${BASE}/rec.onnx`, opciones);
  const tabla = ["", ...(await letras).split("\n"), " "];
  const permitidas: number[] = [];
  tabla.forEach((s, i) => { if (i === 0 || esLatina(s)) permitidas.push(i); });

  const lienzo = document.createElement("canvas");
  const g = lienzo.getContext("2d", { willReadFrequently: true })!;
  /** Recorta y escala una zona; devuelve los colores en orden B, G, R como los espera el modelo. */
  const pintar = (img: HTMLCanvasElement, sx: number, sy: number, sw: number, sh: number, w: number, h: number, norma: (v: number, canal: number) => number) => {
    lienzo.width = w; lienzo.height = h;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    const px = g.getImageData(0, 0, w, h).data;
    const n = w * h;
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      out[i] = norma(px[i * 4 + 2]!, 0);
      out[n + i] = norma(px[i * 4 + 1]!, 1);
      out[2 * n + i] = norma(px[i * 4]!, 2);
    }
    return out;
  };
  const MEDIA = [0.485, 0.456, 0.406], DESV = [0.229, 0.224, 0.225];

  async function buscarCajas(img: HTMLCanvasElement, lado: number): Promise<[number, number, number, number][]> {
    const k = lado / Math.max(img.width, img.height);
    const W = Math.max(32, Math.round((img.width * k) / 32) * 32), H = Math.max(32, Math.round((img.height * k) / 32) * 32);
    const x = pintar(img, 0, 0, img.width, img.height, W, H, (v, c) => (v / 255 - MEDIA[c]!) / DESV[c]!);
    const mapa = Object.values(await det.run({ [det.inputNames[0]!]: new ort.Tensor("float32", x, [1, 3, H, W]) }))[0]!.data;
    // manchas de texto conectadas entre sí
    const visto = new Uint8Array(W * H), pila = new Int32Array(W * H);
    const cajas: [number, number, number, number][] = [];
    const ex = img.width / W, ey = img.height / H;
    for (let s = 0; s < mapa.length; s++) {
      if (visto[s] || mapa[s]! <= 0.3) continue;
      let tope = 0, area = 0, suma = 0, ax = W, ay = H, bx = 0, by = 0;
      pila[tope++] = s; visto[s] = 1;
      while (tope) {
        const p = pila[--tope]!, px = p % W, py = (p - px) / W;
        area++; suma += mapa[p]!;
        if (px < ax) ax = px; if (px > bx) bx = px; if (py < ay) ay = py; if (py > by) by = py;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = px + dx, ny = py + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const q = ny * W + nx;
          if (!visto[q] && mapa[q]! > 0.3) { visto[q] = 1; pila[tope++] = q; }
        }
      }
      const w = bx - ax + 1, h = by - ay + 1;
      if (area < 12 || Math.min(w, h) < 3 || suma / area < 0.5) continue;
      const d = (area * 1.6) / (2 * (w + h)); // la mancha es más chica que la letra: se agranda
      cajas.push([Math.max(0, (ax - d) * ex), Math.max(0, (ay - d) * ey), Math.min(img.width, (bx + 1 + d) * ex), Math.min(img.height, (by + 1 + d) * ey)]);
    }
    return cajas;
  }

  async function leerCaja(img: HTMLCanvasElement, [x0, y0, x1, y1]: [number, number, number, number], estira = 1): Promise<{ t: string; c: number }> {
    const w = Math.max(16, Math.min(3200, Math.ceil((48 * estira * (x1 - x0)) / Math.max(1, y1 - y0))));
    const x = pintar(img, x0, y0, x1 - x0, y1 - y0, w, 48, (v) => v / 127.5 - 1);
    const sal = Object.values(await rec.run({ [rec.inputNames[0]!]: new ort.Tensor("float32", x, [1, 3, 48, w]) }))[0]!;
    const pasos = sal.dims[1]!, n = sal.dims[2]!;
    let t = "", suma = 0, cuantas = 0, antes = 0;
    for (let i = 0; i < pasos; i++) {
      let mejor = 0, v = -1;
      for (const j of permitidas) { const p = sal.data[i * n + j]!; if (p > v) { v = p; mejor = j; } }
      if (mejor && mejor !== antes) { t += tabla[mejor]!; suma += v; cuantas++; }
      antes = mejor;
    }
    return { t: t.trim(), c: cuantas ? suma / cuantas : 0 };
  }

  /**
   * Correos y teléfonos: una letra mal leída y nadie puede aplicar. Se releen con recortes distintos y gana la mayoría.
   * Con 834 flyers reales, cuando coinciden 5 de 6 lecturas el correo está bien el 98 % de las veces; si no, se avisa.
   */
  async function votar(img: HTMLCanvasElement, [x0, y0, x1, y1]: [number, number, number, number], primera: { t: string; c: number }) {
    const h = y1 - y0;
    const lecturas = [primera];
    for (const [dy, dx, estira] of [[0.08, 0.25, 1], [-0.06, 0.1, 1], [0.04, 0.15, 1.2], [0.04, 0.15, 0.88], [0.14, 0.3, 1.1]] as const) {
      const caja: [number, number, number, number] = [Math.max(0, x0 - dx * h), Math.max(0, y0 - dy * h), Math.min(img.width, x1 + dx * h), Math.min(img.height, y1 + dy * h)];
      lecturas.push(await leerCaja(img, caja, estira));
    }
    const votos = new Map<string, { peso: number; n: number; t: string; c: number }>();
    for (const l of lecturas) {
      const k = datoClave(l.t);
      if (!k) continue;
      const v = votos.get(k) ?? { peso: 0, n: 0, t: l.t, c: l.c };
      votos.set(k, { ...v, peso: v.peso + l.c ** 4, n: v.n + 1 });
    }
    const gana = [...votos.values()].sort((a, b) => b.peso - a.peso)[0];
    return gana ? { t: gana.t, c: gana.c, duda: gana.n < 5 } : { ...primera, duda: true };
  }

  /**
   * ¿Hay una viñeta dibujada delante del renglón? El modelo casi nunca lee el «•», y sin él no se sabe
   * dónde termina un requisito y empieza el otro (25 dic 2026). Se mira la imagen: una mancha chica, a media altura y separada del texto.
   */
  function tieneVineta(img: HTMLCanvasElement, [x0, y0, x1, y1]: [number, number, number, number]): boolean {
    const h = y1 - y0;
    if (x1 - x0 < h * 1.5) return false;
    const desde = Math.max(0, Math.round(x0 - h * 2.6)), ancho = Math.round(Math.min(img.width, x0 + h * 1.3) - desde), altura = Math.round(h);
    if (ancho < 8 || altura < 8) return false;
    const px = img.getContext("2d", { willReadFrequently: true })!.getImageData(desde, Math.round(y0), ancho, altura).data;
    // fondo: el color más repetido de la franja
    const cuenta = new Map<number, number>();
    for (let i = 0; i < px.length; i += 4) { const k = ((px[i]! >> 4) << 8) | ((px[i + 1]! >> 4) << 4) | (px[i + 2]! >> 4); cuenta.set(k, (cuenta.get(k) ?? 0) + 1); }
    const [f, veces] = [...cuenta].reduce((a, b) => (b[1] > a[1] ? b : a));
    if (veces < (px.length / 4) * 0.25) return false; // sobre una foto no se puede saber
    const R = ((f >> 8) << 4) + 8, G = (((f >> 4) & 15) << 4) + 8, B = ((f & 15) << 4) + 8;
    const tinta = (x: number, y: number) => { const i = (y * ancho + x) * 4; return Math.abs(px[i]! - R) + Math.abs(px[i + 1]! - G) + Math.abs(px[i + 2]! - B) > 110; };
    const grupos: { a: number; b: number; y0: number; y1: number; n: number }[] = [];
    for (let x = 0; x < ancho; x++) {
      let arriba = -1, abajo = -1, n = 0;
      for (let y = 0; y < altura; y++) if (tinta(x, y)) { if (arriba < 0) arriba = y; abajo = y; n++; }
      if (!n) continue;
      const u = grupos[grupos.length - 1];
      if (u && x - u.b <= Math.max(1, h * 0.12)) { u.b = x; u.y0 = Math.min(u.y0, arriba); u.y1 = Math.max(u.y1, abajo); u.n += n; }
      else grupos.push({ a: x, b: x, y0: arriba, y1: abajo, n });
    }
    const borde = x0 - desde;
    const i = grupos.findIndex((q) => q.b >= borde + h * 0.1 && q.b - q.a > h * 0.05 && !(q.a < borde + h * 0.5 && q.b - q.a < h * 0.42 && q.y1 - q.y0 < h * 0.42));
    const v = grupos[i < 0 ? grupos.length - 1 : i - 1];
    if (!v || (i >= 0 && grupos[i]!.a - v.b < h * 0.15)) return false;
    const w = v.b - v.a + 1, a = v.y1 - v.y0 + 1, medio = (v.y0 + v.y1) / 2 / altura;
    const punto = w > h * 0.08 && w < h * 0.5 && a > h * 0.08 && a < h * 0.5 && w / a < 3.2 && a / w < 1.8;
    const icono = w >= h * 0.5 && w < h * 1.35 && a >= h * 0.45 && w / a < 1.7 && a / w < 1.7 && v.b < borde - h * 0.1 && v.a > 0;
    return medio > 0.3 && medio < 0.72 && v.n > w * a * 0.3 && (punto || icono);
  }

  return {
    async leer(img, onProgreso = () => undefined, lado = LADO) {
      onProgreso(0.05);
      await respiro();
      const cajas = await buscarCajas(img, lado);
      onProgreso(0.3);
      const out: Renglon[] = [];
      for (let i = 0; i < cajas.length; i++) {
        const primera = await leerCaja(img, cajas[i]!);
        const { t, c, duda } = PARECE_CONTACTO.test(primera.t) ? await votar(img, cajas[i]!, primera) : { ...primera, duda: false };
        const [x0, y0, x1, y1] = cajas[i]!;
        if (t && c > 0.5) out.push({ t, c, duda, vineta: VINETA.test(t) || tieneVineta(img, cajas[i]!), x0, y0, x1, y1 });
        onProgreso(0.3 + (0.7 * (i + 1)) / cajas.length);
        if (i % 4 === 3) await respiro(); // deja que la pantalla siga viva
      }
      return out;
    },
    async cerrar() { await det.release(); await rec.release(); },
  };
}

// ---------- Orden de lectura ----------
const alto = (r: Renglon) => r.y1 - r.y0;
const mediana = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] ?? 0;

/** Espacios vacíos entre renglones a lo ancho (eje x) o a lo alto (eje y). */
function huecos(rs: Renglon[], eje: "x" | "y"): { ancho: number; en: number }[] {
  const t = rs.map((r) => (eje === "x" ? [r.x0, r.x1] : [r.y0 + alto(r) * 0.15, r.y1 - alto(r) * 0.15]) as [number, number]).sort((a, b) => a[0] - b[0]);
  const out: { ancho: number; en: number }[] = [];
  let fin = t[0]![1];
  for (const [a, b] of t.slice(1)) { if (a > fin) out.push({ ancho: a - fin, en: (a + fin) / 2 }); fin = Math.max(fin, b); }
  return out.sort((a, b) => b.ancho - a.ancho);
}

/** Divide la página en bloques: primero columnas (si las hay de verdad) y, si no, de arriba abajo. */
function bloques(rs: Renglon[]): Renglon[][] {
  if (rs.length <= 1) return rs.length ? [rs] : [];
  const h = mediana(rs.map(alto));
  const col = huecos(rs, "x")[0];
  if (col && col.ancho > h * 0.6) {
    const izq = rs.filter((r) => (r.x0 + r.x1) / 2 < col.en), der = rs.filter((r) => (r.x0 + r.x1) / 2 >= col.en);
    if (izq.length >= 2 && der.length >= 2) return [...bloques(izq), ...bloques(der)];
  }
  const fila = huecos(rs, "y")[0];
  if (fila) {
    const arr = rs.filter((r) => (r.y0 + r.y1) / 2 < fila.en), aba = rs.filter((r) => (r.y0 + r.y1) / 2 >= fila.en);
    if (arr.length && aba.length) {
      const a = bloques(arr), b = bloques(aba);
      // si no hubo columnas ni un salto grande, sigue siendo el mismo bloque
      if (a.length === 1 && b.length === 1 && fila.ancho < h * 1.1) return [[...a[0]!, ...b[0]!]];
      return [...a, ...b];
    }
  }
  return [rs];
}

const VINETA = /^\s*(?:[•●▪·*✓✔-]|\d{1,2}[.)-](?!\d))\s*/;
/** Un puesto grande partido en dos renglones: «SUPERVISOR / DE SEGURIDAD», «AUXILIAR DE / DESPACHO». */
const EMPIEZA_NEXO = /^(?:de|del|y|e|en|para)\s+\S/i;
const TERMINA_NEXO = /(?:\s(?:de|del|de la|y|e|o|u|y\/o|en|para|con|sin|por|a|al|ante|la|el|los|las|un|una|su|sus|como)|,)$/i;
const CONTACTO = /@|www\.|https?:|\.(?:com|do|net|org)\b|\d{3}[\s.-]?\d{4}/i;

const primero = (f: Renglon[]) => f.reduce((a, r) => (r.x0 < a.x0 ? r : a));
const inicio = (f: Renglon[]) => primero(f).x0;
const esVineta = (f: Renglon[]) => !!primero(f).vineta;

/** Texto final: por columnas, con los renglones partidos de un mismo párrafo unidos otra vez. */
export function ordenar(rs: Renglon[]): string {
  const salida: string[] = [];
  for (const b of bloques(rs)) {
    // renglones: cajas a la misma altura
    const filas: Renglon[][] = [];
    for (const r of [...b].sort((p, q) => p.y0 + p.y1 - q.y0 - q.y1)) {
      const f = filas[filas.length - 1];
      const cy = (r.y0 + r.y1) / 2;
      if (f && f.some((o) => Math.abs((o.y0 + o.y1) / 2 - cy) < Math.min(alto(o), alto(r)) * 0.5)) f.push(r); else filas.push([r]);
    }
    // ¿Es una lista con viñetas? Entonces la viñeta manda: con viñeta empieza otro punto; sin ella, sigue el anterior.
    for (const f of filas) { // la viñeta o el ícono leído como una cajita aparte: «0», «8», «o»
      f.sort((p, q) => p.x0 - q.x0);
      if (f.length > 1 && /^[0oO8°•.|]$/.test(f[0]!.t)) { f.shift(); f[0] = { ...f[0]!, vineta: true }; }
    }
    const conVineta = filas.filter((f) => esVineta(f));
    const enLista = (x: number, h: number) => conVineta.filter((f) => Math.abs(inicio(f) - x) < h * 1.6 && Math.abs(mediana(f.map(alto)) - h) < h * 0.35).length >= 2;
    const derecha = Math.max(...b.map((r) => r.x1));
    const cierran = filas.filter((f) => /[.;]$/.test(f[f.length - 1]!.t)).length;
    let antes: { t: string; h: number; y1: number; x0: number; x1: number; vineta: boolean } | null = null;
    for (const f of filas) {
      f.sort((p, q) => p.x0 - q.x0);
      // una sola mancha junto a un título o a la ubicación es un ícono, no una lista
      const vineta = esVineta(f) && (VINETA.test(f[0]!.t) || enLista(f[0]!.x0, mediana(f.map(alto))));
      const t = signos(f.map((r) => r.t).join(" ").replace(/\s{2,}/g, " ").trim(), vineta);
      if (!t) continue;
      const h = mediana(f.map(alto)), y0 = Math.min(...f.map((r) => r.y0)), y1 = Math.max(...f.map((r) => r.y1)), x0 = f[0]!.x0, x1 = Math.max(...f.map((r) => r.x1));
      const pegado = !!antes && !CONTACTO.test(t) && !CONTACTO.test(antes.t) && !vineta && Math.abs(h - antes.h) < Math.max(h, antes.h) * 0.35 && y0 - antes.y1 < h * 0.9 && Math.abs(x0 - antes.x0) < h * 6;
      const abierto = !!antes && !/[.:;!?]$/.test(antes.t);
      const porTexto = /^[\p{Ll}(]/u.test(t) || EMPIEZA_NEXO.test(t) || (!!antes && TERMINA_NEXO.test(antes.t));
      // La palabra que sigue no cabía en el renglón anterior: es la misma frase aunque empiece con mayúscula («Gestión / Humana»).
      const noCabia = !!antes && antes.x1 + ((t.split(" ")[0]!.length + 1) * (x1 - x0)) / Math.max(1, t.length) > derecha;
      const mismoMargen = !!antes && Math.abs(x0 - antes.x0) < h * (antes.vineta ? 2.4 : 0.7);
      const porLista = !!antes && mismoMargen && noCabia && (antes.vineta ? enLista(antes.x0, h) : cierran >= 2 && cierran >= filas.length * 0.35) && t !== t.toUpperCase();
      if (antes && pegado && abierto && (porTexto || porLista)) { salida[salida.length - 1] += ` ${t}`; antes = { t, h, y1, x0: antes.x0, x1, vineta: antes.vineta }; }
      else { salida.push(vineta ? `• ${t}` : t); antes = { t, h, y1, x0, x1, vineta }; }
    }
  }
  return salida.join("\n");
}

/** El modelo no conoce la «¡»: la escribe como i, 1, : o ¿. También pega la viñeta a la palabra. */
function signos(t: string, vineta = false): string {
  // La viñeta leída como letra («0 Manejo de…», «e Licenciatura en…») o ya escrita: se quita, la pone quien ordena.
  if (vineta) t = t.replace(VINETA, "").replace(/^[0oOeE°*«»>~.-]\s+(?=\p{Lu})/u, "");
  return t
    .replace(/^[ij1:;|¿](?=\s?[\p{Lu}¿][^!?]*!)/u, "¡")
    .replace(/^[ij](?!Phone|Pad|OS|Mac)(?=\p{Lu})/u, "¡")
    .replace(/([\s(])i(?=\p{Lu}\p{L}+[^?]*!)/gu, "$1¡")
    .replace(/^([•●])(?=\S)/, "$1 ")
    .replace(/^[:;.,]\s*(?=\S)/, "");
}
