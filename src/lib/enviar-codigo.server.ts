// Ruta pública «enviar-codigo»: genera el código de acceso, el enlace para cambiar contraseña
// o la confirmación de registro de empresas y equipo, con la llave de servicio, y lo envía con Resend
// usando el diseño de Enlace Laboral. (Registro agregado el 28 nov 2026.)
// 2 dic 2026: pasó de Lovable al servidor del sitio (Vercel) con la base propia de Supabase.
import { createClient } from "@supabase/supabase-js";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const SITIOS = ["https://enlacelaboralrd.com", "https://www.enlacelaboralrd.com", "https://enlace-rd.vercel.app"];
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "content-type": "application/json" } });
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function plantilla(o: { titulo: string; intro: string; codigo?: string | undefined; boton: string; enlace: string; nota: string }) {
  const caja = o.codigo ? `
    <tr><td style="padding:8px 32px 0;text-align:center;font:600 14px Figtree,Arial,sans-serif;color:#556275">Tu código de acceso</td></tr>
    <tr><td style="padding:10px 32px 0" align="center">
      <div style="display:inline-block;background:#eef4ff;border:2px solid #1d6ff2;border-radius:16px;padding:16px 28px;font:800 36px/1 'Courier New',monospace;letter-spacing:8px;color:#0a2f5c">${esc(o.codigo)}</div>
    </td></tr>
    <tr><td style="padding:10px 32px 0;text-align:center;font:13px Figtree,Arial,sans-serif;color:#556275">Vence en 1 hora. No lo compartas con nadie.</td></tr>
    <tr><td style="padding:22px 32px 0;text-align:center;font:13px Figtree,Arial,sans-serif;color:#8a94a6">o entra con un toque:</td></tr>` : "";
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.titulo)}</title></head>
<body style="margin:0;padding:0;background:#f3f6fb">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f6fb"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 10px 30px rgba(10,47,92,.10)">
  <tr><td style="background:#0a2f5c;padding:26px 32px;border-bottom:4px solid #ffd84d" align="left">
    <img src="https://enlacelaboralrd.com/email/logo-blanco-440.png" width="180" alt="Enlace Laboral" style="display:block;border:0;width:180px;height:auto">
  </td></tr>
  <tr><td style="padding:32px 32px 0;font:800 24px/1.25 Figtree,Arial,sans-serif;color:#0a2f5c">¡Hola!</td></tr>
  <tr><td style="padding:10px 32px 14px;font:16px/1.55 Figtree,Arial,sans-serif;color:#33415a">${o.intro}</td></tr>
  ${caja}
  <tr><td style="padding:14px 32px 0" align="center">
    <a href="${esc(o.enlace)}" style="display:inline-block;background:#1d6ff2;color:#ffffff;text-decoration:none;font:700 16px Figtree,Arial,sans-serif;padding:15px 30px;border-radius:12px">${esc(o.boton)}</a>
  </td></tr>
  <tr><td style="padding:26px 32px 30px;font:13px/1.5 Figtree,Arial,sans-serif;color:#8a94a6">${o.nota}</td></tr>
  <tr><td style="background:#f8fafd;padding:18px 32px;border-top:1px solid #e7ecf3;font:12px/1.6 Figtree,Arial,sans-serif;color:#8a94a6">
    <b style="color:#0a2f5c">Enlace Laboral</b> · Conectamos talento con oportunidades reales en República Dominicana · <a href="https://enlacelaboralrd.com" style="color:#1d6ff2;text-decoration:none">enlacelaboralrd.com</a>
  </td></tr>
