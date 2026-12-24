import { useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { contenidoSitio, olvidarContenidoSitio } from "@/lib/contenido-sitio";

/**
 * Espacios de marcas: lugares del sitio donde se muestran las marcas propias de Kim
 * (Neuro STEM Talent, Perfila, CENTALIA…) y, más adelante, anunciantes que paguen.
 *
 * Todo se maneja desde Admin → Control → «Espacios de marcas».
 * Configuración: contenido_sitio, clave `espacios_marcas` (lectura pública, escritura solo admin).
 * Vistas y clics: función `registrar_anuncio` (solo números, ningún dato personal).
 */

export const CLAVE_MARCAS = "espacios_marcas";
const CLAVE_PRUEBA = "enlace_marcas_prueba";

export type Publico = "candidatos" | "empresas" | "ambos";
export type TipoMarca = "propia" | "patrocinada";

/**
 * Destino por área: cuando la vacante (o el filtro) es de una de estas áreas, la marca cambia
 * su mensaje y su enlace. Ej.: vacante de Tecnología → página de perfiles tecnológicos de NST.
 * Tiene dos puertas: una para quien busca empleo y otra para la empresa que contrata.
 */
export type Destino = {
  id: string;
  /** Nombre corto de la línea, ej. «Perfiles tecnológicos». */
  nombre: string;
  areas: string[];
  /** Puerta de candidatos (si se deja vacía, se usa la de la marca). */
  frase: string;
  boton: string;
  url: string;
  /** Puerta de empresas. */
  fraseEmpresas: string;
  botonEmpresas: string;
  urlEmpresas: string;
};

/**
 * Gancho para reclutadores: un mensaje corto con su propio enlace (ej. «Mira una Ficha de Evidencia de ejemplo»).
 * Rotan con las líneas por área en el listado y en la franja de reclutadores, para que no salga siempre lo mismo
 * y para medir cuál provoca más entradas.
 */
export type Gancho = { id: string; titulo: string; boton: string; url: string };

export type Marca = {
  id: string;
  nombre: string;
  /** Mensaje para quien busca empleo. */
  frase: string;
  /** Mensaje para empresas y equipos de Gestión Humana. */
  fraseEmpresas: string;
  boton: string;
  url: string;
  logo: string;
  color: string;
  color2: string;
  publico: Publico;
  tipo: TipoMarca;
  activa: boolean;
  /** Fecha (AAAA-MM-DD) en que deja de verse sola. Útil para espacios pagados. */
  hasta: string;
  /** Áreas de vacantes donde sale primero (vacío = todas). */
  areas: string[];
  /** Si está, ocupa los espacios donde aplique por encima de las demás. */
  prioridad: boolean;
  /** Mensajes y enlaces distintos según el área de la vacante (vacío = siempre el general). */
  destinos: Destino[];
  /** Ganchos para reclutadores (vacío = solo las líneas por área). */
  ganchos: Gancho[];
};

export type EspacioId = "aplicacion" | "listado" | "reclutador" | "ficha" | "empresas" | "publicar" | "blog" | "pie" | "insignias" | "sector" | "grupos";

export const ESPACIOS: { id: EspacioId; nombre: string; donde: string; publico: "candidatos" | "empresas" | "todos"; por: string }[] = [
  { id: "aplicacion", nombre: "Después de aplicar", donde: "Pantalla de «¡Aplicación enviada!»", publico: "candidatos", por: "El momento de más atención: la persona ya aplicó y queda esperando. Se le ofrece algo útil que hacer." },
  { id: "listado", nombre: "Dentro del listado de vacantes", donde: "/vacantes, después de la 5.ª vacante y luego cada 10", publico: "candidatos", por: "El lugar con más tráfico. Le habla primero a quien recluta (botón grande) y deja una segunda puerta para quien busca empleo. Alterna la línea del área con los ganchos." },
  { id: "reclutador", nombre: "Franja para reclutadores", donde: "/vacantes, una línea encima del listado («¿Reclutas?»)", publico: "empresas", por: "Quien recluta también entra a mirar vacantes. Una sola línea que solo le habla a esa persona; se puede cerrar y no sale a quien ya dijo qué empleo busca." },
  { id: "ficha", nombre: "En cada vacante", donde: "Página de la vacante, después de «Antes de aplicar»", publico: "candidatos", por: "Cambia según el área de la vacante: mensaje para quien aplica y una segunda puerta para la empresa que contrata ese perfil." },
  { id: "empresas", nombre: "Página para empresas", donde: "/empresas, sección «Herramientas para tu equipo de Gestión Humana»", publico: "empresas", por: "Quien llega aquí recluta. Si la marca tiene líneas por área, salen todas para que elija el perfil que necesita." },
  { id: "publicar", nombre: "Al publicar una vacante", donde: "Panel de empresa, junto al formulario de publicar", publico: "empresas", por: "La empresa acaba de elegir el área del puesto: se le ofrece la línea de la marca que cubre justo ese perfil." },
  { id: "blog", nombre: "Al final de cada artículo", donde: "Blog «Entre líneas»", publico: "candidatos", por: "Quien termina un artículo está con la mente abierta a aprender algo más." },
  { id: "insignias", nombre: "Ruta de las insignias", donde: "/insignias (sección «Una insignia cuenta una parte de ti»), resultado de la prueba y verificación pública", publico: "todos", por: "La insignia es la antesala: mira una habilidad. Aquí Perfila ofrece la evaluación completa (a la empresa que comprueba una insignia y a quien la gana) y CENTALIA, practicar antes de repetir. Solo salen esas dos marcas." },
  { id: "sector", nombre: "Secciones por sector", donde: "/tech (Enlace Tech): bloque para quien recluta tech, tarjeta dentro de las vacantes y paso «Demuéstralo». /gestion-humana (Enlace Gestión Humana): renglón después de la 6.ª vacante, radiografía después del bingo y una línea junto a «Publicar mi vacante»", publico: "todos", por: "Quien entra a una sección de un sector busca justo ese perfil. Se le ofrece la línea de la marca para ese sector: a la empresa, finalistas evaluados; a quien busca empleo, entrar al banco de talento." },
  { id: "grupos", nombre: "Páginas de grupo", donde: "/empleos/… (los enlaces de «Compartir por grupos»): tarjeta clara entre las vacantes y, en los grupos largos, un gancho para quien recluta", publico: "todos", por: "Aquí llega la gente de WhatsApp, Instagram y Google. Va en claro para no competir con las vacantes: primero le habla a quien busca empleo en esa área y deja otra puerta para la empresa que contrata ese perfil." },
  { id: "pie", nombre: "Pie de página", donde: "Todas las páginas, última fila del pie", publico: "todos", por: "Discreto y siempre presente: da a conocer el ecosistema completo." },
];

export type ConfigMarcas = {
  /** Interruptor general: si está apagado, no sale nada en el sitio. */
  activo: boolean;
  etiqueta: string;
  espacios: Record<EspacioId, boolean>;
  marcas: Marca[];
};

export const NST_EJEMPLO: Marca = {
  id: "neuro-stem-talent",
  nombre: "Neuro STEM Talent",
  frase: "Prepárate con quienes evalúan talento: formación en Neuro Academia",
  fraseEmpresas: "Decisiones de talento con evidencia, interpretadas por psicólogas",
  boton: "Conocer Neuro STEM Talent",
  url: "https://www.neurostemtalent.com/",
  logo: "https://www.neurostemtalent.com/assets/nst-logo-horizontal-color-480-CpAmmUPf.webp",
  color: "#0B132E",
  color2: "#22C7DB",
  publico: "ambos",
  tipo: "propia",
  activa: true,
  hasta: "",
  areas: ["Recursos Humanos"],
  prioridad: false,
  destinos: [
    {
      id: "tech", nombre: "Perfiles tecnológicos", areas: ["Tecnología"],
      frase: "¿Trabajas en tecnología? Entra al banco de talento tech y demuestra lo que sabes hacer",
      boton: "Quiero ser evaluado", url: "https://www.neurostemtalent.com/reclutamiento-tech#unete",
      fraseEmpresas: "Talento tech ya evaluado: recibe finalistas con Ficha de Evidencia, no una pila de CV",
      botonEmpresas: "Ver banco de talento tech", urlEmpresas: "https://www.neurostemtalent.com/reclutamiento-tech",
    },
    {
      id: "operativo", nombre: "Operativos y mandos medios", areas: ["Producción", "Operaciones", "Logística", "Ventas", "Servicio al Cliente", "Hotelería y Turismo"],
      frase: "Prepara tu entrevista por competencias con herramientas gratis",
      boton: "Ver herramientas gratis", url: "https://www.neurostemtalent.com/candidatos",
      fraseEmpresas: "Cubre puestos operativos y de supervisión con finalistas evaluados y 60 días de garantía de reemplazo",
      botonEmpresas: "Ver reclutamiento", urlEmpresas: "https://www.neurostemtalent.com/soluciones/talent-acquisition",
    },
    {
      id: "profesional", nombre: "Profesionales y gerenciales", areas: ["Administración", "Contabilidad y Finanzas", "Salud"],
      frase: "Mejora tu CV y prepara tu entrevista por competencias con herramientas gratis",
      boton: "Ver herramientas gratis", url: "https://www.neurostemtalent.com/candidatos",
      fraseEmpresas: "Selección por competencias para puestos profesionales y gerenciales, con búsqueda confidencial",
      botonEmpresas: "Ver reclutamiento", urlEmpresas: "https://www.neurostemtalent.com/soluciones/talent-acquisition",
    },
    {
      id: "gestion-humana", nombre: "Equipos de Gestión Humana", areas: ["Recursos Humanos"],
      frase: "¿Trabajas en Gestión Humana? Cursos, talleres y diplomados en Neuro Academia",
      boton: "Ver Neuro Academia", url: "https://www.neurostemtalent.com/academia",
      fraseEmpresas: "Radiografía gratuita de tu Gestión Humana: nivel de madurez y plan de 90 días",
      botonEmpresas: "Hacer la radiografía", urlEmpresas: "https://www.neurostemtalent.com/diagnostico",
    },
  ],
  ganchos: [
    { id: "ficha", titulo: "No te mandamos una pila de CV: mira cómo llega un finalista evaluado, en una sola página", boton: "Ver ficha de ejemplo", url: "https://www.neurostemtalent.com/evidencia/ejemplo" },
    { id: "garantia", titulo: "Si la persona contratada sale dentro de la garantía (60 o 90 días), repetimos la búsqueda", boton: "Ver cómo funciona", url: "https://www.neurostemtalent.com/soluciones/talent-acquisition" },
  ],
};

export const marcasPorDefecto: ConfigMarcas = {
  activo: false,
  etiqueta: "Proyecto aliado",
  espacios: { aplicacion: true, listado: true, reclutador: true, ficha: true, empresas: true, publicar: true, blog: true, pie: true, insignias: true, sector: true, grupos: true },
  marcas: [NST_EJEMPLO],
};

export const marcaVacia = (): Marca => ({
  id: "", nombre: "", frase: "", fraseEmpresas: "", boton: "Conocer más", url: "https://", logo: "",
  color: "#0a2f5c", color2: "#1d6ff2", publico: "ambos", tipo: "propia", activa: true, hasta: "", areas: [], prioridad: false, destinos: [], ganchos: [],
});

export const ganchoVacio = (): Gancho => ({ id: "", titulo: "", boton: "", url: "" });

export const destinoVacio = (): Destino => ({ id: "", nombre: "", areas: [], frase: "", boton: "", url: "", fraseEmpresas: "", botonEmpresas: "", urlEmpresas: "" });

export const slug = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
const hex = (c: unknown, d: string) => (typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c : d);
const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

const esUrl = (u: string) => /^https?:\/\/\S+\.\S+/.test(u);
const listaAreas = (a: unknown) => (Array.isArray(a) ? a.filter((x): x is string => typeof x === "string").slice(0, 12) : []);

function limpiarDestinos(lista: unknown): Destino[] {
  if (!Array.isArray(lista)) return [];
  const vistos = new Set<string>();
  const salida: Destino[] = [];
  for (const x of lista as Partial<Destino>[]) {
    if (!x || typeof x !== "object") continue;
    const nombre = txt(x.nombre, 40);
    const url = esUrl(txt(x.url, 400)) ? txt(x.url, 400) : "";
    const urlEmpresas = esUrl(txt(x.urlEmpresas, 400)) ? txt(x.urlEmpresas, 400) : "";
    const areas = listaAreas(x.areas);
    const id = slug(txt(x.id, 24) || nombre).slice(0, 16);
    // Sin nombre, sin área o sin ningún enlace no sirve: se ignora.
    if (!nombre || !id || areas.length === 0 || (!url && !urlEmpresas) || vistos.has(id)) continue;
    vistos.add(id);
    salida.push({ id, nombre, areas, frase: txt(x.frase, 120), boton: txt(x.boton, 30), url, fraseEmpresas: txt(x.fraseEmpresas, 120), botonEmpresas: txt(x.botonEmpresas, 30), urlEmpresas });
    if (salida.length >= 8) break;
  }
  return salida;
}

function limpiarGanchos(lista: unknown): Gancho[] {
  if (!Array.isArray(lista)) return [];
  const vistos = new Set<string>();
  const salida: Gancho[] = [];
  for (const x of lista as Partial<Gancho>[]) {
    if (!x || typeof x !== "object") continue;
    const titulo = txt(x.titulo, 120);
    const url = txt(x.url, 400);
    const id = slug(txt(x.id, 16) || titulo).slice(0, 12);
    if (!titulo || !id || !esUrl(url) || vistos.has(id)) continue;
    vistos.add(id);
    salida.push({ id, titulo, boton: txt(x.boton, 30), url });
    if (salida.length >= 4) break;
  }
  return salida;
}

function limpiarMarca(m: Partial<Marca>): Marca | null {
  const nombre = txt(m.nombre, 60);
  const url = txt(m.url, 400);
  if (!nombre || !esUrl(url)) return null;
  return {
    id: slug(txt(m.id, 40) || nombre) || "marca",
    nombre,
    frase: txt(m.frase, 120),
    fraseEmpresas: txt(m.fraseEmpresas, 120),
    boton: txt(m.boton, 30) || "Conocer más",
    url,
    logo: /^https?:\/\//.test(txt(m.logo, 400)) ? txt(m.logo, 400) : "",
    color: hex(m.color, "#0a2f5c"),
    color2: hex(m.color2, "#1d6ff2"),
    publico: m.publico === "candidatos" || m.publico === "empresas" ? m.publico : "ambos",
    tipo: m.tipo === "patrocinada" ? "patrocinada" : "propia",
    activa: m.activa !== false,
    hasta: /^\d{4}-\d{2}-\d{2}$/.test(txt(m.hasta, 10)) ? txt(m.hasta, 10) : "",
    areas: listaAreas(m.areas),
    prioridad: m.prioridad === true,
    destinos: limpiarDestinos(m.destinos),
    ganchos: limpiarGanchos(m.ganchos),
  };
}

export function leerConfig(valor: string | null | undefined): ConfigMarcas {
  if (!valor) return marcasPorDefecto;
  try {
    const c = JSON.parse(valor) as Partial<ConfigMarcas>;
    const espacios = { ...marcasPorDefecto.espacios };
    for (const e of ESPACIOS) if (c.espacios && typeof c.espacios[e.id] === "boolean") espacios[e.id] = c.espacios[e.id];
    const vistos = new Set<string>();
    const marcas = (Array.isArray(c.marcas) ? c.marcas : []).map((m) => limpiarMarca(m)).filter((m): m is Marca => {
      if (!m || vistos.has(m.id)) return false;
      vistos.add(m.id);
      return true;
    });
    return { activo: c.activo === true, etiqueta: txt(c.etiqueta, 30) || marcasPorDefecto.etiqueta, espacios, marcas };
  } catch {
    return marcasPorDefecto;
  }
}

export function useConfigMarcas() {
  const q = useQuery({
    queryKey: ["espacios_marcas"],
    queryFn: async () => {
      // Sale de la consulta compartida del contenido del sitio (antes era una consulta aparte en cada página).
      return leerConfig((await contenidoSitio())[CLAVE_MARCAS]);
    },
    staleTime: 5 * 60_000,
  });
  return { config: q.data ?? marcasPorDefecto, cargando: q.isLoading };
}

export function useGuardarMarcas() {
  const qc = useQueryClient();
  return async (c: ConfigMarcas) => {
    const valor = JSON.stringify({ activo: c.activo, etiqueta: c.etiqueta, espacios: c.espacios, marcas: c.marcas });
    const { error } = await supabase.from("contenido_sitio").upsert({ clave: CLAVE_MARCAS, valor, updated_at: new Date().toISOString() });
    if (!error) { olvidarContenidoSitio(); qc.setQueryData(["espacios_marcas"], leerConfig(valor)); }
    return !error;
  };
}

/* ---------- Vista previa solo para la administradora ---------- */

export function enPrueba(): boolean {
  try { return typeof window !== "undefined" && window.localStorage.getItem(CLAVE_PRUEBA) === "1"; } catch { return false; }
}
export function ponerPrueba(si: boolean) {
  try { if (si) window.localStorage.setItem(CLAVE_PRUEBA, "1"); else window.localStorage.removeItem(CLAVE_PRUEBA); } catch { /* sin almacenamiento */ }
}

/* ---------- Elegir qué marca sale ---------- */

const hoyRD = () => new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10);

