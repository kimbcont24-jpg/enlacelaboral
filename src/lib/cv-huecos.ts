import type { CV } from "@/lib/cv";

/** Datos entre [corchetes] que la persona todavía no ha cambiado por los suyos, y palabras cortadas al importar. */
export type Hueco = { clave: string; etiqueta: string; texto: string; /** Índice del trabajo y del logro; sin ellos, es el perfil. */ exp?: number; linea?: number; donde: string };

const RE = /\[([^\]]+)\]/;

export function huecosDe(cv: CV): Hueco[] {
  const out: Hueco[] = [];
  const agregar = (texto: string, base: Omit<Hueco, "clave" | "etiqueta" | "texto">) => { const m = texto.match(RE); if (m) out.push({ ...base, clave: `${base.exp ?? "p"}-${base.linea ?? 0}-${m[1]}-${texto.length}`, etiqueta: m[1]!, texto }); };
  agregar(cv.resumen, { donde: "Tu perfil" });
  cv.experiencia.forEach((e, exp) => {
    if (!e.puesto.trim() && !e.empresa.trim()) return; // sin puesto ni empresa no sale en el CV
    e.logros.split("\n").forEach((l, linea) => agregar(l, { exp, linea, donde: [e.puesto.trim(), e.empresa.trim()].filter(Boolean).join(" · ") }));
  });
  return out;
}
/** Cuántos corchetes quedan en total (un renglón puede tener más de uno). */
export const contarHuecos = (cv: CV) => huecosDe(cv).reduce((n, h) => n + (h.texto.match(/\[[^\]]+\]/g)?.length ?? 0), 0);

/** Pone el dato en el primer corchete del texto. */
export const llenar = (texto: string, dato: string) => texto.replace(RE, () => dato.trim());

/** Quita la parte que lleva el corchete sin romper la frase. Vacío = conviene quitar el renglón completo. */
export function sinHueco(texto: string): string {
  const frases = texto.split(/(?<=[.!?])\s+/);
  const i = frases.findIndex((f) => RE.test(f));
  if (i < 0) return texto;
  const f = frases[i]!, corte = f.slice(0, f.search(RE)).search(/[,:](?=[^,:]*$)/);
  // «Organicé el archivo, logrando [resultado].» → «Organicé el archivo.» Solo si queda una idea completa.
  const queda = corte > 0 && f.slice(0, corte).split(/\s+/).length >= 4 && !RE.test(f.slice(0, corte)) ? `${f.slice(0, corte).trim()}.` : "";
  return [...frases.slice(0, i), queda, ...frases.slice(i + 1)].filter(Boolean).join(" ").trim();
}

export function cambiarTexto(cv: CV, h: Hueco, nuevo: string): CV {
  if (h.exp === undefined) return { ...cv, resumen: nuevo };
  return { ...cv, experiencia: cv.experiencia.map((e, i) => {
    if (i !== h.exp) return e;
    const l = e.logros.split("\n");
    if (nuevo.trim()) l[h.linea!] = nuevo; else l.splice(h.linea!, 1);
    return { ...e, logros: l.join("\n") };
  }) };
}

/** Ejemplo de respuesta para orientar, según lo que pide el corchete. */
export function ejemploDe(etiqueta: string): string {
  const t = etiqueta.toLowerCase();
  if (/porcentaje|%/.test(t)) return "Ej.: 15 %";
  if (/tiempo|meses/.test(t)) return "Ej.: 6 meses";
  if (/horas/.test(t)) return "Ej.: 5 horas";
  if (/^x$|número|numero|cantidad/.test(t)) return "Ej.: 40";
  if (/nivel/.test(t)) return "Ej.: intermedio";
  if (/resultado/.test(t)) return "Ej.: menos tiempo de búsqueda";
  if (/mes\/año/.test(t)) return "Ej.: marzo de 2025";
  return "Escribe tu dato";
}

/* ───────── Palabras cortadas («especiali- zada») ───────── */

const CORTADA = /(\p{L}{2,})- (?!(?:y|e|o|u|ni)\s)(\p{Ll}{2,})/u;
const todosLosTextos = (cv: CV) => [cv.resumen, ...cv.experiencia.map((e) => e.logros), ...cv.educacion.map((e) => e.titulo)];
export const palabraCortada = (cv: CV): string | null => todosLosTextos(cv).map((t) => t.match(CORTADA)?.[0]).find(Boolean) ?? null;
export function unirCortadas(cv: CV): CV {
  const u = (t: string) => t.replace(new RegExp(CORTADA.source, "gu"), "$1$2");
  return { ...cv, resumen: u(cv.resumen), experiencia: cv.experiencia.map((e) => ({ ...e, logros: u(e.logros) })), educacion: cv.educacion.map((e) => ({ ...e, titulo: u(e.titulo) })) };
}
/**
 * El perfil de un CV importado con el lector anterior podía traer pedazos de otra sección.
 * Señal: palabras cortadas y, dentro del mismo texto, un título o un centro de estudios.
 */
export const perfilMezclado = (cv: CV) => CORTADA.test(cv.resumen) && /\p{L}\s+(Educaci[oó]n|Formaci[oó]n|Habilidades|Idiomas|Licenciatura en|M[aá]ster en|Business School|En curso)\b/u.test(cv.resumen);
