/**
 * Rutas de Enlace Plus en el servidor (22 dic 2026). Las conecta src/server.ts.
 *
 *  /api/plus-ronda?clave=…        La llama la base cada 10 minutos solo si hay trabajo: elige vacantes, guarda la selección y manda los correos.
 *  /api/plus-ronda/ejemplo?tipo=… Vista previa de un correo con datos inventados.
 *  /api/plus-paypal               Crea el cobro en PayPal y devuelve la dirección para pagar.
 *  /api/plus-paypal/listo         Aquí vuelve la persona después de pagar: se cobra, se activa su plan y entra a su página.
 *
 * PayPal solo funciona si existen PAYPAL_CLIENT_ID, PAYPAL_SECRET y PLUS_CLAVE en Vercel. Sin eso, el botón no sale.
 */
import { asuntoPlus, correoPlus, ejemploPlus, enlaceMiPlan, TIPOS_CORREO_PLUS, type CorreoPlus } from "@/lib/correo-plus";
import { limpiarPrefs, seleccionar } from "@/lib/plus-motor";
import { cvSeguro } from "@/lib/plus-cv";
import { publicadasServidor, type Vacante } from "@/lib/vacantes";

type Entorno = { sbUrl: string; sbKey: string; pasaLimite: (clave: string, max: number, ventanaMs: number) => boolean };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const ir = (a: string) => new Response(null, { status: 303, headers: { location: a, "cache-control": "no-store" } });
const env = (k: string) => process.env[k]?.trim() ?? "";

const rpc = async <T,>(e: Entorno, fn: string, args: Record<string, unknown>): Promise<T> => {
  const r = await fetch(`${e.sbUrl}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: e.sbKey, authorization: `Bearer ${e.sbKey}`, "content-type": "application/json" }, body: JSON.stringify(args) });
  if (!r.ok) throw new Error(`${fn} ${r.status}`);
  const t = await r.text();
  return (t ? JSON.parse(t) : null) as T;
};

async function mandar(c: { a: string; asunto: string; html: string; baja: string }): Promise<{ canal: "brevo" | "resend"; ok: boolean }> {
  const cruda = env("BREVO_API_KEY"), brevo = /^xkeysib-[A-Za-z0-9-]+$/.test(cruda) ? cruda : "", resend = env("RESEND_API_KEY"), headers = { "List-Unsubscribe": `<${c.baja}>` };
  if (brevo) {
    const e = await fetch("https://api.brevo.com/v3/smtp/email", { method: "POST", headers: { "api-key": brevo, "content-type": "application/json", accept: "application/json" }, body: JSON.stringify({ sender: { name: "Enlace Laboral RD", email: "info@enlacelaboralrd.com" }, replyTo: { email: "info@enlacelaboralrd.com" }, to: [{ email: c.a }], subject: c.asunto, htmlContent: c.html, headers }) }).catch(() => null);
    if (e?.ok) return { canal: "brevo", ok: true };
    console.error("plus brevo", e?.status);
  }
  if (!resend) return { canal: "brevo", ok: false };
  const e = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${resend}`, "content-type": "application/json" }, body: JSON.stringify({ from: "Enlace Laboral RD <info@enlacelaboralrd.com>", to: [c.a], subject: c.asunto, html: c.html, reply_to: "info@enlacelaboralrd.com", headers }) }).catch(() => null);
  if (!e?.ok) console.error("plus resend", e?.status);
  await new Promise((s) => setTimeout(s, 550));
  return { canal: "resend", ok: !!e?.ok };
}

