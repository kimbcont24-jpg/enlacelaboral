/**
 * Agentes de reclutamiento de Talento Listo (12 dic 2026).
 * Idea de Kim, inspirada en neurocadem.com (agentes virtuales que cargan con el trabajo operativo): un equipo de
 * agentes virtuales, cada uno especializado en un sector, que se asigna a las empresas que piden candidatos.
 *
 * Cómo trabajan hoy: con reglas, sin IA de pago (no hay clave de IA en el sitio). Cada agente
 *  · se asigna solo por el área del pedido,
 *  · ordena el Banco de Talento por ajuste y propone a quién invitar,
 *  · escribe los mensajes de WhatsApp con su propio tono y firma,
 *  · arma el guion de la llamada de filtro y el «por qué encaja»,
 *  · avisa qué toca hoy (recordatorios, plazo de 72 h, seguimientos del día 1, 3, 7 y 15).
 * La persona (Kim o el equipo humano) supervisa, llama y decide. Ante empresas y candidatos se presentan como
 * agentes virtuales del equipo de reclutadores: nunca se hacen pasar por personas.
 */

export type Agente = {
  id: string;
  nombre: string;
  rol: string;
  sector: string;
  areas: string[];
  /** Colores del avatar (degradado) y del acento. */
  de: string; a: string; acento: string;
  /** Rasgos que se notan en cómo escribe. */
  tono: string;
  frase: string;
  saludo: (nombre: string) => string;
  cierre: string;
  /** Preguntas de la llamada de filtro propias del sector (además de las comunes). */
  preguntas: string[];
  /** Personalidad (13 dic 2026): retrato, qué puestos recluta, qué mira primero y su estilo. Es un agente virtual, no una persona. */
  foto?: string;
  /** Para escribir «la agente» o «el agente». */
  ella?: boolean;
  especialidad: string;
  mira: string[];
  estilo: string;
};

