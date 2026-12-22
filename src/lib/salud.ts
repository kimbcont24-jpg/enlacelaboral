import type { Vacante } from "@/lib/vacantes";
import { ESTETICA, SECTOR_ESTETICA, esEstetica } from "@/lib/estetica";
import { esEmpresaIndustrial } from "@/lib/industria";
import { esTuristica } from "@/lib/turismo";

/**
 * Enlace Salud (/salud, 19 dic 2026): vacantes de hospitales, clínicas, laboratorios, farmacias, consultorios,
 * centros de rehabilitación, medicina estética y ARS. Una vacante es de salud si la institución es de salud (aunque el puesto sea de
 * caja o facturación) o si el puesto es de salud (médico, enfermería, bioanálisis…).
 * Fuera: hoteles (Turismo) y plantas farmacéuticas o de dispositivos médicos (Industria).
 * La misma regla está en la base de datos (public.vacante_colecciones → colección «salud») para las alertas.
 */
export const EMPRESA_SALUD = /hospital(?!ity)|cl[ií]nic|policl[ií]nic|centro m[eé]dico|centro de salud|centro de atenci[oó]n primaria|laboratorio cl[ií]nico|laboratorio de referencia|amadita|medipath|patolog|diagn[oó]stic|imagenes|radiolog|banco de sangre|farmacia|pharmacy|\bfarma\b|farmaprix|farmavalue|farma value|farma extra|odontol|\bdental|[oó]ptic[oa]\b|centro [oó]ptico|rehabilitaci|fisio|geri[aá]tric|envejecient|hogar de ancianos|salud mental|psiqui|hemodi[aá]lisis|renal|oncol|materno|profamilia|cimer|cedimat|hidalgos|homs\b|corazones unidos|uni[oó]n m[eé]dica|\bars\b|senasa|serena salud|ser salud|vivamax|medipaz|alma ata|cemeco|\bsalud\b|m[eé]dic[oa]s?\b|medical|cirug[ií]a|cirujan[oa]|medicina est[eé]tica/i;

export const PUESTO_SALUD = /m[eé]dic[oa]\b|m[eé]dico\/a|enfermer|bioanal|flebotom|farmac[eé]utic|auxiliar de farmacia|dependiente de farmacia|regente|odont[oó]log|dentist|higienista dental|radi[oó]log|sonograf|tecn[oó]log[oa] (m[eé]dic|de imagen|en imagen)|imagenolog|fisioterap|terapeuta|terapia (f[ií]sica|ocupacional|del lenguaje|respiratoria)|rehabilitaci|nutricion|nutri[oó]log|psic[oó]log[oa] cl[ií]nic|param[eé]dic|camiller|cuidador|envejecient|geri[aá]tr|optometr|opt[oó]metr|pediatr|ginec|cardi[oó]log|dermat[oó]log|endocrin|anestesi|cirujan|intensivist|urgenci|emergenci[oó]log|laboratorio cl[ií]nico|visita m[eé]dica|visitador m[eé]dic|neumolog|gastroenter|otorrino|ur[oó]log|internista|bionalista|histotecn|citotecn/i;

/**
 * No son instituciones de salud aunque contraten un médico o una enfermera (19 dic 2026, pedido de Kim):
 * colegios y universidades («Médico escolar» de Carol Morgan), cuidado infantil y veterinarias.
 */
export const EMPRESA_NO_SALUD = /school|colegio|escuela|liceo|universidad|\buapa\b|\bpucmm\b|\bintec\b|\bunibe\b|\bunphu\b|\bapec\b|\buasd\b|\bitla\b|educa|cuidado infantil|guarder[ií]a|daycare|kinder|veterinari|\bcoaves/i;
export const PUESTO_NO_SALUD = /veterinari/i;

/** Quita del nombre lo que es un lugar («Empresa en Santiago, próximo al Hospital…»): un lugar no hace a nadie de salud. */
const sinLugar = (empresa: string) => empresa.replace(/,?\s*\b(pr[oó]xim[oa]s?|cerca|frente|al lado|detr[aá]s|esquina)\b.*$/i, "");

/** Lo que se ve de una vacante para decidir. */
type VacanteSalud = Pick<Vacante, "area" | "empresa" | "titulo">;

export const esSalud = (v: VacanteSalud) =>
  !esTuristica(v) && !esEmpresaIndustrial(v.empresa) && v.area !== "Belleza y Cuidado Personal" &&
  !EMPRESA_NO_SALUD.test(v.empresa) && !PUESTO_NO_SALUD.test(v.titulo) &&
  (v.area === "Salud" || EMPRESA_SALUD.test(sinLugar(v.empresa)) || PUESTO_SALUD.test(v.titulo));