/** Elige las vacantes de quienes les toca y manda los correos en cola. */
async function ronda(e: Entorno, clave: string): Promise<Response> {
  if (clave.length < 40) return json({ error: "clave" }, 403);
  let turno: { id: string; cv: unknown; prefs: unknown; n: number; excluir: string[] }[];
  try { turno = await rpc(e, "plus_tomar", { p_clave: clave }); } catch { return json({ error: "clave o base" }, 403); }
  let selecciones = 0, vacias = 0;
  if (turno.length) {
    const jobs: Vacante[] = (await publicadasServidor()).vacantes;
    // Si la lista no cargó no se entrega nada: la persona vuelve a su turno en 20 minutos.
    if (jobs.length > 50) for (const t of turno) {
      try {
        const r = seleccionar(cvSeguro(t.cv), limpiarPrefs(t.prefs), jobs, { max: t.n, excluir: new Set(t.excluir) });
        const n = await rpc<number>(e, "plus_entregar", { p_clave: clave, p_miembro: t.id, p_filas: r.elegidas.map((x) => ({ id: x.job.id, pct: x.pct, porque: x.porque })) });
        if (n) selecciones++; else vacias++;
      } catch (err) { console.error("plus selección", t.id, err); }
    }
  }
  let enviados = 0, lote: CorreoPlus[] = [];
  try { lote = await rpc(e, "plus_correos_tomar", { p_clave: clave }); } catch (err) { console.error("plus correos", err); }
  const filas: Record<"brevo" | "resend", { id: string; ok: boolean; asunto: string }[]> = { brevo: [], resend: [] };
  for (const c of lote) {
    const asunto = asuntoPlus(c);
    const r = await mandar({ a: c.correo, asunto, html: correoPlus(c), baja: enlaceMiPlan(c.token, "ajustes") }).catch(() => ({ canal: "resend" as const, ok: false }));
    if (r.ok) enviados++;
    filas[r.canal].push({ id: c.id, ok: r.ok, asunto });
  }
  for (const canal of ["brevo", "resend"] as const) if (filas[canal].length) await rpc(e, "plus_correos_marcar", { p_clave: clave, p_canal: canal, p_filas: filas[canal] }).catch((err) => console.error("plus marcar", err));
  return json({ personas: turno.length, selecciones, vacias, correos: lote.length, enviados });
}

// ───────── PayPal ─────────

const PP = () => (env("PAYPAL_PRUEBA") === "1" ? "https://api-m.sandbox.paypal.com" : env("PAYPAL_URL") || "https://api-m.paypal.com");
const hayPayPal = () => !!(env("PAYPAL_CLIENT_ID") && env("PAYPAL_SECRET") && env("PLUS_CLAVE"));
async function llavePP(): Promise<string> {
  const r = await fetch(`${PP()}/v1/oauth2/token`, { method: "POST", headers: { authorization: `Basic ${btoa(`${env("PAYPAL_CLIENT_ID")}:${env("PAYPAL_SECRET")}`)}`, "content-type": "application/x-www-form-urlencoded" }, body: "grant_type=client_credentials" });
  if (!r.ok) throw new Error(`paypal token ${r.status}`);
  return ((await r.json()) as { access_token: string }).access_token;
}
type Orden = { id: string; status: string; links?: { rel: string; href: string }[]; purchase_units?: { custom_id?: string; payments?: { captures?: { id: string; status: string; custom_id?: string; amount: { currency_code: string; value: string } }[] } }[] };

async function crearPago(e: Entorno, request: Request, url: URL): Promise<Response> {
  if (request.method === "GET") return json({ disponible: hayPayPal() });
  if (request.method !== "POST") return json({ error: "metodo" }, 405);
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "";
  if (!e.pasaLimite(`plus-pp:${ip}`, 15, 3600e3)) return json({ error: "limite" }, 429);
  if (!hayPayPal()) return json({ error: "sin_paypal" }, 503);
  const { codigo = "" } = (await request.json().catch(() => ({}))) as { codigo?: string };
  if (!/^EP-[2-9A-Z]{5}$/.test(codigo)) return json({ error: "codigo" }, 400);
  try {
    const o = await rpc<{ codigo: string; estado: string; plan: string; usd: number } | null>(e, "plus_pedido_cobro", { p_clave: env("PLUS_CLAVE"), p_codigo: codigo });
    if (!o || !["espera", "reportado"].includes(o.estado)) return json({ error: "pedido" }, 409);
    const token = await llavePP(), monto = Number(o.usd).toFixed(2), volver = `${url.origin}/api/plus-paypal/listo?codigo=${codigo}`;
    const r = await fetch(`${PP()}/v2/checkout/orders`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json", "paypal-request-id": `${codigo}-${monto}-${Math.floor(Date.now() / 6e5)}` }, body: JSON.stringify({
      intent: "CAPTURE", purchase_units: [{ reference_id: codigo, custom_id: codigo, description: `Enlace Plus: ${o.plan}`, amount: { currency_code: "USD", value: monto } }],
      payment_source: { paypal: { experience_context: { brand_name: "Enlace Laboral RD", shipping_preference: "NO_SHIPPING", user_action: "PAY_NOW", payment_method_preference: "IMMEDIATE_PAYMENT_REQUIRED", return_url: volver, cancel_url: `${url.origin}/plus?pedido=${codigo}&pago=cancelado` } } },
    }) });
    const orden = (await r.json()) as Orden, a = orden.links?.find((l) => l.rel === "payer-action" || l.rel === "approve")?.href;
    if (!r.ok || !a) { console.error("paypal crear", r.status); return json({ error: "paypal" }, 502); }
    return json({ url: a });
  } catch (err) { console.error("paypal crear", err); return json({ error: "paypal" }, 502); }
}

