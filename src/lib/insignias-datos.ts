/**
 * Datos ligeros de las insignias de habilidad (sin dependencias: los usan el CV, el panel y el servidor).
 * Lo largo (áreas, informe, preguntas de entrevista) está en insignias-areas.ts, para no cargarlo en todo el sitio.
 *
 * Regla de lenguaje (22 dic 2026, pedido de Kim): una insignia es una prueba corta. Nunca decir ni insinuar que la
 * persona hizo un curso, que tiene un título o que «domina» algo. Se dice lo que resolvió en la prueba y nada más.
 */
export const PERFILA = {
  azul: "#06004b",
  violeta: "#5B39F9",
  amarillo: "#f9c400",
  url: "https://perfila-five.vercel.app",
} as const;

export const IDS_PRUEBA = ["servicio_cliente", "excel_word", "atencion_detalle", "organizacion", "ingles_trabajo", "almacen_inventario", "calculo_caja", "ortografia_redaccion"] as const;
export type PruebaInsignia = (typeof IDS_PRUEBA)[number];
export type Nivel = "destacado" | "solido";

export type InfoPrueba = {
  id: PruebaInsignia;
  nombre: string;
  corto: string;
  /** Lo que suele tardar una persona. El máximo es MINUTOS_MAX para todas. */
  minutos: number;
  color: string;
  /** El mismo color, más oscuro, para escribir sobre fondo claro. */
  tinta: string;
  /** Apodo de la insignia. */
  sello: string;
  /** Lo que mide, en una frase. */
  lema: string;
  /** Palabras del puesto que piden esta habilidad y palabras que solo se le parecen (sin tildes). */
  claves: string[];
  cerca: string[];
};

/** Situaciones por prueba (4 áreas × 4) y tiempo máximo. Tienen que coincidir con la base (insignias_pruebas). */
export const SITUACIONES = 16;
export const MINUTOS_MAX = 25;

export const PRUEBAS: InfoPrueba[] = [
  {
    id: "servicio_cliente", nombre: "Servicio al cliente", corto: "Servicio", minutos: 12, color: "#5B39F9", tinta: "#4527d1",
    sello: "Trato que fideliza", lema: "Sabe qué decir cuando un cliente está molesto.",
    claves: ["servicio al cliente", "atencion al cliente", "servicio al usuario", "call center", "recepcion", "camarer", "meser", "anfitrion"],
    cerca: ["cliente", "hotel", "ventas", "vendedor", "tienda", "banc", "agente"],
  },
  {
    id: "excel_word", nombre: "Excel y Word en la oficina", corto: "Excel y Word", minutos: 14, color: "#12a5a0", tinta: "#0a746f",
    sello: "Oficina en orden", lema: "Arma, limpia y revisa datos y documentos.",
    claves: ["excel", "administrativ", "secretari", "contab", "oficinista"],
    cerca: ["asistente", "auxiliar", "oficina", "analista", "recursos humanos", "gestion humana", "digitad"],
  },
  {
    id: "atencion_detalle", nombre: "Atención al detalle", corto: "Detalle", minutos: 10, color: "#e4572e", tinta: "#b23a16",
    sello: "Ojo de detalle", lema: "Encuentra el error antes de que llegue al cliente.",
    claves: ["detalle", "control de calidad", "digitad", "archivist", "inspector", "facturacion"],
    cerca: ["calidad", "auxiliar", "contab", "laboratorio", "farmacia", "nomina", "operari", "costur"],
  },
  {
    id: "organizacion", nombre: "Organización y prioridades", corto: "Organización", minutos: 12, color: "#b5179e", tinta: "#8f107d",
    sello: "Primero lo primero", lema: "Sabe qué va antes y qué puede esperar.",
    claves: ["coordinad", "agenda", "organizad", "planificador", "asistente ejecutiv", "asistente de gerencia"],
    cerca: ["asistente", "secretari", "supervis", "encargad", "gerente", "logistica", "mantenimiento"],
  },
  {
    id: "ingles_trabajo", nombre: "Inglés de trabajo", corto: "Inglés", minutos: 12, color: "#1d6ff2", tinta: "#1557c4",
    sello: "Se defiende en inglés", lema: "Lee y responde mensajes de trabajo en inglés.",
    claves: ["ingles", "bilingue", "english"],
    cerca: ["call center", "hotel", "turismo", "customer"],
  },
  {
    id: "almacen_inventario", nombre: "Almacén e inventario", corto: "Almacén", minutos: 12, color: "#2f9e44", tinta: "#1f7a33",
    sello: "Almacén al día", lema: "Cuenta, recibe y despacha sin que se pierda nada.",
    claves: ["almacen", "inventario", "despach", "montacarga", "bodega", "mercancia"],
    cerca: ["logistica", "operari", "mercaderista", "chofer", "zona franca", "ayudante"],
  },
  {
    id: "calculo_caja", nombre: "Cálculo para caja y ventas", corto: "Caja", minutos: 14, color: "#d99a00", tinta: "#8a5f00",
    sello: "Cuentas claras", lema: "Cobra, descuenta y cuadra sin perder un peso.",
    claves: ["cajer", "caja registradora", "cuadre", "manejo de efectivo", "manejo de caja"],
    cerca: ["caja", "vendedor", "tienda", "farmacia", "supermercado", "venta", "mercaderista"],
  },
  {
    id: "ortografia_redaccion", nombre: "Ortografía y redacción", corto: "Redacción", minutos: 10, color: "#f2557a", tinta: "#c2264d",
    sello: "Palabra clara", lema: "Escribe para que se entienda a la primera.",
    claves: ["redact", "redaccion", "ortograf", "community", "periodist", "contenido"],
    cerca: ["mercadeo", "comunicacion", "secretari", "asistente", "recepcion", "correo"],
  },
];

