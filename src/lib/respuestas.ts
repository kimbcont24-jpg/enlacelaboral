import type { Candidato } from "@/lib/panel";

/**
 * Responderles a los candidatos (22 dic 2026).
 * Mover a alguien de paso no le envía nada. La persona se entera solo cuando la empresa abre la ventana «Responder» y lo confirma.
 */
export type TipoRespuesta = "descartado" | "entrevista" | "contratado";
export type AvisoCandidatoPanel = { estado: "programada" | "enviada" | "fallo"; cuando: string };
/** Lo que se sabe de cada persona: por dónde se entera (nada si no dejó correo) y qué se le ha enviado o está por salir. */
export type Respuestas = Record<string, { canal?: "correo" | "telefono"; avisos?: Partial<Record<TipoRespuesta, AvisoCandidatoPanel>> }>;
export type ResultadoRespuesta = { programadas: { id: string; cuando: string }[]; sin_canal: string[]; ya: string[]; no_van: string[] };

/**
 * Los únicos motivos que se pueden compartir. Es una lista cerrada a propósito: con texto libre, un día alguien recibe algo que le hace daño
 * (la edad, el barrio, el cuerpo) firmado por Enlace. Lo que la empresa apunta para ella («Vive lejos») se queda en su panel.
 */
export const MOTIVOS_RESPUESTA = [
  { id: "cubierto", t: "El puesto ya se cubrió" },
  { id: "requisito", t: "Pide un requisito específico" },
  { id: "experiencia", t: "Buscan más experiencia" },
  { id: "condiciones", t: "Horario, zona o salario" },
  { id: "cancelada", t: "La vacante se canceló" },
] as const;
export type MotivoRespuesta = (typeof MOTIVOS_RESPUESTA)[number]["id"];

const esTipo = (e: string): e is TipoRespuesta => e === "descartado" || e === "entrevista" || e === "contratado";

/** Lo que se le ha enviado (o está por salir) sobre la decisión que tiene hoy. */
export const avisoDe = (c: Pick<Candidato, "id" | "etapa">, rs: Respuestas): AvisoCandidatoPanel | undefined => (esTipo(c.etapa) ? rs[c.id]?.avisos?.[c.etapa] : undefined);

/** ¿Enlace tiene por dónde avisarle? Mientras no se sabe, se estima con lo que hay a la vista. */
export const tieneCanal = (c: Pick<Candidato, "id" | "contacto" | "candidato_id">, rs: Respuestas) => (rs[c.id] ? !!rs[c.id]!.canal : /@/.test(c.contacto) || !!c.candidato_id);

/** ¿La empresa ya le habló de su decisión por su cuenta (WhatsApp o su correo), desde que la tomó? */
export function seLoDijo(c: Pick<Candidato, "etapa" | "etapa_at" | "historial">): string | null {
  const que = c.etapa === "descartado" ? /no sigue/ : c.etapa === "contratado" ? /buena noticia/ : c.etapa === "entrevista" ? /invitar a entrevista/ : null;
  if (!que) return null;
  // Al cambiar la cita hay que volver a avisarle: cuenta desde la última vez que se agendó.
  const desde = c.historial.reduce((m, h) => (h.tipo === "entrevista" && c.etapa === "entrevista" && h.t > m ? h.t : m), c.etapa_at ? new Date(new Date(c.etapa_at).getTime() - 5000).toISOString() : "");
  return c.historial.find((h) => h.tipo === "mensaje" && que.test(h.texto) && h.t >= desde)?.t ?? null;
}

/** Descartada, con por dónde enterarse, y nadie se lo ha dicho. Pasado un mes ya no se recuerda: reabrir la noticia tan tarde no ayuda a nadie. */
export const sinRespuesta = (c: Candidato, rs: Respuestas, ahora = Date.now()) =>
  c.etapa === "descartado" && !!rs[c.id]?.canal && !avisoDe(c, rs) && !seLoDijo(c) && (!c.etapa_at || ahora - new Date(c.etapa_at).getTime() < 31 * 864e5);
