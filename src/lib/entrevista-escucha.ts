import type { Pregunta } from "@/lib/entrevista";
import type { Vacante } from "@/lib/vacantes";

/**
 * Lo que la práctica en vivo entiende de una respuesta (24 dic 2026).
 * Todo corre en el navegador con reglas de palabras: no usa IA de pago, no envía la respuesta y no pone nota.
 */
export type Pieza = "contexto" | "accion" | "resultado" | "numero" | "pasos" | "motivo" | "cifra" | "pregunta";
export type Marca = { a: number; b: number; pieza: Pieza | "muletilla" | "duda" };
export type Clase = "historia" | "presentacion" | "hacer" | "interes" | "libre" | "salario" | "preguntar" | "ingles";
export type Mejora = { id: string; t: string; d: string; frase?: string; repregunta: string };
export type Analisis = { clase: Clase; palabras: number; ritmo: number | null; tiene: Pieza[]; faltan: Pieza[]; marcas: Marca[]; muletillas: { t: string; n: number }[]; bien: string; mejora: Mejora | null };

export const PIEZAS: Record<Pieza, string> = { contexto: "Dónde pasó", accion: "Qué hiciste tú", resultado: "En qué terminó", numero: "Un número", pasos: "Los pasos", motivo: "Por qué te interesa", cifra: "Un rango en pesos", pregunta: "Una pregunta" };

type Tok = { w: string; n: string; a: number; b: number };
const plano = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const partir = (t: string): Tok[] => { const out: Tok[] = [], re = /[\p{L}\p{N}]+(?:[.,]\d+)*/gu; let m: RegExpExecArray | null; while ((m = re.exec(t))) out.push({ w: m[0].toLowerCase(), n: plano(m[0]), a: m.index, b: m.index + m[0].length }); return out; };
const frases = (l: string) => l.split("|").map((x) => x.split(" "));
/** Busca frases (sin tildes) por palabras completas. */
function buscar(ts: Tok[], l: string[][]): { a: number; b: number; t: string }[] {
  const out: { a: number; b: number; t: string }[] = [];
  for (let i = 0; i < ts.length; i++) for (const f of l) if (f.every((p, j) => ts[i + j]?.n === p)) { out.push({ a: ts[i]!.a, b: ts[i + f.length - 1]!.b, t: f.join(" ") }); break; }
  return out;
}

