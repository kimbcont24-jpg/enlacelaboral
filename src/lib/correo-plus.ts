/**
 * Correos de Enlace Plus (22 dic 2026). Los manda /api/plus-ronda cuando Kim enciende «Correos» en el panel.
 * Solo van a quien hizo un pedido. Un paso claro por correo y sin promesas de empleo.
 */
import { NOMBRE_PLUS } from "@/lib/plus-flag";
import { rowToVacante, type VacanteRow } from "@/lib/vacantes";

export type TipoCorreoPlus = "pedido" | "recordatorio" | "activado" | "seleccion" | "sin_vacantes" | "vence" | "acceso" | "devuelto";
export type CorreoPlus = {
  id: string; tipo: TipoCorreoPlus; correo: string; nombre: string; token: string; puesto: string | null; plan: string | null; vence: string | null; provisional: boolean; entrega: number | null; garantia: number; datos_pago: string | null;
  pedido: { codigo: string; precio: number; plan: string; estado: string; pagado_at: string | null; metodo: string | null; /** Quién regaló el plan, si entró con un código. */ regalo?: string | null } | null;
  vacantes: { id: string; titulo: string; provincia: string; etiquetas: string[] | null; salario_min: number | null; salario_max: number | null; pct: number; porque: string[] }[] | null;
  seguir: number | null; resumen: { recibidas: number; enviadas: number; entrevistas: number } | null;
};
export const TIPOS_CORREO_PLUS: { id: TipoCorreoPlus; nombre: string; cuando: string }[] = [
  { id: "pedido", nombre: "Cómo pagar tu pedido", cuando: "Al hacer el pedido" }, { id: "recordatorio", nombre: "Tu pedido sigue guardado", cuando: "Al día siguiente, si no ha pagado. Una vez" },
  { id: "activado", nombre: "Tu plan está activo (recibo)", cuando: "Al confirmarse el pago" }, { id: "seleccion", nombre: "Tu selección", cuando: "Cada semana" },
  { id: "sin_vacantes", nombre: "Esta semana no hubo vacantes para ti", cuando: "Si nada encaja de verdad" }, { id: "vence", nombre: "Tu plan termina pronto", cuando: "3 días antes. No se renueva solo" },
  { id: "acceso", nombre: "Tu enlace para entrar", cuando: "Si lo pide" }, { id: "devuelto", nombre: "Te devolvimos el dinero", cuando: "Al marcar el reembolso" },
];

const SITIO = "https://enlacelaboralrd.com";
const NOCHE = "#1c1140", MORADO = "#5b2fc7", LILA = "#f1ecff", GRIS = "#625a7d", BORDE = "#e4dcfa", SOL = "#ffd84d";
const F = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const enlaceMiPlan = (token: string, a = "") => `${SITIO}/plus/mi-plan${a ? `?ver=${a}` : ""}#t=${token}`;
const rd = (n: number) => `RD$${n.toLocaleString("es-DO")}`;
const dia = (d: string | null) => (d ? new Date(d).toLocaleDateString("es-DO", { day: "numeric", month: "long", timeZone: "America/Santo_Domingo" }) : "");
const nombre1 = (n: string) => { const x = n.trim().split(/\s+/)[0] ?? ""; return x.length > 1 && !/[@\d]/.test(x) ? x.charAt(0).toUpperCase() + x.slice(1) : ""; };
const p = (t: string) => `<p style="margin:0 0 14px 0;${F}font-size:16px;line-height:1.6;color:${NOCHE};">${t}</p>`;
const chico = (t: string) => `<p style="margin:14px 0 0 0;${F}font-size:13px;line-height:1.55;color:${GRIS};">${t}</p>`;
const boton = (href: string, t: string) => `<a href="${href}" style="display:inline-block;margin:6px 0 4px 0;padding:14px 24px;border-radius:12px;background:${MORADO};${F}font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;">${t}</a>`;
const fila = (k: string, v: string) => `<tr><td style="padding:9px 0;border-top:1px solid ${BORDE};${F}font-size:13px;color:${GRIS};width:120px;">${k}</td><td style="padding:9px 0;border-top:1px solid ${BORDE};${F}font-size:15px;color:${NOCHE};">${v}</td></tr>`;
const tabla = (l: [string, string][]) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 16px 0;border-bottom:1px solid ${BORDE};">${l.map(([k, v]) => fila(k, v)).join("")}</table>`;

