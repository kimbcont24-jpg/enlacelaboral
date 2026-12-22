import { cvVacio, lineasLogros, type CV, type Experiencia } from "@/lib/cv";
import { colorDe, letrasDe, ordenDe, TITULOS as TITULOS_CV, type Bloque } from "@/lib/cv-disenos";
import { leerPagina } from "@/lib/cv-columnas";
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
      const trozos = (tc.items as { str: string; transform: number[]; width: number }[]).filter((it) => it.str).map((it) => ({ x: it.transform[4]!, fin: it.transform[4]! + (it.width || 0), y: it.transform[5]!, t: it.str }));
      paginas.push(leerPagina(trozos, pg.getViewport({ scale: 1 }).width, (t) => !!tituloDe(t), i === 1).join("\n"));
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
/** ¿Este renglón es el título de una sección? */
function tituloDe(l: string) {
  if (l.length >= 60) return undefined;
  const t = sinAcentos(l).replace(/[^a-zñ ]/g, "").trim(), junto = t.replace(/ /g, "");
  return TITULOS.find(([, re]) => re.test(t) || new RegExp(re.source.replace(/ /g, "\\s?")).test(junto));
}
const secciones0 = { cabeza: [] as string[], resumen: [] as string[], experiencia: [] as string[], educacion: [] as string[], cursos: [] as string[], habilidades: [] as string[], idiomas: [] as string[], otros: [] as string[] };
/** Palabras con las que empieza un puesto. */
const CARGO = /^(analista|auxiliar|asistente|gerente|director|coordinador|supervisor|encargad|especialista|ejecutiv|jefe|jefa|tecnic|operari|operador|cajer|vendedor|chofer|mensajer|recepcionista|secretari|contador|ingenier|abogad|enfermer|medic|docente|profesor|maestr|psicolog|disenador|desarrollador|programador|consultor|asesor|agente|oficial|camarer|meser|cocin|conserje|mecanic|electricista|reclutador|pasante|ayudante|representante|promotor|administrador|lider|trainee)/;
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
    // Palabra partida al final del renglón: «especiali-» + «zada».
    if (prev && /\p{Ll}-$/u.test(prev) && /^\p{Ll}/u.test(l)) { lineas[lineas.length - 1] = prev.slice(0, -1) + l; continue; }
    if (prev && !tituloDe(prev) && !tituloDe(l) && /\s(de|del|en|la|el|los|las|con|para|por|y|e|a)$/i.test(prev)) { lineas[lineas.length - 1] += ` ${l}`; continue; }
    if (prev && !tituloDe(prev) && ((/^[a-záéíóúñ(]/.test(l) && !/[.:]$/.test(prev)) || /,$/.test(prev))) lineas[lineas.length - 1] += ` ${l}`;
    else lineas.push(l);
  }
  const s = structuredClone(secciones0);
  let actual: keyof typeof s = "cabeza";
  for (const l of lineas) {
    const hit = tituloDe(l);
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
  let nombre = tituloNombre(nombreCrudo);
  const despues = cabeza.slice(cabeza.indexOf(nombreCrudo) + 1);
  // Nombre largo partido en dos renglones: «Ana Lucía Peña» + «Gómez».
  if (nombreCrudo && despues.length > 1 && /^\p{Lu}\p{L}+$/u.test(despues[0]!) && !CARGO.test(sinAcentos(despues[0]!)) && CARGO.test(sinAcentos(despues[1]!))) nombre += ` ${tituloNombre(despues.shift()!)}`;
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
  // Muchos CV ponen la empresa arriba y el puesto debajo: se acomoda cuando el puesto se reconoce.
  for (const e of exp) if (e.empresa && CARGO.test(sinAcentos(e.empresa)) && !CARGO.test(sinAcentos(e.puesto))) [e.puesto, e.empresa] = [e.empresa, e.puesto];
  // Estudios: el título, el centro y el año pueden venir en un renglón o en tres.
  const GRADO = /^(lic\b|licda|licencia|ing\b|ingenier|bachill|tecnic|tecnolog|maestr|master|mba|diplom|especialid|especializ|doctor|postgrado|posgrado|grado|profesorado)/;
  const CENTRO = /(universidad|instituto|liceo|colegio|escuela|politecnico|academia|school|college|university|uasd|pucmm|unapec|intec|unibe|unphu|infotep|utesa|ucsd|ucateci|unicaribe|uapa|itla|o&m)/;
  const edu: { titulo: string; centro: string; anio: string }[] = [];
  for (const l of s.educacion.map(limpiar).filter(util)) {
    const plano = sinAcentos(l), anio = l.match(RE_ANIO)?.[0] ?? "";
    const [uno = "", dos = ""] = l.replace(/[(]?(19|20)\d{2}(\s*[–-]\s*((19|20)\d{2}|actualidad|presente))?[)]?/i, "").replace(/[()|·–-]+\s*$/, "").split(/\s+[|·–-]\s+|,\s*/).map((x) => x.trim());
    const u = edu[edu.length - 1];
    if (u && !uno) { u.anio ||= anio; continue; }
    if (u && !u.centro && !dos && GRADO.test(plano) && CENTRO.test(sinAcentos(u.titulo)) && !GRADO.test(sinAcentos(u.titulo))) { u.centro = u.titulo; u.titulo = uno; u.anio ||= anio; continue; }
    if (u && !u.centro && !dos && !GRADO.test(plano) && (CENTRO.test(plano) || (GRADO.test(sinAcentos(u.titulo)) && !(u.anio && anio)))) { u.centro = uno; u.anio ||= anio; continue; }
    edu.push({ titulo: uno, centro: dos, anio });
  }
  edu.splice(6);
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