export function vigente(m: Marca): boolean {
  return m.activa && (!m.hasta || m.hasta >= hoyRD());
}

function publicoDe(espacio: EspacioId): "candidatos" | "empresas" | "todos" {
  return ESPACIOS.find((e) => e.id === espacio)?.publico ?? "todos";
}

/** Marcas que pueden salir en un espacio, de la más indicada a la menos. */
export function candidatas(config: ConfigMarcas, espacio: EspacioId, area?: string, prueba = false): Marca[] {
  if (!(config.activo || prueba) || !config.espacios[espacio]) return [];
  const p = publicoDe(espacio);
  const lista = config.marcas.filter((m) => vigente(m) && (p === "todos" || m.publico === "ambos" || m.publico === p));
  const puntos = (m: Marca) => (m.prioridad ? 10 : 0) + (delArea(m, area) ? 5 : 0) + (m.areas.length === 0 ? 1 : 0);
  return lista.sort((a, b) => puntos(b) - puntos(a));
}

/** Línea de la marca que corresponde al área (la primera que la incluya). */
export function destinoDe(m: Marca, area?: string): Destino | null {
  if (!area) return null;
  return m.destinos.find((d) => d.areas.includes(area)) ?? null;
}

/** La marca «es» de un área si la tiene marcada o si tiene una línea para ella. */
const delArea = (m: Marca, area?: string) => !!area && (m.areas.includes(area) || !!destinoDe(m, area));