/** Tipo de institución (para filtrar y para la postal de cada tarjeta). */
export type TipoSalud = { id: string; nombre: string; frase: string; re: RegExp };
export const TIPOS_SALUD: TipoSalud[] = [
  { id: "hospitales", nombre: "Hospitales y clínicas", frase: "Hospitales, clínicas, centros médicos y de atención primaria.", re: /hospital(?!ity)|cl[ií]nica|policl|centro m[eé]dico|centro de salud|atenci[oó]n primaria|cimer|cedimat|homs\b|uni[oó]n m[eé]dica|profamilia|corazones unidos|materno|vivamax|medipaz|alma ata|cemeco|serena salud/i },
  { id: "laboratorios", nombre: "Laboratorios y diagnóstico", frase: "Laboratorios clínicos, imágenes y centros de diagnóstico.", re: /laboratorio cl[ií]nico|laboratorio de referencia|referencia|amadita|medipath|patolog|diagn[oó]stic|imagen|radiolog|banco de sangre/i },
  { id: "farmacias", nombre: "Farmacias y visita médica", frase: "Farmacias, cadenas, distribuidoras y visita médica.", re: /farmac|pharma|farma\b|farmaprix|hidalgos|visita m[eé]dica|visitador/i },
  { id: "odontologia", nombre: "Odontología y óptica", frase: "Consultorios dentales, ortodoncia y centros ópticos.", re: /odont|dental|[oó]ptic|optometr/i },
  { id: "estetica", nombre: SECTOR_ESTETICA, frase: "Cirugía plástica, clínicas y centros de medicina estética.", re: ESTETICA },
  { id: "cuidado", nombre: "Rehabilitación y cuidado", frase: "Terapias, rehabilitación, salud mental y cuidado de adultos mayores.", re: /rehabilit|fisio|terap|geri[aá]tr|envejecient|hogar|salud mental|psic|cuidador/i },
  { id: "ars", nombre: "ARS y gestión de salud", frase: "Administradoras de riesgos de salud, auditoría médica y salud ocupacional.", re: /\bars\b|senasa|auditor[ií]a m[eé]dica|auditor\(a\) m[eé]dic|salud ocupacional/i },
  { id: "otros", nombre: "Otros centros de salud", frase: "Consultorios, ONG y más.", re: /./ },
];

export function tipoSaludDe(v: Pick<Vacante, "empresa" | "titulo">): string {
  if (esEstetica(v.empresa)) return "estetica"; // antes que «clínica»: «Clínica Estética» es de estética
  for (const t of TIPOS_SALUD) if (t.id !== "otros" && t.re.test(v.empresa)) return t.id;
  for (const t of TIPOS_SALUD) if (t.id !== "otros" && t.re.test(v.titulo)) return t.id;
  return "otros";
}

export const AREAS_SALUD = [
  { id: "medicina", nombre: "Medicina", re: /m[eé]dic|pediatr|ginec|cardi[oó]log|dermat|endocrin|anestesi|cirujan|intensivist|internista|neumolog|gastroenter|otorrino|ur[oó]log|emergenci[oó]log|urgencias/i },
  { id: "enfermeria", nombre: "Enfermería", re: /enfermer|nurse/i },
  { id: "bioanalisis", nombre: "Bioanálisis y laboratorio", re: /bioanal|bionalista|flebotom|laboratorio|histotecn|citotecn/i },
  { id: "farmacia", nombre: "Farmacia", re: /farmac|regente|visita m[eé]dica|visitador/i },
  { id: "imagenes", nombre: "Imágenes", re: /radi[oó]log|sonograf|imagen|tomograf|resonancia|rayos/i },
  { id: "odontologia", nombre: "Odontología y óptica", re: /odont|dental|dentist|optometr|opt[oó]metr/i },
  { id: "terapia", nombre: "Terapias y rehabilitación", re: /fisio|terap|rehabilit|nutri|psic[oó]log/i },
  { id: "cuidado", nombre: "Cuidado y apoyo clínico", re: /cuidador|camiller|param[eé]dic|auxiliar de (paciente|cl[ií]nica)|asistente m[eé]dic|medical assistant|envejecient/i },
  { id: "administracion", nombre: "Facturación y administración", re: /factur|admisi|recepci|caj[ea]r|archivo|digitador|auditor|contab|analista|administra|asistente|secretari|call center|servicio al cliente|ejecutiv|compras|recursos humanos|gesti[oó]n humana/i },
  { id: "servicios", nombre: "Servicios generales", re: /./ },
] as const;

export const areaSaludDe = (v: Pick<Vacante, "titulo">) => AREAS_SALUD.find((a) => a.re.test(v.titulo))!.id;

/** Profesiones de la salud (para la cinta). */
export const OFICIOS_SALUD = ["Medicina general", "Enfermería", "Bioanálisis", "Farmacia", "Imágenes y sonografía", "Odontología", "Fisioterapia", "Nutrición", "Psicología clínica", "Pediatría", "Emergencias", "Facturación médica", "Visita médica", "Cuidado de adultos mayores"];

/**
 * Cifras verificadas el 19 dic 2026 (ver claude/Enlace_Salud_19dic.md):
 * - Primer Censo de Recursos Humanos en Salud (Ministerio de Salud, con PNUD, OPS/OMS y ONE; presentado el 2 dic 2025).
 * - Turismo de salud: Ministerio de Salud Pública / Medical Tourism Index, Expoturismo Santiago, jun 2026.
 */
export const CENSO_SALUD = { trabajadores: 87314, medicosPct: 37.3, enfermeriaPct: 32.1, mujeresPct: 81.1, faltanEnfermeria: 48088, densidadEnfermeria: 26, metaEnfermeria: 70.6 };
