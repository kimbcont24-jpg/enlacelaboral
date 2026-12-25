import type { Pregunta } from "@/lib/entrevista";
import { EN_INGLES, SIGUE, porLoQueFalta } from "@/lib/entrevista-guion";
import { callarGrabada, hayGrabada, sonarGrabada } from "@/lib/nexa-voz";
import type { Vacante } from "@/lib/vacantes";

/**
 * Lo que la práctica en vivo entiende de una respuesta (24 dic 2026).
 * Todo corre en el navegador con reglas de palabras: no usa IA de pago, no envía la respuesta y no pone nota.
 */
export type Pieza = "contexto" | "accion" | "resultado" | "numero" | "pasos" | "motivo" | "cifra" | "pregunta";
export type Marca = { a: number; b: number; pieza: Pieza | "muletilla" | "duda" };
export type Clase = "historia" | "presentacion" | "hacer" | "prueba" | "mejorar" | "interes" | "libre" | "salario" | "preguntar" | "ingles";
export type Mejora = { id: string; t: string; d: string; frase?: string };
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

const CONTEXTO = frases("en mi trabajo|en mi ultimo trabajo|en mi trabajo anterior|en mi empleo|trabajaba|trabaje|estuve|una vez|en una ocasion|un dia|hace un|hace una|hace dos|hace tres|el ano pasado|llevo un|llevo dos|llevo tres|llevo cuatro|llevo cinco|llevo seis|llevo siete|llevo ocho|llevo diez|llevo mas|llevo casi|llevo varios|llevo muchos|cuando trabajaba|cuando estaba|cuando era|donde trabajaba|mientras estudiaba|en la universidad|en la escuela|en el liceo|en mi pasantia|en una tienda|en una empresa|en un proyecto|como voluntario|como voluntaria|mi supervisor|mi supervisora|un cliente|una clienta|tengo experiencia|graduada|graduado|anos en|anos de|anos trabajando|anos como|meses trabajando|meses en|un domingo|un martes|un miercoles|un jueves|un companero|una companera|una senora|un senor|en el colmado|en la tienda|en el hotel|en el call center|en un call center|en un hotel|en un banco|en un restaurante|en una clinica|en una distribuidora|en una fabrica|en el almacen|en la oficina|en mi casa|en la iglesia|en el barrio|en la pasantia|en ese tiempo|en esa empresa|en la empresa|en el banco|en la clinica|en el hospital|en la zona franca|cuando entre|cuando empece|un viernes|un lunes|un sabado|una noche|una manana|una tarde|ese dia|hace poco|resulta que|estudio");
const RESULTADO = frases("desde ahi|desde ese dia|al final|gracias a eso|como resultado|el resultado|resulto|logre|logramos|se logro|se resolvio|quedo|quedaron|termino|aumento|aumentaron|subio|subieron|subimos|bajo un|bajaron|redujo|reduje|redujimos|mejoro|mejoraron|cumplimos|cumpli|desde entonces|el cliente volvio|me felicitaron|me ascendieron|aprendi|se fue contento|se fue contenta|se fue tranquilo|se fue tranquila|volvio a comprar|volvio a|recibio todo|volvieron|llego a tiempo|llegaron a tiempo|se entrego a tiempo|terminamos a tiempo|sin errores|dar las gracias|se pudo|pudimos|me dieron las gracias|me dio las gracias|quedamos|se vendio|vendimos|salio bien|todo salio|no se perdio|no volvio a pasar|ya no pasa|me renovaron|ganamos|aprobe|aprobaron|lo aprobaron|se calmo|pudo entrar|se arreglo|no hubo|cerre|cerramos|quedo conforme|siguio comprando|se quedo|se entrego|llego completo|llegaron|recuperamos|recupere|ahorramos|ahorre");
const PASOS = frases("salgo|cojo|pido|comparo|aparto|le aviso|estoy tratando|estoy trabajando en|lo que hago|lo que haria|trato de|trataria de|empiezo por|empezaria por|me aseguro|me aseguraria|entrego|entregaria|separaria|contaria|le digo|le diria|le pido|le pediria|le doy|le daria|me disculpo|saludo|atiendo|atenderia|divido|limpio|guardo|apago|corto|bloqueo|documento|converso|muestro|envio|enviaria|corrijo|estoy tomando|estoy practicando|estoy aprendiendo|un curso|para mejorarlo|primero|lo primero|despues|luego|segundo|por ultimo|finalmente|reviso|revisaria|aviso|avisaria|pregunto|preguntaria|escucho|escucharia|verifico|verificaria|anoto|informo|informaria|reporto|reportaria|explico|explicaria|organizo|consulto|consultaria|ofrezco|ofreceria|llamo|llamaria|hago|haria|busco|buscaria|preparo|cuento|separo|hablo|hablaria|confirmo|registro|priorizo|propongo");
const MOTIVO = frases("por eso aplique|por eso me postule|me veo|vi que|coincide con|me interesa|me gustaria|quiero|quisiera|busco|me gusta|me llama la atencion|me motiva|este puesto|esta empresa|esta vacante|aportar|crecer|aprender");
const PREGUNTAR = frases("que|cual|cuales|como|cuando|quien|cuantos|cuantas|cuanto|donde|me gustaria saber|quisiera saber|por que");
const CIFRA = frases("mil|pesos");
/** Así se cuenta hablando: «lo que hice fue», «me tocó», «yo atendía». */
const ACCION_ORAL = frases("me puse a|me toco|me encargaba|yo atendia|yo hacia|yo llevaba|yo preparaba|yo limpiaba|yo manejaba|yo vendia|yo cobraba|yo revisaba|yo organizaba|yo ayudaba|le di|les di|me quede|me fui a|me sente|yo mismo|yo misma");
const NUM = new Set("dos tres cuatro cinco seis siete ocho nueve diez once doce quince veinte treinta cuarenta cincuenta sesenta setenta ochenta noventa cien ciento doscientos trescientos quinientos mil millon docena mitad doble".split(" "));
const MULETILLAS = frases("o sea|como que|eh|ehh|ehm|em|mmm|este este|tu sabes|ya tu sabes|tu me entiendes|me entiendes|basicamente|literalmente|digamos|que se yo|o sea que|y cosas asi|y todo eso");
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