export const infoPrueba = (id: string) => PRUEBAS.find((p) => p.id === id) ?? null;
export const NIVEL_TXT: Record<Nivel, string> = { destacado: "Destacado", solido: "Sólido" };

/** Qué significa cada nivel: lo que pasó en la prueba, sin prometer cómo será la persona en el trabajo. */
export const NIVEL_SENTIDO: Record<Nivel, string> = {
  solido: "Resolvió bien la mayoría de las situaciones",
  destacado: "Resolvió casi todas, también las difíciles",
};
export const NIVEL_UMBRAL: Record<Nivel, string> = { solido: "70 % o más de los puntos", destacado: "85 % o más de los puntos" };

/** Las habilidades cambian: una insignia vale 12 meses desde que se gana. */
export const MESES_VIGENCIA = 12;
export function vigenteHasta(fecha: string | null | undefined): Date | null {
  if (!fecha) return null;
  const d = new Date(fecha);
  if (Number.isNaN(d.getTime())) return null;
  d.setMonth(d.getMonth() + MESES_VIGENCIA);
  return d;
}
export const estaVigente = (fecha: string | null | undefined) => {
  const h = vigenteHasta(fecha);
  return !h || h.getTime() > Date.now();
};

/** Número de serie corto y legible (sale de la referencia, no se inventa). */
export const serieInsignia = (ref: string) => `EL-${ref.replace(/-/g, "").slice(0, 6).toUpperCase()}`;

/** Enlace para agregarla a LinkedIn. El nombre deja claro que es una insignia de una prueba, no un curso. */
export function linkedinUrl(i: Pick<Insignia, "ref" | "prueba" | "nivel" | "fecha">): string {
  const info = infoPrueba(i.prueba);
  const d = new Date(i.fecha);
  const fin = vigenteHasta(i.fecha);
  const p = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: `Insignia de habilidad: ${info?.nombre ?? "prueba en línea"}, nivel ${NIVEL_TXT[i.nivel]}`,
    organizationName: "Enlace Laboral RD",
    issueYear: String(d.getFullYear()),
    issueMonth: String(d.getMonth() + 1),
    certUrl: verificarUrl(i.ref),
    certId: serieInsignia(i.ref),
  });
  if (fin) { p.set("expirationYear", String(fin.getFullYear())); p.set("expirationMonth", String(fin.getMonth() + 1)); }
  return `https://www.linkedin.com/profile/add?${p.toString()}`;
}

/** Insignia ganada: va dentro del CV. */
export type Insignia = { ref: string; prueba: PruebaInsignia; nivel: Nivel; fecha: string; emisor?: "enlace" | "perfila" };

