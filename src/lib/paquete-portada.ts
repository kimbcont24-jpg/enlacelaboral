// Lo que la portada muestra, calculado en el servidor y metido dentro de la página (19 dic 2026; ampliado el 22 dic).
//
// Antes, el pulso del empleo, las vacantes de hoy, las tarjetas junto al buscador y el total solo aparecían
// cuando el navegador terminaba de bajar y procesar la lista completa (≈400 KB): en un celular eso eran varios
// segundos mirando huecos, y al llegar todo se movía de sitio.
//
// 22 dic 2026 · Con el inicio nuevo, el servidor manda también lo de más abajo ya contado (secciones, áreas, niveles,
// provincias, observatorio, ferias, duelo, ranking y blog). Así el inicio no baja la lista completa: la pide solo cuando
// la persona busca, filtra o quiere ver más (ver useVacantesSi en lib/vacantes).
import { fechaPulso, calcularPulso, type CifrasPulso } from "@/components/site/PulsoHoy";
import { fechaLargaRD, NUEVAS_EN_PORTADA, type ResumenDia } from "@/components/site/NuevasHoy";
import { articulosPublicados, categoria, minutosLectura } from "@/lib/blog";
import { esBilingue } from "@/lib/bilingue";
import { terminosSemana, terminosValidos } from "@/lib/busquedas";
import { NIVELES_INFO, nivelDe } from "@/lib/clasificacion";
import { esSectorPublico } from "@/lib/colecciones";
import { contenidoSitio } from "@/lib/contenido-sitio";
import { cargarPool } from "@/lib/duelo";
import { nombreCorto, slug } from "@/lib/empleos";
import { esEnlaceYa } from "@/lib/enlace-ya";
import { esGestionHumana } from "@/lib/gestion-humana";
import { enCamino } from "@/lib/inclusion";
import { esIndustrial } from "@/lib/industria";
import { organizadorDe, ubicacion, type Jornada } from "@/lib/jornadas";
import { esDirectivo, esMandoMedio } from "@/lib/liderazgo";
import { resumirClaras } from "@/lib/motivar-empresas";
import { fetchObservatorio, mesPortada } from "@/lib/observatorio";
import { aPortada, elegirPortada, portadaPorDefecto } from "@/lib/portada";
import { esPrimerEmpleo } from "@/lib/primer-empleo";
import { contarParaTodos, type ResumenParaTodos } from "@/lib/para-todos";
import { proyectar } from "@/lib/rd-mapa";
import { esRemotoOHibrido } from "@/lib/remoto";
import { esSalud } from "@/lib/salud";
import { esTech } from "@/lib/tech";
import { esTuristica } from "@/lib/turismo";
import { esDeLinkedIn, fetchPublicadas, nuevasPorDia, SITIO, type Vacante } from "@/lib/vacantes";
import { supabase } from "@/integrations/supabase/client";

/** [cómo se muestra, cuántas vacantes, a qué página de /empleos lleva] */
export type Cuenta = [nombre: string, vacantes: number, slug: string];
export type ConteosInicio = {
  areas: Cuenta[]; otrasAreas: [cuantas: number, vacantes: number];
  niveles: Cuenta[];
  provincias: Cuenta[]; otrasProvincias: number;
  /** Por ruta de la sección: { "/turismo": 313, … } */
  secciones: Record<string, number>;
  estado: [total: number, semana: number];
  caminos: Record<string, number>;
  /** El podio de «vacantes claras»: [slug, nombre, sello, puntos] */
  podio: [slug: string, nombre: string, sello: string, puntos: number][];
  conSello: number;
};
export type FeriaInicio = { id: string; titulo: string; quien: string; provincia: string; fecha: string; /** Lugar en el mapa, en % del dibujo. */ x: number; y: number };
export type ObservatorioInicio = { mes: string; enCurso: boolean; total: number; empresas: number; pctSalario: number; p25: number | null; p75: number | null; dias: number[] };
export type ArticuloInicio = { slug: string; titulo: string; tema: string; min: number };

