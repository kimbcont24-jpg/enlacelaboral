import { useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { contenidoInicial, contenidoSitio, olvidarContenidoSitio, type ContenidoSitio } from "@/lib/contenido-sitio";

/** Interruptores del sitio. Se guardan en contenido_sitio y los respeta también el servidor. */
export const CONTROLES = [
  { clave: "ctl_empresas", titulo: "Recibir vacantes de empresas", ayuda: "El formulario de /empresas. Apagado: muestra «recepción en pausa» y el servidor rechaza envíos." },
  { clave: "ctl_pedidos", titulo: "Recibir pedidos de CV", ayuda: "Los pedidos de /impulso. Apagado: nadie puede crear pedidos nuevos." },
  { clave: "ctl_avisos_pedidos", titulo: "Correo de aviso de pedidos nuevos", ayuda: "Automático cada 15 minutos. Apagado: los pedidos se guardan, pero no te llega correo." },
  { clave: "ctl_redes", titulo: "Compartir vacantes autorizadas en redes", ayuda: "Telegram (y luego Facebook/Instagram). Apagado: no se comparte nada solo." },
  { clave: "ctl_renovar", titulo: "Avisos de renovación a empresas", ayuda: "Correo diario a quien publicó, cuando le quedan 5 días. Apagado: no se avisa a nadie." },
  { clave: "ctl_hojas", titulo: "Sincronizar hojas de Google", ayuda: "Actualización diaria desde las hojas conectadas. Apagado: no se importa ni se cierra nada." },
] as const;

export type ClaveControl = (typeof CONTROLES)[number]["clave"];

/** Un mensaje del aviso de arriba. Pueden ser varios: rotan solos. */
export type MensajeAviso = { texto: string; etiqueta: string; enlace: string; boton: string };

export type Controles = {
  activos: Record<ClaveControl, boolean>;
  aviso: { visible: boolean; texto: string; tipo: "info" | "alerta"; hasta: string; mensajes: MensajeAviso[]; vivos: boolean; vencido: boolean };
};

export const MAX_MENSAJES_AVISO = 5;

/** Lee «aviso_mensajes» (JSON). Si no existe, usa el texto de siempre («aviso_texto»). */
function leerMensajes(json: string | undefined, textoViejo: string): MensajeAviso[] {
  const limpiar = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  try {
    const arr = JSON.parse(json ?? "[]") as unknown;
    if (Array.isArray(arr)) {
      const ms = arr
        .map((x) => { const o = (x ?? {}) as Record<string, unknown>; return { texto: limpiar(o.texto, 200), etiqueta: limpiar(o.etiqueta, 14), enlace: limpiar(o.enlace, 300), boton: limpiar(o.boton, 24) }; })
        .filter((m) => m.texto.length > 0)
        .slice(0, MAX_MENSAJES_AVISO);
      if (ms.length) return ms;
    }
  } catch { /* JSON dañado: se usa el texto de siempre */ }
  return textoViejo ? [{ texto: textoViejo, etiqueta: "", enlace: "", boton: "" }] : [];
}

const porDefecto: Controles = {
  activos: { ctl_empresas: true, ctl_pedidos: true, ctl_avisos_pedidos: true, ctl_redes: true, ctl_renovar: true, ctl_hojas: true },
  aviso: { visible: false, texto: "", tipo: "info", hasta: "", mensajes: [], vivos: false, vencido: false },
};

function aControles(contenido: ContenidoSitio): Controles {
  const m = new Map(Object.entries(contenido));
  const activos = { ...porDefecto.activos };
  for (const c of CONTROLES) activos[c.clave] = m.get(c.clave) !== "off";
  const texto = (m.get("aviso_texto") ?? "").trim();
  // «aviso_hasta» (AAAA-MM-DD, opcional): el aviso se quita solo al terminar ese día (hora de RD).
  const hasta = (m.get("aviso_hasta") ?? "").trim();
  const vencido = /^\d{4}-\d{2}-\d{2}$/.test(hasta) && Date.now() > new Date(`${hasta}T23:59:59-04:00`).getTime();
  const mensajes = leerMensajes(m.get("aviso_mensajes"), texto);
  // «aviso_vivos»: mensajes que escribe el sitio con números reales (lib/aviso-vivo). La fecha de quitarse solo aplica a los de Kim.
  const vivos = m.get("aviso_vivos") !== "off";
  return { activos, aviso: { vivos, vencido, visible: m.get("ctl_aviso") === "on" && (vivos || (mensajes.length > 0 && !vencido)), texto, tipo: m.get("aviso_tipo") === "alerta" ? "alerta" : "info", hasta, mensajes } };
}

/**
 * El contenido llega con la página (ver lib/contenido-sitio): el aviso de arriba sale desde el primer pintado
 * en lugar de aparecer después y empujar la página. Luego se confirma con la base (una consulta compartida).
 */
export function useControles() {
  const q = useQuery({
    queryKey: ["controles"],
    queryFn: async () => aControles(await contenidoSitio()),
    staleTime: 30_000,
    initialData: () => { const c = contenidoInicial(); return c ? aControles(c) : undefined; },
    initialDataUpdatedAt: 0,
  });
  return { ...(q.data ?? porDefecto), cargando: q.isLoading };
}

export function useGuardarControl() {
  const qc = useQueryClient();
  return async (clave: string, valor: string) => {
    const { error } = await supabase.from("contenido_sitio").upsert({ clave, valor, updated_at: new Date().toISOString() });
    if (!error) { olvidarContenidoSitio(); await qc.invalidateQueries({ queryKey: ["controles"] }); }
    return !error;
  };
}