/** Una sola marca, rotando entre las que empatan en el primer lugar. `semilla` cambia la rotación. */
export function elegirUna(lista: Marca[], semilla: number, area?: string): Marca | null {
  if (lista.length === 0) return null;
  const primero = lista[0]!;
  const tope = (m: Marca) => (m.prioridad ? 10 : 0) + (delArea(m, area) ? 5 : 0);
  const empate = lista.filter((m) => tope(m) === tope(primero));
  // Si nadie tiene prioridad ni área, rotan todas.
  const grupo = tope(primero) === 0 ? lista : empate;
  return grupo[Math.abs(semilla) % grupo.length] ?? primero;
}

/** Texto según el espacio: a empresas se les habla como empresas. */
export function fraseDe(m: Marca, espacio: EspacioId): string {
  const empresas = publicoDe(espacio) === "empresas" || (m.publico === "empresas");
  return (empresas ? m.fraseEmpresas || m.frase : m.frase || m.fraseEmpresas) || m.nombre;
}

/** Enlace final con seguimiento, para que cada marca vea en su analítica lo que llega desde Enlace. */
export function conSeguimiento(url: string, marca: string, espacio: EspacioId, contenido = ""): string {
  try {
    const u = new URL(url);
    u.searchParams.set("utm_source", "enlacelaboral");
    u.searchParams.set("utm_medium", espacio);
    u.searchParams.set("utm_campaign", marca);
    if (contenido) u.searchParams.set("utm_content", contenido);
    return u.toString();
  } catch {
    return url;
  }
}