export type PaquetePortada = {
  /** Cuándo se armó: si la página llega vieja de la CDN, el navegador pide una al día (/api/portada). */
  hora: number;
  total: number;
  provincias: number;
  pulso: CifrasPulso | null;
  fechaCorta: string;
  hoy: Vacante[];
  ayer: Vacante[];
  resumenDia: ResumenDia;
  /** Las primeras de «Más empleos recientes» para quien no ha dicho qué busca. */
  recientes: Vacante[];
  /** Las tarjetas grandes junto al buscador (computadora). */
  tarjetas: Vacante[];
  /** «Lo más buscado esta semana», ya comprobado contra las vacantes abiertas. Vacío = se muestran las de siempre. */
  buscado: string[];
  conteos: ConteosInicio;
  /** Lo que no sale de la lista. null = no llegó a tiempo: esa parte se muestra sin el dato. */
  ferias: FeriaInicio[] | null;
  observatorio: ObservatorioInicio | null;
  /** Varios duelos listos: el navegador enseña uno distinto en cada visita. */
  duelos: [una: string, otra: string, sector: string][];
  blog: ArticuloInicio[];
};

/** Cuántas trae la cuadrícula de «Más empleos recientes» (en computadora; en celular se ven las 4 primeras). */
export const RECIENTES_EN_PORTADA = 8;

const ESPERA_MS = 1500;
const MEMORIA_MS = 60_000;
const limite = <T,>(p: Promise<T>, ms: number, si: T): Promise<T> => Promise.race([p, new Promise<T>((ok) => setTimeout(() => ok(si), ms))]);

/** Guarda en memoria lo que cambia poco. Si falla o viene vacío, se vuelve a pedir pronto. */
function guardado<T>(minutos: number, traer: () => Promise<T>, vacio: T): () => Promise<T> {
  let memo: { hasta: number; p: Promise<T> } | null = null;
  return () => {
    if (!memo || memo.hasta < Date.now()) {
      const esta: { hasta: number; p: Promise<T> } = { hasta: Date.now() + minutos * 60_000, p: Promise.resolve(vacio) };
      esta.p = traer().catch(() => { esta.hasta = Math.min(esta.hasta, Date.now() + 60_000); return vacio; });
      memo = esta;
    }
    return memo.p;
  };
}

/** Los términos de la semana se guardan 15 minutos (igual que en el navegador). Si la base falla, sin términos. */
const terminos = guardado(15, terminosSemana, [] as string[]);

/** Las dos ferias más próximas, con su lugar en el mapa de la portada (el dibujo mide 810 × 566 y empieza en 160, 25). */
const ferias = guardado(10, async (): Promise<FeriaInicio[] | null> => {
  const { data, error } = await supabase.rpc("ferias_publicas" as never, { p_id: null, p_pasadas: false } as never);
  if (error) throw error;
  return ((data ?? []) as unknown as Jornada[]).slice(0, 2).map((j) => {
    const [x, y] = proyectar(...(ubicacion(j) ?? [18.4861, -69.9312]));
    return { id: j.id, titulo: j.titulo.replace(/^Feria de empleo:\s*/i, ""), quien: organizadorDe(j), provincia: nombreCorto(j.provincia), fecha: j.fecha, x: Math.round((x - 160) / 0.81) / 10, y: Math.round((y - 25) / 0.566) / 10 };
  });
}, null as FeriaInicio[] | null);

/** Los números del mes salen de /api/observatorio, que ya está guardado en la CDN: la base no se toca. */
const observatorio = guardado(60, async (): Promise<ObservatorioInicio | null> => {
  const o = await fetchObservatorio(mesPortada(), SITIO);
  if (!o || !o.total) throw new Error("sin observatorio");
  return { mes: o.mes, enCurso: o.enCurso, total: o.total, empresas: o.empresas, pctSalario: Math.round(o.pctSalario), p25: o.p25, p75: o.p75, dias: o.dias };
}, null as ObservatorioInicio | null);

