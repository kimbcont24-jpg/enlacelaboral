import { claridad } from "@/lib/claridad";
import { nombreCorto, slug as slugDe } from "@/lib/empleos";
import { CONSULTORA, rankingEmpresas, type Sello } from "@/lib/motivar-empresas";
import type { Vacante } from "@/lib/vacantes";

/* ───────── El Pulso del empleo RD ─────────
 * Lo que se mueve en el mercado laboral, sacado SOLO de las vacantes publicadas (la misma lista de la CDN):
 * nada se escribe a mano ni se inventa. Cada aviso lleva su fecha y una acción útil (ver vacantes, ver la empresa,
 * activar alerta). No es un muro de bienvenidas: es información para decidir.
 * Pendiente (fase 2, necesita una función pública en la base): contrataciones confirmadas y perfiles reclamados.
 */

export type TipoPulso = "zona" | "contratando" | "clara" | "dato";

export type AvisoPulso = {
  id: string;
  tipo: TipoPulso;
  /** ISO: cuándo pasó (la vacante más reciente que lo provoca). */
  fecha: string;
  titulo: string;
  texto: string;
  area?: string;
  provincia?: string;
  empresa?: { nombre: string; slug: string };
  /** Destino principal: página de empleos (/empleos/<slug>) o vacante (/vacantes/<id>). */
  enlace: { t: string; empleos?: string; vacante?: string };
  /** Para «Activar alerta» con el área y la provincia ya puestas. */
  alerta?: { area?: string; provincia?: string };
  cifra?: string;
};

export type Reconocida = { tipo: "estrella" | "sello"; nombre: string; slug: string; detalle: string; sello?: Sello };

export type Pulso = { avisos: AvisoPulso[]; reconocidas: Reconocida[]; nuevas7: number; empresas7: number; provincias7: number; conSueldo7: number; generado: string };

const DIA = 86_400_000;
const ZONA_RD = "America/Santo_Domingo";
const diaRD = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONA_RD }).format(new Date(iso));
const empresaValida = (e: string) => e !== "Empresa no indicada" && !/confidencial/i.test(e);
const mas = <T,>(a: T[], f: (x: T) => string) => { const m = new Map<string, number>(); for (const x of a) m.set(f(x), (m.get(f(x)) ?? 0) + 1); return [...m.entries()].sort((x, y) => y[1] - x[1]); };
const nuevaPrimero = (a: Vacante, b: Vacante) => b.creado.localeCompare(a.creado);
const listaHumana = (n: string[]) => (n.length <= 1 ? n.join("") : `${n.slice(0, -1).join(", ")} y ${n[n.length - 1]}`);
const rd = (n: number) => `RD$${Math.round(n).toLocaleString("en-US")}`;

