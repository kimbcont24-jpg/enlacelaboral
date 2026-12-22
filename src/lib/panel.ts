import type { Respuesta } from "@/lib/preguntas";
import { cierreDe, diasRestantes } from "@/lib/claridad";
import type { Vacante } from "@/lib/vacantes";

/* ───────── Etapas del proceso ───────── */

export const ETAPAS = [
  { id: "nuevo", label: "Por revisar", corto: "Por revisar", color: "#e0a800", tono: "bg-[#ffd84d]/35 text-[#5c4600]" },
  { id: "revision", label: "Me interesan", corto: "Me interesa", color: "#1d6ff2", tono: "bg-[#1d6ff2]/10 text-[#1557c4]" },
  { id: "entrevista", label: "Entrevista", corto: "Entrevista", color: "#7c3aed", tono: "bg-[#7c3aed]/10 text-[#5b21b6]" },
  { id: "contratado", label: "Contratados", corto: "Contratado", color: "#0f7a43", tono: "bg-[#0f7a43]/12 text-[#0f7a43]" },
  { id: "descartado", label: "Descartados", corto: "Descartado", color: "#9aa3b2", tono: "bg-muted text-muted-foreground" },
] as const;
export type Etapa = (typeof ETAPAS)[number]["id"];
export const etapaDe = (id: string) => ETAPAS.find((e) => e.id === id) ?? ETAPAS[0];

/** Una respuesta de la guía de entrevista: competencia, puntaje de 1 a 5 y lo que se apuntó. */
export type RespuestaGuia = { c: string; n: number; nota?: string };
/** Lo que queda guardado al terminar una guía de entrevista. */
export type Evaluacion = { guia: string; media: number; respuestas: RespuestaGuia[]; opinion?: string };
/** Un hecho en la historia de la persona. Todo vive en la columna `historial`, así que no hace falta tocar la base para sumar tipos. */
export type Evento = { t: string; tipo: "etapa" | "mensaje" | "entrevista" | "puntaje" | "motivo" | "comentario" | "evaluacion"; texto: string; por?: string; motivo?: string; eval?: Evaluacion };

/** Por qué no sigue alguien. Sirve para que el informe diga dónde se pierde la gente. */
export const MOTIVOS = ["Le falta un requisito", "Poca experiencia", "Vive lejos", "Pide más sueldo", "No respondió", "El puesto se cubrió"] as const;
/** El motivo que se apuntó la última vez que se descartó (null si no se dijo). */
export const motivoDe = (c: Pick<Candidato, "etapa" | "historial">): string | null => {
  if (c.etapa !== "descartado") return null;
  for (let i = c.historial.length - 1; i >= 0; i--) { const h = c.historial[i]!; if (h.motivo) return h.motivo; if (h.tipo === "etapa") return null; }
  return null;
};
/** La última guía de entrevista que se le llenó. */
export const evaluacionDe = (c: Pick<Candidato, "historial">): (Evaluacion & { t: string; por?: string }) | null => {
  for (let i = c.historial.length - 1; i >= 0; i--) { const h = c.historial[i]!; if (h.tipo === "evaluacion" && h.eval) return { ...h.eval, t: h.t, por: h.por }; }
  return null;
};
/** Quién lo hizo: del correo «rafael.santana@…» sale «Rafael Santana». */
export const autorDe = (por: string) => por.split(/[._-]+/).filter(Boolean).map((x) => x[0]!.toUpperCase() + x.slice(1)).join(" ");
export const comentariosDe = (c: Pick<Candidato, "historial">) => c.historial.filter((h) => h.tipo === "comentario");