const CONTEXTO = frases("en mi trabajo|en mi ultimo trabajo|en mi trabajo anterior|en mi empleo|trabajaba|trabaje|estuve|una vez|en una ocasion|un dia|hace un|hace una|hace dos|hace tres|el ano pasado|llevo|cuando trabajaba|cuando estaba|cuando era|donde trabajaba|mientras estudiaba|en la universidad|en la escuela|en el liceo|en mi pasantia|en una tienda|en una empresa|en un proyecto|como voluntario|como voluntaria|mi supervisor|mi supervisora|un cliente|una clienta|tengo experiencia");
const RESULTADO = frases("al final|gracias a eso|como resultado|el resultado|resulto|logre|logramos|se logro|se resolvio|quedo|quedaron|termino|aumento|aumentaron|subio|subieron|subimos|bajo un|bajaron|redujo|reduje|redujimos|mejoro|mejoraron|cumplimos|cumpli|desde entonces|el cliente volvio|me felicitaron|me ascendieron|aprendi|se fue contento|se fue contenta|se fue tranquilo|se fue tranquila|volvio a comprar|volvio a|recibio todo|volvieron|a tiempo|sin errores|quedo conforme|siguio comprando|se quedo|se entrego|llego completo|llegaron|recuperamos|recupere|ahorramos|ahorre");
const PASOS = frases("primero|lo primero|despues|luego|segundo|por ultimo|finalmente|reviso|revisaria|aviso|avisaria|pregunto|preguntaria|escucho|escucharia|verifico|verificaria|anoto|informo|informaria|reporto|reportaria|explico|explicaria|organizo|consulto|consultaria|ofrezco|ofreceria|llamo|llamaria|hago|haria|busco|buscaria|preparo|cuento|separo|hablo|hablaria|confirmo|registro|priorizo|propongo");
const MOTIVO = frases("me interesa|me gustaria|quiero|quisiera|busco|me gusta|me llama la atencion|me motiva|este puesto|esta empresa|esta vacante|aportar|crecer|aprender");
const PREGUNTAR = frases("que|cual|cuales|como|cuando|quien|cuantos|cuantas|cuanto|donde|me gustaria saber|quisiera saber|por que");
const CIFRA = frases("mil|pesos");
const NUM = new Set("dos tres cuatro cinco seis siete ocho nueve diez once doce quince veinte treinta cuarenta cincuenta sesenta setenta ochenta noventa cien ciento doscientos trescientos quinientos mil millon docena mitad doble".split(" "));
const MULETILLAS = frases("o sea|como que|eh|ehh|ehm|em|mmm|este este|tu sabes|ya tu sabes|tu me entiendes|me entiendes|basicamente|literalmente|digamos|y cosas asi|y todo eso");
const REPETIDAS = new Set(["entonces", "bueno", "pues", "nada", "verdad"]);
const DUDAS = frases("mas o menos|tal vez|quizas|quiza|creo que|un poquito|no tengo mucha experiencia|no soy muy bueno|no soy muy buena|yo solamente|solo era|lo unico es");
const MALO = frases("odio|odiaba|me botaron|chisme|chismes|por la paga|por el dinero|por los cuartos|por el cuarto|mi jefe era|mi jefa era|no se nada|pesimo|pesima|una porqueria");
const VACIAS = new Set("sobre donde cuando porque tambien muchas muchos mucho mucha todos todas desde hasta tiene tengo estaba estoy siempre trabajo trabajar trabajaba empresa cliente clientes puesto persona personas nosotros ellos entre otras otros algunos algunas quiero puedo hacer hacia hecho cosas tenia seria estar experiencia".split(" "));

// Pasado en primera persona: «organicé», «atendí», «hice». El futuro («haré») no cuenta como algo que ya hiciste.
const IRREGULARES = new Set("hice puse fui tuve dije traje pude conduje propuse di vi estuve supe quise".split(" "));
const SIN_TILDE = new Set("logre organice ayude revise prepare cree arregle llame hable explique resolvi atendi vendi mejore cumpli entregue aprendi trabaje busque lleve cambie termine empece converse ofreci coordine supervise entrene ordene conte verifique propuse decidi pregunte escuche reporte avise recupere reduje aumente".split(" "));
const NO_VERBO = new Set("aquí así allí ahí café también sé esté qué porqué josé bebé comité té mí sí casi ají maní bebé puré josé allá".split(" "));
const RE_OK = new Set("preparé separé reparé comparé esperé superé operé lideré generé recuperé cooperé miré retiré moderé aclaré declaré paré integré consideré tiré".split(" "));
const PRESENTE = new Set("mande ordene conte cree reporte".split(" "));
const esAccion = (t: Tok, ant?: Tok) => IRREGULARES.has(t.w) || (/[éí]$/.test(t.w) && t.w.length > 3 && !NO_VERBO.has(t.w) && (!/[aei]ré$/.test(t.w) || RE_OK.has(t.w))) || (SIN_TILDE.has(t.w) && !(PRESENTE.has(t.w) && ["que", "el", "un", "este", "mi", "su"].includes(ant?.n ?? "")));

