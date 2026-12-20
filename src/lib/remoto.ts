/**
 * Enlace Remoto (/remoto) · 20 dic 2026.
 * Vacantes para trabajar desde casa (modalidad «Remoto» o provincia «Remoto desde RD») y vacantes híbridas.
 * La colección «remoto» de las alertas usa la misma regla de 100 % remoto (public.vacante_colecciones).
 */
import { normalizar } from "@/lib/clasificacion";

type VacanteR = { titulo: string; modalidad: string; provincia: string; descripcion?: string; requisitos?: string[]; empresa?: string };

export type TipoRemoto = "remoto" | "hibrido";
export const esRemoto = (v: VacanteR) => v.modalidad === "Remoto" || v.provincia === "Remoto desde RD";
export const esHibrido = (v: VacanteR) => !esRemoto(v) && v.modalidad === "Híbrido";
export const esRemotoOHibrido = (v: VacanteR) => esRemoto(v) || esHibrido(v);
export const tipoRemoto = (v: VacanteR): TipoRemoto => (esRemoto(v) ? "remoto" : "hibrido");

/** Empresas de afuera (Estados Unidos, Europa…) que contratan desde RD. */
const AFUERA = /estados unidos|ee\.? ?uu|\busa\b|\bus-based\b|u\.s\.|international|internacional|global|clientes en el exterior|empresas extranjeras|canada|europa|espana/;
export const esDeAfuera = (v: VacanteR) => AFUERA.test(normalizar([v.titulo, v.empresa, v.descripcion, ...(v.requisitos ?? [])].join(" ")));

/** Señales de que una oferta «desde casa» puede ser estafa. Las tarjetas se voltean para ver qué hacer. */
export const BANDERAS: { t: string; por: string; haz: string }[] = [
  { t: "Te piden pagar para empezar", por: "Una empresa seria no cobra por entrevistas, «capacitación», «kit de trabajo» ni registro.", haz: "Si te piden dinero antes del primer pago, no sigas." },
  { t: "Sueldo demasiado alto por casi nada", por: "«Gana US$2,000 a la semana desde tu celular, sin experiencia» es el anzuelo más común.", haz: "Compara con vacantes parecidas. Si no cuadra, desconfía." },
  { t: "Todo es por WhatsApp o Telegram", por: "Sin nombre de empresa, sin página, sin correo con dominio propio y sin entrevista de verdad.", haz: "Pide el nombre legal de la empresa y búscala." },
  { t: "Te piden la cédula o tu cuenta de banco muy temprano", por: "Esos datos se piden al firmar el contrato, no en el primer mensaje.", haz: "No mandes fotos de documentos hasta tener una oferta por escrito." },
  { t: "Tienes que reclutar a otras personas", por: "Si ganas por meter gente y no por un trabajo, es una pirámide, no un empleo.", haz: "Pregunta qué harás cada día y cómo te pagan." },
  { t: "Te apuran para que decidas hoy", por: "La prisa es para que no averigües. Un proceso real te da tiempo.", haz: "Tómate un día y revisa la oferta con calma." },
];

/** Ciudades para el reloj de husos horarios (RD está siempre en UTC-4, sin cambio de horario). */
export const CIUDADES: { nombre: string; zona: string; nota: string }[] = [
  { nombre: "Nueva York", zona: "America/New_York", nota: "Muchas empresas de EE. UU. usan esta hora." },
  { nombre: "Los Ángeles", zona: "America/Los_Angeles", nota: "Costa oeste de EE. UU." },
  { nombre: "Bogotá", zona: "America/Bogota", nota: "Muchos equipos de Latinoamérica." },
  { nombre: "Madrid", zona: "Europe/Madrid", nota: "Empresas de España y Europa." },
];
