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
  /** Nombre propio de la insignia: lo que la persona «es» cuando la gana. */
  sello: string;
  /** Frase que resume lo que demuestra (va en la medalla, el CV y la verificación). */
  lema: string;
  /** Competencia de fondo que mide (lenguaje de Gestión Humana). */
  competencia: string;
  /** Lo que la empresa puede esperar de esta persona en el trabajo, según el nivel. */
  conductas: Record<Nivel, string[]>;
  /** Qué practicar si esta vez no llegó al nivel. */
  reforzar: string[];
  /** Tema de capacitación para subir de nivel (escalón 2 de la ruta). */
  fortalecer: string;
};

export const PRUEBAS: InfoPrueba[] = [
  {
    id: "servicio_cliente", nombre: "Servicio al cliente", corto: "Servicio", minutos: 12,
    queMide: "Cómo escuchas, resuelves y das seguimiento; cómo manejas a un cliente molesto y cómo te comunicas por teléfono, WhatsApp y en persona.",
    paraQuien: "Call center, tiendas, banca, salud, hoteles y recepción.",
    claves: ["servicio", "cliente", "call center", "recepcion", "cajer", "ventas", "hotel", "atencion", "agente"], color: "#5B39F9",
    sello: "Trato que fideliza", lema: "Convierte un reclamo en un cliente que vuelve.",
    competencia: "Orientación al cliente y autocontrol emocional",
    conductas: {
      solido: ["Escucha completo antes de responder.", "Resuelve lo común sin tener que llamar al supervisor.", "Mantiene la calma y el respeto con un cliente molesto."],
      destacado: ["Calma a un cliente molesto y lo deja satisfecho.", "Anticipa lo que el cliente va a necesitar después.", "Da seguimiento hasta cerrar el caso, sin que se lo pidan."],
    },
    reforzar: ["Primero valida la emoción del cliente y después da la solución.", "Si no lo puedes resolver ahora, di qué vas a hacer y cuándo.", "Por WhatsApp: respuestas cortas, claras y con saludo."],
    fortalecer: "atención por WhatsApp y manejo de clientes difíciles",
  },
  {
    id: "excel_word", nombre: "Excel y Word en la oficina", corto: "Excel y Word", minutos: 15,
    queMide: "Fórmulas, tablas, filtros y formato en Excel; documentos, estilos y correspondencia en Word.",
    paraQuien: "Asistentes, auxiliares, contabilidad, recursos humanos y cualquier puesto de oficina.",
    claves: ["asistente", "auxiliar", "administrativ", "contab", "oficina", "excel", "secretari", "analista", "recursos humanos"], color: "#12a5a0",
    sello: "Oficina en orden", lema: "Pone los datos y los documentos a trabajar a su favor.",
    competencia: "Organización y manejo de herramientas digitales",
    conductas: {
      solido: ["Arma tablas limpias, con filtros y sumas correctas.", "Da formato a documentos y cartas de oficina sin ayuda.", "Encuentra y corrige datos repetidos o mal escritos."],
      destacado: ["Usa fórmulas para ahorrar horas de trabajo a mano.", "Convierte datos sueltos en un reporte que se entiende de un vistazo.", "Entrega documentos con estilo uniforme, listos para enviar."],
    },
    reforzar: ["Practica SUMAR.SI, BUSCARV y los filtros con una tabla real.", "En Word, usa estilos de título en vez de poner negrita a mano.", "Antes de entregar, revisa que los totales cuadren."],
    fortalecer: "Excel y Word con ayuda de la IA: fórmulas, reportes y documentos en minutos",
  },
  {
    id: "ortografia_redaccion", nombre: "Ortografía y redacción", corto: "Redacción", minutos: 12,
    queMide: "Acentos, puntuación, uso correcto de las palabras y cómo escribes un correo o un aviso claro.",
    paraQuien: "Recepción, secretariado, servicio al cliente por escrito, mercadeo y oficina.",
    claves: ["recepcion", "secretari", "redact", "mercadeo", "comunicacion", "asistente", "correo", "contenido"], color: "#f2557a",
    sello: "Palabra clara", lema: "Escribe para que se entienda a la primera.",
    competencia: "Comunicación escrita",
    conductas: {
      solido: ["Escribe correos y avisos sin faltas que llamen la atención.", "Usa bien los acentos y la puntuación de todos los días.", "Va al punto: lo que escribe se entiende sin explicar."],
      destacado: ["Redacta correos formales que representan bien a la empresa.", "Corrige textos de otros con seguridad.", "Adapta el tono: formal con un cliente, cercano con el equipo."],
    },
    reforzar: ["Lee en voz alta lo que escribes: las comas van donde respiras.", "Repasa los acentos de las palabras que más usas en el trabajo.", "Un correo bueno dice en la primera línea qué necesitas."],
    fortalecer: "redacción de correos profesionales con apoyo de la IA",
  },
  {
    id: "calculo_caja", nombre: "Cálculo para caja y ventas", corto: "Caja", minutos: 10,
    queMide: "Cambio, descuentos, ITBIS, porcentajes y cuadre de caja, rápido y sin errores.",
    paraQuien: "Cajeros, vendedores, despacho, farmacia, supermercados y tiendas.",
    claves: ["caja", "cajer", "venta", "vendedor", "despach", "farmacia", "supermercado", "tienda", "almacen", "mercaderista"], color: "#d99a00",
    sello: "Cuentas claras", lema: "Cuadra la caja sin perder un peso.",
    competencia: "Precisión numérica y responsabilidad con el dinero",
    conductas: {
      solido: ["Da el cambio correcto, rápido y sin calculadora para lo básico.", "Aplica descuentos e ITBIS sin equivocarse.", "Cuadra su caja al final del turno."],
      destacado: ["Calcula porcentajes y descuentos combinados al momento.", "Detecta un error de cobro antes de que llegue al cliente.", "Se le puede confiar el manejo de efectivo desde el primer día."],
    },
    reforzar: ["Practica el ITBIS: precio × 1.18 y precio ÷ 1.18.", "Para descuentos dobles, aplica uno y después el otro, no los sumes.", "Cuenta el cambio hacia arriba, desde el precio hasta lo que te pagaron."],
    fortalecer: "herramientas digitales para caja, ventas e inventario",
  },
];

export const infoPrueba = (id: string) => PRUEBAS.find((p) => p.id === id) ?? null;
export const NIVEL_TXT: Record<Nivel, string> = { destacado: "Destacado", solido: "Sólido" };

/** Qué significa cada nivel, en una frase que entiende cualquier reclutador. */
export const NIVEL_SENTIDO: Record<Nivel, string> = {
  solido: "Lo hace bien y sin supervisión",
  destacado: "Lo domina y podría enseñarlo",
};
export const NIVEL_UMBRAL: Record<Nivel, string> = { solido: "70 % o más de aciertos", destacado: "85 % o más de aciertos" };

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

/** Enlace para agregar la insignia como licencia o certificación en LinkedIn. */
export function linkedinUrl(i: Pick<Insignia, "ref" | "prueba" | "nivel" | "fecha">): string {
  const info = infoPrueba(i.prueba);
  const d = new Date(i.fecha);
  const fin = vigenteHasta(i.fecha);
  const p = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: `${info?.nombre ?? "Habilidad verificada"} · Nivel ${NIVEL_TXT[i.nivel]}`,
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