const DUELOS = 8;
/** Duelos entre empresas del mismo sector, al azar (cambian cada 10 minutos y, entre ellos, en cada visita). */
const duelos = guardado(10, async (): Promise<PaquetePortada["duelos"]> => {
  const pool = await cargarPool();
  if (pool.length < 2) throw new Error("sin empresas");
  const libres = [...pool].sort(() => Math.random() - 0.5);
  const salen: PaquetePortada["duelos"] = [];
  while (libres.length > 1 && salen.length < DUELOS) {
    const a = libres.pop()!;
    const i = libres.findIndex((e) => e.sector === a.sector);
    if (i >= 0) salen.push([a.nombre, libres.splice(i, 1)[0]!.nombre, a.sector]);
  }
  return salen;
}, [] as PaquetePortada["duelos"]);

const blog = guardado(30, async () => (await articulosPublicados(3)).map((a) => ({ slug: a.slug, titulo: a.titulo, tema: categoria(a.categoria).t, min: minutosLectura(a.contenido) })), [] as ArticuloInicio[]);

/** Qué vacantes entran en cada sección: las mismas reglas de su página. Una sección nueva sin regla aquí sale sin número. */
const REGLAS: Record<string, (j: Vacante) => boolean> = {
  "/turismo": esTuristica, "/industria": esIndustrial, "/salud": esSalud, "/bilingue": esBilingue, "/tech": esTech, "/remoto": esRemotoOHibrido,
  "/directo": esEnlaceYa, "/consultoras": (j) => !!j.recluta, "/gestion-humana": esGestionHumana, "/primer-empleo": esPrimerEmpleo, "/mandos-medios": esMandoMedio, "/directivos": esDirectivo,
};
/** «La Altagracia (Punta Cana)» → «Punta Cana, La Altagracia»: la gente busca por el lugar que conoce. */
const lugarPrimero = (p: string) => p.replace(/^(.+?)\s*\((.+)\)$/, "$2, $1");

