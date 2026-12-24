import { sinTildes } from "@/lib/buscar";
import { landingsArea, landingsColeccion, landingsNivel, landingsProvincia, landingsPuesto, nombreCorto, tituloLanding, type Landing } from "@/lib/empleos";
import { ICONOS_GRUPO, type TrazosIcono } from "@/lib/iconos-grupos";
import { puestoPorSlug } from "@/lib/puestos";

/**
 * Grupos para compartir (22 dic 2026). Cada área, oficio, nivel u oportunidad tiene su enlace /empleos/<slug>, con su nombre y su imagen.
 * Lo usan la imagen de vista previa (/og/empleos/<slug>.png) y Admin → Crecer → Compartir por grupos.
 */

/** Ícono (Lucide) y nombre corto para la imagen, cuando el nombre completo es muy largo para leerse en el celular. */
const GRUPOS: Record<string, [icono: string, corto?: string]> = {
  // Áreas
  ventas: ["badge-dollar-sign"], logistica: ["truck"], "contabilidad-y-finanzas": ["calculator"], "hoteleria-y-turismo": ["palmtree"], "gastronomia-y-restaurantes": ["utensils"],
  "mantenimiento-y-tecnicos": ["wrench", "Mantenimiento"], operaciones: ["cog"], produccion: ["factory"], administracion: ["briefcase-business"], "recursos-humanos": ["users"], tecnologia: ["laptop"],
  "servicio-al-cliente": ["headset"], salud: ["stethoscope"], "mercadeo-y-comunicacion": ["megaphone"], "limpieza-y-servicios-generales": ["spray-can"], seguridad: ["shield-check"],
  "ingenieria-y-construccion": ["hard-hat"], educacion: ["graduation-cap"], legal: ["scale", "Área legal"], "belleza-y-cuidado-personal": ["scissors", "Belleza"], "agropecuaria-y-medio-ambiente": ["sprout"],
  // Oficios y profesiones
  "call-center": ["headset", "Call center"], chofer: ["car", "Choferes"], mensajero: ["bike"], cajero: ["wallet-cards"], vendedor: ["shopping-bag", "Vendedores"], mercaderista: ["shopping-cart"],
  recepcionista: ["concierge-bell"], secretaria: ["file-pen-line", "Secretaría"], "auxiliar-administrativo": ["folder-open", "Auxiliares de oficina"], contador: ["receipt-text", "Contadores"], analista: ["chart-column-increasing"],
  almacen: ["package"], operario: ["cog", "Operarios"], limpieza: ["spray-can", "Conserjería y limpieza"], camarero: ["coffee", "Camareros y meseros"], cocinero: ["chef-hat"],
  enfermera: ["heart-pulse", "Enfermería"], medico: ["stethoscope"], bioanalista: ["microscope", "Bioanalistas"], farmacia: ["pill", "Farmacia"], docente: ["book-open", "Docentes"], ingeniero: ["drafting-compass"],
  programador: ["code-xml", "Programadores"], "soporte-tecnico": ["life-buoy", "Soporte técnico"], tecnico: ["wrench"], "diseno-y-marketing": ["palette", "Diseño y marketing"], abogado: ["scale", "Abogados"],
  supervisor: ["clipboard-list"], gerente: ["crown", "Gerentes"], pasantia: ["graduation-cap", "Pasantías"],
  electricista: ["zap"], mecanico: ["wrench"], refrigeracion: ["snowflake", "Refrigeración"], construccion: ["hammer", "Construcción y plomería"], montacargas: ["forklift", "Montacargas"], ayudante: ["hand-helping", "Ayudantes"],
  tienda: ["store", "Tiendas"], camarista: ["bed-double", "Camaristas"], bartender: ["coffee"], panadero: ["croissant"], carnicero: ["beef"], animador: ["party-popper", "Animadores"], "reservas-y-huespedes": ["concierge-bell", "Reservas y huéspedes"],
  cobros: ["hand-coins", "Cobros"], "credito-y-prestamos": ["banknote", "Crédito y negocios"], banca: ["landmark", "Bancos"], auditor: ["search-check"], compras: ["shopping-cart"], "comercio-exterior": ["ship", "Aduanas y comercio exterior"],
  calidad: ["badge-check"], "seguridad-industrial": ["hard-hat", "Seguridad industrial"], datos: ["database"], proyectos: ["clipboard-list"], arquitecto: ["ruler"], disenador: ["pen-tool"], nomina: ["receipt-text", "Nómina"],
  reclutador: ["users", "Reclutamiento"], psicologo: ["brain", "Psicólogos"],
  // Oportunidades y niveles
  "sector-publico": ["landmark", "Sector público"], "zonas-francas": ["container", "Zonas francas"], "sin-experiencia": ["sparkles", "Sin experiencia"], "con-salario-visible": ["eye", "Salario visible"], "empleos-bilingues": ["languages", "Bilingües"],
  directivos: ["crown", "Directivos"], gerenciales: ["trending-up", "Gerenciales"], "supervision-y-coordinacion": ["user-round-cog", "Supervisión"], profesionales: ["star", "Profesionales"],
  "tecnicos-y-oficios": ["wrench", "Técnicos y oficios"], asistenciales: ["folder-open", "Asistentes de oficina"], operativos: ["user-round-check", "Operativos"],
};

/** Lo que va delante del nombre en la imagen: «Empleos de Ventas», «Empleos en Bancos», «Empleos Sin experiencia» se lee mal, así que algunos cambian. */
const ANTES: Record<string, string> = {
  legal: "Empleos en el", banca: "Empleos en", tienda: "Empleos en", construccion: "Empleos en", farmacia: "Empleos en", "sector-publico": "Empleos en el", "zonas-francas": "Empleos en", "con-salario-visible": "Empleos con",
  "sin-experiencia": "Empleos", "empleos-bilingues": "Empleos", directivos: "Empleos", gerenciales: "Empleos", operativos: "Empleos", pasantia: "Vacantes de", profesionales: "Empleos para",
};

