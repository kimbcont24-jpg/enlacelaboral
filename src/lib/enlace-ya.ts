/**
 * Enlace Directo (/directo) · 21 dic 2026.
 * Trabajos que publica una familia o persona particular (no una empresa): cuidar a un adulto mayor,
 * niñera, doméstica, chofer, jardinero… Suelen ser para empezar ya y se aplica por WhatsApp.
 *
 * Entra una vacante si quien publica es un particular: el nombre de empresa empieza por Familia, Hogar,
 * Casa de familia o Particular (ver PARTICULAR en presentar.ts) o lleva la etiqueta m:particular:si.
 * El formulario de /directo manda la empresa como «Hogar particular (confidencial)», así entra sola al publicarse.
 */
import { normalizar } from "@/lib/clasificacion";
import type { Vacante } from "@/lib/vacantes";

export type OficioYa = "cuidado" | "ninos" | "hogar" | "chofer" | "mantenimiento" | "otros";

type VacanteYa = { titulo: string; descripcion?: string };

/** La marca `particular` la pone rowToVacante (vacantes.ts) leyendo el nombre crudo de la empresa o m:particular:si. */
export const esEnlaceYa = (v: Pick<Vacante, "particular">) => !!v.particular;

export const EMPRESA_PARTICULAR = "Hogar particular (confidencial)";

const REGLAS: [OficioYa, RegExp][] = [
  ["ninos", /niner|\bnana\b|babysit|cuidado de (los )?nin|cuidadora? (de nin|infantil)/],
  ["cuidado", /cuidad|enfermer|acompanante|envejeciente|adulto mayor|anciano|paciente|geriatr/],
  ["chofer", /chofer|conductor|motorista/],
  ["mantenimiento", /jardin|piscin|manten|plomer|electricist|pintor|albanil|carpinter|handyman|reparaci/],
  ["hogar", /domestic|limpieza|ama de llaves|cocin|lavad|planch|interna|del hogar|quehaceres|casa/],
];

export function oficioYa(v: Pick<VacanteYa, "titulo" | "descripcion">): OficioYa {
  const ti = normalizar(v.titulo);
  for (const [id, re] of REGLAS) if (re.test(ti)) return id;
  const tx = normalizar(v.descripcion ?? "");
  for (const [id, re] of REGLAS) if (re.test(tx)) return id;
  return "otros";
}

export const OFICIOS_YA: { id: OficioYa; nombre: string; ejemplo: string }[] = [
  { id: "cuidado", nombre: "Cuidado de personas", ejemplo: "Adulto mayor, enfermería en casa, acompañante" },
  { id: "ninos", nombre: "Niñera", ejemplo: "Cuidado de niños y niñas" },
  { id: "hogar", nombre: "Hogar y cocina", ejemplo: "Limpieza, cocina, con o sin dormida" },
  { id: "chofer", nombre: "Chofer", ejemplo: "Chofer de familia o personal" },
  { id: "mantenimiento", nombre: "Jardín y arreglos", ejemplo: "Jardinero, piscina, plomería, pintura" },
  { id: "otros", nombre: "Otros", ejemplo: "Ayudantes y trabajos por días" },
];
