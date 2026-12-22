import { cvVacio, lineasLogros, type CV, type Experiencia } from "@/lib/cv";
import { colorDe, letrasDe, ordenDe, TITULOS as TITULOS_CV, type Bloque } from "@/lib/cv-disenos";
import { emisorTxt, esInsignia, infoPrueba, NIVEL_TXT, verificarUrl } from "@/lib/insignias-datos";

export const nombreArchivo = (cv: CV, ext: string) => `CV-${(cv.nombre.trim() || "mi-cv").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "")}.${ext}`;
function bajar(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

/* ───────── Word (.docx): texto real, con el carácter del diseño elegido ───────── */

export async function descargarWord(cv: CV, estilo: { plantilla: string; color: string; fuente: string }) {
  const { AlignmentType, BorderStyle, Document, Packer, Paragraph, ShadingType, TabStopType, TextRun } = await import("docx");
  const color = colorDe(estilo.color).c.slice(1).toUpperCase(), suave = colorDe(estilo.color).suave.slice(1).toUpperCase();
  const letras = letrasDe(estilo.plantilla, estilo.fuente), cuerpo = letras.cuerpo.word, titulos = letras.titulos.word;
  const p = estilo.plantilla;
  const centro = p === "elegante" || p === "academico", franja = p === "corporativo", llena = p === "tecnico", cabezaLlena = p === "ejecutivo" || p === "creativo";
  const GRIS = "4B5563", DERECHA = 9906;
  type P = InstanceType<typeof Paragraph>;
  const hijos: P[] = [];
  const alinear = centro ? { alignment: AlignmentType.CENTER } : {};
  const fondo = (fill: string) => ({ shading: { type: ShadingType.CLEAR, color: "auto", fill } });
  const titulo = (t: string) => new Paragraph({ heading: "Heading2", keepNext: true, spacing: { before: 260, after: 90 }, ...(p === "elegante" ? alinear : {}), ...(franja ? fondo(suave) : llena ? fondo(color) : { border: { bottom: { color, size: 6, style: BorderStyle.SINGLE, space: 2 } } }), children: [new TextRun({ text: t, bold: true, size: 24, font: titulos, color: llena ? "FFFFFF" : color })] });
  const linea = (t: string) => new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text: t, size: 21 })] });
  const vineta = (t: string) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 30 }, children: [new TextRun({ text: t, size: 21 })] });
  const conFecha = (t: string, f: string) => new Paragraph({ keepNext: true, spacing: { before: 110, after: 10 }, tabStops: [{ type: TabStopType.RIGHT, position: DERECHA }], children: [new TextRun({ text: t, bold: true, size: 22 }), ...(f ? [new TextRun({ text: `\t${f}`, size: 20, color: GRIS })] : [])] });
  const orilla = { color, size: 4, style: BorderStyle.SINGLE, space: 8 };
  const cab = cabezaLlena ? { ...fondo(color), border: { top: orilla, bottom: orilla, left: orilla, right: orilla } } : {};
  hijos.push(new Paragraph({ heading: "Heading1", ...alinear, ...cab, spacing: { before: 0, after: 0 }, children: [new TextRun({ text: cv.nombre.trim() || "Tu nombre", bold: p !== "elegante", size: p === "impacto" || p === "elegante" ? 60 : 48, font: titulos, color: cabezaLlena ? "FFFFFF" : color })] }));
  if (cv.puesto.trim()) hijos.push(new Paragraph({ ...alinear, ...cab, spacing: { after: 0 }, children: [new TextRun({ text: cv.puesto.trim(), size: 26, color: cabezaLlena ? "FFFFFF" : GRIS })] }));
  const contacto = [cv.telefono, cv.correo, cv.ciudad, cv.linkedin].map((x) => x.trim()).filter(Boolean).join("  |  ");
  if (contacto) hijos.push(new Paragraph({ ...alinear, ...cab, spacing: { before: 60, after: 60 }, children: [new TextRun({ text: contacto, size: 20, color: cabezaLlena ? "FFFFFF" : GRIS })] }));

  const exp = cv.experiencia.filter((e) => e.puesto.trim() || e.empresa.trim()), edu = cv.educacion.filter((e) => e.titulo.trim()), cur = (cv.cursos ?? []).filter((c) => c.nombre.trim());
  const empresaNegrita = p === "academico";
  const partes: Record<Bloque, () => P[]> = {
    perfil: () => (cv.resumen.trim() ? [linea(cv.resumen.trim())] : []),
    exp: () => exp.flatMap((e) => {
      const f = [e.desde.trim(), e.hasta.trim() || (e.desde.trim() ? "Actualidad" : "")].filter(Boolean).join(" – ");
      const [uno, dos] = empresaNegrita && e.empresa.trim() ? [e.empresa, e.puesto] : [e.puesto || e.empresa, e.puesto ? e.empresa : ""];
      return [conFecha(uno.trim(), f), ...(dos.trim() ? [new Paragraph({ spacing: { after: 30 }, children: [new TextRun({ text: dos.trim(), size: 21, color: GRIS })] })] : []), ...lineasLogros(e.logros).map(vineta)];
    }),
    edu: () => edu.flatMap((e) => [conFecha(e.titulo.trim(), e.anio.trim()), ...(e.centro.trim() ? [new Paragraph({ spacing: { after: 30 }, children: [new TextRun({ text: e.centro.trim(), size: 21, color: GRIS })] })] : [])]),
    cursos: () => cur.map((c) => linea([c.nombre, c.centro, c.anio].map((x) => x.trim()).filter(Boolean).join(", "))),
    hab: () => { const h = cv.habilidades.split(",").map((x) => x.trim()).filter(Boolean); return h.length ? [linea(h.join(", "))] : []; },
    insignias: () => (cv.insignias ?? []).filter(esInsignia).map((i) => linea(`${infoPrueba(i.prueba)?.nombre}, nivel ${NIVEL_TXT[i.nivel].toLowerCase()}. ${emisorTxt(i)}: ${verificarUrl(i.ref)}`)),
    idiomas: () => (cv.idiomas.trim() ? [linea(cv.idiomas.trim())] : []),
    otros: () => ([cv.disponibilidad.trim() && `Disponibilidad: ${cv.disponibilidad.trim()}`, cv.licencia.trim() && `Licencia de conducir: ${cv.licencia.trim()}`, cv.referencias && "Referencias disponibles a solicitud."].filter(Boolean) as string[]).map(linea),
  };
  for (const b of ordenDe(p, cv.formacionPrimero)) { const l = partes[b](); if (l.length) hijos.push(titulo(TITULOS_CV[b]), ...l); }
  const doc = new Document({ title: `CV ${cv.nombre.trim()}`, creator: cv.nombre.trim(), styles: { default: { document: { run: { font: cuerpo, color: "1B222C" } } } }, sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 900, bottom: 900, left: 1000, right: 1000 } } }, children: hijos }] });
  bajar(await Packer.toBlob(doc), nombreArchivo(cv, "docx"));
}