export const AGENTES: Agente[] = [
  {
    id: "ambar", ella: true, nombre: "Ámbar", rol: "Agente de hospitalidad", sector: "Hoteles, turismo y restaurantes",
    areas: ["Hotelería y Turismo", "Gastronomía y Restaurantes", "Belleza y Cuidado Personal"],
    de: "#f59e0b", a: "#b45309", acento: "#fbbf24", tono: "Cálida y cercana", frase: "Buena actitud se nota desde el primer «hola».",
    saludo: (n) => `¡Hola, ${n}! 😊`, cierre: "Un abrazo",
    preguntas: ["¿Puedes trabajar turnos rotativos, fines de semana y feriados?", "¿Qué tal tu inglés para atender huéspedes?", "Si el trabajo es en zona turística, ¿cómo te trasladarías?"],
    foto: "/agentes/ambar.webp", especialidad: "Recepcionistas, camareras de piso, meseros, cocineros, bartenders y estilistas",
    mira: ["Actitud de servicio y buena sonrisa", "Disponibilidad para turnos y feriados", "Inglés para atender huéspedes"],
    estilo: "Cálida y detallista. Piensa como un huésped: si a ella la atienden bien, sabe que tu cliente también.",
  },
  {
    id: "teo", nombre: "Teo", rol: "Agente comercial", sector: "Ventas, call center y atención al cliente",
    areas: ["Ventas", "Servicio al Cliente", "Mercadeo y Comunicación"],
    de: "#1d6ff2", a: "#0a2f5c", acento: "#60a5fa", tono: "Energético y directo", frase: "Quien vende bien, escucha primero.",
    saludo: (n) => `¡Saludos, ${n}!`, cierre: "Éxitos",
    preguntas: ["¿Te sientes cómodo/a trabajando con metas e incentivos?", "¿Has trabajado en call center o atención telefónica?", "¿Tienes computadora e internet estable por si es remoto?"],
    foto: "/agentes/teo.webp", especialidad: "Vendedores, agentes de call center, cajeras, promotores y ejecutivos de servicio",
    mira: ["Comunicación clara y buena energía", "Que no le tenga miedo a las metas", "Inglés si el call center es bilingüe"],
    estilo: "Rápido y motivador. Le encanta conectar gente con metas y no deja una llamada sin respuesta.",
  },
  {
    id: "marco", nombre: "Marco", rol: "Agente de operaciones", sector: "Producción, logística, mantenimiento y servicios",
    areas: ["Producción", "Logística", "Mantenimiento y Técnicos", "Limpieza y Servicios Generales", "Seguridad", "Agropecuaria y Medio Ambiente", "Operaciones"],
    de: "#14b8a6", a: "#0f5f57", acento: "#5eead4", tono: "Práctico y claro", frase: "Puntualidad y constancia valen oro en planta.",
    saludo: (n) => `Hola, ${n}.`, cierre: "Saludos",
    preguntas: ["¿Puedes trabajar en turnos de día y de noche?", "¿Tienes licencia de conducir? ¿De qué categoría?", "¿Has manejado montacargas, herramientas o equipos de planta?"],
    foto: "/agentes/marco.webp", especialidad: "Operarios, ayudantes de almacén, choferes, técnicos, vigilantes y conserjes",
    mira: ["Puntualidad y constancia", "Cómo llega al trabajo y en qué turno puede", "Licencia y manejo de equipos"],
    estilo: "Práctico, serio y confiable. Cuida que la gente no solo llegue, sino que se quede.",
  },
  {
    id: "lia", ella: true, nombre: "Lía", rol: "Agente administrativa", sector: "Oficina, finanzas, salud, educación y legal",
    areas: ["Administración", "Contabilidad y Finanzas", "Recursos Humanos", "Legal", "Salud", "Educación"],
    de: "#a78bfa", a: "#6d28d9", acento: "#c4b5fd", tono: "Ordenada y amable", frase: "Los detalles hacen la diferencia.",
    saludo: (n) => `Hola, ${n}, ¿cómo estás?`, cierre: "Quedo atenta",
    preguntas: ["¿Qué programas manejas (Excel, sistemas contables, ERP)?", "¿Tienes título o estás estudiando? ¿En qué etapa?", "¿Tienes disponibilidad de lunes a viernes en horario de oficina?"],
    foto: "/agentes/lia.webp", especialidad: "Auxiliares contables, asistentes administrativos, analistas de RR. HH., enfermeras y docentes",
    mira: ["Orden y responsabilidad", "Estudios y herramientas que domina", "Estabilidad en sus trabajos anteriores"],
    estilo: "Organizada, serena y precisa. Revisa cada detalle antes de recomendar a alguien.",
  },
  {
    id: "nova", ella: true, nombre: "Nova", rol: "Agente de perfiles técnicos", sector: "Tecnología, ingeniería y profesionales",
    areas: ["Tecnología", "Ingeniería y Construcción"],
    de: "#ec4899", a: "#7e22ce", acento: "#f9a8d4", tono: "Precisa y curiosa", frase: "El talento técnico se demuestra con ejemplos.",
    saludo: (n) => `Hola, ${n}.`, cierre: "Un saludo",
    preguntas: ["¿Qué proyecto reciente te representa mejor?", "¿Qué herramientas o tecnologías dominas?", "¿Prefieres presencial, híbrido o remoto?"],
    foto: "/agentes/nova.webp", especialidad: "Desarrolladores, soporte técnico, ingenieros, técnicos de redes y analistas de datos",
    mira: ["Habilidades técnicas comprobables", "Ganas de aprender rápido", "Proyectos o portafolio que mostrar"],
    estilo: "Curiosa y analítica. Habla el idioma de los equipos técnicos y detecta talento que otros no ven.",
  },
];