/** Preguntas de información: basta con contestar claro. Pedir un ejemplo aquí sería injusto. */
const LIBRES = new Set("ventas2 cliente1 g3 g8 g13 g14 g15 t-turnos t-ruta t-estudia t-viajar ventas0 almacen1 admin1 contabilidad1 chofer2 turismo1 tecnologia1 produccion1 produccion3 mantenimiento1 ingenieria2 seguridad3 limpieza1 primer0 primer1 primer3".split(" "));
export function claseDe(q: Pregunta): Clase {
  if (q.id === "t-ingles") return "ingles";
  if (q.tipo === "salario") return "salario";
  if (q.id === "g10") return "preguntar";
  if (q.id === "g1") return "presentacion";
  if (["g2", "g9", "g17"].includes(q.id)) return "interes";
  if (["g4", "g12", "g16"].includes(q.id)) return "prueba";
  if (q.id === "g5") return "mejorar";
  if (LIBRES.has(q.id)) return "libre";
  return q.tipo === "historia" || /cu[eé]ntame|una vez|alguna vez/i.test(q.p) ? "historia" : "hacer";
}
const ESPERA: Record<Clase, Pieza[]> = { historia: ["contexto", "accion", "resultado", "numero"], presentacion: ["contexto", "numero", "motivo"], hacer: ["pasos"], prueba: ["accion"], mejorar: ["pasos"], interes: ["motivo"], libre: [], salario: ["cifra"], preguntar: ["pregunta"], ingles: [] };
const LARGO: Record<Clase, [number, number]> = { historia: [40, 210], presentacion: [35, 190], hacer: [18, 180], prueba: [18, 170], mejorar: [14, 150], interes: [20, 150], libre: [9, 130], salario: [5, 120], preguntar: [5, 100], ingles: [15, 200] };