/* ───────── Imagen (.png) para mandar por WhatsApp: el mismo PDF, dibujado ───────── */

export async function descargarImagen(pdfBlob: Blob, cv: CV) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const pdf = await pdfjs.getDocument({ data: await pdfBlob.arrayBuffer() }).promise;
  const lienzo = document.createElement("canvas"), escala = pdf.numPages > 2 ? 1.6 : 2.4;
  const hojas = await Promise.all(Array.from({ length: pdf.numPages }, (_, i) => pdf.getPage(i + 1)));
  const v = hojas[0]!.getViewport({ scale: escala }), alto = Math.floor(v.height);
  lienzo.width = Math.floor(v.width); lienzo.height = alto * hojas.length;
  const c = lienzo.getContext("2d")!;
  c.fillStyle = "#fff"; c.fillRect(0, 0, lienzo.width, lienzo.height);
  for (let i = 0; i < hojas.length; i++) await hojas[i]!.render({ canvasContext: c, viewport: hojas[i]!.getViewport({ scale: escala, offsetY: alto * i }), background: "rgba(0,0,0,0)" }).promise;
  const blob = await new Promise<Blob | null>((ok) => lienzo.toBlob(ok, "image/png"));
  if (!blob) throw new Error("sin imagen");
  bajar(blob, nombreArchivo(cv, "png"));
}

/* ───────── Importar un CV que la persona ya tiene ───────── */