export type Candidato = {
  id: string;
  vacante_id: string;
  nombre: string;
  contacto: string;
  mensaje: string | null;
  created_at: string;
  etapa: Etapa;
  nota: string | null;
  etapa_at: string | null;
  puntaje: number | null;
  entrevista_at: string | null;
  entrevista_lugar: string | null;
  historial: Evento[];
  respuestas: Respuesta[];
  candidato_id?: string | null;
};
/** ¿Enlace puede avisarle por correo? (dejó correo al aplicar o tiene cuenta). */
export const recibeCorreo = (c: Pick<Candidato, "contacto" | "candidato_id">) => /@/.test(c.contacto) || !!c.candidato_id;
export const CAMPOS_CANDIDATO = "candidato_id,id,vacante_id,nombre,contacto,mensaje,created_at,etapa,nota,etapa_at,puntaje,entrevista_at,entrevista_lugar,historial,respuestas";

export type Plantillas = Partial<Record<ClavePlantilla, string>>;
export type EmpresaPerfil = {
  id: string;
  nombre: string;
  verificada: boolean;
  contacto_nombre: string | null;
  contacto_email: string | null;
  contacto_telefono: string | null;
  sector: string | null;
  provincia: string | null;
  descripcion: string | null;
  sitio_web: string | null;
  plan: "gratis" | "empresa";
  plan_hasta: string | null;
  prueba_usada?: boolean;
  plantillas: Plantillas;
  /** Marca empleadora (logo, fotos, beneficios, cultura). Se limpia con marcaDe() antes de usarla. */
  marca?: unknown;
  /** Perfil público que reclamó y se le aprobó (/empresa/<slug>). */
  perfil_slug?: string | null;
};
export const CAMPOS_EMPRESA = "id,nombre,verificada,contacto_nombre,contacto_email,contacto_telefono,sector,provincia,descripcion,sitio_web,plan,plan_hasta,prueba_usada,plantillas,marca,perfil_slug";

/** Días que le quedan al plan (null si no tiene fecha de fin). */
export const diasPlan = (e: Pick<EmpresaPerfil, "plan_hasta">) => (e.plan_hasta ? Math.max(0, Math.ceil((new Date(`${e.plan_hasta}T23:59:59`).getTime() - Date.now()) / 864e5)) : null);
export const MAX_DESTACADAS = 4;
export const planActivo = (e: Pick<EmpresaPerfil, "plan" | "plan_hasta">) => e.plan === "empresa" && (!e.plan_hasta || new Date(`${e.plan_hasta}T23:59:59`) >= new Date());

/* ───────── Contacto ───────── */

const RE_CORREO = /[^\s@]+@[^\s@]+\.[^\s@]+/;
/** Dominios mal escritos más comunes (gmial.com, hotmial.com…). Devuelve el correo corregido o null. */
const DOMINIOS_MAL: Record<string, string> = {
  "gmial.com": "gmail.com", "gamil.com": "gmail.com", "gmai.com": "gmail.com", "gmail.co": "gmail.com", "gmail.con": "gmail.com", "gmaill.com": "gmail.com", "gnail.com": "gmail.com", "gmal.com": "gmail.com",
  "hotmial.com": "hotmail.com", "hotmal.com": "hotmail.com", "hotmail.con": "hotmail.com", "hotmail.co": "hotmail.com", "homail.com": "hotmail.com", "hotmil.com": "hotmail.com",
  "outlok.com": "outlook.com", "outllok.com": "outlook.com", "outlook.con": "outlook.com", "otulook.com": "outlook.com",
  "yaho.com": "yahoo.com", "yahoo.con": "yahoo.com", "yahooo.com": "yahoo.com", "iclod.com": "icloud.com", "icloud.con": "icloud.com",
};
export function correoConError(correo: string): string | null {
  const c = correo.trim().toLowerCase();
  const at = c.lastIndexOf("@");
  if (at < 1) return null;
  const dom = c.slice(at + 1);
  const bien = DOMINIOS_MAL[dom] ?? (dom.endsWith(".con") ? `${dom.slice(0, -4)}.com` : null);
  return bien ? `${c.slice(0, at)}@${bien}` : null;
}

export const esCorreo = (c: string) => RE_CORREO.test(c.trim());
export const correoDe = (c: string) => c.match(RE_CORREO)?.[0] ?? null;

