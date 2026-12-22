// Avisos al candidato (28 nov 2026). Desde el 22 dic 2026 no salen por mover a alguien de etapa: solo si la empresa lo confirma.
// Misma línea visual que los demás correos: azul noche, blanco y un solo acento.
//
// Psicología aplicada:
//  · Cierre del ciclo: saber «qué pasó» baja la ansiedad de aplicar sin respuesta (efecto Zeigarnik).
//  · Un solo paso claro por correo (anotar la entrevista, revisar el teléfono, ver vacantes parecidas).
//  · Un «no» se dice corto, claro y a solas: el asunto y la notificación avisan que hay respuesta, sin soltar la noticia en la pantalla
//    bloqueada. Sin frases de consuelo que suenen falsas, sin prometer un «quizás luego» y sin apurar a nadie a seguir aplicando.
//  · Si la empresa quiso compartir el motivo, sale de una lista cerrada (src/lib/respuestas.ts). Nunca texto libre, notas ni puntajes internos.

export type AvisoCandidato = {
  id: string;
  tipo: "entrevista" | "contratado" | "descartado" | "recordatorio" | "invitacion" | "cv";
  correo: string;
  nombre: string;
  puesto: string;
  empresa: string;
  vacante_id: string;
  entrevista_at: string | null;
  entrevista_lugar: string | null;
  mensaje: string | null;
  /** Para «cv»: lo que le falta (en orden) y si es el segundo (último) recordatorio. Para «descartado»: el motivo que la empresa quiso compartir. */
  datos?: { faltan?: string[]; segundo?: boolean; motivo?: string } | null;
  /** La misma empresa le responde por varias vacantes a la vez: van en un solo correo. */
  puestos?: string[];
};

/** Lo que la empresa quiso compartir, dicho con cuidado. «cubierto» y «cancelada» cambian la noticia completa y se escriben aparte. */
const MOTIVO: Record<string, string> = {
  requisito: "el puesto pide un requisito específico que no encontró en tu aplicación.",
  experiencia: "busca a alguien con más tiempo haciendo ese trabajo.",
  condiciones: "el horario, la zona o el salario no coincidían.",
};

/** Dos o tres «no» de la misma empresa el mismo minuto duelen más y no dicen nada nuevo: se juntan en un solo correo. */
export function agruparAvisos<T extends AvisoCandidato>(avisos: T[]): (T & { ids: string[] })[] {
  const grupos: (T & { ids: string[] })[] = [];
  for (const a of avisos) {
    const g = a.tipo === "descartado" && a.correo ? grupos.find((x) => x.tipo === "descartado" && x.correo === a.correo && x.empresa === a.empresa) : undefined;
    if (!g) { grupos.push({ ...a, ids: [a.id] }); continue; }
    g.ids.push(a.id);
    g.puestos = [...new Set([...(g.puestos ?? [g.puesto]), a.puesto])];
    if (g.datos?.motivo !== a.datos?.motivo) g.datos = null; // cada vacante tuvo su motivo: mejor no decir ninguno
  }
  return grupos;
}

const TOTAL_CV = 8;
const cvVacioDe = (a: AvisoCandidato) => (a.datos?.faltan?.length ?? 0) >= TOTAL_CV - 1;

const SITIO = "https://enlacelaboralrd.com";
const NOCHE = "#061a35";
const AZUL = "#0a2f5c";
const AZUL2 = "#1d6ff2";
const CELESTE = "#8EC1FF";
const TINTA = "#0f172a";
const F = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const utm = (u: string, c: string) => `${u}${u.includes("?") ? "&" : "?"}utm_source=correo&utm_medium=email&utm_campaign=aviso_candidato&utm_content=${c}`;