export function asuntoPlus(c: CorreoPlus): string {
  const v = c.vacantes ?? [];
  switch (c.tipo) {
    case "pedido": return `Tu pedido ${c.pedido?.codigo ?? ""}: cómo pagarlo`;
    case "recordatorio": return `Tu pedido ${c.pedido?.codigo ?? ""} sigue guardado`;
    case "activado": return c.pedido?.precio === 0 ? "Tu plan está activo" : `Recibo ${c.pedido?.codigo ?? ""}: tu plan está activo`;
    case "seleccion": return v.length === 1 ? `1 vacante para ti: ${v[0]!.titulo}` : `${v.length} vacantes para ti, con sus mensajes listos`;
    case "sin_vacantes": return "Esta semana no encontramos una que valga la pena";
    case "vence": return `Tu plan termina el ${dia(c.vence)}`;
    case "acceso": return `Tu enlace para entrar a ${NOMBRE_PLUS}`;
    case "devuelto": return `Te devolvimos ${rd(c.pedido?.precio ?? 0)}`;
  }
}

function cuerpo(c: CorreoPlus): { titulo: string; html: string } {
  const n = nombre1(c.nombre), hola = n ? `Hola, ${esc(n)}. ` : "", o = c.pedido, entrar = enlaceMiPlan(c.token);
  switch (c.tipo) {
    case "pedido":
    case "recordatorio":
      return { titulo: c.tipo === "pedido" ? "Recibimos tu pedido" : "Tu pedido sigue guardado", html: p(`${hola}${c.tipo === "pedido" ? "Para activarlo, haz la transferencia y pon el código en el concepto." : "Si todavía lo quieres, estos son los datos. Si cambiaste de idea, no tienes que hacer nada."}`)
        + tabla([["Código", `<strong style="font-size:18px;">${esc(o?.codigo ?? "")}</strong>`], ["Plan", esc(o?.plan ?? "")], ["Total", `<strong>${rd(o?.precio ?? 0)}</strong>, un solo pago`], ...(c.datos_pago ? [["Transferir a", esc(c.datos_pago).replace(/\n/g, "<br>")] as [string, string]] : [])])
        + boton(`${SITIO}/plus?pedido=${encodeURIComponent(o?.codigo ?? "")}`, "Ya pagué, activar mi plan") + chico("Nunca te pediremos tu clave del banco ni el número completo de tu tarjeta. Aplicar a vacantes en Enlace es gratis, con o sin plan.") };
    case "activado":
      if (o?.precio === 0) return { titulo: "Tu plan está activo", html: p(`${hola}Tu código funcionó y no tienes que pagar nada.${o.regalo ? ` Es un regalo de ${esc(o.regalo)}.` : ""}`) + tabla([["Plan", esc(o.plan)], ["Termina", `${dia(c.vence)}. No se renueva solo`]])
        + p("Tu primera selección se está armando ahora y te llega en unos minutos. Mientras tanto puedes revisar tu kit.") + boton(entrar, "Entrar a mi plan") + chico("Lo que buscas y a dónde aplicas es privado. El enlace de este correo es personal, no lo reenvíes.") };
      return { titulo: "Tu plan está activo", html: p(`${hola}Recibimos tu pago. Este correo es tu recibo.`) + tabla([["Recibo", esc(o?.codigo ?? "")], ["Plan", esc(o?.plan ?? "")], ["Pagaste", rd(o?.precio ?? 0)], ["Fecha", dia(o?.pagado_at ?? null)], ["Termina", `${dia(c.vence)}. No se renueva solo`]])
        + p("Tu primera selección se está armando ahora y te llega en unos minutos. Mientras tanto puedes revisar tu kit.") + boton(entrar, "Entrar a mi plan") + chico(`Tienes ${c.garantia} días hábiles para pedir tu dinero de vuelta desde tu página, sin dar explicaciones. El enlace de este correo es personal, no lo reenvíes.`) };
    case "seleccion": {
      const v = c.vacantes ?? [];
      const tarjetas = v.map((x) => {
        const job = rowToVacante({ ...x, area: "", modalidad: "", tipo: "", experiencia: "", descripcion: "", requisitos: [], estado: "publicada", created_at: new Date(0).toISOString() } as unknown as VacanteRow);
        const donde = [/no indicada/i.test(job.empresa) ? "Empresa sin nombre en el aviso" : job.empresa, x.provincia, x.salario_min ? job.salario : ""].filter(Boolean).map(esc).join(" · ");
        return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 12px 0;border:1px solid ${BORDE};border-radius:14px;"><tr><td width="62" valign="top" style="padding:16px 0 16px 16px;"><div style="width:48px;height:48px;line-height:48px;border-radius:12px;background:${LILA};text-align:center;${F}font-size:15px;font-weight:700;color:${MORADO};">${x.pct}%</div></td><td style="padding:16px;"><a href="${enlaceMiPlan(c.token, x.id)}" style="${F}font-size:17px;font-weight:700;color:${NOCHE};text-decoration:none;">${esc(x.titulo)}</a><div style="${F}font-size:14px;line-height:1.5;color:${GRIS};margin-top:2px;">${donde}</div><div style="${F}font-size:14px;line-height:1.5;color:${NOCHE};margin-top:6px;">${esc(x.porque.slice(0, 2).join(" "))}</div></td></tr></table>`;
      }).join("");
      return { titulo: c.entrega === 1 ? "Tu primera selección" : v.length === 1 ? "Una vacante para ti" : `${v.length} vacantes para ti`, html: p(`${hola}${v.length === 1 ? "Esta es la que mejor encaja" : "Estas son las que mejor encajan"} con tu CV${c.puesto ? ` para ${esc(c.puesto)}` : ""}. En tu página está el mensaje de cada una y tu CV ordenado para ese puesto.`) + tarjetas + boton(entrar, "Ver los mensajes")
        + (c.seguir ? p(`<br><strong>Toca dar seguimiento.</strong> Hace una semana enviaste tu CV a ${c.seguir === 1 ? "una vacante" : `${c.seguir} vacantes`}. El mensaje de seguimiento también está listo.`) : "") + chico("El porcentaje es una estimación: compara tu CV con lo que pide el aviso. La decisión siempre es de la empresa.") };
    }
    case "sin_vacantes":
      return { titulo: "Esta semana no hubo vacantes para ti", html: p(`${hola}Revisamos las vacantes nuevas y ninguna encaja de verdad con lo que buscas. Preferimos decírtelo antes que mandarte relleno.`) + p("Hay dos cosas que casi siempre ayudan. Agregar otro nombre con el que llaman a tu puesto, y sumar una provincia más. Seguimos buscando todos los días.") + boton(enlaceMiPlan(c.token, "ajustes"), "Cambiar lo que busco") };
    case "vence": {
      const r = c.resumen;
      return { titulo: `Tu plan termina el ${dia(c.vence)}`, html: p(`${hola}No se renueva solo y no te vamos a cobrar nada.`) + (r && r.recibidas ? tabla([["Vacantes elegidas", String(r.recibidas)], ["Enviaste tu CV a", String(r.enviadas)], ["Entrevistas", String(r.entrevistas)]]) : "")
        + p("Si sigues buscando y te ha servido, puedes agregar más días. Si ya conseguiste empleo, cuéntanos desde tu página, que nos alegra saberlo.") + boton(entrar, "Ver mi plan") };
    }
    case "acceso": return { titulo: "Entra a tu plan", html: p(`${hola}Este es tu enlace personal. Ábrelo en el equipo donde lo vas a usar.`) + boton(entrar, "Entrar a mi plan") + chico("Si no lo pediste tú, ignora este correo.") };
    case "devuelto": return { titulo: "Te devolvimos tu dinero", html: p(`${hola}Hicimos la devolución de ${rd(o?.precio ?? 0)} del pedido ${esc(o?.codigo ?? "")}. Según tu banco, puede tardar en verse.`) + p("Gracias por probarlo. Tu cuenta gratis, tu CV y tus alertas siguen funcionando igual.") + boton(`${SITIO}/vacantes`, "Seguir buscando") };
  }
}

