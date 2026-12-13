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
export const CANTIDADES = { operativa: [5, 10, 20], profesional: [3, 5] } as const;
export const GRATIS_HASTA = { operativa: 5, profesional: 3 } as const;
export const precioDe = (tipo: "operativa" | "profesional", cantidad: number) =>
  PAQUETES.find((p) => p.tipo === tipo && p.cantidad >= cantidad)?.precio ?? PAQUETES.filter((p) => p.tipo === tipo).at(-1)!.precio;
/** Compatibilidad con lo anterior. */
export const PRECIO_OPERATIVA = 2900;
export const PRECIO_PROFESIONAL = 3500;

export type PedidoTerna = {
  empresa: string; rnc: string; contacto: string; correo: string; whatsapp: string; puesto: string; area: string;
  provincia: string; nivel: string; salario: string; modalidad: string; horario: string; requisitos: string;
  cantidad: number; tipo: "operativa" | "profesional"; confidencial: boolean;
};

export const pedidoVacio: PedidoTerna = {
  empresa: "", rnc: "", contacto: "", correo: "", whatsapp: "", puesto: "", area: "", provincia: "", nivel: "",
  salario: "", modalidad: "", horario: "", requisitos: "", cantidad: 10, tipo: "operativa", confidencial: false,
};

export async function solicitarTerna(p: PedidoTerna, origen: string): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const { data, error } = await supabase.rpc("terna_solicitar" as never, { p: { ...p, acepta: true, origen } } as never);
  if (error) {
    const m = error.message;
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