</table></td></tr></table></body></html>`;
}

// ─── Registro de empresas y equipo (tipo "registro" y "reenviar") ───
function plantillaRegistro(o: { nombre: string; empresa: string; equipo: boolean; enlace: string }) {
  const pila = esc((o.nombre || "").trim().split(/\s+/)[0] || "");
  const emp = esc(o.empresa || "tu empresa");
  const titulo = o.equipo ? `Únete al equipo de ${emp}` : "Confirma tu correo y activa tu panel";
  const pre = o.equipo ? `Confirma tu correo para entrar al panel de ${emp} en Enlace Laboral.` : `Un toque y ${emp} queda lista para publicar vacantes gratis.`;
  const intro = o.equipo
    ? `Te agregaron al panel de <b style="color:#0a2f5c">${emp}</b> en Enlace Laboral. Confirma tu correo y entrarás directo a ver candidatos, vacantes y entrevistas con tu equipo.`
    : `Gracias por elegir Enlace Laboral para encontrar talento. Solo falta confirmar tu correo para activar el panel de <b style="color:#0a2f5c">${emp}</b>.`;
  const pasos: [string, string][] = o.equipo
    ? [["Confirma tu correo", "Con el botón de arriba. Es lo único que falta."], ["Entra al panel", "Verás los mismos candidatos y vacantes que el resto del equipo."], ["Trabajen juntos", "Cada cambio queda con el nombre de quien lo hizo."]]
    : [["Confirma tu correo", "Con el botón de arriba. Es lo único que falta."], ["Publica tu primera vacante", "Gratis y en unos 3 minutos. Te ayudamos con ejemplos y el salario del mercado."], ["Recibe candidatos", "Llegan a tu panel, ordenados, y los contactas por WhatsApp o correo con un toque."]];
  const fila = (n: number, t: string, d: string) => `
      <tr><td style="padding:0 0 16px">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td valign="top" style="padding-right:14px"><div style="width:30px;height:30px;border-radius:15px;background:${n === 1 ? "#1d6ff2" : "#eef4ff"};color:${n === 1 ? "#ffffff" : "#1d6ff2"};font:800 14px/30px Figtree,Arial,sans-serif;text-align:center">${n}</div></td>
          <td valign="top"><p style="margin:0;font:700 15px/1.4 Figtree,Arial,sans-serif;color:#0a2f5c">${t}</p><p style="margin:2px 0 0;font:14px/1.5 Figtree,Arial,sans-serif;color:#556275">${d}</p></td>
        </tr></table>
      </td></tr>`;
  const enl = esc(o.enlace);
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${titulo}</title></head>
<body style="margin:0;padding:0;background:#eef2f8;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${pre}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f8"><tr><td align="center" style="padding:32px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px">
    <tr><td style="background:#0a2f5c;background-image:linear-gradient(135deg,#0a2f5c 0%,#0f4aa8 100%);border-radius:20px 20px 0 0;padding:30px 36px 34px">
      <img src="https://enlacelaboralrd.com/email/logo-blanco-440.png" width="170" alt="Enlace Laboral" style="display:block;border:0;width:170px;height:auto">
      <p style="margin:30px 0 0;font:700 12px Figtree,Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#8ec5ff">${o.equipo ? "Invitación al equipo" : "Cuenta de empresa"}</p>
      <h1 style="margin:8px 0 0;font:800 28px/1.2 Figtree,Arial,sans-serif;color:#ffffff">${titulo}</h1>
    </td></tr>
    <tr><td style="height:4px;background:#ffd84d;font-size:0;line-height:0">&nbsp;</td></tr>
    <tr><td style="background:#ffffff;padding:32px 36px 8px">
      <p style="margin:0;font:700 18px/1.4 Figtree,Arial,sans-serif;color:#0a2f5c">¡Hola${pila ? `, ${pila}` : ""}!</p>
      <p style="margin:10px 0 0;font:16px/1.6 Figtree,Arial,sans-serif;color:#33415a">${intro}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 0 8px">
        <a href="${enl}" style="display:inline-block;background:#1d6ff2;color:#ffffff;text-decoration:none;font:800 17px Figtree,Arial,sans-serif;padding:17px 38px;border-radius:14px;box-shadow:0 10px 24px -10px rgba(29,111,242,.8)">Confirmar mi correo</a>
      </td></tr></table>
      <p style="margin:6px 0 0;text-align:center;font:13px/1.5 Figtree,Arial,sans-serif;color:#8a94a6">Por seguridad, este enlace vence pronto. Si vence, pide otro en <a href="https://enlacelaboralrd.com/auth" style="color:#1d6ff2;text-decoration:none">enlacelaboralrd.com/auth</a>.</p>
    </td></tr>
    <tr><td style="background:#ffffff;padding:22px 36px 6px">
      <div style="border-top:1px solid #e7ecf3;padding-top:24px">
        <p style="margin:0 0 16px;font:800 13px Figtree,Arial,sans-serif;letter-spacing:1.5px;text-transform:uppercase;color:#556275">¿Qué sigue?</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${pasos.map((p, i) => fila(i + 1, p[0], p[1])).join("")}</table>
      </div>
    </td></tr>
    ${o.equipo ? "" : `<tr><td style="background:#ffffff;padding:4px 36px 26px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f8ff;border:1px solid #d6e6ff;border-radius:14px"><tr><td style="padding:16px 18px">
        <p style="margin:0;font:700 14px/1.4 Figtree,Arial,sans-serif;color:#0a2f5c">✓ Sello de empresa verificada</p>
        <p style="margin:4px 0 0;font:13.5px/1.55 Figtree,Arial,sans-serif;color:#33415a">Revisamos tu RNC para darte el sello. Mientras lo verificamos, tus vacantes pasan por una revisión rápida antes de salir. Así los candidatos confían en tus ofertas.</p>
      </td></tr></table>
    </td></tr>`}
    <tr><td style="background:#ffffff;padding:0 36px 28px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td align="center" style="padding:14px 6px;background:#f8fafd;border-radius:12px;font:700 12.5px/1.4 Figtree,Arial,sans-serif;color:#0a2f5c">Publicar es<br><span style="color:#1d6ff2">gratis</span></td><td width="8"></td>
        <td align="center" style="padding:14px 6px;background:#f8fafd;border-radius:12px;font:700 12.5px/1.4 Figtree,Arial,sans-serif;color:#0a2f5c">Candidatos<br><span style="color:#1d6ff2">sin cuenta</span></td><td width="8"></td>
        <td align="center" style="padding:14px 6px;background:#f8fafd;border-radius:12px;font:700 12.5px/1.4 Figtree,Arial,sans-serif;color:#0a2f5c">Cero<br><span style="color:#1d6ff2">discriminación</span></td>
      </tr></table>
    </td></tr>
    <tr><td style="background:#ffffff;padding:0 36px 30px;font:12.5px/1.6 Figtree,Arial,sans-serif;color:#8a94a6">
      ¿El botón no abre? Copia y pega este enlace en tu navegador:<br><a href="${enl}" style="color:#1d6ff2;word-break:break-all;text-decoration:none">${enl}</a><br><br>
      Si no creaste esta cuenta, ignora este correo con tranquilidad: no se activará nada.
    </td></tr>
    <tr><td style="background:#0a2f5c;border-radius:0 0 20px 20px;padding:22px 36px;font:12.5px/1.7 Figtree,Arial,sans-serif;color:#b8c7dc">
      <b style="color:#ffffff">Enlace Laboral</b> · Conectamos talento con oportunidades reales en República Dominicana.<br>
      ¿Dudas? Responde este correo o escríbenos a <a href="mailto:info@enlacelaboralrd.com" style="color:#8ec5ff;text-decoration:none">info@enlacelaboralrd.com</a> · <a href="https://enlacelaboralrd.com" style="color:#8ec5ff;text-decoration:none">enlacelaboralrd.com</a>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

export async function enviarCodigo(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  return manejar(req);
}

async function manejar(req: Request) {
  const RESEND = process.env["RESEND_API_KEY"];
  const DESDE = process.env["RESEND_FROM"] ?? "Enlace Laboral RD <acceso@enlacelaboralrd.com>";
  if (!RESEND) return json({ ok: false, motivo: "sin_configurar" }, 503);

  let cuerpo: { email?: string; tipo?: string; volver?: string; clave?: string; datos?: Record<string, unknown> };
  try { cuerpo = await req.json(); } catch { return json({ ok: false, motivo: "datos" }, 400); }
  const email = String(cuerpo.email ?? "").trim().toLowerCase();
  const tipo = cuerpo.tipo === "recuperar" || cuerpo.tipo === "registro" || cuerpo.tipo === "reenviar" ? cuerpo.tipo : "acceso";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 160) return json({ ok: false, motivo: "correo" }, 400);
  const clave = String(cuerpo.clave ?? "");
  if (tipo === "registro" && (clave.length < 6 || clave.length > 72)) return json({ ok: false, motivo: "clave" }, 400);
  const porDefecto = tipo === "recuperar" ? "/auth?modo=nueva" : tipo === "registro" || tipo === "reenviar" ? "/panel" : "/guardadas?ver=parati";
  const volverPedido = String(cuerpo.volver ?? "");
  const volver = SITIOS.some((s) => volverPedido.startsWith(s + "/")) ? volverPedido : `${SITIOS[0]}${porDefecto}`;

  const llave = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? process.env["SUPABASE_SECRET_KEY"];
  if (!llave) return json({ ok: false, motivo: "sin_configurar" }, 503);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createClient(import.meta.env.VITE_SUPABASE_URL as string, llave, { auth: { persistSession: false, autoRefreshToken: false } }) as any;

  // Límites contra abuso: por correo, por IP y en total.
  const ip = (req.headers.get("x-forwarded-for") ?? req.headers.get("cf-connecting-ip") ?? "").split(",")[0]!.trim().slice(0, 64);
  const hace = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
  const contar = async (col: string | null, val: string | null, min: number) => {
    let q = admin.from("envios_codigo").select("id", { count: "exact", head: true }).gte("at", hace(min));
    if (col && val) q = q.eq(col, val);
    const { count } = await q; return (count as number | null) ?? 0;
  };
  if ((await contar("email", email, 1)) >= 1) return json({ ok: false, motivo: "espera" }, 429);
  if ((await contar("email", email, 60)) >= 6) return json({ ok: false, motivo: "limite" }, 429);
  if (ip && (await contar("ip", ip, 60)) >= 25) return json({ ok: false, motivo: "limite" }, 429);
  if ((await contar(null, null, 60)) >= 400) return json({ ok: false, motivo: "limite" }, 429);
  await admin.from("envios_codigo").insert({ email, ip: ip || null, tipo });

  const enviar = async (asunto: string, html: string, texto: string) => {
    const envio = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${RESEND}`, "content-type": "application/json" },
      body: JSON.stringify({ from: DESDE, to: [email], subject: asunto, html, text: texto, reply_to: "info@enlacelaboralrd.com" }),
    });
    if (!envio.ok) { console.error("resend", envio.status, await envio.text().catch(() => "")); return false; }
    return true;
  };

  // Registro de empresa o de persona del equipo: se crea la cuenta y se envía nuestra confirmación (no la de fábrica).
  if (tipo === "registro" || tipo === "reenviar") {
    let enlace = "", meta: Record<string, unknown> = {};
    if (tipo === "registro") {
      const d = (cuerpo.datos ?? {}) as Record<string, unknown>;
      const limpiar = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
      meta = d["tipo"] === "equipo"
        ? { tipo: "equipo", nombre: limpiar(d["nombre"], 120) }
        : { tipo: "empresa", nombre: limpiar(d["nombre"], 120), empresa: limpiar(d["empresa"], 150), rnc: String(d["rnc"] ?? "").replace(/\D/g, "").slice(0, 11) };
      const r = await admin.auth.admin.generateLink({ type: "signup", email, password: clave, options: { data: meta, redirectTo: volver } });
      if (r.error) {
        if (/already|registered|exists/i.test(String(r.error.message ?? ""))) return json({ ok: false, motivo: "existe" }, 409);
        console.error("registro", r.error);
        return json({ ok: false, motivo: "generar" }, 500);
      }
      enlace = r.data?.properties?.action_link ?? "";
    } else {
      const r = await admin.auth.admin.generateLink({ type: "magiclink", email, options: { redirectTo: volver } });
      if (r.error || !r.data?.properties) return json({ ok: true }); // no revelamos si el correo tiene cuenta
      enlace = r.data.properties.action_link;
      meta = (r.data.user?.user_metadata ?? {}) as Record<string, unknown>;
    }
    if (!enlace) return json({ ok: false, motivo: "generar" }, 500);
    const equipo = meta["tipo"] === "equipo";
    let empresa = String(meta["empresa"] ?? "");
    if (equipo && !empresa) {
      const { data: inv } = await admin.from("empresa_miembros").select("empresa_id").eq("email", email).limit(1).maybeSingle();
      if (inv?.empresa_id) { const { data: e } = await admin.from("empresas").select("nombre").eq("id", inv.empresa_id).maybeSingle(); empresa = String(e?.nombre ?? ""); }
    }
    const nombre = String(meta["nombre"] ?? "");
    const asunto = equipo ? `Confirma tu correo para unirte a ${empresa || "tu equipo"} · Enlace Laboral` : `Confirma tu correo y activa el panel de ${empresa || "tu empresa"} · Enlace Laboral`;
    const pila = nombre.trim().split(/\s+/)[0] || "";
    const texto = `¡Hola${pila ? `, ${pila}` : ""}!\n\n${equipo ? `Te agregaron al panel de ${empresa || "una empresa"} en Enlace Laboral.` : `Solo falta confirmar tu correo para activar el panel de ${empresa || "tu empresa"} en Enlace Laboral.`}\n\nConfirma aquí:\n${enlace}\n\nSi no creaste esta cuenta, ignora este correo.\n\nEnlace Laboral · enlacelaboralrd.com · info@enlacelaboralrd.com`;
    if (!(await enviar(asunto, plantillaRegistro({ nombre, empresa, equipo, enlace }), texto))) return json({ ok: false, motivo: "envio" }, 502);
    return json({ ok: true });
  }

  let enlace = "", codigo = "";
  if (tipo === "recuperar") {
    const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email, options: { redirectTo: volver } });
    // Si el correo no tiene cuenta, respondemos igual (no revelamos quién está registrado).
    if (error || !data?.properties) return json({ ok: true });
    enlace = data.properties.action_link;
  } else {
    let r = await admin.auth.admin.generateLink({ type: "magiclink", email, options: { redirectTo: volver } });
    if (r.error) {
      // Correo nuevo: se crea la cuenta (queda confirmada solo cuando entra con el código o el enlace).
      await admin.auth.admin.createUser({ email, email_confirm: false });
      r = await admin.auth.admin.generateLink({ type: "magiclink", email, options: { redirectTo: volver } });
    }
    if (r.error || !r.data?.properties) return json({ ok: false, motivo: "generar" }, 500);
    enlace = r.data.properties.action_link;
    codigo = r.data.properties.email_otp ?? "";
  }

  const datos = tipo === "recuperar"
    ? { asunto: "Crea tu nueva contraseña · Enlace Laboral", titulo: "Crea tu nueva contraseña", intro: "Recibimos un pedido para cambiar la contraseña de tu cuenta de empresa en <b>Enlace Laboral</b>. Toca el botón para crear una nueva.", boton: "Crear mi nueva contraseña", nota: "El enlace vence en 1 hora. Si no pediste este cambio, puedes ignorar este correo con tranquilidad: tu contraseña sigue igual." }
    : { asunto: `${codigo} es tu código de Enlace Laboral`, titulo: "Tu código de Enlace Laboral", intro: "Estás a un paso: con este código entras y empiezas a recibir vacantes que encajan contigo.", boton: "Entrar a Enlace Laboral", nota: "Si no pediste este correo, puedes ignorarlo con tranquilidad." };
  const texto = tipo === "recuperar"
    ? `¡Hola!\n\nPara crear tu nueva contraseña de Enlace Laboral abre este enlace (vence en 1 hora):\n${enlace}\n\nSi no pediste este cambio, ignora este correo.\n\nEnlace Laboral · enlacelaboralrd.com`
    : `¡Hola!\n\nTu código de Enlace Laboral es: ${codigo}\nVence en 1 hora. No lo compartas con nadie.\n\nO entra con este enlace:\n${enlace}\n\nSi no pediste este correo, ignóralo.\n\nEnlace Laboral · enlacelaboralrd.com`;

  if (!(await enviar(datos.asunto, plantilla({ titulo: datos.titulo, intro: datos.intro, codigo: codigo || undefined, boton: datos.boton, enlace, nota: datos.nota }), texto))) return json({ ok: false, motivo: "envio" }, 502);
  return json({ ok: true, codigo: !!codigo });
}
