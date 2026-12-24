import { supabase } from "@/integrations/supabase/client";
import { enlaceDe, miniDe } from "@/components/admin/CompartirGrupos";
import { sinTildes } from "@/lib/buscar";
import { directorioEmpresas, filasHistorial, type FilaHistorial } from "@/lib/directorio-empresas";
import { frasesEmpresa, frasesGrupo, frasesNota, frasesPagina, frasesVacante, type Frase } from "@/lib/frases-compartir";
import { directorioFijo } from "@/lib/directorio-fijo";
import { nombreCorto, slug } from "@/lib/empleos";
import { disenosDe, type Canal, type Diseno } from "@/lib/grupos-enlace";
import { MINIMO, todasLasCombinaciones, todasLasFichas, type Ficha } from "@/lib/grupos-panel";
import { mesesObservatorio, nombreMes } from "@/lib/observatorio";
import { imagenArticulo, imagenDeVacante, imagenLanding, miniaturaLanding } from "@/lib/og-meta";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { TALENTO_LISTO_ACTIVO } from "@/lib/talento-listo-flag";
import { SITIO, type Vacante } from "@/lib/vacantes";
import { VITRINA_ACTIVA } from "@/lib/vitrina-flag";

/** Admin → Crecer → Todos los diseños (24 dic 2026): todo lo que Enlace dibuja para compartir, con su miniatura y su enlace. */
export type Familia = "empresas" | "vacantes" | "instagram" | "paginas" | "blog" | "provincia" | "oficio" | "area" | "oportunidad" | "combinacion";
export const FAMILIAS: [Familia, string][] = [["empresas", "Empresas"], ["vacantes", "Vacantes"], ["instagram", "Vacantes para Instagram"], ["paginas", "Páginas"], ["blog", "Blog"], ["provincia", "Provincias"], ["oficio", "Oficios"], ["area", "Áreas"], ["oportunidad", "Oportunidades y niveles"], ["combinacion", "Combinaciones"]];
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
const grandePagina = (id: string) => (id === "duelo" ? "/og/duelo.png" : id === "regalia-pascual" ? "/og/regalia-pascual-2026.png" : `/og/paginas/${id}.png?v=${id === "insignias" ? 2 : 1}`);

const paginas = (): Pieza[] => [
  ...PAGINAS.map(([id, nombre, ruta, oculta]): Pieza => ({ id: `p-${id}`, familia: "paginas", nombre, detalle: oculta ? "Sin publicar todavía" : local(SITIO + ruta), mini: `/og/mini/${id}.webp`, grande: grandePagina(id), enlace: con(ruta), frases: frasesPagina(id, nombre), busca: sinTildes(`${nombre} ${id}`), oculta })),
  ...mesesObservatorio().flatMap((m) => ["", "-ig"].map((x): Pieza => ({ id: `obs-${m}${x}`, familia: x ? "instagram" : "paginas", nombre: `Observatorio, ${nombreMes(m)}`, detalle: x ? "Versión vertical" : `/observatorio/${m}`, mini: `/og/observatorio/${m}${x}.png?m=1`, grande: `/og/observatorio/${m}${x}.png`, enlace: con(`/observatorio/${m}`), frases: frasesPagina("observatorio", "Observatorio Laboral"), busca: sinTildes(`observatorio laboral ${nombreMes(m)}`) }))),
];

