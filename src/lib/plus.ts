/** Enlace Plus: planes, llamadas a la base y acceso guardado en este equipo (22 dic 2026). La base manda en precios y permisos. */
import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { leerCV, type CV } from "@/lib/cv";
import { DISENOS_GRATIS_HASTA, DISENOS_PLUS, PLUS_ACTIVO } from "@/lib/plus-flag";
import type { Preferencias } from "@/lib/plus-motor";

export type IdPlan = "kit" | "mes" | "trimestre";
export type Plan = { id: IdPlan; nombre: string; precio: number; dias: number; entregas: number | null };
export type InfoPlus = { ventas: boolean; garantia: number; por_entrega: number; tasa: number; provisional: number; enlaces: Partial<Record<IdPlan, string>>; transferencia: boolean; planes: Plan[] };
/** Lo que se muestra mientras responde la base (o si no responde). Las ventas quedan cerradas hasta que ella diga lo contrario. */
export const INFO_BASE: InfoPlus = {
  ventas: false, garantia: 7, por_entrega: 5, tasa: 62, provisional: 24, enlaces: {}, transferencia: false,
  planes: [{ id: "kit", nombre: "Kit una vez", precio: 199, dias: 30, entregas: 1 }, { id: "mes", nombre: "Plus 30 días", precio: 299, dias: 30, entregas: null }, { id: "trimestre", nombre: "Plus 90 días", precio: 599, dias: 90, entregas: null }],
};
/** Con menos vacantes que estas no conviene pagar: se le dice a la persona y se le ofrece la alerta gratis. */
export const MINIMO_PARA_VENDER = 5;
/** Mientras completa su CV, recuerda que venía de un pedido (se lee en /cv para ofrecerle volver). */
export const VOLVER_PLUS = "enlace-plus-volver";
/** Dirección de la página de planes. Con el interruptor apagado agrega la vista previa, para que quien la prueba no caiga en «Muy pronto». */
export const irAPlus = (q = "") => { const p = new URLSearchParams(q); if (!PLUS_ACTIVO) p.set("vista", "1"); const t = p.toString(); return t ? `/plus?${t}` : "/plus"; };
export const rd = (n: number) => `RD$${Math.round(n).toLocaleString("es-DO")}`;

export async function rpcPlus<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(fn as never, args as never);
  if (error) throw error;
  return data as unknown as T;
}
/** Mensaje para la persona a partir del error de la base. */
export function errorPlus(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? e);
  const t: Record<string, string> = { plus_cerrado: "Todavía no estamos recibiendo pedidos. Vuelve pronto.", correo: "Revisa tu correo.", whatsapp: "Revisa tu WhatsApp: deben ser 10 números.", nombre: "Escribe tu nombre.", acepto: "Falta aceptar los términos.", cv: "Tu CV necesita al menos el puesto que buscas.", limite: "Hiciste varios pedidos hoy. Intenta mañana o escríbenos.", pedido: "No encontramos ese pedido con ese correo.", referencia: "Escribe el número de referencia de tu transferencia.", fuera_de_plazo: "El plazo para pedir la devolución ya pasó. Escríbenos y lo vemos.", plan: "Ese plan no está disponible.", cupon: "Ese código no existe, ya venció o se agotó.", usado: "Ya usaste ese código con este correo." };
  return Object.entries(t).find(([k]) => m === k || m.startsWith(k))?.[1] ?? "No se pudo completar. Intenta otra vez en un minuto.";
}

export function useInfoPlus(): InfoPlus {
  const [i, setI] = useState<InfoPlus>(INFO_BASE);
  useEffect(() => { let vivo = true; void rpcPlus<InfoPlus | null>("plus_info").then((x) => { if (vivo && x?.planes?.length) setI({ ...INFO_BASE, ...x }); }).catch(() => undefined); return () => { vivo = false; }; }, []);
  return i;
}

