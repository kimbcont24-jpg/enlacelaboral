import { marcaDe, type Marca } from "@/lib/motivar-empresas";

/** Meta para lanzar el programa de marca empleadora de Enlace. */
export const META_MARCA = 10;
/** Desde este puntaje una empresa cuenta como «marca completa» (misma regla que privado.puntaje_marca). */
export const UMBRAL_COMPLETA = 70;

export type PiezaMarca = { id: string; t: string; ok: boolean; parcial?: boolean; pts: number; max: number; falta: string };

/** Puntaje 0–100 de la marca empleadora. Si cambias esto, cambia también privado.puntaje_marca (sql/2026-11-29-marca-empleadora.sql). */
export function piezasMarca(marca: unknown, descripcion: string | null): PiezaMarca[] {
  const m: Marca = marcaDe(marca);
  const fotos = m.fotos?.length ?? 0;
  const ben = m.beneficios?.length ?? 0;
  const val = m.valores?.length ?? 0;
  return [
    { id: "logo", t: "Logo", ok: !!m.logo, pts: m.logo ? 15 : 0, max: 15, falta: "subir su logo" },
    { id: "fotos", t: fotos >= 2 ? `${fotos} fotos` : fotos === 1 ? "1 foto" : "Fotos", ok: fotos >= 2, parcial: fotos === 1, pts: fotos >= 2 ? 20 : fotos === 1 ? 10 : 0, max: 20, falta: fotos === 1 ? "agregar otra foto del equipo o del lugar" : "subir 2 fotos del equipo o del lugar" },
    { id: "beneficios", t: ben ? `${ben} beneficio${ben === 1 ? "" : "s"}` : "Beneficios", ok: ben >= 3, parcial: ben > 0 && ben < 3, pts: ben >= 3 ? 20 : ben ? 10 : 0, max: 20, falta: "marcar al menos 3 beneficios" },
    { id: "valores", t: val ? `${val} valores` : "Valores", ok: val >= 2, parcial: val === 1, pts: val >= 2 ? 10 : 0, max: 10, falta: "poner 2 valores" },
    { id: "cultura", t: "Cómo es trabajar aquí", ok: (m.cultura ?? "").length >= 60, parcial: !!m.cultura && m.cultura.length < 60, pts: (m.cultura ?? "").length >= 60 ? 15 : 0, max: 15, falta: "contar cómo es trabajar ahí" },
    { id: "dia", t: "Un día normal", ok: (m.dia ?? "").length >= 60, parcial: !!m.dia && m.dia.length < 60, pts: (m.dia ?? "").length >= 60 ? 10 : 0, max: 10, falta: "describir un día normal" },
    { id: "desc", t: "Descripción", ok: (descripcion ?? "").trim().length >= 80, parcial: !!(descripcion ?? "").trim() && (descripcion ?? "").trim().length < 80, pts: (descripcion ?? "").trim().length >= 80 ? 10 : 0, max: 10, falta: "ampliar la descripción de la empresa" },
  ];
}

export const puntajeMarca = (ps: PiezaMarca[]) => ps.reduce((s, p) => s + p.pts, 0);

export type NivelMarca = { id: "completa" | "camino" | "empezo" | "nada"; t: string; color: string; fondo: string };
export function nivelMarca(puntaje: number): NivelMarca {
  if (puntaje >= UMBRAL_COMPLETA) return { id: "completa", t: "Marca completa", color: "#0f7a43", fondo: "#e8f6ee" };
  if (puntaje >= 30) return { id: "camino", t: "En camino", color: "#1557c4", fondo: "#eef4ff" };
  if (puntaje > 0) return { id: "empezo", t: "Empezó", color: "#7a5600", fondo: "#fff4d6" };
  return { id: "nada", t: "Sin marca", color: "#6b7280", fondo: "#f3f4f6" };
}

/** Mensaje listo para WhatsApp o LinkedIn (no se envía solo). */
export function mensajeMarca(nombre: string, piezas: PiezaMarca[], url: string): string {
  const faltan = piezas.filter((p) => !p.ok).map((p) => p.falta);
  if (!faltan.length) {
    return `¡Hola, equipo de ${nombre}! Les escribimos de Enlace Laboral RD para felicitarles: su página de empresa es de las más completas de la plataforma. Las personas pueden ver fotos, beneficios y cómo es trabajar con ustedes antes de aplicar, y eso atrae mejores candidatos. Pueden verla y compartirla aquí: ${url}`;
  }
  const lista = faltan.length === 1 ? faltan[0] : `${faltan.slice(0, -1).join(", ")} y ${faltan[faltan.length - 1]}`;
  return `¡Hola, equipo de ${nombre}! Somos Enlace Laboral RD. Vimos que ya empezaron a mostrar su marca empleadora en su página de empresa, ¡gracias! Para que se vea completa y atraiga más candidatos solo les falta ${lista}. Se hace en 5 minutos desde su panel → «Mi empresa». Así se ve hoy: ${url}`;
}

export function mensajeInvitar(nombre: string): string {
  return `¡Hola, equipo de ${nombre}! Somos Enlace Laboral RD. Ya tienen su cuenta de empresa; ahora pueden mostrar por qué vale la pena trabajar con ustedes: logo, fotos del equipo, beneficios, valores y cómo es un día normal. Las empresas que lo completan reciben más y mejores aplicaciones. Se hace en 5 minutos desde su panel → «Mi empresa».`;
}
