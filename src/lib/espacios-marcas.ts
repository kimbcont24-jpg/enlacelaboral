import { useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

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
};

export type EspacioId = "aplicacion" | "listado" | "ficha" | "empresas" | "blog" | "pie";

export const ESPACIOS: { id: EspacioId; nombre: string; donde: string; publico: "candidatos" | "empresas" | "todos"; por: string }[] = [
  { id: "aplicacion", nombre: "Después de aplicar", donde: "Pantalla de «¡Aplicación enviada!»", publico: "candidatos", por: "El momento de más atención: la persona ya aplicó y queda esperando. Se le ofrece algo útil que hacer." },
  { id: "listado", nombre: "Dentro del listado de vacantes", donde: "/vacantes, una tarjeta cada 10 vacantes", publico: "candidatos", por: "El lugar con más tráfico. Va con el mismo estilo de las vacantes y etiquetada." },
  { id: "ficha", nombre: "En cada vacante", donde: "Página de la vacante, después de «Antes de aplicar»", publico: "candidatos", por: "Se elige según el área de la vacante, si la marca tiene áreas marcadas." },
  { id: "empresas", nombre: "Página para empresas", donde: "/empresas, sección «Herramientas para tu equipo de Gestión Humana»", publico: "empresas", por: "Quien llega aquí recluta: es el público de Neuro STEM Talent y Perfila." },
  { id: "blog", nombre: "Al final de cada artículo", donde: "Blog «Entre líneas»", publico: "candidatos", por: "Quien termina un artículo está con la mente abierta a aprender algo más." },
  { id: "pie", nombre: "Pie de página", donde: "Todas las páginas, franja «Proyectos aliados»", publico: "todos", por: "Discreto y siempre presente: da a conocer el ecosistema completo." },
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
};

export const marcasPorDefecto: ConfigMarcas = {
  activo: false,
  etiqueta: "Proyecto aliado",
  espacios: { aplicacion: true, listado: true, ficha: true, empresas: true, blog: true, pie: true },
  marcas: [NST_EJEMPLO],
};

export const marcaVacia = (): Marca => ({
  id: "", nombre: "", frase: "", fraseEmpresas: "", boton: "Conocer más", url: "https://", logo: "",
  color: "#0a2f5c", color2: "#1d6ff2", publico: "ambos", tipo: "propia", activa: true, hasta: "", areas: [], prioridad: false,
});

export const slug = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
const hex = (c: unknown, d: string) => (typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c : d);
const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

function limpiarMarca(m: Partial<Marca>): Marca | null {
  const nombre = txt(m.nombre, 60);
  const url = txt(m.url, 400);
  if (!nombre || !/^https?:\/\/\S+\.\S+/.test(url)) return null;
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
    areas: Array.isArray(m.areas) ? m.areas.filter((a): a is string => typeof a === "string").slice(0, 12) : [],
    prioridad: m.prioridad === true,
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
      const { data } = await supabase.from("contenido_sitio").select("valor").eq("clave", CLAVE_MARCAS).maybeSingle();
      return leerConfig(data?.valor);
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
    if (!error) qc.setQueryData(["espacios_marcas"], leerConfig(valor));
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
  const puntos = (m: Marca) => (m.prioridad ? 10 : 0) + (area && m.areas.includes(area) ? 5 : 0) + (m.areas.length === 0 ? 1 : 0);
  return lista.sort((a, b) => puntos(b) - puntos(a));
}

/** Una sola marca, rotando entre las que empatan en el primer lugar. `semilla` cambia la rotación. */
export function elegirUna(lista: Marca[], semilla: number, area?: string): Marca | null {
  if (lista.length === 0) return null;
  const primero = lista[0]!;
  const tope = (m: Marca) => (m.prioridad ? 10 : 0) + (area && m.areas.includes(area) ? 5 : 0);
  const empate = lista.filter((m) => tope(m) === tope(primero));
  // Si nadie tiene prioridad ni área, rotan todas.
  const grupo = tope(primero) === 0 ? lista : empate;
  return grupo[Math.abs(semilla) % grupo.length] ?? primero;
}

/** Texto según el espacio: a empresas se les habla como empresas. */
export function fraseDe(m: Marca, espacio: EspacioId): string {
  const empresas = espacio === "empresas" || (m.publico === "empresas");
  return (empresas ? m.fraseEmpresas || m.frase : m.frase || m.fraseEmpresas) || m.nombre;
}

/** Enlace final con seguimiento, para que cada marca vea en su analítica lo que llega desde Enlace. */
export function enlaceCon(m: Marca, espacio: EspacioId): string {
  try {
    const u = new URL(m.url);
    u.searchParams.set("utm_source", "enlacelaboral");
    u.searchParams.set("utm_medium", espacio);
    u.searchParams.set("utm_campaign", m.id);
    return u.toString();
  } catch {
    return m.url;
  }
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
  void supabase.rpc("registrar_anuncio" as never, { p_marca: marca, p_espacio: espacio, p_tipo: tipo } as never);
}

export type FilaMetrica = { dia: string; marca: string; espacio: string; vistas: number; clics: number };

export function useMetricasMarcas(dias = 30) {
  return useQuery({
    queryKey: ["espacios_marcas_metricas", dias],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("anuncios_resumen" as never, { p_dias: dias } as never);
      if (error) throw error;
      return (data ?? []) as unknown as FilaMetrica[];
    },
    staleTime: 60_000,
    retry: false,
  });
}
