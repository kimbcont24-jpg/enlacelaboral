import { supabase } from "@/integrations/supabase/client";
import { enlaceDe, miniDe } from "@/components/admin/CompartirGrupos";
import { sinTildes } from "@/lib/buscar";
import { directorioEmpresas, filasHistorial, type FilaHistorial } from "@/lib/directorio-empresas";
import { frasesEmpresa, frasesGrupo, frasesNota, frasesPagina, frasesVacante, type Frase } from "@/lib/frases-compartir";
import { directorioFijo } from "@/lib/directorio-fijo";
import { nombreCorto, slug } from "@/lib/empleos";
import { claveGrupo, disenosDe, marcaEnlace, principalDe, type Canal, type Diseno } from "@/lib/grupos-enlace";
import { esMuyBuscada } from "@/lib/contratando-ahora";
import { hoyRD, MINIMO, todasLasCombinaciones, todasLasFichas, type Ficha, type Historia } from "@/lib/grupos-panel";
import { mesesObservatorio, nombreMes } from "@/lib/observatorio";
import { imagenArticulo, imagenDeVacante, imagenLanding, miniaturaLanding } from "@/lib/og-meta";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { TALENTO_LISTO_ACTIVO } from "@/lib/talento-listo-flag";
import { SITIO, type Vacante } from "@/lib/vacantes";
import { esPagina, estadoModelo, imagenModelo, modelosDe, PRINCIPAL } from "@/lib/variantes";
import { VITRINA_ACTIVA } from "@/lib/vitrina-flag";

/** Admin → Crecer → Todos los diseños (24 dic 2026): todo lo que Enlace dibuja para compartir, con su miniatura y su enlace. */
export type Familia = "empresas" | "vacantes" | "instagram" | "paginas" | "estados" | "blog" | "provincia" | "oficio" | "area" | "oportunidad" | "combinacion";
export const FAMILIAS: [Familia, string][] = [["empresas", "Empresas"], ["vacantes", "Vacantes"], ["instagram", "Vacantes para Instagram"], ["paginas", "Páginas"], ["estados", "Estados de WhatsApp"], ["blog", "Blog"], ["provincia", "Provincias"], ["oficio", "Oficios"], ["area", "Áreas"], ["oportunidad", "Oportunidades y niveles"], ["combinacion", "Combinaciones"]];
export type Pieza = {
  id: string; familia: Familia; nombre: string; detalle: string; mini: string; grande: string;
  enlace: (c: Canal) => string;
  /** Mensajes listos para copiar. */
  frases: (c: Canal, enlace: string) => Frase[];
  /** Palabras por las que se encuentra, sin tildes. */
  busca: string;
  /** Empresas a las que pertenece (la que contrata y la consultora). */
  empresas?: string[];
  grupo?: { f: Ficha; d: Diseno };
  emp?: Empresa;
  /** Número de diseño, en grupos y empresas. */
  modelo?: number;
  /** La página todavía no está abierta al público. */
  oculta?: boolean;
};

const n = (x: number) => x.toLocaleString("es-DO");
const cuantas = (x: number) => (x === 1 ? "1 vacante" : `${n(x)} vacantes`);
const local = (u: string) => u.replace(SITIO, "");
const con = (ruta: string) => (c: Canal) => `${SITIO}${ruta}?c=${c}`;