/** Dónde se hizo la prueba. Las de ahora son de Enlace; cuando las pruebas pasen a Perfila, dirá Perfila. */
export const emisorTxt = (i: Pick<Insignia, "emisor">) => (i.emisor === "perfila" ? "Prueba en línea de Perfila" : "Prueba en línea de Enlace Laboral");

export const verificarUrl = (ref: string) => `https://enlacelaboralrd.com/insignias/${ref}`;

export function esInsignia(i: unknown): i is Insignia {
  const x = i as Insignia | null;
  return !!x && typeof x.ref === "string" && !!infoPrueba(x.prueba) && (x.nivel === "destacado" || x.nivel === "solido");
}

/** Bloque para el CV en texto (aplicar, WhatsApp). */
export function textoInsignias(l: Insignia[]): string {
  if (!l.length) return "";
  return `\nInsignias de habilidad (pruebas en línea de Enlace Laboral)\n${l.map((i) => `• ${infoPrueba(i.prueba)?.nombre ?? i.prueba}: nivel ${NIVEL_TXT[i.nivel]}. Se comprueba en ${verificarUrl(i.ref)}`).join("\n")}`;
}

const plano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Prueba que más le sirve a una vacante: el título pesa más que los requisitos y las palabras exactas más que las parecidas.
 * Devuelve null si nada del puesto la pide (mejor no invitar que invitar a algo que no viene al caso).
 */
export function pruebaParaVacante(v: { titulo: string; area?: string; requisitos?: string[] }): InfoPrueba | null {
  const titulo = plano(v.titulo);
  const resto = plano(`${v.area ?? ""} ${(v.requisitos ?? []).join(" ")}`);
  let mejor: InfoPrueba | null = null;
  let puntos = 0;
  for (const p of PRUEBAS) {
    const n = p.claves.reduce((s, c) => s + (titulo.includes(c) ? 4 : 0) + (resto.includes(c) ? 2 : 0), 0) + p.cerca.reduce((s, c) => s + (titulo.includes(c) ? 1 : 0), 0);
    if (n > puntos) { mejor = p; puntos = n; }
  }
  return puntos >= 2 ? mejor : null;
}

/** Pruebas ordenadas por lo que más le sirve al puesto que la persona busca, y cuáles se le recomiendan. */
export function pruebasParaPuesto(puesto: string): { orden: InfoPrueba[]; recomendadas: PruebaInsignia[] } {
  const p = plano(puesto).trim();
  if (p.length < 3) return { orden: PRUEBAS, recomendadas: [] };
  const peso = (x: InfoPrueba) => x.claves.filter((c) => p.includes(c) || (p.length >= 4 && c.startsWith(p))).length * 3 + x.cerca.filter((c) => p.includes(c) || (p.length >= 4 && c.startsWith(p))).length;
  const orden = [...PRUEBAS].sort((a, b) => peso(b) - peso(a));
  return { orden, recomendadas: orden.filter((x) => peso(x) > 0).slice(0, 3).map((x) => x.id) };
}

const REF_EN_TEXTO = /\/insignias\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/gi;

/** Referencias de insignias que vienen dentro de una aplicación (en el CV o en el mensaje). */
export function refsEnTexto(t: string | null | undefined): string[] {
  return [...new Set([...(t ?? "").matchAll(REF_EN_TEXTO)].map((m) => m[1]!.toLowerCase()))].slice(0, 8);
}

/** Vacante desde la que la persona fue a hacer una prueba, para llevarla de vuelta a aplicar. */
const CLAVE_VAC = "enlace-insignia-vacante";
export type VacanteOrigen = { id: string; titulo: string };
export function recordarVacanteOrigen(v: VacanteOrigen) {
  try { sessionStorage.setItem(CLAVE_VAC, JSON.stringify({ id: v.id, titulo: v.titulo.slice(0, 120) })); } catch { /* sin almacenamiento */ }
}
export function leerVacanteOrigen(): VacanteOrigen | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(CLAVE_VAC) ?? "null") as VacanteOrigen | null;
    return v && typeof v.id === "string" && typeof v.titulo === "string" ? v : null;
  } catch { return null; }
}
export function olvidarVacanteOrigen() {
  try { sessionStorage.removeItem(CLAVE_VAC); } catch { /* sin almacenamiento */ }
}
