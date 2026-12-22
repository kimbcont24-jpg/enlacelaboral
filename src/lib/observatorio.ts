import { revisarVacante } from "@/lib/inclusion";
import { CANASTA, MINIMO_GRANDE, aObservaciones, norm, salarioDelTexto, type Fila } from "@/lib/radar-salarial";
import { puestoDe, PUESTOS } from "@/lib/puestos";
import { empresaDe, leerMeta } from "@/lib/vacantes";

/**
 * Observatorio Laboral Enlace: lo que dicen las vacantes publicadas cada mes en República Dominicana.
 * Lo general es público y gratis. El detalle (por puesto y provincia, rangos, tendencia) es el informe para empresas.
 * Fuente única: vacantes publicadas en Enlace Laboral. No es una encuesta: siempre se dice cuántas vacantes hay detrás.
 */

/** Primer mes con datos suficientes. */
export const PRIMER_MES = "2026-11";
/** Debajo de esto no se calcula sueldo típico de un área. */
export const MIN_SUELDO_AREA = 5;

const ZONA = "America/Santo_Domingo";

export function mesActual(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit" }).slice(0, 7);
}

/** Meses disponibles, del más reciente al más viejo: ["2026-12", "2026-11"]. */
export function mesesObservatorio(): string[] {
  const out: string[] = [];
  let [y, m] = mesActual().split("-").map(Number) as [number, number];
  const [y0, m0] = PRIMER_MES.split("-").map(Number) as [number, number];
  while (y > y0 || (y === y0 && m >= m0)) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    m--; if (m === 0) { m = 12; y--; }
  }
  return out;
}

/**
 * El mes que se muestra por defecto (en /observatorio y en el inicio): del 1 al 7, el que acaba de cerrar,
 * porque el nuevo apenas tiene datos.
 */
export function mesPortada(): string {
  const meses = mesesObservatorio();
  const dia = Number(new Date().toLocaleDateString("en-CA", { timeZone: ZONA }).slice(8, 10));
  return dia <= 7 && meses[1] ? meses[1] : meses[0]!;
}