export function enlaceCon(m: Marca, espacio: EspacioId): string {
  return conSeguimiento(m.url, m.id, espacio);
}

/** Clave con la que se cuentan vistas y clics: la marca sola o «marca--línea». */
export const claveDe = (m: Marca, d: Destino | null) => (d ? `${m.id}--${d.id}`.slice(0, 40) : m.id);

/** Enlace de la puerta de empresas de una línea (para /empresas y para copiar desde el panel). */
export function enlaceLinea(m: Marca, d: Destino, espacio: EspacioId, puerta: "empresas" | "candidatos" = "empresas"): string {
  const url = puerta === "empresas" ? d.urlEmpresas || d.url || m.url : d.url || m.url;
  return conSeguimiento(url, m.id, espacio, puerta === "empresas" ? `${d.id}-empresas` : d.id);
}

export type Anuncio = {
  clave: string;
  /** Nombre de la línea que salió («» si es el mensaje general). */
  linea: string;
  frase: string;
  boton: string;
  href: string;
  /** Segunda puerta, para la empresa que contrata ese mismo perfil. Solo donde miran ambos públicos. */
  empresas: { frase: string; boton: string; href: string } | null;
};

/** Qué dice y a dónde lleva la marca en un espacio, según el área de la vacante. */
export function anuncioDe(m: Marca, espacio: EspacioId, area?: string): Anuncio {
  const d = destinoDe(m, area);
  if (!d) return { clave: m.id, linea: "", frase: fraseDe(m, espacio), boton: m.boton, href: enlaceCon(m, espacio), empresas: null };
  const clave = claveDe(m, d);
  const paraEmpresas = publicoDe(espacio) === "empresas" || m.publico === "empresas";
  if (paraEmpresas) {
    return { clave, linea: d.nombre, frase: d.fraseEmpresas || fraseDe(m, espacio), boton: d.botonEmpresas || m.boton, href: enlaceLinea(m, d, espacio, "empresas"), empresas: null };
  }
  const dosPuertas = (espacio === "ficha" || espacio === "listado" || espacio === "grupos") && m.publico === "ambos" && !!d.fraseEmpresas;
  return {
    clave, linea: d.nombre,
    frase: d.frase || fraseDe(m, espacio),
    boton: d.frase ? d.boton || m.boton : m.boton,
    href: d.frase ? enlaceLinea(m, d, espacio, "candidatos") : enlaceCon(m, espacio),
    empresas: dosPuertas ? { frase: d.fraseEmpresas, boton: d.botonEmpresas || "Ver cómo", href: enlaceLinea(m, d, espacio, "empresas") } : null,
  };
}