async function terminarPago(e: Entorno, url: URL): Promise<Response> {
  const codigo = (url.searchParams.get("codigo") ?? "").toUpperCase(), id = url.searchParams.get("token") ?? "", mal = `${url.origin}/plus?pedido=${encodeURIComponent(codigo)}&pago=revisar`;
  if (!hayPayPal() || !/^EP-[2-9A-Z]{5}$/.test(codigo) || !/^[A-Z0-9]{8,30}$/i.test(id)) return ir(mal);
  try {
    const token = await llavePP(), h = { authorization: `Bearer ${token}`, "content-type": "application/json" };
    const ver = () => fetch(`${PP()}/v2/checkout/orders/${id}`, { headers: h });
    // Sin «prefer», PayPal cobra pero responde solo el estado y no se sabría cuánto entró.
    let r = await fetch(`${PP()}/v2/checkout/orders/${id}/capture`, { method: "POST", headers: { ...h, prefer: "return=representation", "paypal-request-id": `cobro-${id}` }, body: "{}" });
    // Si la persona recarga, ya está cobrado: se consulta la orden en vez de cobrar otra vez.
    if (r.status === 422) r = await ver();
    if (!r.ok) { console.error("paypal cobrar", r.status); return ir(mal); }
    let orden = (await r.json()) as Orden;
    if (!orden.purchase_units?.[0]?.payments) { r = await ver(); if (r.ok) orden = (await r.json()) as Orden; }
    const u = orden.purchase_units?.[0], pago = u?.payments?.captures?.find((c) => c.status === "COMPLETED");
    if (!pago || (u?.custom_id ?? pago.custom_id ?? "") !== codigo) return ir(mal);
    const res = await rpc<string>(e, "plus_pagado", { p_clave: env("PLUS_CLAVE"), p_codigo: codigo, p_metodo: "paypal", p_ref: pago.id, p_monto: Number(pago.amount.value), p_moneda: pago.amount.currency_code });
    if (res !== "ok" && res !== "ya") return ir(mal);
    const o = await rpc<{ token: string } | null>(e, "plus_pedido_cobro", { p_clave: env("PLUS_CLAVE"), p_codigo: codigo });
    return ir(o?.token ? `${url.origin}/plus/mi-plan?ver=gracias#t=${o.token}` : mal);
  } catch (err) { console.error("paypal cobrar", err); return ir(mal); }
}

/** Devuelve la respuesta si la dirección es de Plus; si no, null. */
export function rutaPlus(request: Request, url: URL, e: Entorno): Promise<Response> | Response | null {
  switch (url.pathname) {
    case "/api/plus-ronda": return ronda(e, url.searchParams.get("clave") ?? "");
    case "/api/plus-ronda/ejemplo": {
      const t = TIPOS_CORREO_PLUS.find((x) => x.id === url.searchParams.get("tipo"))?.id ?? "seleccion";
      return new Response(correoPlus(ejemploPlus(t)), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex" } });
    }
    case "/api/plus-paypal": return crearPago(e, request, url);
    case "/api/plus-paypal/listo": return terminarPago(e, url);
    default: return null;
  }
}