export async function leerArchivo(file: File): Promise<string> {
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  if (ext === "pdf" || file.type === "application/pdf") {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    const paginas: string[] = [];
    for (let i = 1; i <= Math.min(pdf.numPages, 4); i++) {
      const pg = await pdf.getPage(i);
      const tc = await pg.getTextContent();
      // Junta los trozos por renglón; si hay dos columnas (diseños con barra lateral), lee primero una y luego la otra.
      type Pieza = { x: number; fin: number; t: string };
      const filas = new Map<number, Pieza[]>();
      for (const it of tc.items as { str: string; transform: number[]; width: number }[]) {
        if (!it.str) continue;
        const y = Math.round(it.transform[5]! / 3) * 3;
        if (!filas.has(y)) filas.set(y, []);
        filas.get(y)!.push({ x: it.transform[4]!, fin: it.transform[4]! + (it.width || 0), t: it.str });
      }
      const segmentos = [...filas.entries()].sort((a, b) => b[0] - a[0]).map(([y, ps]) => {
        ps.sort((a, b) => a.x - b.x);
        const segs: Pieza[] = [];
        for (const p of ps) {
          const u = segs[segs.length - 1];
          if (u && p.x - u.fin < 40) { u.t += p.x - u.fin > 1.5 && !u.t.endsWith(" ") ? ` ${p.t}` : p.t; u.fin = Math.max(u.fin, p.fin); }
          else segs.push({ ...p });
        }
        return { y, segs: segs.map((s) => ({ ...s, t: s.t.replace(/\s+/g, " ").trim() })).filter((s) => s.t) };
      });
      // ¿Dos columnas (barra lateral)? Busca un "pasillo" vertical que ningún texto cruza, con texto a ambos lados.
      const ancho = pg.getViewport({ scale: 1 }).width;
      const segs = segmentos.flatMap((f) => f.segs);
      const bins = new Array(Math.ceil(ancho / 2)).fill(0) as number[];
      for (const sg of segs) for (let x = Math.floor(sg.x / 2); x < Math.ceil(sg.fin / 2) && x < bins.length; x++) bins[x]!++;
      let corte = 0;
      for (let i = Math.floor((ancho * 0.2) / 2); i < Math.floor((ancho * 0.72) / 2); i++) {
        let j = i; while (j < bins.length && bins[j]! === 0) j++;
        if ((j - i) * 2 >= 18) {
          const xa = i * 2, xb = j * 2;
          const der = segs.filter((sg) => sg.x >= xb && sg.x < xb + 30).length, izq = segs.filter((sg) => sg.fin <= xa).length;
          if (der >= 6 && izq >= 6) { corte = (xa + xb) / 2; break; }
        }
        i = j;
      }
      if (corte) {
        const izq = segmentos.map((f) => f.segs.filter((sg) => sg.x < corte).map((sg) => sg.t).join(" ")).filter(Boolean);
        const der = segmentos.map((f) => f.segs.filter((sg) => sg.x >= corte).map((sg) => sg.t).join(" ")).filter(Boolean);
        // La columna principal (más texto) va primero, para que el nombre y el perfil queden arriba.
        const largo = (l: string[]) => l.join("").length;
        paginas.push((largo(der) > largo(izq) ? [...der, ...izq] : [...izq, ...der]).join("\n"));
      } else paginas.push(segmentos.map((f) => f.segs.map((sg) => sg.t).join(" ")).join("\n"));
    }
    return paginas.join("\n");
  }
  if (ext === "docx") {
    const mammoth = await import("mammoth");
    const r = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return r.value;
  }
  return await file.text();
}

const sinAcentos = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const TITULOS: [keyof typeof secciones0, RegExp][] = [
  ["resumen", /^(perfil( profesional)?|resumen( profesional)?|objetivo( profesional| laboral)?|sobre mi|acerca de mi|presentacion)\s*:?$/],
  ["experiencia", /^(experiencia( laboral| profesional)?|historial laboral|trayectoria( laboral)?|empleos anteriores)\s*:?$/],
  ["educacion", /^(educacion|formacion( academica)?|estudios( realizados)?|preparacion academica)\s*:?$/],
  ["cursos", /^(cursos( y talleres)?|certificaciones|cursos y certificaciones|talleres|capacitaciones|diplomados)\s*:?$/],
  ["habilidades", /^(habilidades|competencias|destrezas|aptitudes|conocimientos( informaticos)?|habilidades y competencias)\s*:?$/],
  ["idiomas", /^idiomas\s*:?$/],
  ["otros", /^(referencias( personales| laborales)?|datos personales|informacion adicional|otros datos|contacto|datos de contacto|informacion de contacto)\s*:?$/],
];
const secciones0 = { cabeza: [] as string[], resumen: [] as string[], experiencia: [] as string[], educacion: [] as string[], cursos: [] as string[], habilidades: [] as string[], idiomas: [] as string[], otros: [] as string[] };
const RE_ANIO = /(19|20)\d{2}/;
const limpiar = (l: string) => l.replace(/^\s*[-•*▪●◦·]\s*/, "").trim();
/** Renglones que no son contenido de la sección (referencias, iniciales sueltas, datos de otra parte). */
const util = (l: string) => l.length > 3 && !/referencias|a solicitud|disponibilidad\s*:|licencia de conducir/i.test(l) && !/^[A-ZÁÉÍÓÚÑ]{1,3}$/.test(l.trim());