export type EstadoVacante = "nueva" | "enviada" | "seguimiento" | "entrevista" | "contratado" | "no_va";
export type VacantePlus = { id: string; entrega: number; pct: number; porque: string[]; estado: EstadoVacante; estado_at: string | null; enviada_at: string | null; nota: string | null; creado: string };
export type MiPlan = {
  nombre: string; correo: string; whatsapp: string; cv: CV; prefs: Preferencias; tareas: Record<string, boolean>;
  estado: "espera" | "activo" | "pausado" | "vencido"; provisional: boolean; plan: IdPlan | null; plan_nombre: string | null;
  desde: string | null; vence: string | null; pausado_at: string | null; entrega: number; restantes: number | null; proxima: string | null; ultima: string | null;
  empleo_at: string | null; baja_correos: boolean; devolver_at: string | null; garantia_hasta: string | null;
  vacantes: VacantePlus[]; pedidos: { codigo: string; plan: string; precio: number; estado: string; creado: string; pagado_at: string | null }[];
};
export type Pedido = { codigo: string; precio: number; plan: string; token: string | null; existente: boolean; datos_pago: string; enlace: string | null; /** Entró con un código: ya está activo y no hay nada que pagar. */ activado?: boolean };

// ───────── El enlace personal, guardado en este equipo ─────────
export const LLAVE_PLUS = "enlace-plus";
export const leerLlave = () => { try { return localStorage.getItem(LLAVE_PLUS) ?? ""; } catch { return ""; } };
export const guardarLlave = (t: string) => { try { if (t) localStorage.setItem(LLAVE_PLUS, t); else localStorage.removeItem(LLAVE_PLUS); } catch { /* sin almacenamiento */ } };
/** Lee el enlace personal de la dirección (#t=…) y lo quita de la barra, para que no quede en capturas ni en el historial. */
export function tomarLlave(): string {
  const t = new URLSearchParams(window.location.hash.slice(1)).get("t") ?? "";
  if (t) { guardarLlave(t); window.history.replaceState(null, "", window.location.pathname + window.location.search); return t; }
  return leerLlave();
}

// ───────── Diseños de CV ─────────
const GANADOS = "enlace-cv-disenos-mios";
const ganados = (): string[] => { try { const x = JSON.parse(localStorage.getItem(GANADOS) ?? "[]") as unknown; return Array.isArray(x) ? x.filter((d): d is string => typeof d === "string") : []; } catch { return []; } };
export const esDePlus = (id: string) => PLUS_ACTIVO && DISENOS_PLUS.includes(id);
export const enPromo = (ahora = Date.now()) => ahora < new Date(`${DISENOS_GRATIS_HASTA}T23:59:59-04:00`).getTime();
/** Cómo se cuentan los diseños en los textos: todos mientras son gratis, solo los gratis después. */
export const textoDisenos = () => (PLUS_ACTIVO && !enPromo() ? `${15 - DISENOS_PLUS.length} diseños gratis` : "15 diseños");
/** Mientras dure la promoción, el diseño que la persona usa se le queda. Se anota aunque la sección siga apagada, para cumplirlo desde el primer día. */
export function anotarDiseno(id: string) { if (DISENOS_PLUS.includes(id) && enPromo() && !ganados().includes(id)) try { localStorage.setItem(GANADOS, JSON.stringify([...ganados(), id])); } catch { /* sin almacenamiento */ } }
/** ¿Hay que tener Plus para descargar con este diseño? */
export function useDisenosPlus(): { cerrado: (id: string) => boolean; plus: boolean } {
  const [plus, setPlus] = useState(false);
  useEffect(() => { const t = PLUS_ACTIVO ? leerLlave() : ""; if (t) void rpcPlus<{ activo: boolean } | null>("plus_acceso", { p_token: t }).then((x) => setPlus(!!x?.activo)).catch(() => undefined); }, []);
  return { plus, cerrado: (id) => esDePlus(id) && !plus && !enPromo() && !ganados().includes(id) };
}

/** ¿El CV guardado alcanza para elegir vacantes y escribir mensajes? */
export const cvAlcanza = (cv: CV | null): cv is CV => !!cv && cv.nombre.trim().length > 2 && cv.puesto.trim().length > 2 && (cv.experiencia.some((e) => e.puesto.trim()) || cv.educacion.some((e) => e.titulo.trim()) || cv.habilidades.trim().length > 5);
export const cvGuardado = () => { const c = leerCV(); return cvAlcanza(c) ? c : null; };
