// Correo «Nuevo candidato» a la empresa · versión 2 (18 dic 2026). Pedido de Kim: que tenga el mismo nivel del correo
// «Su vacante ya está publicada» (correo-gracias.ts): azul noche, blanco y un solo acento celeste, sin emojis, con animación.
// Es UNA sola plantilla para las dos vías de envío:
//  · Resend al instante (/api/aplicar y /api/respaldo-aplicar), desde aplicaciones@, con «Responder» directo al candidato.
//  · Respaldo cada hora por Zoho desde info@ (/api/aplicaciones-reenvio), para lo que no salió al momento.
// Tablas + estilos en línea: Gmail, Outlook y celular. El GIF (public/email/nuevo-candidato.gif) empieza con el cuadro final.
//
// Psicología aplicada:
//  · Recompensa inmediata: la animación «¡Nuevo candidato!» convierte un aviso más en una buena noticia.
//  · Personalización: la persona tiene nombre, iniciales y una ficha propia; deja de ser «un correo más».
//  · Cero fricción: WhatsApp, llamada y correo a un toque, con el mensaje ya escrito (el reclutador decide en segundos).
//  · Progreso visible: Aplicó ✓ · Le llegó ✓ · Revisarlo · Contactarlo (efecto Zeigarnik: invita a cerrar el ciclo).
//  · Urgencia honesta: el buen talento aplica a varias vacantes a la vez; sin cifras inventadas.
//  · Confianza: solo reenviamos lo que la persona escribió; si llega tarde, se dice y se pide disculpas.
//  · Reciprocidad suave: el panel gratis para recibirlos ordenados. Sin presión.

import { TALENTO_LISTO_ACTIVO } from "@/lib/talento-listo-flag";
import { REDES } from "@/lib/correo-gracias";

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

/** Por dónde sale: «directo» = Resend con reply_to al candidato; «equipo» = Zoho desde info@ (las respuestas nos llegan a nosotros). */
export type ViaCorreo = "directo" | "equipo";

const SITIO = "https://enlacelaboralrd.com";
const NOCHE = "#061a35";
const AZUL = "#0a2f5c";
const AZUL2 = "#1d6ff2";
const CELESTE = "#8EC1FF";
const TINTA = "#0f172a";
const GRIS = "#64748b";
const F = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const utm = (u: string, c: string) => `${u}${u.includes("?") ? "&" : "?"}utm_source=correo&utm_medium=email&utm_campaign=nuevo_candidato&utm_content=${c}`;
const empresaVisible = (e: string) => (!e.trim() || /confidencial|no indicada/i.test(e) ? "" : e.trim());
const numero = (id: string) => "EL-" + id.replace(/-/g, "").slice(0, 6).toUpperCase();

export const esCorreo = (t: string) => /^[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}$/i.test(t.trim());
const soloDigitos = (t: string) => t.replace(/\D/g, "");

/** Teléfono dominicano (809/829/849) en formato internacional, o null. */
function telefonoRD(t: string): string | null {
  let d = soloDigitos(t);
  if (d.length === 10 && /^8[024]9/.test(d)) d = "1" + d;
  return d.length === 11 && /^18[024]9/.test(d) ? d : null;
}

/** «ana MARÍA rodríguez» → «Ana María Rodríguez». */
function nombreBonito(n: string): string {
  return n.trim().replace(/\s+/g, " ").toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
}
const primerNombre = (n: string) => nombreBonito(n).split(" ")[0] ?? "";
function iniciales(n: string): string {
  const p = nombreBonito(n).split(" ").filter((x) => x.length > 1);
  return ((p[0]?.[0] ?? "") + (p.length > 2 ? p[2]?.[0] ?? p[1]?.[0] ?? "" : p[1]?.[0] ?? "")).toUpperCase() || "EL";
}

