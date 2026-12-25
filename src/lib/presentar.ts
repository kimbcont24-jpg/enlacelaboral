import type { Vacante } from "@/lib/vacantes";
import { PARTICULAR } from "@/lib/vacantes";

/**
 * Presentador de vacantes: convierte el texto corrido de una vacante (muchas veces un solo párrafo
 * del tipo «Funciones: a; b; c. Ofrece… Postular no tiene costo.») en secciones claras.
 * Solo reacomoda lo que ya dice la vacante: no inventa nada.
 */
export type Presentacion = {
  resumen: string[];
  lista: string[];
  funciones: string[];
  imprescindibles: string[];
  /** Cualidades cortas («Orden», «Trabajo en equipo»): se muestran como etiquetas, no como requisitos. */
  cualidades: string[];
  suman: string[];
  ofrece: string[];
  notas: string[];
  /** Dónde es el trabajo o dónde hay que vivir. Nunca va en «Lo que harás». */
  lugares: string[];
  salarioTexto: string;
  gestor: string;
  gratis: boolean;
};

const mayus = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const limpiar = (s: string) => mayus(s.trim().replace(/^[-•*▪●✓✔·]\s*/, "").replace(/\s*[.;,]+$/, "").trim());

/** Parte por un separador sin cortar lo que va entre paréntesis. */
function partir(texto: string, sep: RegExp): string[] {
  const out: string[] = [];
  let nivel = 0;
  let actual = "";
  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i]!;
    if (ch === "(") nivel++;
    if (ch === ")") nivel = Math.max(0, nivel - 1);
    if (nivel === 0) {
      const m = texto.slice(i).match(sep);
      if (m && m.index === 0) { out.push(actual); actual = ""; i += m[0].length - 1; continue; }
    }
    actual += ch;
  }
  out.push(actual);
  return out.map(limpiar).filter((x) => x.length > 1);
}

const RE_GERUNDIO = /^[a-záéíóúñ]+(?:ando|iendo|yendo)(?:l[aeo]s?)?\s/i;
/** Lista con «;» o, si no hay, con comas y la última «y». */
function items(texto: string): string[] {
  if (texto.includes(";")) return partir(texto, /^;\s*/);
  const partes = partir(texto, /^,(?!\d)\s*/);
  // «…, salud ocupacional y formación, cumpliendo la ley y las políticas»: el cierre acompaña a la última tarea, no es otra.
  const cierre = partes[partes.length - 1] ?? "";
  if (partes.length >= 4 && RE_GERUNDIO.test(cierre) && !partes.slice(0, -1).some((x) => RE_GERUNDIO.test(x))) {
    partes.pop();
    const ultima = partes.pop()!;
    return [...partes, `${ultima}, ${cierre.charAt(0).toLowerCase()}${cierre.slice(1)}`].filter((x) => x.length > 1);
  }
  // «a, b y c»: solo se separa la última «y», y solo si ambos lados son frases (no «elaborar y actualizar»).
  const ult = partes.pop() ?? "";
  const y = partir(ult, /^\s+y\s+(?=[a-záéíóúñ])/i);
  const ok = y.length === 2 && y.every((x) => x.split(/\s+/).length >= 2);
  return [...partes, ...(ok ? y : [limpiar(ult)])].filter((x) => x.length > 1);
}

