import { areaPorTitulo } from "@/lib/clasificacion";
export type Borrador = {
  /** Vacante confidencial: lo único que se muestra de la empresa (ver src/lib/confidencial.ts). */
  confidencial?: { sector: string; tamano: string; verificada?: boolean };
  redes?: boolean;
  compromisos?: string[];
  imagen?: string;
  titulo: string;
  empresa: string;
  provincia: string;
  modalidad: string;
  tipo: string;
  experiencia: string;
  area: string;
  salarioMin: string;
  salarioMax: string;
  descripcion: string;
  requisitos: string;
  aplicar: string;
  fuente: string;
  fuenteUrl: string;
};

export const borradorVacio: Borrador = {
  titulo: "",
  empresa: "",
  provincia: "Distrito Nacional",
  modalidad: "Presencial",
  tipo: "Tiempo completo",
  experiencia: "No indica",
  area: "Administración",
  salarioMin: "",
  salarioMax: "",
  descripcion: "",
  requisitos: "",
  aplicar: "",
  fuente: "",
  fuenteUrl: "",
};

/** Lo que el lector entiende de un anuncio, con aviso de qué tan seguro está de cada dato. */
export type Lectura = {
  b: Borrador;
  /** Campos que el lector adivinó o dejó por defecto: conviene mirarlos en la imagen. */
  dudas: (keyof Borrador)[];
  /** Mensajes para quien revisa. */
  avisos: string[];
  /** Si el anuncio trae varios puestos, un borrador por cada uno. */
  varias: Borrador[];
};

const EMOJI = /[\p{Extended_Pictographic}️‍⃣]/gu;
const VINETA = /^([-•*✓✔▪●◦➢→>»►★☆]|\d{1,2}[.)-](?!\d))\s*/;
const RUIDO = /s[ií]gue(nos)?\b|comp[aá]rte(lo)?\b|comparte con|dale (like|me gusta)|link en (la )?bio|etiqueta a|menciona a|m[aá]s vacantes en|visita nuestr|dale follow|activa las notificaciones|^@\w+$|^(asunto|subject|de|from|para|to|fecha|date|cc|enviado|sent|reenviado)\s*:|mensaje reenviado|forwarded message|^(reenviado|forwarded)\b|^\W*(ver m[aá]s|leer m[aá]s|see more)\W*$|^\d+\s*(me gusta|likes?|comentarios?)\b/i;

/** Frases de portada que no son el puesto. */
const PORTADA = /^(?:(?:nueva[s]?|importante|urgente|atenci[oó]n|aviso|oportunidad(?:es)?(?: laboral(?:es)?| de empleo)?|oferta(?:s)? (?:de empleo|laboral(?:es)?)|vacante(?:s)?(?: disponible(?:s)?| abiertas?)?|empleo(?:s)?(?: disponible(?:s)?)?|(?:te )?estamos (?:contratando|reclutando|buscando(?:te)?|en (?:la )?b[uú]squeda)|posici[oó]n(?:es)?|plazas?|convocatoria|talento|contratando|reclutando|se (?:busca|solicita|necesita|requiere)(?: personal)?|buscamos(?: personal)?|necesitamos(?: personal)?|solicitamos(?: personal)?|[uú]nete(?: a nuestro equipo)?|[uú]nete|forma parte de nuestro equipo|hiring|we are hiring|job opening|trabaja con nosotros|[¡!]+|y|de|en|la|el|nuestro|equipo|ya|hoy|abierta|abiertas|disponible|disponibles|laboral|laborales|personal|nueva|para)[\s!¡:.,\-–—|]*)+$/i;

const MINUS = new Set(["de", "del", "la", "las", "el", "los", "en", "y", "e", "o", "u", "a", "con", "para", "por", "al", "un", "una", "sin", "su"]);
const SIGLAS = new Set(["rrhh", "it", "ti", "srl", "sa", "ceo", "cfo", "hr", "ux", "ui", "qa", "erp", "crm", "sap", "pos", "rd", "bpo", "tss", "cv", "usa", "eeuu", "ee.uu."]);