const deGrupo = (f: Ficha): Pieza[] => { const frases = frasesGrupo(f); return disenosDe(f.tipo).map((d): Pieza => ({
  id: `g-${f.slug}-${d.n}`, familia: f.tipo, nombre: f.nombre, detalle: `${d.nombre} · ${cuantas(f.total)}`, mini: miniDe(f, d.n), grande: "", enlace: (c) => enlaceDe(f, c, d.n), frases, busca: sinTildes(`${f.nombre} ${f.titulo}`), grupo: { f, d: d.n },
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

export type Empresa = { slug: string; nombre: string; total: number; consultora: boolean };
/** Las que tienen vacantes, las que ya publicaron y las del directorio fijo: toda empresa con página propia. */
export async function empresasConDiseno(jobs: Vacante[]): Promise<Empresa[]> {
  const [historial, fijas] = await Promise.all([
    Promise.resolve(supabase.rpc("directorio_historial" as never)).then((r) => (r as { data: FilaHistorial[] | null }).data ?? [], () => [] as FilaHistorial[]),
    directorioFijo(),
  ]);
  return unir(jobs, historial, fijas.map((f) => f.empresa));
}
export function unir(jobs: Vacante[], historial: FilaHistorial[] = [], fijas: string[] = []): Empresa[] {
  const activas = directorioEmpresas(jobs), m = new Map<string, Empresa>();
  for (const f of [...activas, ...filasHistorial(historial, activas)]) m.set(f.slug, { slug: f.slug, nombre: f.nombre, total: f.vacantes, consultora: f.recluta });
  for (const nombre of fijas) { const s = slug(nombre ?? ""); if (s && !m.has(s)) m.set(s, { slug: s, nombre, total: 0, consultora: false }); }
  return [...m.values()].sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre, "es"));
}
const deEmpresa = (e: Empresa, suyas: Vacante[]): Pieza => ({
  id: `e-${e.slug}`, familia: "empresas", nombre: e.nombre, detalle: e.total ? cuantas(e.total) : "Sin vacantes ahora", mini: miniaturaLanding(e.slug, undefined, e.nombre), grande: local(imagenLanding(e.slug, e.nombre, undefined, e.total)), enlace: con(`/empresa/${e.slug}`), frases: frasesEmpresa(e.nombre, suyas, e.consultora), busca: sinTildes(e.nombre), empresas: [e.slug],
});

export type Nota = { slug: string; titulo: string; categoria: string };
export async function notasPublicadas(): Promise<Nota[]> {
  const { data } = await supabase.from("blog_articulos").select("slug,titulo,categoria").eq("estado", "publicado").order("publicado_at", { ascending: false }).limit(1000);
  return (data ?? []) as unknown as Nota[];
}
const deNota = (a: Nota): Pieza => { const u = local(imagenArticulo(a.slug)); return { id: `b-${a.slug}`, familia: "blog", nombre: a.titulo, detalle: "Entre líneas", mini: `${u}&m=1`, grande: u, enlace: con(`/blog/${a.slug}`), frases: frasesNota(a.titulo), busca: sinTildes(`${a.titulo} ${a.categoria} blog`) }; };

/** Solo arma textos y direcciones: ninguna imagen se pide hasta que se ve en pantalla. */
export function todasLasPiezas(jobs: Vacante[], empresas: Empresa[], notas: Nota[]): Pieza[] {
  const fichas = todasLasFichas(jobs), de = new Map<string, Vacante[]>();
  for (const v of jobs) for (const s of new Set([v.empresa, v.recluta ?? ""].filter(Boolean).map(slug))) de.set(s, [...(de.get(s) ?? []), v]);
  return [...empresas.map((e) => deEmpresa(e, de.get(e.slug) ?? [])), ...jobs.flatMap(deVacante), ...paginas(), ...notas.map(deNota), ...fichas.flatMap(deGrupo), ...todasLasCombinaciones(fichas.filter((f) => f.total >= MINIMO)).flatMap(deGrupo)];
}

/** Cada palabra tiene que empezar alguna palabra de la pieza: «clar» encuentra «Claro», no «declaraciones». */
export function buscarPiezas(piezas: Pieza[], q: string): Pieza[] {
  const ps = sinTildes(q).split(/[^a-z0-9]+/).filter(Boolean);
  if (!ps.length) return piezas;
  return piezas.filter((p) => { const t = ` ${p.busca.replace(/[^a-z0-9]+/g, " ")}`; return ps.every((x) => t.includes(` ${x}`)); });
}