/** [archivo, nombre, ruta, oculta] */
const PAGINAS: [string, string, string, boolean?][] = [
  ["portada", "Inicio", "/"], ["vacantes", "Todas las vacantes", "/vacantes"], ["empresas", "Para empresas", "/empresas"], ["empresas-contratando", "Empresas contratando", "/empresas-contratando"], ["empresas-claras", "Empresas claras", "/empresas-claras"], ["empresas-sonadas", "Empresas soñadas", "/empresas-sonadas"],
  ["duelo", "Duelo de empresas", "/duelo"], ["consultoras", "Consultoras", "/consultoras"], ["gestion-humana", "Gestión Humana", "/gestion-humana"], ["directo", "Enlace Directo", "/directo"], ["banco-de-talento", "Banco de Talento", "/banco-de-talento"], ["cv", "Crea tu CV", "/cv"],
  ["entrevista", "Practica tu entrevista", "/entrevista"], ["insignias", "Insignias", "/insignias"], ["salarios", "Salarios", "/salarios"], ["encuestas", "Encuestas", "/encuestas"], ["pulso", "Pulso del empleo", "/pulso"], ["jornadas", "Ferias de empleo", "/jornadas"], ["explorar", "Mapa del empleo", "/explorar"], ["descubrir", "Descubrir", "/descubrir"],
  ["herramientas", "Herramientas", "/herramientas"], ["salario-neto", "Salario neto", "/herramientas/salario-neto"], ["liquidacion", "Liquidación", "/herramientas/liquidacion"], ["regalia-pascual", "Regalía pascual", "/herramientas/regalia-pascual"], ["comparar-ofertas", "Comparar ofertas", "/herramientas/comparar-ofertas"], ["brujula", "Brújula", "/herramientas/brujula"], ["verificar-oferta", "Verificar una oferta", "/herramientas/verificar-oferta"], ["generador-flyers", "Generador de flyers", "/herramientas/generador-flyers"],
  ["recursos", "Recursos", "/recursos"], ["blog", "Blog «Entre líneas»", "/blog"], ["empleo-para-todos", "Empleo para todos", "/empleo-para-todos"], ["consegui-empleo", "Conseguí empleo", "/consegui-empleo"], ["cuenta", "Mi cuenta", "/cuenta"], ["alianzas", "Alianzas", "/alianzas"], ["nosotros", "Quiénes somos", "/nosotros"], ["contacto", "Contacto", "/contacto"], ["seguridad", "Seguridad", "/seguridad"], ["legal", "Legal", "/legal"],
  ["emprende", "Enlace Emprende", "/emprende", !VITRINA_ACTIVA], ["talento-listo", "Talento Listo", "/talento-listo", !TALENTO_LISTO_ACTIVO], ["impulso", "Impulso Laboral", "/impulso", !PAGOS_ACTIVOS],
];
const grandePagina = (id: string) => (id === "duelo" ? "/og/duelo.png" : id === "regalia-pascual" ? "/og/paginas/regalia-pascual.png?v=1" : `/og/paginas/${id}.png?v=${id === "insignias" || esPagina(id) && PRINCIPAL[id] ? 2 : 1}`);

/** Los demás modelos de una página: horizontales (con su enlace) y verticales para estados. */
const modelosPagina = (id: string, nombre: string, ruta: string, oculta?: boolean): Pieza[] => !esPagina(id) ? [] : modelosDe(id).flatMap((m) => {
  const comun = { nombre, frases: frasesPagina(id, nombre), oculta }, busca = sinTildes(`${nombre} ${id} ${m.nombre}`), out: Pieza[] = [];
  if (m.n > 1 && m.n !== PRINCIPAL[id]) { const u = imagenModelo(id, m.n); out.push({ ...comun, id: `p-${id}-${m.n}`, familia: "paginas", detalle: oculta ? "Sin publicar todavía" : m.nombre, mini: m.nombre === "Anterior" ? u : `${u}&m=1`, grande: u, enlace: (c) => `${SITIO}${ruta}?c=${c}${m.n}`, busca }); }
  if (m.alta) { const u = estadoModelo(id, m.n); out.push({ ...comun, id: `s-${id}-${m.n}`, familia: "estados", detalle: oculta ? "Sin publicar todavía" : m.nombre, mini: `${u}&m=1`, grande: u, enlace: con(ruta), busca: `${busca} estado` }); }
  return out;
});
const paginas = (): Pieza[] => [
  ...PAGINAS.flatMap(([id, nombre, ruta, oculta]): Pieza[] => [{ id: `p-${id}`, familia: "paginas", nombre, detalle: oculta ? "Sin publicar todavía" : local(SITIO + ruta), mini: `/og/mini/${id}.webp`, grande: grandePagina(id), enlace: con(ruta), frases: frasesPagina(id, nombre), busca: sinTildes(`${nombre} ${id}`), oculta }, ...modelosPagina(id, nombre, ruta, oculta)]),
  ...mesesObservatorio().flatMap((m) => ["", "-ig"].map((x): Pieza => ({ id: `obs-${m}${x}`, familia: x ? "instagram" : "paginas", nombre: `Observatorio, ${nombreMes(m)}`, detalle: x ? "Versión vertical" : `/observatorio/${m}`, mini: `/og/observatorio/${m}${x}.png?m=1`, grande: `/og/observatorio/${m}${x}.png`, enlace: con(`/observatorio/${m}`), frases: frasesPagina("observatorio", "Observatorio Laboral"), busca: sinTildes(`observatorio laboral ${nombreMes(m)}`) }))),
];