export function claseDe(q: Pregunta): Clase {
  if (q.id === "t-ingles") return "ingles";
  if (q.tipo === "salario") return "salario";
  if (q.id === "g10") return "preguntar";
  if (q.id === "g1") return "presentacion";
  if (q.id === "g2" || q.id === "g9") return "interes";
  if (["g5", "g8", "t-turnos", "t-ruta"].includes(q.id)) return "libre"; // aquí basta con contestar claro: no se pide ejemplo
  return q.tipo === "historia" || /cu[eé]ntame|una vez|alguna vez/i.test(q.p) ? "historia" : "hacer";
}
const ESPERA: Record<Clase, Pieza[]> = { historia: ["contexto", "accion", "resultado", "numero"], presentacion: ["contexto", "numero", "motivo"], hacer: ["pasos", "accion"], interes: ["motivo"], libre: [], salario: ["cifra"], preguntar: ["pregunta"], ingles: [] };
const LARGO: Record<Clase, [number, number]> = { historia: [40, 210], presentacion: [35, 190], hacer: [22, 180], interes: [20, 150], libre: [14, 130], salario: [5, 120], preguntar: [5, 100], ingles: [15, 200] };

export function analizar(q: Pregunta, texto: string, segundos = 0): Analisis {
  const clase = claseDe(q), ts = partir(texto), palabras = ts.length, marcas: Marca[] = [];
  const ritmo = segundos >= 8 && palabras >= 12 ? Math.round(palabras / (segundos / 60)) : null;
  const pon = (pieza: Marca["pieza"], l: { a: number; b: number }[]) => l.forEach(({ a, b }) => { if (!marcas.some((m) => a < m.b && b > m.a)) marcas.push({ a, b, pieza }); });
  const espera = ESPERA[clase], quiere = (p: Pieza) => espera.includes(p);
  const tiene = new Set<Pieza>();
  const halla = (p: Pieza, l: { a: number; b: number }[]) => { if (l.length) { tiene.add(p); if (quiere(p)) pon(p, l); } };
  const enIngles = clase === "ingles";

  const muletas = new Map<string, number>(), sumar = (t: string, n = 1) => muletas.set(t, (muletas.get(t) ?? 0) + n);
  const dudas = enIngles ? [] : buscar(ts, DUDAS), malo = enIngles ? [] : buscar(ts, MALO);
  if (!enIngles) {
    halla("resultado", buscar(ts, RESULTADO)); halla("contexto", buscar(ts, CONTEXTO));
    halla("accion", ts.filter((t, i) => esAccion(t, ts[i - 1])));
    halla("numero", ts.filter((t) => /\d/.test(t.w) || NUM.has(t.n)));
    halla("pasos", buscar(ts, PASOS)); halla("motivo", buscar(ts, MOTIVO));
    halla("cifra", [...ts.filter((t) => /^\d{1,3}([.,]\d{3})+$|^\d{4,6}$/.test(t.w)), ...(ts.some((t) => /\d/.test(t.w) || (NUM.has(t.n) && t.n !== "mil")) ? buscar(ts, CIFRA) : [])]);
    if (clase === "preguntar" && (texto.includes("?") || buscar(ts, PREGUNTAR).length)) halla("pregunta", buscar(ts, PREGUNTAR).slice(0, 3));
    const m = buscar(ts, MULETILLAS); pon("muletilla", m); m.forEach((x) => sumar(x.t === "este este" ? "este…" : x.t));
    const cuenta = new Map<string, number>(); ts.forEach((t) => cuenta.set(t.n, (cuenta.get(t.n) ?? 0) + 1));
    cuenta.forEach((n, w) => { if ((REPETIDAS.has(w) && n >= 3) || (w.length >= 5 && n >= 5 && !VACIAS.has(w) && !/\d/.test(w))) sumar(ts.find((t) => t.n === w)!.w, n); });
    pon("duda", dudas);
  }
  // En «¿qué harías?» basta con un ejemplo real: contarlo en pasado también cuenta como decir los pasos.
  if (clase === "hacer" && tiene.has("accion")) tiene.add("pasos");
  const faltan = espera.filter((p) => !tiene.has(p));
  const muletillas = [...muletas].map(([t, n]) => ({ t, n })).sort((a, b) => b.n - a.n), totalM = muletillas.reduce((s, x) => s + x.n, 0);
  const [min, max] = LARGO[clase], colectivo = ts.some((t) => /(amos|imos)$/.test(t.n) && t.n.length > 5), falta = (p: Pieza) => faltan.includes(p);

  let mejora: Mejora | null = null;
  const m = (id: string, t: string, d: string, repregunta: string, frase?: string) => { mejora ??= { id, t, d, repregunta, frase }; };
  if (malo.length) m("malo", `Cambia «${malo[0]!.t}»`, "Hablar mal de otro trabajo o decir que es solo por dinero deja dudas sobre ti.", "¿Y qué te gustaría encontrar aquí?", "Aprendí mucho ahí y ahora busco…");
  if (falta("cifra")) m("cifra", "Di un número", "Si no das un rango, la empresa pone el suyo.", "Necesito un número para avanzar. ¿Qué rango tienes en mente?", "Por lo que he visto para este puesto, busco entre … y … mensuales.");
  if (falta("pregunta")) m("pregunta", "Pregunta algo", "Quedarte sin preguntas suena a poco interés.", "¿Entonces no quieres saber nada del puesto?", "¿Qué espera la empresa de la persona en los primeros tres meses?");
  if (palabras < min) m("corta", "Desarróllala un poco más", clase === "hacer" ? "Cuenta los pasos y un ejemplo tuyo. Con 30 segundos basta." : clase === "salario" ? "Di de dónde sale tu número y qué incluye." : clase === "interes" || clase === "libre" ? "Dos o tres frases más y queda completa." : clase === "preguntar" ? "Con una pregunta completa basta." : "Se quedó corta. Entre 45 segundos y minuto y medio va bien.", clase === "historia" ? "Dame más detalles. ¿Qué pasó exactamente?" : clase === "interes" || clase === "libre" ? "Cuéntame un poco más." : "Cuéntame un poco más. ¿Me das un ejemplo?", clase === "ingles" ? "In my last job, I was in charge of…" : clase === "salario" ? "Busco entre … y …, según los beneficios." : clase === "interes" || clase === "libre" ? "Además…" : "Por ejemplo, una vez…");
  if (clase === "historia" && falta("accion") && colectivo) m("tu", "Di qué hiciste tú", "Hablaste del equipo. Te están evaluando a ti.", "Me hablas del equipo. ¿Qué hiciste tú?", "Yo me encargué de…");
  if (clase === "historia" && falta("accion")) m("accion", "Di qué hiciste tú", "Se entiende el problema, falta tu parte.", "¿Y qué hiciste tú?", "Lo que hice fue…");
  if (falta("resultado")) m("resultado", "Cuenta en qué terminó", "Es la parte que más se olvida y la que más se recuerda.", "¿Y en qué terminó eso?", "Al final, eso hizo que…");
  if (clase === "hacer" && falta("accion")) m("ejemplo", "Pon un ejemplo tuyo", "Decir lo que harías está bien. Contar que ya lo hiciste convence más.", "¿Te ha pasado de verdad? Cuéntame esa vez.", "Eso me pasó en mi trabajo anterior. Lo que hice fue…");
  if (falta("contexto")) m("contexto", clase === "presentacion" ? "Nombra tu experiencia" : "Di dónde pasó", "Una frase basta para que la otra persona se ubique.", "¿Dónde fue eso y qué hacías ahí?", clase === "presentacion" ? "Llevo … trabajando en…" : "Cuando trabajaba en…");
  if (falta("motivo")) m("motivo", "Cierra con este puesto", "Termina diciendo por qué te interesa. Así tu historia apunta a la vacante.", "¿Y por qué te interesa este puesto?", "Me interesa este puesto porque…");
  if (falta("numero")) m("numero", "Ponle un número", "Clientes, personas, meses o pesos. Un número hace creíble la historia.", "¿De cuántos clientes, personas o pesos hablamos?", "Eran unos … clientes al día.");
  if (palabras > max) m("larga", "Recórtala", "Pasa de minuto y medio y se pierde la atención. Quita lo que no cambia la historia.", "Si me lo resumes en dos frases, ¿qué me dirías?");
  if (totalM >= 4 && totalM / Math.max(palabras, 1) > .025) m("muletillas", `Baja los «${muletillas[0]!.t}»`, "Cuando venga uno, haz una pausa. El silencio de un segundo se oye bien.", "");
  if (dudas.length) m("dudas", `Dilo sin «${dudas[0]!.t}»`, "Esa frase le quita fuerza a algo que sí sabes hacer.", "");
  if (ritmo !== null && ritmo > 195) m("ritmo", "Habla un poco más despacio", `Ibas a unas ${ritmo} palabras por minuto. Respira al terminar cada idea.`, "");

  const n = tiene.size, bien = enIngles ? "Contestaste en inglés sin pasarte al español para salir del paso. Eso es lo que quieren oír."
    : clase === "salario" && tiene.has("cifra") ? "Diste una cifra clara y no la dejaste en manos de la empresa."
    : clase === "preguntar" && tiene.has("pregunta") ? "Preguntaste, y eso muestra interés real."
    : tiene.has("resultado") && tiene.has("accion") ? "Contaste qué hiciste y en qué terminó. Eso se recuerda."
    : tiene.has("accion") ? "Hablaste de algo que hiciste de verdad."
    : tiene.has("numero") && quiere("numero") ? "Usaste un número, y eso da confianza."
    : tiene.has("pasos") && clase === "hacer" ? "Explicaste cómo lo harías, paso a paso."
    : palabras >= min && palabras <= max ? "Buen largo: se escucha completa sin cansar."
    : n ? "Empezaste por algo concreto." : "Ya la dijiste en voz alta una vez. La segunda sale mejor.";
  return { clase, palabras, ritmo, tiene: espera.filter((p) => tiene.has(p)), faltan, marcas: marcas.sort((a, b) => a.a - b.a), muletillas, bien, mejora };
}

