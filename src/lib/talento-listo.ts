import { supabase } from "@/integrations/supabase/client";
import { EXPERIENCIAS } from "@/lib/banco";

/**
 * Talento Listo (12 dic 2026). La empresa pide una terna; Enlace invita por WhatsApp a personas del Banco de Talento
 * (doble sí) y le envía de 3 a 5 que dijeron que sí, con su ficha. Sin correos: todo por enlaces de un toque.
 *
 * Psicología aplicada:
 *  · Empresa: promesa concreta (72 horas, 3 a 5 personas), primera terna gratis (reciprocidad), garantía (quita miedo),
 *    y un enlace para ver el avance (reduce la incertidumbre, que es lo que más estresa a quien necesita cubrir un puesto).
 *  · Candidato: control total (decide por cada oportunidad), respuesta de un toque y devolución («fuiste considerado»),
 *    porque buscar empleo sin noticias desgasta y hace abandonar.
 */

export { TALENTO_LISTO_ACTIVO } from "@/lib/talento-listo-flag";

export const SITIO = "https://enlacelaboralrd.com";
export const HORAS_PROMESA = 72;

/**
 * Paquetes (12 dic 2026, noche): Kim pidió subir cantidades, p. ej. 10 candidatos listos para operativos.
 * Precio por persona baja con el volumen (anclaje: «RD$290 por candidato listo»). Precios más ITBIS, por confirmar con el contador.
 */
export type Paquete = { id: string; tipo: "operativa" | "profesional"; cantidad: number; precio: number; nombre: string; para: string; destacado?: boolean };
export const PAQUETES: Paquete[] = [
  { id: "op5", tipo: "operativa", cantidad: 5, precio: 1500, nombre: "Arranque", para: "Una plaza o reemplazo puntual" },
  { id: "op10", tipo: "operativa", cantidad: 10, precio: 2900, nombre: "Equipo", para: "Lo más pedido: varias plazas o para escoger con calma", destacado: true },
  { id: "op20", tipo: "operativa", cantidad: 20, precio: 4900, nombre: "Volumen", para: "Aperturas, temporada alta, call centers y zonas francas" },
  { id: "pro5", tipo: "profesional", cantidad: 5, precio: 3500, nombre: "Profesional", para: "Técnicos, supervisores y profesionales" },
];
/**
 * Calculadora con barra (12 dic 2026, noche; idea tomada de PeopleBox). La empresa mueve la barra y el precio se ajusta:
 * el total sube con cada persona, pero cada persona adicional cuesta menos (tramos). Los paquetes de arriba son puntos de la curva.
 *  · Operativos: de 5 a 30. Profesionales: de 3 a 10.
 *  · Precio de lista por persona: RD$300 operativos, RD$750 profesionales (sirve para mostrar el ahorro por volumen).
 */
export const RANGO = { operativa: { min: 5, max: 30, paso: 1, marcas: [5, 10, 15, 20, 25, 30] }, profesional: { min: 3, max: 10, paso: 1, marcas: [3, 5, 7, 10] } } as const;
const CURVA = {
  operativa: [[5, 1500], [10, 2900], [20, 4900], [30, 6900]],
  profesional: [[3, 2250], [5, 3500], [10, 6500]],
} as const;
export const PRECIO_LISTA = { operativa: 300, profesional: 750 } as const;
export const CANTIDADES = { operativa: [5, 10, 20, 30], profesional: [3, 5, 10] } as const;
export const GRATIS_HASTA = { operativa: 5, profesional: 3 } as const;
const ajustar = (tipo: "operativa" | "profesional", n: number) => Math.min(RANGO[tipo].max, Math.max(RANGO[tipo].min, Math.round(n)));
/** Total en pesos (antes de ITBIS) para N personas: interpolación entre tramos, redondeada a 50. */
export const precioDe = (tipo: "operativa" | "profesional", cantidad: number) => {
  const n = ajustar(tipo, cantidad);
  const c = CURVA[tipo];
  for (let i = 1; i < c.length; i++) {
    const [n0, p0] = c[i - 1]; const [n1, p1] = c[i];
    if (n <= n1) return Math.round((p0 + ((p1 - p0) * (n - n0)) / (n1 - n0)) / 50) * 50;
  }
  return c[c.length - 1][1];
};
/** Lo que se paga en el primer pedido: los primeros N van por cuenta de Enlace. */
export const precioPrimerPedido = (tipo: "operativa" | "profesional", cantidad: number) =>
  Math.max(0, precioDe(tipo, cantidad) - precioDe(tipo, GRATIS_HASTA[tipo]));
