/**
 * Logo de una empresa listo para la imagen del enlace. El panel guarda los logos en WEBP y el motor de las imágenes (resvg) no lo abre:
 * aquí se pasa a PNG. Si algo falla, la imagen sale con las siglas de la empresa (ver og-empresa).
 */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = (b: Uint8Array) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const trozo = (tipo: string, datos: Uint8Array) => {
  const o = new Uint8Array(12 + datos.length), v = new DataView(o.buffer);
  v.setUint32(0, datos.length); for (let i = 0; i < 4; i++) o[4 + i] = tipo.charCodeAt(i);
  o.set(datos, 8); v.setUint32(8 + datos.length, crc(o.subarray(4, 8 + datos.length)));
  return o;
};
async function aPng(px: Uint8ClampedArray, w: number, h: number): Promise<Uint8Array> {
  const filas = new Uint8Array((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) filas.set(px.subarray(y * w * 4, (y + 1) * w * 4), y * (w * 4 + 1) + 1);
  const z = new Uint8Array(await new Response(new Blob([filas]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  const cab = new Uint8Array(13), v = new DataView(cab.buffer); v.setUint32(0, w); v.setUint32(4, h); cab[8] = 8; cab[9] = 6;
  const partes = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), trozo("IHDR", cab), trozo("IDAT", z), trozo("IEND", new Uint8Array(0))];
  const o = new Uint8Array(partes.reduce((s, p) => s + p.length, 0)); let i = 0;
  for (const p of partes) { o.set(p, i); i += p.length; }
  return o;
}

let decodificador: Promise<(b: ArrayBuffer) => Promise<ImageData>> | null = null;
function webp(origen: string) {
  decodificador ??= (async () => {
    // El conversor arma un ImageData, que en el servidor no existe.
    const g = globalThis as unknown as { ImageData?: unknown };
    g.ImageData ??= class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} };
    const [m, r] = await Promise.all([import("@jsquash/webp/decode.js"), fetch(`${origen}/og/webp.wasm`)]);
    if (!r.ok) throw new Error("webp.wasm");
    await m.init(await WebAssembly.compile(await r.arrayBuffer()));
    return m.default as (b: ArrayBuffer) => Promise<ImageData>;
  })().catch((e) => { decodificador = null; throw e; });
  return decodificador;
}

/** Quita el margen del mismo color de la esquina: así el logo se ve más grande en el letrero. */
function recortar(d: Uint8ClampedArray, w: number, h: number) {
  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (Math.abs(d[i]! - d[0]!) + Math.abs(d[i + 1]! - d[1]!) + Math.abs(d[i + 2]! - d[2]!) + Math.abs(d[i + 3]! - d[3]!) < 60) continue;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const nw = x1 - x0 + 1, nh = y1 - y0 + 1;
  if (nw < 20 || nh < 10) return { d, w, h };
  const o = new Uint8ClampedArray(nw * nh * 4);
  for (let y = 0; y < nh; y++) o.set(d.subarray(((y0 + y) * w + x0) * 4, ((y0 + y) * w + x0 + nw) * 4), y * nw * 4);
  return { d: o, w: nw, h: nh };
}

const base64 = (b: Uint8Array) => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
/** `fondo`: color de la esquina del logo, para que el letrero sea del mismo color y no se vea un cuadro pegado. */
export type LogoListo = { src: string; fondo: string };
export async function logoListo(url: string, origen: string): Promise<LogoListo | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!r.ok) return null;
    const b = new Uint8Array(await r.arrayBuffer());
    if (b.length > 1_500_000) return null;
    if (b[0] === 0xff && b[1] === 0xd8) return { src: `data:image/jpeg;base64,${base64(b)}`, fondo: "#ffffff" };
    if (b[0] === 0x89 && b[1] === 0x50) return { src: `data:image/png;base64,${base64(b)}`, fondo: "#ffffff" };
    if (String.fromCharCode(...b.subarray(8, 12)) !== "WEBP") return null;
    const img = await (await webp(origen))(b.buffer as ArrayBuffer), d = img.data;
    const hex = (x: number) => x.toString(16).padStart(2, "0"), fondo = d[3]! < 200 ? "#ffffff" : `#${hex(d[0]!)}${hex(d[1]!)}${hex(d[2]!)}`;
    const r2 = recortar(d, img.width, img.height);
    return { src: `data:image/png;base64,${base64(await aPng(r2.d, r2.w, r2.h))}`, fondo };
  } catch (e) {
    console.error("og logo", e);
    return null;
  }
}
