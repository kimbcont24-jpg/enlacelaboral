/**
 * Puerta a la sección Enlace (25 dic 2026, pedido de Kim): si una página /empleos/… tiene su propia sección
 * (Salud → Enlace Salud), se ve ahí e invita a entrar. Una sección nueva se agrega aquí, en `puerta-seccion-reglas.ts`
 * y en `scripts/simbolos-secciones.mts`. Todo lo que dice `gana` tiene que existir en la página de la sección.
 */
import type { Landing } from "./empleos";

export type IdSeccion = "turismo" | "industria" | "salud" | "bilingue" | "tech" | "gestion-humana" | "primer-empleo" | "mandos-medios" | "directivos";
type Seccion = { nombre: string; pregunta: string; gana: string; en: string[] };

export const PUERTAS: Record<IdSeccion, Seccion> = {
  salud: { nombre: "Enlace Salud", pregunta: "¿Lo tuyo es la salud?", gana: "Filtra por hospital, laboratorio o farmacia y activa tu alerta gratis.", en: ["salud", "enfermera", "medico", "bioanalista", "farmacia"] },
  turismo: { nombre: "Enlace Turismo", pregunta: "¿Te ves trabajando en un hotel?", gana: "Filtra por zona turística y mira qué hoteles están buscando equipo.", en: ["hoteleria-y-turismo", "gastronomia-y-restaurantes", "camarero", "cocinero", "bartender", "camarista", "animador", "reservas-y-huespedes", "la-altagracia", "el-seibo", "samana"] },
  industria: { nombre: "Enlace Industria", pregunta: "¿Buscas en zonas francas o fábricas?", gana: "Filtra por parque industrial y mira qué plantas están buscando equipo.", en: ["produccion", "operario", "zonas-francas", "almacen", "montacargas", "calidad", "seguridad-industrial"] },
  tech: { nombre: "Enlace Tech", pregunta: "¿Trabajas en tecnología o quieres entrar?", gana: "Mira qué piden más las empresas y cómo empezar si no tienes experiencia.", en: ["tecnologia", "programador", "soporte-tecnico", "datos"] },
  "gestion-humana": { nombre: "Enlace Gestión Humana", pregunta: "¿Trabajas en Gestión Humana?", gana: "Hoy la vacante es para ti. Filtra por reclutamiento, nómina o desarrollo.", en: ["recursos-humanos", "reclutador", "nomina"] },
  bilingue: { nombre: "Enlace Bilingüe", pregunta: "¿Hablas inglés?", gana: "Mira cuánto inglés piden de verdad y practica las 4 preguntas de la entrevista.", en: ["empleos-bilingues", "call-center"] },
  "primer-empleo": { nombre: "Enlace Primer Empleo", pregunta: "¿Es tu primer empleo?", gana: "Descubre qué se te da bien y qué empresas dan la primera oportunidad.", en: ["sin-experiencia", "pasantia"] },
  "mandos-medios": { nombre: "Enlace Mandos Medios", pregunta: "¿Diriges un equipo o vas para allá?", gana: "Mira qué evalúan en la entrevista cuando buscan a alguien que lidere.", en: ["gerenciales", "supervision-y-coordinacion", "supervisor", "gerente"] },
  directivos: { nombre: "Enlace Directivos", pregunta: "¿Buscas un puesto de alta dirección?", gana: "Mira las claves para buscar empleo en este nivel y activa tu alerta gratis.", en: ["directivos"] },
};

/** Sección que le toca a la página. En «Enfermera en Santiago» manda el puesto. */
export function seccionDe(l: Landing): IdSeccion | null {
  if (l.tipo === "empresa") return null;
  const s = l.tipo === "combo" ? l.base.slug : l.slug;
  return (Object.keys(PUERTAS) as IdSeccion[]).find((id) => PUERTAS[id].en.includes(s)) ?? null;
}
