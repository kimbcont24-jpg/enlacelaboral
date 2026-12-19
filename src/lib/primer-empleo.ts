/**
 * Enlace Primer Empleo (/primer-empleo) · 19 dic 2026.
 * Qué vacantes sirven para empezar: pasantías, las que no piden experiencia y las que invitan a estudiantes.
 * La misma regla vive en la base de datos (public.vacante_colecciones → colección «sin-experiencia»),
 * para que las alertas por correo manden lo mismo que se ve en la página. Si cambias una, cambia la otra.
 */
import { normalizar } from "@/lib/clasificacion";

export type TipoPE = "pasantia" | "sin-experiencia" | "estudiantes";

type VacantePE = { titulo: string; tipo?: string; experiencia?: string; descripcion?: string; requisitos?: string[]; categorias?: string[] };

export const PASANTIA_TITULO = /pasante|pasantia|practicante|trainee|\bintern\b|internship|aprendiz/;
/** Frases que dicen claro que no hace falta experiencia (en la descripción o los requisitos). */
export const SIN_EXP_TEXTO = /no (se )?(requiere|necesita|exige|es necesari[ao]) experiencia|con o sin experiencia|no importa (si no tienes |la )?experiencia|no necesitas experiencia|sin experiencia previa|primer empleo|recien graduad/;
/** Invita a estudiantes. Solo cuenta si el puesto es de entrada (ver PUESTO_ENTRADA y NO_ENTRADA). */
export const ESTUDIANTE_TEXTO = /estudiantes? (universitari|de termino|activ|de ultimo|de la carrera)|cursando|estudiando/;
export const PUESTO_ENTRADA = /auxiliar|asistente|representante|cajer|recepcion|mercaderista|agente|promotor|vendedor|digitador|operari|ayudante|mensajer|soporte|atencion|servicio al cliente|call center|telemarketing|encuestador|anfitri|host|mesero|camarer|barista|dependiente/;
export const NO_ENTRADA = /senior|\bsr\b|principal|encargad|lider|supervis|gerente|jef[ea]|coordinador|director|especialista|manager|analista/;
/** Puestos de mando: no salen como primer empleo aunque la vacante diga «sin experiencia» (suele ser un error de carga). */
export const MANDO = /senior|\bsr\b|encargad|\blider|supervis|gerente|jef[ea]\b|coordinador|director|manager|gobernant/;

const CON_ANOS = new Set(["1-3 años", "3+ años", "3 años"]);

/** Tipo de oportunidad para empezar, o null si no es de primer empleo. */
export function tipoPrimerEmpleo(v: VacantePE): TipoPE | null {
  const ti = normalizar(v.titulo);
  if (v.tipo === "Pasantía" || PASANTIA_TITULO.test(ti)) return "pasantia";
  if (MANDO.test(ti)) return null;
  if (v.experiencia === "Sin experiencia" || v.categorias?.includes("incl:primer-empleo")) return "sin-experiencia";
  if (CON_ANOS.has(v.experiencia ?? "")) return null;
  const tx = normalizar(`${v.descripcion ?? ""} ${(v.requisitos ?? []).join(" ")}`);
  if (SIN_EXP_TEXTO.test(tx)) return "sin-experiencia";
  if ((v.categorias?.includes("incl:estudiantes") || ESTUDIANTE_TEXTO.test(tx)) && PUESTO_ENTRADA.test(ti) && !NO_ENTRADA.test(ti)) return "estudiantes";
  return null;
}

export const esPrimerEmpleo = (v: VacantePE) => tipoPrimerEmpleo(v) !== null;

export const TIPOS_PE: { id: TipoPE; nombre: string; corto: string; color: string; frase: string }[] = [
  { id: "pasantia", nombre: "Pasantías y trainee", corto: "Pasantía", color: "#ff4fa3", frase: "Para aprender trabajando mientras estudias o al graduarte." },
  { id: "sin-experiencia", nombre: "Sin experiencia", corto: "Sin experiencia", color: "#7c3aed", frase: "Dicen claro que no te piden años de experiencia." },
  { id: "estudiantes", nombre: "Abiertas a estudiantes", corto: "Para estudiantes", color: "#0891b2", frase: "Puestos de entrada que invitan a estudiantes." },
];

/** Lo que la gente hace sin llamarlo «experiencia», traducido al lenguaje del trabajo (guía «Lo que ya sabes»). */
export const LO_QUE_YA_SABES: { viejo: string; nuevo: string }[] = [
  { viejo: "Vendí ropa y dulces por Instagram", nuevo: "Ventas, redes sociales y servicio al cliente" },
  { viejo: "Ayudé en el colmado de la familia", nuevo: "Caja, inventario y atención al público" },
  { viejo: "Organicé la actividad del liceo", nuevo: "Coordinación y trabajo en equipo" },
  { viejo: "Cuido a mis hermanos después de clase", nuevo: "Responsabilidad y manejo del tiempo" },
  { viejo: "Hice la pasantía del técnico", nuevo: "Experiencia laboral real: va en tu CV" },
];

/** Puestos con los que mucha gente empieza (para la cinta). */
export const PRIMEROS_PUESTOS = ["Pasantías", "Servicio al cliente", "Call center bilingüe", "Cajero/a", "Recepción", "Ventas", "Auxiliar administrativo", "Mercaderista", "Almacén", "Trainee", "Soporte técnico", "Mesero/a y barista"];