/** Número en formato internacional para wa.me y tel:. Los de RD (809/829/849) llevan 1 delante. */
export function telefono(c: string): string | null {
  if (esCorreo(c)) return null;
  const d = c.replace(/\D/g, "");
  if (d.length === 10 && /^(809|829|849)/.test(d)) return `1${d}`;
  if (d.length === 11 && d.startsWith("1")) return d;
  if (d.length >= 10 && d.length <= 15) return d;
  return null;
}

/** Clave para reconocer a la misma persona aunque escriba su contacto distinto. */
export const claveContacto = (c: string) => (esCorreo(c) ? c.trim().toLowerCase() : (telefono(c) ?? c.replace(/\D/g, "")).slice(-10));

export const primerNombre = (n: string) => n.trim().split(/\s+/)[0] ?? "";
export const iniciales = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";

/* ───────── Mensajes (plantillas editables por la empresa) ───────── */

export const PLANTILLAS = [
  { clave: "recibido", titulo: "Recibimos tu aplicación", cuando: "Al revisar a alguien nuevo", texto: "Hola {nombre}, te escribe {empresa}. Recibimos tu aplicación a la vacante de {puesto} por Enlace Laboral. Estamos revisando los perfiles y te contactamos pronto." },
  { clave: "cv", titulo: "Pedir el CV", cuando: "Cuando la persona aplicó sin CV", texto: "Hola {nombre}, te escribe {empresa}. Vimos tu aplicación a la vacante de {puesto} en Enlace Laboral y nos gustaría conocerte mejor. ¿Nos envías tu CV por aquí? Sirve un PDF o una foto clara." },
  { clave: "entrevista", titulo: "Invitación a entrevista", cuando: "Al agendar una entrevista", texto: "Hola {nombre}, te escribe {empresa}. Nos gustó tu perfil para la vacante de {puesto} y queremos invitarte a una entrevista el {fecha} a las {hora}. Lugar: {lugar}. ¿Nos confirmas tu asistencia?" },
  { clave: "recordatorio", titulo: "Recordar la entrevista", cuando: "Un día antes de la cita", texto: "Hola {nombre}, te escribe {empresa}. Te recordamos tu entrevista para la vacante de {puesto}: {fecha} a las {hora}. Lugar: {lugar}. ¿Nos confirmas que vienes?" },
  { clave: "contratado", titulo: "Seleccionado", cuando: "Al contratar", texto: "Hola {nombre}, te escribe {empresa}. ¡Felicidades! Quedaste seleccionado(a) para la vacante de {puesto}. Te escribimos con los próximos pasos." },
  { clave: "descartado", titulo: "Descarte amable", cuando: "Al descartar", texto: "Hola {nombre}, te escribe {empresa}. Gracias por aplicar a la vacante de {puesto}. En esta ocasión seguimos con otros perfiles, pero guardamos tus datos para próximas vacantes. ¡Mucho éxito!" },
] as const;
export type ClavePlantilla = (typeof PLANTILLAS)[number]["clave"];
export const VARIABLES = ["{nombre}", "{puesto}", "{empresa}", "{fecha}", "{hora}", "{lugar}"] as const;

const claveDeEtapa = (e: Etapa): ClavePlantilla => (e === "entrevista" ? "entrevista" : e === "contratado" ? "contratado" : e === "descartado" ? "descartado" : "recibido");

export const fechaLarga = (iso: string) => new Date(iso).toLocaleDateString("es-DO", { weekday: "long", day: "numeric", month: "long" });
export const horaCorta = (iso: string) => new Date(iso).toLocaleTimeString("es-DO", { hour: "numeric", minute: "2-digit" });