const deGrupo = (f: Ficha): Pieza[] => { const frases = frasesGrupo(f); return disenosDe(f.tipo, f.slug).map((d): Pieza => ({
  id: `g-${f.slug}-${d.n}`, familia: f.tipo, nombre: f.nombre, detalle: `${d.nombre} · ${cuantas(f.total)}`, mini: miniDe(f, d.n), grande: "", enlace: (c) => enlaceDe(f, c, d.n), frases, busca: sinTildes(`${f.nombre} ${f.titulo}`), grupo: { f, d: d.n }, modelo: d.n,
})); };

const deVacante = (v: Vacante): Pieza[] => {
  if (!/^[0-9a-f-]{36}$/i.test(v.id)) return []; // las del respaldo no tienen imagen propia
  const quien = [v.empresa, v.recluta ?? ""].filter(Boolean);
  const base = { nombre: v.titulo, enlace: con(`/vacantes/${v.id}`), frases: frasesVacante(v), busca: sinTildes(`${v.titulo} ${quien.join(" ")}`), empresas: quien.map(slug) };
  const grande = local(imagenDeVacante(v.id));
  return [
    { ...base, id: `v-${v.id}`, familia: "vacantes", detalle: `${v.empresa} · ${nombreCorto(v.provincia)}`, mini: `${grande}&m=1`, grande },
    { ...base, id: `ig-${v.id}`, familia: "instagram", detalle: v.empresa, mini: `/og/ig/${v.id}.png?m=1`, grande: `/og/ig/${v.id}.png` },
  ];
};
export type Via = "cuenta" | "formulario" | "envio";
export type Empresa = {
  slug: string; nombre: string; total: number; consultora: boolean; nuevas: number; conSueldo: number; sector: "publico" | "zona-franca" | "privado";
  /** Cuenta verificada en Enlace. */
  aliada: boolean;
  /** Tiene cuenta, pero falta verificarla. */
  porVerificar: boolean;
  /** Por dónde nos ha dado vacantes ella misma. Vacío: las cargó Enlace. */
  vias: Via[];
  persona: string; telefono: string;
};
/** De Kim o de su equipo: tienen su etiqueta normal, pero no se sugieren como «aliada de hoy». */
const PROPIAS = new Set(["neuro-stem-talent", "velvety", "enlace-rd"]);
const VETADA = /sisalril|superintendencia de salud y riesgos laborales/i;
const tel = (t: string | null) => { const m = /(?:1)?(8[024]9\d{7})/.exec((t ?? "").replace(/\D/g, "")); return m ? `1${m[1]}` : ""; };

type Cuenta = { id: string; nombre: string; perfil_slug: string | null; verificada: boolean; contacto_nombre: string | null; contacto_telefono: string | null };
type FilaVia = { via: string; etiquetas: string[] | null; empresa_id: string | null };
/** Quién tiene cuenta y quién nos ha dado vacantes (columna `via`, la llena la base). Solo lo puede leer la administradora. */
async function relaciones() {
  const [c, v, a] = await Promise.all([
    supabase.from("empresas").select("id,nombre,perfil_slug,verificada,contacto_nombre,contacto_telefono").limit(2000),
    supabase.from("vacantes").select("via,etiquetas,empresa_id" as never).in("via" as never, ["cuenta", "formulario", "envio"] as never).neq("estado", "rechazada").order("created_at", { ascending: false }).limit(1000),
    supabase.rpc("empresas_aliadas_slugs" as never),
  ]);
  if (c.error || v.error || a.error) throw c.error ?? v.error ?? a.error;
  const cuentas = ((c.data ?? []) as unknown as Cuenta[]).filter((x) => x.nombre?.trim() && x.nombre !== "Enlace RD" && !/\(prueba\)|\bdemo\b/i.test(x.nombre));
  const aliadas = new Set(((a.data ?? []) as unknown[]).map((x) => (typeof x === "string" ? x : String(Object.values(x as object)[0] ?? ""))));
  const vias = new Map<string, Set<Via>>(), porId = new Map(cuentas.map((x) => [x.id, x.perfil_slug ?? slug(x.nombre)]));
  for (const f of (v.data ?? []) as unknown as FilaVia[]) {
    const e = f.etiquetas?.find((t) => t.startsWith("m:empresa:"))?.slice(10) ?? "";
    for (const s of new Set([/confidencial/i.test(e) ? "" : slug(e), f.via === "cuenta" ? porId.get(f.empresa_id ?? "") ?? "" : ""])) if (s) vias.set(s, (vias.get(s) ?? new Set()).add(f.via as Via));
  }
  return { cuentas, aliadas, vias };
}