export function correoPlus(c: CorreoPlus): string {
  const b = cuerpo(c);
  const baja = c.tipo === "seleccion" || c.tipo === "sin_vacantes" || c.tipo === "vence" || c.tipo === "recordatorio" ? ` <a href="${enlaceMiPlan(c.token, "ajustes")}" style="color:${GRIS};">Dejar de recibirlos</a>` : "";
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(b.titulo)}</title></head><body style="margin:0;padding:0;background:${LILA};"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${LILA};"><tr><td align="center" style="padding:24px 12px;"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;"><tr><td style="background:${NOCHE};border-radius:18px 18px 0 0;padding:22px 28px;"><span style="${F}font-size:17px;font-weight:700;color:#ffffff;">Enlace Laboral</span> <span style="display:inline-block;margin-left:6px;padding:3px 9px;border-radius:99px;background:${SOL};${F}font-size:12px;font-weight:700;color:${NOCHE};">Plus</span></td></tr><tr><td style="background:#ffffff;border-radius:0 0 18px 18px;padding:28px;"><h1 style="margin:0 0 14px 0;${F}font-size:25px;line-height:1.25;color:${NOCHE};">${esc(b.titulo)}</h1>${b.html}</td></tr><tr><td style="padding:18px 28px;${F}font-size:12px;line-height:1.6;color:${GRIS};">Recibes este correo porque hiciste un pedido en ${NOMBRE_PLUS}.${baja}<br>Enlace Laboral RD · info@enlacelaboralrd.com</td></tr></table></td></tr></table></body></html>`;
}

/** Datos inventados para la vista previa del panel. */
export function ejemploPlus(tipo: TipoCorreoPlus): CorreoPlus {
  const en = (d: number) => new Date(Date.now() + d * 864e5).toISOString();
  return { id: "ejemplo", tipo, correo: "maria@ejemplo.com", nombre: "María Pérez", token: "ejemplo", puesto: "auxiliar contable", plan: "Plus 30 días", vence: en(tipo === "vence" ? 3 : 30), provisional: false, entrega: 1, garantia: 7, datos_pago: "Banco de ejemplo · Cuenta 000-000000-0\nA nombre de Enlace Laboral",
    pedido: { codigo: "EP-7KQ2M", precio: 299, plan: "Plus 30 días", estado: "pagado", pagado_at: en(0), metodo: "transferencia" }, seguir: 2, resumen: { recibidas: 20, enviadas: 12, entrevistas: 2 },
    vacantes: [["Auxiliar de Contabilidad", "Empresa de ejemplo", 95, "Es el puesto que buscas: auxiliar contable.", 28000], ["Auxiliar de Cuentas por Pagar", "Distribuidora de ejemplo", 88, "Es del mismo tipo de trabajo que buscas (auxiliar contable).", 0], ["Asistente Contable", "Oficina de ejemplo", 84, "Tu CV ya muestra 3 de 4 requisitos.", 30000]].map(([t, e, pct, w, s], i) => ({ id: `ejemplo-${i}`, titulo: t as string, provincia: "Santo Domingo", etiquetas: [`m:empresa:${e as string}`], salario_min: s as number, salario_max: null, pct: pct as number, porque: [w as string, "Queda en Santo Domingo."] })) };
}
