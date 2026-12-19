/**
 * Enlace Mandos Medios (/mandos-medios) y Enlace Directivos (/directivos) · 19 dic 2026.
 *
 * Usan el NIVEL DEL PUESTO de src/lib/clasificacion.ts (nivelDe), que sale del título:
 *  - Directivos: nivel «Directivo» (directores, VP, gerente general, country manager).
 *  - Mandos medios: niveles «Gerencial» (gerencia media: gerentes, subgerentes, jefes de departamento)
 *    y «Supervisión» (primera línea: supervisores, coordinadores, encargados, líderes).
 *    Queda fuera «jefe de partida» (es un cocinero de partida, no un mando).
 *
 * La misma regla vive en la base (public.vacante_colecciones → colecciones «mandos-medios» y «directivos»,
 * función privado.nivel_puesto, sql/2026-12-19-mandos-medios-directivos.sql) para que las alertas manden lo mismo
 * que se ve en la página. Si cambias los patrones de nivel en clasificacion.ts, regenera ese SQL con
 * `node scripts/generar-sql-niveles.mjs`.
 */
import { areaDe, nivelDe, normalizar } from "@/lib/clasificacion";

export type Escalon = "gerencia" | "supervision";
type VacanteL = { titulo: string; area?: string; experiencia?: string; tipo?: string };

const NO_MANDO = /jef[ea](\/a)? de partida/;

const nivelDeVacante = (v: VacanteL) => nivelDe({ titulo: v.titulo, experiencia: v.experiencia, tipo: v.tipo, area: areaDe(v.titulo, v.area ?? "") });

/** Escalón de mando medio, o null si la vacante no es de mando medio. */
export function escalonDe(v: VacanteL): Escalon | null {
  const n = nivelDeVacante(v);
  if (n === "Gerencial") return "gerencia";
  if (n === "Supervisión" && !NO_MANDO.test(normalizar(v.titulo))) return "supervision";
  return null;
}

export const esMandoMedio = (v: VacanteL) => escalonDe(v) !== null;
export const esDirectivo = (v: VacanteL) => nivelDeVacante(v) === "Directivo";

export const ESCALONES: { id: Escalon; nombre: string; corto: string; lidera: string; frase: string; ejemplos: string; color: string }[] = [
  {
    id: "supervision", nombre: "Supervisión y coordinación", corto: "Supervisión", lidera: "Lideras a quienes hacen el trabajo",
    frase: "Organizas turnos, das instrucciones claras, corriges a tiempo y respondes por los resultados del día.",
    ejemplos: "Supervisores, coordinadores, encargados, líderes de equipo", color: "#7c3aed",
  },
  {
    id: "gerencia", nombre: "Gerencia media", corto: "Gerencia", lidera: "Lideras a quienes lideran",
    frase: "Diriges un departamento, una sucursal o una unidad: eliges a tus supervisores, manejas el presupuesto y respondes por el mes, no solo por el día.",
    ejemplos: "Gerentes de área o sucursal, subgerentes, jefes de departamento", color: "#d97706",
  },
];

/** Lo que cambia en cada salto de liderazgo (modelo «Leadership Pipeline» de Charan, Drotter y Noel). */
export const SALTOS: { de: string; a: string; valoras: string; tiempo: string; habilidad: string }[] = [
  {
    de: "Hacer el trabajo", a: "Supervisar a quienes lo hacen",
    valoras: "Que el equipo logre el resultado, no lucirte tú.",
    tiempo: "Planificar, asignar, revisar y dar retroalimentación.",
    habilidad: "Delegar sin desaparecer y corregir sin humillar.",
  },
  {
    de: "Supervisar personas", a: "Gerenciar a supervisores",
    valoras: "Que tus supervisores crezcan y decidan bien sin ti.",
    tiempo: "Escoger y formar líderes, coordinar con otras áreas, cuidar el presupuesto.",
    habilidad: "Medir con indicadores y pensar en el mes, no en el turno.",
  },
  {
    de: "Gerenciar un área", a: "Dirigir la empresa o una gran unidad",
    valoras: "La estrategia y el negocio completo, por encima de tu área.",
    tiempo: "Decidir prioridades, representar a la empresa, formar a los gerentes.",
    habilidad: "Ver el largo plazo y equilibrar intereses que chocan.",
  },
];

/** Competencias que más se evalúan en una entrevista de mando medio, con la pregunta típica. */
export const COMPETENCIAS_MANDO: { t: string; d: string; p: string }[] = [
  { t: "Dar dirección", d: "Explicas qué se espera, para cuándo y cómo se mide.", p: "Cuéntame de una vez que tu equipo no entendía la meta. ¿Qué hiciste?" },
  { t: "Retroalimentar", d: "Reconoces lo bueno y corriges a tiempo, en privado y con hechos.", p: "Háblame de una conversación difícil con alguien de tu equipo." },
  { t: "Manejar conflictos", d: "Escuchas a las dos partes y buscas acuerdos que se cumplan.", p: "¿Cómo resolviste un choque entre dos personas a tu cargo?" },
  { t: "Organizar y priorizar", d: "Turnos, cargas de trabajo y urgencias sin perder el control.", p: "Faltan dos personas y el pedido sale hoy. ¿Cómo lo organizas?" },
  { t: "Resultados con números", d: "Conoces tus indicadores y sabes qué moviste tú.", p: "¿Qué indicador mejoraste y cuánto? ¿Qué cambiaste para lograrlo?" },
  { t: "Desarrollar a tu gente", d: "Formas a quien viene detrás y te alegras cuando crece.", p: "¿A quién preparaste para un puesto más alto? ¿Cómo lo hiciste?" },
];

/** Lo que cambia al buscar empleo en el nivel directivo. */
export const CLAVES_DIRECTIVO: { t: string; d: string }[] = [
  { t: "Tu historia en tres logros", d: "Elige tres resultados de negocio con números (ventas, costos, equipo, expansión) y cuéntalos en una frase cada uno. Es lo que recuerdan de ti." },
  { t: "Discreción, siempre", d: "Muchas búsquedas directivas son confidenciales. Aquí la empresa está verificada aunque no diga su nombre; tú también puedes aplicar con calma y sin anunciarlo." },
  { t: "Tu red trabaja por ti", d: "Buena parte de estas posiciones se mueven por recomendación. Mantén tu perfil de LinkedIn al día y deja que tus antiguos jefes y colegas sepan qué buscas." },
  { t: "Negocia el paquete completo", d: "Salario, bono, vehículo, seguro, plan de retiro, días libres. Compara ofertas con números reales antes de decir que sí." },
];

/** Puestos para la cinta de cada sección. */
export const PUESTOS_MANDO = ["Supervisor/a de turno", "Coordinador/a de operaciones", "Gerente de sucursal", "Jefe/a de almacén", "Encargado/a de tienda", "Gerente de restaurante", "Supervisor/a de call center", "Coordinador/a de Gestión Humana", "Gerente de ventas", "Supervisor/a de producción", "Jefe/a de mantenimiento", "Líder de equipo"];
export const PUESTOS_DIRECTIVO = ["Director/a general", "Gerente general", "Vicepresidente/a", "Director/a de operaciones", "Director/a financiero/a", "Director/a de Gestión Humana", "Director/a comercial", "Country manager", "Director/a de tecnología", "Director/a de alimentos y bebidas"];
