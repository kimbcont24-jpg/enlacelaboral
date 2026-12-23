/**
 * Motor de Enlace Plus (22 dic 2026). Elige vacantes para un CV y dice por qué, con reglas a la vista.
 *
 * Lo usan la página (en el navegador) y las rondas automáticas (en el servidor), así las dos dan lo mismo.
 * No usa IA de pago. No inventa: todo sale del CV de la persona y del texto de la vacante.
 */
import { cercania } from "@/lib/cercania";
import { diasRestantes } from "@/lib/claridad";
import { areaPorTitulo, nivelDe, normalizar, type Nivel } from "@/lib/clasificacion";
import { lineasLogros, type CV, type Experiencia } from "@/lib/cv";
import { empresaOculta, nombreEmpresa, presentar } from "@/lib/presentar";
import type { Vacante } from "@/lib/vacantes";

// ───────── Lo que la persona pide ─────────

export type Preferencias = {
  /** Puestos que busca, del más al menos importante (hasta 3). Vacío = el de su CV. */
  puestos: string[];
  /** Provincias donde puede trabajar. Vacío = cualquiera. */
  provincias: string[];
  /** Le sirven vacantes remotas. */
  remoto: boolean;
  /** Mínimo al mes, en RD$. Solo se compara con las vacantes que publican salario. */
  salarioMin: number | null;
  /** Empresas a las que no quiere enviar (por ejemplo, donde trabaja hoy). */
  evitar: string[];
};
export const PREFS_VACIAS: Preferencias = { puestos: [], provincias: [], remoto: true, salarioMin: null, evitar: [] };

const lista = (x: unknown, max: number, largo: number) => (Array.isArray(x) ? x.filter((t): t is string => typeof t === "string").map((t) => t.trim().slice(0, largo)).filter(Boolean).slice(0, max) : []);
/** Deja las preferencias en un formato seguro, vengan de donde vengan. */
export function limpiarPrefs(p: unknown): Preferencias {
  const o = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
  const s = Number(o["salarioMin"]);
  return { puestos: lista(o["puestos"], 3, 80), provincias: lista(o["provincias"], 32, 60), remoto: o["remoto"] !== false, salarioMin: Number.isFinite(s) && s > 0 ? Math.round(s) : null, evitar: lista(o["evitar"], 8, 80) };
}

// ───────── Palabras ─────────

const VACIAS = new Set("para como con sin por los las del una uno unos unas que sus este esta estos muy mas the and for area nivel general puesto vacante empresa zona turno horario tiempo completo medio santo domingo santiago punta cana norte sur este oeste buscamos personal".split(" "));
/** Dicen el rango del puesto, no de qué trata: pesan menos al comparar. */
const DE_NIVEL = new Set("auxiliar asistente ayudante encargad gerent supervisor coordinador jef lider director especialist analist tecnic oficial agent ejecutiv representant asesor gestor operador operari senior junior sr jr subgerent consultor profesional licenciad".split(" "));