/** Día corrido en hora de RD: con él rotan los ganchos, uno distinto para empezar cada día. */
export const diaRD = () => Math.floor((Date.now() - 4 * 3600e3) / 864e5);

/** Los clics de la puerta de empresas se cuentan aparte («…--emp») para saber cuántos son de reclutadores. */
export const claveEmpresas = (clave: string) => `${clave}--emp`.slice(0, 40);

export type AnuncioRecluta = {
  /** Con esta clave se cuenta la vista. */
  clave: string;
  /** Con esta se cuenta el clic del botón principal (el de reclutadores). */
  claveClic: string;
  /** Texto pequeño de arriba: a quién le habla. */
  para: string;
  frase: string;
  boton: string;
  href: string;
  /** Segunda puerta, para quien busca empleo (solo en la tarjeta del listado). */
  candidatos: { clave: string; frase: string; boton: string; href: string } | null;
};

/**
 * Lo que la marca le dice a quien recluta en /vacantes (tarjeta del listado y franja de arriba).
 * `turno` alterna: en los turnos pares sale la línea del área; en los impares, un gancho.
 * `base` corre la rotación de ganchos (cambia cada día y evita que la franja y la tarjeta digan lo mismo).
 * Devuelve null si la marca no tiene nada para empresas (entonces se usa la tarjeta de siempre).
 */