/** Convierte el texto de un CV en campos. Es una ayuda: la persona revisa todo antes de usarlo. */
export function interpretarCV(texto: string): CV {
  // Guiones que algunos PDF guardan como símbolos raros.
  const crudas = texto.replace(/[\ue000-\uf8ff]/g, " ").replace(/[\u2011\u2012]/g, "-").replace(/\u00ad/g, "").split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  // Une renglones cortados: si empieza en minúscula, sigue la frase anterior.
  const lineas: string[] = [];
  for (const l of crudas) {
    const prev = lineas[lineas.length - 1];
    if (prev && ((/^[a-záéíóúñ(]/.test(l) && !/[.:]$/.test(prev)) || /,$/.test(prev))) lineas[lineas.length - 1] += ` ${l}`;
    else lineas.push(l);
  }
  const s = structuredClone(secciones0);
  let actual: keyof typeof s = "cabeza";
  for (const l of lineas) {
    const t = sinAcentos(l).replace(/[^a-zñ ]/g, "").trim();
    const junto = t.replace(/ /g, "");
    const hit = l.length < 60 ? TITULOS.find(([, re]) => re.test(t) || new RegExp(re.source.replace(/ /g, "\\s?")).test(junto)) : undefined;
    if (hit) { actual = hit[0]; continue; }
    s[actual].push(l);
  }
  const todo = lineas.join("\n");
  const correo = todo.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/)?.[0] ?? "";
  const telRaw = todo.match(/(\+?1[^\d\n]{0,3})?\(?(809|829|849)\)?[^\d\n]{0,3}\d{3}[^\d\n]{0,3}\d{4}/)?.[0] ?? "";
  const tel = telRaw.replace(/\D/g, "").slice(-10);
  const telefono = tel.length === 10 ? `${tel.slice(0, 3)}-${tel.slice(3, 6)}-${tel.slice(6)}` : "";
  const linkedin = todo.match(/linkedin\.com\/in\/[\w-]+/i)?.[0] ?? "";
  const cabeza = s.cabeza.filter((l) => !l.includes("@") && !/\d{3}.*\d{4}/.test(l) && !/linkedin/i.test(l));
  // Nombres en MAYÚSCULAS («MARÍA PÉREZ») se pasan a «María Pérez»; las partículas quedan en minúscula.
  const tituloNombre = (n: string) => n === n.toUpperCase() ? n.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase()).replace(/\s(De|Del|La|Las|Los|Y)(?=\s)/g, (m) => m.toLowerCase()) : n;
  const nombreCrudo = cabeza.find((l) => l.split(" ").length >= 2 && l.split(" ").length <= 5 && !/\d/.test(l) && !/curriculum|vitae|hoja de vida/i.test(l)) ?? "";
  const nombre = tituloNombre(nombreCrudo);
  const despues = cabeza.slice(cabeza.indexOf(nombreCrudo) + 1);
  const puesto = despues.find((l) => l.length > 3 && l.length < 50 && /[a-záéíóúñ]/.test(l) && !/\d/.test(l) && !/,/.test(l)) ?? "";
  const ciudad = todo.match(/\b(Santo Domingo( Este| Norte| Oeste)?|Distrito Nacional|Santiago|La Romana|Punta Cana|Puerto Plata|San Crist[oó]bal|La Vega|San Pedro de Macor[ií]s|Hig[uü]ey|Moca|San Francisco de Macor[ií]s|Ban[ií]|Bávaro|Bavaro|Azua|Bonao)\b/i)?.[0] ?? "";

  // Experiencia: un renglón con año abre un trabajo nuevo; lo demás son logros.
  const exp: Experiencia[] = [];
  let cur: Experiencia | null = null;
  for (const raw of s.experiencia) {
    const l = limpiar(raw);
    const esViñeta = /^\s*[-•*▪●◦]/.test(raw);
    if (!esViñeta && (RE_ANIO.test(l) || (!cur && l.length < 70))) {
      const anios = l.match(/((ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)[a-z.]*\s*)?(19|20)\d{2}/gi) ?? [];
      const actualidad = /actual|presente|la fecha/i.test(l);
      const sinFechas = l.replace(/((ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)[a-z.]*\s*)?(19|20)\d{2}/gi, "").replace(/actualidad|presente|a la fecha|hasta|desde|[()–-]+\s*$/gi, "").replace(/[\s|·,–-]+$/, "").trim();
      const partes = sinFechas.replace(/[\s–-]+$/, "").split(/\s+[|·–-]\s+|\s+en\s+|,\s*/).map((x) => x.trim()).filter(Boolean);
      if (cur && !cur.desde && anios.length && !partes.length) { cur.desde = anios[0] ?? ""; cur.hasta = actualidad ? "" : anios[1] ?? ""; continue; }
      cur = { puesto: partes[0] ?? "", empresa: partes[1] ?? "", desde: anios[0] ?? "", hasta: actualidad ? "" : anios[1] ?? "", logros: "" };
      exp.push(cur);
    } else if (cur) {
      if (!cur.empresa && !esViñeta && l.length < 50 && !/[.]$/.test(l) && !cur.logros) cur.empresa = l;
      else cur.logros = [cur.logros, l].filter(Boolean).join("\n");
    }
  }
  // El centro suele ir solo en el renglón de abajo («Licenciatura… 2018» / «UASD»): se junta con su título.
  const reglonesEdu: string[] = [];
  for (const l of s.educacion.map(limpiar).filter(util)) {
    const previo = reglonesEdu[reglonesEdu.length - 1];
    if (previo && !RE_ANIO.test(l) && l.length < 70 && RE_ANIO.test(previo) && !/,/.test(previo) && !/^(lic|ing|bachill|tecnic|maestr|diplom|curso|doctor|master|postgrado)/.test(sinAcentos(l).toLowerCase())) reglonesEdu[reglonesEdu.length - 1] = `${previo.replace(RE_ANIO, "").trim()}, ${l} ${previo.match(RE_ANIO)![0]}`;
    else reglonesEdu.push(l);
  }
  const edu = reglonesEdu.slice(0, 6).map((l) => {
    const anio = l.match(RE_ANIO)?.[0] ?? "";
    const [titulo = "", centro = ""] = l.replace(RE_ANIO, "").replace(/[()–-]+\s*$/, "").split(/\s+[|·–-]\s+|,\s*/).map((x) => x.trim());
    return { titulo, centro, anio };
  });
  const cursos = s.cursos.map(limpiar).filter(util).slice(0, 8).map((l) => {
    const anio = l.match(RE_ANIO)?.[0] ?? "";
    const [nombre = "", centro = ""] = l.replace(RE_ANIO, "").replace(/[()–-]+\s*$/, "").split(/\s+[|·–-]\s+|,\s*/).map((x) => x.trim());
    return { nombre, centro, anio };
  });
  const habilidades = s.habilidades.filter(util).flatMap((l) => limpiar(l).split(/[,;•·|]/)).map((h) => h.trim()).filter((h) => h.length > 1 && h.length < 45).slice(0, 15).join(", ");
  const idiomas = s.idiomas.filter(util).flatMap((l) => limpiar(l).split(/[,;•·|]/)).map((h) => h.trim()).filter(Boolean).slice(0, 5).join(", ");

  return {
    ...cvVacio,
    nombre, puesto, telefono, correo, ciudad, linkedin,
    // Sin título de perfil: los renglones largos de arriba (después del nombre) suelen serlo.
    resumen: (s.resumen.length ? s.resumen.map(limpiar) : despues.filter((l) => l.length >= 50)).join(" ").slice(0, 700),
    experiencia: exp.length ? exp.slice(0, 8) : cvVacio.experiencia,
    educacion: edu.length ? edu : cvVacio.educacion,
    cursos, habilidades, idiomas,
    disponibilidad: lineas.find((l) => /^disponibilidad\s*:/i.test(l))?.replace(/^disponibilidad\s*:\s*/i, "").slice(0, 120) ?? "",
    licencia: lineas.find((l) => /licencia de conducir\s*:/i.test(l))?.replace(/^.*licencia de conducir\s*:\s*/i, "").slice(0, 40) ?? "",
  };
}
