// Correos automáticos de Enlace Emprende (21 dic 2026). Los envía /api/emprende-correos cuando Kim enciende el interruptor del panel.
// Línea de la sección: blanco, azul noche y mango. Un solo paso claro por correo. Solo van a quien se inscribió, pidió o tiene cuenta.
import { categoria, conVista } from "@/lib/vitrina";

export type TipoCorreoEmprende = "bienvenida" | "publicada" | "pedido_recibido" | "pedido_nuevo" | "proveedores" | "seguimiento" | "invitacion_empresa" | "acceso" | "resumen";
export type CorreoEmprende = {
  id: string; tipo: TipoCorreoEmprende; correo: string; nombre: string | null; prueba?: boolean;
  proveedor: { slug: string; nombre: string; categoria: string; estado: string; fundador: boolean; token: string; indice: number; mes?: { vistas: number; contactos: number; pedidos: number } | null } | null;
  pedido: { empresa: string; contacto: string; correo: string | null; whatsapp: string | null; categoria: string; necesita: string; cantidad: string | null; para_cuando: string | null; provincia: string; presupuesto: string | null; token: string } | null;
  opciones: { slug: string; nombre: string; servicios: string; whatsapp: string; indice: number }[];
};

export const TIPOS_CORREO: { id: TipoCorreoEmprende; nombre: string; cuando: string }[] = [
  { id: "bienvenida", nombre: "Bienvenida al proveedor", cuando: "Al inscribirse" },
  { id: "publicada", nombre: "Tu ficha ya está publicada", cuando: "Cuando apruebas una ficha que esperaba" },
  { id: "pedido_nuevo", nombre: "Una empresa necesita lo que haces", cuando: "Al conectar un pedido con el proveedor" },
  { id: "pedido_recibido", nombre: "Recibimos tu pedido", cuando: "Cuando la empresa pide" },
  { id: "proveedores", nombre: "Tus proveedores", cuando: "Cuando encontramos quién encaja" },
  { id: "seguimiento", nombre: "¿Te resolvieron?", cuando: "7 días después de conectar" },
  { id: "resumen", nombre: "Tu mes en Enlace Emprende", cuando: "El día 2, si tuvo visitas" },
  { id: "acceso", nombre: "Tu enlace para entrar", cuando: "Si el proveedor perdió su enlace" },
  { id: "invitacion_empresa", nombre: "Lanzamiento a empresas con cuenta", cuando: "Solo cuando tú lo envías" },
];

const SITIO = "https://enlacelaboralrd.com";
const NOCHE = "#0a1045", MANGO = "#ffb72b", AZUL = "#2f6bff", GRIS = "#5b6283", SUAVE = "#f4f5fb", BORDE = "#e3e6f3";
const F = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const url = (ruta: string, campana: string) => {
  const u = SITIO + conVista(ruta, "1");
  return `${u}${u.includes("?") ? "&" : "?"}utm_source=correo&utm_medium=email&utm_campaign=emprende_${campana}`;
};
export const enlaceGestion = (token: string, que: "resultado" | "baja") => `${SITIO}/emprende/gestion?t=${token}&que=${que}`;
export const enlaceMiNegocio = (token: string) => `${SITIO}/emprende/mi-negocio#t=${token}`;
const wa = (n: string, t: string) => { let d = n.replace(/\D/g, ""); if (d.length === 10) d = `1${d}`; return `https://wa.me/${d}?text=${encodeURIComponent(t)}`; };
const nombre1 = (n: string | null) => { const x = (n ?? "").trim().split(/\s+/)[0] ?? ""; return x.length > 1 && !/[@\d]/.test(x) ? x.charAt(0).toUpperCase() + x.slice(1) : ""; };
const corto = (t: string, n = 60) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t).replace(/\s+/g, " ");
const fecha = (d: string) => new Date(`${d}T12:00:00-04:00`).toLocaleDateString("es-DO", { day: "numeric", month: "long", timeZone: "America/Santo_Domingo" });

export function asuntoEmprende(c: CorreoEmprende): string {
  switch (c.tipo) {
    case "bienvenida": return c.proveedor?.estado === "aprobado" ? `${c.proveedor.nombre} ya está en Enlace Emprende` : "Recibimos tu inscripción en Enlace Emprende";
    case "publicada": return `${c.proveedor?.nombre ?? "Tu ficha"} ya está publicada en Enlace Emprende`;
    case "pedido_nuevo": return `Una empresa necesita: ${corto(c.pedido?.necesita ?? "")}`;
    case "pedido_recibido": return `Recibimos tu pedido: ${corto(c.pedido?.necesita ?? "")}`;
    case "proveedores": return c.opciones.length === 1 ? "Encontramos un proveedor para tu pedido" : `Encontramos ${c.opciones.length} proveedores para tu pedido`;
    case "seguimiento": return "¿Te resolvieron el pedido?";
    case "acceso": return "Tu enlace para entrar a Mi negocio";
    case "resumen": return `${c.proveedor?.nombre ?? "Tu ficha"}: tu mes en Enlace Emprende`;
    // Ley 310-14, art. 4: la comunicación comercial lleva «publicidad» en el asunto.
    case "invitacion_empresa": return "Publicidad · Nuevo en Enlace Laboral: proveedores para tu empresa";
  }
}