/** Tiempo de entrega: 72 h hasta 20 operativos o 5 profesionales; más gente, 96 h (prometer solo lo que se cumple). */
export const horasPara = (tipo: "operativa" | "profesional", cantidad: number) =>
  (tipo === "operativa" ? cantidad > 20 : cantidad > 5) ? 96 : HORAS_PROMESA;
export const nombreTramo = (tipo: "operativa" | "profesional", n: number) =>
  tipo === "profesional" ? (n > 5 ? "Profesional Plus" : "Profesional") : n >= 20 ? "Volumen" : n >= 10 ? "Equipo" : "Arranque";
export const resumenCalculo = (tipo: "operativa" | "profesional", cantidad: number) => {
  const n = ajustar(tipo, cantidad);
  const total = precioDe(tipo, n);
  const lista = n * PRECIO_LISTA[tipo];
  return {
    n, total, porPersona: Math.round(total / n), ahorro: Math.max(0, lista - total),
    descuento: Math.max(0, Math.round((1 - total / lista) * 100)), primerPedido: precioPrimerPedido(tipo, n),
    horas: horasPara(tipo, n), tramo: nombreTramo(tipo, n),
    /** Estimación de horas de reclutamiento que se ahorra la empresa: filtrar, llamar y confirmar a cada persona. */
    horasAhorradas: Math.round(n * (tipo === "operativa" ? 1.5 : 2.5)),
  };
};
/** Compatibilidad con lo anterior. */
export const PRECIO_OPERATIVA = 2900;
export const PRECIO_PROFESIONAL = 3500;

/**
 * Talento Listo a la medida (12 dic 2026, noche). Extras que la empresa suma en la calculadora: dejan más por pedido
 * y son cosas que el equipo puede cumplir sin herramientas pagas.
 *  · urgente: lista en 48 h (+30 % del precio de las personas). Solo hasta 10 operativos o 5 profesionales.
 *  · entrevistas: el equipo agenda el día, confirma asistencia por WhatsApp y le manda la agenda a la empresa.
 *  · destacada: su vacante destacada en Enlace 15 días (quien aplique por ahí le llega aparte, sin costo extra).
 *  · radar: cuánto se paga ese puesto en su provincia, con datos del Observatorio de Enlace.
 * Plan mensual: el mismo pedido cada mes con 10 % menos en las personas; se cancela cuando quiera.
 * La base de datos guarda los extras y el monto cotizado; Kim confirma el monto antes de facturar.
 */