export const esMesValido = (mes: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(mes) && mesesObservatorio().includes(mes);

export function nombreMes(mes: string, conAnio = true): string {
  const [y, m] = mes.split("-").map(Number) as [number, number];
  const t = new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("es-DO", { month: "long", ...(conAnio ? { year: "numeric" } : {}), timeZone: "UTC" });
  return t.replace(" de ", " ");
}

/** Inicio y fin del mes en hora RD, como ISO (UTC). */
export function rangoMes(mes: string): { desde: string; hasta: string } {
  const [y, m] = mes.split("-").map(Number) as [number, number];
  // RD es UTC-4 todo el año.
  return { desde: new Date(Date.UTC(y, m - 1, 1, 4)).toISOString(), hasta: new Date(Date.UTC(y, m, 1, 4)).toISOString() };
}

export type FilaObs = Fila & { modalidad: string; etiquetas: string[] | null; requisitos?: string[] | null };

export type Conteo = { t: string; n: number; pct: number; slug?: string };
export type AreaSueldo = { area: string; vacantes: number; conSalario: number; mediana: number | null; p25: number | null; p75: number | null };
/** Una provincia en el mapa. El sueldo por provincia no viaja aquí: es parte del informe para empresas. */
export type ProvinciaObs = { t: string; n: number; pct: number; pctSalario: number; puesto: string | null; nPuesto: number };
export type Escalon = { t: string; n: number; mediana: number };
export type Publico = "candidato" | "empresa" | "prensa";

export type Observatorio = {
  mes: string;
  enCurso: boolean;
  actualizado: string;
  total: number;
  empresas: number;
  conSalario: number;
  pctSalario: number;
  pctEmpresa: number;
  mediana: number | null;
  p25: number | null;
  p75: number | null;
  puestos: Conteo[];
  /** Cuántas familias de puesto más hay detrás de las que se muestran. */
  puestosMas: number;
  provincias: Conteo[];
  mapa: ProvinciaObs[];
  remoto: number;
  areas: AreaSueldo[];
  modalidad: Conteo[];
  experiencia: Conteo[];
  jornada: Conteo[];
  /** Vacantes publicadas cada día del mes (posición 0 = día 1). */
  dias: number[];
  /** Sueldos publicados frente a la canasta familiar y el salario mínimo. Solo con 10 salarios o más. */
  alcance: { n: number; bajoCanasta: number; enMinimo: number; canasta: number; minimo: number; cubre: number } | null;
  /** Sueldo típico según la experiencia que piden (5 salarios o más por escalón). */
  escalera: Escalon[];
  saberHacer: Conteo[];
  saberSer: Conteo[];
  condiciones: Conteo[];
  beneficios: Conteo[];
  /** Qué dice el aviso: % que lista requisitos, % que menciona algún beneficio, % que dice el sueldo, % con frases que excluyen. */
  aviso: { piden: number; ofrecen: number; sueldo: number; excluyen: number; nExcluyen: number };
  /** Sueldo típico de las vacantes que piden inglés frente a las que no (8 salarios o más en cada grupo). */
  ingles: { pct: number; con: { n: number; mediana: number }; sin: { n: number; mediana: number } } | null;
  anterior: { mes: string; total: number; pctSalario: number; mediana?: number | null; empresas?: number } | null;
  hallazgos: string[];
  lecturas: Record<Publico, string[]>;
};

/** En la página pública salen los primeros; la lista completa es parte del informe. */
export const TOPE_PUESTOS = 8;

function percentil(orden: number[], p: number): number {
  const i = (orden.length - 1) * p;
  const a = Math.floor(i), b = Math.ceil(i);
  return orden[a]! + (orden[b]! - orden[a]!) * (i - a);
}
const redondear = (n: number) => Math.round(n / 500) * 500;

function contar(filas: FilaObs[], f: (r: FilaObs) => string | null | undefined, total: number, tope = 10): Conteo[] {
  const m = new Map<string, number>();
  for (const r of filas) { const k = f(r)?.trim(); if (k) m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m].map(([t, n]) => ({ t, n, pct: total ? Math.round((n / total) * 1000) / 10 : 0 })).sort((a, b) => b.n - a.n).slice(0, tope);
}

const pesos = (n: number) => `RD$${Math.round(n).toLocaleString("es-DO")}`;

// ── Lo que dicen los avisos (texto sin tildes y en minúsculas) ──────────────
type Regla = [string, RegExp];

/** Saber hacer: conocimientos y herramientas. */
const SABER_HACER: Regla[] = [
  ["Inglés", /ingles|english|bilingue/],
  ["Excel", /excel/],
  ["Paquete de oficina (Office)", /office|\bword\b|power ?point/],
  ["Servicio al cliente", /servicio al cliente|atencion al cliente|customer service/],
  ["Ventas y negociación", /\bventas?\b|negociacion/],
  ["Contabilidad", /contab|cuentas por|conciliacion/],
  ["Manejo de caja", /\bcaja\b|cuadre|manejo de efectivo/],
  ["Inventario y almacén", /inventario|almacen/],
  ["Sistemas de gestión (SAP, ERP)", /\bsap\b|\berp\b|odoo|quickbooks/],
  ["Análisis de datos (Power BI, SQL)", /power ?bi|\bsql\b|analisis de datos|python|tableau/],
  ["Inteligencia artificial", /inteligencia artificial|\bia\b|chatgpt|machine learning/],
  ["Redes sociales y marketing digital", /redes sociales|marketing digital|community/],
];

/** Saber ser: habilidades humanas. */
const SABER_SER: Regla[] = [
  ["Trabajo en equipo", /trabajo en equipo|trabajar en equipo|equipo de trabajo|teamwork/],
  ["Comunicación", /comunicacion|comunicativ/],
  ["Responsabilidad", /\bresponsable\b(?! de)|responsabilidad\b(?! de)/],
  ["Liderazgo", /liderazgo|\blider\b/],
  ["Proactividad e iniciativa", /proactiv|iniciativa/],
  ["Organización y planificación", /organizad[oa]|capacidad de organizacion|planificacion|manejo del tiempo|gestion del tiempo/],
  ["Atención al detalle", /atencion al detalle|detallista|minucios/],
  ["Trabajo bajo presión", /bajo presion/],
  ["Orientación a resultados", /orienta\w* a (los )?(resultados|metas|logro)|cumplimiento de metas/],
  ["Puntualidad", /puntual/],
  ["Buen trato y empatía", /interpersonal|buen trato|amabilidad|amable|empatia/],
  ["Adaptabilidad y ganas de aprender", /adaptab|flexibilidad|ganas de aprender|deseos? de (aprender|superacion|crecer)/],
  ["Resolución de problemas", /resolucion de (problemas|conflictos)|solucion de problemas|pensamiento (critico|analitico)|capacidad analitica/],
  ["Honestidad y ética", /honest|\betica\b|integridad|discrecion|confidencial/],
  ["Dinamismo", /dinamic/],
];

/** Condiciones: formación y disponibilidad. */
const CONDICIONES: Regla[] = [
  ["Estudios universitarios", /universitari|licenciad|grado (en|universitario)|estudiante de|titulacion/],
  ["Bachiller", /bachill|secundaria/],
  ["Formación técnica", /tecnico (en|superior|profesional)|infotep/],
  ["Disponibilidad de horario", /disponibilidad|horarios? rotativ|fines de semana|turnos/],
  ["Licencia de conducir", /licencia/],
  ["Vehículo o motor propio", /vehiculo propio|motor propio|motocicleta propia|transporte propio/],
  ["Vivir en una zona específica", /residir|resident|vivir (en|cerca)|que viva/],
];

/** Lo que el aviso ofrece además del sueldo. */
const BENEFICIOS: Regla[] = [
  ["Crecimiento y capacitación", /crecimiento|desarrollo profesional|capacitacion|plan de carrera|entrenamiento/],
  ["Bonos, incentivos o comisiones", /\bbonos?\b|bonificacion|incentivo|comision/],
  ["Seguro médico", /seguro (medico|de salud|complementario)|\bars\b/],
  ["Transporte", /transporte(?! propio)/],
  ["Almuerzo o alimentación", /almuerzo|alimentacion|subsidio de comida|comida/],
  ["Beneficios de ley", /beneficios de ley|prestaciones|doble sueldo|regalia/],
  ["Estabilidad", /estabilidad|contrato (fijo|indefinido)/],
  ["Buen ambiente", /ambiente (laboral|de trabajo)|buen ambiente/],
  ["Horario flexible", /horario flexible|flexibilidad de horario/],
];

const ORDEN_EXPERIENCIA = ["Sin experiencia", "1-3 años", "3+ años"];
const MIN_ESCALON = 5;
const MIN_INGLES = 8;

const mediana = (xs: number[]) => redondear(percentil([...xs].sort((a, b) => a - b), 0.5));
const pct1 = (n: number, total: number) => (total ? Math.round((n / total) * 1000) / 10 : 0);

function contarReglas(textos: string[], reglas: Regla[], tope: number): Conteo[] {
  const total = textos.length;
  return reglas
    .map(([t, re]) => { let n = 0; for (const x of textos) if (re.test(x)) n++; return { t, n, pct: pct1(n, total) }; })
    .filter((c) => c.n >= 3)
    .sort((a, b) => b.n - a.n)
    .slice(0, tope);
}

export function calcularObservatorio(mes: string, filas: FilaObs[], anterior: Observatorio["anterior"]): Observatorio {
  const total = filas.length;
  const tieneSalario = (f: FilaObs) => Number(f.salario_min) > 0 || !!salarioDelTexto(f.descripcion);
  const conSal = filas.filter(tieneSalario);
  const obs = aObservaciones(filas);
  const valores = obs.map((o) => o.valor).sort((a, b) => a - b);
  const empresasSet = new Set<string>();
  let conEmpresa = 0;
  for (const f of filas) {
    const e = empresaDe(leerMeta(f.etiquetas).meta["empresa"]);
    if (e !== "Empresa no indicada") { conEmpresa++; empresasSet.add(e.toLowerCase()); }
  }

  const porArea = new Map<string, FilaObs[]>();
  for (const f of filas) { const l = porArea.get(f.area); if (l) l.push(f); else porArea.set(f.area, [f]); }
  const areas: AreaSueldo[] = [...porArea].map(([area, l]) => {
    const o = obs.filter((x) => x.area === area).map((x) => x.valor).sort((a, b) => a - b);
    const ok = o.length >= MIN_SUELDO_AREA;
    return { area, vacantes: l.length, conSalario: o.length, mediana: ok ? redondear(percentil(o, 0.5)) : null, p25: o.length >= 10 ? redondear(percentil(o, 0.25)) : null, p75: o.length >= 10 ? redondear(percentil(o, 0.75)) : null };
  }).filter((a) => a.area).sort((a, b) => b.vacantes - a.vacantes);

  const todosPuestos = contar(filas, (f) => puestoDe(f.titulo)?.slug ?? null, total, 99);
  const puestos = todosPuestos.slice(0, TOPE_PUESTOS);
  const provincias = contar(filas, (f) => f.provincia, total, 12);
  const modalidad = contar(filas, (f) => f.modalidad, total, 5);
  const experiencia = contar(filas, (f) => f.experiencia, total, 5);
  const jornada = contar(filas, (f) => f.tipo, total, 5);
  const pctSalario = total ? Math.round((conSal.length / total) * 100) : 0;
  const med = valores.length >= 10 ? redondear(percentil(valores, 0.5)) : null;
  const enCurso = mes === mesActual();

  // Mapa: todas las provincias con su puesto más pedido y cuántas dicen el sueldo.
  const porProv = new Map<string, FilaObs[]>();
  for (const f of filas) { const k = f.provincia?.trim(); if (!k) continue; const l = porProv.get(k); if (l) l.push(f); else porProv.set(k, [f]); }
  const mapa: ProvinciaObs[] = [...porProv].filter(([t]) => !/remoto/i.test(t)).map(([t, l]) => {
    const top = contar(l, (f) => puestoDe(f.titulo)?.slug ?? null, l.length, 1)[0];
    return { t, n: l.length, pct: pct1(l.length, total), pctSalario: Math.round((l.filter(tieneSalario).length / l.length) * 100), puesto: top && top.n >= 3 ? top.t : null, nPuesto: top && top.n >= 3 ? top.n : 0 };
  }).sort((a, b) => b.n - a.n);
  const remoto = filas.filter((f) => /remoto/i.test(f.provincia ?? "") || f.modalidad === "Remoto").length;

  // Pulso: vacantes por día (hora de RD, UTC-4).
  const [y, m] = mes.split("-").map(Number) as [number, number];
  const diasMes = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const hoyRD = new Date(Date.now() - 4 * 3600e3);
  const hasta = enCurso ? Math.min(diasMes, hoyRD.getUTCDate()) : diasMes;
  const dias = Array.from({ length: hasta }, () => 0);
  for (const f of filas) { const d = new Date(new Date(f.created_at).getTime() - 4 * 3600e3).getUTCDate(); if (d >= 1 && d <= hasta) dias[d - 1]!++; }

  // ¿Alcanza? Sueldos publicados frente a la canasta familiar y al salario mínimo de una empresa grande.
  const alcance = valores.length >= 10 && med
    ? { n: valores.length, bajoCanasta: Math.round((valores.filter((v) => v < CANASTA.nacional).length / valores.length) * 100), enMinimo: Math.round((valores.filter((v) => v <= MINIMO_GRANDE).length / valores.length) * 100), canasta: CANASTA.nacional, minimo: MINIMO_GRANDE, cubre: Math.round((med / CANASTA.nacional) * 100) }
    : null;

  // Escalera: cuánto sube el sueldo típico con la experiencia que piden.
  const escalera: Escalon[] = ORDEN_EXPERIENCIA.map((t) => { const xs = obs.filter((o) => o.experiencia === t).map((o) => o.valor); return xs.length >= MIN_ESCALON ? { t, n: xs.length, mediana: mediana(xs) } : null; }).filter((e): e is Escalon => !!e);

  // Lo que piden y lo que ofrecen, leído del aviso (descripción + requisitos).
  const textoDe = new Map<string, string>();
  for (const f of filas) textoDe.set(f.id, norm(`${f.descripcion ?? ""}\n${(f.requisitos ?? []).join("\n")}`));
  const textos = [...textoDe.values()];
  const saberHacer = contarReglas(textos, SABER_HACER, 8);
  const saberSer = contarReglas(textos, SABER_SER, 8);
  const condiciones = contarReglas(textos, CONDICIONES, 6);
  const beneficios = contarReglas(textos, BENEFICIOS, 6);
  const piden = filas.filter((f) => (f.requisitos ?? []).length > 0).length;
  const ofrecen = textos.filter((x) => BENEFICIOS.some(([, re]) => re.test(x))).length;
  const nExcluyen = filas.filter((f) => revisarVacante({ titulo: f.titulo, descripcion: f.descripcion ?? "", requisitos: f.requisitos ?? [] }).length > 0).length;
  const aviso = { piden: Math.round((piden / (total || 1)) * 100), ofrecen: Math.round((ofrecen / (total || 1)) * 100), sueldo: pctSalario, excluyen: pct1(nExcluyen, total), nExcluyen };

  const RE_INGLES = SABER_HACER[0]![1];
  const conIng = obs.filter((o) => RE_INGLES.test(textoDe.get(o.id) ?? "")).map((o) => o.valor);
  const sinIng = obs.filter((o) => !RE_INGLES.test(textoDe.get(o.id) ?? "")).map((o) => o.valor);
  const ingles = conIng.length >= MIN_INGLES && sinIng.length >= MIN_INGLES
    ? { pct: Math.round((textos.filter((x) => RE_INGLES.test(x)).length / (total || 1)) * 100), con: { n: conIng.length, mediana: mediana(conIng) }, sin: { n: sinIng.length, mediana: mediana(sinIng) } }
    : null;

  const datos: Observatorio = {
    mes, enCurso, actualizado: new Date().toISOString(), total, empresas: empresasSet.size, conSalario: conSal.length, pctSalario,
    pctEmpresa: total ? Math.round((conEmpresa / total) * 100) : 0,
    mediana: med, p25: valores.length >= 10 ? redondear(percentil(valores, 0.25)) : null, p75: valores.length >= 10 ? redondear(percentil(valores, 0.75)) : null,
    puestos, puestosMas: Math.max(0, todosPuestos.length - puestos.length), provincias, mapa, remoto, areas, modalidad, experiencia, jornada,
    dias, alcance, escalera, saberHacer, saberSer, condiciones, beneficios, aviso, ingles,
    anterior, hallazgos: [], lecturas: { candidato: [], empresa: [], prensa: [] },
  };
  datos.hallazgos = hallazgos(datos);
  datos.lecturas = lecturas(datos, filas);
  return datos;
}

const corta = (t: string) => t.replace(/\s*\(.*?\)/, "");

/** La misma información leída para tres públicos. Solo frases que los datos sostienen. */
function lecturas(d: Observatorio, filas: FilaObs[]): Record<Publico, string[]> {
  const c: string[] = [], e: string[] = [], p: string[] = [];
  if (!d.total) return { candidato: c, empresa: e, prensa: p };
  const de10 = Math.max(1, Math.round(d.pctSalario / 10));
  const top = d.puestos[0];
  const fuera = d.provincias.find((x) => x.t !== "Distrito Nacional" && x.t !== "Santo Domingo" && !/remoto/i.test(x.t));
  const gran = Math.round(d.provincias.filter((x) => x.t === "Distrito Nacional" || x.t === "Santo Domingo").reduce((s, x) => s + x.pct, 0));

  // Quien busca empleo
  if (top) c.push(`Donde hay más puertas abiertas: ${NOMBRE_PUESTO[top.t] ?? top.t}, con ${top.n.toLocaleString("es-DO")} vacantes en el mes.`);
  const sinExpArea = [...new Set(filas.map((f) => f.area))].map((a) => { const l = filas.filter((f) => f.area === a); return { a, n: l.filter((f) => f.experiencia === "Sin experiencia").length }; }).sort((x, y) => y.n - x.n)[0];
  if (sinExpArea && sinExpArea.n >= 5) c.push(`Si es tu primer empleo, mira primero ${sinExpArea.a}: es el área con más vacantes que aceptan personas sin experiencia (${sinExpArea.n}).`);
  if (d.saberSer[0]) c.push(`La habilidad humana más pedida es «${d.saberSer[0].t.toLowerCase()}» (${Math.round(d.saberSer[0].pct)}% de los avisos). Ponla en tu CV con un ejemplo real, no solo la palabra.`);
  if (d.saberHacer[0]) c.push(`Lo técnico que más se repite: ${d.saberHacer.slice(0, 3).map((x) => x.t).join(", ")}. Si te falta uno, es el curso que más te rinde ahora.`);
  if (d.ingles && d.ingles.con.mediana > d.ingles.sin.mediana) c.push(`Las vacantes que piden inglés publican un sueldo típico de ${pesos(d.ingles.con.mediana)}; las que no lo piden, ${pesos(d.ingles.sin.mediana)}.`);
  if (d.mediana) c.push(`Solo ${d.pctSalario}% dice el sueldo. Úsalo a tu favor: el sueldo típico publicado es ${pesos(d.mediana)} al mes; pregunta el rango desde la primera llamada.`);
  if (fuera) c.push(`Fuera de la capital, ${corta(fuera.t)} es donde más se contrata (${fuera.n.toLocaleString("es-DO")} vacantes).`);

  // Empresas
  e.push(`Publicar el sueldo te diferencia de inmediato: solo ${de10} de cada 10 avisos lo hace${d.mediana ? `, y el sueldo típico publicado es ${pesos(d.mediana)}` : ""}.`);
  if (d.aviso.piden > d.aviso.ofrecen) e.push(`${d.aviso.piden}% de los avisos dice lo que pide, pero solo ${d.aviso.ofrecen}% dice algo de lo que ofrece además del sueldo. Contar tus beneficios es la forma más barata de destacar.`);
  const masArea = d.areas[0];
  if (masArea) e.push(`${masArea.area} es donde más empresas compiten por talento: ${masArea.vacantes.toLocaleString("es-DO")} vacantes en el mes. Si contratas ahí, tu aviso necesita algo que lo distinga.`);
  if (d.aviso.nExcluyen >= 3) e.push(`${d.aviso.nExcluyen.toLocaleString("es-DO")} avisos (${d.aviso.excluyen}%) traen frases que dejan gente fuera por edad, sexo o apariencia. Revisar el tuyo te evita perder candidatos y problemas legales.`);
  if (d.alcance) e.push(`${d.alcance.bajoCanasta}% de los sueldos publicados queda por debajo de la canasta familiar (${pesos(d.alcance.canasta)}). Una oferta por encima de esa línea ya compite en el grupo de arriba.`);
  if (d.saberSer[0] && d.saberSer[1]) e.push(`Casi todos piden lo mismo: «${d.saberSer[0].t.toLowerCase()}» y «${d.saberSer[1].t.toLowerCase()}». Describe la conducta que necesitas en el puesto y filtrarás mejor.`);

  // Prensa y academia
  p.push(`En ${nombreMes(d.mes)} se publicaron ${d.total.toLocaleString("es-DO")} vacantes de ${d.empresas.toLocaleString("es-DO")} empresas identificadas.`);
  p.push(`Transparencia salarial: ${d.pctSalario}% de las vacantes dice cuánto paga (${d.conSalario.toLocaleString("es-DO")} de ${d.total.toLocaleString("es-DO")}).`);
  if (d.alcance && d.mediana) p.push(`El sueldo típico publicado (${pesos(d.mediana)}) cubre el ${d.alcance.cubre}% de la canasta familiar nacional; ${d.alcance.bajoCanasta}% de los sueldos publicados no la alcanza.`);
  if (gran) p.push(`Concentración: el Gran Santo Domingo reúne el ${gran}% de las vacantes${fuera ? `; le sigue ${corta(fuera.t)} con ${Math.round(fuera.pct)}%` : ""}.`);
  const sinExp = d.experiencia.find((x) => x.t === "Sin experiencia");
  if (sinExp) p.push(`Primer empleo: ${Math.round(sinExp.pct)}% de las vacantes dice de forma expresa que acepta personas sin experiencia.`);
  if (d.aviso.nExcluyen >= 3) p.push(`Lenguaje que excluye: ${d.aviso.excluyen}% de los avisos incluye frases de edad, sexo o apariencia.`);
  const remoto = Math.round(d.modalidad.filter((x) => x.t === "Remoto" || x.t === "Híbrido").reduce((s, x) => s + x.pct, 0) * 10) / 10;
  p.push(`Teletrabajo: ${remoto}% de las vacantes permite trabajar desde casa todo o parte del tiempo.`);
  return { candidato: c.slice(0, 6), empresa: e.slice(0, 6), prensa: p.slice(0, 7) };
}

/** Lectura automática en lenguaje sencillo. Solo frases que los datos sostienen. */
function hallazgos(d: Observatorio): string[] {
  const out: string[] = [];
  if (!d.total) return out;
  const enDecenas = Math.round(d.pctSalario / 10);
  out.push(enDecenas <= 0 ? `Menos de 1 de cada 10 vacantes dice cuánto paga (${d.pctSalario}%).` : `Solo ${enDecenas} de cada 10 vacantes dice cuánto paga (${d.pctSalario}%). El resto obliga a la persona a aplicar sin saber el sueldo.`);
  const gran = d.provincias.filter((p) => p.t === "Distrito Nacional" || p.t === "Santo Domingo").reduce((s, p) => s + p.pct, 0);
  if (gran > 0) out.push(`El Gran Santo Domingo (Distrito Nacional y provincia Santo Domingo) concentra el ${Math.round(gran)}% de las vacantes.`);
  const fuera = d.provincias.find((p) => p.t !== "Distrito Nacional" && p.t !== "Santo Domingo");
  if (fuera) out.push(`Fuera de la capital, ${fuera.t.replace(/\s*\(.*?\)/, "")} es la provincia con más vacantes (${fuera.n}).`);
  const top = d.puestos[0];
  if (top) out.push(`El puesto más pedido del mes: ${NOMBRE_PUESTO[top.t] ?? top.t} (${top.n} vacantes).`);
  const sinExp = d.experiencia.find((e) => e.t === "Sin experiencia");
  if (sinExp && sinExp.pct >= 5) out.push(`${Math.round(sinExp.pct)}% de las vacantes acepta personas sin experiencia: una puerta real para el primer empleo.`);
  const remoto = d.modalidad.filter((m) => m.t === "Remoto" || m.t === "Híbrido").reduce((s, m) => s + m.pct, 0);
  if (remoto > 0) out.push(`${Math.round(remoto)}% permite trabajar desde casa todo o parte del tiempo.`);
  const caro = d.areas.filter((a) => a.mediana).sort((a, b) => (b.mediana ?? 0) - (a.mediana ?? 0))[0];
  if (caro?.mediana) out.push(`Entre las áreas con suficientes salarios publicados, ${caro.area} tiene el sueldo típico más alto: ${pesos(caro.mediana)} al mes.`);
  if (d.anterior && !d.enCurso && d.anterior.total > 0) {
    const cambio = Math.round(((d.total - d.anterior.total) / d.anterior.total) * 100);
    out.push(cambio >= 0 ? `Se publicaron ${cambio}% más vacantes que en ${nombreMes(d.anterior.mes, false)}.` : `Se publicaron ${Math.abs(cambio)}% menos vacantes que en ${nombreMes(d.anterior.mes, false)}.`);
  }
  return out;
}

export const NOMBRE_PUESTO: Record<string, string> = Object.fromEntries(PUESTOS.map((p) => [p.slug, p.plural]));

/** Datos del observatorio. En el navegador y en el servidor se piden a /api/observatorio (guardado en la CDN). */
export async function fetchObservatorio(mes: string, origen = ""): Promise<Observatorio | null> {
  const r = await fetch(`${origen}/api/observatorio?mes=${mes}&v=2`);
  if (!r.ok) return null;
  return (await r.json()) as Observatorio;
}