/** El mensaje listo para enviar: la plantilla de la empresa (o la de Enlace) con el nombre, el puesto y la cita puestos. */
export function textoMensaje(clave: ClavePlantilla, c: Pick<Candidato, "nombre" | "entrevista_at" | "entrevista_lugar">, puesto: string, empresa: string, propias: Plantillas): string {
  const base = propias[clave]?.trim() || PLANTILLAS.find((p) => p.clave === clave)!.texto;
  const vars: Record<string, string> = {
    nombre: primerNombre(c.nombre),
    puesto,
    empresa,
    fecha: c.entrevista_at ? fechaLarga(c.entrevista_at) : "(fecha por confirmar)",
    hora: c.entrevista_at ? horaCorta(c.entrevista_at) : "(hora por confirmar)",
    lugar: c.entrevista_lugar?.trim() || "te lo confirmamos por aquí",
  };
  return base.replace(/\{(nombre|puesto|empresa|fecha|hora|lugar)\}/g, (_, k: string) => vars[k] ?? "")
    // «Lugar: Llamada telefónica» no lo diría nadie, y un punto pegado al enlace puede dañarlo.
    .replace(/Lugar: Llamada telefónica/g, "Será por teléfono").replace(/Lugar: Videollamada: /g, "Será por videollamada: ")
    .replace(/(https?:\/\/\S+?)\.(?=\s|$)/g, "$1").replace(/([^.])\.\.(?!\.)/g, "$1.");
}

/** Qué mensaje toca según en qué paso va la persona y si envió CV. */
export const mensajeSugerido = (c: Pick<Candidato, "etapa" | "mensaje">): ClavePlantilla =>
  c.etapa === "nuevo" || c.etapa === "revision" ? (partirMensaje(c.mensaje).cv ? "recibido" : "cv") : claveDeEtapa(c.etapa);

export function enlaceContacto(c: Pick<Candidato, "contacto">, texto: string, puesto: string): { href: string; tipo: "whatsapp" | "correo" } | null {
  const tel = telefono(c.contacto);
  if (tel) return { href: `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`, tipo: "whatsapp" };
  const correo = correoDe(c.contacto);
  if (correo) return { href: `mailto:${correo}?subject=${encodeURIComponent(`Tu aplicación: ${puesto}`)}&body=${encodeURIComponent(texto)}`, tipo: "correo" };
  return null;
}

/* ───────── CV y coincidencia con requisitos ───────── */

export function partirMensaje(m: string | null): { mensaje: string; cv: string } {
  const t = (m ?? "").trim();
  const i = t.indexOf("--- CV ---");
  if (i < 0) return { mensaje: t, cv: "" };
  return { mensaje: t.slice(0, i).trim(), cv: t.slice(i + 10).trim() };
}

const sinAcentos = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const VACIAS = new Set("para como con sin por los las del una uno unos unas que sus este esta estos estas manejo conocimiento conocimientos experiencia minimo minima años anos ano tener debe deseable buen buena buenas buenos nivel alto alta excelente capacidad disponibilidad persona personas trabajo trabajar area areas otros otras entre sobre mas menos muy desde hasta preferiblemente indispensable requisito requisitos".split(" "));