export function anuncioRecluta(m: Marca, espacio: "listado" | "reclutador" | "sector" | "grupos", area: string | undefined, turno: number, base = 0): AnuncioRecluta | null {
  if (m.publico === "candidatos") return null;
  const d = destinoDe(m, area);
  const linea = d && d.fraseEmpresas ? d : null;
  const ganchos = m.ganchos;
  const candidatos = (): AnuncioRecluta["candidatos"] => {
    if (espacio === "reclutador" || m.publico !== "ambos") return null;
    if (d && d.frase) return { clave: claveDe(m, d), frase: d.frase, boton: d.boton || m.boton, href: enlaceLinea(m, d, espacio, "candidatos") };
    return m.frase ? { clave: m.id, frase: m.frase, boton: m.boton, href: enlaceCon(m, espacio) } : null;
  };
  // En el listado la tarjeta tiene dos puertas: el clic de reclutadores se cuenta aparte.
  const deEmpresas = (clave: string) => (espacio !== "reclutador" ? claveEmpresas(clave) : clave);
  const usarGancho = ganchos.length > 0 && (!linea || Math.abs(turno) % 2 === 1);
  if (usarGancho) {
    const g = ganchos[(Math.abs(base) + Math.abs(turno)) % ganchos.length]!;
    const clave = `${m.id}--g-${g.id}`.slice(0, 40);
    return { clave, claveClic: clave, para: "¿Reclutas?", frase: g.titulo, boton: g.boton || m.boton, href: conSeguimiento(g.url, m.id, espacio, `gancho-${g.id}`), candidatos: candidatos() };
  }
  if (linea) {
    return { clave: claveDe(m, linea), claveClic: deEmpresas(claveDe(m, linea)), para: `¿Reclutas? · ${linea.nombre}`, frase: linea.fraseEmpresas, boton: linea.botonEmpresas || m.boton, href: enlaceLinea(m, linea, espacio, "empresas"), candidatos: candidatos() };
  }
  if (!m.fraseEmpresas) return null;
  return { clave: m.id, claveClic: deEmpresas(m.id), para: "¿Reclutas?", frase: m.fraseEmpresas, boton: m.boton, href: conSeguimiento(m.url, m.id, espacio, "empresas"), candidatos: candidatos() };
}

