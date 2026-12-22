/**
 * Enlace Gestión Humana (/gestion-humana) · 22 dic 2026.
 * Vacantes para quien trabaja en Gestión Humana: generalistas, reclutamiento, nómina y compensación,
 * capacitación y cultura, y relaciones laborales.
 *
 * Qué entra: el área «Recursos Humanos» (la misma que usan las alertas por correo) y, de las demás áreas, los puestos
 * que lo dicen con todas sus letras («Administrativo de Capital Humano», «HR Generalist», «Analista Legal de Relaciones
 * Laborales»). Del área se quedan fuera los puestos de otra cosa: contabilidad con nómina y ventas de capacitación.
 */
import { nivelDe, normalizar } from "@/lib/clasificacion";
import { diaRD, esDeLinkedIn, propiasPrimero, type Vacante } from "@/lib/vacantes";

type VacanteGH = { titulo: string; area?: string; descripcion?: string; requisitos?: string[]; experiencia?: string; tipo?: string };

const AREA = "Recursos Humanos";
const PUESTO_GH = /recursos humanos|gestion humana|(talento|capital) humano|\brr\.? ?hh\b|\brrhh\b|\bhr\b|human resources|\bpeople\b|reclutador|reclutamiento|recruiter|talent acquisition|relaciones laborales/;
const NO_GH = /contabilidad|contador|\bventas?\b|comercial/;
/** La bienvenida al personal nuevo sí es Gestión Humana; el «onboarding» de clientes de un software, no. */
const BIENVENIDA = /onboarding|induccion/;
const AL_PERSONAL = /nuev[oa]s? (colaborador|ingreso|emplead)|gestion humana|recursos humanos/;

const textoDe = (v: VacanteGH) => normalizar([v.titulo, v.descripcion ?? "", ...(v.requisitos ?? [])].join(" "));

export function esGestionHumana(v: VacanteGH): boolean {
  const ti = normalizar(v.titulo);
  if (PUESTO_GH.test(ti)) return true;
  if (v.area === AREA) return !NO_GH.test(ti);
  return BIENVENIDA.test(ti) && AL_PERSONAL.test(textoDe(v));
}

// ── Las pestañas del expediente ─────────────────────────────────────────────────────────────────

export type RamaGH = "general" | "reclutamiento" | "nomina" | "desarrollo" | "laborales";

/** En el orden en que se decide (gana la primera); `general` es lo que no dice una rama. */
const REGLAS_RAMA: [RamaGH, RegExp][] = [
  ["laborales", /relaciones laborales/],
  ["reclutamiento", /reclut|seleccion|recruit|talent acquisition|(adquisicion|atraccion|captacion) (del? )?talentos?/],
  ["nomina", /nomina|payroll|compensaci|beneficios|registro y control|administracion de (personal|personas)/],
  ["desarrollo", /capacitaci|aprendizaje|formacion|desarrollo|entrenamiento|trainer|learning|cultura|clima|bienestar|onboarding|induccion|organizacional/],
];

export const RAMAS_GH: { id: RamaGH; nombre: string }[] = [
  { id: "general", nombre: "Generalista" },
  { id: "reclutamiento", nombre: "Reclutamiento" },
  { id: "nomina", nombre: "Nómina y compensación" },
  { id: "desarrollo", nombre: "Capacitación y cultura" },
  { id: "laborales", nombre: "Relaciones laborales" },
];

export function ramaDe(v: VacanteGH): RamaGH {
  const ti = normalizar(v.titulo);
  return REGLAS_RAMA.find(([, re]) => re.test(ti))?.[0] ?? "general";
}

// ── Nivel ───────────────────────────────────────────────────────────────────────────────────────

export type EscalonGH = "pasantia" | "asistente" | "analista" | "coordinacion" | "gerencia";

export const ESCALONES_GH: { id: EscalonGH; nombre: string }[] = [
  { id: "pasantia", nombre: "Pasantías" },
  { id: "asistente", nombre: "Auxiliar y asistente" },
  { id: "analista", nombre: "Analista, generalista y especialista" },
  { id: "coordinacion", nombre: "Coordinación y supervisión" },
  { id: "gerencia", nombre: "Gerencia y dirección" },
];

export function escalonDe(v: VacanteGH): EscalonGH {
  switch (nivelDe(v)) {
    case "Pasantía": return "pasantia";
    case "Asistencial": return "asistente";
    case "Supervisión": return "coordinacion";
    case "Gerencial": case "Directivo": return "gerencia";
    default: return "analista";
  }
}

// ── Lugar ───────────────────────────────────────────────────────────────────────────────────────

/** Distrito Nacional y provincia Santo Domingo juntos, como se busca de verdad. */
export const GRAN_SD = "Gran Santo Domingo";
export const enLugar = (provincia: string, lugar: string) =>
  lugar === GRAN_SD ? provincia === "Santo Domingo" || provincia === "Distrito Nacional" : provincia === lugar;

// ── Lo que piden (el texto con resaltador) ──────────────────────────────────────────────────────

