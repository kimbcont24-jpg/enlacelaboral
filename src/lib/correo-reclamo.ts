/**
 * Correos de «Reclamar empresa» (29 nov 2026):
 * 1) código de 6 dígitos al correo de trabajo de quien reclama;
 * 2) aviso al correo público de la empresa cuando Kim aprueba (72 h para decir «no la reconocemos»).
 */

const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const CARGO: Record<string, string> = { dueno: "dueño(a) o socio(a)", gerencia: "gerencia general", gestion_humana: "Gestión Humana", reclutamiento: "reclutamiento", otro: "otro cargo" };

function carcasa(preencabezado: string, cuerpo: string): string {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#f3f7fd;font-family:Figtree,Arial,sans-serif;color:#0b1b33">
<span style="display:none;max-height:0;overflow:hidden">${esc(preencabezado)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f7fd;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:#0a2f5c;padding:18px 24px"><img src="https://enlacelaboralrd.com/icon-192.png" width="28" height="28" alt="" style="vertical-align:middle;border-radius:6px"> <span style="color:#fff;font-weight:800;font-size:17px;vertical-align:middle">Enlace Laboral</span></td></tr>
<tr><td style="padding:26px 24px 8px;font-size:15px;line-height:1.55">${cuerpo}</td></tr>
<tr><td style="padding:8px 24px 24px;font-size:12px;color:#5b6b80">Enlace Laboral RD · <a href="https://enlacelaboralrd.com" style="color:#1d6ff2">enlacelaboralrd.com</a> · ¿Dudas? Responde a este correo o escribe a info@enlacelaboralrd.com</td></tr>
</table></td></tr></table></body></html>`;
}

export function correoCodigoReclamo(d: { codigo: string; perfil: string; persona: string }) {
  const asunto = `${d.codigo} es tu código para confirmar el perfil de ${d.perfil}`;
  const html = carcasa(`Código: ${d.codigo}. Vence en 15 minutos.`, `
<p style="margin:0 0 12px">Hola, ${esc(d.persona.split(" ")[0] ?? "")}:</p>
<p style="margin:0 0 16px">Pediste manejar el perfil de <b>${esc(d.perfil)}</b> en Enlace Laboral. Escribe este código en tu panel para confirmar que este correo es tuyo:</p>
<p style="margin:0 0 16px;text-align:center"><span style="display:inline-block;background:#eef4ff;border:2px solid #1d6ff2;border-radius:12px;padding:12px 22px;font-size:30px;font-weight:800;letter-spacing:8px;font-family:Consolas,monospace;color:#0a2f5c">${esc(d.codigo)}</span></p>
<p style="margin:0 0 12px;color:#5b6b80">Vence en 15 minutos. Si no fuiste tú, ignora este correo: sin el código nadie puede usar tu correo para reclamar el perfil.</p>`);
  const texto = `Tu código para confirmar el perfil de ${d.perfil} en Enlace Laboral: ${d.codigo}\nVence en 15 minutos. Si no fuiste tú, ignora este correo.`;
  return { asunto, html, texto };
}

export function correoAvisoReclamo(d: { perfil: string; slug: string; persona: string; cargo: string; gracia_hasta: string }) {
  const cargo = CARGO[d.cargo] ?? d.cargo;
  const hasta = new Date(d.gracia_hasta).toLocaleString("es-DO", { timeZone: "America/Santo_Domingo", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
  const url = `https://enlacelaboralrd.com/empresa/${d.slug}`;
  const reportar = `https://enlacelaboralrd.com/contacto?tipo=perfil&empresa=${encodeURIComponent(d.slug)}#escribir`;
  const asunto = `${d.perfil}: su perfil en Enlace Laboral ahora lo maneja alguien de su equipo`;
  const html = carcasa(`¿Reconocen a ${d.persona}? Si no, avísennos antes del ${hasta}.`, `
<p style="margin:0 0 12px">Hola, equipo de <b>${esc(d.perfil)}</b>:</p>
<p style="margin:0 0 12px">Les escribimos porque este correo aparece en vacantes de su empresa publicadas en Enlace Laboral, la plataforma de empleo de República Dominicana.</p>
<p style="margin:0 0 12px"><b>${esc(d.persona)}</b> (${esc(cargo)}) pidió manejar el perfil de la empresa y lo aprobamos después de revisar su RNC y sus datos. Desde ahora puede poner el logo, la descripción y los beneficios, publicar vacantes y, desde el ${esc(hasta)}, responder opiniones.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 16px"><tr>
<td style="padding-right:8px"><a href="${url}" style="display:inline-block;background:#1d6ff2;color:#fff;text-decoration:none;font-weight:800;padding:11px 18px;border-radius:999px">Ver el perfil</a></td>
<td><a href="${reportar}" style="display:inline-block;background:#fff;color:#b42318;border:1px solid #f1b5ae;text-decoration:none;font-weight:800;padding:10px 18px;border-radius:999px">No reconocemos a esta persona</a></td>
</tr></table>
<p style="margin:0 0 12px;color:#5b6b80">Si todo está bien, no tienen que hacer nada. Si no la reconocen, avísennos y quitamos el acceso de inmediato mientras lo revisamos.</p>`);
  const texto = `${d.persona} (${cargo}) maneja ahora el perfil de ${d.perfil} en Enlace Laboral: ${url}\nSi no la reconocen, avísennos aquí: ${reportar}\nO respondan a este correo.`;
  return { asunto, html, texto };
}