/* ---------- Contar vistas y clics ---------- */

export function registrar(marca: string, espacio: EspacioId, tipo: "vista" | "clic") {
  if (enPrueba()) return; // lo que ve la administradora en prueba no cuenta
  if (tipo === "vista") {
    try {
      const k = `em:${marca}:${espacio}`;
      if (window.sessionStorage.getItem(k)) return; // una vista por visita
      window.sessionStorage.setItem(k, "1");
    } catch { /* sigue */ }
  }
  // Ojo: la llamada de Supabase no sale hasta que alguien la espera; con `void` a secas nunca se enviaba.
  void supabase.rpc("registrar_anuncio" as never, { p_marca: marca, p_espacio: espacio, p_tipo: tipo } as never).then(() => undefined, () => undefined);
}

export type FilaMetrica = { dia: string; marca: string; espacio: string; vistas: number; clics: number };

/** Los toques en las redes de Enlace se guardan en la misma tabla que las marcas, con estos nombres (lib/redes-uso). */
const MARCAS_REDES = ["red-instagram", "red-whatsapp", "red-linkedin", "red-telegram"];

/** Lee el contador (solo administradoras): las marcas por un lado y las redes por otro. Va por páginas porque la base entrega 1,000 filas por vez. */
export async function leerMetricas(dias: number, que: "marcas" | "redes" | "canales" | "avisos"): Promise<FilaMetrica[]> {
  const filas: FilaMetrica[] = [];
  for (let i = 0; ; i += 1000) {
    const q = supabase.rpc("anuncios_resumen" as never, { p_dias: dias } as never);
    const { data, error } = await (que === "avisos" ? q.eq("marca", "aviso-arriba") : que === "canales" ? q.like("marca", "canal-%") : que === "redes" ? q.in("marca", MARCAS_REDES) : q.not("marca", "in", `(${MARCAS_REDES.join(",")})`).not("marca", "like", "canal-%").not("marca", "like", "listado-%").not("marca", "like", "aviso-%")).order("dia", { ascending: false }).order("marca").order("espacio").range(i, i + 999);
    if (error) throw error;
    const pagina = (data ?? []) as unknown as FilaMetrica[];
    filas.push(...pagina);
    if (pagina.length < 1000) return filas;
  }
}

export function useMetricasMarcas(dias = 30) {
  return useQuery({
    queryKey: ["espacios_marcas_metricas", dias],
    queryFn: () => leerMetricas(dias, "marcas"),
    staleTime: 60_000,
    retry: false,
  });
}