/** Palabras con las que empieza una tarea: «Control de…», «Recepción», «Velar por…», «Despacho de…». */
const RE_TAREA = /^(?:[a-záéíóúñü]+(?:ar|er|ir|ír)(?:l[aeo]s?|se)?|[a-záéíóúñü]+(?:ar|er|ir|dr)án?|[a-záéíóúñ]+(?:ando|iendo|yendo)(?:l[aeo]s?|se)?|[a-záéíóúñü]+(?:ci[oó]n|si[oó]n|xi[oó]n|miento|aje)|control(?:es)?|registros?|manejo|apoyo|despachos?|seguimientos?|cobros?|ventas?|entregas?|cargas?|descargas?|limpieza|archivo|cuadres?|conteos?|compras?|soporte|asistencia|an[aá]lisis|dise[nñ]o|desarrollo|elaborar|cumplimiento|reportes?|empaque|corte|montaje|cierres?|aperturas?|b[uú]squeda|captura|cuidado|uso|toma|trabajos?|servicio|llenado|revisi[oó]n|pagos?|c[aá]lculos?|visitas?|llamadas?|traslados?|env[ií]os?|recibo|resguardo|monitoreo|rese[nñ]as?|pruebas?|cambios?|ajustes?|arqueos?|inventarios?|preparado|surtido|etiquetado|pesado|lavado|planchado|doblado)$/i;
/** Terminan como un verbo, pero no lo son («lugar», «personal en taller», «mujer»…). */
const RE_NO_TAREA = /^(?:lugar|taller|celular|bar|hogar|militar|similar|titular|escolar|familiar|regular|particular|auxiliar|mujer|poder|deber|ayer|cualquier|primer|tercer|interior|bienestar|azúcar|dólar|líder|máster|computaci[oó]n|informaci[oó]n|poblaci[oó]n|regi[oó]n|estaci[oó]n|habitaci[oó]n|secci[oó]n|pasi[oó]n|televisi[oó]n|construcci[oó]n|documentaci[oó]n|equipaje|personaje|lenguaje|porcentaje)$/i;
const cabeza = (s: string) => (s.match(/^[a-záéíóúñü]+/i)?.[0] ?? "");
const esTarea = (s: string) => { const c = cabeza(s); return RE_TAREA.test(c) && !RE_NO_TAREA.test(c); };

/**
 * Tareas separadas por comas, sin partir una tarea en pedazos (25 dic 2026).
 * «recepción, verificación y organización del inventario» es UNA tarea; «despacho de herramientas, materias primas
 * y consumibles» también. Un pedazo empieza tarea nueva si arranca con una acción o si la anterior ya cerró con «y».
 * No cambia palabras: solo decide dónde se corta. Si la lista no viene escrita como acciones, se usa el corte normal.
 */
export function tareas(texto: string): string[] {
  if (texto.includes(";")) return items(texto);
  const crudas = partir(texto, /^,(?!\d)\s*/);
  if (crudas.length < 3) return items(texto);
  const pedazos = crudas.map((x) => ({ y: /^[ye]\s+/i.test(x), t: x.replace(/^[ye]\s+/i, "") }));
  if (pedazos.filter((x) => esTarea(x.t)).length < pedazos.length / 2) return items(texto).map((x) => mayus(x.replace(/^y\s+/i, "")));
  // Al unir, la letra vuelve a como venía en el texto («Facebook» y «TikTok» conservan su mayúscula).
  const minus = (x: string) => { const m = x.charAt(0).toLowerCase() + x.slice(1); return texto.includes(m) ? m : x; };
  const out: string[] = [];
  let sola = false; // la anterior es solo la acción («Recepción»): le falta su complemento
  let cerrada = false; // la anterior ya terminó su enumeración («materias primas y consumibles»)
  for (const { y, t } of pedazos) {
    const accion = esTarea(t);
    // «…, cumpliendo las normas»: acompaña a la tarea anterior.
    const cierre = RE_GERUNDIO.test(t) && !RE_GERUNDIO.test(out[out.length - 1] ?? "");
    const une: boolean = out.length > 0 && (sola || cierre || (!accion && (!cerrada || y || /^(?:el|la|los|las|su|sus|al|del?|en|con|para|por|as[ií] como|entre otr[ao]s|etc)\b/i.test(t))));
    if (une) out[out.length - 1] += `${y && !sola ? " y " : ", "}${minus(t)}`;
    else out.push(t);
    sola = (accion || (une && sola)) && !/\s/.test(t);
    cerrada = /\s[ye]\s/i.test(une ? t : t.replace(/^\S+\s+[ye]\s+/i, "")) || (une && y);
  }
  // «…, atender clientes y mantener el orden»: la última «y» separa solo si lo que sigue es otra acción completa.
  const ult = out.pop()!;
  const m = partir(ult, /^\s+y\s+(?=[a-záéíóúñ])/i);
  const ok = m.length === 2 && m.every((x) => esTarea(x) && !/^\S+(?:, \S+)*$/.test(x));
  return [...out, ...(ok ? m : [ult])].map((x) => mayus(x.trim())).filter((x) => x.length > 1);
}