/** «CAJERO(A)» o «cajero» → «Cajero(a)». Si ya viene bien escrito, no lo toca. */
export function aTitulo(s: string): string {
  const t = s.trim();
  if (!t) return t;
  if (t !== t.toUpperCase() && t !== t.toLowerCase()) return t;
  let primero = true;
  return t
    .toLowerCase()
    .split(/(\s+|-|\/)/)
    .map((w) => {
      if (!w || /^(\s+|-|\/)$/.test(w)) return w;
      const limpia = w.replace(/[().,:]/g, "");
      if (SIGLAS.has(limpia)) { primero = false; return w.toUpperCase(); }
      if (!primero && MINUS.has(limpia)) return w;
      primero = false;
      return w.replace(/^([("]*)(\p{L})/u, (_m, a: string, l: string) => a + l.toUpperCase());
    })
    .join("");
}

type Sec = "req" | "fun" | "ben" | "hor" | "apl" | "des" | "otro";
const SECCIONES: [Sec, RegExp][] = [
  ["des", /^(objetivo(?: general)?|prop[oó]sito|misi[oó]n del (?:puesto|cargo))\b/i],
  ["req", /^(requisitos?(?: indispensables?)?|requerimientos|especificaciones|requisitos del puesto|perfil(?: del candidato)?|qu[eé] buscamos|valoramos|deseables?|necesitamos|debes (?:tener|cumplir)|indispensable|se requiere|competencias|condiciones)\b/i],
  ["fun", /^(funciones|responsabilidades|tareas|actividades|qu[eé] har[aá]s|descripci[oó]n del puesto|descripci[oó]n|sobre el puesto|principales funciones)\b/i],
  ["ben", /^(beneficios|ofrecemos|te ofrecemos|qu[eé] ofrecemos|ventajas|incluye|prestaciones|compensaci[oó]n)\b/i],
  ["hor", /^(horario|jornada|turno)\b/i],
  ["apl", /^(interesados|c[oó]mo aplicar|enviar|env[ií]a|aplica|aplicar|contacto|post[uú]late|postularse|m[aá]s informaci[oó]n|informaci[oó]n|presentarse|acudir|llamar|escribir|escr[ií]benos|cont[aá]ctanos)\b/i],
  ["otro", /^(salario|sueldo|remuneraci[oó]n|ubicaci[oó]n|lugar|zona|direcci[oó]n|localidad|empresa|compa[ñn][ií]a|puesto|cargo|vacante|posici[oó]n|plaza|modalidad|tipo de (?:contrato|empleo)|contrato|experiencia|nivel|fecha)\b/i],
];

const aNumero = (s: string) => {
  const limpio = s.trim().replace(/[.,]\d{1,2}$/, "").replace(/[^\d]/g, "");
  const n = Number(limpio);
  return Number.isFinite(n) && n > 0 ? String(n) : "";
};

/** Convierte «22,000», «22.000», «22 mil», «28K», «RD$ 22,000.00» en 22000. */
function valor(tok: string): number {
  const t = tok.trim().toLowerCase();
  const k = t.match(/^(\d{1,3}(?:[.,]\d)?)\s?(k|mil)$/);
  if (k) return Math.round(parseFloat((k[1] ?? "0").replace(",", ".")) * 1000);
  const n = Number(aNumero(t));
  return n;
}

const lugares: [RegExp, string][] = [
  [/punta cana|b[aá]varo|hig[uü]ey|la altagracia|cap cana|uvero alto|verón|veron/i, "La Altagracia (Punta Cana)"],
  [/distrito nacional|piantini|naco\b|gazcue|gasc[uú]e|bella vista|evaristo morales|serrall[eé]s|zona colonial|mirador (sur|norte)|los prados|ensanche (naco|ozama|quisqueya|la fe|julieta|paraiso|paraíso)|la esperilla|cristo rey|villa mella|\bD\.?N\.?\b/i, "Distrito Nacional"],
  [/santo domingo (este|norte|oeste)|\bSDE\b|\bSDN\b|\bSDO\b|boca chica|los alcarrizos|pedro brand|guerra\b|ciudad juan bosch|los mina|invivienda|autopista las am[eé]ricas|herrera|villa mella/i, "Santo Domingo"],
  [/santiago/i, "Santiago"],
  [/la romana/i, "La Romana"],
  [/puerto plata|sos[uú]a|cabarete|imbert|luper[oó]n/i, "Puerto Plata"],
  [/san crist[oó]bal|haina|nigua|bajos de haina|villa altagracia/i, "San Cristóbal"],
  [/san pedro de macor[ií]s|san pedro|juan dolio/i, "San Pedro de Macorís"],
  [/san francisco de macor|duarte|san francisco/i, "Duarte (San Francisco)"],
  [/la vega|jarabacoa|constanza/i, "La Vega"],
  [/espaillat|\bmoca\b/i, "Espaillat (Moca)"],
  [/monse[ñn]or nouel|bonao/i, "Monseñor Nouel (Bonao)"],
  [/peravia|ban[ií]\b/i, "Peravia (Baní)"],
  [/s[aá]nchez ram[ií]rez|cot[uú][ií]/i, "Sánchez Ramírez (Cotuí)"],
  [/saman[aá]|las terrenas|las galeras/i, "Samaná"],
  [/mar[ií]a trinidad s[aá]nchez|nagua|cabrera|r[ií]o san juan/i, "María Trinidad Sánchez (Nagua)"],
  [/hermanas mirabal|salcedo|tenares/i, "Hermanas Mirabal (Salcedo)"],
  [/valverde|\bmao\b/i, "Valverde (Mao)"],
  [/monte ?cristi/i, "Monte Cristi"],
  [/dajab[oó]n/i, "Dajabón"],
  [/santiago rodr[ií]guez|sabaneta/i, "Santiago Rodríguez"],
  [/\bazua\b/i, "Azua"],
  [/san juan de la maguana|\bsan juan\b/i, "San Juan"],
  [/barahona/i, "Barahona"],
  [/bahoruco|baoruco|neiba|neyba/i, "Bahoruco (Neiba)"],
  [/jiman[ií]|independencia/i, "Independencia (Jimaní)"],
  [/pedernales/i, "Pedernales"],
  [/el[ií]as pi[ñn]a|comendador/i, "Elías Piña"],
  [/ocoa/i, "San José de Ocoa"],
  [/monte plata|bayaguana|yamas[aá]/i, "Monte Plata"],
  [/hato mayor/i, "Hato Mayor"],
  [/el seibo|seybo|miches/i, "El Seibo"],
  [/santo domingo/i, "Santo Domingo"],
  [/remoto|teletrabajo|desde casa|home office|trabajo en casa/i, "Remoto desde RD"],
];

/** Lugares reales que el sitio todavía no tiene como provincia: se avisa para que elijan a mano. */
const OTROS_LUGARES = /\b(la vega|moca|bonao|monse[ñn]or nouel|ban[ií]|peravia|san juan|barahona|azua|monte ?cristi|saman[aá]|nagua|cot[uú]i|sanchez ram[ií]rez|monte plata|hato mayor|el seibo|dajab[oó]n|mao\b|valverde|jarabacoa|constanza|ocoa|pedernales|independencia|neiba|bahoruco|hermanas mirabal|salcedo|tenares|santiago rodr[ií]guez|puerto plata|higuey)\b/i;


const POSICION = /\b(cajer[oa]s?|vendedor(?:a|es|as)?|auxiliar(?:es)?|asistente(?:s)?|analista(?:s)?|gerente(?:s)?|supervisor(?:a|es|as)?|encargad[oa]s?|coordinador(?:a|es|as)?|operari[oa]s?|t[eé]cnic[oa]s?|mec[aá]nic[oa]s?|electricista(?:s)?|chofer(?:es)?|conductor(?:a|es|as)?|mensajer[oa]s?|repartidor(?:a|es|as)?|recepcionista(?:s)?|secretari[oa]s?|contador(?:a|es|as)?|enfermer[oa]s?|m[eé]dic[oa]s?|doctor(?:a|es|as)?|odont[oó]log[oa]s?|cociner[oa]s?|chef|mesero(?:a|s|as)?|camarer[oa]s?|bartender(?:s)?|barista(?:s)?|guardi[aá]n(?:es)?|vigilante(?:s)?|almacenista(?:s)?|despachador(?:a|es|as)?|promotor(?:a|es|as)?|agente(?:s)?|ejecutiv[oa]s?|representante(?:s)?|desarrollador(?:a|es|as)?|programador(?:a|es|as)?|dise[ñn]ador(?:a|es|as)?|abogad[oa]s?|ingenier[oa]s?|arquitect[oa]s?|maestr[oa]s?|profesor(?:a|es|as)?|docente(?:s)?|conserje(?:s)?|ayudante(?:s)?|obrer[oa]s?|alba[ñn]il(?:es)?|plomer[oa]s?|pintor(?:a|es|as)?|soldador(?:a|es)?|carpintero(?:s)?|costurer[oa]s?|panader[oa]s?|barber[oa]s?|estilista(?:s)?|manicurista(?:s)?|cobrador(?:a|es|as)?|digitador(?:a|es|as)?|archivista(?:s)?|mercaderista(?:s)?|director(?:a|es|as)?|jef[ea]s?|pasante(?:s)?|practicante(?:s)?|instructor(?:a|es|as)?|entrenador(?:a|es|as)?|cuidador(?:a|es|as)?|ni[ñn]era(?:s)?|jardiner[oa]s?|lavador(?:a|es|as)?|montacarguista(?:s)?|inspector(?:a|es|as)?|facilitador(?:a|es|as)?|gestor(?:a|es|as)?|consultor(?:a|es|as)?|redactor(?:a|es|as)?|editor(?:a|es|as)?|fot[oó]graf[oa]s?|community manager|telemercader(?:s)?|empacador(?:a|es|as)?|personal de [a-záéíóúñ]+|dependiente(?:s)?|anfitri[oó]n|anfitriona|hostess|farmac[eé]utic[oa]s?|bioanalista(?:s)?|nutricionista(?:s)?|psic[oó]log[oa]s?|trabajador(?:a|es|as)? social|motorista(?:s)?|motoconchista(?:s)?|ayudante|oficial(?:es)?|artista|generalista|animador(?:a|es|as)?|gondoler[oa]s?|adjunt[oa]|contabilistas?|opt[oó]metras?|clerk|expeditor|barman|buzo|ensamblador(?:a|es|as)?|tesorer[oa]s?|auditor(?:a|es|as)?|reclutador(?:a|es|as)?|especialista(?:s)?|l[ií]der|soporte|devops|full ?stack|front ?end|back ?end|junior|senior|operador(?:a|es|as)?|seren[oa]s?|pantristas?|camaristas?|pasiller[oa]s?|brillador(?:a|es|as)?|steward|patanista(?:s)?|visitador(?:a|es|as)?|tasador(?:a|es|as)?|coordinator|oficinista(?:s)?|tapicer[oa]s?|ebanista(?:s)?|herrer[oa]s?|cerrajer[oa]s?|lavaplatos|fregador(?:a|es)?|peluquer[oa]s?|instalador(?:a|es|as)?|reparador(?:a|es|as)?|fumigador(?:a|es|as)?|piloto(?:s)?|cuadrilla|customer (?:service|support)|representative|agent|assistant|manager|specialist|engineer|developer|accountant|sales|bartender|waiter|driver)\b/i;

const CONTACTO = /[\w.+-]+@[\w-]+\.[\w.]+|https?:\/\/\S+|www\.\S+|(?:\+?1[\s-]?)?\(?8[024]9\)?[\s.-]?\d{3}[\s.-]?\d{4}/;
const TELEFONO = /(?:\+?1[\s-]?)?\(?8[024]9\)?[\s.-]?\d{3}[\s.-]?\d{4}/;
const DINERO = /RD\s?\$|DOP|\$\s?\d|\d\s?(?:mil|k)\b.*(?:pesos|mensual)|pesos/i;
const HORARIO = /lunes a (viernes|s[aá]bado|domingo)|\d{1,2}(:\d{2})?\s*(am|pm|a\.\s?m\.|p\.\s?m\.)|turnos? rotativ|fines de semana|\b12x36\b|martes a domingo/i;
const ORG = /\b(supermercado[s]?|hotel(?:es)?|resort|cl[ií]nica|ferreter[ií]a|restaurante|distribuidora|importadora|inversiones|agencia|grupo|centro|colegio|universidad|banco|cooperativa|zona franca|laboratorio[s]?|farmacia|plaza|tienda[s]?|corporaci[oó]n|corp\b|s\.?\s?r\.?\s?l\.?|s\.?\s?a\.?\s?s?\b|comercial|constructora|consorcio|holding|fundaci[oó]n|asociaci[oó]n|instituto|hospital|cafeter[ií]a|caf[eé]\b|panader[ií]a|servicios|soluciones|tecnolog[ií]as?|express|industrias|textil|transporte[s]?|bpo|ministerio|ayuntamiento|alcald[ií]a|empresas?|dominicana|compa[ñn][ií]a|seguridad|multiservicios|auto|motors?|salon|sal[oó]n|spa\b|gimnasio|gym|librer[ií]a|boutique|joyer[ií]a|optica|[oó]ptica|call center|contact center)\b/i;

/** Botones y llamados del flyer («¡Aplica aquí!», «Envía tu CV», «Únete a nuestro equipo»): no son requisitos ni funciones. */
const LLAMADO = /^\W*[ij1]?\W*(?:(?:apl[ií]ca(?:r)?|post[uú]late|insc?r[ií]bete)(?:\s+enviando.{0,40}|\s+(?:ya|ahora|hoy|a|por|al|en l[ií]nea|a trav[eé]s de|al (?:correo|whatsapp)|(?:aqu|agu|aq|ag)[ií1l!]*))?|(?:env[ií][ae](?:r|nos)?|m[aá]nda(?:r|nos)?|remit(?:e|ir)|deja(?:r)?)\s+(?:tu|su|el|un|t[uú]s)?\s*(?:cv|c\.v\.|curr[ií]cul\p{L}*|hoja de vida|resume)\b.{0,40}|env[ií]anos tu|interesad[oa]s?(?:\/[oa]s?)?\b.{0,60}|esc?r[ií]benos\b.{0,30}|cont[aá]ctanos\b.{0,30}|completa el formulario\b.*|te esperamos|esc?anea\b.{0,30})\W*$/iu;
/** Frases de ambiente («Únete a nuestro equipo», «Crecemos juntos»): se saltan sin cerrar la lista. */
const AMBIENTE = /^\W*[ij1]?\W*(?:[uú]nete\b.{0,40}|s[eé] parte de\b.{0,40}|(?:te )?estamos (?:buscando|contratando)(?:te)?|crecemos juntos)\W*$/iu;

/** Siglas y palabras dominicanas que el lector suele escribir con una letra de más o de menos. Solo arreglos seguros. */
const SIGLAS_RD: [RegExp, string][] = [
  [/\bIDOP+R[I1l]+L*\b/g, "IDOPPRIL"],
  [/\bT[Ss]{2,4}(?=[\s.,;)]|$)(?<!Tss)/g, "TSS"],
  [/\bINF[O0]TE[PF]\b/g, "INFOTEP"],
  [/\bD[G6][I1l][I1l]\b/g, "DGII"],
];
export const arreglarSiglas = (t: string) => SIGLAS_RD.reduce((x, [re, bien]) => x.replace(re, bien), t);

/** El dibujito del mapa leído como letra: «L Santiago de los Caballeros». */
export const sinIcono = (l: string) => (/^(?:[B-DF-NP-XZ0-9]|&|\?)\s+\p{Lu}/u.test(l) && lugares.some(([re]) => l.slice(1).trim().search(re) === 0) ? l.slice(1).trim() : l);

/** ¿Quedó a medias o es un botón del flyer? La usan el lector y sus pruebas. */
export const lineaRara = (l: string) => /(?:\s(?:de|del|la|el|los|las|y|e|o|u|en|con|para|por|al|su)|,)$/i.test(l) || LLAMADO.test(l) || AMBIENTE.test(l);

function encabezado(linea: string): { k: Sec; resto: string } | null {
  const vineta = VINETA.test(linea);
  const l = quitaVineta(linea).replace(/^[¿¡|\s]+/, "").replace(/[?!]+$/, "");
  for (const [k, re] of SECCIONES) {
    const m = l.match(re);
    if (!m) continue;
    const i = l.indexOf(":");
    const resto = l.slice(m[0].length).trim();
    const soloTitulo = /^:?$/.test(resto) || /^(?:y|\/|&)\s*\p{L}+(?:\s\p{L}+)?:?$/u.test(resto) || /^(del puesto|de la posici[oó]n|de la vacante|del cargo|requeridos?|solicitados?|principales|generales|adicionales|laborales|del candidato|para aplicar|importantes?|especiales?|del perfil|de trabajo)$/i.test(resto);
    // «• Requisitos:» es un título con ícono; «• Experiencia: 2 años» es un punto de la lista
    if (vineta && !soloTitulo) return null;
    if ((i >= 0 && i <= 45) || soloTitulo) return { k, resto: i >= 0 ? l.slice(i + 1).trim() : "" };
  }
  return null;
}

const limpiar = (l: string) =>
  l
    .replace(EMOJI, "")
    .replace(/#[\p{L}\p{N}_]+/gu, "")
    .replace(/\*+/g, "")
    .replace(/_{2,}/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();

const quitaVineta = (l: string) => l.replace(VINETA, "").trim();

function palabras(s: string) {
  return s.split(/\s+/).filter(Boolean).length;
}

/** Sueldo: «RD$22,000», «30 a 35 mil», «28K», «de 30,000 a 35,000 pesos». No toma teléfonos ni años. */
function leerSalario(t: string): { min: string; max: string; aviso: string } {
  const sinTel = t.replace(new RegExp(TELEFONO.source, "g"), " ");
  if (/\b(a convenir|a negociar|seg[uú]n experiencia|por definir|a tratar)\b/i.test(sinTel) && !/(?:RD\s?\$|DOP|\$)\s*\d/i.test(sinTel)) return { min: "", max: "", aviso: "" };
  const NUM = String.raw`(\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{2})?|\d{4,7}(?:[.,]\d{2})?|\d{1,3}(?:[.,]\d)?\s?(?:k|mil)\b)`;
  const SEP = String.raw`\s*(?:-|–|—|a|al|hasta|y)\s*`;
  const MONEDA = String.raw`(?:RD\s?\$|R\s?D\s?\$|DOP|\$)`;
  const dolares = /US\s?\$|USD|d[oó]lares|dollars/i.test(sinTel);
  const candidatos: RegExp[] = [
    new RegExp(`${MONEDA}\\s*${NUM}(?:${SEP}(?:${MONEDA})?\\s*${NUM})?`, "i"),
    new RegExp(`(?:salario|sueldo|remuneraci[oó]n|pago|paga|ganar[aá]s?|ofrecemos|compensaci[oó]n)[^\\n\\d]{0,40}(?:de\\s+)?${NUM}(?:${SEP}${NUM})?`, "i"),
    new RegExp(`${NUM}(?:${SEP}${NUM})?\\s*(?:pesos|mensuales?|al mes)`, "i"),
  ];
  for (const re of candidatos) {
    const m = sinTel.match(re);
    if (!m) continue;
    let a = valor(m[1] ?? "");
    let b = m[2] ? valor(m[2]) : 0;
    if (b && a && a < 1000 && /(?:k|mil)$/i.test(m[2] ?? "")) a *= 1000;
    if (a && a < 50) continue;
    if (a > b && b) [a, b] = [b, a];
    const cerca = sinTel.slice(Math.max(0, (m.index ?? 0) - 25), (m.index ?? 0) + m[0].length + 30);
    const periodo = cerca.match(/quincen|semanal|por semana|por hora|a la hora|diari[oa]s?|por d[ií]a|al d[ií]a/i);
    if (!dolares && !periodo && (a < 3000 || a > 1_500_000)) continue;
    if (b && (b < 3000 || b > 1_500_000) && !periodo) b = 0;
    if (dolares) return { min: "", max: "", aviso: `El sueldo parece estar en dólares (${m[0].trim()}). El sitio muestra pesos: escríbelo tú si corresponde.` };
    if (periodo) return { min: "", max: "", aviso: `El pago parece ser ${/quincen/i.test(periodo[0]) ? "quincenal" : /hora/i.test(periodo[0]) ? "por hora" : /semana/i.test(periodo[0]) ? "semanal" : "diario"} (${m[0].trim()}). El sitio muestra sueldo mensual: escríbelo tú si lo sabes.` };
    return { min: String(a), max: b ? String(b) : "", aviso: "" };
  }
  return { min: "", max: "", aviso: "" };
}

function leerExperiencia(t: string): { v: string; seguro: boolean } {
  if (/sin experiencia|no (?:se )?(?:requiere|necesita|exige|es necesaria|es indispensable)[^.\n]{0,25}experiencia|experiencia no (?:es )?(?:necesaria|requerida|indispensable)|primer empleo|no necesitas experiencia|nunca has trabajado/i.test(t)) return { v: "Sin experiencia", seguro: true };
  const anios = [
    t.match(/experiencia[^.\n]{0,40}?(\d{1,2})\s*(?:\+\s*)?(?:a|á)[ñn]os?/i),
    t.match(/(\d{1,2})\s*(?:\+\s*)?(?:a|á)[ñn]os?\s+(?:de|en|como)\s+(?:experiencia|el puesto|puestos? similares?)/i),
    t.match(/(?:m[ií]nimo|al menos|m[ií]nima)\s+(?:de\s+)?(\d{1,2})\s*(?:a|á)[ñn]os?/i),
    t.match(/(\d{1,2})\s*(?:a|á)[ñn]os?\s*(?:o m[aá]s\s*)?(?:de\s+)?experiencia/i),
  ].find((m) => m && m[1]);
  if (anios && anios[1]) return { v: Number(anios[1]) >= 3 ? "3+ años" : "1-3 años", seguro: true };
  if (/(\d{1,2})\s*meses?\s+de\s+experiencia/i.test(t)) return { v: "1-3 años", seguro: true };
  for (const m of t.matchAll(/(\d{1,2})\s*\+?\s*(?:a|á)[ñn]os?\b/gi)) {
    const antes = t.slice(Math.max(0, (m.index ?? 0) - 18), m.index ?? 0);
    const despues = t.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 14);
    if (/mayor|menor|edad|entre|de \d+ a|hasta|desde|cumplir|empresa|fundad|mercado/i.test(antes) || /de edad|cumplidos|en el mercado|de trayectoria/i.test(despues)) continue;
    const n = Number(m[1]);
    if (n >= 1 && n <= 20) return { v: n >= 3 ? "3+ años" : "1-3 años", seguro: true };
  }
  if (/experiencia (?:previa|comprobada|m[ií]nima|en|demostrable|laboral)|con experiencia|experiencia (?:en|como)/i.test(t)) return { v: "1-3 años", seguro: false };
  return { v: "No indica", seguro: false };
}

type Capturas = { t: string; lineas: string[] };

function buscarEmpresa(c: Capturas, titulo: string): { v: string; seguro: boolean } {
  const { lineas } = c;
  const campo = lineas.map((l) => l.match(/^(?:empresa|compa[ñn][ií]a|instituci[oó]n|organizaci[oó]n|cliente|anunciante)\s*[:\-–]\s*(.{2,90})$/i)?.[1]).find(Boolean);
  if (campo) return { v: aTitulo(campo.trim()), seguro: true };

  const NO_EMPRESA = /^(?:vacantes?|se|estamos|buscamos|solicitamos|necesitamos|requerimos|importante|reconocida?|prestigios[oa]|empresa (?:del|de la|l[ií]der|dominicana)|nuestr[oa]|la empresa|una empresa|el cliente|interesad|favor|todos|quien|usted|tu |t[uú] )/i;
  for (const l of lineas.slice(0, 14)) {
    const m = l.match(/^(.{3,70}?)\s+(?:solicita(?:n)?|busca(?:n)?|requiere(?:n)?|necesita(?:n)?|contrata(?:n)?|ofrece(?:n)?|abre(?:n)?|convoca(?:n)?|precisa(?:n)?|est[aá]\s+(?:buscando|contratando|reclutando)|estan\s+(?:buscando|contratando)|anuncia)\b/i);
    if (m && m[1] && !NO_EMPRESA.test(m[1]) && !CONTACTO.test(m[1]) && palabras(m[1]) <= 8) return { v: aTitulo(m[1].replace(/[:\-–,]+$/, "").trim()), seguro: true };
    const e = l.match(/^en\s+(.{3,60}?),?\s+(?:estamos|buscamos|necesitamos|solicitamos|requerimos|queremos|contratamos)/i);
    if (e && e[1] && !CONTACTO.test(e[1])) return { v: aTitulo(e[1].trim()), seguro: true };
    const u = l.match(/^[uú]nete a\s+(.{3,60}?)[!.:]?$/i);
    if (u && u[1] && !/nuestro|equipo|la familia/i.test(u[1])) return { v: aTitulo(u[1].trim()), seguro: false };
    const de = l.match(/^(?:empresa|compa[ñn][ií]a)\s+([A-ZÁÉÍÓÚÑ][^\n,.]{2,50})$/);
    if (de && de[1]) return { v: aTitulo(de[1].trim()), seguro: false };
  }

  const antes = lineas.findIndex((l) => aTitulo(l) === titulo || l.toLowerCase() === titulo.toLowerCase());
  const sospechosa = (l: string) =>
    l.length >= 3 && l.length <= 60 && palabras(l) <= 7 && !CONTACTO.test(l) && !DINERO.test(l) && !HORARIO.test(l) && !encabezado(l) && !PORTADA.test(l) && !VINETA.test(l) && l !== titulo && !POSICION.test(l) && !/\d{3,}/.test(l) && !/[:?]/.test(l) && !lugares.some(([re]) => re.test(l)) && !/^(vacantes?|sector|requisitos|funciones|beneficios|ofrecemos|interesados|enviar|horario|salario|sueldo)/i.test(l);
  // Línea con nombre de negocio (Hotel…, Clínica…, Supermercados…) en el encabezado del anuncio.
  for (const l of lineas.slice(0, 10)) {
    for (const seg of l.split(/\s+[-–—|•·]\s+/)) {
      if (sospechosa(seg.trim()) && ORG.test(seg)) return { v: aTitulo(seg.trim()), seguro: false };
    }
  }
  // En anuncios con «Puesto:» la primera línea suele ser la empresa.
  if (lineas.some((l) => /^(puesto|cargo|vacante)\s*:/i.test(l)) && lineas[0] && sospechosa(lineas[0])) return { v: aTitulo(lineas[0]), seguro: false };
  // En flyers: la línea pegada al puesto (antes o después) si parece un nombre.
  const NO_NOMBRE = /^(?:vacantes?|sector|con|sin|para|de|del|en|y|a|por|m[aá]s|mas|se|si|tu|su)\b|\b(?:experiencia|requisit|disponibilidad|bachiller|licencia|manejo|conocimiento|sueldo|salario|horario|zona|ubicaci|presentarse|interesad|enviar|llamar|propinas|comisi|beneficios|seguro|tiempo completo|medio tiempo|buena presencia|presencia)\b/i;
  for (const i of [antes + 1, antes - 1]) {
    const l = lineas[i];
    if (antes < 0 || !l || NO_NOMBRE.test(l) || !/^[\p{Lu}]/u.test(l)) continue;
    const base = l.length >= 3 && l.length <= 60 && palabras(l) <= 7 && !CONTACTO.test(l) && !DINERO.test(l) && !HORARIO.test(l) && !encabezado(l) && !PORTADA.test(l) && !VINETA.test(l) && l !== titulo && !/\d{3,}/.test(l) && !/[:?]/.test(l) && !lugares.some(([re]) => re.test(l));
    if (base && (!POSICION.test(l) || palabras(l) >= 3)) return { v: aTitulo(l), seguro: false };
  }
  return { v: "", seguro: false };
}

/** De «SECRETARIA con experiencia para empresa en Los Mina. Sueldo…» deja «SECRETARIA»; si hay dos puestos («mesero y cocinero») también los lista. */
function cortarPuesto(x: string): { puesto: string; lista: string[] } {
  let r = x.replace(/^(?:a\s+)?(?:un[ao]?s?\s+)?(?:nuev[oa]s?\s+)?/i, "").trim();
  if (/^(?:personal|gente|personas)\b(?!\s+de\s)/i.test(r)) return { puesto: "", lista: [] };
  r = (r.split(/[.;!|]|,\s|\s[—–]\s|\s+(?:para|que|quien(?:es)?|dispuest[oa]s?|responsable|interesad[oa]s?)\s+/i)[0] ?? "").trim();
  if (r !== r.toUpperCase()) r = r.replace(/\s+en\s+(?=[A-ZÁÉÍÓÚÑ]).*$/, "");
  r = r.replace(/\s+con\s+(?:experiencia|licencia|moto|motor|carro|veh[ií]culo|disponibilidad|conocimientos?|buena|excelente|t[ií]tulo)\b.*$/i, "").trim();
  const partes = r.split(/\s+(?:y|e)\s+|,\s*/i).map((p) => p.trim()).filter(Boolean);
  const lista = partes.length >= 2 && partes.every((p) => POSICION.test(p) && palabras(p) <= 4) ? partes.map(aTitulo) : [];
  return { puesto: lista.length ? lista[0]! : r, lista };
}

function buscarTitulo(c: Capturas): { v: string; seguro: boolean; lista: string[] } {
  const { lineas } = c;
  const cabecera = (() => {
    const i = lineas.findIndex((l) => {
      const h = encabezado(l);
      return !!h && h.k !== "otro" && h.k !== "des";
    });
    return i < 0 ? lineas.slice(0, 14) : lineas.slice(0, Math.min(i, 14));
  })();

  const limpio = (s: string) =>
    quitaVineta(s)
      .replace(/^(?:puesto|cargo|vacante|posici[oó]n|plaza)\s*[:\-–]\s*/i, "")
      .replace(/^(?:trabajo|empleo|vacante|oferta)(?:\s+(?:remot[oa]|presencial|h[ií]brid[oa]|disponible|laboral|urgente))?\s*[:\-–|]\s*/i, "")
      .replace(/^(?:un[ao]?s?\s+)/i, "")
      .replace(/^\d{1,2}\s+(?=\p{L}{4})/u, "")
      .replace(/\s*[-–|]\s*(?:vacante|oferta|empleo).*$/i, "")
      .replace(/^["'“«]|["'”»:.,;!¡]+$/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();

  /** «ANALISTA / ARANCELARIO», «COORDINADOR / DE OPERACIONES»: el flyer parte el puesto en dos renglones. */
  const completar = (l: string, v: string): string => {
    const sig = lineas[lineas.indexOf(l) + 1];
    const corto = palabras(v) === 1 || /\s(?:de|del|y|en|para)$/i.test(v);
    if (!corto || !sig || VINETA.test(sig) || CONTACTO.test(sig) || DINERO.test(sig) || HORARIO.test(sig) || /^(?:cobertura|vacaciones|temporal|sucursal)\b/i.test(sig) || PORTADA.test(sig) || encabezado(sig) || /[:?!.]/.test(sig) || palabras(sig) > 7) return v;
    const nexo = /\s(?:de|del|y|en|para)$/i.test(v) || /^(?:de|del|para|en|y)\s/i.test(sig);
    const mismoEstilo = (l === l.toUpperCase()) === (sig === sig.toUpperCase()) && /^\(?\p{Lu}/u.test(sig);
    if (!nexo && (!mismoEstilo || palabras(sig) > 3 || lugares.some(([re]) => re.test(sig)) || POSICION.test(sig) || ORG.test(sig))) return v;
    return aTitulo(`${v} ${sig}`.toUpperCase() === `${v} ${sig}` || sig === sig.toUpperCase() ? `${v} ${sig}`.toUpperCase() : `${v} ${sig}`);
  };
  const campo = lineas.map((l) => l.match(/^(?:puesto|cargo|vacante|posici[oó]n|plaza)\s*[:\-–]\s*(.{3,100})$/i)?.[1]).find((x) => x && !PORTADA.test(x));
  if (campo) return { v: aTitulo(limpio(campo)).slice(0, 120), seguro: true, lista: [] };

  // «Empresa solicita:» y el puesto en la línea siguiente, o «Se solicita cajero».
  for (let i = 0; i < lineas.length && i < 16; i++) {
    const l = lineas[i]!;
    const m = l.match(/\b(?:solicita(?:n|mos)?|busco|busca(?:n|mos)?|necesita(?:n|mos)?|requiere(?:n|mos)?|requerimos|precisa(?:n)?|contrata(?:n|mos)?|(?:est[aá]n?|estamos|estoy)\s+(?:buscando|contratando|reclutando))\s*:?\s*(.*)$/i);
    if (!m) continue;
    const { puesto, lista } = cortarPuesto(m[1] ?? "");
    if (puesto && POSICION.test(puesto) && !CONTACTO.test(puesto) && puesto.length <= 80) {
      return { v: (lista.length ? aTitulo(limpio(puesto)) : completar(l, aTitulo(limpio(puesto)))).slice(0, 120), seguro: true, lista };
    }
    // Solo si la frase termina ahí («Se busca:»). «Perfil que buscamos» o «Buscamos personal con…» no anuncian el puesto en la línea siguiente.
    if (!puesto && /^(?:personal|de)?\s*:?$/i.test((m[1] ?? "").trim()) && !/perfil|requisitos/i.test(l)) {
      const sig = lineas.slice(i + 1, i + 3).find((x) => !PORTADA.test(x));
      if (sig && (POSICION.test(sig) || !cabecera.some((x) => POSICION.test(x))) && !CONTACTO.test(sig) && !DINERO.test(sig) && !encabezado(sig) && sig.length <= 80) return { v: completar(sig, aTitulo(limpio(sig))).slice(0, 120), seguro: true, lista: [] };
    }
  }

  const esCandidata = (l: string) => {
    const x = limpio(l).split(/\s+[—–]\s+(?=[A-ZÁÉÍÓÚÑ])/)[0] ?? "";
    return x.length >= 4 && x.length <= 70 && palabras(x) <= 9 && POSICION.test(x) && !PORTADA.test(x) && !CONTACTO.test(x) && !DINERO.test(x) && !/^(?:requisitos|funciones|interesados|enviar)/i.test(x) && !VINETA.test(l) && (!ORG.test(x.replace(POSICION, "")) || x.search(POSICION) === 0) && !/^(?:[uú]nete|s[eé] parte)/i.test(x);
  };
  // Primero la línea que EMPIEZA con el puesto («Médico General»), antes que «Unión Médica del Norte».
  const candidata = cabecera.find((l) => esCandidata(l) && limpio(l).search(POSICION) === 0) ?? cabecera.find(esCandidata);
  if (candidata) return { v: completar(candidata, aTitulo((limpio(candidata).split(/\s+[—–]\s+(?=[A-ZÁÉÍÓÚÑ])/)[0] ?? ""))).slice(0, 120), seguro: true, lista: [] };

  // Flyers con los puestos en una lista con viñetas y sin título aparte.
  const enVineta = cabecera.find((l) => VINETA.test(l) && limpio(l).search(POSICION) === 0 && palabras(limpio(l)) <= 6 && !CONTACTO.test(l) && !DINERO.test(l));
  if (enVineta) return { v: aTitulo(limpio(enVineta)).slice(0, 120), seguro: false, lista: [] };

  const cualquiera = lineas.find((l) => {
    const x = limpio(l);
    return !LLAMADO.test(x) && !AMBIENTE.test(x) && x.length > 3 && x.length < 80 && !PORTADA.test(x) && !encabezado(x) && !CONTACTO.test(x) && !DINERO.test(x) && !HORARIO.test(x) && !VINETA.test(l) && !lugares.some(([re]) => re.test(x));
  });
  return { v: cualquiera ? aTitulo(limpio(cualquiera)).slice(0, 120) : "", seguro: false, lista: [] };
}

/** Anuncios que listan varios puestos: «Vacantes: • Cajero • Almacenista …». */
export function puestosEnLista(lineas: string[]): string[] {
  const out: string[] = [];
  let corrida: string[] = [];
  const cierra = () => { if (corrida.length >= 2) out.push(...corrida); corrida = []; };
  for (const l of lineas.slice(0, 40)) {
    const sin = quitaVineta(l).replace(/\s*\(\s*(?:RD\s?\$|DOP|\$)?\s*[\d.,]+[^)]*\)/gi, "").replace(/\s*[-–:]\s*(?:RD\s?\$|DOP|\$)?\s*[\d.,]+.*$/i, "").trim();
    const esPuesto = sin.length >= 4 && sin.length <= 55 && palabras(sin) <= 6 && POSICION.test(sin) && !CONTACTO.test(sin) && !PORTADA.test(sin) && !encabezado(sin) && !/^(?:experiencia|requisitos|funciones|conocimiento|manejo|buena|buen|excelente|disponibilidad|bachiller|licencia|mayor|menor|edad|titulo|título|estudiante|egresad)/i.test(sin);
    if (esPuesto && (VINETA.test(l) || /^[\p{Lu}\s()/.,&-]+$/u.test(sin) || corrida.length > 0)) corrida.push(aTitulo(sin));
    else cierra();
  }
  cierra();
  return Array.from(new Set(out)).slice(0, 12);
}

export function leer(texto: string): Lectura {
  const lineas = arreglarSiglas(texto)
    .replace(/\r/g, "")
    .split("\n")
    .flatMap((l) => (l.split(/\s+\|\s+/).length >= 3 ? l.split(/\s+\|\s+/) : [l]))
    .map(limpiar)
    .map(sinIcono)
    .filter((l) => l.length > 1 && !RUIDO.test(l) && /[\p{L}\p{N}]/u.test(l));
  const t = lineas.join("\n");
  const c: Capturas = { t, lineas };
  const b: Borrador = { ...borradorVacio };
  const dudas: (keyof Borrador)[] = [];
  const avisos: string[] = [];

  const ti = buscarTitulo(c);
  b.titulo = ti.v;
  if (!ti.seguro) dudas.push("titulo");

  const em = buscarEmpresa(c, b.titulo);
  b.empresa = em.v.replace(/[.:]+$/, "").slice(0, 100);
  if (b.empresa && !em.seguro) dudas.push("empresa");

  const sal = leerSalario(t);
  b.salarioMin = sal.min;
  b.salarioMax = sal.max;
  if (sal.aviso) avisos.push(sal.aviso);

  // Lugar: primero la línea que dice «Ubicación/Zona/Lugar», si no, todo el texto.
  const lineaLugar = lineas.find((l) => /^(ubicaci[oó]n|lugar|zona|direcci[oó]n|sucursal|localidad)\s*[:\-–]/i.test(l)) ?? "";
  let provincia = "";
  for (const fuente of [lineaLugar, t]) {
    if (!fuente) continue;
    for (const [re, prov] of lugares) if (!provincia && re.test(fuente)) provincia = prov;
    if (provincia) break;
  }
  if (provincia) b.provincia = provincia;
  else {
    dudas.push("provincia");
    const otro = t.match(OTROS_LUGARES);
    avisos.push(otro ? `Dice «${otro[0]}», que todavía no está en la lista de provincias del sitio: elige la más cercana o «Toda República Dominicana».` : "No encontré la ubicación: elige la provincia.");
  }

  if (/h[ií]brid/i.test(t)) b.modalidad = "Híbrido";
  else if (/remot|teletrabajo|desde casa|home office|trabajo en casa/i.test(t)) b.modalidad = "Remoto";
  else if (/trabajo de campo|\bcampo\b|\bruta\b|repartidor|mensajero|motoconcho|visitas? a clientes|visita de clientes|a domicilio|chofer|conductor|vendedor de ruta/i.test(`${b.titulo}\n${t}`)) b.modalidad = "Campo";

  if (/pasant|practicante/i.test(`${b.titulo}\n${t}`)) b.tipo = "Pasantía";
  else if (/medio tiempo|part.?time|tiempo parcial|medio d[ií]a/i.test(t)) b.tipo = "Medio tiempo";
  else if (/por proyecto|freelance|contrato temporal|temporal\b/i.test(t)) b.tipo = "Por proyecto";

  const ex = leerExperiencia(t);
  b.experiencia = ex.v;
  if (!ex.seguro) dudas.push("experiencia");

  // Mismas reglas que la base de datos (lib/clasificacion). Si el título no alcanza, se prueba con la primera línea del texto.
  let area = areaPorTitulo(b.titulo);
  if (!area) area = areaPorTitulo(t.split("\n").slice(0, 3).join(" "));
  if (area) b.area = area;
  else dudas.push("area");

  const sec: Record<Sec, string[]> = { req: [], fun: [], ben: [], hor: [], apl: [], des: [], otro: [] };
  const suelto: string[] = [];
  let actual: Sec | null = null;
  /** La sección donde iba antes de un «¡Aplica aquí!»: si después sigue otra viñeta, continúa esa. */
  let previa: Sec | null = null;
  /** Si el texto empieza sus renglones con mayúscula, uno que empieza en minúscula es la continuación del anterior. */
  const enMayuscula = lineas.filter((l) => /^\P{L}*\p{Ll}/u.test(l)).length < lineas.length * 0.35;
  for (const l of lineas) {
    if (AMBIENTE.test(quitaVineta(l))) continue;
    // «¡Aplica aquí!» cierra la lista que venía; si todavía no había ninguna, solo se salta.
    if (LLAMADO.test(quitaVineta(l))) { if (actual && actual !== "apl") { previa = actual; actual = "apl"; } continue; }
    const h = encabezado(l);
    if (h) {
      previa = null;
      actual = h.k;
      if (h.resto) sec[h.k].push(quitaVineta(h.resto));
      continue;
    }
    const limpioL = quitaVineta(l);
    if (!limpioL) continue;
    if (actual === "apl" && previa && VINETA.test(l)) actual = previa;
    const lista = actual ? sec[actual] : null;
    const u = lista?.length ? lista[lista.length - 1]! : "";
    const colgada = /\s(?:de|del|la|el|los|las|y|e|o|u|en|con|para|por|al|su)$/i.test(u);
    const enChica = enMayuscula && /^(?:\p{Ll}|\()/u.test(limpioL);
    const sigue = VINETA.test(l) ? enChica && (colgada || /,$/.test(u)) : colgada || (enChica && !/[.:;!?]$/.test(u));
    if (lista && u.length > 8 && sigue && !DINERO.test(l) && !CONTACTO.test(l)) lista[lista.length - 1] = `${u} ${limpioL}`;
    else if (lista) lista.push(limpioL);
    else suelto.push(l);
  }

  const esDato = (l: string) => l.toLowerCase() === b.titulo.toLowerCase() || PORTADA.test(l) || CONTACTO.test(l) || DINERO.test(l) || (b.empresa !== "" && l.toLowerCase().includes(b.empresa.toLowerCase()));
  const esRuido = (l: string) => /^(?:comparte|gracias|saludos|dios|bendiciones)/i.test(l) || (CONTACTO.test(l) && l.length < 70);

  // Letreros sueltos en mayúsculas al lado de una lista normal («MARKET», «HIGÜEY»): son logos o adornos del flyer.
  const fuera: string[] = [];
  const sinLetreros = (xs: string[]) => {
    const grita = (x: string) => x === x.toUpperCase() && palabras(x) <= 3 && x.length <= 28 && !/\d{3}|\.$/.test(x);
    const normales = xs.filter((x) => x !== x.toUpperCase()).length, letreros = xs.filter(grita).length;
    if (normales < 3 || letreros > normales) return xs;
    return xs.filter((x) => { if (!grita(x)) return true; fuera.push(x); return false; });
  };
  let reqs = sinLetreros(sec.req.filter((r) => !CONTACTO.test(r)));
  if (!reqs.length) reqs = suelto.filter((l) => VINETA.test(l) && !esDato(quitaVineta(l)) && !esRuido(l)).map(quitaVineta);
  // Fuera las sobras: números o letras sueltas de un sello o un logo («83», «VIP», «NOV 2022»).
  reqs = reqs.filter((r) => (r.match(/\p{L}/gu) ?? []).length >= 4 && !/^RD\s?\$\s?[\d,.]+$/i.test(r)).slice(0, 15);
  b.requisitos = reqs.join("\n");
  // Si algo quedó raro, se marca en amarillo para que la persona lo mire contra el flyer.
  const raras = reqs.filter((r) => lineaRara(r));
  if (raras.length) { dudas.push("requisitos"); avisos.push(`Revisa en los requisitos: «${raras.slice(0, 2).join("», «")}». Parece una frase incompleta.`); }

  let horario = sec.hor.filter((h) => !CONTACTO.test(h));
  if (!horario.length) horario = lineas.filter((l) => HORARIO.test(l) && !CONTACTO.test(l) && l.length < 90).slice(0, 2);

  const partes: string[] = [];
  const fun = sinLetreros(sec.fun.filter((f) => !CONTACTO.test(f)));
  const ben = sec.ben.filter((f) => !CONTACTO.test(f));
  if (fun.length) partes.push(`Funciones:\n${fun.map((x) => `• ${x}`).join("\n")}`);
  if (ben.length) partes.push(`Beneficios:\n${ben.map((x) => `• ${x}`).join("\n")}`);
  if (horario.length) partes.push(`Horario: ${horario.join(" · ")}`);
  // Una línea que solo dice el lugar no es una función: va aparte, como «Ubicación».
  const soloLugar = (l: string) => l.length <= 45 && !VINETA.test(l) && !/[.:]/.test(l) && l.split(/\s*(?:,|\/|–|-|\by\b)\s*/i).every((x) => lugares.some(([re]) => x.search(re) === 0) && palabras(x) <= 5);
  const objetivo = sec.des.filter((x) => !CONTACTO.test(x));
  const sitio = suelto.find((l) => soloLugar(l) && palabras(l) > 1);
  if (objetivo.length) partes.unshift(objetivo.join("\n"));
  if (sitio && /\s(?:y|\/|–|-)\s|,/.test(sitio)) partes.push(`Ubicación: ${sitio}`);
  if (!fun.length && !ben.length && !objetivo.length) {
    const usados = new Set([...reqs, ...horario]);
    const extra = suelto.filter((l) => !VINETA.test(l) && !usados.has(l) && !esDato(l) && !esRuido(l) && !HORARIO.test(l) && l.length > 20 && !encabezado(l) && !soloLugar(l)
      // lema o razón social en mayúsculas («MANAGEMENT SYSTEMS ADVISORS»)
      && !(l === l.toUpperCase() && palabras(l) <= 4)).slice(0, 5);
    if (extra.length) partes.unshift(extra.join("\n"));
  }
  b.descripcion = partes.join("\n\n");

  const correos = t.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? [];
  const url = t.match(/https?:\/\/\S+|www\.\S+/);
  const tel = t.match(TELEFONO);
  b.aplicar = (correos[0] ?? "") || (url && url[0].replace(/[.,;)]+$/, "")) || (tel && tel[0]) || "";
  if (!b.aplicar) {
    const lineaApl = lineas.find((l) => /(?:presentarse|acudir|llevar (?:su|tu) (?:cv|curr[ií]culo|hoja de vida)|entregar (?:su|tu) (?:cv|curr[ií]culo)|dejar (?:su|tu) (?:cv|curr[ií]culo))/i.test(l));
    if (lineaApl) b.aplicar = lineaApl.slice(0, 200);
    else if (sec.apl.length) b.aplicar = sec.apl.join(" ").slice(0, 200);
  }
  if (url && url[0]) b.fuenteUrl = url[0].replace(/[.,;)]+$/, "");

  if (fuera.length) avisos.push(`Dejé fuera «${[...new Set(fuera)].slice(0, 3).join("», «")}» porque parece un logo. Si es parte de la vacante, agrégalo.`);

  const varias = ti.lista.length >= 2 ? ti.lista : puestosEnLista(lineas);
  const salida: Borrador[] =
    varias.length >= 2
      ? varias.map((titulo) => {
          const lineaPuesto = lineas.find((l) => quitaVineta(l).toLowerCase().startsWith(titulo.toLowerCase().slice(0, 12)));
          const s = lineaPuesto ? leerSalario(lineaPuesto) : { min: "", max: "", aviso: "" };
          const areaP = areaPorTitulo(titulo);
          return { ...b, titulo, requisitos: "", descripcion: b.descripcion && !/^Funciones:|^Beneficios:/.test(b.descripcion) ? "" : b.descripcion, salarioMin: s.min || (varias.length === 1 ? b.salarioMin : ""), salarioMax: s.max, area: areaP || b.area };
        })
      : [];
  if (salida.length) {
    avisos.push(`Este anuncio trae ${salida.length} puestos. Puedes separarlos en ${salida.length} vacantes.`);
  }

  return { b, dudas, avisos, varias: salida };
}

export function extraer(texto: string): Borrador {
  return leer(texto).b;
}
