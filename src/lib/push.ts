// Avisos en el teléfono (Web Push): gratis y sin correo. Sirve también a quien aplicó solo con su WhatsApp.
import { supabase } from "@/integrations/supabase/client";

import { VAPID_PUBLICA } from "@/lib/vapid";
const CLAVE_IDS = "enlace-aplicaciones-ids";

export type EstadoPush = "no_soporta" | "iphone_instalar" | "bloqueado" | "activo" | "inactivo";

const esIPhone = () => typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);
const instalada = () => typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true);

export async function estadoPush(): Promise<EstadoPush> {
  if (typeof window === "undefined") return "no_soporta";
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || typeof Notification === "undefined") return esIPhone() && !instalada() ? "iphone_instalar" : "no_soporta";
  if (Notification.permission === "denied") return "bloqueado";
  const reg = await navigator.serviceWorker.getRegistration("/sw.js").catch(() => undefined);
  const sub = await reg?.pushManager.getSubscription().catch(() => null);
  return sub ? "activo" : "inactivo";
}

const aBytes = (b64: string) => {
  const p = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + p).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};
const idsLocales = (): string[] => { try { return (JSON.parse(localStorage.getItem(CLAVE_IDS) ?? "[]") as string[]).filter((x) => /^[0-9a-f-]{36}$/i.test(x)); } catch { return []; } };

/** Pide permiso y guarda la suscripción (unida a la cuenta si hay sesión, y a las aplicaciones de este teléfono). */
export async function activarPush(): Promise<EstadoPush | "error"> {
  const e = await estadoPush();
  if (e === "no_soporta" || e === "iphone_instalar" || e === "bloqueado") return e;
  try {
    const permiso = await Notification.requestPermission();
    if (permiso !== "granted") return permiso === "denied" ? "bloqueado" : "inactivo";
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(VAPID_PUBLICA) }));
    const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
    const { error } = await supabase.rpc("guardar_push" as never, { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_aplicaciones: idsLocales() } as never);
    return error ? "error" : "activo";
  } catch { return "error"; }
}

/** Después de aplicar o de entrar: si ya tiene avisos activos, suma la aplicación nueva / la cuenta en silencio. */
export async function refrescarPush() {
  if ((await estadoPush()) !== "activo") return;
  const reg = await navigator.serviceWorker.getRegistration("/sw.js");
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
  await supabase.rpc("guardar_push" as never, { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_aplicaciones: idsLocales() } as never);
}

export async function desactivarPush() {
  const reg = await navigator.serviceWorker.getRegistration("/sw.js");
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await supabase.rpc("quitar_push" as never, { p_endpoint: sub.endpoint } as never);
  await sub.unsubscribe();
}

/** Persona del Banco de Talento: activa avisos con su enlace privado (sin cuenta). Así el piloto automático le llega al instante. */
export async function activarPushBanco(token: string): Promise<EstadoPush | "error"> {
  const e = await estadoPush();
  if (e === "no_soporta" || e === "iphone_instalar" || e === "bloqueado") return e;
  try {
    const permiso = await Notification.requestPermission();
    if (permiso !== "granted") return permiso === "denied" ? "bloqueado" : "inactivo";
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(VAPID_PUBLICA) }));
    const j = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
    const { data, error } = await supabase.rpc("banco_push" as never, { p_token: token, p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth } as never);
    return error || !data ? "error" : "activo";
  } catch { return "error"; }
}
export async function bancoTienePush(token: string): Promise<boolean> {
  const { data } = await supabase.rpc("banco_tiene_push" as never, { p_token: token } as never);
  return !!data;
}
