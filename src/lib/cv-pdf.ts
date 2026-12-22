import type { PDFFont, PDFPage } from "pdf-lib";

import { LETRAS } from "@/lib/cv-disenos";

/**
 * PDF de un toque, sin ventana de impresión: copia la hoja que ya está en pantalla con texto de verdad
 * (se puede seleccionar, buscar y lo leen los filtros de las empresas), en el mismo orden en que está escrita.
 * Solo entiende fondos y bordes sólidos y texto: ver las reglas en components/cv/Hojas.tsx.
 */
const PT = 72 / 96;
const A4 = { w: 595.28, h: 841.89 };
const ALTO = (297 / 25.4) * 96;

const cacheLetras = new Map<string, Promise<ArrayBuffer>>();
function bajarLetra(archivo: string) {
  let p = cacheLetras.get(archivo);
  if (!p) {
    p = fetch(`/cv-letras/${archivo}.ttf`).then((r) => { if (!r.ok) throw new Error(`letra ${archivo}`); return r.arrayBuffer(); });
    p.catch(() => cacheLetras.delete(archivo));
    cacheLetras.set(archivo, p);
  }
  return p;
}

type RGBA = { r: number; g: number; b: number };
function aColor(css: string): RGBA | null {
  const m = css.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b, a = 1] = m[1]!.split(/[\s,/]+/).filter(Boolean).map(Number) as [number, number, number, number?];
  return a < 0.05 ? null : { r: r / 255, g: g / 255, b: b / 255 };
}

type Palabra = { t: string; x: number; y: number; w: number; letra: string; tam: number; color: RGBA; espacio: number };
type Caja = { x: number; y: number; w: number; h: number; radio: number; color: RGBA };
type Enlace = { x: number; y: number; w: number; h: number; url: string };

function letraDe(cs: CSSStyleDeclaration): string {
  const primera = cs.fontFamily.split(",")[0]!.replace(/["']/g, "").trim();
  const l = Object.values(LETRAS).find((x) => x.fam === primera) ?? LETRAS["figtree"]!;
  const peso = Number(cs.fontWeight) || 400;
  const p = l.pesos.reduce((m, x) => (Math.abs(x - peso) < Math.abs(m - peso) ? x : m), 400);
  return `${l.ttf}-${p}`;
}

function leerHoja(raiz: HTMLElement) {
  const o = raiz.getBoundingClientRect();
  const palabras: Palabra[] = [], cajas: Caja[] = [], enlaces: Enlace[] = [];
  const lienzo = document.createElement("canvas").getContext("2d")!;
  const rango = document.createRange();

  const ver = (el: HTMLElement) => {
    const cs = getComputedStyle(el);
    if (cs.display === "none") return;
    const r = el.getBoundingClientRect();
    const x = r.left - o.left, y = r.top - o.top;
    if (r.width > 0 && r.height > 0) {
      const radio = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.width / 2, r.height / 2);
      const b = { t: parseFloat(cs.borderTopWidth) || 0, d: parseFloat(cs.borderRightWidth) || 0, a: parseFloat(cs.borderBottomWidth) || 0, i: parseFloat(cs.borderLeftWidth) || 0 };
      const fondo = aColor(cs.backgroundColor);
      if (radio && b.t && b.a && b.i && b.d) { // marco redondo (los puntos de la línea de tiempo)
        cajas.push({ x, y, w: r.width, h: r.height, radio, color: aColor(cs.borderTopColor)! });
        if (fondo) cajas.push({ x: x + b.i, y: y + b.t, w: r.width - b.i - b.d, h: r.height - b.t - b.a, radio: Math.max(0, radio - b.t), color: fondo });
      } else {
        if (fondo && el !== raiz) cajas.push({ x, y, w: r.width, h: r.height, radio, color: fondo });
        const borde = (g: number, c: string, bx: number, by: number, w: number, h: number) => { const color = g > 0 ? aColor(c) : null; if (color) cajas.push({ x: bx, y: by, w, h, radio: 0, color }); };
        borde(b.t, cs.borderTopColor, x, y, r.width, b.t);
        borde(b.a, cs.borderBottomColor, x, y + r.height - b.a, r.width, b.a);
        borde(b.i, cs.borderLeftColor, x, y, b.i, r.height);
        borde(b.d, cs.borderRightColor, x + r.width - b.d, y, b.d, r.height);
      }
      if (el instanceof HTMLAnchorElement && el.href) enlaces.push({ x, y, w: r.width, h: r.height, url: el.href });
    }
    for (const n of el.childNodes) {
      if (n instanceof HTMLElement) ver(n);
      else if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) texto(n as Text, cs);
    }
  };

  const texto = (n: Text, cs: CSSStyleDeclaration) => {
    const color = aColor(cs.color) ?? { r: 0, g: 0, b: 0 }, tam = parseFloat(cs.fontSize), letra = letraDe(cs);
    const espacio = parseFloat(cs.letterSpacing) || 0;
    lienzo.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const sube = lienzo.measureText("Hg").fontBoundingBoxAscent;
    const poner = (a: number, z: number) => {
      rango.setStart(n, a); rango.setEnd(n, z);
      const rs = [...rango.getClientRects()].filter((q) => q.width > 0);
      if (!rs.length) return;
      if (rs.length > 1 && z - a > 1) { // palabra partida en dos renglones: letra por letra, juntando por renglón
        let ini = a, y = -1;
        for (let k = a; k < z; k++) {
          rango.setStart(n, k); rango.setEnd(n, k + 1);
          const q = rango.getBoundingClientRect();
          if (y >= 0 && Math.abs(q.top - y) > 2) { poner(ini, k); ini = k; }
          y = q.top;
        }
        if (ini > a) poner(ini, z);
        return;
      }
      const q = rs[0]!;
      let t = n.data.slice(a, z).normalize("NFC");
      if (cs.textTransform === "uppercase") t = t.toLocaleUpperCase("es");
      palabras.push({ t, x: q.left - o.left, y: q.top - o.top + sube, w: q.width, letra, tam, color, espacio });
    };
    for (const m of n.data.matchAll(/\S+/g)) poner(m.index, m.index + m[0].length);
  };

  ver(raiz);
  return { palabras, cajas, enlaces, alto: o.height };
}