export const PREGUNTAS_COMUNES = [
  "¿Te sigue interesando la oportunidad que te compartimos?",
  "¿Cuándo podrías empezar?",
  "¿Cuánto aspiras a ganar al mes?",
  "¿Dónde vives y cómo llegarías al trabajo?",
];

export const agentePorId = (id: string | null | undefined) => AGENTES.find((a) => a.id === id) ?? null;

/** Asignación automática: por el área del pedido; si es profesional y el área no está cubierta, Nova; si no, Marco. */
export function asignarAgente(area: string, tipo: string): Agente {
  return AGENTES.find((a) => a.areas.includes(area)) ?? (tipo === "profesional" ? AGENTES[4]! : AGENTES[2]!);
}

/**
 * Clasificación automática de cada perfil del Banco (12 dic 2026): a qué agente le toca (por área), si es operativo o
 * profesional (por nivel) y qué tan completo está para escoger con precisión.
 */
type PerfilClasif = { area: string; nivel: string | null; experiencia: string | null; disponibilidad: string | null; habilidades: string | null; salario_esperado?: string | null; turnos?: string[] | null; ingles?: string | null; licencia?: string | null };
export const tipoDePerfil = (nivel: string | null) => (nivel && ["Directivo", "Gerencial", "Supervisión", "Profesional"].includes(nivel) ? "profesional" : "operativa");
export const agenteDePerfil = (p: PerfilClasif) => asignarAgente(p.area, tipoDePerfil(p.nivel));
export const FALTAN_LABEL: Record<string, string> = { nivel: "nivel", experiencia: "experiencia", disponibilidad: "cuándo empieza", salario: "salario esperado", turnos: "horarios", ingles: "inglés", licencia: "licencia", habilidades: "habilidades" };
export function completitud(p: PerfilClasif): { pct: number; faltan: string[] } {
  const campos: [string, boolean][] = [
    ["nivel", !!p.nivel], ["experiencia", !!p.experiencia], ["disponibilidad", !!p.disponibilidad], ["salario", !!p.salario_esperado],
    ["turnos", !!p.turnos?.length], ["ingles", !!p.ingles], ["licencia", !!p.licencia], ["habilidades", !!p.habilidades],
  ];
  const faltan = campos.filter(([, ok]) => !ok).map(([k]) => k);
  return { pct: Math.round(((campos.length - faltan.length) / campos.length) * 100), faltan };
}

export const elLa = (ag: Agente) => (ag.ella ? "la" : "el");

export const firma = (ag: Agente) => `${ag.cierre},\n${ag.nombre} · ${ag.rol} virtual del equipo de reclutadores de Enlace Laboral`;

type PersonaMin = { nombre: string; puesto: string; provincia: string; experiencia: string | null; estudios: string | null; habilidades: string | null; disponibilidad: string | null; movilidad: boolean | null; turnos?: string[] | null; ingles?: string | null; licencia?: string | null; vehiculo?: boolean | null };
type TernaMin = { puesto: string; provincia: string; area: string };
type InvMin = { expectativa: string | null; disponible_desde: string | null; verificado: boolean };

const EXP: Record<string, string> = { sin: "sin experiencia previa, con ganas de empezar", menos1: "menos de 1 año de experiencia", "1a3": "de 1 a 3 años de experiencia", "3a5": "de 3 a 5 años de experiencia", mas5: "más de 5 años de experiencia" };