/** Las que tienen vacantes, las que ya publicaron, las del directorio fijo y las que tienen cuenta. `clasificadas`: falso si no se pudo leer quién es aliada. */
export async function empresasConDiseno(jobs: Vacante[]): Promise<{ lista: Empresa[]; clasificadas: boolean }> {
  const [historial, fijas, rel] = await Promise.all([
    Promise.resolve(supabase.rpc("directorio_historial" as never)).then((r) => (r as { data: FilaHistorial[] | null }).data ?? [], () => [] as FilaHistorial[]),
    directorioFijo(),
    relaciones().catch((e) => { console.error("relaciones", e); return null; }),
  ]);
  return { lista: unir(jobs, historial, fijas, rel), clasificadas: !!rel };
}
export function unir(jobs: Vacante[], historial: FilaHistorial[] = [], fijas: { empresa: string; sector: string | null }[] = [], rel: Awaited<ReturnType<typeof relaciones>> | null = null): Empresa[] {
  const activas = directorioEmpresas(jobs), m = new Map<string, Empresa>();
  const nueva = (s: string, nombre: string, x: Partial<Empresa> = {}): Empresa => ({ slug: s, nombre, total: 0, consultora: false, nuevas: 0, conSueldo: 0, sector: "privado", aliada: rel?.aliadas.has(s) ?? false, porVerificar: false, vias: [...(rel?.vias.get(s) ?? [])], persona: "", telefono: "", ...x });
  for (const f of [...activas, ...filasHistorial(historial, activas)]) m.set(f.slug, nueva(f.slug, f.nombre, { total: f.vacantes, consultora: f.recluta, nuevas: f.nuevas, conSueldo: f.conSueldo, sector: f.sector }));
  for (const f of fijas) { const s = slug(f.empresa ?? ""); if (s && !m.has(s)) m.set(s, nueva(s, f.empresa, { sector: f.sector === "publico" || f.sector === "zona-franca" ? f.sector : "privado" })); }
  for (const c of rel?.cuentas ?? []) {
    // Una cuenta puede llamarse distinto a sus vacantes: si ya está con cualquiera de sus dos nombres, es la misma.
    const s = [c.perfil_slug ?? "", slug(c.nombre)].find((x) => x && m.has(x)) ?? c.perfil_slug ?? slug(c.nombre), e = m.get(s) ?? nueva(s, c.nombre.trim());
    m.set(s, { ...e, aliada: e.aliada || c.verificada, porVerificar: !c.verificada, persona: c.contacto_nombre?.trim() ?? "", telefono: tel(c.contacto_telefono) });
  }
  return [...m.values()].filter((e) => !VETADA.test(e.nombre)).sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre, "es"));
}

