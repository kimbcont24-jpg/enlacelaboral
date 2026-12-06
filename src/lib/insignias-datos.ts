/** Datos de las insignias (pruebas de Enlace Laboral; antes de Perfila) (sin dependencias, para el CV y el servidor). */
export const PERFILA = {
  azul: "#06004b",
  violeta: "#5B39F9",
  amarillo: "#f9c400",
  url: "https://talent-do-ai.lovable.app",
} as const;

export type PruebaInsignia = "servicio_cliente" | "excel_word" | "ortografia_redaccion" | "calculo_caja";
export type Nivel = "destacado" | "solido";

export type InfoPrueba = {
  id: PruebaInsignia;
  nombre: string;
  corto: string;
  minutos: number;
  queMide: string;
  paraQuien: string;
  /** Palabras del puesto o del área para recomendarla. */
  claves: string[];
  color: string;
};

export const PRUEBAS: InfoPrueba[] = [
  {
    id: "servicio_cliente", nombre: "Servicio al cliente", corto: "Servicio", minutos: 12,
    queMide: "Cómo escuchas, resuelves y das seguimiento; cómo manejas a un cliente molesto y cómo te comunicas por teléfono, WhatsApp y en persona.",
    paraQuien: "Call center, tiendas, banca, salud, hoteles y recepción.",
    claves: ["servicio", "cliente", "call center", "recepcion", "cajer", "ventas", "hotel", "atencion", "agente"], color: "#5B39F9",
  },
  {
    id: "excel_word", nombre: "Excel y Word en la oficina", corto: "Excel y Word", minutos: 15,
    queMide: "Fórmulas, tablas, filtros y formato en Excel; documentos, estilos y correspondencia en Word.",
    paraQuien: "Asistentes, auxiliares, contabilidad, recursos humanos y cualquier puesto de oficina.",
    claves: ["asistente", "auxiliar", "administrativ", "contab", "oficina", "excel", "secretari", "analista", "recursos humanos"], color: "#12a5a0",
  },
  {
    id: "ortografia_redaccion", nombre: "Ortografía y redacción", corto: "Redacción", minutos: 12,
    queMide: "Acentos, puntuación, uso correcto de las palabras y cómo escribes un correo o un aviso claro.",
    paraQuien: "Recepción, secretariado, servicio al cliente por escrito, mercadeo y oficina.",
    claves: ["recepcion", "secretari", "redact", "mercadeo", "comunicacion", "asistente", "correo", "contenido"], color: "#f2557a",
  },
  {
    id: "calculo_caja", nombre: "Cálculo para caja y ventas", corto: "Caja", minutos: 10,
    queMide: "Cambio, descuentos, ITBIS, porcentajes y cuadre de caja, rápido y sin errores.",
    paraQuien: "Cajeros, vendedores, despacho, farmacia, supermercados y tiendas.",
    claves: ["caja", "cajer", "venta", "vendedor", "despach", "farmacia", "supermercado", "tienda", "almacen", "mercaderista"], color: "#d99a00",
  },
];

export const infoPrueba = (id: string) => PRUEBAS.find((p) => p.id === id) ?? null;
export const NIVEL_TXT: Record<Nivel, string> = { destacado: "Destacado", solido: "Sólido" };

/** Insignia ganada: va dentro del CV. */
export type Insignia = { ref: string; prueba: PruebaInsignia; nivel: Nivel; fecha: string; emisor?: "enlace" | "perfila" };

/** Quién verificó la insignia. Las de ahora son de Enlace; cuando las pruebas pasen a Perfila, dirá Perfila. */
export const emisorTxt = (i: Pick<Insignia, "emisor">) => (i.emisor === "perfila" ? "Verificada por Perfila" : "Verificada por Enlace Laboral");

export const verificarUrl = (ref: string) => `https://enlacelaboralrd.com/insignias/${ref}`;

export function esInsignia(i: unknown): i is Insignia {
  const x = i as Insignia | null;
  return !!x && typeof x.ref === "string" && !!infoPrueba(x.prueba) && (x.nivel === "destacado" || x.nivel === "solido");
}

/** Bloque para el CV en texto (aplicar, WhatsApp). */
export function textoInsignias(l: Insignia[]): string {
  if (!l.length) return "";
  return `\nHabilidades verificadas\n${l.map((i) => `• ${infoPrueba(i.prueba)?.nombre ?? i.prueba}: nivel ${NIVEL_TXT[i.nivel]} (verifícala en ${verificarUrl(i.ref)})`).join("\n")}`;
}

const plano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/**
 * Prueba que más le sirve a una vacante: el título pesa más que los requisitos.
 * Devuelve null si nada del puesto se parece (mejor no invitar que invitar a algo que no viene al caso).
 */
export function pruebaParaVacante(v: { titulo: string; area?: string; requisitos?: string[] }): InfoPrueba | null {
  const titulo = plano(v.titulo);
  const resto = plano(`${v.area ?? ""} ${(v.requisitos ?? []).join(" ")}`);
  let mejor: InfoPrueba | null = null;
  let puntos = 0;
  for (const p of PRUEBAS) {
    const n = p.claves.reduce((s, c) => s + (titulo.includes(c) ? 3 : 0) + (resto.includes(c) ? 1 : 0), 0);
    if (n > puntos) { mejor = p; puntos = n; }
  }
  return puntos >= 2 ? mejor : null;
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