/** El agente redacta el «por qué encaja» que ve la empresa, con lo que sabemos (sin inventar nada). */
export function redactarEncaje(p: PersonaMin, t: TernaMin, inv: InvMin, razones: string[]): string {
  const partes: string[] = [];
  const exp = p.experiencia ? EXP[p.experiencia] : "";
  partes.push(`${exp ? `${exp.charAt(0).toUpperCase()}${exp.slice(1)}` : "Perfil"} como ${p.puesto.toLowerCase()}`);
  const coincide = razones.find((r) => r.startsWith("coincide:"));
  if (coincide) partes.push(`con experiencia en ${coincide.replace("coincide: ", "")}`);
  if (p.habilidades) partes.push(`maneja ${p.habilidades.split(/[,;]/).slice(0, 3).map((x) => x.trim()).filter(Boolean).join(", ").toLowerCase()}`);
  const lugar = p.provincia === t.provincia ? `vive en ${p.provincia}` : p.movilidad ? `vive en ${p.provincia} y puede trasladarse` : `vive en ${p.provincia}`;
  partes.push(lugar);
  const empieza = inv.disponible_desde || p.disponibilidad;
  if (empieza) partes.push(`puede empezar: ${empieza.toLowerCase()}`);
  if (inv.expectativa) partes.push(`aspira a ${inv.expectativa}`);
  if (p.turnos?.length) partes.push(`puede trabajar en horario ${p.turnos.join(", ").toLowerCase()}`);
  if (p.ingles && p.ingles !== "No") partes.push(`inglés ${p.ingles.toLowerCase()}`);
  if (p.licencia && p.licencia !== "No tengo") partes.push(`licencia de ${p.licencia.toLowerCase()}${p.vehiculo ? " con vehículo propio" : ""}`);
  if (p.estudios) partes.push(`estudios: ${p.estudios.toLowerCase()}`);
  let texto = `${partes.join("; ")}.`;
  if (inv.verificado) texto += " Confirmó por llamada su interés en esta oportunidad.";
  return texto.slice(0, 600);
}

/** Paso sugerido por el agente para un pedido. */
export type Paso = { id: string; texto: string; urgente?: boolean; hecho?: boolean };

type TernaPlan = { estado: string; verificada: boolean; cantidad: number; created_at: string; enviada_at: string | null; seguimientos?: Record<string, string>; extras?: string[] | null; tipo?: string; frecuencia?: string; cobro?: string; gratis?: boolean; total_cotizado?: number | null };
/** Lo que el equipo tiene que cumplir por cada extra que compró la empresa (se marca en seguimientos con la clave x-<extra>). */
export const TAREAS_EXTRA: Record<string, string> = {
  entrevistas: "Coordinar las entrevistas: agendar con cada persona, confirmar que va y enviar la agenda a la empresa",
  destacada: "Destacar la vacante 15 días en Enlace y publicarla en el canal",
  radar: "Preparar el radar salarial del puesto con datos del Observatorio y enviarlo",
};
type InvPlan = { id?: string; estado: string; invitado_at: string | null; respondio_at: string | null; en_terna: boolean; verificado: boolean; nota: string | null; reemplazo_at?: string | null; reemplaza_a?: string | null };

export const SEGUIMIENTOS = [
  { id: "d1", dia: 1, t: "Día 1: ¿pudo escribirles?" },
  { id: "d3", dia: 3, t: "Día 3: ¿a quién va a entrevistar?" },
  { id: "d7", dia: 7, t: "Día 7: ¿contrató? ¿necesita reemplazos?" },
  { id: "d15", dia: 15, t: "Día 15: cierre y resultado" },
] as const;

