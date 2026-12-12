// Correo «Nueva aplicación» (28 nov 2026): cuando alguien aplica «aquí mismo» a una vacante que cargó Enlace
// (la empresa no tiene panel), se la hacemos llegar al correo de la vacante desde info@ (Zoho, tarea programada).
// Misma línea visual que el correo de gracias: azul noche, blanco y un solo acento celeste, sin emojis.
//
// Psicología aplicada:
//  · Facilidad: todo lo que el reclutador necesita arriba (nombre, contacto con un toque, puesto) — cero clics extra.
//  · Confianza: dice de dónde sale, que solo reenviamos lo que la persona escribió y que no cobramos a nadie.
//  · Honestidad: si llega con atraso, se dice y se pide disculpas (no se esconde la fecha real).
//  · Reciprocidad suave: al final, publicar gratis y recibirlas en un panel. Sin presión.

import { TALENTO_LISTO_ACTIVO } from "@/lib/talento-listo-flag";

export type AplicacionReenvio = {
  id: string;
  vacante_id: string;
  titulo: string;
  empresa: string;
  correo: string;
  nombre: string;
  contacto: string;
  mensaje: string | null;
  respuestas: unknown;
  aplico: string;
  /** Candidatos que Enlace le hizo llegar a este mismo correo en los últimos 30 días (incluye este). */
  enviadas_mes?: number;
};

const SITIO = "https://enlacelaboralrd.com";
const NOCHE = "#061a35";
const AZUL = "#0a2f5c";
const AZUL2 = "#1d6ff2";
const CELESTE = "#8EC1FF";
const TINTA = "#0f172a";
const F = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const utm = (u: string, c: string) => `${u}${u.includes("?") ? "&" : "?"}utm_source=correo&utm_medium=email&utm_campaign=aplicacion_reenviada&utm_content=${c}`;
const empresaVisible = (e: string) => (!e.trim() || /confidencial/i.test(e) ? "" : e.trim());

export const esCorreo = (t: string) => /^[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}$/i.test(t.trim());
const soloDigitos = (t: string) => t.replace(/\D/g, "");
/** Teléfono dominicano (809/829/849) → enlace de WhatsApp. */
function whatsapp(t: string): string | null {
  let d = soloDigitos(t);
  if (d.length === 10 && /^8[024]9/.test(d)) d = "1" + d;
  return d.length === 11 && /^18[024]9/.test(d) ? `https://wa.me/${d}` : null;
}

function fechaRD(iso: string): string {
  return new Date(iso).toLocaleDateString("es-DO", { day: "numeric", month: "long", timeZone: "America/Santo_Domingo" });
}

function respuestasDe(r: unknown): { p: string; r: string }[] {
  if (!Array.isArray(r)) return [];
  return r.flatMap((x) => {
    const o = x as Record<string, unknown>;
    const p = String(o["pregunta"] ?? o["texto"] ?? o["p"] ?? "").trim();
    const v = String(o["respuesta"] ?? o["valor"] ?? o["r"] ?? "").trim();
    return p && v ? [{ p, r: v }] : [];
  });
}

export function asuntoAplicacion(a: AplicacionReenvio): string {
  return `Nueva aplicación: ${a.titulo} — ${a.nombre.trim()} (vía Enlace Laboral)`;
}

/** Correo del candidato, para que la empresa le responda directo con «Responder». */
export const responderA = (a: AplicacionReenvio) => (esCorreo(a.contacto) ? a.contacto.trim() : null);

