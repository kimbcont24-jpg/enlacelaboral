import { areas, provincias } from "@/lib/data";
import { coleccionPorSlug, colecciones } from "@/lib/colecciones";
import { esDelPuesto, OFICIOS_EXTRA, PUESTOS, puestoPorSlug } from "@/lib/puestos";
import type { Vacante } from "@/lib/vacantes";
import { NIVELES_INFO, nivelDe, nivelPorSlug } from "@/lib/clasificacion";

/**
 * Páginas de empleos por provincia, área y empresa: /empleos/santiago, /empleos/ventas, /empleos/claro.
 * Sirven para que Google indexe "empleos en Santiago" y para que cada empresa tenga su página.
 */
export type Landing =
  | { tipo: "provincia" | "area" | "empresa" | "coleccion" | "puesto" | "nivel"; nombre: string; slug: string }
  /** Combinación área o puesto + provincia: /empleos/chofer-en-santiago, /empleos/ventas-en-la-romana. */
  | { tipo: "combo"; nombre: string; slug: string; base: Landing; provincia: Landing };

export function slug(texto: string): string {
  return texto
    .normalize("NFD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/&/g, " y ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const nombreCorto = (p: string) => p.replace(/\s*\(.*?\)\s*/g, "").replace("Remoto desde RD", "Remoto");

/** Cómo se nombra el lugar en títulos: casi nadie busca «La Altagracia», busca «Punta Cana» (25 dic 2026). */
const lugarTitulo = (p: string) => (/Punta Cana/.test(p) ? "Punta Cana y La Altagracia" : nombreCorto(p));
/** La Altagracia es la página de Punta Cana, Bávaro e Higüey: una sola, para que no compitan entre ellas en Google. */
export const LUGARES_ALTAGRACIA = /(^|-en-)(punta-cana|bavaro|punta-cana-bavaro|bavaro-punta-cana|higuey|veron|cap-cana)$/;
/** /empleos/punta-cana → la-altagracia; /empleos/chofer-en-bavaro → chofer-en-la-altagracia. `null` si no aplica. */
export function slugDeLugar(s: string): string | null {
  if (!LUGARES_ALTAGRACIA.test(s)) return null;
  const n = s.replace(LUGARES_ALTAGRACIA, "$1la-altagracia");
  return resolverLanding(n, []) ? n : null;
}

export const landingsProvincia: Landing[] = provincias.slice(1).map((p) => ({ tipo: "provincia", nombre: p, slug: slug(nombreCorto(p)) }));
export const landingsArea: Landing[] = areas.map((a) => ({ tipo: "area", nombre: a, slug: slug(a) }));
/** Colecciones con página propia (sector público, zonas francas, sin experiencia…). «Remoto» ya tenía la suya. */
/** Familias de puesto: /empleos/chofer, /empleos/call-center… (ver lib/puestos). */
const aLanding = (p: { nombre: string; slug: string }): Landing => ({ tipo: "puesto", nombre: p.nombre, slug: p.slug });
const landingsFamilia: Landing[] = PUESTOS.map(aLanding);
export const landingsPuesto: Landing[] = [...PUESTOS, ...OFICIOS_EXTRA].map(aLanding);
/** Nivel del puesto: /empleos/directivos, /empleos/gerenciales… (Pasantía usa la página /empleos/pasantia que ya existía). */
export const landingsNivel: Landing[] = NIVELES_INFO.filter((n) => n.nivel !== "Pasantía").map((n) => ({ tipo: "nivel", nombre: n.seccion, slug: n.slug }));
export const landingsColeccion: Landing[] = colecciones.filter((c) => c.landingNueva).map((c) => ({ tipo: "coleccion", nombre: c.nombre, slug: c.slug }));

export function landingEmpresa(empresa: string): Landing {
  return { tipo: "empresa", nombre: empresa, slug: slug(empresa) };
}

/** Resuelve un slug contra provincias, áreas y, por último, las empresas presentes en las vacantes. */
export function resolverLanding(s: string, jobs: Vacante[]): Landing | null {
  const fija = [...landingsColeccion, ...landingsProvincia, ...landingsArea, ...landingsNivel, ...landingsPuesto].find((l) => l.slug === s);
  if (fija) return fija;
  const combo = resolverCombo(s);
  if (combo) return combo;
  // Las consultoras también tienen su página: reúne lo que publican para sus clientes.
  const empresa = jobs.map((j) => j.recluta).find((e) => e && slug(e) === s) ?? jobs.map((j) => j.empresa).find((e) => e && slug(e) === s);
  return empresa ? landingEmpresa(empresa) : null;
}

/** Provincias que admiten combinación (no «Remoto»: ya es su propia página). */
export const provinciasCombo = landingsProvincia.filter((l) => l.nombre !== "Remoto desde RD");

export function landingCombo(base: Landing, provincia: Landing): Landing {
  return { tipo: "combo", nombre: `${base.nombre} en ${nombreCorto(provincia.nombre)}`, slug: `${base.slug}-en-${provincia.slug}`, base, provincia };
}

function resolverCombo(s: string): Landing | null {
  for (const p of provinciasCombo) {
    if (!s.endsWith(`-en-${p.slug}`)) continue;
    const b = s.slice(0, -(`-en-${p.slug}`.length));
    const base = [...landingsArea, ...landingsPuesto, ...landingsColeccion, ...landingsNivel].find((l) => l.slug === b);
    if (base) return landingCombo(base, p);
  }
  return null;
}

/** Mínimo de vacantes para que una combinación (puesto + provincia) se deje indexar y vaya al sitemap. */
export const MIN_VACANTES_COMBO = 3;

/** Combinaciones con vacantes suficientes, para enlazarlas y mandarlas al sitemap. `filtro` limita a una base o provincia. */
export function combosActivos(jobs: Vacante[], filtro?: Landing): { landing: Landing; total: number }[] {
  const bases = filtro?.tipo === "area" || filtro?.tipo === "puesto" ? [filtro] : [...landingsFamilia, ...landingsArea]; // sin los oficios de OFICIOS_EXTRA: repetirían combinaciones y serían el doble de cuentas
  const provs = filtro?.tipo === "provincia" ? [filtro] : provinciasCombo;
  const out: { landing: Landing; total: number }[] = [];
  for (const b of bases) {
    const deBase = filtrarLanding(b, jobs);
    if (deBase.length < MIN_VACANTES_COMBO) continue;
    for (const p of provs) {
      const total = deBase.filter((j) => j.provincia === p.nombre).length;
      if (total >= MIN_VACANTES_COMBO) out.push({ landing: landingCombo(b, p), total });
    }
  }
  return out.sort((a, b) => b.total - a.total);
}

export function filtrarLanding(l: Landing, jobs: Vacante[]): Vacante[] {
  if (l.tipo === "combo") return filtrarLanding(l.base, jobs).filter((j) => j.provincia === l.provincia.nombre);
  if (l.tipo === "puesto") { const p = puestoPorSlug(l.slug); return p ? jobs.filter((j) => esDelPuesto(p, j.titulo)) : []; }
  if (l.tipo === "provincia") return jobs.filter((j) => j.provincia === l.nombre || (l.nombre === "Remoto desde RD" && j.modalidad === "Remoto"));
  if (l.tipo === "area") return jobs.filter((j) => j.area === l.nombre);
  if (l.tipo === "nivel") { const n = nivelPorSlug(l.slug); return n ? jobs.filter((j) => nivelDe(j) === n.nivel) : []; }
  if (l.tipo === "coleccion") { const c = coleccionPorSlug(l.slug); return c ? jobs.filter(c.enColeccion) : []; }
  return jobs.filter((j) => j.empresa === l.nombre || j.recluta === l.nombre);
}

/** Los que no se leen bien con «Empleos de <plural>». */
const TITULOS: Record<string, string> = { banca: "Empleos en bancos", tienda: "Empleos en tiendas", construccion: "Empleos en construcción, plomería y pintura", farmacia: "Empleos en farmacias" };

export function tituloLanding(l: Landing): string {
  if (l.tipo === "combo") return `${tituloLanding(l.base).replace(" en República Dominicana", "")} en ${lugarTitulo(l.provincia.nombre)}`;
  if (l.tipo === "puesto" && TITULOS[l.slug]) return TITULOS[l.slug]!;
  if (l.tipo === "puesto") return l.slug === "pasantia" ? "Pasantías en República Dominicana" : `Empleos de ${(puestoPorSlug(l.slug)?.plural ?? l.nombre).toLowerCase().replace(/^./, (c) => c)}`;
  if (l.tipo === "provincia") return l.nombre === "Remoto desde RD" ? "Empleos remotos desde República Dominicana" : l.slug === "la-altagracia" ? "Empleos en Punta Cana, Bávaro e Higüey" : `Empleos en ${nombreCorto(l.nombre)}`;
  if (l.tipo === "area") return `Empleos de ${l.nombre}`;
  if (l.tipo === "nivel") return ({ directivos: "Empleos directivos y de alta dirección", gerenciales: "Empleos gerenciales", "supervision-y-coordinacion": "Empleos de supervisión y coordinación", profesionales: "Empleos para profesionales y especialistas", "tecnicos-y-oficios": "Empleos técnicos y de oficios", asistenciales: "Empleos asistenciales y administrativos", operativos: "Empleos operativos y de servicio" } as Record<string, string>)[l.slug] ?? `Empleos: ${l.nombre}`;
  if (l.tipo === "coleccion") return ({ "sector-publico": "Empleos en el sector público", "zonas-francas": "Empleos en zonas francas", "sin-experiencia": "Empleos sin experiencia", "con-salario-visible": "Empleos con salario visible", "empleos-bilingues": "Empleos bilingües" } as Record<string, string>)[l.slug] ?? `Empleos: ${l.nombre}`;
  return `Vacantes en ${l.nombre}`;
}

export function descripcionLanding(l: Landing, n: number): string {
  const cuantas = n === 1 ? "1 vacante publicada" : `${n} vacantes publicadas`;
  if (l.tipo === "combo" && (l.base.tipo === "coleccion" || l.base.tipo === "nivel")) return `${cuantas} en ${lugarTitulo(l.provincia.nombre)} en los últimos 30 días. ${coleccionPorSlug(l.base.slug)?.frase ?? ""} Aplica gratis, sin cuenta.`.replace(/ {2,}/g, " ");
  if (l.tipo === "combo") return `${cuantas} de ${(l.base.tipo === "puesto" ? puestoPorSlug(l.base.slug)?.plural ?? l.base.nombre : l.base.nombre).toLowerCase()} en ${lugarTitulo(l.provincia.nombre)} en los últimos 30 días. Con salario cuando la empresa lo indica y aplicación gratis.`;
  if (l.tipo === "puesto") return `${cuantas} ${TITULOS[l.slug] ? TITULOS[l.slug]!.replace(/^Empleos /, "") : `para ${(puestoPorSlug(l.slug)?.plural ?? l.nombre).toLowerCase()}`} en República Dominicana en los últimos 30 días. Mira sueldos, provincias y empresas que contratan. Aplica gratis.`;
  if (l.tipo === "provincia" && l.slug === "la-altagracia") return `${cuantas} en Punta Cana, Bávaro, Higüey y el resto de La Altagracia en los últimos 30 días: hoteles, ventas, mantenimiento, oficina y más. Aplica gratis.`;
  if (l.tipo === "provincia") return `${cuantas} ${l.nombre === "Remoto desde RD" ? "para trabajar desde casa" : `en ${nombreCorto(l.nombre)}`} en los últimos 30 días. Con salario visible cuando la empresa lo indica y aplicación gratis.`;
  if (l.tipo === "area") return `${cuantas} de ${l.nombre} en República Dominicana en los últimos 30 días. Aplica gratis, sin cuenta.`;
  if (l.tipo === "nivel") { const n = nivelPorSlug(l.slug); return `${cuantas} de nivel ${l.nombre.toLowerCase()} en República Dominicana en los últimos 30 días${n ? `: ${n.ejemplos.toLowerCase()}` : ""}. Aplica gratis.`; }
  if (l.tipo === "coleccion") return `${cuantas} en los últimos 30 días. ${coleccionPorSlug(l.slug)?.frase ?? ""} Aplica gratis, sin cuenta.`;
  return `${cuantas} de ${l.nombre} en Enlace Laboral. Información clara y aplicación directa.`;
}

/** Mínimo de vacantes activas para que la página de una empresa vaya al sitemap y se deje indexar.
 * Con 1–2 vacantes la página repite lo mismo que la ficha de la vacante: Google la ve «delgada» y la deja en «Descubierta: sin indexar». */
export const MIN_VACANTES_EMPRESA = 3;

/** Nombres que no son una empresa real («Confidencial», «Empresa de distribución», «Restaurante bar»…). No llevan página indexable. */
export function esEmpresaGenerica(nombre: string): boolean {
  const s = slug(nombre);
  return !s || s.length < 3 || /^(empresa|compania|importante|reconocid[ao]|prestigios[ao]|una-empresa)(-|$)/.test(s) || /confidencial|no-indicad|sin-nombre|anonim|^(glassdoor|indeed|computrabajo|linkedin)(-|$)/.test(s)
    || /^(restaurante|restaurante-bar|bar|tienda|colegio|hotel|clinica|consultorio|oficina|negocio|almacen|ferreteria|farmacia|supermercado|call-center|zona-franca)$/.test(s);
}

/** ¿La página de esta empresa merece indexarse? */
export function empresaIndexable(nombre: string, total: number): boolean {
  return total >= MIN_VACANTES_EMPRESA && !esEmpresaGenerica(nombre);
}

/** Empresas con vacantes activas, con su cantidad, para listados y sitemap. */
export function empresasActivas(jobs: Vacante[]): { nombre: string; slug: string; total: number }[] {
  const m = new Map<string, number>();
  for (const j of jobs) {
    const e = j.recluta ?? j.empresa;
    if (e && e !== "Empresa no indicada" && !j.reclutador && !/confidencial/i.test(e)) m.set(e, (m.get(e) ?? 0) + 1);
  }
  return [...m].map(([nombre, total]) => ({ nombre, slug: slug(nombre), total })).sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre));
}
