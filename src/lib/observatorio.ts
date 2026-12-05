import { aObservaciones, salarioDelTexto, type Fila } from "@/lib/radar-salarial";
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

export type FilaObs = Fila & { modalidad: string; etiquetas: string[] | null };

export type Conteo = { t: string; n: number; pct: number; slug?: string };
export type AreaSueldo = { area: string; vacantes: number; conSalario: number; mediana: number | null; p25: number | null; p75: number | null };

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
  provincias: Conteo[];
  areas: AreaSueldo[];
  modalidad: Conteo[];
  experiencia: Conteo[];
  jornada: Conteo[];
  anterior: { mes: string; total: number; pctSalario: number } | null;
  hallazgos: string[];
};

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

export function calcularObservatorio(mes: string, filas: FilaObs[], anterior: Observatorio["anterior"]): Observatorio {
  const total = filas.length;
  const conSal = filas.filter((f) => Number(f.salario_min) > 0 || salarioDelTexto(f.descripcion));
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

  const puestos = contar(filas, (f) => puestoDe(f.titulo)?.slug ?? null, total, 12);
  const provincias = contar(filas, (f) => f.provincia, total, 12);
  const modalidad = contar(filas, (f) => f.modalidad, total, 5);
  const experiencia = contar(filas, (f) => f.experiencia, total, 5);
  const jornada = contar(filas, (f) => f.tipo, total, 5);
  const pctSalario = total ? Math.round((conSal.length / total) * 100) : 0;
  const mediana = valores.length >= 10 ? redondear(percentil(valores, 0.5)) : null;
  const enCurso = mes === mesActual();

  const datos: Observatorio = {
    mes, enCurso, actualizado: new Date().toISOString(), total, empresas: empresasSet.size, conSalario: conSal.length, pctSalario,
    pctEmpresa: total ? Math.round((conEmpresa / total) * 100) : 0,
    mediana, p25: valores.length >= 10 ? redondear(percentil(valores, 0.25)) : null, p75: valores.length >= 10 ? redondear(percentil(valores, 0.75)) : null,
    puestos, provincias, areas, modalidad, experiencia, jornada, anterior, hallazgos: [],
  };
  datos.hallazgos = hallazgos(datos);
  return datos;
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
  const r = await fetch(`${origen}/api/observatorio?mes=${mes}`);
  if (!r.ok) return null;
  return (await r.json()) as Observatorio;
}