const raiz = (w: string) => (w.length >= 5 ? w.replace(/(or)(a|as|es)?$/, "$1").replace(/(es|as|os|a|o|e|s)$/, "") : w);
/** Guarda lo ya calculado: los mismos títulos se comparan muchas veces. */
const recordar = <T,>(f: (t: string) => T) => { const m = new Map<string, T>(); return (t: string): T => { let v = m.get(t); if (v === undefined) { v = f(t); if (m.size > 12000) m.clear(); m.set(t, v); } return v; }; };
export const sueltas = recordar((t: string) => normalizar(t).replace(/\((a|o|as|os)\)|\/(a|o|as|os)\b/g, "").replace(/[^a-z0-9+#ñ ]/g, " ").split(/\s+/).filter((w) => (w.length >= 3 || /^(ti|it|qa|bi|rh|sr|jr)$/.test(w)) && !VACIAS.has(w)).map(raiz));

/** De qué trata el puesto, con las distintas formas en que lo escriben las empresas dominicanas. */
const OFICIOS: [string, RegExp][] = [
  ["contabilidad", /contab|contador|accountant|accounting/], ["impuestos", /impuest|fiscal|\btax\b|dgii/], ["cobros", /cobr(o|an|ad)|recuperacion|cartera/], ["credito", /credito|prestamo/],
  ["facturacion", /factura/], ["auditoria", /audit/], ["tesoreria", /tesorer/], ["finanzas", /finanz|financier/], ["nomina", /nomina|payroll/],
  ["rrhh", /recursos humanos|rr\.? ?hh|gestion humana|talento humano|capital humano|\bhr\b|people/], ["reclutamiento", /reclut|seleccion de personal|recruit|atraccion de talento|talent acquisition/], ["capacitacion", /capacitac|entrenamiento y desarrollo|formacion de personal/],
  ["ventas", /\bventa|vendedor|\bsales|comercial|televenta|telemercad|visitador|promotor/], ["cliente", /servicio al cliente|atencion al (cliente|usuario|publico)|customer|call ?center|contact ?center|teleoperador|servicio telefonic|experiencia del cliente/], ["caja", /cajer|\bcaja\b/],
  ["recepcion", /recepcion(?! de mercanc)|front ?desk|receptionist/], ["secretaria", /secretari|asistente (administrativ|ejecutiv|de gerencia|de direccion|personal)|administrative assistant|auxiliar administrativ/], ["administracion", /administra/], ["archivo", /archiv|digitador|data entry/],
  ["almacen", /almacen|bodega|warehouse|despach|estibad|recepcion de mercanc|picking/], ["inventario", /inventari/], ["compras", /compras|comprador|\bbuyer|procurement|suministro|abastecimiento/], ["logistica", /logistic|supply chain|cadena de suministro|distribucion|transporte|flotilla/], ["aduanas", /aduan|importac|exportac/],
  ["chofer", /chofer|conductor|driver|patanista/], ["mensajeria", /mensajer|delivery|repartid|motorista|courier/], ["montacargas", /montacarg|forklift/],
  ["produccion", /produccion|operari|manufactur|ensambl|linea de produccion|empacad/], ["calidad", /calidad|quality|\bqa\b|inocuidad/], ["costura", /costur|confeccion/],
  ["mantenimiento", /mantenimiento|maintenance|facilidades/], ["electricidad", /electric|electromecanic/], ["mecanica", /mecanic(?!a de suelo)|automotriz/], ["refrigeracion", /refrigerac|climatiz|aire acondicionado|hvac/], ["plomeria", /plomer/], ["soldadura", /soldad|herrer/], ["carpinteria", /carpinter|ebanist/],
  ["cocina", /cocin|\bcook\b|\bchef\b|parrill/], ["mesa", /meser|camarer[oa]s?(?! de (piso|habitac))|waiter|\bcapitan/], ["bar", /bartender|barista|\bbar\b/], ["panaderia", /panader|reposter|pasteler/],
  ["habitaciones", /camarist|ama de llaves|housekeep|habitacion|gobernant/], ["hotel", /hotel|resort|turis|guest|huesped|concierge|reservas/], ["animacion", /animador|animacion|entertainment|recreacion/],
  ["software", /desarrollador|developer|programador|software|full ?stack|front ?end|back ?end/], ["soporte", /soporte tecnico|help ?desk|service desk|soporte (de )?(ti|it)|mesa de ayuda/], ["ti", /tecnologia|\bti\b|\bit\b|informatic|sistemas(?! de gestion)|infraestructura (de )?(ti|it|tecnolog|cloud|redes)|\bredes\b(?! sociales)|cibersegur/], ["datos", /\bdatos\b|\bdata\b|business intelligence|\bbi\b|analytics|estadistic/],
  ["proyectos", /proyecto|project|\bpmo\b/], ["procesos", /procesos|mejora continua|excelencia operacional/], ["operaciones", /operacion|operations/],
  ["mercadeo", /mercadeo|marketing|publicidad|\bmarca/], ["redes", /redes sociales|community manager|social media|contenido/], ["diseno", /disen(o|ador)|designer|grafic/], ["audiovisual", /audiovisual|\bvideo|fotograf|camarograf|editor/], ["comunicacion", /comunicacion|periodis|relaciones publicas/],
  ["enfermeria", /enfermer|\bnurse/], ["medicina", /\bmedic[oa]\b|\bdoctor/], ["farmacia", /farmac/], ["laboratorio", /laborator|bioanal|flebotom/], ["psicologia", /psicolog/],
  ["docencia", /docente|maestr[oa]|profesor|teacher|educador|\btutor/], ["legal", /abogad|legal|juridic|paralegal|notari/], ["cumplimiento", /cumplimiento|compliance|lavado de activos/],
  ["ingcivil", /ingenier[oa] civil|infraestructura civil|obra civil|\bobras?\b|residente|construccion|maestro constructor/], ["arquitectura", /arquitect|autocad|dibujante/], ["ingindustrial", /ingenier[oa] industrial/], ["seguridadindustrial", /seguridad (industrial|ocupacional|y salud)|\behs\b|\bsso\b/],
  ["vigilancia", /vigilan|guardian|oficial de seguridad|agente de seguridad|seguridad (fisica|privada)|cctv|centro de monitoreo|prevencion de perdidas/],
  ["limpieza", /limpieza|conserj|mayordom|lavander|servicios generales/], ["domestico", /domestic|ninera|cuidador/], ["jardineria", /jardiner/],
  ["belleza", /estilista|barber|manicur|peluquer|cosmetolog|esteticista|masajista/], ["agro", /agronom|agricol|agropecuar|finca|veterinar/],
];
export const oficios = recordar((t: string) => { const n = normalizar(t); return OFICIOS.filter(([, re]) => re.test(n)).map(([o]) => o); });
/** Si el título trata de esto y la persona no lo busca, comparten una palabra pero son trabajos distintos («producción audiovisual»). */
const APARTE = new Set(["audiovisual", "ingcivil", "psicologia", "docencia", "enfermeria", "medicina", "legal", "software", "seguridadindustrial", "vigilancia", "costura", "domestico", "limpieza", "chofer", "cocina", "belleza"]);
const DE_APOYO = /\b(ayudante|auxiliar|asistente|pasante|aprendiz|trainee|practicante)\b/;

/** Cuánto se parece el título de una vacante a un puesto (0 a 1). */
export function parecido(puesto: string, titulo: string): number {
  const a = [...new Set(sueltas(puesto))], b = new Set(sueltas(titulo));
  if (!a.length || !b.size) return 0;
  const peso = (w: string) => (DE_NIVEL.has(w) ? 0.5 : 1.5);
  const cabe = (w: string) => b.has(w) || (w.length >= 5 && [...b].some((x) => x.length >= 5 && (x.startsWith(w) || w.startsWith(x))));
  const total = a.reduce((s, w) => s + peso(w), 0), comun = a.filter(cabe).reduce((s, w) => s + peso(w), 0);
  const oa = oficios(puesto), lb = oficios(titulo), ob = new Set(lb);
  const porOficio = oa.length ? oa.filter((o) => ob.has(o)).length / oa.length : 0;
  // Si el oficio no coincide, compartir solo «auxiliar» o «encargado» no los hace parecidos.
  const tema = a.filter((w) => !DE_NIVEL.has(w)).some(cabe);
  if (!porOficio && !tema) return 0;
  // Mismo oficio y mismo rango («Auxiliar contable» y «Auxiliar de Contabilidad») es el mismo puesto.
  const rangoA = a.filter((w) => DE_NIVEL.has(w)), rangoIgual = rangoA.length > 0 && rangoA.every((w) => b.has(w));
  let s = Math.max(comun / total, porOficio * (rangoIgual ? 0.97 : 0.84));
  const apoyoA = DE_APOYO.test(normalizar(puesto)), apoyoB = DE_APOYO.test(normalizar(titulo));
  if (apoyoA !== apoyoB) s *= apoyoB ? 0.74 : 0.86;
  if (lb.some((o) => APARTE.has(o) && !oa.includes(o))) s *= 0.6;
  return Math.min(1, s);
}

// ───────── Lo que dice el CV ─────────

const MES: Record<string, number> = { ene: 0, jan: 0, feb: 1, mar: 2, abr: 3, apr: 3, may: 4, jun: 5, jul: 6, ago: 7, aug: 7, sep: 8, set: 8, oct: 9, nov: 10, dic: 11, dec: 11 };
export const esActual = (t: string) => /actual|presente|present|hoy|a la fecha|current/i.test(t);
/** «Ene 2021», «03/2021», «2021», «Actual» → meses desde el año 0. */
function aMeses(t: string, ahora: number, fin: boolean): number | null {
  const s = normalizar(t.trim());
  if (!s) return null;
  if (esActual(s)) { const d = new Date(ahora); return d.getUTCFullYear() * 12 + d.getUTCMonth(); }
  const a = s.match(/(19|20)\d{2}/);
  if (!a) return null;
  const anio = Number(a[0]);
  const num = s.match(/\b(0?[1-9]|1[0-2])\s*[/.-]\s*(?:19|20)\d{2}/);
  const nom = s.match(/\b(ene|jan|feb|mar|abr|apr|may|jun|jul|ago|aug|sep|set|oct|nov|dic|dec)/);
  // Solo el año («2021 a 2024») se cuenta como 3 años, no 4: mejor quedarse corto que exagerar.
  const mes = num ? Number(num[1]) - 1 : nom ? MES[nom[1]!]! : 0;
  return anio * 12 + mes + (fin && !num && !nom ? 0.5 : 0);
}
export type Tramo = { exp: Experiencia; desde: number; hasta: number; actual: boolean };
export function tramos(cv: CV, ahora = Date.now()): Tramo[] {
  return cv.experiencia.filter((e) => e.puesto.trim()).flatMap((exp) => {
    const desde = aMeses(exp.desde, ahora, false);
    const actual = esActual(exp.hasta) || (!exp.hasta.trim() && desde !== null);
    const hasta = actual ? aMeses("actual", ahora, true) : aMeses(exp.hasta, ahora, true);
    if (desde === null || hasta === null || hasta < desde) return [];
    const soloAnio = hasta % 1 !== 0;
    return [{ exp, desde, hasta: actual ? hasta : soloAnio ? Math.max(Math.floor(hasta), desde + 6) : hasta + 1, actual }];
  });
}
/** Meses de experiencia sin contar dos veces los trabajos que se cruzan. */
export function mesesDe(ts: Tramo[]): number {
  const o = [...ts].sort((a, b) => a.desde - b.desde);
  let total = 0, fin = -1;
  for (const t of o) { const ini = Math.max(t.desde, fin); if (t.hasta > ini) { total += t.hasta - ini; fin = t.hasta; } }
  return total;
}
export const enTiempo = (meses: number) => {
  if (meses < 12) return meses <= 1 ? "1 mes" : `${meses} meses`;
  const a = Math.floor(meses / 12);
  return a === 1 ? "1 año" : `${a} años`;
};

const textoDe = (cv: CV) => normalizar([cv.puesto, cv.resumen, cv.habilidades, cv.idiomas, cv.licencia ? `licencia de conducir ${cv.licencia}` : "", cv.disponibilidad, cv.ciudad,
  ...cv.experiencia.map((e) => `${e.puesto} ${e.empresa} ${e.logros}`), ...cv.educacion.map((e) => `${e.titulo} ${e.centro}`), ...cv.cursos.map((c) => `${c.nombre} ${c.centro}`)].join(" . "));

const RELLENO = new Set("experiencia conocimiento conocimientos manejo dominio minimo minima años anos ano año meses uso capacidad habilidad habilidades buen buena excelente deseable preferible requerido indispensable graduado graduada estudiante estudiantes egresado licenciatura carrera carreras afines afin similares similar persona personas area areas trabajo puesto puestos cargo cargos comprobada previa demostrable basico basica intermedio avanzado nivel tener poseer contar estar ser equipos equipo programas paquete herramientas sector posicion posiciones funciones mayor menor tipo todo toda".split(" "));
/** Cosas que un CV no dice y la persona tiene que confirmar: horario, dónde vive, transporte. */
const POR_CONFIRMAR = /disponib|horario|turno|rotativ|fines de semana|feriado|residir|residente en|vivir en|traslad|movilidad|vehiculo|motor(?!es)|viajar|\bedad\b/;
/** Instrucciones y cualidades generales: no se cuentan como requisito cumplido ni como falta. */
const NO_CUENTA = /no se indic|no indica|no especific|enviar|curricul|\bcv\b|asunto|postul|aplicar|whatsapp|responsab|trabajo en equipo|compromis|puntual|proactiv|dinamic|actitud|disposicion|orientad|orientacion a|vocacion|ganas de|buena presencia|honest|organizad|comunicacion (asertiva|efectiva)|trabajar bajo presion|adaptab|ordenad|creativ|discreci|amable/;
export type Requisito = { texto: string; ok: boolean };

/** Dice si el CV ya muestra un requisito. Ante la duda, dice que no: así la persona lo revisa. */
function cumple(req: string, texto: string, cv: CV, meses: number): boolean | null {
  const r = normalizar(req);
  if (POR_CONFIRMAR.test(r) || NO_CUENTA.test(r)) return null;
  if (/(no (requiere|se requiere|necesita)|sin) (de )?experiencia/.test(r)) return true;
  if (/licencia(?!tur|do|da)/.test(r)) return cv.licencia.trim() ? true : /licencia(?!tur|do|da)/.test(texto);
  if (/ingles|bilingue|english/.test(r)) return /ingles|english|bilingue/.test(texto) && (!/avanzad|fluid|bilingue|c1|c2|b2/.test(r) || /ingles[^.]{0,25}(avanzad|fluid|nativ|c1|c2|b2)|bilingue/.test(texto));
  // Estudios: basta con que la carrera o el nivel aparezca en la formación.
  if (/estudiante|graduad|egresad|licenciad|licenciatura|universitari|carrera|\btitulo|bachiller|ingenieria en/.test(r) && !/\d+ anos/.test(r)) {
    const edu = normalizar([...cv.educacion.map((e) => e.titulo), ...cv.cursos.map((c) => c.nombre)].join(" . "));
    if (!edu.replace(/[ .]/g, "")) return false;
    if (/bachiller/.test(r)) return true;
    const campos = sueltas(r).filter((w) => w.length >= 5 && !/^(estudiant|graduad|egresad|licenciad|licenciatur|universitari|carrer|titul|termin|afin|similar|relacionad|area|ultim|ultimo|cuatrimestr|semestr|avanzad|trunc|curs)/.test(w));
    return campos.length ? campos.some((w) => edu.includes(w)) : /licenciat|ingenier|universi|tecnico superior|maestria/.test(edu);
  }
  const a = r.match(/(\d+)\s*(?:a|-|o)?\s*(\d+)?\s*(?:\+)?\s*anos?/);
  const soloTiempo = a && !/edad|mayor de|entre \d+ y \d+ anos/.test(r);
  const claves = [...new Set(r.replace(/[^a-z0-9+#ñ ]/g, " ").split(/\s+/).filter((w) => w.length >= 4 && !RELLENO.has(w) && !VACIAS.has(w)).map(raiz))];
  if (!claves.length) return soloTiempo ? meses >= Number(a[1]) * 12 : null;
  const hay = claves.filter((w) => texto.includes(w)).length / claves.length;
  if (soloTiempo && meses < Number(a[1]) * 12) return false;
  return hay >= (claves.length <= 2 ? 1 : 0.5);
}

// ───────── Elegir ─────────

const RANGO: Record<Nivel, number> = { "Directivo": 7, "Gerencial": 6, "Supervisión": 5, "Profesional": 4, "Técnico y oficios": 3, "Asistencial": 2.7, "Operativo": 2, "Pasantía": 1 };

export type Elegida = {
  job: Vacante;
  /** Encaje estimado, de 0 a 97. */
  pct: number;
  porque: string[];
  /** Requisitos que el CV ya muestra, los que no, y lo que solo la persona puede confirmar (horario, transporte…). */
  tiene: string[]; faltan: string[]; confirma: string[];
  /** Experiencia de la persona que más pesa para esta vacante. */
  exp: Experiencia | null;
  /** Requisitos y funciones de la vacante, en minúsculas y sin tildes (para contar qué piden). */
  pide: string;
};

type Rapido = { job: Vacante; p: number; meta: string; anterior: boolean; lugar: number; textoLugar: string; previo: number };

export const claveEmpresa = (e: string) => normalizar(e).replace(/\b(srl|sas|sa|s\.a\.s?|eirl|dominicana|rd|grupo|republica)\b/g, "").replace(/[^a-z0-9]/g, "");
/** Puestos con los que se compara: los que pidió o el de su CV. */
export const puestosDe = (cv: CV, prefs: Preferencias) => (prefs.puestos.length ? prefs.puestos : [cv.puesto]).map((x) => x.trim()).filter(Boolean);

/** Compara el CV con todo lo que dice una vacante y arma las razones. */
function afinar({ job, p, meta, anterior, lugar, textoLugar }: Omit<Rapido, "previo">, { cv, texto, ts, prefs }: { cv: CV; texto: string; ts: Tramo[]; prefs: Preferencias }): Elegida {
  const pr = presentar(job);
  const relacionados = ts.filter((t) => parecido(t.exp.puesto, job.titulo) >= 0.5 || parecido(meta, t.exp.puesto) >= 0.5);
  const meses = mesesDe(relacionados.length ? relacionados : []), mesesTodo = mesesDe(ts);
  const pedidos = pr.imprescindibles.flatMap((t) => t.split(/;\s+/)).map((t) => t.trim().replace(/[.;,]+$/, "")).filter((t) => t.length > 2 && t.length <= 170).slice(0, 14);
  const reqs: Requisito[] = pedidos.flatMap((t) => { const ok = cumple(t, texto, cv, Math.max(meses, mesesTodo)); return ok === null ? [] : [{ texto: t, ok }]; });
  const confirma = pedidos.filter((t) => POR_CONFIRMAR.test(normalizar(t))).slice(0, 4);
  const tiene = reqs.filter((x) => x.ok).map((x) => x.texto), faltan = reqs.filter((x) => !x.ok).map((x) => x.texto);
  // Con pocos requisitos escritos hay menos de dónde comparar, así que pesan menos.
  const cubre = (tiene.length + 0.9) / (reqs.length + 1.5);
  const pide = job.experiencia;
  const exper = pide === "3+ años" ? (meses >= 36 ? 1 : meses >= 24 ? 0.7 : 0.25) : pide === "1-3 años" ? (meses >= 12 ? 1 : meses >= 6 ? 0.7 : 0.35) : pide === "Sin experiencia" ? 1 : 0.8;
  const nivel = Math.max(0, 1 - Math.abs(RANGO[nivelDe(job)] - RANGO[nivelDe({ titulo: meta, area: areaPorTitulo(meta) })]) / 2.4);
  let pct = 100 * (p * 0.46 + nivel * 0.12 + exper * 0.12 + cubre * 0.18 + lugar * 0.12);
  const tope = job.salarioMax ?? job.salarioMin, paga = prefs.salarioMin && tope >= prefs.salarioMin;
  if (paga) pct += 3;
  const exp = [...ts].sort((a, b) => parecido(b.exp.puesto, job.titulo) - parecido(a.exp.puesto, job.titulo) || b.hasta - a.hasta)[0]?.exp ?? cv.experiencia.find((e) => e.puesto.trim()) ?? null;
  const porque: string[] = [];
  porque.push(anterior ? `Ya trabajaste como ${meta}.` : p >= 0.95 ? `Es el puesto que buscas: ${meta}.` : `Es del mismo tipo de trabajo que buscas (${meta}).`);
  if (pide === "1-3 años" || pide === "3+ años") { if (exper >= 0.7 && meses >= 6) porque.push(`Piden ${pide === "3+ años" ? "3 años o más" : "de 1 a 3 años"} y tu CV suma ${enTiempo(meses)} en esto.`); }
  else if (pide === "Sin experiencia") porque.push("No piden experiencia.");
  else if (meses >= 12) porque.push(`Tu CV suma ${enTiempo(meses)} en este tipo de trabajo.`);
  if (reqs.length >= 2 && tiene.length) porque.push(tiene.length === reqs.length ? `Tu CV ya muestra los ${reqs.length} requisitos que piden.` : `Tu CV ya muestra ${tiene.length} de ${reqs.length} requisitos.`);
  if (textoLugar) porque.push(textoLugar);
  if (paga) porque.push("Publica el salario y llega a lo que buscas.");
  else if (tope > 0) porque.push(`Publica el salario: ${job.salario}.`);
  return { job, pct: Math.max(0, Math.min(97, Math.round(pct))), porque: porque.slice(0, 5), tiene, faltan: faltan.slice(0, 5), confirma, exp, pide: normalizar([job.titulo, ...pr.imprescindibles, ...pr.suman, ...pr.cualidades, ...pr.funciones].join(" . ")) };
}

/** Lo mismo para una vacante ya elegida, aunque hoy no pasaría el filtro (cambió el CV, está por cerrar…). */
export function detalle(cv: CV, prefs: Preferencias, job: Vacante, ahora = Date.now()): Elegida {
  const metas = [...puestosDe(cv, prefs), ...cv.experiencia.map((e) => e.puesto.trim()).filter(Boolean)];
  const meta = metas.map((m) => ({ m, p: parecido(m, job.titulo) })).sort((a, b) => b.p - a.p)[0] ?? { m: cv.puesto, p: 0 };
  const esRemoto = job.modalidad === "Remoto" || job.provincia === "Remoto desde RD";
  return afinar({ job, p: meta.p, meta: meta.m, anterior: !puestosDe(cv, prefs).includes(meta.m), lugar: 1, textoLugar: esRemoto ? "Es remoto: lo haces desde tu casa." : `Queda en ${job.provincia}.` }, { cv, texto: textoDe(cv), ts: tramos(cv, ahora), prefs });
}

/**
 * Elige las vacantes que mejor encajan. `excluir`: las que ya recibió.
 * `total`: cuántas encajan hoy en total (para decir la verdad antes de cobrar).
 */
export function seleccionar(cv: CV, prefs: Preferencias, jobs: Vacante[], op: { max?: number; excluir?: Set<string>; ahora?: number; minimo?: number } = {}): { elegidas: Elegida[]; total: number; todas: Elegida[] } {
  const ahora = op.ahora ?? Date.now(), max = op.max ?? 5, minimo = op.minimo ?? 62;
  const metas = puestosDe(cv, prefs);
  const ts = tramos(cv, ahora);
  const previos = [...new Set(cv.experiencia.map((e) => e.puesto.trim()).filter(Boolean))];
  if (!metas.length && !previos.length) return { elegidas: [], total: 0, todas: [] };
  const base = metas.length ? metas : previos.slice(0, 1);
  const nivelMeta = base.map((m) => RANGO[nivelDe({ titulo: m, area: areaPorTitulo(m) })]);
  const evitar = prefs.evitar.map(claveEmpresa).filter((x) => x.length >= 3);

  // 1) Vuelta rápida: título, nivel, lugar, salario y fecha. Barata aunque haya miles de vacantes.
  const pasan: Rapido[] = [];
  for (const job of jobs) {
    if (op.excluir?.has(job.id)) continue;
    let p = 0, meta = "", iMeta = 0;
    base.forEach((m, i) => { const s = parecido(m, job.titulo) * (i === 0 ? 1 : 0.95); if (s > p) { p = s; meta = m; iMeta = i; } });
    let anterior = false;
    if (p < 0.5) for (const m of previos) { const s = parecido(m, job.titulo) * 0.78; if (s > p) { p = s; meta = m; anterior = true; } }
    if (p < 0.5) continue;
    const salto = RANGO[nivelDe(job)] - (anterior ? RANGO[nivelDe({ titulo: meta })] : nivelMeta[iMeta]!);
    if (Math.abs(salto) > 1.8) continue;
    if (evitar.length) { const e = claveEmpresa(job.empresa); if (e && evitar.some((x) => e.includes(x) || x.includes(e))) continue; }
    if (diasRestantes(job, ahora) < 3) continue;
    const tope = job.salarioMax ?? job.salarioMin;
    if (prefs.salarioMin && tope > 0 && tope < prefs.salarioMin * 0.92) continue;
    let lugar = 0.85, textoLugar = "";
    const esRemoto = job.modalidad === "Remoto" || job.provincia === "Remoto desde RD";
    if (esRemoto) { if (!prefs.remoto) continue; lugar = 1; textoLugar = "Es remoto: lo haces desde tu casa."; }
    else if (prefs.provincias.length) {
      const c = prefs.provincias.map((x) => cercania(job, x)).filter((x) => !!x).sort((a, b) => ORDEN[a!.nivel] - ORDEN[b!.nivel])[0];
      if (!c || c.nivel === "lejos" || c.nivel === "media") continue;
      lugar = c.nivel === "misma" ? 1 : 0.8; textoLugar = c.nivel === "misma" ? `Queda en ${job.provincia}.` : `Queda en ${job.provincia}, cerca de donde puedes trabajar.`;
    }
    const encajeNivel = Math.max(0, 1 - Math.abs(salto) / 2.4);
    const dias = (ahora - new Date(job.creado).getTime()) / 864e5;
    pasan.push({ job, p, meta, anterior, lugar, textoLugar, previo: p * 0.6 + encajeNivel * 0.2 + lugar * 0.15 + Math.max(0, 1 - dias / 30) * 0.05 });
  }
  pasan.sort((a, b) => b.previo - a.previo);

  // 2) Vuelta fina: requisitos y experiencia, solo con las mejores.
  const ctx = { cv, texto: textoDe(cv), ts, prefs };
  const todas = pasan.slice(0, 160).map((r) => afinar(r, ctx)).filter((x) => x.pct >= minimo).sort((a, b) => b.pct - a.pct || b.job.creado.localeCompare(a.job.creado));

  // 3) Que la selección no se repita: una por puesto y empresa, y hasta dos por empresa.
  const vistos = new Set<string>(), porEmpresa = new Map<string, number>(), sinRepetir: Elegida[] = [];
  for (const x of todas) {
    const e = empresaOculta(x.job.empresa) ? x.job.id : claveEmpresa(x.job.empresa), k = `${e}|${sueltas(x.job.titulo).sort().join(" ")}`;
    if (vistos.has(k)) continue;
    vistos.add(k); sinRepetir.push(x);
  }
  const elegidas: Elegida[] = [];
  for (const x of sinRepetir) {
    if (elegidas.length >= max) break;
    const e = empresaOculta(x.job.empresa) ? x.job.id : claveEmpresa(x.job.empresa);
    if ((porEmpresa.get(e) ?? 0) >= 2) continue;
    porEmpresa.set(e, (porEmpresa.get(e) ?? 0) + 1); elegidas.push(x);
  }
  return { elegidas, total: sinRepetir.length, todas: sinRepetir };
}
const ORDEN = { casa: 0, misma: 1, cerca: 2, media: 3, lejos: 4 } as const;

// ───────── Lo que más piden ─────────

/** Nombre, cómo lo piden las vacantes y, si cambia, cómo se nota en un CV. */
const SABERES: [string, RegExp, RegExp?][] = [
  ["Excel", /\bexcel\b/], ["Office", /\boffice\b|microsoft 365/], ["Inglés", /ingles|bilingue|english/], ["Licencia de conducir", /licencia(?!tur|do|da)/], ["SAP", /\bsap\b/], ["QuickBooks", /quick ?books/],
  ["Power BI", /power ?bi/], ["SQL", /\bsql\b/], ["AutoCAD", /auto ?cad/], ["Declaraciones DGII (606, 607, IT-1)", /\b60[67]\b|dgii|\bit-?1\b|ir-?17/], ["Conciliaciones bancarias", /conciliacion/], ["Cuentas por pagar y cobrar", /cuentas por (pagar|cobrar)/],
  ["Nómina y TSS", /nomina|\btss\b/], ["Manejo de inventario", /inventari/], ["Montacargas", /montacarg/], ["Servicio al cliente", /servicio al cliente|atencion al cliente/], ["Manejo de caja", /manejo de (caja|efectivo)|cuadre de caja|cajer/], ["CRM", /\bcrm\b|salesforce|hubspot/],
  ["Manejo de equipos de trabajo", /manejo de personal|liderazgo|supervision de (personal|equipo)/, /manejo de personal|lider|supervis|dirig|coordin|equipo de \d+|personas a (mi )?cargo/], ["Metas de ventas", /cumplimiento de metas|metas de venta|negociacion|cierre de venta/], ["Redes sociales", /redes sociales/], ["Photoshop o Illustrator", /photoshop|illustrator|adobe/], ["Canva", /\bcanva\b/],
  ["Buenas prácticas de manufactura", /\bbpm\b|buenas practicas|haccp|inocuidad/], ["ISO 9001", /iso ?9001|\biso\b/], ["Electricidad", /electricidad|electric/], ["Refrigeración", /refrigerac/], ["Vehículo propio", /vehiculo propio|motor propio|motocicleta/], ["Horario rotativo", /rotativ|turnos/],
  ["Redacción de informes", /informes|reportes/], ["Soporte técnico", /soporte tecnico|help ?desk/], ["Redes y servidores", /servidor|\bredes\b(?! sociales)|cisco/], ["Python", /python/], ["JavaScript", /javascript|react|node/], ["Reclutamiento y selección", /seleccion de personal|reclutamiento/],
];
export type Saber = { nombre: string; n: number; de: number; tienes: boolean };
/** Qué piden las vacantes que encajan con la persona y si su CV lo dice. */
export function loQuePiden(cv: CV, elegidas: Elegida[], max = 8): Saber[] {
  const texto = textoDe(cv), de = Math.min(elegidas.length, 60);
  if (de < 3) return [];
  const textos = elegidas.slice(0, de).map((x) => x.pide);
  return SABERES.map(([nombre, re, enCV]) => ({ nombre, n: textos.filter((t) => re.test(t)).length, de, tienes: (enCV ?? re).test(texto) || (nombre === "Licencia de conducir" && !!cv.licencia.trim()) })).filter((x) => x.n >= Math.max(2, de * 0.1)).sort((a, b) => b.n - a.n).slice(0, max);
}

// ───────── CV ordenado para una vacante ─────────

/** Reordena el CV para una vacante: primero lo que piden. No agrega nada que la persona no haya escrito. */
export function adaptarCV(cv: CV, x: Elegida): { cv: CV; cambios: string[] } {
  const pide = normalizar(`${x.job.titulo} ${x.job.requisitos.join(" ")} ${x.job.descripcion}`), cambios: string[] = [];
  const pesa = (t: string) => { const w = [...new Set(sueltas(t).filter((k) => k.length >= 4))]; return w.length ? w.filter((k) => pide.includes(k)).length / w.length : 0; };
  const orden = <T,>(xs: T[], f: (x: T) => number) => xs.map((v, i) => ({ v, i, p: f(v) })).sort((a, b) => b.p - a.p || a.i - b.i).map((o) => o.v);
  const hab = cv.habilidades.split(/,|\n/).map((h) => h.trim()).filter(Boolean), hab2 = orden(hab, pesa);
  if (hab2.join() !== hab.join()) cambios.push(`Tus habilidades empiezan por ${hab2.slice(0, 2).join(" y ")}, que es lo que mencionan.`);
  let movidos = 0;
  const experiencia = cv.experiencia.map((e) => { const l = lineasLogros(e.logros), n = orden(l, pesa); if (n.join() !== l.join()) movidos++; return { ...e, logros: n.join("\n") }; });
  if (movidos) cambios.push(movidos === 1 ? "En una experiencia puse arriba el logro más cercano a este puesto." : `En ${movidos} experiencias puse arriba el logro más cercano a este puesto.`);
  const titulo = x.job.titulo.replace(/\s*[-–|(].*$/, "").trim();
  const puesto = parecido(cv.puesto || titulo, titulo) >= 0.5 && titulo.length <= 60 ? titulo : cv.puesto;
  if (normalizar(puesto) !== normalizar(cv.puesto)) cambios.push(`El puesto que buscas dice «${puesto}», igual que la vacante.`);
  return { cv: { ...cv, puesto, habilidades: hab2.join(", "), experiencia }, cambios };
}

export const nombreDe = (job: Pick<Vacante, "empresa">) => (empresaOculta(job.empresa) ? "" : nombreEmpresa(job.empresa));