/** La repregunta del entrevistador, si la respuesta la pide. Con el salario presiona aunque la persona ya haya dado su cifra. */
export function repregunta(a: Analisis): string | null {
  if (a.clase === "ingles") return null;
  if (a.clase === "salario" && a.tiene.includes("cifra")) return "Está un poco por encima de lo que teníamos pensado. ¿Qué tan flexible eres?";
  return a.mejora?.repregunta || null;
}

/* ---------- Preguntas que salen de lo que pide una vacante ---------- */
const TEMAS: { id: string; re: RegExp; k: string; p: string; buscan: string; como: string; tipo?: Pregunta["tipo"] }[] = [
  { id: "ingles", re: /\bingl[eé]s\b|\bbiling[uü]e|\benglish\b/i, k: "Inglés", p: "This position requires English. Tell me about your last job.", buscan: "Que puedas sostener una conversación. Un acento no resta.", como: "Contesta en inglés con frases cortas: dónde trabajabas, qué hacías y qué te gustaba. Si no entiendes algo, pide que te lo repitan." },
  { id: "liderar", re: /lideraz|supervisi[oó]n de personal|manejo de personal|supervisando equipos|equipo a cargo|personal a cargo/i, k: "Manejar personal", p: "Cuéntame de una vez que tuviste que corregir a alguien de tu equipo.", buscan: "Que corrijas a tiempo y con respeto.", como: "Di qué pasaba, cómo se lo dijiste en privado y qué cambió después.", tipo: "historia" },
  { id: "excel", re: /\bexcel\b/i, k: "Excel", p: "Aquí se usa mucho Excel. ¿Qué has hecho tú con él?", buscan: "Tu nivel real, con algo que ya hiciste.", como: "Nombra un archivo que hiciste, para qué servía y qué usaste: tablas dinámicas, fórmulas o filtros. Si tu nivel es básico, dilo y cuenta qué estás practicando." },
  { id: "cliente", re: /(servicio|atenci[oó]n|orientaci[oó]n|trato) al cliente|trato con (el )?p[uú]blico/i, k: "Trato al cliente", p: "Cuéntame de una vez que atendiste a un cliente molesto.", buscan: "Calma, y que resuelvas sin inventar.", como: "Qué le pasaba, cómo lo escuchaste, qué le ofreciste y cómo se fue.", tipo: "historia" },
  { id: "ventas", re: /cumplimiento de metas|metas de ventas|t[eé]cnicas de ventas|experiencia en ventas|cierre de ventas/i, k: "Ventas y metas", p: "Cuéntame de una meta que te costó cumplir.", buscan: "Que conozcas tus números y no te rindas a mitad de mes.", como: "Di la meta, cómo ibas, qué cambiaste y en cuánto cerraste.", tipo: "historia" },
  { id: "inventario", re: /inventario/i, k: "Inventario", p: "¿Cómo has llevado un inventario?", buscan: "Orden, y que no cuadres los números a mano.", como: "Di cada cuánto contabas, con qué sistema y qué hacías cuando algo no cuadraba." },
  { id: "turnos", re: /turnos? rotativ|horario rotativ|fines? de semana|turno nocturno|feriados/i, k: "Turnos", p: "Este puesto tiene turnos rotativos. ¿Cómo te organizarías?", buscan: "Que lo hayas pensado antes de decir que sí.", como: "Di qué horarios puedes cumplir, cómo llegas y cómo sales de noche. Si hay un día que no puedes, dilo ahora." },
  { id: "ruta", re: /licencia (de )?conducir|licencia categor|licencia cat/i, k: "Licencia", p: "¿Qué vehículos has manejado y en qué rutas?", buscan: "Categoría vigente y prudencia.", como: "Di tu categoría, los vehículos, las rutas y cómo cuidas el vehículo." },
  { id: "presion", re: /bajo presi[oó]n/i, k: "Presión", p: "Cuéntame de un día en que se te juntó todo. ¿Qué hiciste?", buscan: "Que sepas escoger qué va primero.", como: "Di qué se juntó, qué atendiste primero, qué dejaste para después y cómo cerraste el día.", tipo: "historia" },
  { id: "equipo", re: /trabajo en equipo/i, k: "Trabajo en equipo", p: "Cuéntame de una vez que no estabas de acuerdo con un compañero.", buscan: "Que resuelvas hablando, sin echar culpas.", como: "Di en qué no coincidían, qué le dijiste y en qué quedaron. Sin hablar mal de la otra persona.", tipo: "historia" },
  { id: "orden", re: /organizad[oa]|planificaci[oó]n|capacidad de organizaci[oó]n/i, k: "Organización", p: "¿Cómo te organizas cuando tienes varias cosas para el mismo día?", buscan: "Un método, aunque sea una libreta.", como: "Explica cómo anotas, cómo decides qué va primero y pon un ejemplo de un día real." },
  { id: "comunicacion", re: /comunicaci[oó]n/i, k: "Comunicación", p: "Cuéntame de una vez que hubo un malentendido en el trabajo.", buscan: "Que aclares a tiempo.", como: "Di qué se entendió mal, cómo lo aclaraste y qué haces ahora para evitarlo.", tipo: "historia" },
];
export type Tema = { k: string; q: Pregunta };
/** Solo mira los requisitos y el título: la descripción habla también de la empresa y daría temas que no se piden. */
export function temasDe(v: Pick<Vacante, "titulo" | "requisitos">): Tema[] {
  const t = [v.titulo, ...(v.requisitos ?? [])].join(" · ");
  return TEMAS.filter((x) => x.re.test(t)).map((x) => ({ k: x.k, q: { id: `t-${x.id}`, p: x.p, buscan: x.buscan, como: x.como, tipo: x.tipo } }));
}