export function correoAplicacion(a: AplicacionReenvio): string {
  const emp = empresaVisible(a.empresa);
  const dias = Math.floor((Date.now() - new Date(a.aplico).getTime()) / 864e5);
  const tarde = dias >= 2;
  const wa = whatsapp(a.contacto);
  const contactoHtml = esCorreo(a.contacto)
    ? `<a href="mailto:${esc(a.contacto.trim())}" style="color:${AZUL2};font-weight:700;text-decoration:none;">${esc(a.contacto.trim())}</a>`
    : wa
      ? `<a href="${wa}" style="color:${AZUL2};font-weight:700;text-decoration:none;">${esc(a.contacto.trim())}</a> <span style="color:#5b6b82;">(toque para abrir WhatsApp)</span>`
      : `<strong>${esc(a.contacto.trim())}</strong>`;
  const resp = respuestasDe(a.respuestas);
  const fila = (k: string, v: string) => `<tr><td style="padding:8px 0;${F}font-size:13px;color:#5b6b82;width:120px;vertical-align:top;">${k}</td><td style="padding:8px 0;${F}font-size:15px;color:${TINTA};">${v}</td></tr>`;

  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(asuntoAplicacion(a))}</title></head>
<body style="margin:0;padding:0;background:#eef3fa;">
<span style="display:none;max-height:0;overflow:hidden;">${esc(a.nombre.trim())} aplicó a ${esc(a.titulo)}. Sus datos de contacto están adentro.</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3fa;padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;">
  <tr><td style="background:${NOCHE};padding:26px 28px;">
    <img src="${SITIO}/icon-192.png" width="40" height="40" alt="Enlace Laboral" style="display:block;border-radius:10px;">
    <p style="margin:16px 0 6px 0;${F}font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${CELESTE};">Nueva aplicación</p>
    <h1 style="margin:0;${F}font-size:24px;line-height:1.25;color:#ffffff;">${esc(a.nombre.trim())} quiere trabajar con ustedes</h1>
    <p style="margin:8px 0 0 0;${F}font-size:15px;color:#c9dcf5;">Puesto: <strong style="color:#ffffff;">${esc(a.titulo)}</strong></p>
  </td></tr>
  <tr><td style="padding:24px 28px 8px 28px;">
    <p style="margin:0 0 14px 0;${F}font-size:15px;line-height:1.6;color:${TINTA};">Hola${emp ? `, equipo de ${esc(emp)}` : ""}: esta persona aplicó a su vacante desde Enlace Laboral y nos pidió hacérsela llegar.</p>
    ${tarde ? `<p style="margin:0 0 14px 0;padding:10px 14px;border-radius:10px;background:#fff7e0;${F}font-size:13px;line-height:1.5;color:#6b4e00;">Aplicó el ${fechaRD(a.aplico)}. Les pedimos disculpas por la demora en enviársela.</p>` : ""}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e3eaf4;border-bottom:1px solid #e3eaf4;">
      ${fila("Nombre", `<strong>${esc(a.nombre.trim())}</strong>`)}
      ${fila("Contacto", contactoHtml)}
      ${fila("Aplicó el", fechaRD(a.aplico))}
    </table>
    ${resp.length ? `<p style="margin:20px 0 8px 0;${F}font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${AZUL};">Respuestas a sus preguntas</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${resp.map((x) => fila(esc(x.p), esc(x.r))).join("")}</table>` : ""}
    ${a.mensaje?.trim() ? `<p style="margin:20px 0 8px 0;${F}font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${AZUL};">Lo que escribió (incluye su CV si lo adjuntó)</p>
    <div style="padding:14px 16px;border-radius:12px;background:#f5f8fc;${F}font-size:14px;line-height:1.6;color:${TINTA};white-space:pre-wrap;">${esc(a.mensaje.trim()).slice(0, 7000)}</div>` : ""}
    ${responderA(a) ? `<p style="margin:18px 0 0 0;${F}font-size:14px;color:${TINTA};">Para responderle, escríbanle directo a <a href="mailto:${esc(responderA(a)!)}" style="color:${AZUL2};font-weight:700;text-decoration:none;">${esc(responderA(a)!)}</a> (si responden a este correo, nos llega a nosotros).</p>` : ""}
    <p style="margin:22px 0 0 0;"><a href="${utm(`${SITIO}/vacantes/${a.vacante_id}`, "ver_vacante")}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:${AZUL};${F}font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">Ver la vacante en Enlace Laboral</a></p>
  </td></tr>
  <tr><td style="padding:22px 28px 26px 28px;">
    ${TALENTO_LISTO_ACTIVO ? `    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-radius:14px;background:${NOCHE};"><tr><td style="padding:18px 20px;">
      <p style="margin:0 0 4px 0;${F}font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#ffd84d;">Nuevo · Talento Listo</p>
      <p style="margin:0;${F}font-size:16px;line-height:1.45;font-weight:700;color:#ffffff;">${(a.enviadas_mes ?? 1) > 1 ? `Este mes les hicimos llegar ${a.enviadas_mes} candidatos.` : "Este es uno de los candidatos que les hacemos llegar."} ¿Necesitan más?</p>
      <p style="margin:6px 0 14px 0;${F}font-size:13px;line-height:1.55;color:#c9dcf5;">Díganos el puesto y en 72 horas les enviamos de 3 a 5 personas que ya dijeron que sí a su oportunidad, con su contacto y el porqué encajan. La primera terna es gratis.</p>
      <a href="${utm(`${SITIO}/talento-listo?o=correo&puesto=${encodeURIComponent(a.titulo)}`, "talento_listo")}" style="display:inline-block;padding:11px 18px;border-radius:10px;background:#ffd84d;${F}font-size:14px;font-weight:800;color:${NOCHE};text-decoration:none;">Pedir mi terna gratis</a>
    </td></tr></table>
    <p style="margin:12px 0 0 0;${F}font-size:13px;line-height:1.6;color:#33465f;">¿Prefieren recibir las aplicaciones en un panel? Publicar en Enlace Laboral es gratis. <a href="${utm(`${SITIO}/empresas`, "panel")}" style="color:${AZUL2};font-weight:700;text-decoration:none;">Conocer el panel →</a></p>` : `<p style="margin:0;padding:14px 16px;border-radius:12px;background:#f0f6ff;${F}font-size:13px;line-height:1.6;color:#33465f;">
      <strong style="color:${AZUL};">¿Contratan seguido?</strong> Publicar en Enlace Laboral es gratis. Con una cuenta de empresa reciben las aplicaciones en un panel, las ordenan por etapa y les escriben por WhatsApp con un toque.
      <a href="${utm(`${SITIO}/empresas`, "panel")}" style="color:${AZUL2};font-weight:700;text-decoration:none;">Conocer el panel →</a>
    </p>`}
    <p style="margin:16px 0 0 0;${F}font-size:12px;line-height:1.6;color:#7a879a;">Enlace Laboral solo reenvía los datos que la persona escribió al aplicar. Nunca cobramos a los candidatos y publicar vacantes es gratis. Si esta vacante ya no está abierta, respóndanos y la cerramos.<br>Equipo de Empleo · Enlace Laboral RD · <a href="${SITIO}" style="color:#7a879a;">enlacelaboralrd.com</a></p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}

export const EJEMPLO_APLICACION: AplicacionReenvio = {
  id: "00000000-0000-0000-0000-000000000000",
  vacante_id: "00000000-0000-0000-0000-000000000000",
  titulo: "Auxiliar de Almacén",
  empresa: "Almacenes Ejemplo",
  correo: "reclutamiento@ejemplo.do",
  nombre: "Ana Rodríguez",
  contacto: "809-555-0123",
  mensaje: "Buenos días, me interesa la vacante. Tengo dos años de experiencia en almacén e inventario.\n\n--- CV ---\nAna Rodríguez\nAuxiliar de almacén · Almacenes del Norte (2023–2025)",
  respuestas: [{ pregunta: "¿Puedes trabajar sábados?", respuesta: "Sí" }],
  aplico: new Date(Date.now() - 3 * 864e5).toISOString(),
  enviadas_mes: 7,
};