function contar(jobs: Vacante[]): ConteosInicio {
  const por = (f: (j: Vacante) => string) => { const m = new Map<string, number>(); for (const j of jobs) { const k = f(j); m.set(k, (m.get(k) ?? 0) + 1); } return [...m].sort((a, b) => b[1] - a[1]); };
  const suma = (l: Cuenta[]) => l.reduce((s, x) => s + x[1], 0);
  const areas = por((j) => j.area), ar = areas.filter(([a]) => a && a !== "Otros").slice(0, 11).map(([a, n]): Cuenta => [a, n, slug(a)]);
  const pr = por((j) => j.provincia).filter(([p]) => p && p !== "Toda República Dominicana").slice(0, 10).map(([p, n]): Cuenta => [lugarPrimero(p), n, slug(nombreCorto(p))]);
  const niveles = new Map(por((j) => nivelDe(j)));
  const ni = NIVELES_INFO.map((n): Cuenta => [n.seccion, niveles.get(n.nivel) ?? 0, n.slug]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const estado = jobs.filter(esSectorPublico), semana = Date.now() - 7 * 864e5;
  const claras = resumirClaras(jobs);
  return {
    areas: ar, otrasAreas: [areas.length - ar.length, jobs.length - suma(ar)],
    niveles: ni,
    provincias: pr, otrasProvincias: jobs.length - suma(pr),
    secciones: Object.fromEntries(Object.entries(REGLAS).map(([ruta, f]) => [ruta, jobs.filter(f).length])),
    estado: [estado.length, estado.filter((j) => Date.parse(j.creado) >= semana).length],
    caminos: Object.fromEntries(["primer-empleo", "estudiantes", "horario-flexible"].map((c) => [c, jobs.filter((j) => enCamino(j, c)).length])),
    podio: claras.podio.map((f) => [f.slug, f.nombre, f.sello?.t ?? "", f.puntaje]),
    conSello: claras.total,
  };
}
/** Contar por sección lee los textos de las vacantes: se hace una vez cada 10 minutos, no en cada página. */
let conteosMemo: { hasta: number; total: number; v: ConteosInicio } | null = null;
function conteos(jobs: Vacante[]): ConteosInicio {
  if (!conteosMemo || conteosMemo.hasta < Date.now() || conteosMemo.total !== jobs.length) conteosMemo = { hasta: Date.now() + 10 * 60_000, total: jobs.length, v: contar(jobs) };
  return conteosMemo.v;
}

async function armar(): Promise<PaquetePortada | null> {
  // Lo que no es la lista tiene su propia espera corta y va en paralelo: si tarda, la portada sale con lo de siempre en ese punto.
  const resto = Promise.all([limite(contenidoSitio().catch(() => null), 1000, null), limite(terminos(), 1000, []), limite(ferias(), 1000, null), limite(observatorio(), 1100, null), limite(duelos(), 1000, []), limite(blog(), 1000, [])]);
  const jobs = await fetchPublicadas();
  if (!jobs.length) return null;
  const [contenido, semana, lasFerias, elMes, losDuelos, articulos] = await resto;
  const ahora = Date.now();
  const delDia = nuevasPorDia(jobs);
  // Mismo criterio que la portada: «Más empleos recientes» no repite las que ya salen en la fila del día ni trae las de LinkedIn.
  const enFila = new Set((delDia.hoy.length ? delDia.hoy : delDia.ayer).slice(0, NUEVAS_EN_PORTADA).map((j) => j.id));
  const recientes = jobs.filter((j) => !esDeLinkedIn(j) && !enFila.has(j.id)).slice(0, RECIENTES_EN_PORTADA);
  const portada = contenido ? aPortada(contenido) : { config: portadaPorDefecto, aliadasAMano: [] as string[] };
  const provincias = new Set<string>();
  for (const j of jobs) provincias.add(j.provincia);
  return {
    hora: ahora,
    total: jobs.length,
    provincias: provincias.size,
    pulso: calcularPulso(jobs),
    fechaCorta: fechaPulso(ahora),
    // De cada día viajan solo las tarjetas que se muestran. Las de ayer, solo si hoy aún no ha entrado ninguna.
    hoy: delDia.hoy.slice(0, NUEVAS_EN_PORTADA),
    ayer: delDia.hoy.length ? [] : delDia.ayer.slice(0, NUEVAS_EN_PORTADA),
    resumenDia: { nHoy: delDia.hoy.length, nAyer: delDia.ayer.length, fechaHoy: fechaLargaRD(ahora), fechaAyer: fechaLargaRD(ahora - 864e5) },
    recientes,
    tarjetas: elegirPortada(jobs, portada.config, portada.aliadasAMano).map((x) => x.job),
    buscado: terminosValidos(semana, jobs),
    conteos: conteos(jobs),
    ferias: lasFerias, observatorio: elMes, duelos: losDuelos, blog: articulos,
  };
}

let memo: { hasta: number; p: Promise<PaquetePortada | null> } | null = null;

/** Solo servidor. Se guarda 1 minuto; si tarda más de la cuenta, la portada sale sin paquete y el navegador lo pide aparte. */
export async function paquetePortada(espera = ESPERA_MS): Promise<PaquetePortada | null> {
  if (typeof window !== "undefined") return null;
  if (!memo || memo.hasta < Date.now()) {
    const p = armar().catch(() => null);
    const esta = { hasta: Date.now() + MEMORIA_MS, p };
    memo = esta;
    void p.then((v) => { if (!v && memo === esta) memo = null; });
  }
  return limite(memo.p, espera, null);
}

// ── /empleo-para-todos (22 dic 2026) ──
/** Los números y las primeras vacantes de cada caso, ya contados. Se guarda 10 minutos: leer el texto de toda la lista toma su tiempo. */
const paraTodos = guardado(10, async (): Promise<ResumenParaTodos | null> => {
  const jobs = await fetchPublicadas();
  if (!jobs.length) throw new Error("sin vacantes");
  return contarParaTodos(jobs);
}, null as ResumenParaTodos | null);
/** Solo servidor. Si tarda, la página sale sin los números y el navegador los pide aparte (/api/para-todos). */
export const resumenParaTodos = (espera = ESPERA_MS) => limite(paraTodos(), espera, null);