export function analizar(q: Pregunta, texto: string, segundos = 0, primera = false): Analisis {
  const clase = claseDe(q), ts = partir(texto), palabras = ts.length, marcas: Marca[] = [];
  const ritmo = segundos >= 8 && palabras >= 12 ? Math.round(palabras / (segundos / 60)) : null;
  const pon = (pieza: Marca["pieza"], l: { a: number; b: number }[]) => l.forEach(({ a, b }) => { if (!marcas.some((m) => a < m.b && b > m.a)) marcas.push({ a, b, pieza }); });
  const espera = ESPERA[clase], quiere = (p: Pieza) => espera.includes(p) || (clase === "hacer" && p === "accion");
  const tiene = new Set<Pieza>();
  const halla = (p: Pieza, l: { a: number; b: number }[]) => { if (l.length) { tiene.add(p); if (quiere(p)) pon(p, l); } };
  const enIngles = clase === "ingles";

  const muletas = new Map<string, number>(), sumar = (t: string, n = 1) => muletas.set(t, (muletas.get(t) ?? 0) + n);
  const dudas = enIngles ? [] : buscar(ts, DUDAS), malo = enIngles ? [] : buscar(ts, MALO);
  if (!enIngles) {
    halla("resultado", buscar(ts, RESULTADO)); halla("contexto", buscar(ts, CONTEXTO));
    halla("accion", [...buscar(ts, ACCION_ORAL), ...ts.filter((t, i) => esAccion(t, ts[i - 1]))]);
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
  if ((clase === "hacer" || clase === "mejorar") && tiene.has("accion")) tiene.add("pasos");
  const faltan = espera.filter((p) => !tiene.has(p));
  const muletillas = [...muletas].map(([t, n]) => ({ t, n })).sort((a, b) => b.n - a.n), totalM = muletillas.reduce((s, x) => s + x.n, 0);
  const [min, max] = LARGO[clase], colectivo = ts.some((t) => /(amos|imos)$/.test(t.n) && t.n.length > 5), falta = (p: Pieza) => faltan.includes(p);

  let mejora: Mejora | null = null;
  const m = (id: string, t: string, d: string, frase?: string) => { mejora ??= { id, t, d, frase }; };
  if (malo.length) m("malo", `Cambia «${malo[0]!.t}»`, "Hablar mal de otro trabajo o decir que es solo por dinero deja dudas sobre ti.", "Aprendí mucho ahí y ahora busco…");
  if (falta("cifra")) m("cifra", "Di un número", "Si no das un rango, la empresa pone el suyo.", "Por lo que he visto para este puesto, busco entre … y … mensuales.");
  if (falta("pregunta")) m("pregunta", "Pregunta algo", "Quedarte sin preguntas suena a poco interés.", "¿Qué espera la empresa de la persona en los primeros tres meses?");
  // Corta de verdad va primero. Si se pasó por poco, importa más lo que falta contar; y si no falta nada, no está corta.
  const corta = () => m("corta", "Desarróllala un poco más", clase === "hacer" ? "Cuenta los pasos y un ejemplo tuyo. Con 30 segundos basta." : clase === "salario" ? "Di de dónde sale tu número y qué incluye." : clase === "interes" || clase === "libre" ? "Dos o tres frases más y queda completa." : clase === "preguntar" ? "Con una pregunta completa basta." : "Se quedó corta. Entre 45 segundos y minuto y medio va bien.", clase === "ingles" ? "In my last job, I was in charge of…" : clase === "salario" ? "Busco entre … y …, según los beneficios." : clase === "interes" || clase === "libre" ? "Además…" : "Por ejemplo, una vez…");
  if (palabras < min * .6) corta();
  if (clase === "historia" && falta("accion") && colectivo) m("tu", "Di qué hiciste tú", "Hablaste del equipo. Te están evaluando a ti.", "Yo me encargué de…");
  if (clase === "historia" && falta("accion")) m("accion", "Di qué hiciste tú", "Se entiende el problema, falta tu parte.", "Lo que hice fue…");
  if (falta("resultado")) m("resultado", "Cuenta en qué terminó", "Es la parte que más se olvida y la que más se recuerda.", "Al final, eso hizo que…");
  if (clase === "prueba" && falta("accion")) m("prueba", "Demuéstralo con algo que hiciste", "Decir que eres responsable no convence. Contar cuándo lo fuiste, sí.", primera ? "En la escuela me tocó… y lo que hice fue…" : "Por ejemplo, en mi trabajo anterior…");
  if (clase === "mejorar" && falta("pasos")) m("mejorar", "Di qué haces para mejorarla", "Reconocerla está bien. Lo que tranquiliza es saber que ya la estás trabajando.", "Para mejorarlo, estoy…");
  if (clase === "hacer" && falta("pasos")) m("pasos", "Di qué harías primero", "Cuenta los pasos en orden, aunque sean dos.", "Lo primero que hago es… y después…");
  if (falta("contexto")) m("contexto", clase === "presentacion" ? (primera ? "Di qué has estudiado o hecho" : "Nombra tu experiencia") : "Di dónde pasó", "Una frase basta para que la otra persona se ubique.", clase === "presentacion" ? primera ? "Estudio … y he aprendido a…" : "Llevo … trabajando en…" : primera ? "Cuando estaba en…" : "Cuando trabajaba en…");
  if (falta("motivo")) m("motivo", "Cierra con este puesto", "Termina diciendo por qué te interesa. Así tu historia apunta a la vacante.", "Me interesa este puesto porque…");
  if (falta("numero")) m("numero", "Ponle un número", "Clientes, personas, meses o pesos. Un número hace creíble la historia.", "Eran unos … clientes al día.");
  if (palabras < min && !(espera.length && !faltan.length)) corta();
  if (palabras > max) m("larga", "Recórtala", "Pasa de minuto y medio y se pierde la atención. Quita lo que no cambia la historia.");
  if (totalM >= 4 && totalM / Math.max(palabras, 1) > .025) m("muletillas", `Baja los «${muletillas[0]!.t}»`, "Cuando venga uno, haz una pausa. El silencio de un segundo se oye bien.");
  if (dudas.length) m("dudas", `Dilo sin «${dudas[0]!.t}»`, "Esa frase le quita fuerza a algo que sí sabes hacer.");
  if (ritmo !== null && ritmo > 195) m("ritmo", "Habla un poco más despacio", `Ibas a unas ${ritmo} palabras por minuto. Respira al terminar cada idea.`);

  // Contar los pasos ya responde la pregunta. El ejemplo es lo que la distingue de las demás.
  if (clase === "hacer" && !tiene.has("accion")) m("ejemplo", "Súmale un ejemplo tuyo", primera ? "Sirve uno de la escuela, de tu casa o de un trabajito." : "Contar que ya lo hiciste convence más que decir lo que harías.", primera ? "Algo parecido me pasó en la escuela. Lo que hice fue…" : "Eso me pasó en mi trabajo anterior. Lo que hice fue…");
  const n = tiene.size, bien = enIngles ? "Contestaste en inglés sin pasarte al español para salir del paso. Eso es lo que quieren oír."
    : clase === "salario" && tiene.has("cifra") ? "Diste una cifra clara y no la dejaste en manos de la empresa."
    : clase === "preguntar" && tiene.has("pregunta") ? "Preguntaste, y eso muestra interés real."
    : tiene.has("resultado") && tiene.has("accion") ? "Contaste qué hiciste y en qué terminó. Eso se recuerda."
    : tiene.has("accion") ? "Hablaste de algo que hiciste de verdad."
    : tiene.has("numero") && quiere("numero") ? "Usaste un número, y eso da confianza."
    : tiene.has("pasos") && clase === "hacer" ? "Explicaste cómo lo harías, paso a paso."
    : palabras >= min && palabras <= max ? "Buen largo: se escucha completa sin cansar."
    : n ? "Empezaste por algo concreto." : "Ya la dijiste en voz alta una vez. La segunda sale mejor.";
  return { clase, palabras, ritmo, tiene: [...espera, ...(clase === "hacer" ? (["accion"] as Pieza[]) : [])].filter((p) => tiene.has(p)), faltan, marcas: marcas.sort((a, b) => a.a - b.a), muletillas, bien, mejora };
}

/** La repregunta: primero lo que de verdad falta; si la respuesta está completa, la que haría alguien con experiencia. */
const URGE = new Set(["malo", "cifra", "pregunta", "corta", "tu", "accion", "resultado", "prueba", "mejorar", "pasos"]);
export function repregunta(q: Pregunta, a: Analisis, i: number): { t: string; ingles?: boolean } | null {
  if (a.clase === "ingles") return null;
  const id = a.mejora?.id === "pasos" ? "corta" : a.mejora?.id ?? "", propia = SIGUE[q.id];
  const t = URGE.has(a.mejora?.id ?? "") ? porLoQueFalta(id, i) : propia ?? porLoQueFalta(id, i);
  return t ? { t, ingles: t === propia && EN_INGLES.has(q.id) } : null;
}

/* ---------- Preguntas que salen de lo que pide una vacante ---------- */
export const TEMAS: { id: string; re: RegExp; k: string; p: string; buscan: string; como: string; tipo?: Pregunta["tipo"] }[] = [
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
  { id: "conta", re: /conciliaci|estados financieros|ciclo contable|\bdgii\b|\bitbis\b|cuentas por (cobrar|pagar)/i, k: "Contabilidad", p: "¿Qué parte de la contabilidad has llevado tú, de principio a fin?", buscan: "Saber qué puedes hacer sin ayuda.", como: "Nombra lo que hacías cada mes, con qué sistema y para cuántas empresas o cuentas. Si solo apoyabas, dilo y cuenta en qué." },
  { id: "calidad", re: /(control|aseguramiento|est[aá]ndares|herramientas) de calidad|\biso ?\d|\bbpm\b|\bhaccp\b|inocuidad/i, k: "Calidad", p: "Cuéntame de una vez que algo no cumplía y tuviste que decirlo.", buscan: "Que no dejes pasar un error por evitar un problema.", como: "Di qué viste, a quién se lo dijiste, qué se hizo y qué se evitó.", tipo: "historia" },
  { id: "caja", re: /manejo de (efectivo|caja|dinero|valores)|cuadre de caja/i, k: "Manejo de efectivo", p: "¿Cómo te aseguras de que el dinero cuadre al final del día?", buscan: "Honestidad y método.", como: "Di cómo recibes, cómo cuentas, qué comprobantes guardas y qué haces si hay diferencia." },
  { id: "cocina", re: /manipulaci[oó]n de alimentos|experiencia en cocina|preparaci[oó]n de alimentos/i, k: "Cocina", p: "¿Qué cuidas tú para que un alimento salga seguro?", buscan: "Higiene sin que te supervisen.", como: "Habla de lavarte las manos, separar crudo y cocido, las temperaturas, las fechas y la limpieza de tu área." },
  { id: "sistemas", re: /\bsap\b|\berp\b|quickbooks|\bodoo\b|softland|sistemas? (contables?|de inventario|de facturaci)/i, k: "Sistemas", p: "¿Qué sistemas has usado y para qué?", buscan: "Tu nivel real, para saber cuánto entrenarte.", como: "Nombra el sistema y dos cosas que hacías en él. Si no conoces el de la vacante, di cuál parecido manejas y cuánto te tomó aprenderlo." },
  { id: "datos", re: /power bi|\bsql\b|an[aá]lisis de datos|\bkpi|indicadores/i, k: "Datos y reportes", p: "Cuéntame de un reporte tuyo que sirvió para tomar una decisión.", buscan: "Que entiendas para qué es el número.", como: "Di qué medías, qué viste, a quién se lo llevaste y qué cambió.", tipo: "historia" },
  { id: "negociar", re: /negociaci[oó]n/i, k: "Negociación", p: "Cuéntame de una negociación que cerraste.", buscan: "Preparación y saber ceder.", como: "Di qué quería cada parte, qué ofreciste, en qué cediste y en qué quedó.", tipo: "historia" },
  { id: "cobros", re: /gesti[oó]n de cobros?|recuperaci[oó]n de cartera|experiencia en cobros?/i, k: "Cobros", p: "¿Cómo le cobras a un cliente atrasado sin perderlo?", buscan: "Firmeza con respeto.", como: "Explica cómo preparas la llamada, qué dices, qué acuerdo ofreces y cómo das seguimiento." },
  { id: "iniciativa", re: /proactiv|iniciativa/i, k: "Iniciativa", p: "Cuéntame de algo que mejoraste sin que te lo pidieran.", buscan: "Que veas lo que hace falta.", como: "Di qué no funcionaba, qué cambiaste y qué se ganó con eso. Puede ser algo pequeño.", tipo: "historia" },
  { id: "detalle", re: /atenci[oó]n al detalle|detallista|meticulos/i, k: "Atención al detalle", p: "Cuéntame de un error que viste antes de que causara un problema.", buscan: "Que revises tu trabajo y el que recibes.", como: "Di qué estaba mal, cómo lo notaste y qué se evitó.", tipo: "historia" },
  { id: "estudia", re: /estudiante/i, k: "Estudios", p: "¿Cómo combinarías este trabajo con tus estudios?", buscan: "Que lo hayas pensado.", como: "Di qué días y horas tienes clases, qué horario puedes cumplir y qué harías en exámenes. Si ya terminaste, dilo." },
  { id: "viajar", re: /disponibilidad para viajar|viajar al interior/i, k: "Viajar", p: "Este puesto pide viajar. ¿Cómo lo ves?", buscan: "Que no sea un problema después.", como: "Di cada cuánto puedes viajar y si hay días que no. Pregunta si cubren transporte, dieta y hospedaje." },
  { id: "puntual", re: /puntual/i, k: "Puntualidad", p: "¿Qué haces tú para llegar siempre a tiempo?", buscan: "Que tengas un plan, además de buena intención.", como: "Di a qué hora sales, qué ruta usas, cuál es tu plan B y a quién avisas si pasa algo." },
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
  return l.reduce((acc, x) => { const t = x.trim(); if (!t) return acc; const p = plano(t), q = plano(acc); return !acc || p.startsWith(q) ? t : q.endsWith(p) ? acc : junta(acc, t); });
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
/** Voces de juguete que traen iPhone y Mac: leen, pero suenan a robot viejo. */
const FEAS = /\b(eddy|flo|grandma|grandpa|abuel[oa]|reed|rocko|sandy|shelley|albert|bubbles|jester|trinoids|whisper|zarvox|espeak)\b/i;
const ZONA: Record<string, number> = { "es-do": 60, "es-pr": 34, "es-cu": 32, "es-us": 30, "es-co": 28, "es-ve": 28, "es-pa": 28, "es-419": 26, "es-mx": 24, "es-es": 0, es: 0 };
/**
 * La mejor voz que tenga el equipo. Primero una dominicana; después, las naturales de la región.
 * Una voz natural de un país vecino suena mejor que una mecánica, y la de España queda de última.
 */
export function mejorVoz<V extends { name: string; lang: string }>(l: V[], lang: "es" | "en"): V | undefined {
  const puntos = (v: V) => {
    const c = v.lang.toLowerCase().replace("_", "-");
    return (lang === "en" ? (c === "en-us" ? 20 : 5) : ZONA[c] ?? 15) + (/natural|neural|premium|mejorada|enhanced|siri/i.test(v.name) ? 40 : /google|online/i.test(v.name) ? 25 : 0) - (FEAS.test(v.name) ? 90 : 0);
  };
  return l.filter((v) => v.lang.toLowerCase().startsWith(lang)).sort((a, b) => puntos(b) - puntos(a))[0];
}
/** Chrome entrega las voces un momento después de pedirlas: se piden al abrir para tenerlas listas. */
export function prepararVoces() { if (hayVoz()) window.speechSynthesis.getVoices(); }
export function callar() { callarGrabada(); if (hayVoz()) window.speechSynthesis.cancel(); }
/** Dice lo de Nexa: con su voz grabada si están todas las partes; si no, o si el audio falla, con la del equipo. */
export function decir(partes: string[], lang: "es" | "en", alTerminar: () => void): () => void {
  callar();
  if (!hayGrabada(partes)) return conVozDelEquipo(partes.join(" "), lang, alTerminar);
  let parar = () => {};
  const soltar = sonarGrabada(partes, alTerminar, () => { parar = conVozDelEquipo(partes.join(" "), lang, alTerminar); });
  return () => { soltar(); parar(); };
}
function conVozDelEquipo(texto: string, lang: "es" | "en", alTerminar: () => void): () => void {
  if (!hayVoz()) { alTerminar(); return () => {}; }
  const s = window.speechSynthesis; s.cancel();
  const u = new SpeechSynthesisUtterance(texto), voz = mejorVoz(s.getVoices(), lang);
  u.lang = voz?.lang ?? (lang === "es" ? "es-US" : "en-US"); if (voz) u.voice = voz;
  let listo = false; const fin = () => { if (!listo) { listo = true; window.clearTimeout(t); alTerminar(); } };
  u.onend = fin; u.onerror = fin;
  // Hay equipos sin voces que nunca avisan que terminaron: el reloj evita que la entrevista se quede esperando.
  const t = window.setTimeout(fin, 2500 + texto.length * 95);
  s.speak(u);
  return () => { listo = true; window.clearTimeout(t); s.cancel(); };
}
