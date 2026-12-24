/** Borradores: vacantes que envían las empresas (o llegan por correo) y esperan revisión en Admin → Borradores. */
import type { Ficha } from "@/lib/confidencial";
import { areas, modalidades, opcionesExperiencia, provinciaBien, provincias, tiposEmpleo } from "@/lib/data";
import { extraer, type Borrador } from "@/lib/extraer";
import { COMPROMISOS } from "@/lib/inclusion";
import { textoOriginal } from "@/lib/textoEmpresa";

export type BorradorRow = { id: string; created_at: string; origen: string; texto: string; titulo: string | null; empresa: string | null; provincia: string | null; contacto_nombre: string | null; contacto_email: string | null; contacto_telefono: string | null; fuente: string | null; fuente_url: string | null; datos: Record<string, unknown> | null };

export const str = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const enLista = (v: unknown, lista: readonly string[], porDefecto: string) => { const x = str(v); return lista.includes(x) ? x : porDefecto; };

/** Provincias que la empresa marcó en /empresas («Ubicación: A, B, C»). Al aprobar se publica una vacante por cada una. */
export function provinciasDe(r: Pick<BorradorRow, "texto" | "provincia">): string[] {
  const linea = /^Ubicaci[oó]n:\s*(.+)$/im.exec(r.texto)?.[1] ?? "";
  const validas = provincias.slice(1);
  const lista = linea.split(",").map((x) => x.trim()).filter((x) => validas.includes(x));
  const todas = [...new Set([r.provincia ?? "", ...lista].filter((x) => validas.includes(x)))];
  return todas;
}

/** Nota que deja Claude al revisar el borrador (datos.revision). */
export function revisionDe(r: Pick<BorradorRow, "datos">): { estado: string; motivo: string; fecha: string } | null {
  const v = r.datos?.["revision"];
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  return { estado: str(o["estado"]), motivo: str(o["motivo"]), fecha: str(o["fecha"]) };
}

export function desdeBorradorRow(r: BorradorRow): Borrador {
  // Las líneas internas del formulario (plan, permiso de redes, flyer) no son parte de la vacante.
  const base = extraer(r.texto.split("\n").filter((l) => !/^(Plan|Autoriza compartir en redes|Enviada con flyer|Compromisos de inclusi[oó]n|Publicar como confidencial|Ficha confidencial):/i.test(l.trim())).join("\n"));
  const d = r.datos ?? {};
  const reqs = Array.isArray(d["requisitos"]) ? (d["requisitos"] as unknown[]).map(str).filter(Boolean).join("\n") : str(d["requisitos"]);
  // «revision» es la nota de la revisión de Claude, no datos de la vacante.
  const conIA = Object.keys(d).some((k) => k !== "revision" && k !== "confidencial");
  const b: Borrador = conIA
    ? {
        titulo: str(d["titulo"]) || base.titulo,
        empresa: str(d["empresa"]),
        provincia: enLista(d["provincia"], provincias.slice(1), base.provincia),
        modalidad: enLista(d["modalidad"], modalidades, base.modalidad),
        tipo: enLista(d["tipo"], tiposEmpleo, base.tipo),
        experiencia: enLista(d["experiencia"], opcionesExperiencia, base.experiencia),
        area: enLista(d["area"], areas, base.area),
        salarioMin: str(d["salarioMin"]).replace(/\D/g, ""),
        salarioMax: str(d["salarioMax"]).replace(/\D/g, ""),
        descripcion: str(d["descripcion"]),
        requisitos: reqs,
        aplicar: str(d["aplicar"]),
        fuente: str(d["fuente"]),
        fuenteUrl: str(d["fuenteUrl"]),
      }
    : base;
  // Lo que escribió la empresa se publica COMPLETO, tal cual (el lector solo llena los filtros).
  const deEmpresa = r.origen === "empresa" && !conIA;
  if (deEmpresa) {
    b.descripcion = textoOriginal(r.texto);
    b.requisitos = "";
  }
  const correoEnTexto = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(deEmpresa ? b.descripcion : "")?.[0] ?? "";
  return {
    ...b,
    titulo: r.titulo?.trim() || b.titulo,
    empresa: r.empresa?.trim() || b.empresa,
    provincia: r.provincia && provincias.slice(1).includes(provinciaBien(r.provincia)) ? provinciaBien(r.provincia) : b.provincia,
    // Empresa: el correo que escribió en el aviso; si no hay, el que puso en el formulario.
    aplicar: deEmpresa ? correoEnTexto || r.contacto_email?.trim() || b.aplicar : b.aplicar || (r.origen === "empresa" ? r.contacto_email?.trim() || "" : ""),
    fuente: r.fuente?.trim() || b.fuente || (r.origen === "correo" ? "Correo recibido" : ""),
    fuenteUrl: r.fuente_url?.trim() || b.fuenteUrl,
    redes: /Autoriza compartir en redes: s[ií]/i.test(r.texto),
    compromisos: COMPROMISOS.filter((c) => new RegExp(`Compromisos de inclusi[oó]n:[^\\n]*\\b${c.id}\\b`, "i").test(r.texto)).map((c) => c.id),
    // Confidencial: nunca el nombre real ni el correo corporativo; aplican donde la empresa indicó.
    ...(fichaDe(r) ? { empresa: "Empresa confidencial", aplicar: fichaDe(r)!.contacto_publico.trim(), imagen: "", confidencial: { sector: fichaDe(r)!.sector, tamano: fichaDe(r)!.tamano } } : {}),
  };
}

/** Ficha privada de una vacante confidencial enviada desde /empresas (datos.confidencial). */
export function fichaDe(r: Pick<BorradorRow, "datos">): Ficha | null {
  const f = r.datos?.["confidencial"];
  return f && typeof f === "object" ? (f as Ficha) : null;
}