/* ---------- Oído y voz del navegador ---------- */
type Oido = { lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void; abort: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error?: string }) => void) | null };
const fabrica = (): (new () => Oido) | undefined => { if (typeof window === "undefined") return undefined; const w = window as unknown as { SpeechRecognition?: new () => Oido; webkitSpeechRecognition?: new () => Oido }; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };
export const hayOido = () => !!fabrica();
const junta = (a: string, b: string) => `${a} ${b}`.replace(/\s+/g, " ").trim();
/** Chrome en Android repite lo ya dicho en cada resultado: si el nuevo empieza igual, reemplaza en vez de sumar. */
export function unirResultados(l: string[]): string {
  return l.reduce((acc, x) => { const t = x.trim(); if (!t) return acc; const p = plano(t), q = plano(acc); return !acc || p.startsWith(q) ? t : q.endsWith(p) ? acc : junta(acc, t); }, "");
}
export type Dictado = { parar: () => void; soltar: () => void };
/** Escucha hasta que la persona toque «Terminé». Si el navegador se corta en una pausa, sigue solo. */
export function escuchar(o: { lang: string; previo?: string; onTexto: (t: string) => void; onFin: () => void; onError: (t: string) => void }): Dictado | null {
  const F = fabrica(); if (!F) return null;
  let fijo = o.previo?.trim() ?? "", actual = "", querer = true, vivo = true, vacios = 0, desde = 0, r: Oido;
  const fin = () => { if (vivo) { vivo = false; o.onFin(); } };
  const arrancar = () => {
    r = new F(); r.lang = o.lang; r.continuous = true; r.interimResults = true; desde = Date.now();
    r.onresult = (e) => { if (!vivo) return; vacios = 0; actual = unirResultados(Array.from(e.results).map((x) => x[0]!.transcript)); o.onTexto(junta(fijo, actual)); };
    r.onerror = (e) => {
      if (!vivo || e.error === "aborted" || e.error === "no-speech") return;
      querer = false;
      o.onError(e.error === "not-allowed" || e.error === "service-not-allowed" ? "El navegador no tiene permiso para usar el micrófono. Puedes escribir tu respuesta." : e.error === "network" ? "Para escucharte hace falta internet. Puedes escribir tu respuesta." : "Aquí no pude escucharte. Puedes escribir tu respuesta.");
    };
    r.onend = () => {
      if (!vivo) return;
      if (!actual && Date.now() - desde < 1200) vacios++;
      fijo = junta(fijo, actual); actual = "";
      if (querer && vacios < 4) { window.setTimeout(() => { if (!vivo) return; if (!querer) { fin(); return; } try { arrancar(); } catch { fin(); } }, 160); return; }
      if (querer) o.onError("No logré escucharte. Revisa el micrófono o escribe tu respuesta.");
      fin();
    };
    r.start();
  };
  try { arrancar(); } catch { return null; }
  return { parar: () => { querer = false; try { r.stop(); } catch { /* ya paró */ } window.setTimeout(fin, 1500); }, soltar: () => { vivo = false; querer = false; try { r.abort(); } catch { /* ya paró */ } } };
}