/* ───────── Clases de empresa ───────── */
export type Clase = "aliadas" | "directo" | "despertar" | "buscadas" | "nuevas" | "sueldo" | "consultoras" | "estado" | "zonafranca" | "conquistar";
export const CLASES: { id: Clase; nombre: string; que: string; ronda: string; es: (e: Empresa) => boolean }[] = [
  { id: "aliadas", nombre: "Aliadas", que: "Tienen su cuenta verificada en Enlace. Son las primeras que hay que promocionar.", ronda: "🤝 *Empresas aliadas de Enlace Laboral con vacantes abiertas*", es: (e) => e.aliada },
  { id: "directo", nombre: "Publican directo", que: "Nos dieron sus vacantes ellas mismas: desde su cuenta, por el formulario, con su flyer o por correo o WhatsApp.", ronda: "✅ *Empresas que publican con Enlace Laboral*", es: (e) => e.vias.length > 0 },
  { id: "despertar", nombre: "Por despertar", que: "Ya confiaron en Enlace, pero hoy no tienen vacantes abiertas. Ábrelas y mándales el mensaje listo.", ronda: "", es: (e) => (e.aliada || e.porVerificar || e.vias.length > 0) && !e.total },
  { id: "buscadas", nombre: "Las que la gente quiere", que: "Marcas grandes y las más votadas. Atraen público aunque no sean aliadas.", ronda: "⭐ *¿Sueñas con trabajar en una de estas?*\nTienen vacantes abiertas hoy", es: (e) => esMuyBuscada(e.slug) },
  { id: "nuevas", nombre: "Con vacantes nuevas", que: "Tienen vacantes de los últimos 7 días.", ronda: "🆕 *Empresas con vacantes nuevas esta semana*", es: (e) => e.nuevas > 0 },
  { id: "sueldo", nombre: "Dicen el sueldo", que: "La mitad o más de sus vacantes trae el salario.", ronda: "💰 *Estas empresas dicen cuánto pagan*", es: (e) => e.total > 0 && e.conSueldo >= 50 },
  { id: "consultoras", nombre: "Consultoras", que: "Reclutan para sí o para sus clientes.", ronda: "🔎 *Firmas que están reclutando en RD*", es: (e) => e.consultora },
  { id: "estado", nombre: "Del Estado", que: "Instituciones públicas.", ronda: "🏛️ *Instituciones públicas con vacantes abiertas*", es: (e) => e.sector === "publico" },
  { id: "zonafranca", nombre: "Zonas francas", que: "Empresas de zona franca.", ronda: "🏭 *Zonas francas con vacantes abiertas*", es: (e) => e.sector === "zona-franca" },
  { id: "conquistar", nombre: "Por conquistar", que: "Tienen 5 vacantes o más, pero las cargaste tú. Mándales su página e invítalas a reclamar su perfil.", ronda: "", es: (e) => e.total >= 5 && !e.aliada && !e.porVerificar && !e.vias.length && !e.consultora && e.sector !== "publico" },
];
export const VIAS_TXT: Record<Via, string> = { cuenta: "Desde su cuenta", formulario: "Por el formulario", envio: "Por correo o WhatsApp" };

export const claveEmpresa = (s: string) => claveGrupo(`e-${s}`);
export type Sugerida = { e: Empresa; motivo: string };
/** Tres que ya confían en Enlace y una que atrae público. Ninguna se repite antes de 7 días. */
export function empresasDeHoy(lista: Empresa[], historia: Map<string, Historia>): Sugerida[] {
  const corte = hoyRD(6), h = (e: Empresa) => historia.get(claveEmpresa(e.slug)), libre = (e: Empresa) => e.total > 0 && !PROPIAS.has(e.slug) && (h(e)?.ultimo ?? "") < corte;
  const nota = (e: Empresa) => (h(e)?.veces ? 0 : 30) + (e.aliada ? 25 : 0) + (e.vias.includes("cuenta") ? 10 : 0) + Math.min(e.nuevas, 5) * 6 + e.conSueldo / 5 + Math.min(e.total, 10);
  const motivo = (e: Empresa) => [e.aliada ? "Es aliada" : "Publica con nosotros", e.nuevas ? (e.nuevas === 1 ? "1 vacante nueva" : `${n(e.nuevas)} vacantes nuevas`) : "", e.conSueldo >= 50 ? "dice el sueldo" : "", h(e)?.veces ? "" : "nunca la has promocionado"].filter(Boolean).join(" · ");
  const suyas = lista.filter((e) => libre(e) && (e.aliada || e.vias.length > 0)).sort((a, b) => nota(b) - nota(a)).slice(0, 3);
  const iman = lista.filter((e) => libre(e) && !suyas.includes(e) && esMuyBuscada(e.slug)).sort((a, b) => b.nuevas - a.nuevas || b.total - a.total)[0];
  return [...suyas.map((e) => ({ e, motivo: motivo(e) })), ...(iman ? [{ e: iman, motivo: "Atrae público · mucha gente la busca" }] : [])];
}