export type ExtraId = "urgente" | "entrevistas" | "destacada" | "radar";
export type Frecuencia = "unico" | "mensual";
export type Extra = { id: ExtraId; nombre: string; desc: string; precio: { pct: number } | { fijo: number }; etiqueta?: string };
export const EXTRAS: Extra[] = [
  { id: "urgente", nombre: "Exprés: lista en 48 horas", desc: "Tu reclutador le da prioridad a tu pedido. Hasta 10 operativos o 5 profesionales.", precio: { pct: 30 }, etiqueta: "Para mañana" },
  { id: "entrevistas", nombre: "Coordinamos las entrevistas", desc: "Agendamos el día con cada persona, confirmamos que va y te mandamos la agenda lista.", precio: { fijo: 1500 }, etiqueta: "Ahorra un día" },
  { id: "destacada", nombre: "Tu vacante destacada 15 días", desc: "Arriba en Enlace Laboral y en nuestro canal. Quien aplique por ahí te llega aparte.", precio: { fijo: 690 } },
  { id: "radar", nombre: "Radar salarial del puesto", desc: "Cuánto se paga ese puesto en tu provincia, con datos del Observatorio de Enlace.", precio: { fijo: 500 }, etiqueta: "Paga lo justo" },
];
export const DESCUENTO_MENSUAL = 10;
export const nombreExtra = (id: string) => EXTRAS.find((e) => e.id === id)?.nombre ?? id;
/** Plazo prometido de un pedido ya hecho: 48 h si es exprés, si no 72 h (o 96 h por volumen). */
export const plazoDe = (t: { tipo: string; cantidad: number; extras?: string[] | null }) =>
  t.extras?.includes("urgente") ? 48 : horasPara(t.tipo === "profesional" ? "profesional" : "operativa", t.cantidad);
export type Configuracion = { tipo: "operativa" | "profesional"; cantidad: number; extras: ExtraId[]; frecuencia: Frecuencia };
export const configInicial: Configuracion = { tipo: "operativa", cantidad: 10, extras: [], frecuencia: "unico" };
export const urgentePosible = (tipo: "operativa" | "profesional", n: number) => (tipo === "operativa" ? n <= 10 : n <= 5);
const r50 = (x: number) => Math.round(x / 50) * 50;
export const precioExtra = (e: Extra, base: number) => ("pct" in e.precio ? r50((base * e.precio.pct) / 100) : e.precio.fijo);
/** Cotización completa: personas, descuento mensual, extras, primer pedido y entrega. */
export const cotizar = (c: Configuracion) => {
  const base = precioDe(c.tipo, c.cantidad);
  const extras = EXTRAS.filter((e) => c.extras.includes(e.id) && (e.id !== "urgente" || urgentePosible(c.tipo, c.cantidad)))
    .map((e) => ({ ...e, monto: precioExtra(e, base) }));
  const descMensual = c.frecuencia === "mensual" ? r50((base * DESCUENTO_MENSUAL) / 100) : 0;
  const total = base - descMensual + extras.reduce((a, e) => a + e.monto, 0);
  const gratis = precioDe(c.tipo, GRATIS_HASTA[c.tipo]);
  const urgente = extras.some((e) => e.id === "urgente");
  return { base, extras, descMensual, total, primerPedido: Math.max(0, total - gratis), gratis, horas: urgente ? 48 : horasPara(c.tipo, c.cantidad), urgente };
};

export type PedidoTerna = {
  empresa: string; rnc: string; contacto: string; correo: string; whatsapp: string; puesto: string; area: string;
  provincia: string; nivel: string; salario: string; modalidad: string; horario: string; requisitos: string;
  cantidad: number; tipo: "operativa" | "profesional"; confidencial: boolean;
  extras?: ExtraId[]; frecuencia?: Frecuencia; total?: number;
};

export const pedidoVacio: PedidoTerna = {
  empresa: "", rnc: "", contacto: "", correo: "", whatsapp: "", puesto: "", area: "", provincia: "", nivel: "",
  salario: "", modalidad: "", horario: "", requisitos: "", cantidad: 10, tipo: "operativa", confidencial: false, extras: [], frecuencia: "unico",
};

export async function solicitarTerna(p: PedidoTerna, origen: string): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const { data, error } = await supabase.rpc("terna_solicitar" as never, { p: { ...p, acepta: true, origen } } as never);
  if (error) {
    const m = error.message;
    if (/sin_cuenta|sin_empresa/.test(m)) return { ok: false, error: "Para pedir candidatos entra con tu cuenta de empresa." };
    return { ok: false, error: /intenta_luego/.test(m) ? "Hay muchos pedidos en este momento. Intenta en unos minutos." : /faltan_datos|sin_contacto/.test(m) ? "Revisa los datos marcados." : "No se pudo enviar. Intenta otra vez o escríbenos a info@enlacelaboralrd.com." };
  }
  return { ok: true, token: String(data) };
}