/** Lo que el agente propone hacer ahora con un pedido, en orden. */
export function planDelAgente(t: TernaPlan, invs: InvPlan[]): Paso[] {
  const h = (iso: string | null) => (iso ? (Date.now() - new Date(iso).getTime()) / 36e5 : 0);
  const invitados = invs.filter((i) => i.invitado_at).length;
  const sinEnviar = invs.filter((i) => !i.invitado_at && i.estado === "pendiente").length;
  const sinResp = invs.filter((i) => i.invitado_at && i.estado === "pendiente" && h(i.invitado_at) > 24).length;
  const si = invs.filter((i) => i.estado === "si");
  const enLista = invs.filter((i) => i.en_terna).length;
  const pasos: Paso[] = [];
  if (t.estado === "nueva" || t.estado === "armando") {
    const plazo = t.extras?.includes("urgente") ? 48 : 72;
    const quedan = plazo - h(t.created_at);
    pasos.push({ id: "rnc", texto: "Verificar la empresa (RNC)", hecho: t.verificada });
    pasos.push({ id: "invitar", texto: `Invitar a unas ${t.cantidad * 2} personas del banco (van ${invitados})`, hecho: invitados >= t.cantidad * 2 });
    if (sinEnviar) pasos.push({ id: "enviar", texto: `Enviar el WhatsApp a ${sinEnviar} ${sinEnviar === 1 ? "persona invitada" : "personas invitadas"}`, urgente: true });
    if (sinResp) pasos.push({ id: "recordar", texto: `Recordar a ${sinResp} que no responden hace más de 24 h`, urgente: quedan < 36 });
    const sinLlamar = si.filter((i) => !i.verificado).length;
    if (sinLlamar) pasos.push({ id: "llamar", texto: `Llamar a ${sinLlamar} que ${sinLlamar === 1 ? "dijo" : "dijeron"} que sí (el guion está en el pedido)` });
    const sinNota = si.filter((i) => !i.nota).length;
    if (sinNota) pasos.push({ id: "nota", texto: `Escribir el «por qué encaja» de ${sinNota}` });
    pasos.push({ id: "lista", texto: `Completar la lista: ${enLista} de ${t.cantidad}`, hecho: enLista >= t.cantidad });
    pasos.push({ id: "entregar", texto: quedan > 0 ? `Entregar a tiempo (quedan ${Math.max(0, Math.round(quedan))} h)` : `Plazo de ${plazo} h vencido: entregar hoy`, urgente: quedan < 12 });
  } else if (t.estado === "enviada" || t.estado === "cerrada") {
    const pend = invs.filter((i) => i.reemplazo_at && !invs.some((x) => x.reemplaza_a && x.reemplaza_a === i.id)).length;
    if (pend) pasos.push({ id: "reemplazo", texto: `Reemplazar a ${pend} ${pend === 1 ? "persona" : "personas"} que pidió la empresa`, urgente: true });
  }
  if (t.estado !== "descartada") {
    for (const x of t.extras ?? []) {
      const tarea = TAREAS_EXTRA[x];
      if (tarea) pasos.push({ id: `x-${x}`, texto: tarea, hecho: !!t.seguimientos?.[`x-${x}`], urgente: x === "entrevistas" && t.estado === "enviada" && !t.seguimientos?.[`x-${x}`] });
    }
  }
  if ((t.estado === "enviada" || t.estado === "cerrada") && t.enviada_at) {
    const dias = h(t.enviada_at) / 24;
    // Cobro: lo entregado se factura (el primer pedido solo si quedó monto por pagar).
    if ((t.cobro ?? "pendiente") === "pendiente" && (t.total_cotizado ?? 0) > 0) pasos.push({ id: "cobro", texto: "Facturar el pedido entregado (marca el cobro en «Cobro de este pedido»)", hecho: false, urgente: dias >= 3 });
    if (t.frecuencia === "mensual" && dias >= 28 && !t.seguimientos?.["renovar"]) pasos.push({ id: "renovar", texto: "Renovar el plan mensual: confirmar con la empresa y crear el pedido del nuevo mes", hecho: false, urgente: true });
  }
  if (t.estado === "enviada") {
    const dias = h(t.enviada_at) / 24;
    for (const s of SEGUIMIENTOS) {
      if (dias >= s.dia - 0.5 || t.seguimientos?.[s.id]) pasos.push({ id: s.id, texto: s.t, hecho: !!t.seguimientos?.[s.id], urgente: !t.seguimientos?.[s.id] && dias >= s.dia });
    }
    if (!pasos.length) pasos.push({ id: "espera", texto: "Lista entregada. Primer seguimiento mañana." });
  }
  return pasos;
}