export const trazosDe = (icono: string | undefined): TrazosIcono => ICONOS_GRUPO[icono ?? ""] ?? ICONOS_GRUPO["briefcase"]!;

/** Las dos líneas y el ícono de la imagen de un grupo. */
export function piezaGrupo(l: Landing): { linea1: string; linea2: string; trazos: TrazosIcono } {
  if (l.tipo === "combo") {
    const b = piezaGrupo(l.base);
    // «Choferes / en Santiago»; los que no se entienden solos llevan «Empleos» delante.
    const solo = /^(Sin experiencia|Salario visible|Bilingües|Sector público)$/.test(b.linea2);
    return { linea1: solo ? `${b.linea1} ${b.linea2.toLowerCase()}` : b.linea2, linea2: `en ${nombreCorto(l.provincia.nombre)}`, trazos: b.trazos };
  }
  const [icono, corto] = GRUPOS[l.slug] ?? ["briefcase"];
  const nombre = corto ?? (l.tipo === "puesto" ? puestoPorSlug(l.slug)?.plural ?? l.nombre : l.nombre);
  return { linea1: ANTES[l.slug] ?? "Empleos de", linea2: nombre, trazos: trazosDe(icono) };
}

/* ───────── Búsquedas: /vacantes?q=Servicio ───────── */

/** Ícono que mejor va con lo que se buscó. Primero el oficio exacto y después el área. */
const PISTAS: [RegExp, string][] = [
  [/servicio|cliente|call|telefon/, "headset"], [/chofer|conductor/, "car"], [/mensajer|delivery|repartid|motor/, "bike"], [/cajer/, "wallet-cards"], [/vend|venta|comercial/, "badge-dollar-sign"], [/limpieza|conserj/, "spray-can"],
  [/almacen|bodega|inventario/, "package"], [/logistic|transport/, "truck"], [/enfermer|medic|salud|clinic/, "stethoscope"], [/cocin|chef/, "chef-hat"], [/camarer|meser|barista|bartender/, "coffee"], [/restaurante|comida/, "utensils"],
  [/recursos|humana|reclut|talento/, "users"], [/contab|contador|financ/, "calculator"], [/ingenier/, "drafting-compass"], [/program|software|desarroll/, "code-xml"], [/tecnolog|soporte|sistemas/, "laptop"], [/seguridad|vigilan/, "shield-check"],
  [/electric/, "zap"], [/mecanic|tecnic|mantenim/, "wrench"], [/docente|maestr|profesor|educa/, "book-open"], [/abogad|legal/, "scale"], [/hotel|turism/, "palmtree"], [/operari|produccion|planta/, "factory"], [/market|mercadeo|redes/, "megaphone"],
  [/disen/, "palette"], [/pasant|estudiant/, "graduation-cap"], [/psicolog/, "brain"], [/supervis|encargad/, "clipboard-list"], [/gerent|director/, "crown"], [/asistente|auxiliar|secretar|administrat/, "folder-open"], [/bilingue|ingles/, "languages"], [/banco|banca/, "landmark"],
];
export const iconoBusqueda = (q: string) => { const t = sinTildes(q); return PISTAS.find(([r]) => r.test(t))?.[1] ?? "briefcase"; };

/** ¿Lo que se buscó sale de verdad en los títulos o áreas de las vacantes? Así nadie arma una imagen nuestra con otro mensaje. */
export function busquedaConocida(q: string, vacantes: { titulo: string; area: string }[]): boolean {
  const ps = sinTildes(q).split(/[^a-z0-9+#]+/).filter(Boolean);
  if (!ps.length) return false;
  const faltan = new Set(ps);
  // Basta con que cada palabra empiece alguna palabra de un título («cajer» → «cajero»).
  for (const v of vacantes) {
    const palabras = sinTildes(`${v.titulo} ${v.area}`).split(/[^a-z0-9+#]+/);
    for (const p of faltan) if (palabras.some((x) => x.startsWith(p) || (p.length > 4 && x.length > 3 && p.startsWith(x)))) faltan.delete(p);
    if (!faltan.size) return true;
  }
  return false;
}

/* ───────── Lista para el panel ───────── */

export type TipoGrupo = "oficio" | "area" | "oportunidad" | "provincia";
export type Grupo = { landing: Landing; tipo: TipoGrupo; titulo: string; nombre: string };

export const TIPOS_GRUPO: Record<TipoGrupo, string> = { oficio: "Oficios y profesiones", area: "Áreas", oportunidad: "Oportunidades y niveles", provincia: "Provincias" };

export function todosLosGrupos(): Grupo[] {
  const de = (tipo: TipoGrupo, ls: Landing[]) => ls.map((l) => ({ landing: l, tipo, titulo: tituloLanding(l), nombre: tipo === "provincia" ? nombreCorto(l.nombre) : piezaGrupo(l).linea2 }));
  const vistos = new Set<string>();
  // «Remoto» lleva a su sección propia; «Otros» no dice nada. «Seguridad» es área y oficio con la misma dirección: sale una vez.
  return [...de("area", landingsArea.filter((l) => l.nombre !== "Otros")), ...de("oficio", landingsPuesto), ...de("oportunidad", [...landingsColeccion, ...landingsNivel]), ...de("provincia", landingsProvincia.filter((l) => l.nombre !== "Remoto desde RD"))]
    .filter((g) => !vistos.has(g.landing.slug) && !!vistos.add(g.landing.slug));
}
