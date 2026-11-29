// Plantilla del correo de confirmación de registro (empresas y equipo).
// La usa la ruta de Lovable /api/public/enviar-codigo (tipo "registro" y "reenviar").
// Este archivo es la fuente para revisar el diseño: node scripts/correos/plantilla-registro.mjs > /tmp/correo.html
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export function plantillaRegistro({ nombre, empresa, equipo, enlace }) {
  const pila = esc((nombre || "").trim().split(/\s+/)[0] || "");
  const emp = esc(empresa || "tu empresa");
  const titulo = equipo ? `Únete al equipo de ${emp}` : "Confirma tu correo y activa tu panel";
  const pre = equipo ? `Confirma tu correo para entrar al panel de ${emp} en Enlace Laboral.` : `Un toque y ${emp} queda lista para publicar vacantes gratis.`;
  const intro = equipo
    ? `Te agregaron al panel de <b style="color:#0a2f5c">${emp}</b> en Enlace Laboral. Confirma tu correo y entrarás directo a ver candidatos, vacantes y entrevistas con tu equipo.`
    : `Gracias por elegir Enlace Laboral para encontrar talento. Solo falta confirmar tu correo para activar el panel de <b style="color:#0a2f5c">${emp}</b>.`;
  const pasos = equipo
    ? [["Confirma tu correo", "Con el botón de arriba. Es lo único que falta."], ["Entra al panel", "Verás los mismos candidatos y vacantes que el resto del equipo."], ["Trabajen juntos", "Cada cambio queda con el nombre de quien lo hizo."]]
    : [["Confirma tu correo", "Con el botón de arriba. Es lo único que falta."], ["Publica tu primera vacante", "Gratis y en unos 3 minutos. Te ayudamos con ejemplos y el salario del mercado."], ["Recibe candidatos", "Llegan a tu panel, ordenados, y los contactas por WhatsApp o correo con un toque."]];
  const fila = (n, t, d) => `
      <tr><td style="padding:0 0 16px">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td valign="top" style="padding-right:14px"><div style="width:30px;height:30px;border-radius:15px;background:${n === 1 ? "#1d6ff2" : "#eef4ff"};color:${n === 1 ? "#ffffff" : "#1d6ff2"};font:800 14px/30px Figtree,Arial,sans-serif;text-align:center">${n}</div></td>
          <td valign="top"><p style="margin:0;font:700 15px/1.4 Figtree,Arial,sans-serif;color:#0a2f5c">${t}</p><p style="margin:2px 0 0;font:14px/1.5 Figtree,Arial,sans-serif;color:#556275">${d}</p></td>
        </tr></table>
      </td></tr>`;
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${titulo}</title></head>
<body style="margin:0;padding:0;background:#eef2f8;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${pre}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f8"><tr><td align="center" style="padding:32px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px">
    <tr><td style="background:#0a2f5c;background-image:linear-gradient(135deg,#0a2f5c 0%,#0f4aa8 100%);border-radius:20px 20px 0 0;padding:30px 36px 34px">
      <img src="https://enlacelaboralrd.com/email/logo-blanco-440.png" width="170" alt="Enlace Laboral" style="display:block;border:0;width:170px;height:auto">
      <p style="margin:30px 0 0;font:700 12px Figtree,Arial,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#8ec5ff">${equipo ? "Invitación al equipo" : "Cuenta de empresa"}</p>
      <h1 style="margin:8px 0 0;font:800 28px/1.2 Figtree,Arial,sans-serif;color:#ffffff">${titulo}</h1>
    </td></tr>
    <tr><td style="height:4px;background:#ffd84d;font-size:0;line-height:0">&nbsp;</td></tr>
    <tr><td style="background:#ffffff;padding:32px 36px 8px">
      <p style="margin:0;font:700 18px/1.4 Figtree,Arial,sans-serif;color:#0a2f5c">¡Hola${pila ? `, ${pila}` : ""}!</p>
      <p style="margin:10px 0 0;font:16px/1.6 Figtree,Arial,sans-serif;color:#33415a">${intro}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 0 8px">
        <a href="${esc(enlace)}" style="display:inline-block;background:#1d6ff2;color:#ffffff;text-decoration:none;font:800 17px Figtree,Arial,sans-serif;padding:17px 38px;border-radius:14px;box-shadow:0 10px 24px -10px rgba(29,111,242,.8)">Confirmar mi correo</a>
      </td></tr></table>
      <p style="margin:6px 0 0;text-align:center;font:13px/1.5 Figtree,Arial,sans-serif;color:#8a94a6">Por seguridad, este enlace vence pronto. Si vence, pide otro en <a href="https://enlacelaboralrd.com/auth" style="color:#1d6ff2;text-decoration:none">enlacelaboralrd.com/auth</a>.</p>
    </td></tr>
    <tr><td style="background:#ffffff;padding:22px 36px 6px">
      <div style="border-top:1px solid #e7ecf3;padding-top:24px">
        <p style="margin:0 0 16px;font:800 13px Figtree,Arial,sans-serif;letter-spacing:1.5px;text-transform:uppercase;color:#556275">¿Qué sigue?</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${pasos.map((p, i) => fila(i + 1, p[0], p[1])).join("")}</table>
      </div>
    </td></tr>
    ${equipo ? "" : `<tr><td style="background:#ffffff;padding:4px 36px 26px">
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
      ¿El botón no abre? Copia y pega este enlace en tu navegador:<br><a href="${esc(enlace)}" style="color:#1d6ff2;word-break:break-all;text-decoration:none">${esc(enlace)}</a><br><br>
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

export function textoRegistro({ nombre, empresa, equipo, enlace }) {
  const pila = (nombre || "").trim().split(/\s+/)[0] || "";
  return `¡Hola${pila ? `, ${pila}` : ""}!\n\n${equipo ? `Te agregaron al panel de ${empresa} en Enlace Laboral.` : `Solo falta confirmar tu correo para activar el panel de ${empresa || "tu empresa"} en Enlace Laboral.`}\n\nConfirma aquí:\n${enlace}\n\nSi no creaste esta cuenta, ignora este correo.\n\nEnlace Laboral · enlacelaboralrd.com · info@enlacelaboralrd.com`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.stdout.write(plantillaRegistro({ nombre: "Kim Prueba", empresa: "Empresa Demo Enlace (prueba)", equipo: process.argv[2] === "equipo", enlace: "https://mpovndabobheeollehvu.supabase.co/auth/v1/verify?token=EJEMPLO&type=signup&redirect_to=https://enlacelaboralrd.com/panel" }));
}
