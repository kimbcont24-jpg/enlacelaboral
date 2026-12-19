// Lo que la portada muestra arriba, calculado en el servidor y metido dentro de la página (19 dic 2026).
//
// Antes, el pulso del empleo, las vacantes de hoy, las tarjetas junto al buscador y el total solo aparecían
// cuando el navegador terminaba de bajar y procesar la lista completa (≈500 KB): en un celular eso eran varios
// segundos mirando huecos, y al llegar todo se movía de sitio. Ahora el servidor, que ya tiene la lista en memoria,
// hace esas mismas cuentas y las manda con la página. Cuando la lista llega al navegador, todo sigue igual que
// siempre (misma lógica, mismos componentes) y nada salta.
import { fechaPulso, calcularPulso, type CifrasPulso } from "@/components/site/PulsoHoy";
import { fechaLargaRD, NUEVAS_EN_PORTADA, type ResumenDia } from "@/components/site/NuevasHoy";
import { terminosSemana, terminosValidos } from "@/lib/busquedas";
import { contenidoSitio } from "@/lib/contenido-sitio";
import { aPortada, elegirPortada, portadaPorDefecto } from "@/lib/portada";
import { esDeLinkedIn, fetchPublicadas, nuevasPorDia, type Vacante } from "@/lib/vacantes";

export type PaquetePortada = {
  total: number;
  provincias: number;
  pulso: CifrasPulso | null;
  fechaCorta: string;
  hoy: Vacante[];
  ayer: Vacante[];
  resumenDia: ResumenDia;
  /** Las 12 de «Empleos recientes» para quien no ha dicho qué busca. */
  recientes: Vacante[];
  /** Las tarjetas grandes junto al buscador (computadora). */
  tarjetas: Vacante[];
  /** «Lo más buscado esta semana», ya comprobado contra las vacantes abiertas. Vacío = se muestran las de siempre. */
  buscado: string[];
};

const ESPERA_MS = 1500;
const MEMORIA_MS = 60_000;
const limite = <T,>(p: Promise<T>, ms: number, si: T): Promise<T> => Promise.race([p, new Promise<T>((ok) => setTimeout(() => ok(si), ms))]);

let buscadoMemo: { hasta: number; p: Promise<string[]> } | null = null;
/** Los términos de la semana se guardan 15 minutos (igual que en el navegador). Si la base falla, sin términos. */
function terminos(): Promise<string[]> {
  if (!buscadoMemo || buscadoMemo.hasta < Date.now()) {
    const p = terminosSemana().catch(() => [] as string[]);
    buscadoMemo = { hasta: Date.now() + 15 * 60_000, p };
  }
  return buscadoMemo.p;
}

async function armar(): Promise<PaquetePortada | null> {
  const jobs = await fetchPublicadas();
  if (!jobs.length) return null;
  // Lo que no es la lista tiene su propia espera corta: si tarda, la portada sale con lo de siempre en ese punto.
  const [contenido, semana] = await Promise.all([limite(contenidoSitio().catch(() => null), 800, null), limite(terminos(), 800, [] as string[])]);
  const ahora = Date.now();
  const delDia = nuevasPorDia(jobs);
  // Mismo criterio que la portada: «Empleos recientes» no repite las que ya salen en la fila del día ni trae las de LinkedIn.
  const enFila = new Set((delDia.hoy.length ? delDia.hoy : delDia.ayer).slice(0, NUEVAS_EN_PORTADA).map((j) => j.id));
  const recientes = jobs.filter((j) => !esDeLinkedIn(j) && !enFila.has(j.id)).slice(0, 12);
  const portada = contenido ? aPortada(contenido) : { config: portadaPorDefecto, aliadasAMano: [] as string[] };
  const provincias = new Set<string>();
  for (const j of jobs) provincias.add(j.provincia);
  return {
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
  };
}

let memo: { hasta: number; p: Promise<PaquetePortada | null> } | null = null;

/** Solo servidor. Se guarda 1 minuto; si la lista tarda más de 1.5 s, la portada sale como antes (sin paquete). */
export async function paquetePortada(): Promise<PaquetePortada | null> {
  if (typeof window !== "undefined") return null;
  if (!memo || memo.hasta < Date.now()) {
    const p = armar().catch(() => null);
    const esta = { hasta: Date.now() + MEMORIA_MS, p };
    memo = esta;
    void p.then((v) => { if (!v && memo === esta) memo = null; });
  }
  return limite(memo.p, ESPERA_MS, null);
}
