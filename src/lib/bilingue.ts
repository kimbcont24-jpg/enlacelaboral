/**
 * Enlace Bilingüe (/bilingue) · 20 dic 2026.
 * Vacantes que piden inglés (u otro idioma) de verdad: «bilingüe», «inglés avanzado/intermedio/conversacional»,
 * «requiere inglés», «english»… Quedan fuera las que solo piden «inglés básico», «técnico» o «deseable».
 * La misma regla está en la base de datos (public.vacante_colecciones → colección «bilingues») para las alertas,
 * y en /empleos/empleos-bilingues (colecciones.ts). Si cambias una, cambia las otras.
 */
import { normalizar } from "@/lib/clasificacion";
import { esTuristica } from "@/lib/turismo";

type VacanteB = { titulo: string; empresa: string; descripcion?: string; requisitos?: string[]; modalidad?: string; provincia?: string; area?: string };

export const IDIOMA = /\b(bilingue|bilingual|trilingue|english|requiere ingles|evaluacion de ingles|ingles (avanzado|intermedio|fluido|conversacional|nativo|oral|hablado|requerido|indispensable|obligatorio|medio|b1|b2|c1|c2)|ingles nivel (medio|alto|avanzado|intermedio)|ingles \(requerido|dominio (del|de) ingles|nivel de ingles|manejo (del|de) ingles|frances (avanzado|intermedio|fluido|conversacional)|dominio del frances|portugues (avanzado|intermedio|fluido)|aleman (avanzado|intermedio|fluido)|italiano (avanzado|intermedio|fluido))\b/;
const AVANZADO = /\b(ingles (avanzado|fluido|nativo|c1|c2)|bilingue|bilingual|trilingue)\b/;
const CALL_CENTER_EMPRESA = /teleperformance|foundever|sitel|concentrix|convergys|startek|alorica|ibex|transcom|nearsol|iqor|sykes|qualfon|ttec|telus|five9|\bbpo\b|call ?center|contact ?center|outsourc/;
const CALL_CENTER_PUESTO = /call ?center|contact ?center|customer|\bsupport\b|soporte|telemarketing|agente|representante (de )?(servicio|atencion|ventas)|servicio al cliente|atencion al cliente|\bchat\b|\bcsr\b|inbound|outbound/;

export const texto = (v: VacanteB) => normalizar(`${v.titulo} ${v.empresa} ${v.descripcion ?? ""} ${(v.requisitos ?? []).join(" ")}`);
export const esBilingue = (v: VacanteB) => IDIOMA.test(texto(v));

export type TipoB = "callcenter" | "remoto" | "turismo" | "oficina";
export const TIPOS_B: { id: TipoB; nombre: string; corto: string; color: string; frase: string }[] = [
  { id: "callcenter", nombre: "Call centers y servicio al cliente", corto: "Call center", color: "#2b59ff", frase: "Atiendes clientes de otros países por teléfono, chat o correo." },
  { id: "remoto", nombre: "Remoto desde RD", corto: "Remoto", color: "#7c3aed", frase: "Trabajas desde tu casa para empresas de aquí o de fuera." },
  { id: "turismo", nombre: "Hoteles y turismo", corto: "Turismo", color: "#ff3b5c", frase: "Recibes a visitantes de todo el mundo en hoteles, resorts y aerolíneas." },
  { id: "oficina", nombre: "Oficinas y empresas globales", corto: "Oficina", color: "#0d1440", frase: "Ventas, finanzas, tecnología y más, en empresas que trabajan en inglés." },
];

export function tipoBilingue(v: VacanteB): TipoB {
  const emp = normalizar(v.empresa), ti = normalizar(v.titulo);
  if (CALL_CENTER_EMPRESA.test(emp) || CALL_CENTER_PUESTO.test(ti)) return "callcenter";
  if (v.modalidad === "Remoto" || v.provincia === "Remoto desde RD") return "remoto";
  if (esTuristica({ empresa: v.empresa, titulo: v.titulo, area: v.area ?? "" } as never)) return "turismo";
  return "oficina";
}

export const nivelBilingue = (v: VacanteB): "avanzado" | "intermedio" => (AVANZADO.test(texto(v)) ? "avanzado" : "intermedio");

export function idiomasDe(v: VacanteB): string[] {
  const t = texto(v);
  const l = ["Inglés"];
  if (/\bfrances\b|\bfrench\b/.test(t)) l.push("Francés");
  if (/\bportugues\b|\bportuguese\b/.test(t)) l.push("Portugués");
  if (/\baleman\b|\bgerman\b/.test(t)) l.push("Alemán");
  if (/\bitaliano\b|\bitalian\b/.test(t)) l.push("Italiano");
  return l;
}

/** Puestos que se piden en dos idiomas (para la cinta). */
export const PARES = [["Customer Service", "Servicio al cliente"], ["Tech Support", "Soporte técnico"], ["Sales", "Ventas"], ["Front Desk", "Recepción"], ["Remote", "Desde casa"], ["Collections", "Cobros"], ["Team Lead", "Supervisor"], ["Concierge", "Conserjería"], ["Chat Agent", "Agente de chat"], ["Trainer", "Entrenador"]];

/** Preguntas típicas de una entrevista en inglés, con qué te están preguntando y cómo empezar a responder. */
export const PREGUNTAS: { en: string; es: string; tip: string; ejemplo: string }[] = [
  { en: "Tell me about yourself.", es: "Háblame de ti.", tip: "No cuentes tu vida: di quién eres, qué sabes hacer y por qué te interesa el puesto. En 4 o 5 oraciones.", ejemplo: "I'm a customer-focused person with experience helping people solve problems…" },
  { en: "Why do you want to work here?", es: "¿Por qué quieres trabajar aquí?", tip: "Menciona algo real de la empresa y conéctalo con lo que tú quieres aprender o aportar.", ejemplo: "I want to grow in customer service, and your team is known for…" },
  { en: "How would you handle an angry customer?", es: "¿Cómo manejarías a un cliente molesto?", tip: "Escuchar, mostrar empatía, resolver y dar seguimiento. Di los pasos en orden y con calma.", ejemplo: "First, I would listen carefully and apologize for the inconvenience…" },
  { en: "Are you available to work rotating shifts?", es: "¿Puedes trabajar en turnos rotativos?", tip: "Sé sincero con tus horarios. Si tienes límites (estudios, hijos), dilo con claridad y propón opciones.", ejemplo: "Yes, I'm available. On weekdays I study until noon, so…" },
];

/**
 * Cifras verificadas el 20 dic 2026 (ver claude/Enlace_Bilingue_20dic.md):
 * CNZFE, cierre de 2025: 37,218 empleos en 114 empresas de contact center y BPO de zonas francas (+3.26 % frente a 2024).
 */
export const CNZFE_CC = { empleos: 37218, empresas: 114, crecimiento: 3.26 };
