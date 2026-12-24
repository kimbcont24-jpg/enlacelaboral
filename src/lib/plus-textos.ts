/**
 * Lo que Enlace Plus le escribe a la persona (22 dic 2026): mensajes para cada vacante, kit de recomendación,
 * textos de LinkedIn, guía de entrevista y plan de cuatro semanas.
 *
 * Reglas: solo datos del CV y de la vacante. Lo que nadie más sabe va entre [corchetes] para que la persona lo complete.
 * Sin adjetivos de relleno («proactivo», «responsable»): quien recluta los lee todos los días.
 */
import { normalizar } from "@/lib/clasificacion";
import { lineasLogros, type CV, type Experiencia } from "@/lib/cv";
import { diagnosticarCV } from "@/lib/diagnostico";
import { pasado } from "@/lib/cv-redactar";
import { GENERALES, POR_ROL, type Pregunta } from "@/lib/entrevista";
import { rolDe } from "@/lib/cv-ayuda";
import { viaAplicar } from "@/lib/mensajes";
import { enTiempo, esActual, nombreDe, parecido, sueltas, tramos, type Elegida, type Saber } from "@/lib/plus-motor";
import { SITIO, type Vacante } from "@/lib/vacantes";

const una = (t: string) => t.replace(/\s+/g, " ").trim();
const sinPunto = (t: string) => una(t).replace(/[.;:,\s]+$/, "");
const SIGLAS = /^(excel|word|office|outlook|power|sap|quickbooks|autocad|canva|photoshop|python|java|javascript|sql|crm|erp|google|windows|microsoft|infotep|dgii|tss|iso|bpm|haccp|azure|cisco|linux|salesforce|odoo)\b/i;
/** Baja la primera letra solo si es una palabra común («Manejo» sí; «Excel» y «SAP», no). */
export const baja = (t: string) => (t && !SIGLAS.test(t) && !/^[A-ZÁÉÍÓÚÑ]{2,}/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);
const sube = (t: string) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
const y = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${/^h?i[^aeo]/i.test(normalizar(xs[xs.length - 1]!)) ? "e" : "y"} ${xs[xs.length - 1]}`);
const semilla = (t: string) => [...t].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
const elegir = <T,>(xs: T[], n: number): T => xs[Math.abs(Math.floor(n)) % xs.length]!;
/** Todo en minúscula, menos siglas y programas: «Gerente de Tecnología» → «gerente de tecnología»; «Encargado de TI» → «encargado de TI». */
const bajaTodo = (t: string) => una(t).split(" ").map((w) => (/^[A-ZÁÉÍÓÚÑ][a-záéíóúñü/()]+$/.test(w) && !SIGLAS.test(w) ? w.toLowerCase() : w)).join(" ");
/** «f» o «m» solo si la persona escribió su puesto así («Cajera», «Encargado»). Si no se sabe, los títulos quedan «Cajero/a». */
function generoDe(cv: CV): "f" | "m" | null {
  const t = normalizar([cv.puesto, ...cv.experiencia.map((e) => e.puesto), ...cv.educacion.map((e) => e.titulo)].join(" "));
  if (/\b(cajera|mesera|camarera|vendedora|enfermera|licenciada|psicologa|contadora|supervisora|coordinadora|encargada|ingeniera|abogada|operaria|secretaria|maestra|profesora|cocinera|promotora|asesora|administradora|directora|disenadora|desarrolladora|tecnica en|graduada|egresada)\b/.test(t)) return "f";
  if (/\b(cajero|mesero|camarero|vendedor|enfermero|licenciado|psicologo|contador|supervisor|coordinador|encargado|ingeniero|abogado|operario|secretario|maestro|profesor|cocinero|promotor|asesor|administrador|director|disenador|desarrollador|mensajero|graduado|egresado)\b/.test(t)) return "m";
  return null;
}
/** Título de la vacante como se dice en un mensaje: sin aclaraciones y con el género de la persona cuando se conoce. */
export function tituloPara(t: string, cv: CV): string {
  const g = generoDe(cv);
  let s = una(t).replace(/^vacantes?\s+(de|para|en)\s+/i, "").replace(/\((a|o|as|os)\)/gi, "/$1").replace(/\s*\([^)]*\)/g, "").replace(/\s+[-–|]\s.*$/, "");
  if (g) s = s.replace(/([A-Za-zÁÉÍÓÚÑáéíóúñ]+)\/(a|o)\b/g, (_, w: string) => (g === "m" ? w.replace(/a$/, "o") : /[oa]$/.test(w) ? `${w.slice(0, -1)}a` : /e$/.test(w) ? w : `${w}a`));
  s = s.split(/\s+\/\s+/)[0]!;
  return una(s).replace(/[,;:]+$/, "") || una(t);
}
/** A quién se saluda y si vale la pena nombrar la empresa. Con consultora («Empresa X (vía Consultora)»), el correo le llega a la consultora. */
export function empresaPara(job: Pick<Vacante, "empresa">): { saludo: string; en: string } {
  const via = job.empresa.match(/\(v[ií]a\s+([^)]+)\)/i)?.[1]?.trim(), base = nombreDe(job).replace(/\s*\([^)]*\)/g, "").trim();
  const generica = !base || /^(empresa|instituci[oó]n|compa[nñ][ií]a|cadena|importante|reconocid|cliente|firma|negocio|hogar|familia|confidencial|sector|grupo (empresarial|comercial|industrial)$)/i.test(base);
  return { saludo: via ?? (generica ? "" : base), en: generica ? "" : base };
}
export const saludoHora = (ahora = Date.now()) => { const h = new Date(ahora - 4 * 3600e3).getUTCHours(); return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches"; };
export const nombre1 = (n: string) => una(n).split(" ")[0] ?? "";

/** Pasado irregular: yo → él o ella. */
const IRREG: Record<string, string> = { hice: "hizo", puse: "puso", tuve: "tuvo", fui: "fue", di: "dio", vi: "vio", estuve: "estuvo", traje: "trajo", supe: "supo", pude: "pudo", reduje: "redujo", conduje: "condujo", produje: "produjo", introduje: "introdujo", mantuve: "mantuvo", obtuve: "obtuvo", propuse: "propuso", construí: "construyó", serví: "sirvió", medí: "midió", conseguí: "consiguió", seguí: "siguió", corregí: "corrigió", leí: "leyó" };
/** Presente en primera persona que la gente usa en su CV («Preparo las conciliaciones»). */
const PRESENTE: Record<string, string> = Object.fromEntries(("preparo registro manejo superviso coordino realizo elaboro reviso controlo organizo apoyo gestiono cobro limpio cocino opero entrego despacho archivo redacto diseño programo desarrollo analizo concilio facturo capacito entreno lidero llevo verifico reporto planifico asesoro monitoreo reparo instalo ayudo trabajo administro ejecuto evalúo implemento actualizo cuadro atraigo recluto entrevisto selecciono audito visito promuevo enseño").split(" ").map((w) => [w, `${w.replace("ú", "u").slice(0, -1)}ó`])
  .concat([["atiendo", "atendió"], ["vendo", "vendió"], ["sirvo", "sirvió"], ["conduzco", "condujo"], ["recibo", "recibió"], ["hago", "hizo"], ["dirijo", "dirigió"], ["mantengo", "mantuvo"], ["doy", "dio"], ["atraigo", "atrajo"], ["promuevo", "promovió"], ["resuelvo", "resolvió"], ["distribuyo", "distribuyó"]]));
/** «Atendía», «vendía»: vale igual para yo y para él o ella. Por lista, porque «auditoría» o «mensajería» terminan igual. */
const COPRETERITO = /^(atendía|vendía|hacía|recibía|resolvía|mantenía|tenía|servía|dirigía|conducía|distribuía|escribía|cumplía)$/;
type Forma = "pasado" | "presente" | "infinitivo" | "nombre";
/** Cómo está escrita una línea del CV: «Preparé…», «Preparo…», «Preparar…» o «Preparación de…». */
function formaDe(l: string): { w: string; cola: string; forma: Forma } {
  const [w0 = "", ...resto] = l.split(" "), w = w0.toLowerCase(), cola = resto.join(" ");
  if (/^[a-záéíóúñü]+([éí]|[a-z]aba)$/.test(w) || IRREG[w] || COPRETERITO.test(w)) return { w, cola, forma: "pasado" };
  if (PRESENTE[w] && !/^(de|del|en|y|con)\b/i.test(cola)) return { w, cola, forma: "presente" };
  if (/^[a-záéíóúñ]+(ar|er|ir)$/.test(w) && w.length > 4 && !/^(primer|taller|alquiler|mujer|celular|escolar|familiar|auxiliar|bienestar)$/.test(w)) return { w, cola, forma: "infinitivo" };
  return { w, cola, forma: "nombre" };
}
const el3 = (w: string) => IRREG[w] ?? (w.endsWith("qué") ? `${w.slice(0, -3)}có` : w.endsWith("gué") ? `${w.slice(0, -3)}gó` : w.endsWith("cé") ? `${w.slice(0, -2)}zó` : w.endsWith("uí") ? `${w.slice(0, -1)}yó` : w.endsWith("é") ? `${w.slice(0, -1)}ó` : w.endsWith("í") ? `${w.slice(0, -1)}ió` : w);
/**
 * Las sugerencias del CV traen espacios por llenar («durante [tiempo]»). Si quedaron sin llenar, la frase se usa
 * solo cuando se entiende sin el dato; si no, devuelve vacío y esa línea no sale en ningún mensaje ni en la carta.
 */
const sinHuecos = (t: string) => {
  const a = t.trim().replace(/(?<!debajo|encima|promedio)\s+(?:en|a|durante|de)\s+\[[^\]]*\]\s*\.?$/i, "").replace(/\s+en\s+\[porcentaje\](?=\s+con\s)/i, "")
    .replace(/(?<!hasta|durante|promedio de|ventas|producción diaria)\s+\[número\](?=\s+(?!(?:a|de|del|en|y|o|al|por)\s)[a-záéíóúñ]+)/gi, "");
  return /\[/.test(a) ? "" : a;
};
const limpiarLogro = (logro: string) => sinPunto(sinHuecos(logro).replace(/^[-•*]\s*/, ""));
/** «Preparo…» → «preparé…»: para hablar de un trabajo que ya pasó. */
function enPasado(logro: string): string | null {
  const l = limpiarLogro(logro), { w, cola, forma } = formaDe(l);
  if (forma !== "presente") return enPrimera(logro);
  const t = PRESENTE[w]!, irregular = Object.entries(IRREG).find(([, v]) => v === t)?.[0];
  return `${irregular ?? (t.endsWith("ió") ? `${t.slice(0, -2)}í` : t.endsWith("zó") ? `${t.slice(0, -2)}cé` : t.endsWith("có") ? `${t.slice(0, -2)}qué` : t.endsWith("gó") ? `${t.slice(0, -2)}gué` : `${t.slice(0, -1)}é`)} ${cola}`;
}
/** Un logro contado por otra persona («preparó los reportes…»), para la carta. Null si no está escrito como acción. */
function enTercera(logro: string): string | null {
  const l = limpiarLogro(logro);
  if (l.length < 8 || l.length > 140 || /[:|]/.test(l)) return null;
  const { w, cola, forma } = formaDe(l);
  return forma === "nombre" ? null : `${forma === "presente" ? PRESENTE[w] : el3(forma === "infinitivo" ? pasado(w) : w)} ${cola.replace(/\bmis?\b/g, (m) => (m === "mis" ? "sus" : "su")).replace(/(?<=(?:^|\s)[yoe]\s)[a-záéíóúñü]+(?=\s)/g, (v) => (IRREG[v] || (/[éí]$/.test(v) && !/^(café|té|comité|ahí|así|aquí|allí)$/.test(v)) ? el3(v) : v))}`;
}
/**
 * Pasa un logro del CV a una frase que se pueda decir en primera persona. Si no está seguro, devuelve null
 * (mejor no decirlo que escribirlo mal).
 */
export function enPrimera(logro: string): string | null {
  const l = limpiarLogro(logro);
  if (l.length < 8 || l.length > 130 || /[:|]/.test(l)) return null;
  const { w, cola, forma } = formaDe(l);
  return forma === "nombre" ? null : `${forma === "infinitivo" ? pasado(w) : w} ${cola}`;
}
/** El logro más cercano a la vacante; si ninguno se parece, el que tenga un número. */
function mejorLogro(e: Experiencia, x: Elegida): string | null {
  const l = lineasLogros(e.logros).map((t) => ({ t, f: enPrimera(t) })).filter((o): o is { t: string; f: string } => !!o.f);
  if (!l.length) return null;
  const pesa = (t: string) => { const w = [...new Set(sueltas(t).filter((k) => k.length >= 4))]; return (w.length ? w.filter((k) => x.pide.includes(k)).length / w.length : 0) + (/\d/.test(t) ? 0.35 : 0); };
  return l.sort((a, b) => pesa(b.t) - pesa(a.t))[0]!.f;
}
const tiempoEn = (e: Experiencia, cv: CV, ahora: number) => { const t = tramos(cv, ahora).find((o) => o.exp === e); return t ? { meses: t.hasta - t.desde, actual: t.actual } : null; };

/** «Trabajo como auxiliar de contabilidad en Distribuidora Caribe desde hace 3 años, y ahí…» */
function fraseExperiencia(cv: CV, x: Elegida, ahora: number, corta = false): string {
  const e = x.exp;
  if (!e?.puesto.trim()) {
    const s = cv.educacion[0], t = una(s?.titulo ?? ""), centro = una(s?.centro ?? "");
    if (!t) return "Estoy empezando mi vida laboral y tengo disponibilidad para entrenarme.";
    return `Estoy empezando mi vida laboral. ${/^bachiller/i.test(t) ? `Soy ${bajaTodo(t)}${centro ? ` (${centro})` : ""}` : `Estudié ${baja(t)}${centro ? ` en ${centro}` : ""}`}.`;
  }
  const t = tiempoEn(e, cv, ahora), donde = e.empresa.trim() ? ` en ${una(e.empresa)}` : "", como = bajaTodo(e.puesto);
  const base = t?.actual || (!t && esActual(e.hasta)) ? `Trabajo como ${como}${donde}${t && t.meses >= 6 ? ` desde hace ${enTiempo(t.meses)}` : ""}` : t && t.meses >= 3 ? `Trabajé ${enTiempo(t.meses)} como ${como}${donde}` : `Trabajé como ${como}${donde}`;
  if (corta) return `${base}.`;
  const l = mejorLogro(e, x);
  if (l) return `${base}. Ahí ${l}.`;
  const tareas = lineasLogros(e.logros).map(limpiarLogro).filter((o) => o.length > 5 && o.length <= 60 && !/[:|]/.test(o)).slice(0, 2).map(baja);
  return tareas.length ? `${base}, en ${y(tareas)}.` : `${base}.`;
}
/** «experiencia previa…» → «la experiencia previa…», para que la frase se lea como se dice. */
const conArticulo = (t: string) => t.replace(/^(experiencia|licencia|licenciatura|certificaci[oó]n)\b/, "la $1").replace(/^(bachillerato|manejo|dominio|conocimiento|uso|curso|ingl[eé]s)\b/, "el $1").replace(/^(conocimientos|cursos)\b/, "los $1");
function fraseRequisitos(x: Elegida): string {
  const r = x.tiene.map(sinPunto).filter((t) => t.length >= 4 && t.length <= 75 && !/[;:]/.test(t) && /^(experiencia|manejo|dominio|conocimientos?|licencia de|ingl[eé]s|excel|bachiller|licenciatura|uso|microsoft|office|sap|quickbooks|curso|certificaci)/i.test(t)).slice(0, 2).map((t) => conArticulo(baja(t.replace(/^bachiller\b/i, "bachillerato"))));
  return r.length ? `De lo que piden, cumplo con ${y(r)}.` : "";
}

export type Mensajes = {
  asunto: string; correo: string; whatsapp: string; linkedin: string;
  seguimiento: string; gracias: string;
  /** Cuál conviene según cómo se aplica a esa vacante. */
  mejor: "correo" | "whatsapp" | "linkedin";
};
/** Los mensajes de una vacante, en la voz de la persona. La misma persona y vacante siempre reciben el mismo texto. */
export function mensajesPara(x: Elegida, cv: CV, op: { asuntoPedido?: string; ahora?: number } = {}): Mensajes {
  const ahora = op.ahora ?? Date.now(), { job } = x, puesto = tituloPara(job.titulo, cv), { saludo: equipo, en: emp } = empresaPara(job), nombre = una(cv.nombre), n = semilla(`${job.id}|${nombre}`);
  const via = viaAplicar(job).clave, enLinkedIn = /linkedin\.com/i.test(job.aplicar);
  const exp = fraseExperiencia(cv, x, ahora), corta = fraseExperiencia(cv, x, ahora, true), req = fraseRequisitos(x);
  const inicio = elegir([`Me interesa la vacante de ${puesto} que vi en Enlace Laboral.`, `Les escribo por la vacante de ${puesto} que está en Enlace Laboral.`, `Quiero postularme a la vacante de ${puesto} que encontré en Enlace Laboral.`], n);
  const fin = elegir(["Les adjunto mi CV. Puedo conversar cuando les quede bien.", "Mi CV va adjunto. Quedo disponible para una entrevista.", "Adjunto mi CV y quedo pendiente de su respuesta."], n / 7);
  const tel = una(cv.telefono), firma = [nombre || "[Tu nombre]", tel ? `Tel. y WhatsApp: ${tel}` : ""].filter(Boolean).join("\n");
  const correo = [`${saludoHora(ahora)}${equipo ? `, equipo de ${equipo}` : ""}:`, "", inicio, "", exp, ...(req ? [req] : []), "", fin, "", elegir(["Saludos,", "Gracias por su tiempo.", "Atentamente,"], n / 35), firma].join("\n");
  const base = op.asuntoPedido ? sinPunto(op.asuntoPedido) : puesto;
  const asunto = nombre ? `${base} – ${nombre}` : base;
  const whatsapp = `${saludoHora(ahora)}. ${nombre ? `Soy ${nombre}. ` : ""}Le escribo por la vacante de ${puesto}${emp ? ` en ${emp}` : ""} que vi en Enlace Laboral. ${corta} ¿Le puedo enviar mi CV por aquí?`;
  let linkedin = `Hola. Vi la vacante de ${puesto}${emp ? ` en ${emp}` : ""} y me interesa. ${corta} ¿Me puede orientar sobre el siguiente paso? Gracias.`;
  if (linkedin.length > 300) linkedin = `Hola. Vi la vacante de ${puesto}${emp ? ` en ${emp}` : ""} y me interesa. ¿Me puede orientar sobre el siguiente paso? Gracias.`.slice(0, 300);
  const seguimiento = `${saludoHora(ahora)}. ${nombre ? `Soy ${nombre}. ` : ""}Les envié mi CV para la vacante de ${puesto}${emp ? ` en ${emp}` : ""} y quiero darle seguimiento. ¿Todavía está abierta? Si necesitan algún documento o una referencia, se lo mando hoy mismo. Gracias.`;
  const gracias = `${saludoHora(ahora)}, [nombre de quien te entrevistó]. Gracias por la entrevista de hoy para ${puesto}. Me interesó lo que me contó de [algo que te dijeron del puesto]. ${x.exp?.empresa.trim() ? `En ${una(x.exp.empresa)} me tocó algo parecido` : "Me ha tocado algo parecido"} cuando [un ejemplo corto]. Quedo pendiente del siguiente paso. Saludos, ${nombre || "[Tu nombre]"}.`;
  return { asunto, correo, whatsapp, linkedin, seguimiento, gracias, mejor: enLinkedIn ? "linkedin" : via === "whatsapp" ? "whatsapp" : "correo" };
}

// ───────── Kit de recomendación ─────────

const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
/** «Mar 2023» y «03/2023» → «marzo de 2023». Lo demás queda como lo escribió la persona. */
const fechaLarga = (t: string) => {
  const n = normalizar(t.trim()), a = n.match(/(19|20)\d{2}/)?.[0], num = n.match(/^(0?[1-9]|1[0-2])\s*[/.-]\s*(19|20)\d{2}$/)?.[1], i = num ? Number(num) - 1 : MESES_LARGOS.findIndex((m) => new RegExp(`^${m.slice(0, 3)}[a-z]*\\.?\\s*(de\\s*)?(19|20)\\d{2}$`).test(n));
  return a && i >= 0 ? `${MESES_LARGOS[i]} de ${a}` : una(t);
};
const experiencias = (cv: CV) => cv.experiencia.filter((e) => e.puesto.trim());
const nominal = (l: string) => { const t = limpiarLogro(l); return t.length > 5 && t.length <= 90 && !/^cero\s/i.test(t) && formaDe(t).forma === "nombre" && !/[:|]/.test(t) ? baja(t) : null; };

export type Kit = { exp: Experiencia | null; pedirCarta: string; carta: string; pedirReferencia: string; avisoReferencia: string; hoja: string; pedirLinkedIn: string; muestraLinkedIn: string };
/** Todo para conseguir una carta, dos referencias y una recomendación en LinkedIn, a partir de una experiencia del CV. */
export function kitRecomendacion(cv: CV, indice = 0, ahora = Date.now()): Kit {
  const l = experiencias(cv), e = l[Math.min(indice, Math.max(0, l.length - 1))] ?? null;
  const nombre = una(cv.nombre) || "[Tu nombre]", emp = e?.empresa.trim() ? una(e.empresa) : "[empresa]", puesto = e ? bajaTodo(e.puesto) : "[puesto]", busca = cv.puesto.trim() ? bajaTodo(cv.puesto) : "[puesto que buscas]";
  const fecha = new Date(ahora).toLocaleDateString("es-DO", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Santo_Domingo" });
  const periodo = e?.desde.trim() ? (esActual(e.hasta) || !e.hasta.trim() ? ` desde ${baja(fechaLarga(e.desde))}` : ` desde ${baja(fechaLarga(e.desde))} hasta ${baja(fechaLarga(e.hasta))}`) : "";
  const tareas = e ? lineasLogros(e.logros).map(nominal).filter((x): x is string => !!x).slice(0, 3) : [];
  const hechos = e ? lineasLogros(e.logros).map(enTercera).filter((x): x is string => !!x).slice(0, 3) : [], primero = e ? lineasLogros(e.logros).map(enPasado).find(Boolean) : null;
  return {
    exp: e,
    pedirCarta: `Hola, [nombre]. ¿Cómo está? Le escribe ${nombre}, trabajamos juntos en ${emp}. Estoy buscando un puesto de ${busca} y me ayudaría mucho una carta de recomendación suya. Para no quitarle tiempo le preparé un borrador. Usted le cambia lo que quiera y, si está de acuerdo, lo firma. ¿Se lo puedo enviar?`,
    carta: [`${una(cv.ciudad) || "[Ciudad]"}, ${fecha}`, "", "A quien pueda interesar:", "", `Hago constar que ${nombre} trabajó conmigo en ${emp} como ${puesto}${periodo}. En ese tiempo fui [su supervisor directo / su gerente / su compañero de equipo].`, "",
      [tareas.length ? `Tuvo a su cargo ${y(tareas)}.` : "", hechos.length ? `${tareas.length ? "También " : "En ese puesto "}${y(hechos)}.` : "", !tareas.length && !hechos.length ? "Tuvo a su cargo [sus dos o tres tareas principales]." : ""].filter(Boolean).join(" "),
      "[Revise que lo anterior sea así y agregue un ejemplo que usted recuerde. Mientras más específico, mejor.]", "",
      `Por lo que vi en su trabajo, recomiendo su contratación para un puesto de ${busca}. Si necesitan confirmar algo, me pueden llamar.`, "", "Atentamente,", "", "[Firma]", "[Nombre y apellido]", `[Cargo] · ${emp}`, "[Teléfono y correo]"].join("\n"),
    pedirReferencia: `Hola, [nombre]. Le escribe ${nombre}. Estoy en procesos para puestos de ${busca} y me van a pedir referencias. ¿Me permite poner su nombre y su teléfono? Le aviso antes de que lo llamen y le cuento de qué empresa es.`,
    avisoReferencia: `Hola, [nombre]. Es posible que en estos días le llamen de [empresa] para preguntar por mí. El puesto es de ${busca}. Lo que más les interesa saber es [lo que pide la vacante]${primero ? `. Por si le sirve recordarlo, ahí ${primero}` : ""}. Muchas gracias por el apoyo.`,
    hoja: [`REFERENCIAS DE ${nombre.toUpperCase()}`, una([cv.telefono, cv.correo].filter((t) => t.trim()).join(" · ")), "", "1. Referencia laboral (quien fue tu jefe o supervisor)", "Nombre: [ ]", "Cargo: [ ]", `Empresa: ${emp}`, `Relación: supervisó mi trabajo como ${puesto}`, "Teléfono y correo: [ ]", "", "2. Referencia laboral (un compañero, cliente o suplidor)", "Nombre: [ ]", "Cargo y empresa: [ ]", "Relación: [ ]", "Teléfono y correo: [ ]", "", "3. Referencia personal (que no sea familia)", "Nombre: [ ]", "Ocupación: [ ]", "Hace cuánto te conoce: [ ]", "Teléfono: [ ]"].join("\n"),
    pedirLinkedIn: `Hola, [nombre]. ¿Me ayudaría con una recomendación en LinkedIn por el tiempo que trabajamos en ${emp}? Con tres o cuatro líneas basta. Si le sirve, puede contar algo de cuando ${primero ?? (tareas[0] ? `trabajé en ${tareas[0]}` : "[un proyecto que hicieron juntos]")}. Con gusto le escribo una a usted también.`,
    muestraLinkedIn: `Trabajé con ${nombre1(nombre)} en ${emp} [cuánto tiempo]. ${hechos.length ? `En ese tiempo ${y(hechos.slice(0, 2))}.` : `Tuvo a su cargo ${tareas.length ? y(tareas.slice(0, 2)) : "[sus tareas]"}.`} Lo que más recuerdo es [un ejemplo concreto]. Volvería a trabajar con ${nombre1(nombre)}, sobre todo en [tipo de proyecto o situación].`,
  };
}

// ───────── LinkedIn ─────────

const saberesDe = (cv: CV) => cv.habilidades.split(/,|\n/).map((h) => una(h)).filter((h) => h.length > 2 && h.length <= 34);
export function titularesLinkedIn(cv: CV, piden: Saber[] = []): string[] {
  const p = una(cv.puesto) || una(experiencias(cv)[0]?.puesto ?? "") || "[Tu puesto]";
  const mias = saberesDe(cv).map(sube), suyo = normalizar(`${cv.habilidades} ${cv.resumen} ${cv.cursos.map((c) => c.nombre).join(" ")}`);
  const pedidas = piden.filter((s) => s.tienes && !/horario|licencia|vehiculo|office|informes/i.test(normalizar(s.nombre))).map((s) => s.nombre.replace(/ \(.*$/, "")).filter((s) => sueltas(s).some((w) => suyo.includes(w)));
  // Sin repetir la misma idea dos veces («Redes y servidores», «Redes»).
  const h: string[] = [], usadas = new Set(sueltas(p));
  for (const x of [...pedidas, ...mias]) { const w = sueltas(x); if (w.length && w.some((k) => usadas.has(k))) continue; w.forEach((k) => usadas.add(k)); h.push(x); }
  const estudio = cv.educacion.find((e) => /licenciatura|ingenier|tecnic|maestria|bachiller|contab|psicolog|administracion/i.test(normalizar(e.titulo)));
  return [...new Set([`${p} | ${h.slice(0, 3).join(", ")}`, `${p} | ${h.slice(0, 2).join(", ")}${cv.ciudad.trim() ? ` | ${una(cv.ciudad)}` : ""}`, ...(estudio ? [`${p} | ${una(estudio.titulo.replace(/\(.*\)/, ""))} | ${h.slice(0, 2).join(", ")}`] : [])].map((t) => t.replace(/\|\s*$/, "").replace(/\|\s*\|/g, "|").trim().slice(0, 220)))];
}
export function acercaDeLinkedIn(cv: CV): string {
  const e = experiencias(cv)[0], p = una(cv.puesto) || una(e?.puesto ?? ""), logro = e ? lineasLogros(e.logros).map(enPrimera).find(Boolean) : null, h = saberesDe(cv).slice(0, 6);
  return [cv.resumen.trim() ? una(cv.resumen) : p ? `Trabajo como ${bajaTodo(p)}.` : "", e ? `${esActual(e.hasta) ? "Hoy trabajo" : "Mi experiencia más reciente fue"} como ${bajaTodo(e.puesto)}${e.empresa.trim() ? ` en ${una(e.empresa)}` : ""}${logro ? `, donde ${logro}` : ""}.` : "", h.length ? `Lo que manejo: ${h.map(baja).join(", ")}.` : "", `Busco un puesto de ${p ? bajaTodo(p) : "[puesto]"}${cv.ciudad.trim() ? ` en ${una(cv.ciudad)} o cerca` : ""}. Me puedes escribir por aquí${cv.correo.trim() ? ` o a ${una(cv.correo)}` : ""}.`].filter(Boolean).join("\n\n");
}

// ───────── Entrevista ─────────

export type PreguntaPara = Pregunta & { tuya?: string };
/** Preguntas probables para una vacante, con una pista sacada del CV de la persona. */
/** Requisitos de estudio: se preguntan por lo que estudió, no por dónde lo hizo. */
const ESTUDIO = /^(?:ser |tener |poseer |contar con )?(?:un |una )?(?:titulo|licenciad|licenciatura|ingenier[oi]|graduad|egresad|estudiante|estudios|bachiller|bachillerato|tecnico (?:en|superior|medio)|tecnica en|universitari|formacion (?:en|academica|profesional)|carrera|profesional (?:en|de|graduad)|maestria|postgrado|posgrado)/;
export function preguntasPara(x: Elegida, cv: CV, rango?: { desde: number; hasta: number } | null, ahora = Date.now()): PreguntaPara[] {
  const g = (id: string) => GENERALES.find((q) => q.id === id)!;
  const rol = rolDe({ puesto: x.job.titulo, experiencia: [] }), e = x.exp;
  const out: PreguntaPara[] = [{ ...g("g1"), tuya: `${fraseExperiencia(cv, x, ahora)} ${x.tiene[0] ? `Menciona también esto que piden y ya tienes: ${baja(sinPunto(x.tiene[0]))}.` : ""}`.trim() }];
  if (rol) out.push(...(POR_ROL[rol.id] ?? []).slice(0, 2));
  const estudio = !!x.tiene[0] && ESTUDIO.test(normalizar(x.tiene[0]));
  if (estudio) out.push({ id: "req1", p: `Pedimos ${baja(sinPunto(x.tiene[0]!))}. ¿Qué estudiaste y en qué te ha servido para trabajar?`, buscan: "Confirmar que tienes lo que piden y que sabes usarlo.", como: "Di qué estudiaste, dónde y si ya terminaste. Después cuenta una cosa que aprendiste ahí y usaste en un trabajo.", ...(cv.educacion[0]?.titulo ? { tuya: `Parte de tu ${una(cv.educacion[0].titulo)}${una(cv.educacion[0].centro ?? "") ? `, en ${una(cv.educacion[0].centro ?? "")}` : ""}.` } : {}) });
  else if (x.tiene[0]) out.push({ id: "req1", p: `Pedimos ${baja(sinPunto(x.tiene[0]))}. Cuéntame dónde lo has hecho.`, buscan: "Comprobar que lo que dice tu CV es verdad.", como: "Di la empresa, qué hacías y con qué frecuencia. Termina con un resultado o un número.", ...(e ? { tuya: `Usa tu trabajo en ${una(e.empresa) || una(e.puesto)}.` } : {}) });
  if (x.faltan[0]) out.push({ id: "falta", p: `En la vacante pedimos ${baja(sinPunto(x.faltan[0]))}. ¿Cómo estás en eso?`, buscan: "Saber si lo que falta en tu CV se puede resolver.", como: "Si lo tienes, da un ejemplo (y agrégalo a tu CV hoy mismo). Si no, dilo sin rodeos, cuenta lo más parecido que has hecho y en cuánto tiempo lo aprenderías." });
  out.push({ ...g("g7"), tuya: rango ? `Vacantes parecidas en Enlace publican entre RD$${rango.desde.toLocaleString("es-DO")} y RD$${rango.hasta.toLocaleString("es-DO")} al mes. Di un rango, no una cifra sola.` : x.job.salarioMin > 0 ? `La vacante publica ${x.job.salario}. Tu cifra debería caber ahí.` : "Busca tu puesto en el Radar salarial antes de ir." });
  const mias = [x.job.salarioMin <= 0 ? "¿Cuál es el rango de salario del puesto?" : "", "¿Cómo es un día normal en este puesto?", "¿Qué espera la empresa de esta persona en los primeros tres meses?"].filter(Boolean).slice(0, 2);
  out.push({ ...g("g10"), tuya: `Para esta vacante: ${mias.join(" ")}` });
  return out;
}

// ───────── Plan de cuatro semanas ─────────

export type Tarea = { id: string; t: string; d: string; to?: string };
export function planSemanas(cv: CV, piden: Saber[]): { semana: string; tareas: Tarea[] }[] {
  const arreglar = diagnosticarCV(cv).puntos.filter((p) => !p.ok).slice(0, 3);
  const faltan = piden.filter((s) => !s.tienes && !/horario|vehiculo/i.test(normalizar(s.nombre))).slice(0, 2);
  return [
    { semana: "Semana 1: que tu CV hable por ti", tareas: [
      ...(arreglar.length ? arreglar.map((a, i) => ({ id: `cv${i}`, t: a.texto, d: a.consejo, to: "/cv" })) : [{ id: "cv0", t: "Tu CV pasó la revisión de 10 puntos", d: "Léelo una vez en voz alta y corrige lo que no dirías así.", to: "/cv" }]),
      { id: "env1", t: "Envía las vacantes de tu primera selección", d: "Usa el mensaje de cada una y el CV ordenado para ese puesto. Con una hora basta." }] },
    { semana: "Semana 2: las referencias y el seguimiento", tareas: [
      { id: "carta", t: "Pide una carta y dos referencias", d: "Los mensajes y el borrador están en tu kit de recomendación." },
      { id: "seg", t: "Da seguimiento a lo que enviaste", d: "Cinco días hábiles después del envío, un solo mensaje. Te lo recordamos." },
      { id: "lin", t: "Actualiza tu titular y tu «Acerca de» en LinkedIn", d: "Copia los textos de tu kit y ajústalos." }] },
    { semana: "Semana 3: prepárate para que te llamen", tareas: [
      { id: "ent", t: "Practica en voz alta las preguntas de tus vacantes", d: "Grábate con el celular y escúchate una vez.", to: "/entrevista" },
      { id: "sal", t: "Decide tu rango de salario", d: "Tu mínimo, lo que buscas y lo que publica el mercado para tu puesto.", to: "/salarios" },
      ...faltan.map((s, i) => ({ id: `cur${i}`, t: `Avanza en ${s.nombre}`, d: `Lo piden ${s.n} de las ${s.de} vacantes más cercanas a tu perfil y tu CV no lo dice. Si ya lo sabes, agrégalo. Si no, mira los cursos gratis de INFOTEP.`, to: "/recursos" }))] },
    { semana: "Semana 4: mira qué funcionó", tareas: [
      { id: "rev", t: "Cuenta respuestas, no envíos", d: "Si enviaste 15 y nadie respondió, el problema suele estar en el CV o en el puesto al que apuntas. Cambia uno de los dos." },
      { id: "amp", t: "Prueba un segundo puesto", d: "Agrega en Ajustes otro nombre con el que las empresas llaman a tu trabajo. Tu próxima selección lo toma en cuenta." }] },
  ];
}

export const enlaceVacante = (job: Pick<Vacante, "id">, campana: string) => `${SITIO}/vacantes/${job.id}?utm_source=plus&utm_medium=email&utm_campaign=${campana}`;
export { parecido };