function fechaRD(iso: string, conHora = true): string {
  const f = new Date(iso);
  if (Number.isNaN(f.getTime())) return "";
  return new Intl.DateTimeFormat("es-DO", { timeZone: "America/Santo_Domingo", day: "numeric", month: "long", ...(conHora ? { hour: "numeric", minute: "2-digit" } : {}) }).format(f);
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

/** El mensaje trae el CV al final después de «--- CV ---». Se separan para mostrarlos en bloques distintos. */
function partes(m: string | null): { mensaje: string; cv: string } {
  const t = (m ?? "").trim();
  const i = t.indexOf("--- CV ---");
  if (i < 0) return { mensaje: t, cv: "" };
  return { mensaje: t.slice(0, i).trim(), cv: t.slice(i + 10).trim() };
}

export function asuntoAplicacion(a: AplicacionReenvio): string {
  return `Nuevo candidato para ${a.titulo}: ${nombreBonito(a.nombre)} (vía Enlace Laboral)`;
}

/** Correo del candidato, para que la empresa le responda directo con «Responder». */
export const responderA = (a: AplicacionReenvio) => (esCorreo(a.contacto) ? a.contacto.trim() : null);

/** Botones: sólidos o de contorno, para fondo oscuro o claro. Solo azul, blanco y celeste. */
function boton(href: string, texto: string, tipo: "claro" | "oscuro" | "azul" | "contorno" | "linea"): string {
  const est = {
    claro: `background:#ffffff;border:1px solid #ffffff;`,
    oscuro: `background:${AZUL};border:1px solid ${AZUL};`,
    azul: `background:${AZUL2};border:1px solid ${AZUL2};`,
    contorno: `background:transparent;border:1px solid rgba(142,193,255,.55);`,
    linea: `background:#ffffff;border:1px solid #c9d6e8;`,
  }[tipo];
  const color = tipo === "claro" ? NOCHE : tipo === "linea" ? AZUL : "#ffffff";
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="display:inline-table;margin:0 8px 10px 0;"><tr><td style="border-radius:10px;${est}"><a href="${href}" style="display:inline-block;padding:12px 20px;${F}font-size:14px;font-weight:600;letter-spacing:.2px;color:${color};text-decoration:none;">${texto}</a></td></tr></table>`;
}

const etiqueta = (t: string, color = CELESTE) => `<p style="margin:0 0 10px 0;${F}font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${color};">${t}</p>`;

/** Progreso: Aplicó ✓ · Le llegó ✓ · Revisarlo · Contactarlo. */
function progreso(): string {
  const paso = (n: string, titulo: string, activo: boolean) => `
      <td width="25%" valign="top" align="center" style="padding:0 2px;${F}">
        <div style="width:28px;height:28px;line-height:28px;margin:0 auto;border-radius:999px;${activo ? `background:${CELESTE};color:${NOCHE};` : `background:${NOCHE};color:${CELESTE};border:1px solid ${CELESTE};line-height:26px;width:26px;height:26px;`}font-size:12px;font-weight:700;text-align:center;">${n}</div>
        <p style="margin:8px 0 0 0;font-size:12px;font-weight:600;color:${activo ? "#ffffff" : CELESTE};">${titulo}</p>
      </td>`;
  return `
<tr><td style="padding:4px 34px 34px 34px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr>${paso("✓", "Aplicó", true)}${paso("✓", "Le llegó", true)}${paso("3", "Revisarlo", false)}${paso("4", "Contactarlo", false)}</tr>
  </table>
</td></tr>`;
}

function siganos(): string {
  const enlace = (r: (typeof REDES)[number]) => `<td style="padding:4px;"><a href="${r.url}" style="display:block;padding:11px 6px;border:1px solid #2a4a75;border-radius:10px;${F}font-size:13px;font-weight:600;color:#ffffff;text-decoration:none;text-align:center;">${r.red}</a></td>`;
  return `
<tr><td style="padding:30px 30px 10px 30px;${F}" align="center">
  ${etiqueta("Síganos")}
  <p style="margin:0 0 16px 0;font-size:14px;line-height:22px;color:#b8c7dd;">Compartimos a diario vacantes como la suya en Instagram, en nuestros canales de WhatsApp y Telegram, en LinkedIn y en Facebook.</p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr>${enlace(REDES[0])}${enlace(REDES[1])}${enlace(REDES[2])}</tr>
  </table>
  <table role="presentation" width="67%" cellpadding="0" cellspacing="0" align="center">
    <tr>${enlace(REDES[3])}${enlace(REDES[4])}</tr>
  </table>
</td></tr>`;
}

export function correoAplicacion(a: AplicacionReenvio, via: ViaCorreo = "equipo"): string {
  const emp = empresaVisible(a.empresa);
  const nombre = nombreBonito(a.nombre);
  const pn = primerNombre(a.nombre);
  const dias = Math.floor((Date.now() - new Date(a.aplico).getTime()) / 864e5);
  const tarde = dias >= 2;
  const correoCand = responderA(a);
  const tel = telefonoRD(a.contacto);
  const vacante = `${SITIO}/vacantes/${a.vacante_id}`;
  const { mensaje, cv } = partes(a.mensaje);
  const resp = respuestasDe(a.respuestas);
  const enviadas = a.enviadas_mes ?? 1;

  const textoWa = `Hola, ${pn}. Le escribimos${emp ? ` de ${emp}` : ""} por su aplicación a la vacante de ${a.titulo} que vio en Enlace Laboral.`;
  const botonesContacto = [
    tel ? boton(`https://wa.me/${tel}?text=${encodeURIComponent(textoWa)}`, "Escribirle por WhatsApp", "azul") : "",
    tel ? boton(`tel:+${tel}`, "Llamar", "linea") : "",
    correoCand ? boton(`mailto:${encodeURIComponent(correoCand)}?subject=${encodeURIComponent(`Su aplicación a ${a.titulo}`)}&body=${encodeURIComponent(`Hola, ${pn}:\n\n`)}`, "Responderle por correo", tel ? "linea" : "azul") : "",
  ].join("");
  const contactoVisible = correoCand
    ? `<a href="mailto:${esc(correoCand)}" style="color:${AZUL2};text-decoration:none;">${esc(correoCand)}</a>`
    : tel
      ? `<a href="tel:+${tel}" style="color:${AZUL2};text-decoration:none;">${esc(a.contacto.trim())}</a>`
      : esc(a.contacto.trim());

  const fila = (k: string, val: string) => `<tr><td style="padding:9px 0;border-top:1px solid #e6ecf4;${F}font-size:13px;color:${GRIS};" width="34%">${k}</td><td style="padding:9px 0;border-top:1px solid #e6ecf4;${F}font-size:14px;font-weight:600;color:${TINTA};" align="right">${val}</td></tr>`;
  const preheader = `${nombre} aplicó a ${a.titulo}. Su ficha, su hoja de vida y su contacto a un toque.`;
  const notaResponder = via === "directo" && correoCand
    ? `Si responde a este correo, le llega directo a ${esc(pn)}.`
    : correoCand
      ? `Para responderle, escríbale a ${esc(correoCand)}. Si responde a este correo, nos llega a nosotros y se lo hacemos llegar.`
      : `${esc(pn)} dejó su WhatsApp como contacto: el botón de arriba abre la conversación con el mensaje ya escrito.`;

  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>${esc(asuntoAplicacion(a))}</title></head>
<body style="margin:0;padding:0;background:#eef2f7;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(preheader)}&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f7;"><tr><td align="center" style="padding:24px 10px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:${NOCHE};border-radius:20px;overflow:hidden;">

<!-- Cabecera -->
<tr><td style="padding:26px 30px 4px 30px;">
  <img src="${SITIO}/email/logo-blanco-440.png" width="150" alt="Enlace Laboral RD" style="display:block;border:0;width:150px;height:auto;">
</td></tr>

<!-- Animación -->
<tr><td align="center"><a href="${utm(vacante, "animacion")}" style="text-decoration:none;"><img src="${SITIO}/email/nuevo-candidato.gif?v=1" width="600" alt="¡Nuevo candidato! Alguien quiere trabajar con ustedes" style="display:block;width:100%;max-width:600px;height:auto;border:0;"></a></td></tr>

<!-- Titular -->
<tr><td style="padding:6px 40px 30px 40px;${F}" align="center">
  <h1 style="margin:0 0 14px 0;font-size:27px;line-height:35px;font-weight:700;letter-spacing:-.3px;color:#ffffff;">${esc(nombre)} quiere ser<br>parte de su equipo.</h1>
  <p style="margin:0 auto;max-width:470px;font-size:16px;line-height:26px;color:#b8c7dd;">Aplicó a su vacante de <strong style="color:#ffffff;">${esc(a.titulo)}</strong>${emp ? ` en ${esc(emp)}` : ""} desde Enlace Laboral RD. Aquí tienen su ficha completa y su contacto a un toque.</p>
  ${tarde ? `<p style="margin:18px auto 0 auto;max-width:470px;padding:12px 16px;border:1px solid rgba(142,193,255,.45);border-radius:12px;font-size:13px;line-height:20px;color:${CELESTE};">Aplicó el ${esc(fechaRD(a.aplico, false))}. Les pedimos disculpas por la demora en hacérsela llegar.</p>` : ""}
</td></tr>

${progreso()}

<!-- Ficha del candidato -->
<tr><td style="background:#f6f8fb;padding:34px 24px 8px 24px;${F}">
  ${etiqueta("Ficha del candidato", AZUL2)}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;">
    <tr><td style="padding:24px 24px 6px 24px;${F}">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td width="74" valign="middle"><div style="width:60px;height:60px;line-height:60px;border-radius:999px;background:${AZUL2};border:3px solid ${CELESTE};color:#ffffff;font-size:22px;font-weight:700;text-align:center;letter-spacing:.5px;">${esc(iniciales(a.nombre))}</div></td>
        <td valign="middle">
          <p style="margin:0 0 4px 0;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${GRIS};">Aplicación · ${numero(a.id)}</p>
          <p style="margin:0;font-size:21px;line-height:28px;font-weight:700;color:${TINTA};">${esc(nombre)}</p>
          <p style="margin:2px 0 0 0;font-size:14px;color:${GRIS};">Aplicó a ${esc(a.titulo)}</p>
        </td>
      </tr></table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px;">
        ${fila("Contacto", contactoVisible)}
        ${fila("Aplicó el", esc(fechaRD(a.aplico)))}
        ${fila("Vacante", esc(a.titulo))}
        ${resp.length ? fila("Preguntas", `${resp.length} respondida${resp.length === 1 ? "" : "s"}`) : ""}
        ${cv ? fila("Hoja de vida", "Incluida abajo") : ""}
      </table>
    </td></tr>
    <tr><td style="padding:14px 24px 14px 24px;">${botonesContacto}</td></tr>
    <tr><td style="padding:0 24px 22px 24px;${F}font-size:13px;line-height:20px;color:${GRIS};">${notaResponder}</td></tr>
  </table>
</td></tr>

${resp.length ? `<!-- Respuestas -->
<tr><td style="background:#f6f8fb;padding:22px 24px 8px 24px;${F}">
  ${etiqueta("Respuestas a sus preguntas", AZUL2)}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;"><tr><td style="padding:8px 24px 14px 24px;">
    ${resp.map((x, i) => `<p style="margin:${i ? "14px" : "10px"} 0 4px 0;${F}font-size:13px;color:${GRIS};">${esc(x.p)}</p><p style="margin:0;${F}font-size:15px;line-height:22px;font-weight:600;color:${TINTA};">${esc(x.r)}</p>`).join("")}
  </td></tr></table>
</td></tr>` : ""}

${mensaje ? `<!-- Mensaje -->
<tr><td style="background:#f6f8fb;padding:22px 24px 8px 24px;${F}">
  ${etiqueta(`Lo que les escribió ${esc(pn)}`, AZUL2)}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-left:3px solid ${AZUL2};"><tr><td style="padding:4px 0 4px 18px;${F}font-size:15px;line-height:24px;color:#334155;white-space:pre-wrap;">${esc(mensaje).slice(0, 3000)}</td></tr></table>
</td></tr>` : ""}

${cv ? `<!-- Hoja de vida -->
<tr><td style="background:#f6f8fb;padding:22px 24px 8px 24px;${F}">
  ${etiqueta("Hoja de vida", AZUL2)}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;"><tr><td style="padding:20px 24px;${F}font-size:14px;line-height:22px;color:${TINTA};white-space:pre-wrap;">${esc(cv).slice(0, 7000)}</td></tr></table>
</td></tr>` : ""}

<!-- Consejo -->
<tr><td style="background:#f6f8fb;padding:24px 24px 30px 24px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-left:3px solid ${AZUL2};"><tr><td style="padding:4px 0 4px 18px;${F}">
    <p style="margin:0 0 4px 0;font-size:15px;font-weight:700;color:${TINTA};">Consejo de reclutamiento: contáctele pronto</p>
    <p style="margin:0;font-size:14px;line-height:22px;color:#475569;">Quien busca empleo suele aplicar a varias vacantes a la vez. Una respuesta en las primeras 24 a 48 horas transmite seriedad y aumenta la probabilidad de que ${esc(pn)} siga disponible${enviadas > 1 ? `. Este mes ya les hicimos llegar ${enviadas} candidatos por Enlace Laboral` : ""}.</p>
  </td></tr></table>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:22px;"><tr><td align="center">${boton(utm(vacante, "ver_vacante"), "Ver la vacante publicada", "oscuro")}</td></tr></table>
</td></tr>

<!-- Panel / Talento Listo -->
<tr><td style="padding:30px 30px 14px 30px;">
  ${TALENTO_LISTO_ACTIVO
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${AZUL};background-image:linear-gradient(135deg,${AZUL} 0%,#0f3f86 100%);border-radius:16px;"><tr><td style="padding:28px 26px;${F}" align="center">
    ${etiqueta("Nuevo · Talento Listo")}
    <p style="margin:0 0 6px 0;font-size:19px;line-height:27px;font-weight:700;color:#ffffff;">${enviadas > 1 ? `Este mes les hicimos llegar ${enviadas} candidatos.` : "Este es uno de los candidatos que les hacemos llegar."} ¿Necesitan más?</p>
    <p style="margin:0 auto 18px auto;max-width:430px;font-size:14px;line-height:22px;color:#c9d8ee;">Díganos el puesto y en 72 horas les enviamos de 3 a 5 personas que ya dijeron que sí a su oportunidad, con su contacto y el porqué encajan. La primera terna es gratis.</p>
    ${boton(utm(`${SITIO}/talento-listo?o=correo&puesto=${encodeURIComponent(a.titulo)}`, "talento_listo"), "Pedir mi terna gratis", "claro")}
  </td></tr></table>`
    : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${AZUL};background-image:linear-gradient(135deg,${AZUL} 0%,#0f3f86 100%);border-radius:16px;"><tr><td style="padding:28px 26px;${F}" align="center">
    <p style="margin:0 0 6px 0;font-size:19px;line-height:27px;font-weight:700;color:#ffffff;">Reciban a sus candidatos en un panel</p>
    <p style="margin:0 auto 18px auto;max-width:430px;font-size:14px;line-height:22px;color:#c9d8ee;">Con una cuenta de empresa gratis tienen todas las aplicaciones en un solo lugar, las ordenan por etapa y les escriben por WhatsApp con un toque. Nosotros le avisamos a cada candidato cómo va su proceso.</p>
    ${boton(utm(`${SITIO}/empresas`, "panel"), "Crear mi panel gratis", "claro")}
  </td></tr></table>`}
</td></tr>

${siganos()}

<!-- Firma -->
<tr><td style="padding:22px 30px 30px 30px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #1f3a60;"><tr>
    <td width="56" valign="top" style="padding-top:22px;"><img src="${SITIO}/icon-192.png" width="42" height="42" alt="" style="display:block;border:0;border-radius:10px;"></td>
    <td valign="top" style="padding-top:22px;${F}">
      <p style="margin:0;font-size:14px;color:#b8c7dd;">Éxitos con su proceso,</p>
      <p style="margin:2px 0 0 0;font-size:15px;font-weight:700;color:#ffffff;">Equipo de Empleo · Enlace Laboral RD</p>
      <p style="margin:2px 0 8px 0;font-size:13px;color:${CELESTE};">Conectamos talento con oportunidades reales</p>
      <p style="margin:0;font-size:13px;color:#8fa3bf;"><a href="${utm(SITIO, "firma")}" style="color:#ffffff;text-decoration:none;">enlacelaboralrd.com</a> &nbsp;·&nbsp; <a href="mailto:info@enlacelaboralrd.com" style="color:#8fa3bf;text-decoration:none;">info@enlacelaboralrd.com</a></p>
    </td>
  </tr></table>
</td></tr>

</table>
<p style="margin:18px auto 0 auto;max-width:520px;${F}font-size:11px;line-height:17px;color:#8494ad;text-align:center;">Recibe este correo porque una persona aplicó, desde Enlace Laboral RD, a una vacante de su empresa que tiene este correo de contacto. Solo reenviamos los datos que la persona escribió al aplicar. Nunca cobramos a los candidatos y publicar vacantes es gratis. Si la vacante ya se cubrió, escriba a info@enlacelaboralrd.com con la palabra CERRADA y la retiramos.<br>Enlace Laboral RD · Santo Domingo, República Dominicana</p>
</td></tr></table>
</body></html>`;
}

/** Versión en texto (la acompaña siempre, para filtros de spam y lectores de correo sin HTML). */
export function textoAplicacion(a: AplicacionReenvio, via: ViaCorreo = "equipo"): string {
  const nombre = nombreBonito(a.nombre);
  const { mensaje, cv } = partes(a.mensaje);
  const resp = respuestasDe(a.respuestas);
  const correoCand = responderA(a);
  return [
    `¡Nuevo candidato! ${nombre} aplicó a su vacante de ${a.titulo} desde Enlace Laboral RD.`,
    "",
    `Nombre: ${nombre}`,
    `Contacto: ${a.contacto.trim()}`,
    `Aplicó el: ${fechaRD(a.aplico)}`,
    ...(resp.length ? ["", "Respuestas a sus preguntas:", ...resp.map((x) => `- ${x.p}: ${x.r}`)] : []),
    ...(mensaje ? ["", "Lo que les escribió:", mensaje] : []),
    ...(cv ? ["", "Hoja de vida:", cv] : []),
    "",
    via === "directo" && correoCand ? `Si responde a este correo, le llega directo a ${primerNombre(a.nombre)}.` : correoCand ? `Para responderle, escríbale a ${correoCand}.` : "Contáctele por WhatsApp o llamada al número de arriba.",
    `Vacante: ${SITIO}/vacantes/${a.vacante_id}`,
    "",
    "Equipo de Empleo · Enlace Laboral RD · enlacelaboralrd.com",
    "Solo reenviamos los datos que la persona escribió al aplicar.",
  ].join("\n");
}

export const EJEMPLO_APLICACION: AplicacionReenvio = {
  id: "3f2a91c0-0000-4000-8000-000000000000",
  vacante_id: "9a10cee5-b176-4736-9122-7fc1b7135627",
  titulo: "Auxiliar de Almacén",
  empresa: "Almacenes Ejemplo",
  correo: "reclutamiento@ejemplo.do",
  nombre: "ana rodríguez peña",
  contacto: "809-555-0123",
  mensaje: "Buenos días, me interesa la vacante. Tengo dos años de experiencia en almacén e inventario y disponibilidad inmediata.\n\n--- CV ---\nAna Rodríguez Peña\nSanto Domingo Este · 809-555-0123\n\nExperiencia\nAuxiliar de almacén · Almacenes del Norte (2023–2025)\n- Recepción y despacho de mercancía\n- Conteos de inventario semanales\n\nEducación\nBachiller · Liceo Juan Pablo Duarte",
  respuestas: [{ pregunta: "¿Puedes trabajar sábados?", respuesta: "Sí" }, { pregunta: "¿Tienes licencia de conducir?", respuesta: "Sí, categoría 2" }],
  aplico: new Date(Date.now() - 3 * 3600e3).toISOString(),
  enviadas_mes: 7,
};
