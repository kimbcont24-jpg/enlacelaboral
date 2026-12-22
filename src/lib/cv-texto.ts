import { correoDe, partirMensaje, telefono, type Candidato } from "@/lib/panel";

/**
 * El CV que viaja con una aplicación es texto (ver textoCV en lib/cv.ts). Aquí se vuelve a separar en partes
 * para que la empresa lo lea como un CV y no como un mensaje largo. Si el texto no tiene ese formato, se muestra tal cual.
 */
export type CvTexto = {
  puesto: string;
  contacto: string[];
  resumen: string;
  experiencia: { que: string; cuando: string; logros: string[] }[];
  formacion: string[];
  cursos: string[];
  datos: { k: string; v: string }[];
  /** Texto sin formato conocido. */
  suelto: string;
};

const SECCION = /^(Experiencia|Formación|Cursos)$/;
const DATO = /^(Habilidades|Idiomas|Licencia de conducir|Disponibilidad|Vehículo|Referencias|Otros datos)\s*:\s*(.+)$/;
const FECHAS = /\s*\(([^()]*(?:\d{4}|actualidad|hoy)[^()]*)\)\s*$/i;

export function leerCvTexto(texto: string): CvTexto {
  const vacio: CvTexto = { puesto: "", contacto: [], resumen: "", experiencia: [], formacion: [], cursos: [], datos: [], suelto: "" };
  const lineas = texto.split("\n").map((l) => l.trimEnd());
  if (!lineas.some((l) => SECCION.test(l.trim()) || DATO.test(l.trim()))) return { ...vacio, suelto: texto.trim() };
  const cv: CvTexto = { ...vacio, contacto: [], experiencia: [], formacion: [], cursos: [], datos: [] };
  let parte = "";
  const resumen: string[] = [];
  lineas.forEach((cruda, i) => {
    const l = cruda.trim();
    if (!l) return;
    if (SECCION.test(l)) { parte = l; return; }
    const d = DATO.exec(l);
    if (d) { cv.datos.push({ k: d[1]!, v: d[2]!.trim() }); parte = ""; return; }
    if (i === 0) { cv.puesto = l.split(" · ").slice(1).join(" · ").trim(); return; }
    if (i === 1 && !l.startsWith("•")) { cv.contacto = l.split(" · ").map((x) => x.trim()).filter(Boolean); return; }
    const punto = l.startsWith("•") ? l.slice(1).trim() : null;
    if (parte === "Experiencia") {
      if (punto) { const f = FECHAS.exec(punto); cv.experiencia.push({ que: punto.replace(FECHAS, "").trim(), cuando: (f?.[1] ?? "").trim(), logros: [] }); }
      else cv.experiencia[cv.experiencia.length - 1]?.logros.push(l.replace(/^[-–]\s*/, ""));
    } else if (parte === "Formación") cv.formacion.push(punto ?? l);
    else if (parte === "Cursos") cv.cursos.push(punto ?? l);
    else resumen.push(l);
  });
  cv.resumen = resumen.join("\n");
  return cv;
}

/** Por dónde se le puede escribir: lo que dejó al aplicar y, si falta, lo que dice su CV. */
export function canales(c: Pick<Candidato, "contacto" | "mensaje">): { tel: string | null; correo: string | null } {
  const { cv } = partirMensaje(c.mensaje);
  const linea = cv.split("\n")[1] ?? "";
  const partes = linea.includes("•") ? [] : linea.split(" · ").map((x) => x.trim());
  const telCv = partes.map((x) => (/^[+()\d\s.-]{10,20}$/.test(x) ? telefono(x) : null)).find(Boolean) ?? null;
  return { tel: telefono(c.contacto) ?? telCv, correo: correoDe(c.contacto) ?? correoDe(linea) };
}

/** «1 809 555 0142» sin el uno: 809-555-0142. */
export const telBonito = (t: string) => { const d = t.length === 11 && t.startsWith("1") ? t.slice(1) : t; return d.length === 10 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : `+${t}`; };