export type CandidatoTerna = {
  id: string; nombre: string; puesto: string; area: string; provincia: string; nivel: string | null; experiencia: string | null;
  estudios: string | null; habilidades: string | null; disponibilidad: string | null; modalidad: string | null; movilidad: boolean | null;
  resumen: string | null; linkedin: string | null; whatsapp: string | null; correo: string | null; nota: string | null;
  resultado: "entrevista" | "contratado" | "no_encaja" | null; respondio: string | null;
  /** El equipo de reclutadores habló con la persona y confirmó disponibilidad e interés. */
  verificado?: boolean; expectativa?: string | null; disponible_desde?: string | null;
  /** La empresa pidió reemplazarla (fecha) · llegó como reemplazo de otra persona. */
  reemplazo?: string | null; nuevo?: boolean;
};

export type VistaTerna = {
  empresa: string; puesto: string; area: string; provincia: string; cantidad: number; tipo: "operativa" | "profesional";
  gratis: boolean; estado: "nueva" | "armando" | "enviada" | "cerrada" | "descartada"; creada: string; enviada: string | null;
  invitados: number; interesados: number; verificados?: number; reclutador?: string | null; agente?: string | null;
  calificacion?: number | null; comentario?: string | null; eventos?: { at: string; texto: string; quien?: string }[]; candidatos: CandidatoTerna[];
  extras?: string[]; frecuencia?: string; total_cotizado?: number | null;
};

export async function verTerna(token: string): Promise<VistaTerna | null> {
  const { data, error } = await supabase.rpc("terna_ver" as never, { p_token: token } as never);
  return error ? null : ((data as unknown as VistaTerna | null) ?? null);
}

export async function marcarResultado(token: string, inv: string, r: "entrevista" | "contratado" | "no_encaja") {
  const { data, error } = await supabase.rpc("terna_resultado" as never, { p_token: token, p_inv: inv, p_resultado: r } as never);
  return !error && !!data;
}

export type Oportunidad = {
  nombre: string; estado: "pendiente" | "si" | "no" | "sin_respuesta"; terna_estado: string; empresa: string | null;
  puesto: string; area: string; provincia: string; nivel: string | null; salario: string | null; modalidad: string | null;
  horario: string | null; requisitos: string | null; verificada: boolean;
};

export async function verOportunidad(token: string): Promise<Oportunidad | null> {
  const { data, error } = await supabase.rpc("oportunidad_ver" as never, { p_token: token } as never);
  return error ? null : ((data as unknown as Oportunidad | null) ?? null);
}

export async function responderOportunidad(token: string, si: boolean): Promise<string> {
  const { data, error } = await supabase.rpc("oportunidad_responder" as never, { p_token: token, p_si: si } as never);
  return error ? "error" : String(data);
}

export async function seguirBuscando(token: string, accion: "sigo" | "consegui" | "pausa"): Promise<string> {
  const { data, error } = await supabase.rpc("banco_seguir" as never, { p_token: token, p_accion: accion } as never);
  return error ? "error" : String(data);
}

export const experienciaTexto = (v: string | null) => EXPERIENCIAS.find((x) => x.v === v)?.t ?? "";
export const enlaceTerna = (token: string) => `${SITIO}/terna/${token}`;
export const enlaceOportunidad = (token: string) => `${SITIO}/oportunidad/${token}`;
export const enlaceSigues = (token: string) => `${SITIO}/sigues/${token}`;
export const waLink = (numero: string, texto: string) => `https://wa.me/${numero.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`;
export const rd = (n: number) => `RD$${n.toLocaleString("es-DO")}`;