export function armarPulso(todas: Vacante[], ahora = Date.now()): Pulso {
  const conFecha = todas.filter((j) => j.creado && !Number.isNaN(Date.parse(j.creado)));
  const semana = conFecha.filter((j) => ahora - Date.parse(j.creado) <= 7 * DIA).sort(nuevaPrimero);
  const avisos: AvisoPulso[] = [];

  // 1 · Zonas en movimiento: por día y provincia, desde 4 vacantes nuevas.
  const porDiaZona = new Map<string, Vacante[]>();
  for (const j of semana) {
    if (!j.provincia || /^toda/i.test(j.provincia)) continue;
    const k = `${diaRD(j.creado)}|${j.provincia}`;
    porDiaZona.set(k, [...(porDiaZona.get(k) ?? []), j]);
  }
  // Máximo 6 zonas por día (las de más movimiento), para que no tapen los demás avisos.
  const zonasPorDia = new Map<string, number>();
  for (const [k, js] of [...porDiaZona.entries()].sort((a, b) => b[1].length - a[1].length)) {
    const dia = k.split("|")[0]!;
    if (js.length < 4 || (zonasPorDia.get(dia) ?? 0) >= 6) continue;
    zonasPorDia.set(dia, (zonasPorDia.get(dia) ?? 0) + 1);
    const prov = js[0]!.provincia;
    const corto = nombreCorto(prov);
    const empresas = mas(js.filter((j) => empresaValida(j.empresa)), (j) => j.empresa).slice(0, 3).map(([e]) => e);
    const areaTop = mas(js, (j) => j.area)[0]?.[0];
    avisos.push({
      id: `zona-${k}`, tipo: "zona", fecha: js[0]!.creado, provincia: prov,
      titulo: `+${js.length} vacantes nuevas en ${corto}`,
      texto: empresas.length ? `Hay vacantes de ${listaHumana(empresas)}${js.length > empresas.length ? " y otras" : ""}.${areaTop ? ` Lo que más se busca: ${areaTop}.` : ""}` : `Lo que más se busca: ${areaTop ?? "varias áreas"}.`,
      enlace: { t: `Ver empleos en ${corto}`, empleos: slugDe(corto) },
      alerta: { provincia: prov },
      cifra: `+${js.length}`,
    });
  }

  // 2 · Empresas contratando fuerte: 3 o más vacantes nuevas en la semana.
  const porEmpresa = new Map<string, Vacante[]>();
  for (const j of semana) {
    if (!empresaValida(j.empresa) || (!!j.recluta || CONSULTORA.test(j.empresa))) continue;
    const k = slugDe(j.empresa);
    porEmpresa.set(k, [...(porEmpresa.get(k) ?? []), j]);
  }
  for (const [k, js] of porEmpresa) {
    if (js.length < 3) continue;
    const provs = mas(js, (j) => nombreCorto(j.provincia)).map(([p]) => p);
    const conSueldo = js.filter((j) => j.salarioMin > 0).length;
    const puestos = mas(js, (j) => j.titulo).slice(0, 2).map(([t]) => t);
    avisos.push({
      id: `contratando-${k}-${diaRD(js[0]!.creado)}`, tipo: "contratando", fecha: js[0]!.creado,
      empresa: { nombre: js[0]!.empresa, slug: k }, area: mas(js, (j) => j.area)[0]?.[0],
      titulo: `${js[0]!.empresa} abrió ${js.length} vacantes esta semana`,
      texto: `${listaHumana(puestos)}${js.length > puestos.length ? " y más" : ""}, en ${listaHumana(provs.slice(0, 3))}.${conSueldo ? ` ${conSueldo === js.length ? "Todas dicen" : `${conSueldo} dicen`} el sueldo.` : ""}`,
      enlace: { t: "Ver la empresa" },
      cifra: String(js.length),
    });
  }

  // 3 · Vacantes claras: las 6 señales de claridad completas (sueldo, empresa, requisitos, funciones, cómo aplicar, fuente).
  //     Una por empresa y por día, para que no lo llene una sola.
  const vistas = new Set<string>();
  for (const j of semana) {
    if (!empresaValida(j.empresa) || j.salarioMin <= 0) continue;
    const c = claridad(j);
    if (c.puntos !== c.total) continue;
    const k = `${slugDe(j.empresa)}|${diaRD(j.creado)}`;
    if (vistas.has(k)) continue;
    vistas.add(k);
    const viaConsultora = (!!j.recluta || CONSULTORA.test(j.empresa));
    const sueldo = j.salarioMax && j.salarioMax > j.salarioMin ? `${rd(j.salarioMin)} a ${rd(j.salarioMax)}` : rd(j.salarioMin);
    avisos.push({
      id: `clara-${j.id}`, tipo: "clara", fecha: j.creado, area: j.area, provincia: j.provincia,
      // Si llega por una consultora («Empresa X (vía Y)») no hay página de empresa a la que mandar.
      empresa: viaConsultora ? undefined : { nombre: j.empresa, slug: slugDe(j.empresa) },
      titulo: `${j.titulo} en ${j.empresa}`,
      texto: `Vacante clara: dice el sueldo (${sueldo}), los requisitos, las funciones y cómo aplicar. ${nombreCorto(j.provincia)}.`,
      enlace: { t: "Ver la vacante", vacante: j.id },
      alerta: { area: j.area, provincia: j.provincia },
      cifra: sueldo,
    });
  }

  // 4 · Dato de la semana por área: cuántas dicen el sueldo y el piso típico (mediana del mínimo), desde 12 vacantes.
  for (const [area, n] of mas(semana, (j) => j.area).slice(0, 6)) {
    if (n < 12 || /^otr/i.test(area)) continue; // «Otros» no dice nada útil
    const js = semana.filter((j) => j.area === area);
    const con = js.filter((j) => j.salarioMin > 0).map((j) => j.salarioMin).sort((a, b) => a - b);
    const pct = Math.round((con.length / js.length) * 100);
    const mediana = con.length >= 5 ? con[Math.floor(con.length / 2)]! : 0;
    avisos.push({
      id: `dato-${slugDe(area)}-${diaRD(new Date(ahora).toISOString())}`, tipo: "dato", fecha: js[0]!.creado, area,
      titulo: `${area}: ${n} vacantes nuevas en 7 días`,
      texto: `${pct}% dice el sueldo${mediana ? `; el sueldo de entrada más común ronda ${rd(mediana)}` : ""}. ${pct >= 50 ? "Buena señal para negociar con datos." : "Pregunta el sueldo antes de la entrevista: es tu derecho saberlo."}`,
      enlace: { t: `Ver empleos de ${area}`, empleos: slugDe(area) },
      alerta: { area },
      cifra: `${pct}%`,
    });
  }

  avisos.sort((a, b) => b.fecha.localeCompare(a.fecha));

  // Reconocidas ahora: Empresa estrella (3+ vacantes destacadas vigentes) y sellos Oro y Plata del mes.
  const reconocidas: Reconocida[] = [];
  const destacadas = conFecha.filter((j) => j.destacada && empresaValida(j.empresa) && (!j.destacadaHasta || Date.parse(j.destacadaHasta) > ahora));
  for (const [nombre, n] of mas(destacadas, (j) => j.empresa)) if (n >= 3) reconocidas.push({ tipo: "estrella", nombre, slug: slugDe(nombre), detalle: `${n} vacantes destacadas` });
  for (const f of rankingEmpresas(todas)) {
    if (f.sello && (f.sello.nivel === "oro" || f.sello.nivel === "plata")) reconocidas.push({ tipo: "sello", nombre: f.nombre, slug: f.slug, detalle: `Sello ${f.sello.t} · ${f.puntaje} de 100`, sello: f.sello });
    if (reconocidas.length >= 14) break;
  }

  return {
    avisos: avisos.slice(0, 80), reconocidas,
    nuevas7: semana.length,
    empresas7: new Set(semana.filter((j) => empresaValida(j.empresa)).map((j) => slugDe(j.empresa))).size,
    provincias7: new Set(semana.map((j) => j.provincia).filter((p) => p && !/^toda/i.test(p))).size,
    conSueldo7: semana.length ? Math.round((semana.filter((j) => j.salarioMin > 0).length / semana.length) * 100) : 0,
    generado: new Date(ahora).toISOString(),
  };
}

export const TIPOS_PULSO: { tipo: TipoPulso; t: string; color: string; fondo: string }[] = [
  { tipo: "zona", t: "Zona en movimiento", color: "#1557c4", fondo: "#e6f0ff" },
  { tipo: "contratando", t: "Contratando fuerte", color: "#7a3b0f", fondo: "#fde9d6" },
  { tipo: "clara", t: "Vacante clara", color: "#0f7a43", fondo: "#e2f5ea" },
  { tipo: "dato", t: "Dato de la semana", color: "#5b2a86", fondo: "#efe5fa" },
];