export const MODELOS_EMPRESA = [{ n: 1, nombre: "Letrero" }, { n: 2, nombre: "Sus puestos" }, { n: 3, nombre: "Empresa aliada" }];
/** Una por diseño: el letrero siempre, sus puestos con dos vacantes o más y el de aliada solo con cuenta verificada. */
const deEmpresa = (e: Empresa, suyas: Vacante[]): Pieza[] => {
  const frases = frasesEmpresa(e.nombre, suyas, e.consultora, e.aliada, e.vias.length > 0), distintos = new Set(suyas.map((v) => v.titulo.toLowerCase())).size;
  return MODELOS_EMPRESA.filter((d) => d.n === 1 || (d.n === 2 ? distintos >= 2 : e.aliada)).map((d): Pieza => ({
    id: `e-${e.slug}${d.n > 1 ? `-${d.n}` : ""}`, familia: "empresas", nombre: e.nombre, detalle: `${d.nombre} · ${e.total ? cuantas(e.total) : "Sin vacantes ahora"}`, mini: miniaturaLanding(e.slug, d.n > 1 ? d.n : undefined, e.nombre), grande: local(imagenLanding(e.slug, e.nombre, d.n > 1 ? d.n : undefined, e.total)),
    enlace: (c) => `${SITIO}/empresa/${e.slug}?c=${marcaEnlace(c, d.n > 1 ? (d.n as Diseno) : undefined)}`, frases, busca: sinTildes(e.nombre), empresas: [e.slug], emp: e, modelo: d.n,
  }));
};

export type Nota = { slug: string; titulo: string; categoria: string };
export async function notasPublicadas(): Promise<Nota[]> {
  const { data } = await supabase.from("blog_articulos").select("slug,titulo,categoria").eq("estado", "publicado").order("publicado_at", { ascending: false }).limit(1000);
  return (data ?? []) as unknown as Nota[];
}
const deNota = (a: Nota): Pieza => { const u = local(imagenArticulo(a.slug)); return { id: `b-${a.slug}`, familia: "blog", nombre: a.titulo, detalle: "Entre líneas", mini: `${u}&m=1`, grande: u, enlace: con(`/blog/${a.slug}`), frases: frasesNota(a.titulo), busca: sinTildes(`${a.titulo} ${a.categoria} blog`) }; };

/** Provincias, oficios y áreas en vertical, con la cantidad del día. */
const estadoDe = (f: Ficha): Pieza => { const u = `/og/empleos/${f.slug}.png?v=${VERSION_ESTADO}&e=1`; return { id: `sg-${f.slug}`, familia: "estados", nombre: f.nombre, detalle: cuantas(f.total), mini: `${u}&m=1`, grande: u, enlace: (c) => enlaceDe(f, c, principalDe(f.slug)), frases: frasesGrupo(f), busca: sinTildes(`${f.nombre} ${f.titulo} estado`) }; };
const VERSION_ESTADO = 2;

/** Solo arma textos y direcciones: ninguna imagen se pide hasta que se ve en pantalla. */
export function todasLasPiezas(jobs: Vacante[], empresas: Empresa[], notas: Nota[]): Pieza[] {
  const fichas = todasLasFichas(jobs), de = new Map<string, Vacante[]>();
  for (const v of jobs) for (const s of new Set([v.empresa, v.recluta ?? ""].filter(Boolean).map(slug))) de.set(s, [...(de.get(s) ?? []), v]);
  return [...empresas.flatMap((e) => deEmpresa(e, de.get(e.slug) ?? [])), ...jobs.flatMap(deVacante), ...paginas(), ...notas.map(deNota), ...fichas.flatMap(deGrupo), ...fichas.map(estadoDe), ...todasLasCombinaciones(fichas.filter((f) => f.total >= MINIMO)).flatMap(deGrupo)];
}

/** Cada palabra tiene que empezar alguna palabra de la pieza: «clar» encuentra «Claro», no «declaraciones». */
export function buscarPiezas(piezas: Pieza[], q: string): Pieza[] {
  const ps = sinTildes(q).split(/[^a-z0-9]+/).filter(Boolean);
  if (!ps.length) return piezas;
  return piezas.filter((p) => { const t = ` ${p.busca.replace(/[^a-z0-9]+/g, " ")}`; return ps.every((x) => t.includes(` ${x}`)); });
}