export const hayVoz = () => typeof window !== "undefined" && "speechSynthesis" in window;
export function callar() { if (hayVoz()) window.speechSynthesis.cancel(); }
/** Lee la pregunta con una voz del propio equipo. Prefiere español de la región. */
export function decir(texto: string, lang: "es" | "en", alTerminar: () => void): () => void {
  if (!hayVoz()) { alTerminar(); return () => {}; }
  const s = window.speechSynthesis; s.cancel();
  const orden = lang === "es" ? ["es-do", "es-us", "es-pr", "es-mx", "es-419", "es-co", "es"] : ["en-us", "en"];
  const voces = s.getVoices(), de = (p: string) => voces.find((v) => v.lang.toLowerCase().replace("_", "-").startsWith(p));
  const u = new SpeechSynthesisUtterance(texto), voz = orden.map(de).find(Boolean);
  u.lang = voz?.lang ?? (lang === "es" ? "es-US" : "en-US"); if (voz) u.voice = voz; u.rate = .98;
  let listo = false; const fin = () => { if (!listo) { listo = true; window.clearTimeout(t); alTerminar(); } };
  u.onend = fin; u.onerror = fin;
  // Hay equipos sin voces que nunca avisan que terminaron: el reloj evita que la entrevista se quede esperando.
  const t = window.setTimeout(fin, 2500 + texto.length * 95);
  s.speak(u);
  return () => { listo = true; window.clearTimeout(t); s.cancel(); };
}
