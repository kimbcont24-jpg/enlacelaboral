import { supabase } from "@/integrations/supabase/client";

/**
 * Vacantes confidenciales (13 dic 2026).
 * Regla: «confidencial no es anónima». El candidato no ve la empresa; Enlace sí sabe quién publica.
 * - Correo corporativo; si es Gmail/Hotmail… (14 dic 2026) se acepta, pero la vacante queda «por verificar»:
 *   no sale hasta que Enlace confirme por llamada o WhatsApp. RNC e Instagram del negocio opcionales.
 * - Consultoras y reclutadores sí pueden, pero pasan por revisión.
 * - La ficha va a `fichas_confidenciales` (solo admin y la empresa dueña). En la vacante solo quedan
 *   etiquetas sin datos que identifiquen: m:confidencial:si, m:conf_sector, m:conf_tamano, m:conf_verificada.
 * SQL: sql/2026-12-13-vacantes-confidenciales.sql
 */

export type Ficha = {
  quien: "empresa" | "consultora";
  /** Nombre real de la empresa que contrata (nunca se publica). */
  empresa_real: string;
  /** Si publica una consultora o un reclutador: su nombre. */
  consultora: string;
  rnc: string;
  /** Instagram o página del negocio (opcional, ayuda a verificar). */
  redes?: string;
  responsable: string;
  correo_corporativo: string;
  telefono: string;
  motivo: string;
  sector: string;
  tamano: string;
  /** Correo o WhatsApp donde reciben los CV. Esto sí se publica (puede ser genérico). */
  contacto_publico: string;
  autorizacion: boolean;
};

export const fichaVacia: Ficha = {
  quien: "empresa", empresa_real: "", consultora: "", rnc: "", redes: "", responsable: "", correo_corporativo: "", telefono: "",
  motivo: "", sector: "", tamano: "", contacto_publico: "", autorizacion: false,
};

export const MOTIVOS = [
  "Reemplazo: la persona que ocupa el puesto aún no lo sabe",
  "Proyecto o área nueva que no se ha anunciado",
  "Por la competencia",
  "Mucho volumen de aplicaciones",
  "Lo pidió la empresa cliente",
  "Otro motivo",
] as const;

export const TAMANOS = ["Menos de 10 empleados", "10 a 50 empleados", "51 a 200 empleados", "Más de 200 empleados"] as const;

export const SECTORES = [
  "Manufactura", "Zona franca", "Comercio y retail", "Alimentos y bebidas", "Hotelería y turismo", "Salud",
  "Banca y finanzas", "Seguros", "Tecnología", "Telecomunicaciones", "Logística y transporte", "Construcción e inmobiliaria",
  "Educación", "Energía", "Agroindustria", "Servicios profesionales", "Call center y BPO", "Otro",
] as const;

const GRATIS = /@(gmail|googlemail|hotmail|outlook|live|yahoo|ymail|icloud|me|aol|protonmail|proton|msn|gmx|zoho|mail|yandex|claro)\./i;
export const esCorreo = (c: string) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(c.trim());
export const correoGratis = (c: string) => GRATIS.test(c.trim());
/** Con correo personal la confidencial no sale sola: queda por verificar (llamada o WhatsApp). */
export const porVerificar = (f: Pick<Ficha, "correo_corporativo">) => correoGratis(f.correo_corporativo);

/** Qué falta para poder enviar la ficha. Vacío = lista. */
export function faltaEnFicha(f: Ficha, o: { sinContacto?: boolean } = {}): string[] {
  const out: string[] = [];
  if (f.quien === "consultora" && f.consultora.trim().length < 2) out.push("el nombre de tu consultora");
  if (f.empresa_real.trim().length < 2) out.push(f.quien === "consultora" ? "el nombre de la empresa cliente" : "el nombre real de la empresa");
  if (f.responsable.trim().length < 3) out.push("el nombre de la persona responsable");
  if (!esCorreo(f.correo_corporativo)) out.push("un correo válido");
  if (f.telefono.replace(/\D/g, "").length < 10) out.push("un teléfono de contacto");
  if (!f.motivo) out.push("el motivo de la confidencialidad");
  if (!f.sector) out.push("el sector");
  if (!f.tamano) out.push("el tamaño de la empresa");
  if (!o.sinContacto && f.contacto_publico.trim().length < 6) out.push("dónde reciben los CV");
  if (!f.autorizacion) out.push("confirmar que tienes autorización para publicar");
  return out;
}

const normal = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const GENERICAS = new Set(["empresa", "grupo", "compania", "corporacion", "dominicana", "dominicano", "republica", "servicios", "internacional", "industrial", "industrias", "comercial", "consultoria", "consulting", "group", "solutions", "soluciones", "talento", "recursos", "humanos", "srl", "sas", "eirl"]);

/**
 * Palabras del nombre real que aparecen en el texto público (para no revelar la empresa sin querer).
 * Compara el nombre completo y cada palabra distintiva de 4 letras o más.
 */
export function nombreEnTexto(texto: string, nombres: string[]): string[] {
  const t = ` ${normal(texto).replace(/[^a-z0-9ñ]+/g, " ")} `;
  const out = new Set<string>();
  for (const nom of nombres) {
    const n = normal(nom).replace(/[^a-z0-9ñ]+/g, " ").trim();
    if (n.length < 3) continue;
    if (t.includes(` ${n} `)) { out.add(nom.trim()); continue; }
    for (const w of n.split(" ")) if (w.length >= 4 && !GENERICAS.has(w) && t.includes(` ${w} `)) out.add(w);
  }
  return [...out];
}

/** Lo que el candidato ve de una vacante confidencial. */
export type InfoConfidencial = { sector: string; tamano: string; verificada: boolean };

export function guardarFicha(vacanteId: string, f: Ficha) {
  const datos = { ...f, correo_corporativo: f.correo_corporativo.trim().toLowerCase(), version: 1 };
  return supabase.rpc("ficha_confidencial_guardar" as never, { p_vacante: vacanteId, p_datos: datos } as never);
}

export async function leerFicha(vacanteId: string): Promise<Ficha | null> {
  const { data } = await supabase.from("fichas_confidenciales" as never).select("datos").eq("vacante_id", vacanteId).maybeSingle();
  return ((data as { datos?: Ficha } | null)?.datos ?? null);
}

/** Texto corto de la ficha para la revisión de Kim. */
export function resumenFicha(f: Partial<Ficha>): string[] {
  return [
    f.quien === "consultora" ? `Publica: consultora/reclutador · ${f.consultora ?? ""}` : "Publica: la empresa directamente",
    ...(f.correo_corporativo && correoGratis(f.correo_corporativo) ? ["⚠ POR VERIFICAR: correo personal. Llamar o escribir por WhatsApp antes de publicar."] : []),
    `Empresa real: ${f.empresa_real ?? ""}${f.rnc ? ` · RNC ${f.rnc}` : " · sin RNC"}${f.redes ? ` · ${f.redes}` : ""}`,
    `Responsable: ${f.responsable ?? ""} · ${f.correo_corporativo ?? ""} · ${f.telefono ?? ""}`,
    `Motivo: ${f.motivo ?? ""}`,
    `Se muestra: ${[f.sector, f.tamano].filter(Boolean).join(" · ")} · reciben CV en ${f.contacto_publico ?? ""}`,
  ];
}