/** Palabras con peso de un requisito ("Manejo de Excel avanzado" → excel, avanzado). */
function claves(req: string): string[] {
  return [...new Set(sinAcentos(req).replace(/[^a-z0-9ñ+#. ]/g, " ").split(/\s+/).map((w) => w.replace(/\.$/, "")).filter((w) => (w.length >= 4 || /^[a-z]{2,3}\+*#?$|^\d/.test(w)) && !VACIAS.has(w) && !/^\d+$/.test(w)))];
}

/**
 * Compara palabras de los requisitos con el texto que mandó la persona (mensaje + CV).
 * No juzga a nadie: solo dice qué palabras aparecen. Por eso se muestra como "palabras encontradas".
 */
export function coincidencia(texto: string, requisitos: string[]): { ok: string[]; falta: string[]; total: number } | null {
  const reqs = requisitos.map((r) => r.trim()).filter((r) => r.length > 2).slice(0, 12);
  if (!reqs.length || texto.trim().length < 20) return null;
  const t = sinAcentos(texto);
  const ok: string[] = [], falta: string[] = [];
  for (const r of reqs) {
    const k = claves(r);
    if (!k.length) continue;
    const hallados = k.filter((w) => t.includes(w.length > 5 ? w.slice(0, w.length - 1) : w)).length;
    (hallados / k.length >= (k.length <= 2 ? 1 : 0.5) ? ok : falta).push(r);
  }
  const total = ok.length + falta.length;
  return total ? { ok, falta, total } : null;
}

/* ───────── Vacantes ───────── */

export function estadoVacante(v: Pick<Vacante, "estado" | "creado">): { id: "activa" | "vencida" | "revision" | "pausada" | "cerrada" | "rechazada"; label: string; tono: string } {
  if (v.estado === "rechazada") return { id: "rechazada", label: "No publicada", tono: "bg-destructive/10 text-destructive" };
  if (v.estado === "revision") return { id: "revision", label: "En revisión", tono: "bg-[#c27803]/12 text-[#8a5200]" };
  if (v.estado === "cerrada") return { id: "cerrada", label: "Cerrada", tono: "bg-muted text-muted-foreground" };
  if (v.estado !== "publicada") return { id: "pausada", label: "Pausada", tono: "bg-muted text-muted-foreground" };
  if (diasRestantes(v) <= 0) return { id: "vencida", label: "Vencida", tono: "bg-destructive/10 text-destructive" };
  return { id: "activa", label: "Activa", tono: "bg-success/12 text-success" };
}

export const diasDesde = (fecha: string | null) => (fecha ? Math.floor((Date.now() - new Date(fecha).getTime()) / 864e5) : 0);

/* ───────── Entrevistas: calendario ───────── */

const icsFecha = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
export function enlaceGoogleCalendar(c: Pick<Candidato, "nombre" | "entrevista_at" | "entrevista_lugar" | "contacto">, puesto: string): string | null {
  if (!c.entrevista_at) return null;
  const ini = new Date(c.entrevista_at), fin = new Date(ini.getTime() + 45 * 60000);
  const p = new URLSearchParams({ action: "TEMPLATE", text: `Entrevista: ${c.nombre} (${puesto})`, dates: `${icsFecha(ini)}/${icsFecha(fin)}`, details: `Candidato: ${c.nombre}\nContacto: ${c.contacto}\nVía Enlace Laboral`, location: c.entrevista_lugar ?? "" });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
export function descargarIcs(c: Pick<Candidato, "id" | "nombre" | "entrevista_at" | "entrevista_lugar" | "contacto">, puesto: string) {
  if (!c.entrevista_at) return;
  const ini = new Date(c.entrevista_at), fin = new Date(ini.getTime() + 45 * 60000);
  const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Enlace Laboral//Panel//ES", "BEGIN:VEVENT", `UID:${c.id}@enlacelaboral`, `DTSTAMP:${icsFecha(new Date())}`, `DTSTART:${icsFecha(ini)}`, `DTEND:${icsFecha(fin)}`, `SUMMARY:${esc(`Entrevista: ${c.nombre} (${puesto})`)}`, `DESCRIPTION:${esc(`Contacto: ${c.contacto}`)}`, `LOCATION:${esc(c.entrevista_lugar ?? "")}`, "BEGIN:VALARM", "TRIGGER:-PT30M", "ACTION:DISPLAY", "DESCRIPTION:Entrevista en 30 minutos", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  bajar(`entrevista-${primerNombre(c.nombre).toLowerCase()}.ics`, ics, "text/calendar;charset=utf-8");
}

/* ───────── Archivos ───────── */

function bajar(nombre: string, contenido: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
/** Excel toma como fórmula lo que empieza con =, +, - o @: un «+1 809-555…» saldría como una resta y un texto ajeno podría ejecutar algo. */
const sinFormula = (x: string | number) => (typeof x === "number" ? String(x) : String(x ?? "").replace(/^\+(?=\d)/, "").replace(/^[=+\-@\t\r]/, "'$&"));
export function descargarCsv(nombre: string, filas: (string | number)[][]) {
  bajar(nombre, "﻿" + filas.map((f) => f.map((x) => `"${sinFormula(x).replace(/"/g, '""')}"`).join(",")).join("\r\n"), "text/csv;charset=utf-8");
}

/* ───────── Métricas ───────── */

/** Horas promedio entre que alguien aplica y la empresa hace algo con esa persona. */
export function horasRespuesta(cs: Candidato[]): number | null {
  const hs = cs.map((c) => {
    // Una nota interna no es una respuesta.
    const primero = c.historial.find((h) => h.tipo !== "comentario")?.t ?? (c.etapa !== "nuevo" ? c.etapa_at : null);
    return primero ? (new Date(primero).getTime() - new Date(c.created_at).getTime()) / 36e5 : null;
  }).filter((h): h is number => h !== null && h >= 0);
  return hs.length ? hs.reduce((a, b) => a + b, 0) / hs.length : null;
}
export const textoHoras = (h: number) => (h < 1 ? "menos de 1 h" : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} días`);

/* ───────── Ayudas de la portada y de las vacantes ───────── */

/** ¿La empresa ya le escribió desde el panel? */
export const yaLeEscribio = (c: Pick<Candidato, "historial">) => c.historial.some((h) => h.tipo === "mensaje");

export type Sugerencia = { tipo: "renovar" | "fecha" | "sueldo" | "compartir" | "cerrar"; texto: string; accion: string };

/** Una sola sugerencia por vacante: la que más ayuda en este momento. Sin nada útil que decir, no dice nada. */
export function sugerenciaDe(v: Vacante, suyos: Pick<Candidato, "etapa">[], vistas = 0, ahora = Date.now()): Sugerencia | null {
  const e = estadoVacante(v).id;
  const dias = diasRestantes(v, ahora);
  if ((e === "activa" || e === "vencida") && suyos.some((c) => c.etapa === "contratado")) return { tipo: "cerrar", texto: "Ya contrataste a alguien. Ciérrala para no recibir más aplicaciones.", accion: "Cerrar vacante" };
  // Si el texto de la vacante trae su propia fecha de cierre, renovar no basta: hay que cambiar esa fecha.
  if (e === "vencida" && cierreDe(v).deLaEmpresa) return { tipo: "fecha", texto: `Su texto dice que cerró el ${cierreDe(v).fecha.toLocaleDateString("es-DO", { day: "numeric", month: "long" })}. Cambia esa fecha y vuelve a verse.`, accion: "Cambiar la fecha" };
  if (e === "vencida") return { tipo: "renovar", texto: "Cumplió su tiempo y ya no se ve en la página.", accion: "Renovar" };
  if (e !== "activa") return null;
  if (dias <= 5 && !cierreDe(v).deLaEmpresa) return { tipo: "renovar", texto: dias === 1 ? "Deja de verse mañana." : `Deja de verse en ${dias} días.`, accion: "Renovar" };
  if (v.salarioMin <= 0) return { tipo: "sueldo", texto: "No dice el sueldo. Es lo primero que la gente busca antes de aplicar.", accion: "Agregar sueldo" };
  if (diasDesde(v.creado) >= 2 && suyos.length < 3) return { tipo: "compartir", texto: vistas > 0 ? `${vistas === 1 ? "1 persona la vio" : `${vistas.toLocaleString("es-DO")} personas la vieron`} y ${suyos.length === 0 ? "aún no aplica nadie" : suyos.length === 1 ? "aplicó 1" : `aplicaron ${suyos.length}`}. Compártela donde está tu gente.` : "Compártela en tus grupos para que llegue más gente.", accion: "Compartir" };
  return null;
}

/** «hoy a las 3:00 p. m.», «mañana a las 10:00 a. m.», «jueves 24 a las 9:00 a. m.» */
export function cuandoEs(iso: string, ahora = Date.now()): string {
  const d = new Date(iso);
  const dia = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const dif = Math.round((dia(d) - dia(new Date(ahora))) / 864e5);
  const cual = dif === 0 ? "hoy" : dif === 1 ? "mañana" : dif === -1 ? "ayer" : d.toLocaleDateString("es-DO", { weekday: "long", day: "numeric", ...(Math.abs(dif) > 20 ? { month: "long" } : {}) });
  // La hora no se parte en dos líneas («11:00 a. m.»).
  return `${cual} a las ${horaCorta(iso).replace(/\s/g, "\u00a0")}`;
}