const p = (t: string) => `<p style="margin:0 0 14px 0;${F}font-size:15px;line-height:1.6;color:${NOCHE};">${t}</p>`;
const paso = (n: number, t: string) => `<tr><td width="34" valign="top" style="padding:0 0 12px 0;"><div style="width:24px;height:24px;line-height:24px;border-radius:99px;background:${MANGO};${F}font-size:13px;font-weight:700;color:${NOCHE};text-align:center;">${n}</div></td><td style="padding:1px 0 12px 0;${F}font-size:15px;line-height:1.5;color:${NOCHE};">${t}</td></tr>`;
const pasos = (l: string[]) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 8px 0;">${l.map((t, i) => paso(i + 1, t)).join("")}</table>`;
const fila = (k: string, v: string | null) => (v ? `<tr><td style="padding:8px 0;border-top:1px solid ${BORDE};${F}font-size:13px;color:${GRIS};width:110px;">${k}</td><td style="padding:8px 0;border-top:1px solid ${BORDE};${F}font-size:15px;color:${NOCHE};">${esc(v)}</td></tr>` : "");
const boton = (href: string, t: string, claro = false) => `<a href="${href}" style="display:inline-block;margin:4px 8px 8px 0;padding:12px 20px;border-radius:14px;${claro ? `border:1px solid ${BORDE};background:#ffffff;` : `background:${MANGO};`}${F}font-size:14px;font-weight:700;color:${NOCHE};text-decoration:none;">${t}</a>`;

