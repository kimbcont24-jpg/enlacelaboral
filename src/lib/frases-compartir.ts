import { nombreCorto, tituloLanding } from "@/lib/empleos";
import type { Canal } from "@/lib/grupos-enlace";
import type { Ficha } from "@/lib/grupos-panel";
import type { Vacante } from "@/lib/vacantes";

/**
 * Frases listas para copiar y compartir (24 dic 2026). Cada una entra por una razón distinta: la necesidad, el favor, la novedad, el salario, el ánimo…
 * Reglas: los números salen de las vacantes publicadas (si no hay suficientes, la frase no aparece) y nunca se dice que la empresa publicó.
 */
export type Frase = { id: string; nombre: string; texto: string };
type Hacer = (canal: Canal, enlace: string) => Frase[];

const n = (x: number) => x.toLocaleString("es-DO");
const TRES_DIAS = 3 * 864e5, MINIMO = 3;
/** Solo WhatsApp entiende los asteriscos como negrita; en las demás redes se verían los signos. */
const enWhatsApp = (c: Canal) => c === "wa" || c === "es" || c === "gr";
const limpiar = (t: string, c: Canal) => (enWhatsApp(c) ? t : t.replace(/\*/g, ""));
/** Un asterisco dentro de un nombre rompería la negrita. */
const sano = (t: string) => t.replace(/[*_~`]/g, "").replace(/\s+/g, " ").trim();

/** Invitaciones a compartir. En Facebook y LinkedIn se etiqueta; en WhatsApp se reenvía. */
const CIERRES: Record<"reenviar" | "etiquetar" | "estado", string[]> = {
  reenviar: ["Compártelo con alguien que también esté buscando.", "Reenvíalo a tus grupos. A alguien le puede servir hoy.", "¿Conoces a alguien a quien le sirva? Mándaselo.", "Pásalo. Muchos empleos llegan por un mensaje reenviado."],
  etiquetar: ["Etiqueta a alguien que esté buscando trabajo.", "Compártelo en tu perfil. A alguien de tus contactos le puede servir.", "¿Conoces a alguien a quien le sirva? Menciónalo en los comentarios.", "Comparte esta publicación. A alguien le puede llegar justo a tiempo."],
  estado: ["Ponlo también en tu estado. Alguien lo está necesitando.", "Reenvíalo a quien esté buscando trabajo.", "¿Conoces a alguien a quien le sirva? Mándaselo.", "Compártelo en tu estado y ayuda a que llegue más lejos."],
};
const cierre = (c: Canal, i: number) => { const l = CIERRES[c === "fb" || c === "li" ? "etiquetar" : c === "es" ? "estado" : "reenviar"]; return l[i % l.length]!; };

/** Gancho, detalle, enlace e invitación. `final` null: la frase ya pide compartir por sí sola. */
function armar(c: Canal, enlace: string, piezas: [id: string, nombre: string, cuerpo: string, final?: string | null][]): Frase[] {
  return piezas.map(([id, nombre, cuerpo, final], i) => ({ id, nombre, texto: limpiar(`${cuerpo} 👇\n${enlace}${final === null ? "" : `\n\n${final ?? cierre(c, i)}`}`, c) }));
}

const contar = (vs: Vacante[]) => {
  const corte = Date.now() - TRES_DIAS;
  return { total: vs.length, nuevas: vs.filter((v) => new Date(v.creado).getTime() >= corte).length, salario: vs.filter((v) => v.salarioMin > 0).length, sinExp: vs.filter((v) => /sin experiencia/i.test(v.experiencia)).length };
};
/** Las más recientes, sin repetir el puesto. */
function listaDe(vs: Vacante[], conEmpresa: boolean, cuantas = 5): string {
  const ya = new Set<string>(), out: string[] = [];
  for (const v of [...vs].sort((a, b) => b.creado.localeCompare(a.creado))) {
    const t = sano(v.titulo), k = t.toLowerCase();
    if (ya.has(k)) continue;
    ya.add(k);
    const extra = v.salarioMin > 0 ? sano(v.salario) : conEmpresa && v.empresa !== "Empresa no indicada" && !/confidencial/i.test(v.empresa) ? sano(v.empresa) : nombreCorto(v.provincia);
    out.push(`▪️ ${t} (${extra})`);
    if (out.length >= cuantas) break;
  }
  return out.join("\n");
}

/* ───────── Grupos: provincia, área, oficio, oportunidad y combinaciones ───────── */

/** «empleos de supervisores y encargados», «empleos en Santiago», «pasantías». Sirve igual para todos los grupos. */
const empleosDe = (f: Ficha) => { const t = tituloLanding(f.landing).replace(" en República Dominicana", "").replace("en Distrito Nacional", "en el Distrito Nacional").replace("e it", "e IT").replace("Empleos de Legal", "Empleos del área legal"); return t[0]!.toLowerCase() + t.slice(1); };
const pregunta = (f: Ficha) => {
  const l = f.landing;
  if (l.tipo === "area" && l.slug !== "legal") return `¿Buscas trabajo en *${l.nombre}*?`;
  if (l.tipo === "provincia" && !/remoto/i.test(l.nombre)) return `¿Buscas trabajo en *${empleosDe(f).replace("empleos en ", "")}*?`;
  return `¿Buscas *${empleosDe(f)}*?`;
};

export const frasesGrupo = (f: Ficha): Hacer => (c, enlace) => {
  const { total, nuevas, salario, sinExp } = contar(f.vacantes), que = empleosDe(f), ellas = f.landing.slug === "pasantia" || (f.landing.tipo === "combo" && f.landing.base.slug === "pasantia"), publicados = ellas ? "publicadas" : "publicados";
  if (total < MINIMO) return armar(c, enlace, [
    ["pregunta", "Pregunta", `${pregunta(f)}\nEn este enlace salen las vacantes a medida que se publican. Guárdalo y revísalo cada semana`],
    ["favor", "Para reenviar", `¿Conoces a alguien que busque *${que}*?\nMándale este enlace: aquí salen las vacantes nuevas y aplicar es gratis`],
  ]);
  const slug = f.landing.tipo === "combo" ? f.landing.base.slug : f.landing.slug;
  const p: Parameters<typeof armar>[2] = [
    ["pregunta", "Pregunta", `${pregunta(f)}\nAquí tienes *${n(total)} vacantes* publicadas en los últimos 30 días. Entra y encuentra la tuya`],
    ["favor", "Para reenviar", `Seguro conoces a alguien que está buscando trabajo.\nMándale esto: *${n(total)} ${que}*. Aplicar es gratis`],
  ];
  if (nuevas >= MINIMO) p.push(["nuevas", "Recién publicadas", `🆕 *${n(nuevas)} vacantes nuevas* en los últimos 3 días.\nSon ${que}. Míralas hoy y aplica temprano`]);
  if (salario >= MINIMO && slug !== "con-salario-visible") p.push(["salario", "Con salario", `💰 ¿Quieres saber cuánto pagan antes de aplicar?\nEntre los ${que} hay *${n(salario)} vacantes con el salario a la vista*`]);
  if (sinExp >= MINIMO && slug !== "sin-experiencia") p.push(["sinexp", "Sin experiencia", `¿Te piden experiencia en todas partes?\nEntre los ${que} hay *${n(sinExp)} vacantes que no la exigen*`]);
  p.push(["lista", "Con lista", `📋 *${que[0]!.toUpperCase()}${que.slice(1)}*\n\n${listaDe(f.vacantes, true)}\n\nY hay más: *${n(total)} vacantes* en total. Míralas aquí`]);
  p.push(["cambio", "Ya tiene trabajo", `¿Tienes trabajo, pero quieres algo mejor?\nMirar no te compromete a nada. Hay *${n(total)} ${que}* ${publicados} este último mes`]);
  p.push(["animo", "De ánimo", `Que no te llamaran de un sitio no dice cuánto vales.\nVuelve a intentarlo hoy: hay *${n(total)} ${que}* y aplicar es gratis`, c === "fb" || c === "li" ? "Compártelo. Alguien necesita leer esto hoy." : "Mándaselo a quien necesite leer esto hoy."]);
  p.push(["corta", "Corta", `*${n(total)} ${que}*. Aplica gratis`, c === "fb" || c === "li" ? "Comparte." : "Pásalo."]);
  p.push(["profesional", "Profesional", `En los últimos 30 días se han publicado *${n(total)} ${que}* en Enlace Laboral.\nPuedes ver los requisitos y, cuando la empresa lo indica, el salario. Aplicar es gratis`, "Si tu red incluye a alguien en búsqueda activa, compártelo."]);
  return armar(c, enlace, ordenar(p.map((x) => (ellas ? [x[0], x[1], x[2].replace("Entre los pas", "Entre las pas"), x[3]] : x)), c));
};
/** En LinkedIn la profesional va primero. */
function ordenar(p: Parameters<typeof armar>[2], c: Canal) { return c === "li" ? [...p].sort((a, b) => Number(b[0] === "profesional") - Number(a[0] === "profesional")) : p; }

/* ───────── Empresas ───────── */

export const frasesEmpresa = (nombre: string, vs: Vacante[], consultora: boolean, aliada = false, directo = false): Hacer => (c, enlace) => {
  const { total, nuevas, salario, sinExp } = contar(vs), e = sano(nombre), hay = total === 1 ? "*1 vacante abierta*" : `*${n(total)} vacantes abiertas*`;
  if (!total) return armar(c, enlace, [
    ["perfil", "Conócela", consultora ? `¿Conoces a *${e}*?\nEs una de las firmas que reclutan en RD. En su perfil salen sus vacantes cuando hay alguna abierta` : `¿Te gustaría trabajar en *${e}*?\nHoy no tiene vacantes en Enlace Laboral, pero en su perfil salen cuando se abren. Guarda el enlace`],
    ["opinion", "Pide opiniones", consultora ? `¿Has pasado por un proceso con *${e}*?\nCuenta cómo te fue. Tu opinión le sirve a quien va a aplicar` : `¿Has trabajado en *${e}* o fuiste a una entrevista?\nCuenta cómo te fue. Tu opinión le sirve a quien va a aplicar`],
  ]);
  const p: Parameters<typeof armar>[2] = [
    ["pregunta", "Pregunta", consultora ? `¿Buscas trabajo?\nCon *${e}* hay ${hay} ahora mismo. Mira los puestos y aplica` : `¿Te gustaría trabajar en *${e}*?\nAhora mismo hay ${hay}. Mira los puestos y aplica`],
    ["favor", "Para reenviar", `Alguien que conoces puede encajar aquí.\n*${e}* tiene ${hay}. Mándale el enlace`],
  ];
  if (aliada) p.push(["aliada", "Empresa aliada", `🤝 *${e}* es ${consultora ? "una firma" : "una empresa"} aliada de Enlace Laboral.\n${directo ? "Publica con nosotros" : "Tiene su perfil verificado"} y hoy tiene ${hay}. Conócela y aplica`]);
  else if (directo) p.push(["directo", "Trato directo", `✅ *${e}* publica con Enlace Laboral.\nTiene ${hay} ahora mismo. Mira los requisitos y aplica`]);
  if (total > 1) p.push(["lista", "Con lista", `📋 Vacantes abiertas ${consultora ? "con" : "en"} *${e}*:\n\n${listaDe(vs, false)}\n\n${total > 5 ? `Y hay más: *${n(total)}* en total. ` : ""}Mira los requisitos aquí`]);
  if (nuevas >= 2) p.push(["nuevas", "Recién publicadas", `🆕 *${n(nuevas)} vacantes nuevas* ${consultora ? "con" : "en"} *${e}* en los últimos 3 días.\nMíralas hoy y aplica temprano`]);
  if (salario >= 2) p.push(["salario", "Con salario", `💰 *${e}* tiene *${n(salario)} vacantes con el salario a la vista*.\nMira cuánto pagan antes de aplicar`]);
  if (sinExp >= 2) p.push(["sinexp", "Sin experiencia", `¿Es tu primer empleo?\n${consultora ? "Con" : "En"} *${e}* hay *${n(sinExp)} vacantes que no piden experiencia*`]);
  p.push(["corta", "Corta", `*${e}*: ${total === 1 ? "1 vacante abierta" : `${n(total)} vacantes abiertas`}. Aplica gratis`, c === "fb" || c === "li" ? "Comparte." : "Pásalo."]);
  p.push(["profesional", "Profesional", `*${e}* tiene ${hay} en República Dominicana.\nEn el enlace están los puestos, los requisitos y cómo aplicar`, "Si alguien de tu red encaja, compártelo."]);
  return armar(c, enlace, ordenar(p, c));
};

/** Varias empresas en un solo mensaje. Cambian cada día para que todas tengan su turno. */
export function rondaEmpresas(titulo: string, lista: { nombre: string; total: number; enlace: string }[], c: Canal, cuantas = 5): string {
  const dia = Math.floor((Date.now() - 4 * 3600e3) / 864e5), desde = lista.length > cuantas ? (dia * cuantas) % lista.length : 0;
  const hoy = [...lista.slice(desde), ...lista.slice(0, desde)].slice(0, cuantas);
  return limpiar(`${titulo}\n\n${hoy.map((x) => `▪️ *${sano(x.nombre)}*: ${x.total === 1 ? "1 vacante" : `${n(x.total)} vacantes`}\n${x.enlace}`).join("\n\n")}\n\nAplicar es gratis. ${cierre(c, dia)}`, c);
}

/** Para mandárselo a la propia empresa: si ella lo comparte, llega a gente a la que Enlace no llega. */
export function mensajeParaEmpresa(nombre: string, total: number, url: string, relacion: "aliada" | "directo" | "ninguna", persona = ""): string {
  const e = sano(nombre), hola = `Hola${persona ? `, ${sano(persona).split(" ")[0]}` : `, equipo de ${e}`}. Les escribe Enlace Laboral RD.`, vac = total === 1 ? "su vacante abierta" : `sus ${n(total)} vacantes abiertas`;
  if (relacion !== "ninguna" && total) return `${hola}\n\nGracias por publicar con nosotros. Esta es la página con ${vac}:\n${url}\n\nSi la comparten en sus redes y con su equipo, va a llegar a más candidatos. Su propia gente suele conocer a quien encaja.`;
  if (relacion !== "ninguna") return `${hola}\n\nSu perfil sigue activo, pero ahora mismo no tiene vacantes abiertas:\n${url}\n\n¿Están buscando a alguien? Publicar es gratis y desde su cuenta toma pocos minutos. Si prefieren, nos mandan el flyer y lo subimos.`;
  return `${hola}\n\nReunimos en una página ${total ? vac : "la información de su empresa"} para que más personas ${total ? "las" : "la"} encuentren:\n${url}\n\nDesde ahí pueden reclamar su perfil gratis, ponerle su logo y publicar ustedes mismos. Si algo no está correcto, avísennos y lo corregimos.`;
}

/* ───────── Una vacante ───────── */

export const frasesVacante = (v: Vacante): Hacer => (c, enlace) => {
  const t = sano(v.titulo), donde = nombreCorto(v.provincia).replace(/^Distrito Nacional$/, "el Distrito Nacional"), remoto = /remoto/i.test(`${v.provincia} ${v.modalidad}`), lugar = remoto ? "remoto" : /^tod[ao]\b/i.test(donde) ? "en todo el país" : `en ${donde}`;
  const quien = v.empresa === "Empresa no indicada" ? "" : sano(v.empresa), pago = v.salarioMin > 0 ? sano(v.salario) : "";
  const p: Parameters<typeof armar>[2] = [
    ["ficha", "Completa", `📌 *${t}*\n${quien ? `🏢 ${quien}\n` : ""}📍 ${remoto ? "Remoto" : nombreCorto(v.provincia)}${pago ? `\n💰 ${pago}` : ""}\n\nMira los requisitos y aplica gratis`],
    ["favor", "Para reenviar", `¿Conoces a alguien para este puesto?\n*${t}* ${lugar}${pago ? `, ${pago}` : ""}. Mándale el enlace`],
    ["pregunta", "Pregunta", `${remoto ? "¿Buscas trabajo desde casa?" : /^tod[ao]\b/i.test(donde) ? "¿Buscas trabajo?" : `¿Buscas trabajo en ${donde}?`}\nHay una vacante de *${t}*${quien ? ` (${quien})` : ""}. Revisa si es para ti`],
  ];
  if (pago) p.push(["salario", "Con salario", `💰 *${pago}*\nEs lo que paga esta vacante de *${t}* ${lugar}. Mira qué piden`]);
  if (/sin experiencia/i.test(v.experiencia)) p.push(["sinexp", "Sin experiencia", `¿Te piden experiencia en todas partes?\nAquí no: *${t}* ${lugar}. Mira los requisitos`]);
  p.push(["corta", "Corta", `*${t}* ${lugar}. Aplica gratis`, c === "fb" || c === "li" ? "Comparte." : "Pásalo."]);
  p.push(["profesional", "Profesional", `Vacante abierta: *${t}*${quien ? `, ${quien}` : ""} (${remoto ? "remoto" : nombreCorto(v.provincia)}).\nEl detalle del puesto y los requisitos están en el enlace`, "Si alguien de tu red encaja, compártelo."]);
  return armar(c, enlace, ordenar(p, c));
};

/* ───────── Páginas y blog ───────── */

/** [gancho, detalle]. Lo que promete cada una es lo que la página hace hoy. */
const PAGINAS: Record<string, [string, string]> = {
  portada: ["¿Buscas trabajo en RD?", "Vacantes de todo el país en un solo lugar. Buscas, lees los requisitos y aplicas gratis"],
  vacantes: ["Tu próximo empleo puede estar en esta lista", "Filtra por provincia, área y salario, y aplica gratis"],
  empresas: ["¿Tu empresa necesita personal?", "Publica tu vacante en Enlace Laboral y recibe candidatos"],
  "empresas-contratando": ["¿Quién está contratando hoy en RD?", "Mira la lista de empresas con vacantes abiertas y entra a la que te interese"],
  "empresas-claras": ["Hay empresas que sí dicen las cosas claras", "Conoce las que publican sus vacantes con la información completa"],
  "empresas-sonadas": ["¿En qué empresa dominicana sueñas trabajar?", "Vota por la tuya y mira cómo va el ranking"],
  duelo: ["¿Dónde prefieres trabajar: aquí o allá?", "Elige entre dos empresas, arma tu top 3 y compáralo con el de tus amigos"],
  consultoras: ["¿Sabes qué firmas reclutan en RD?", "Conócelas y mira sus vacantes en un solo lugar"],
  "gestion-humana": ["Este espacio es para la gente de Gestión Humana", "Vacantes y recursos para quienes trabajan con personas"],
  directo: ["¿Buscas trabajo en casa de familia?", "Cuidado, niñera, doméstica, chofer y jardinería, con trato directo"],
  "banco-de-talento": ["¿Y si las empresas te buscan a ti?", "Inscríbete gratis en el Banco de Talento. Tu contacto se comparte solo si dices que sí"],
  cv: ["¿Tu CV está listo para aplicar hoy?", "Créalo gratis, elige un diseño y descárgalo"],
  entrevista: ["¿Tienes una entrevista pronto?", "Practica gratis aquí y llega con más seguridad"],
  insignias: ["No basta con decir que sabes: demuéstralo", "Haz una prueba gratis con situaciones de trabajo y gana una insignia para tu CV"],
  salarios: ["¿Te están pagando lo que paga el mercado?", "Mira los salarios de vacantes reales por puesto, área y provincia"],
  encuestas: ["¿Piensas igual que los demás sobre el trabajo en RD?", "Responde en 10 segundos y mira los resultados"],
  pulso: ["¿Qué se está moviendo hoy en el empleo?", "Mira el pulso del empleo en RD"],
  jornadas: ["¿Habrá una feria de empleo cerca de ti?", "Busca fecha, lugar y empresas en el mapa"],
  explorar: ["¿Dónde está el empleo en RD?", "Mira el mapa y descubre las vacantes de tu provincia"],
  descubrir: ["¿Te cansa leer listas de vacantes?", "Dinos qué buscas y mira una a la vez"],
  herramientas: ["Herramientas gratis para tu trabajo", "Calcula tu salario neto, tu liquidación, tu regalía y más"],
  "salario-neto": ["Te ofrecieron un salario. ¿Cuánto te va a llegar?", "Calcula gratis lo que queda después de AFP, SFS e ISR"],
  liquidacion: ["¿Sabes cuánto te toca si sales de tu trabajo?", "Calcula gratis preaviso, cesantía, vacaciones y regalía"],
  "regalia-pascual": ["¿Te pagaron bien la regalía?", "Calcula gratis cuánto te corresponde"],
  "comparar-ofertas": ["¿Tienes dos ofertas y no sabes cuál aceptar?", "Compáralas: salario neto, pasaje, tiempo y beneficios"],
  brujula: ["¿No sabes en qué trabajar?", "Responde 12 preguntas y descubre qué trabajos van contigo"],
  "verificar-oferta": ["¿Esa oferta de trabajo será real?", "Pega el mensaje que te llegó y mira sus señales de alerta"],
  "generador-flyers": ["¿Necesitas publicar una vacante hoy?", "Haz tu flyer gratis: escribes el puesto y eliges el diseño"],
  recursos: ["Lo que miran cuando te van a contratar", "Consejos desde Gestión Humana, con ejemplos para copiar"],
  blog: ["Lo que nadie te explica sobre el trabajo en RD", "Lee «Entre líneas», el blog de Enlace Laboral"],
  "empleo-para-todos": ["Tu talento va primero", "Un espacio para buscar empleo sin que te pidan edad, sexo ni foto"],
  "consegui-empleo": ["¿Conseguiste empleo por Enlace Laboral?", "Cuéntanos en 10 segundos. Nos ayuda a ayudar a más personas"],
  cuenta: ["Deja de empezar de cero cada vez que aplicas", "Crea tu cuenta gratis, guarda tu CV y recibe vacantes"],
  alianzas: ["¿Trabajas en una universidad, un instituto o una fundación?", "Hagamos que tu gente llegue a más oportunidades de empleo"],
  nosotros: ["¿Quién está detrás de Enlace Laboral?", "Conoce cómo trabajamos y cómo revisamos las vacantes"],
  contacto: ["¿Tienes una pregunta para Enlace Laboral?", "Aquí están nuestro correo y nuestras redes oficiales"],
  seguridad: ["Nadie debe cobrarte por darte un empleo", "Aprende a reconocer una estafa antes de caer"],
  legal: ["Tus datos merecen reglas claras", "Lee cómo los cuidamos en Enlace Laboral"],
  observatorio: ["¿Cómo está el empleo en República Dominicana?", "Mira los números del mes: vacantes, sueldos y puestos más pedidos"],
};

export const frasesPagina = (id: string, nombre: string): Hacer => (c, enlace) => {
  const [gancho, detalle] = PAGINAS[id] ?? [nombre, "Míralo en Enlace Laboral"];
  const red = c === "fb" || c === "li", frase = detalle[0]!.toLowerCase() + detalle.slice(1);
  return armar(c, enlace, [
    ["pregunta", "Gancho", `*${gancho}*\n${detalle}`, red ? "Compártelo en tu perfil. A alguien de tus contactos le puede servir." : "Compártelo. A alguien le puede servir hoy."],
    ["favor", "Para reenviar", `Esto le puede servir a alguien que conoces.\n*${sano(nombre)}*: ${frase}`, red ? "Etiqueta a esa persona en los comentarios." : "Mándaselo ahora, antes de que se te olvide."],
    ["corta", "Corta", `*${gancho}*`, c === "fb" || c === "li" ? "Comparte." : "Pásalo."],
  ]);
};
export const frasesNota = (titulo: string): Hacer => (c, enlace) => { const t = sano(titulo), final = c === "fb" || c === "li" ? "Etiqueta a quien deba leerlo." : "Reenvíalo a quien deba leerlo."; return armar(c, enlace, [
  ["pregunta", "Invitación", `📖 *${t}*\nEstá explicado en palabras sencillas en «Entre líneas»`, final],
  ["opina", "Para conversar", `*${t}*\nLéelo y cuéntanos: ¿te ha pasado?`, final],
  ["favor", "Para reenviar", `¿A quién le mandarías esto?\n*${t}*`, final],
  ["corta", "Corta", `*${t}*`, c === "fb" || c === "li" ? "Comparte." : "Pásalo."],
]); };

/** La que toca hoy: cambia cada día y no es la misma en todas las piezas, para que el canal no se sienta repetido. */
export function fraseDeHoy(todas: Frase[], id: string): Frase {
  // La profesional solo entra al turno en LinkedIn, donde va primero.
  const frases = todas[0]?.id === "profesional" ? todas : todas.filter((f) => f.id !== "profesional");
  const dia = Math.floor((Date.now() - 4 * 3600e3) / 864e5);
  return frases[([...id].reduce((s, x) => (s * 31 + x.charCodeAt(0)) >>> 0, 7) + dia) % frases.length]!;
}