/** Cada tema se busca en el título, la descripción y los requisitos. `chip` completa la frase «Piden …». */
export const PIDEN = [
  { id: "psicologia", chip: "Psicología", re: /psicolog/ },
  { id: "administracion", chip: "Administración", re: /administracion de empresas|(?<!\bla )administracion(,| o\b| u\b| y (afines|recursos|psicolog)|\.|;|\)|$)/ },
  { id: "reclutamiento", chip: "reclutamiento", re: /reclut|seleccion de (personal|talento)|talent acquisition|(captacion|adquisicion|atraccion) (del? )?talentos?/ },
  { id: "capacitacion", chip: "capacitación", re: /capacitaci|adiestramiento|entrenamiento|plan(es)? de formacion|formacion (del? )?(personal|equipo|colaborador)/ },
  { id: "nomina", chip: "nómina", re: /nomina/ },
  { id: "excel", chip: "Excel", re: /\bexcel\b/ },
  { id: "codigo", chip: "leyes laborales", re: /(legislacion|leyes|normativas?|normas|derecho|marco legal|codigo) (dominican[oa] )?(laboral|de trabajo)|legislacion laboral|ley 16-92/ },
  { id: "tss", chip: "TSS y seguridad social", re: /\btss\b|seguridad social|\bsuir/ },
  { id: "indicadores", chip: "indicadores", re: /indicador|\bkpis?\b|\bmetricas|people analytics|power ?bi/ },
  { id: "ingles", chip: "inglés", re: /\bingles\b|\benglish\b|bilingue/ },
] as const satisfies readonly { id: string; chip: string; re: RegExp }[];

export type TemaGH = (typeof PIDEN)[number]["id"];
export const temasDe = (v: VacanteGH): TemaGH[] => { const t = textoDe(v); return PIDEN.filter((p) => p.re.test(t)).map((p) => p.id); };

// ── La fila que viaja a la página ───────────────────────────────────────────────────────────────

/** Solo lo que la página muestra o filtra. Sin descripciones: la lista completa pesa poco y sale con el primer pintado. */
export type FilaGH = Pick<Vacante, "id" | "titulo" | "empresa" | "provincia" | "salario" | "creado" | "fuente" | "fuenteUrl" | "aplicar"> & {
  rama: RamaGH; escalon: EscalonGH; pide: TemaGH[]; analista: boolean; consultora: boolean; reclutador: boolean;
  /** «Sin experiencia», «1-3 años», «3+ años» o vacío si la vacante no lo dice. */
  experiencia: string;
};

export function filasGH(todas: Vacante[]): FilaGH[] {
  const mias = todas.filter(esGestionHumana).sort((a, b) => b.creado.localeCompare(a.creado));
  return mias.map((v) => {
    const li = esDeLinkedIn(v);
    return {
      id: v.id, titulo: v.titulo, empresa: v.empresa, provincia: v.provincia, salario: v.salario, creado: v.creado,
      // De la fuente solo hace falta saber si es de LinkedIn (para el sello y el orden) o si la puso la empresa.
      fuente: li ? "LinkedIn" : v.fuente === "Publicada por la empresa" ? v.fuente : "", fuenteUrl: "", aplicar: "",
      rama: ramaDe(v), escalon: escalonDe(v), pide: temasDe(v), analista: /analista/.test(normalizar(v.titulo)),
      consultora: !!v.recluta, reclutador: !!v.reclutador, experiencia: v.experiencia === "No indica" ? "" : v.experiencia,
    };
  });
}

export type FiltroGH = { rama?: RamaGH; nivel?: EscalonGH; lugar?: string; pide?: TemaGH; analista?: boolean; sueldo?: boolean };

/** Las más nuevas primero y, como en todo el sitio, ninguna de LinkedIn entre las seis primeras. */
export function filtrarGH(filas: FilaGH[], f: FiltroGH, texto = ""): FilaGH[] {
  const q = normalizar(texto.trim());
  return propiasPrimero(filas.filter((v) =>
    (!f.rama || v.rama === f.rama) && (!f.nivel || v.escalon === f.nivel) && (!f.lugar || enLugar(v.provincia, f.lugar))
    && (!f.pide || v.pide.includes(f.pide)) && (!f.analista || v.analista) && (!f.sueldo || !!v.salario)
    && (!q || normalizar(`${v.titulo} ${v.empresa}`).includes(q))));
}

/** «Hoy», «Ayer» o «Hace 5 días», con el día calendario de RD. */
export function cuandoGH(creado: string, ahora: number): string {
  const dia = diaRD(creado);
  if (dia === diaRD(ahora)) return "Hoy";
  if (dia === diaRD(ahora - 864e5)) return "Ayer";
  const dias = Math.round((Date.parse(diaRD(ahora)) - Date.parse(dia)) / 864e5);
  return `Hace ${dias}\u00a0días`; // el número y «días» no se separan: en el celular va en dos renglones
}

// ── Bingo ───────────────────────────────────────────────────────────────────────────────────────

/** Cosas que pasan en cualquier departamento de Gestión Humana. Las nueve primeras son el cartón con que abre la página. */
export const BINGO: string[] = [
  "«¿Ya depositaron?»",
  "Confirmó la entrevista y no llegó",
  "«Te mando el CV de un primo»",
  "Licencia médica un lunes",
  "«Lo necesito para ayer»",
  "La nómina no cuadra por un peso",
  "«¿Me haces una carta de trabajo?»",
  "El gerente no ha visto la terna",
  "«¿Cuánto me toca si me voy?»",
  "CV sin número de teléfono",
  "Bizcocho para los cumpleaños del mes",
  "«Eso es un minutico»",
  "Se perdió un carnet",
  "Falta un papel en el expediente",
  "Nuevo ingreso sin computadora",
  "«¿Ese feriado lo pagan doble?»",
  "Todos quieren vacaciones la misma semana",
  "«¿Cuándo dan la bonificación?»",
];

export const LINEAS_BINGO: readonly (readonly number[])[] = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