/** Días desde la última vez que la persona confirmó que sigue buscando. */
export const diasDesde = (iso: string | null | undefined) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 864e5) : 999);
/** Vigente = confirmó en los últimos 30 días. Es lo que se vende: un banco vivo, no un banco lleno. */
export const vigente = (iso: string | null | undefined) => diasDesde(iso) <= 30;

/** La empresa pide reemplazar a alguien de su lista (dentro de los 15 días). */
export async function pedirReemplazo(token: string, inv: string, motivo: string): Promise<string> {
  const { data, error } = await supabase.rpc("terna_reemplazo" as never, { p_token: token, p_inv: inv, p_motivo: motivo } as never);
  return error ? "error" : String(data);
}
export async function calificarServicio(token: string, estrellas: number, comentario: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("terna_calificar" as never, { p_token: token, p_estrellas: estrellas, p_comentario: comentario } as never);
  return !error && !!data;
}
/** Repite el pedido con un toque (mismo puesto, mismo equipo). Devuelve el enlace privado nuevo. */
export async function repetirPedido(token: string, cantidad: number): Promise<string | null> {
  const { data, error } = await supabase.rpc("terna_repetir" as never, { p_token: token, p_cantidad: cantidad } as never);
  return error ? null : String(data);
}
export type MiOportunidadTL = { token: string; estado: string; creada: string; puesto: string; provincia: string; empresa: string | null; salario: string | null; terna_estado: string };
/** Oportunidades de Talento Listo de la persona, para verlas desde su Banco de Talento. */
export async function misOportunidadesTL(tokenBanco: string): Promise<MiOportunidadTL[]> {
  const { data, error } = await supabase.rpc("banco_mis_ternas" as never, { p_token: tokenBanco } as never);
  return error ? [] : ((data ?? []) as unknown as MiOportunidadTL[]);
}
/** Enlace de «llamado» para un pedido: quien se inscribe por él queda marcado con su origen y se cuenta en el Centro. */
export const origenLlamado = (ternaId: string) => `ll-${ternaId.slice(0, 6)}`;
export const enlaceLlamado = (ternaId: string) => `${SITIO}/banco-de-talento?o=${origenLlamado(ternaId)}`;

/** Empresa de quien está conectado (dueña o miembro del equipo). Solo empresas con cuenta pueden pedir Talento Listo. */
export type EmpresaTL = { id: string; nombre: string; rnc: string | null; verificada: boolean; contacto_nombre: string | null; contacto_email: string | null; contacto_telefono: string | null; provincia: string | null; sector: string | null };
export async function miEmpresaTL(): Promise<{ sesion: boolean; admin: boolean; empresa: EmpresaTL | null }> {
  const { data: ses } = await supabase.auth.getSession();
  if (!ses.session) return { sesion: false, admin: false, empresa: null };
  const { data } = await supabase.rpc("tl_mi_empresa" as never);
  const d = (data ?? {}) as { admin?: boolean; empresa?: EmpresaTL | null };
  return { sesion: true, admin: !!d.admin, empresa: d.empresa ?? null };
}

/** Pedidos de la empresa conectada, para su panel. */
export type PedidoEmpresa = {
  token: string; puesto: string; provincia: string; estado: VistaTerna["estado"]; cantidad: number; tipo: string; creada: string; enviada: string | null;
  gratis: boolean; verificada: boolean; extras: string[]; frecuencia: string; total_cotizado: number | null; calificacion: number | null;
  agente: string | null; reclutador: string | null; invitados: number; interesados: number; entregados: number;
};
export async function misPedidosTL(): Promise<PedidoEmpresa[]> {
  const { data } = await supabase.rpc("mis_ternas" as never);
  return (Array.isArray(data) ? data : []) as PedidoEmpresa[];
}
/** Al entrar con su cuenta desde la página de Talento Listo, el panel la devuelve a donde estaba. */
export const VOLVER_TL = "enlace-volver-talento-listo";