function cuerpo(c: CorreoEmprende): { etiqueta: string; titulo: string; html: string; porque: string; baja: string } {
  const n = nombre1(c.nombre); const hola = n ? `Hola, ${esc(n)}. ` : "";
  const v = c.proveedor, d = c.pedido;
  const ficha = v ? url(`/emprende/${v.slug}`, c.tipo) : "";
  const datosPedido = d ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px 0;border-bottom:1px solid ${BORDE};">${fila("Necesita", d.necesita)}${fila("Cantidad", d.cantidad)}${fila("Para el", d.para_cuando ? fecha(d.para_cuando) : null)}${fila("Dónde", d.provincia)}${fila("Presupuesto", d.presupuesto)}${c.tipo === "pedido_nuevo" ? fila("Empresa", `${d.empresa} · ${d.contacto}`) + fila("Correo", d.correo) + fila("WhatsApp", d.whatsapp) : ""}</table>` : "";
  const bajaProv = v ? `<a href="${enlaceGestion(v.token, "baja")}" style="color:${GRIS};">Dejar de recibir estos correos</a>` : "";
  const bajaPed = d ? `<a href="${enlaceGestion(d.token, "baja")}" style="color:${GRIS};">Cerrar este pedido</a>` : "";
  const porProv = "Recibes este correo porque inscribiste tu negocio en Enlace Emprende.";
  const porPed = "Recibes este correo porque hiciste un pedido en Enlace Emprende.";
  switch (c.tipo) {
    case "bienvenida":
    case "publicada": {
      const lista = c.tipo === "publicada" || v?.estado === "aprobado";
      return {
        etiqueta: "Enlace Emprende", titulo: lista ? "Tu ficha ya está publicada" : "Recibimos tu inscripción",
        html: p(`${hola}${lista ? `Las empresas ya pueden ver <strong>${esc(v?.nombre ?? "")}</strong>.` : `Vamos a revisar la ficha de <strong>${esc(v?.nombre ?? "")}</strong> y te avisamos cuando se publique.`}${v?.fundador ? " Eres de los primeros 100, así que llevas el sello de <strong>Proveedor fundador</strong>." : ""}`)
          + p("Así funciona:") + pasos(["Una empresa publica lo que necesita.", "Si encajas, te enviamos el pedido con su contacto.", "Le cotizas directo. Enlace no cobra comisión."])
          + p("Verifica tu identidad para subir tu Índice de confianza. <strong>No envíes tu cédula por correo:</strong> te escribimos por WhatsApp para hacerlo.")
          + boton(enlaceMiNegocio(v!.token), "Entrar a Mi negocio") + (lista ? boton(ficha, "Ver mi ficha", true) : "") + p(`<span style="font-size:13px;color:${GRIS};">En Mi negocio editas tu ficha y ves tus visitas y pedidos. El enlace es personal: no lo compartas.</span>`),
        porque: porProv, baja: bajaProv,
      };
    }
    case "pedido_nuevo": {
      const t = `Hola, ${nombre1(d!.contacto)}. Soy de ${v?.nombre}. Enlace Emprende me envió tu pedido: «${corto(d!.necesita, 100)}». Quiero cotizarte.`;
      return {
        etiqueta: categoria(d!.categoria).corto, titulo: "Una empresa necesita lo que haces",
        html: p(`${hola}Este pedido encaja con <strong>${esc(v?.nombre ?? "")}</strong>. Lo recibieron como máximo 3 proveedores, así que responder pronto ayuda.`) + datosPedido
          + (d!.whatsapp ? boton(wa(d!.whatsapp, t), "Cotizar por WhatsApp") : "") + (d!.correo ? boton(`mailto:${encodeURIComponent(d!.correo).replace("%40", "@")}?subject=${encodeURIComponent(`Cotización: ${corto(d!.necesita)}`)}&body=${encodeURIComponent(t)}`, "Cotizar por correo", !!d!.whatsapp) : "")
          + p(`<span style="font-size:13px;color:${GRIS};">Usa estos datos solo para cotizar este pedido.</span>`),
        porque: porProv, baja: bajaProv,
      };
    }
    case "pedido_recibido":
      return {
        etiqueta: "Tu pedido", titulo: "Estamos buscando quién te lo resuelva",
        html: p(`${hola}Recibimos este pedido:`) + datosPedido + pasos(["Buscamos proveedores de esa categoría que lleguen a tu zona.", "Te enviamos hasta 3, con su ficha y su contacto.", "Tú comparas y decides. Es gratis y sin compromiso."]),
        porque: porPed, baja: bajaPed,
      };
    case "proveedores":
      return {
        etiqueta: "Tu pedido", titulo: c.opciones.length === 1 ? "Este proveedor encaja con tu pedido" : "Estos proveedores encajan con tu pedido",
        html: p(`${hola}Pediste: <strong>${esc(corto(d!.necesita, 140))}</strong>. Ya les avisamos y pueden escribirte.`)
          + c.opciones.map((o) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 12px 0;border:1px solid ${BORDE};border-radius:14px;"><tr><td style="padding:16px;${F}color:${NOCHE};"><p style="margin:0;font-size:17px;font-weight:700;">${esc(o.nombre)}</p><p style="margin:2px 0 8px 0;font-size:13px;color:${AZUL};font-weight:700;">Índice de confianza ${o.indice} de 100</p><p style="margin:0 0 10px 0;font-size:14px;line-height:1.5;">${esc(o.servicios)}</p>${boton(url(`/emprende/${o.slug}`, "proveedores"), "Ver ficha")}${boton(wa(o.whatsapp, `Hola, ${o.nombre}. Te encontré en Enlace Emprende. Necesito: ${corto(d!.necesita, 140)}`), "WhatsApp", true)}</td></tr></table>`).join("")
          + p(`<span style="font-size:13px;color:${GRIS};">Pide la cotización por escrito y revisa los sellos de cada ficha. El acuerdo es entre tu empresa y el proveedor.</span>`),
        porque: porPed, baja: bajaPed,
      };
    case "seguimiento":
      return {
        etiqueta: "Tu pedido", titulo: "¿Te resolvieron?",
        html: p(`${hola}Hace una semana te conectamos para: <strong>${esc(corto(d!.necesita, 140))}</strong>.`) + p("Cuéntanos cómo te fue. Toma un minuto, y si no te resolvieron, te buscamos otra opción.") + boton(enlaceGestion(d!.token, "resultado"), "Responder"),
        porque: porPed, baja: bajaPed,
      };
    case "acceso":
      return { etiqueta: "Mi negocio", titulo: "Entra cuando quieras", html: p(`${hola}Pediste el enlace de <strong>${esc(v!.nombre)}</strong>. Con él editas tu ficha y ves tus visitas y pedidos.`) + boton(enlaceMiNegocio(v!.token), "Entrar a Mi negocio") + p(`<span style="font-size:13px;color:${GRIS};">Es personal: no lo compartas. Si no lo pediste, ignora este correo.</span>`), porque: porProv, baja: "" };
    case "resumen": {
      const m = v!.mes ?? { vistas: 0, contactos: 0, pedidos: 0 };
      const cifra = (n: number, t: string) => `<td width="33%" align="center" style="padding:14px 6px;${F}color:${NOCHE};"><p style="margin:0;font-size:28px;font-weight:700;">${n}</p><p style="margin:2px 0 0 0;font-size:13px;color:${GRIS};">${t}</p></td>`;
      return {
        etiqueta: "Tu mes", titulo: `Así le fue a ${esc(v!.nombre)}`,
        html: p(`${hola}Esto pasó con tu ficha el mes pasado:`) + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px 0;background:${SUAVE};border-radius:14px;"><tr>${cifra(m.vistas, "visitas")}${cifra(m.contactos, "tocaron tu WhatsApp")}${cifra(m.pedidos, "pedidos")}</tr></table>`
          + p(v!.indice < 80 ? `Tu Índice de confianza es ${v!.indice} de 100. En Mi negocio te decimos qué te falta para subirlo.` : `Tu Índice de confianza es ${v!.indice} de 100. Sigue así.`) + boton(enlaceMiNegocio(v!.token), "Ver mis resultados"),
        porque: porProv, baja: bajaProv,
      };
    }
    case "invitacion_empresa":
      return {
        etiqueta: "Nuevo en Enlace Laboral", titulo: "Proveedores para lo que tu empresa necesita",
        html: p("Hola. Tu empresa ya tiene cuenta en Enlace Laboral, y ahora también puedes encontrar proveedores: uniformes, comida, talleres, mantenimiento, seguridad en el trabajo y más.")
          + pasos(["Dices qué necesitas, cuánto y para cuándo.", "Te enviamos hasta 3 proveedores que encajan.", "Decides tú. Para las empresas es gratis."]) + boton(url("/emprende/pedir", "lanzamiento"), "Hacer un pedido") + boton(url("/emprende", "lanzamiento"), "Ver Enlace Emprende", true),
        porque: "Recibes este correo porque tu empresa tiene cuenta en Enlace Laboral.", baja: `<a href="mailto:info@enlacelaboralrd.com?subject=Baja%20Enlace%20Emprende" style="color:${GRIS};">No quiero recibir más correos como este</a>`,
      };
  }
}

export function correoEmprende(c: CorreoEmprende): string {
  const x = cuerpo(c);
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(asuntoEmprende(c))}</title></head>
<body style="margin:0;padding:0;background:${SUAVE};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${SUAVE};padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid ${BORDE};border-radius:18px;overflow:hidden;">
  <tr><td style="background:${NOCHE};padding:24px 28px;border-bottom:5px solid ${MANGO};">
    <img src="${SITIO}/email/logo-blanco-440.png" width="150" alt="Enlace Laboral" style="display:block;height:auto;border:0;">
    <p style="margin:18px 0 6px 0;${F}font-size:12px;font-weight:700;color:${MANGO};">${esc(x.etiqueta)}</p>
    <h1 style="margin:0;${F}font-size:24px;line-height:1.25;color:#ffffff;">${x.titulo}</h1>
  </td></tr>
  <tr><td style="padding:24px 28px 10px 28px;">${x.html}</td></tr>
  <tr><td style="padding:16px 28px 24px 28px;border-top:1px solid ${BORDE};${F}font-size:12px;line-height:1.6;color:${GRIS};">${x.porque} Si respondes, nos llega a nosotros.<br>Enlace Laboral RD · Santo Domingo, República Dominicana · info@enlacelaboralrd.com<br>${x.baja}</td></tr>
</table></td></tr></table></body></html>`;
}

/** Datos inventados para la vista previa. */
export function ejemploEmprende(tipo: TipoCorreoEmprende): CorreoEmprende {
  const t = "0".repeat(32);
  const deProv = ["bienvenida", "publicada", "pedido_nuevo", "acceso", "resumen"].includes(tipo);
  return {
    id: "ejemplo", tipo, correo: "ejemplo@ejemplo.com", nombre: tipo === "invitacion_empresa" ? "Empresa Ejemplo" : deProv ? "Ana Pérez" : "Luis Gómez",
    proveedor: deProv ? { slug: "ejemplo", nombre: "Prevención Segura", categoria: "especializados", estado: "aprobado", fundador: true, token: t, indice: 55, mes: { vistas: 48, contactos: 6, pedidos: 2 } } : null,
    pedido: !["pedido_nuevo", "pedido_recibido", "proveedores", "seguimiento"].includes(tipo) ? null : { empresa: "Eléctrica Ejemplo", contacto: "Luis Gómez", correo: "luis@ejemplo.com", whatsapp: "8090000000", categoria: "especializados", necesita: "Proveedor de seguridad y salud en el trabajo, con experiencia en el sector eléctrico", cantidad: "40 personas", para_cuando: "2027-01-15", provincia: "Santo Domingo", presupuesto: null, token: t },
    opciones: tipo === "proveedores" || tipo === "seguimiento" ? [
      { slug: "ejemplo", nombre: "Prevención Segura", servicios: "Programas de seguridad y salud en el trabajo, evaluación de riesgos", whatsapp: "8090000000", indice: 55 },
      { slug: "ejemplo", nombre: "Riesgo Cero", servicios: "Capacitación de brigadas y comités mixtos", whatsapp: "8090000000", indice: 45 }] : [],
  };
}