export type DatosPDF = { titulo: string; autor?: string; asunto?: string; claves?: string[]; pie?: string };

export async function crearPDF(raiz: HTMLElement, datos: DatosPDF): Promise<Blob> {
  const [pdf, fk] = await Promise.all([import("pdf-lib"), import("@pdf-lib/fontkit")]);
  const { PDFDocument, PDFName, PDFString, rgb, setCharacterSpacing } = pdf;
  await document.fonts?.ready;
  const { palabras, cajas, enlaces, alto } = leerHoja(raiz);

  const doc = await PDFDocument.create();
  doc.registerFontkit(fk.default ?? (fk as unknown as typeof fk.default));
  doc.setTitle(datos.titulo, { showInWindowTitleBar: true });
  if (datos.autor) doc.setAuthor(datos.autor);
  if (datos.asunto) doc.setSubject(datos.asunto);
  if (datos.claves?.length) doc.setKeywords(datos.claves);
  doc.setLanguage("es-DO");
  doc.setCreator(""); doc.setProducer("");

  const usadas = [...new Set([...palabras.map((p) => p.letra), ...(datos.pie ? ["source-sans-3-400"] : [])])];
  const letras = new Map<string, { f: PDFFont; tiene: Set<number> }>();
  const crudas = await Promise.all(usadas.map(bajarLetra));
  for (let i = 0; i < usadas.length; i++) {
    const f = await doc.embedFont(crudas[i]!, { subset: true, features: { liga: false, kern: false, clig: false } });
    letras.set(usadas[i]!, { f, tiene: new Set(f.getCharacterSet()) });
  }

  const n = Math.max(1, Math.ceil((alto - 6) / ALTO));
  const hojas: PDFPage[] = Array.from({ length: n }, () => doc.addPage([A4.w, A4.h]));
  const col = (c: RGBA) => rgb(c.r, c.g, c.b);

  hojas.forEach((pg, i) => {
    const y0 = i * ALTO, ultima = i === n - 1;
    for (const c of cajas) {
      const arriba = Math.max(c.y, y0);
      let abajo = Math.min(c.y + c.h, y0 + ALTO);
      if (abajo - arriba <= 0.05) continue;
      if (ultima && alto - (c.y + c.h) < 3 && c.h > 60) abajo = y0 + ALTO; // la columna de color llega al borde de la hoja
      const w = c.w * PT, h = (abajo - arriba) * PT, x = c.x * PT, y = A4.h - (abajo - y0) * PT;
      if (c.radio && abajo - arriba > c.h - 0.5) {
        const r = c.radio * PT;
        pg.drawSvgPath(`M${r},0 H${w - r} A${r},${r} 0 0 1 ${w},${r} V${h - r} A${r},${r} 0 0 1 ${w - r},${h} H${r} A${r},${r} 0 0 1 0,${h - r} V${r} A${r},${r} 0 0 1 ${r},0 Z`, { x, y: y + h, color: col(c.color), borderWidth: 0 });
      } else pg.drawRectangle({ x, y, width: w, height: h, color: col(c.color), borderWidth: 0 });
    }
    let espacio = 0;
    for (const p of palabras) {
      if (p.y < y0 || p.y >= y0 + ALTO) continue;
      const { f, tiene } = letras.get(p.letra)!;
      const t = [...p.t].filter((ch) => tiene.has(ch.codePointAt(0)!)).join("");
      if (!t) continue;
      if (p.espacio !== espacio) { pg.pushOperators(setCharacterSpacing(p.espacio * PT)); espacio = p.espacio; }
      // El espacio final separa las palabras para quien copie el texto o lo lea con un programa.
      pg.drawText(`${t} `, { x: p.x * PT, y: A4.h - (p.y - y0) * PT, size: p.tam * PT, font: f, color: col(p.color) });
    }
    if (espacio) pg.pushOperators(setCharacterSpacing(0));
    if (datos.pie && n > 1) {
      const f = letras.get("source-sans-3-400")!.f, t = `${datos.pie}, página ${i + 1} de ${n}`;
      pg.drawText(t, { x: A4.w - 34 - f.widthOfTextAtSize(t, 8), y: 15, size: 8, font: f, color: rgb(0.42, 0.46, 0.52) });
    }
    const notas = enlaces.filter((e) => e.y >= y0 && e.y < y0 + ALTO).map((e) => doc.context.register(doc.context.obj({
      Type: "Annot", Subtype: "Link", Border: [0, 0, 0],
      Rect: [e.x * PT, A4.h - (e.y + e.h - y0) * PT, (e.x + e.w) * PT, A4.h - (e.y - y0) * PT],
      A: { Type: "Action", S: "URI", URI: PDFString.of(e.url) },
    })));
    if (notas.length) pg.node.set(PDFName.of("Annots"), doc.context.obj(notas));
  });

  const bytes = await doc.save();
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}