/**
 * Parte la tarea en [acción, resto] para resaltar solo la acción: «Despacho» + « de herramientas…».
 * Quien no lee completo entiende el puesto con las palabras en negrita. Sin acción clara no se resalta nada.
 */
export function accionYResto(t: string): [string, string] {
  if (!esTarea(t)) return ["", t];
  // Solo se suman las acciones seguidas («Recepción, verificación y organización»), no el complemento.
  let fin = cabeza(t).length;
  for (;;) {
    const m = t.slice(fin).match(/^(?:, | y | e )([a-záéíóúñü]+)/i);
    if (!m || !esTarea(m[1]!)) break;
    fin += m[0].length;
  }
  return [t.slice(0, fin), t.slice(fin)];
}

/** Abreviaturas cuyo punto NO termina la oración: «Av. Luperón esq. Clara Pardo», «Ing. Mena», «EE. UU.», «RR. HH.». */
const RE_ABREVIATURA = /(?:^|[\s(«"¿¡/,:])(?:av|avda?|ave|esq|ens|urb|res|resid|edif|apto|apt|ctra|carr|aut|prol|km|kms|núm|nro|tel|tels|ext|cel|col|sect|prov|sto|sta|st|dr|dra|dres|lic|licd[oa]|ing|arq|sr|sra|srta|prof|mons|gral|cnel|ee|rr|aprox)\.$/i;
/** Inicial de un nombre: «Juan A. Pérez», «C. Horacio Blanco». No cuenta «Alma Rosa I.» ni «Categoría B.» */
const RE_INICIAL = /(?:^|[,:(]\s*|(?:^|\s)(?!(?:categor[ií]a|tipo|clase|licencia|nivel|grupo|plan|vitamina)\s)[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+\s+)(?![IVX]\.)[A-ZÑ]\.$/;
const RE_INICIAL_EXCEPTO = /(?:categor[ií]a|tipo|clase|licencia|nivel|grupo|plan|vitamina)\s+[A-Z]\.$/i;
/** Si lo que sigue abre otro tema («Salario…», «Enviar…», «Ubicación:»), sí es una oración nueva. */
const RE_TEMA_NUEVO = /^(?:(?:ubicaci[oó]n|direcci[oó]n|fecha|contacto|perfil|puesto|salario|sueldo|horario|requisitos?|funciones|beneficios|ofrecen?|ofrecemos|se ofrece|env[ií]a(?:r)?|vacante|jornada|contrato|modalidad|experiencia|postular|aplicar?|disponibilidad|debe|piden?|incluye|entrevistas?)(?![a-záéíóúñ]))/i;

/** Vuelve a pegar los pedazos que quedaron cortados en el punto de una abreviatura. */
export function unirAbreviaturas(partes: string[]): string[] {
  const out: string[] = [];
  for (const x of partes) {
    const prev = out[out.length - 1];
    const abierta = prev !== undefined && (RE_ABREVIATURA.test(prev) || (RE_INICIAL.test(prev) && !RE_INICIAL_EXCEPTO.test(prev)));
    if (abierta && !RE_TEMA_NUEVO.test(x)) out[out.length - 1] = `${prev} ${x}`;
    else out.push(x);
  }
  return out;
}

function oraciones(texto: string): string[] {
  return unirAbreviaturas(texto.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡"«(])/).map((s) => s.trim()).filter(Boolean));
}

const RE_GESTOR = /^vacante gestionada por\s+([^.]+?)(?:\s+para\s+(.+?))?\.?$/i;
const RE_GRATIS = /(postular|aplicar|el proceso)[^.]*(no tiene costo|es gratis|gratuit)|no (te )?cobramos/i;
const RE_FUNC = /^(funciones|responsabilidades|tareas|lo que har[aá]s|actividades)\s*(principales)?\s*:\s*(.*)$/i;
const RE_SUMA = /^(suma|suman|deseable|valoramos|es un plus|plus|se valora)\s*:\s*(.*)$/i;
const RE_OFRECE = /^(te ofrecemos|ofrecemos|se ofrece|ofrecen|ofrece|beneficios)\s*:?\s*(.*)$/i;
const RE_SALARIO = /^salario(\s+publicado[^:]*)?\s*:\s*(.*)$/i;
/** Oraciones de lugar: dónde es el trabajo o dónde hay que vivir (no son funciones ni requisitos sueltos). */
const RE_LUGAR_INICIO = /^(ubicaci[oó]n(es)?|lugar(es)?( de trabajo)?|zonas?|[aá]reas? de trabajo|provincias?|sucursal(es)?|localidad(es)?|sede)\b/i;
const RE_RESIDIR = /\b(resid(ir|a|an|encia|entes?)|vivir|viva[ns]?)\s+(en|cerca|por|de|próximo|en las|en los|en zonas?)\b|\bresidir\b/i;
/** «Dirección: Av. …», «Dirección según el flyer: …» o una dirección suelta («Av. Luperón esq. Clara Pardo, San Gerónimo.»). */
const RE_DIRECCION = /^(?:direcci[oó]n(?:\s+(?:seg[uú]n|del?|exacta|f[ií]sica)[^:]{0,25})?\s*:|local\s*:\s*(?:av|c|calle|ctra)\b|(?:av|ave|avda|avenida|calle|ctra|carretera|c\/)[.\s][^:;]{4,110}$)/i;
export function esLugar(s: string): boolean {
  const t = s.trim();
  if (!t || t.length > 260) return false;
  if (RE_LUGAR_INICIO.test(t) || RE_DIRECCION.test(t)) return true;
  return RE_RESIDIR.test(t) && !/\b(busca|contrata|solicita|necesita un|requiere un)\b/i.test(t);
}
const RE_NOTA = /^(horario|ubicaci[oó]n|lugar|jornada|disponibilidad|nota|importante)\b/i;

type Cubo = "funciones" | "suman" | "ofrece" | "requisitos" | "lista";
function cuboDe(titulo: string): Cubo {
  const t = titulo.toLowerCase();
  if (/funci|responsab|tarea|actividad|har[aá]s/.test(t)) return "funciones";
  if (/requisit|perfil|requer|buscamos|necesitas/.test(t)) return "requisitos";
  if (/benefic|ofrec/.test(t)) return "ofrece";
  if (/deseable|suma|plus|valora/.test(t)) return "suman";
  return "lista";
}

const RE_DESEABLE = /^(deseable(mente)?|preferible(mente)?|valorable|se valoran?|plus|suma|es un plus)\b[:\s]*/i;

const ENTIDADES: Record<string, string> = { aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú", Ntilde: "Ñ", uuml: "ü", amp: "&", quot: '"', nbsp: " ", iquest: "¿", iexcl: "¡" };
const entidades = (t: string) => t.replace(/&#0*149;/g, "•").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&([a-zA-Z]+);/g, (m, n) => ENTIDADES[n] ?? m);
/** Viñetas que el lector de imágenes confunde con una «e» o una «Q». */
const sinVinetaFalsa = (t: string) => t.replace(/^(?:e|Q|o|°|»)\s+(?=[A-ZÁÉÍÓÚÑ¿¡])/, "");
const CABECERAS = "funciones|responsabilidades|requisitos|requerimientos|perfil|ofrecemos|beneficios|te ofrecemos|deseable|competencias";
const PREPOSICION_FINAL = /\s(de|del|la|las|el|los|y|en|a|con|para|por|según|o)$/i;

/** Limpia el texto que llega del robot o de un flyer: entidades, líneas cortadas, viñetas en línea y la coletilla del portal. */
function normalizar(texto: string): string {
  let t = entidades(texto || "").replace(/\r/g, "");
  // La coletilla del recolector («Publicada por la empresa en el portal X…») ya se muestra en «Fuente».
  t = t.replace(/\s*-?Requerimientos-[\s\S]*$/i, "").replace(/\s*Publicada (?:el \d{4}-\d{2}-\d{2}\s*)?(?:por la empresa )?(?:en el portal|el \d)[\s\S]*$/i, "");
  // «Funciones: - a. - b. Requisitos: - c» → líneas.
  t = t.replace(new RegExp(`\\s*\\b(${CABECERAS})\\s*:\\s*(?=-\\s)`, "gi"), (_, c: string) => `\n${mayus(c)}:\n`);
  if ((t.match(/\s-\s*[A-ZÁÉÍÓÚÑ¿¡]/g) ?? []).length >= 3) t = t.replace(/\s+-\s*(?=[A-ZÁÉÍÓÚÑ¿¡])/g, "\n- ");
  // Líneas cortadas a la mitad (PDF o imagen): se vuelven a unir.
  const lineas = t.split("\n");
  const out: string[] = [];
  for (const raw of lineas) {
    const l = sinVinetaFalsa(raw.trim());
    const prev = out[out.length - 1];
    if (prev !== undefined && l && prev.trim() && (!/[.:;!?]$/.test(prev.trim()) || RE_ABREVIATURA.test(prev.trim())) && !/^(?:[-•*▪●✓✔·]|\d+[.)])\s/.test(l) && (/^[a-záéíóúñ(]/.test(l) || PREPOSICION_FINAL.test(prev.trim()) || (RE_ABREVIATURA.test(prev.trim()) && !RE_TEMA_NUEVO.test(l)))) {
      out[out.length - 1] = `${prev.trim()} ${l}`;
    } else out.push(l);
  }
  return out.join("\n");
}

/** Une requisitos que el lector partió en dos («…según normas de la» + «DGII»). */
function unirPartidos(reqs: string[]): string[] {
  const out: string[] = [];
  for (const raw of reqs) {
    const r = sinVinetaFalsa(entidades(raw).trim()).replace(/^\d+[.)]\s+/, "").replace(/^[-•*▪●·]\s*/, "");
    if (!r) continue;
    const prev = out[out.length - 1];
    if (prev && !/[.:;!?]$/.test(prev) && (/^[a-záéíóúñ(]/.test(r) || PREPOSICION_FINAL.test(prev))) out[out.length - 1] = `${prev} ${r}`;
    else out.push(r);
  }
  return out;
}

const RE_REQ_DURO = /^(educaci|bachiller|licenci|t[eé]cnic|grado|estudiante|experiencia|m[ií]nimo|manejo|dominio|conocimiento|disponibilidad|ingl[eé]s|residir|residente|veh[ií]culo|carro|motor|excel|office|word)/i;
const BASURA = /^(condiciones laborales|informaci[oó]n no disponible|modalidad|trabajo presencial|empresa verificada|publicado|publicada|requisitos|beneficios|c[oó]mo aplicar\b.*)$/i;

export function presentar(job: Pick<Vacante, "descripcion" | "requisitos" | "salarioMin">): Presentacion {
  const p: Presentacion = { resumen: [], lista: [], funciones: [], imprescindibles: [], cualidades: [], suman: [], ofrece: [], notas: [], lugares: [], salarioTexto: "", gestor: "", gratis: false };
  const extraReq: string[] = [];
  let cubo: Cubo | null = null;

  const oracion = (o: string) => {
    let s = o.trim();
    if (!s) return;
    let m: RegExpMatchArray | null;
    if ((m = s.match(RE_GESTOR))) { p.gestor = m[1]!.trim(); if (m[2]) p.resumen.push(mayus(`Para ${m[2].trim().replace(/\.$/, "")}.`)); return; }
    if (RE_GRATIS.test(s)) { p.gratis = true; return; }
    if ((m = s.match(RE_FUNC))) { p.funciones.push(...tareas(m[3]!)); return; }
    if ((m = s.match(RE_SUMA))) { p.suman.push(...items(m[2]!)); return; }
    if ((m = s.match(RE_SALARIO))) { if (job.salarioMin <= 0) p.salarioTexto = limpiar(m[2]!); return; }
    // «Ubicación por confirmar» suele venir pegada al final de otra oración.
    if (/ubicaci[oó]n por confirmar/i.test(s)) {
      const lugar = s.match(/ubicaci[oó]n por confirmar\s*(\(([^)]+)\))?/i);
      p.notas.push(lugar?.[2] ? `La dirección exacta se confirma en el proceso (${lugar[2]}).` : "La dirección exacta se confirma en el proceso.");
      s = s.replace(/ubicaci[oó]n por confirmar\s*(\([^)]*\))?\.?/i, "").trim();
      if (!s) return;
    }
    if (esLugar(s)) { p.lugares.push(mayus(s.replace(/\.$/, "")) + "."); return; }
    if ((m = s.match(RE_OFRECE)) && m[2]) { p.ofrece.push(...items(m[2])); return; }
    if (/^(ofrece|se ofrece)/i.test(s) || (/beneficios de ley|salario competitivo/i.test(s) && s.length < 160 && !/busca|contrata|solicita/i.test(s))) {
      p.ofrece.push(...items(s.replace(/^(ofrecemos|se ofrece|ofrece)\s*/i, "")));
      return;
    }
    if (RE_NOTA.test(s) && s.length < 160) { p.notas.push(mayus(s.replace(/\.$/, "")) + "."); return; }
    p.resumen.push(s);
  };

  for (const raw of normalizar(job.descripcion).split(/\n/)) {
    const l = raw.trim();
    if (!l) continue;
    const vineta = l.match(/^(?:[-•*▪●✓✔·]|\d+[.)])\s+(.*)$/);
    const titulo = l.match(/^([^:.]{3,40}):\s*$/);
    if (titulo) { cubo = cuboDe(titulo[1]!); continue; }
    if (vineta) {
      const x = limpiar(vineta[1]!);
      const c = cubo ?? "lista";
      if (c === "requisitos") extraReq.push(x);
      else if (c === "lista") p.lista.push(x);
      else p[c].push(x);
      continue;
    }
    cubo = null;
    oraciones(l).forEach(oracion);
  }

  const vistos = new Set<string>();
  const clave = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
  let cuboReq: Cubo | "nota" | null = null;
  for (const r0 of unirPartidos([...job.requisitos, ...extraReq])) {
    const r = r0.replace(/[\s.;,]+$/, "").trim();
    const cab = r.match(/^([^:]{3,40}):$/);
    if (cab) { cuboReq = cuboDe(cab[1]!); continue; }
    if (BASURA.test(r) || r.length < 3) continue;
    const k = clave(r);
    if (!k || vistos.has(k)) continue;
    vistos.add(k);
    if (/^nota\s*:/i.test(r)) { p.notas.push(mayus(r.replace(/^nota\s*:\s*/i, "")) + "."); continue; }
    if (cuboReq === "ofrece") { p.ofrece.push(limpiar(r)); continue; }
    if (esLugar(r)) { p.lugares.push(mayus(r) + "."); continue; }
    if (cuboReq === "funciones") { p.funciones.push(limpiar(r)); continue; }
    if (RE_DESEABLE.test(r) || /^se valora/i.test(r)) p.suman.push(limpiar(r.replace(RE_DESEABLE, "").replace(/^se valoran?\s*/i, "")));
    else if (r.split(/\s+/).length <= 3 && !/\d/.test(r) && !/[,(]/.test(r) && !RE_REQ_DURO.test(r)) p.cualidades.push(mayus(r));
    else p.imprescindibles.push(mayus(r));
  }
  // Si casi todo son cualidades, se dejan como requisitos para que la lista no quede vacía.
  if (!p.imprescindibles.length && p.cualidades.length) { p.imprescindibles = p.cualidades; p.cualidades = []; }
  p.funciones = [...new Set(p.funciones)];
  // «Puesto para X: tarea a, tarea b, tarea c…» → una idea corta + la lista de tareas.
  if (!p.funciones.length) {
    for (let i = 0; i < p.resumen.length; i++) {
      const m = p.resumen[i]!.match(/^([^:]{15,}?):\s+(.+)$/);
      if (!m || esLugar(p.resumen[i]!)) continue;
      // Una fecha, una hora o una dirección con comas no es una lista de tareas («Feria…: jueves 12, de 10:00 a. m., en Av. Barceló»).
      if (/\d\s*[ap]\.?\s?m\b|\b20\d\d\b|\bave?\.\s|\bkm\.?\s?\d/i.test(m[2]!)) continue;
      const texto = m[2]!.replace(/\.$/, "");
      if (items(texto).length < 3) continue;
      const lista = tareas(texto);
      p.resumen[i] = `${m[1]!.trim()}.`;
      p.funciones = lista;
      break;
    }
  }
  const RE_COMO = /^(o\s+)?(ven|env[ií]a|escr[ií]be|llama|aplica|post[uú]late|presenta|pasa por|acude|dir[ií]gete)\b/i;
  p.notas.push(...p.ofrece.filter((x) => RE_COMO.test(x)).map((x) => mayus(x.replace(/^o\s+/i, "")) + "."));
  p.ofrece = [...new Set(p.ofrece.filter((x) => !RE_COMO.test(x)))];
  p.suman = [...new Set(p.suman)];
  // Lugares sin repetir (la misma idea puede venir en la descripción y en los requisitos).
  const vl = new Set<string>();
  p.lugares = p.lugares.filter((x) => { const k = clave(x); if (vl.has(k)) return false; vl.add(k); return true; });
  return p;
}

/** Nombre de la empresa para mostrar (las confidenciales se dicen claro). */
/** Quien publica es una familia o persona, no una empresa (Enlace Directo). «Familia (confidencial)», «Hogar particular (confidencial)», «Casa de familia»… */
export const NOMBRE_PARTICULAR = "Hogar particular";
export const esParticular = (empresa: string) => !!empresa && PARTICULAR.test(empresa);

export function nombreEmpresa(empresa: string): string {
  if (esParticular(empresa)) return NOMBRE_PARTICULAR;
  if (!empresa || empresa === "Empresa no indicada" || /^(…|\.\.\.)|confidencial/i.test(empresa)) {
    // Si la publicó una consultora, se dice cuál: «Empresa confidencial · vía Macros Consulting».
    const via = empresa?.match(/\(\s*v[ií]a\s+([^)]+?)\s*\)/i);
    return via ? `Empresa confidencial · vía ${via[1]}` : "Empresa confidencial";
  }
  return empresa;
}
export const empresaOculta = (empresa: string) => { const n = nombreEmpresa(empresa); return n.startsWith("Empresa confidencial") || n === NOMBRE_PARTICULAR; };

/** Primera idea de la vacante, para tarjetas y la portada de la página. */
export function lema(job: Pick<Vacante, "descripcion" | "requisitos" | "salarioMin">, max = 180): string {
  const r = presentar(job).resumen.find((s) => !/^para /i.test(s)) ?? "";
  if (r.length <= max) return r;
  const corte = r.slice(0, max);
  return corte.slice(0, corte.lastIndexOf(" ")).replace(/[,;:]$/, "") + "…";
}

export type TipoBeneficio = "dinero" | "ley" | "bono" | "formacion" | "crecimiento" | "transporte" | "comida" | "horario" | "otro";
export function tipoBeneficio(b: string): TipoBeneficio {
  const t = b.toLowerCase();
  if (/salari|sueldo|comisi|incentiv/.test(t)) return "dinero";
  if (/ley|ars|afp|seguro|tss|prestaci/.test(t)) return "ley";
  if (/regal|bono|bonific|propina/.test(t)) return "bono";
  if (/capacit|formaci|entrenamiento|aprendiz|curso/.test(t)) return "formacion";
  if (/desarroll|crecimiento|estabil|carrera|ascen/.test(t)) return "crecimiento";
  if (/transport|ruta|combustible|veh[ií]culo/.test(t)) return "transporte";
  if (/comida|almuerzo|aliment|comedor|dormida/.test(t)) return "comida";
  if (/horario|flexib|remoto|casa|libre/.test(t)) return "horario";
  return "otro";
}

/** Párrafos cortos para leer cómodo: si un párrafo es muy largo, se parte en oraciones agrupadas. */
export function parrafos(textos: string[]): string[] {
  const out: string[] = [];
  for (const t of textos) {
    if (t.length < 320) { out.push(t); continue; }
    const os = oraciones(t);
    let actual = "";
    for (const o of os) { if ((actual + " " + o).length > 260 && actual) { out.push(actual.trim()); actual = o; } else actual += " " + o; }
    if (actual.trim()) out.push(actual.trim());
  }
  return out;
}