const cuando = (iso: string) => {
  const t = new Date(iso).toLocaleString("es-DO", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", timeZone: "America/Santo_Domingo" });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** Enlace para añadir la entrevista a Google Calendar (1 hora). */
function enCalendario(a: AvisoCandidato): string | null {
  if (!a.entrevista_at) return null;
  const ini = new Date(a.entrevista_at), fin = new Date(ini.getTime() + 3600e3);
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const q = new URLSearchParams({ action: "TEMPLATE", text: `Entrevista: ${a.puesto} — ${a.empresa}`, dates: `${f(ini)}/${f(fin)}`, details: `Entrevista coordinada por Enlace Laboral RD.\n${SITIO}/vacantes/${a.vacante_id}`, location: a.entrevista_lugar ?? "" });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

export function asuntoAviso(a: AvisoCandidato): string {
  switch (a.tipo) {
    case "entrevista": return `${a.empresa} te invitó a entrevista: ${a.puesto}`;
    case "recordatorio": return `Mañana es tu entrevista con ${a.empresa}`;
    case "contratado": return `¡${a.empresa} te seleccionó para ${a.puesto}!`;
    case "descartado": return a.puestos && a.puestos.length > 1 ? `Respuesta a tus aplicaciones en ${a.empresa}` : `Respuesta a tu aplicación: ${a.puesto}`;
    case "invitacion": return `${a.empresa} quiere que apliques a ${a.puesto}`;
    case "cv": return cvVacioDe(a) ? "Tu CV en 5 minutos (y gratis)" : `${a.nombre ? `${a.nombre}, te` : "Te"} falta poco para terminar tu CV`;
  }
}

function contenido(a: AvisoCandidato): { etiqueta: string; titulo: string; cuerpo: string; boton: [string, string]; extra?: string } {
  const lugar = a.entrevista_lugar?.trim();
  const fecha = a.entrevista_at ? cuando(a.entrevista_at) : "";
  const datos = fecha || lugar
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 4px 0;border-top:1px solid #e3eaf4;border-bottom:1px solid #e3eaf4;">
        ${fecha ? `<tr><td style="padding:9px 0;${F}font-size:13px;color:#5b6b82;width:90px;">Cuándo</td><td style="padding:9px 0;${F}font-size:15px;font-weight:700;color:${TINTA};">${esc(fecha)}</td></tr>` : ""}
        ${lugar ? `<tr><td style="padding:9px 0;${F}font-size:13px;color:#5b6b82;">Dónde</td><td style="padding:9px 0;${F}font-size:15px;color:${TINTA};">${esc(lugar)}</td></tr>` : ""}
      </table>` : "";
  const cal = enCalendario(a);
  const p = (t: string) => `<p style="margin:0 0 14px 0;${F}font-size:15px;line-height:1.6;color:${TINTA};">${t}</p>`;
  const vac = `${SITIO}/vacantes/${a.vacante_id}`;
  switch (a.tipo) {
    case "entrevista":
      return {
        etiqueta: "Invitación a entrevista", titulo: `¡Buenas noticias${a.nombre ? `, ${esc(a.nombre)}` : ""}!`,
        cuerpo: p(`<strong>${esc(a.empresa)}</strong> revisó tu aplicación a <strong>${esc(a.puesto)}</strong> y quiere conocerte.`) + datos +
          p(fecha ? "Si no puedes a esa hora, escríbele a la empresa lo antes posible: proponer otra hora es normal y se ve responsable." : "La empresa te va a contactar por teléfono o correo para acordar la fecha. Ten tu teléfono a mano."),
        boton: cal ? ["Añadir a mi calendario", cal] : ["Ver la vacante", utm(vac, "vacante")],
        extra: `<p style="margin:0;padding:14px 16px;border-radius:12px;background:#f0f6ff;${F}font-size:13px;line-height:1.6;color:#33465f;"><strong style="color:${AZUL};">Para prepararte:</strong> repasa la descripción del puesto, piensa en dos ejemplos de tu experiencia que encajen y lleva tu cédula. <a href="${utm(`${SITIO}/guardadas`, "mis_aplicaciones")}" style="color:${AZUL2};font-weight:700;text-decoration:none;">Ver mis aplicaciones →</a></p>`,
      };
    case "recordatorio":
      return {
        etiqueta: "Recordatorio", titulo: "Tu entrevista es mañana",
        cuerpo: p(`Te recordamos tu entrevista con <strong>${esc(a.empresa)}</strong> para <strong>${esc(a.puesto)}</strong>.`) + datos +
          p("Llega 10 minutos antes, con tu cédula y una copia de tu CV. Si ya no puedes ir, avísale a la empresa hoy: dejar la puerta abierta vale mucho."),
        boton: cal ? ["Añadir a mi calendario", cal] : ["Ver la vacante", utm(vac, "vacante")],
      };
    case "contratado":
      return {
        etiqueta: "Seleccionado", titulo: `¡Felicidades${a.nombre ? `, ${esc(a.nombre)}` : ""}!`,
        cuerpo: p(`<strong>${esc(a.empresa)}</strong> te seleccionó para <strong>${esc(a.puesto)}</strong>.`) +
          p("La empresa se va a comunicar contigo para los próximos pasos (documentos, fecha de inicio y condiciones). Revisa tu teléfono y tu correo, también la carpeta de spam."),
        boton: ["Ver mis aplicaciones", utm(`${SITIO}/guardadas`, "mis_aplicaciones")],
        extra: `<p style="margin:0;padding:14px 16px;border-radius:12px;background:#ecfbf3;${F}font-size:13px;line-height:1.6;color:#14532d;">Antes de firmar, confirma por escrito el salario, el horario y que te inscriban en la TSS. Es tu derecho.</p>`,
      };
    case "descartado": {
      const puestos = a.puestos?.length ? a.puestos : [a.puesto];
      const varios = puestos.length > 1, m = a.datos?.motivo ?? "";
      const e = `<strong>${esc(a.empresa)}</strong>`;
      const cuales = puestos.map((x) => `<strong>${esc(x)}</strong>`).join(", ").replace(/, ([^,]*)$/, " y $1");
      return {
        etiqueta: "", titulo: `Respuesta de ${esc(a.empresa)}`,
        cuerpo: p(`Hola${a.nombre ? `, ${esc(a.nombre)}` : ""}. Gracias por aplicar a ${cuales} y por el tiempo que le dedicaste.`) +
          p(m === "cubierto" ? `${e} ya cubrió ${varios ? "estos puestos con otras personas" : "este puesto con otra persona"}.`
            : m === "cancelada" ? `${e} cerró ${varios ? "estas vacantes" : "esta vacante"} sin contratar a nadie.`
            : `Para ${varios ? "estos puestos" : "este puesto"}, ${e} va a continuar con otras personas.${MOTIVO[m] ? ` Lo que nos compartió: ${MOTIVO[m]}` : ""}`) +
          p(m === "cancelada" ? "No tuvo que ver contigo ni con tu aplicación." : `Es una decisión sobre ${varios ? "estos puestos" : "este puesto"}, no sobre lo que vales.`) +
          p("Cuando quieras seguir buscando, empieza por las vacantes parecidas."),
        boton: ["Ver vacantes parecidas", utm(`${SITIO}/vacantes?q=${encodeURIComponent(puestos[0]!.split(/[\s/(]/)[0] ?? "")}`, "parecidas")],
      };
    }
    case "cv": {
      const faltan = a.datos?.faltan ?? [];
      const pct = Math.round(((TOTAL_CV - faltan.length) / TOTAL_CV) * 100);
      const vacio = cvVacioDe(a);
      const barra = `<div style="margin:4px 0 16px 0;"><p style="margin:0 0 6px 0;${F}font-size:13px;font-weight:700;color:${AZUL};">Tu CV va al ${pct}%</p><div style="height:10px;border-radius:99px;background:#e3eaf4;overflow:hidden;"><div style="height:10px;width:${Math.max(6, pct)}%;border-radius:99px;background:${AZUL2};"></div></div></div>`;
      const lista = faltan.slice(0, 3).map((f) => `<li style="margin:0 0 6px 0;">${esc(f)}</li>`).join("");
      return {
        etiqueta: "Tu CV", titulo: vacio ? "Tu CV, listo en 5 minutos" : `${a.nombre ? `${esc(a.nombre)}, ya` : "Ya"} tienes una buena parte`,
        cuerpo: (vacio
          ? p("Creaste tu cuenta en Enlace Laboral pero tu CV todavía está en blanco. Te guiamos paso a paso, con ejemplos para tu puesto, y si ya tienes uno en PDF o Word lo puedes subir.")
          : barra + p("Para terminarlo te falta:") + `<ul style="margin:0 0 14px 0;padding-left:20px;${F}font-size:15px;line-height:1.5;color:${TINTA};">${lista}</ul>`) +
          p(faltan.includes("El puesto que buscas") ? "Escribir <strong>qué puesto buscas</strong> es lo más importante: con eso te recomendamos vacantes y las empresas te pueden encontrar." : "Un CV completo se envía solo cada vez que aplicas, y las empresas verificadas te pueden invitar a sus vacantes.") +
          (a.datos?.segundo ? p("Este es el último recordatorio que te enviamos.") : ""),
        boton: [vacio ? "Hacer mi CV" : "Terminar mi CV", utm(`${SITIO}/cv`, a.datos?.segundo ? "cv_2" : "cv_1")],
      };
    }
    case "invitacion":
      return {
        etiqueta: "Te invitaron", titulo: `${esc(a.empresa)} vio tu perfil`,
        cuerpo: p(`Te invita a aplicar a <strong>${esc(a.puesto)}</strong>. Tú decides: aplicar no te compromete a nada.`) +
          (a.mensaje?.trim() ? `<div style="margin:0 0 14px 0;padding:14px 16px;border-radius:12px;background:#f5f8fc;border-left:3px solid ${AZUL2};${F}font-size:14px;line-height:1.6;color:${TINTA};white-space:pre-wrap;">${esc(a.mensaje.trim()).slice(0, 600)}</div>` : ""),
        boton: ["Ver la vacante y responder", utm(vac, "invitacion")],
      };
  }
}

export function correoAviso(a: AvisoCandidato): string {
  const c = contenido(a);
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(asuntoAviso(a))}</title></head>
<body style="margin:0;padding:0;background:#eef3fa;">
<span style="display:none;max-height:0;overflow:hidden;">${esc(a.tipo === "descartado" ? `${a.empresa} te respondió.` : asuntoAviso(a))}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3fa;padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;">
  ${a.tipo === "descartado"
    // Una carta, no un anuncio: sin franja oscura ni nada que celebre.
    ? `<tr><td style="padding:26px 28px 0 28px;"><img src="${SITIO}/icon-192.png" width="34" height="34" alt="Enlace Laboral" style="display:block;border-radius:9px;">
    <h1 style="margin:14px 0 0 0;${F}font-size:21px;line-height:1.3;color:${AZUL};">${c.titulo}</h1></td></tr>`
    : `<tr><td style="background:${NOCHE};padding:26px 28px;">
    <img src="${SITIO}/icon-192.png" width="40" height="40" alt="Enlace Laboral" style="display:block;border-radius:10px;">
    <p style="margin:16px 0 6px 0;${F}font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${CELESTE};">${c.etiqueta}</p>
    <h1 style="margin:0;${F}font-size:24px;line-height:1.25;color:#ffffff;">${c.titulo}</h1>
  </td></tr>`}
  <tr><td style="padding:${a.tipo === "descartado" ? "14px" : "24px"} 28px 6px 28px;">
    ${c.cuerpo}
    <p style="margin:8px 0 0 0;"><a href="${c.boton[1]}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:${AZUL};${F}font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;">${c.boton[0]}</a></p>
  </td></tr>
  <tr><td style="padding:20px 28px 26px 28px;">
    ${c.extra ?? ""}
    <p style="margin:16px 0 0 0;${F}font-size:12px;line-height:1.6;color:#7a879a;">${a.tipo === "cv" ? "Recibes este correo porque tienes una cuenta en Enlace Laboral. Nunca te enviamos más de dos recordatorios del CV." : a.tipo === "descartado" ? "Recibes este correo porque aplicaste en Enlace Laboral y la empresa confirmó su respuesta." : "Recibes este aviso porque aplicaste o tienes perfil en Enlace Laboral. Para hablar con la empresa, usa los datos que te dio o la vacante."} Si respondes a este correo, nos llega a nosotros.<br>Enlace Laboral RD · No cobramos a candidatos · <a href="${SITIO}" style="color:#7a879a;">enlacelaboralrd.com</a></p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}

export const ejemploAviso = (tipo: AvisoCandidato["tipo"], motivo?: string): AvisoCandidato => ({
  id: "00000000-0000-0000-0000-000000000000", tipo, correo: "ana@ejemplo.com", nombre: "Ana", puesto: "Auxiliar de Almacén", empresa: "Almacenes Ejemplo",
  vacante_id: "00000000-0000-0000-0000-000000000000", entrevista_at: new Date(Date.now() + 2 * 864e5).toISOString(), entrevista_lugar: "Av. 27 de Febrero #100, Santo Domingo",
  mensaje: tipo === "invitacion" ? "Hola Ana, vimos tu experiencia en inventario y creemos que encajas muy bien. ¡Anímate!" : null,
  datos: tipo === "cv" ? { faltan: ["Unas líneas sobre ti", "Tus logros", "Tus habilidades"], segundo: false } : tipo === "descartado" && motivo ? { motivo } : null,
});

/** Texto corto para la notificación del teléfono. */
export function textoPush(a: AvisoCandidato): { titulo: string; cuerpo: string; url: string; etiqueta: string } {
  const url = a.tipo === "cv" ? "/cv" : a.tipo === "invitacion" ? `/vacantes/${a.vacante_id}` : "/guardadas?ver=postulaciones";
  const fecha = a.entrevista_at ? cuando(a.entrevista_at) : "";
  const cuerpo = {
    entrevista: `${a.empresa} te invitó a entrevista para ${a.puesto}.${fecha ? ` ${fecha}.` : " Te contactarán para la fecha."}`,
    recordatorio: `Mañana: entrevista con ${a.empresa} (${a.puesto}).${fecha ? ` ${fecha}.` : ""}`,
    contratado: `¡${a.empresa} te seleccionó para ${a.puesto}! Revisa tu teléfono y tu correo.`,
    // Con correo, la noticia se lee ahí, a solas. Si solo tiene notificaciones, este texto es la respuesta completa.
    descartado: a.correo ? `${a.empresa} te respondió. Está en tu correo.`
      : a.datos?.motivo === "cancelada" ? `${a.empresa} cerró la vacante sin contratar a nadie. Gracias por aplicar.`
      : a.datos?.motivo === "cubierto" ? `${a.empresa} ya cubrió este puesto con otra persona. Gracias por aplicar y por tu tiempo.`
      : `${a.empresa} va a continuar con otras personas para este puesto. Gracias por aplicar y por tu tiempo.`,
    invitacion: `${a.empresa} vio tu perfil y te invita a aplicar a ${a.puesto}.`,
    cv: "Te falta poco para terminar tu CV. Son 2 minutos.",
  }[a.tipo];
  return { titulo: asuntoAviso(a), cuerpo, url, etiqueta: `${a.tipo}-${a.vacante_id ?? a.id}` };
}
