/**
 * Lo que Nexa entiende (22 dic 2026). Son reglas, no IA de pago: corre en el navegador de la persona, no cuesta por uso
 * y no manda a ningún servidor lo que se escribe en el chat (solo se cuenta la palabra buscada, igual que en /vacantes).
 *
 * Se armó con lo que la gente escribió de verdad en el buscador del 29 nov al 22 dic: «conserje en bávaro»,
 * «trabajo que paguen 30 y pico», «cerca de mi», «comserje», «servicio al cliente o cajera», «desde casa».
 *
 * Regla de honestidad: Nexa nunca inventa. Los resultados salen del mismo filtro que /vacantes (el número del chat y el de
 * la página son el mismo), si corrige una palabra o quita un filtro lo dice, y cuando no sabe, lo dice y ofrece a una persona.
 */
import { palabras, relevancia, sinTildes } from "@/lib/buscar";
import { pesos, salarioNeto, VIGENCIA } from "@/lib/calculos";
import { MINUTOS_MAX, SITUACIONES, infoPrueba, pruebasParaPuesto } from "@/lib/insignias-datos";
import { CENTRO_PROVINCIA } from "@/lib/jornadas";
import { filtrosDeBusqueda, resultadosListado, type BusquedaListado } from "@/lib/listado";
import type { Vacante } from "@/lib/vacantes";
import { analizarOferta } from "@/lib/verificador";
import { PLUS_ACTIVO } from "@/lib/plus-flag";

export type Busqueda = Omit<BusquedaListado, "incl">;
export type Accion = "guia" | "neto" | "cerca" | "oferta" | "practica" | "cv" | "derechos";
/** `vac`: una pregunta sobre la vacante abierta (ver lib/nexa-saber). */
export type Chip = { t: string; b?: Busqueda; di?: string; hace?: Accion; vac?: string };
export type Enlace = { t: string; to: string; search?: Record<string, unknown>; hash?: string; fuera?: string };
export type Respuesta = { texto: string; puntos?: string[]; jobs?: Vacante[]; total?: number; busqueda?: Busqueda; chips?: Chip[]; enlaces?: Enlace[]; espera?: "neto" | "cerca" | "oferta" | "extra" | "vivo" | "insignia"; porque?: Record<string, string>; aplicar?: Vacante; sin?: string; noSupo?: boolean };

const plural = (n: number, uno: string, varios: string) => `${n.toLocaleString("es-DO")} ${n === 1 ? uno : varios}`;

/* ---------------- Lugares, como los dice la gente ---------------- */
// El orden importa: «Santiago Rodríguez» va antes que «Santiago».
const LUGARES: [RegExp, string][] = [
  [/\b(santiago rodriguez|sabaneta)\b/, "Santiago Rodríguez"],
  [/\b(santiago( de los caballeros)?|licey|tamboril|navarrete)\b/, "Santiago"],
  [/\b(distrito nacional|dn|piantini|naco|gazcue|zona colonial|bella vista)\b/, "Distrito Nacional"],
  [/\b(santo domingo( este| norte| oeste)?|la capital|sde|sdo|sdn|herrera|(los )?alcarrizos|villa mella|boca chica|los mina|sabana perdida|zona oriental|pantoja)\b/, "Santo Domingo"],
  [/\b((la )?altagracia|punta cana|bavaro|higuey|veron|cap cana|uvero alto)\b/, "La Altagracia (Punta Cana)"],
  [/\b(la romana|bayahibe)\b/, "La Romana"],
  [/\b(puerto plata|sosua|cabarete)\b/, "Puerto Plata"],
  [/\b(san cristobal|haina|bajos de haina)\b/, "San Cristóbal"],
  [/\bsan pedro( de macoris)?\b/, "San Pedro de Macorís"],
  [/\b(san francisco( de macoris)?|sfm|provincia duarte)\b/, "Duarte (San Francisco)"],
  [/\b(la vega|jarabacoa|constanza)\b/, "La Vega"],
  [/\b(moca|espaillat)\b/, "Espaillat (Moca)"],
  [/\b(bonao|monsenor nouel)\b/, "Monseñor Nouel (Bonao)"],
  [/\b(bani|peravia(?! motors))\b/, "Peravia (Baní)"],
  [/\b(cotui|sanchez ramirez)\b/, "Sánchez Ramírez (Cotuí)"],
  [/\b(samana|las terrenas)\b/, "Samaná"],
  [/\b(nagua|maria trinidad sanchez)\b/, "María Trinidad Sánchez (Nagua)"],
  [/\b(salcedo|hermanas mirabal|tenares)\b/, "Hermanas Mirabal (Salcedo)"],
  [/\b(mao|valverde)\b/, "Valverde (Mao)"],
  [/\bmonte ?cristi\b/, "Monte Cristi"],
  [/\bdajabon\b/, "Dajabón"],
  [/\bazua\b/, "Azua"],
  [/\bsan juan( de la maguana)?\b/, "San Juan"],
  [/\bbarahona\b/, "Barahona"],
  [/\b(neiba|bahoruco|baoruco)\b/, "Bahoruco (Neiba)"],
  [/\bjimani\b/, "Independencia (Jimaní)"],
  [/\bpedernales\b/, "Pedernales"],
  [/\b(elias pina|comendador)\b/, "Elías Piña"],
  [/\b(san jose de )?ocoa\b/, "San José de Ocoa"],
  [/\bmonte plata\b/, "Monte Plata"],
  [/\bhato mayor\b/, "Hato Mayor"],
  [/\b((el )?seibo|miches)\b/, "El Seibo"],
];
export function lugarDe(texto: string): string | null {
  const t = sinTildes(texto);
  return LUGARES.find(([re]) => re.test(t))?.[1] ?? null;
}
/** «san critobal», «santigo», «higuei»: nombres de lugar con una letra de más, de menos o cambiada. */
const NOMBRES_LUGAR = ["santiago", "santo domingo", "distrito nacional", "punta cana", "san cristobal", "la romana", "puerto plata", "san pedro", "san francisco", "bavaro", "higuey", "barahona", "samana", "jarabacoa", "constanza", "monte plata", "hato mayor", "boca chica", "los alcarrizos"];
function arreglarLugar(t: string): string {
  if (LUGARES.some(([re]) => re.test(t))) return t;
  const ps = t.trim().split(" ");
  for (const largo of [2, 1]) for (let i = 0; i + largo <= ps.length; i++) {
    const trozo = ps.slice(i, i + largo).join(" ");
    if (trozo.length < 6) continue;
    const n = NOMBRES_LUGAR.find((x) => x.split(" ").length === largo && distancia(trozo, x, 1) <= 1);
    if (n) return ` ${[...ps.slice(0, i), n, ...ps.slice(i + largo)].join(" ")} `;
  }
  return t;
}
export const lugarCorto = (p: string) => p.match(/\((.+)\)/)?.[1] ?? p;

/** «30,000», «30 mil», «30k», «30 y pico». Un número suelto de dos cifras solo cuenta si se está hablando de dinero. */
export function montoDe(texto: string, hablaDeDinero = false): number | null {
  const t = sinTildes(texto);
  const largo = t.match(/\d{1,3}(?:[.,]\d{3})+(?!\d)|\b\d{4,6}\b/);
  let n = largo ? Number(largo[0].replace(/[.,]/g, "")) : 0;
  if (!n) {
    const mil = t.match(/\b(\d{1,3})(?:[.,](\d))?\s*(?:mil|k)\b/) ?? (hablaDeDinero || /pag(a|u)|gan(a|e)|sueldo|salario|pesos|rd\$/.test(t) ? t.match(/\b(\d{2,3})\b(?!\s*(?:anos|horas|dias))/) : null);
    if (mil) n = Number(mil[1]) * 1000 + (mil[2] ? Number(mil[2]) * 100 : 0);
  }
  return n >= 5000 && n <= 2_000_000 ? n : null;
}

/* ---------------- Entender una búsqueda ---------------- */
const RELLENO = new Set("busco buscar buscando buscame quiero quisiera necesito necesitan deseo empleo empleos trabajo trabajos trabajar vacante vacantes puesto puestos hay tienen tienes tiene alguna alguno algun algo donde me mi mis interesa interesan soy ser sea seria como que por favor hola buenas buenos dias tardes noches nexa ver muestrame ensename encuentra encontrar encuentrame dame dime disponible disponibles oferta ofertas zona cerca tambien mejor ahora pero solo ok gracias provincia pais mujer mujeres hombre hombres femenino masculino persona personas urgente".split(" "));
const NEXOS = new Set("de del en el la los las un una unos unas y e a al con para por o u".split(" "));
const DINERO = /\b(que |donde )*(paguen?|pagan|pagando|ganar|gane|ganando|sueldo|salario|minimo|mas|desde|arriba|encima|mensual(es)?|al mes|y pico|pesos|rd|en adelante|mil|k|de|por|un|con)\b|\brd\$/g;

export type Entendida = { b: Busqueda; q: string; otra?: string; cerca: boolean; filtros: number };

export function entenderBusqueda(texto: string): Entendida {
  let t = ` ${sinTildes(texto).replace(/[¿?¡!"«».;:]+(?!\d)/g, " ").replace(/,(?!\d)/g, " ").replace(/\s+/g, " ").trim()} `;
  const b: Busqueda = {};
  let filtros = 0;
  const saca = (re: RegExp) => { const hay = re.test(t); if (hay) { t = t.replace(re, " "); filtros++; } return hay; };

  const cerca = saca(/\b(en mi provincia|cerca de (mi|mi casa|donde vivo|aqui)|cercan[oa]s?|por mi (casa|zona|sector))\b/g);
  // «en casa de familia» es trabajo doméstico, no trabajo desde casa. «Asistente virtual» es un puesto.
  if (saca(/\b((desde|en) (mi |la )?casa(?! de)|remot[oa]s?|teletrabajo|home ?office)\b/g) || saca(/^\s*(virtual(es)?|en linea|online)\s*$/)) b.modalidad = "Remoto";
  else if (saca(/\bhibrid[oa]s?\b/g)) b.modalidad = "Híbrido";
  if (saca(/\b(sin (ninguna |mucha )?experiencia|no (requieran?|pidan?|exijan?|necesiten?) experiencia|no tengo (ninguna )?experiencia|nunca he trabajado|(mi )?primer (empleo|trabajo))\b/g)) b.experiencia = "Sin experiencia";
  if (saca(/\b(medio tiempo|part ?time|media jornada|media tanda)\b/g)) b.tipo = "Medio tiempo";
  else if (saca(/\b(pasantias?|pasante|practicas profesionales)\b/g)) b.tipo = "Pasantía";
  else if (saca(/\b(tiempo completo|full ?time)\b/g)) b.tipo = "Tiempo completo";
  if (saca(/\b((publicad[oa]s |las )?(de )?hoy)\b/g)) b.fecha = "hoy";
  else if (saca(/\b((de )?ayer)\b/g)) b.fecha = "ayer";
  else if (saca(/\b((de )?esta semana|(mas )?recientes?|(mas )?nuev[oa]s)\b/g)) b.fecha = "semana";
  t = arreglarLugar(t);
  for (const [re, p] of LUGARES) if (re.test(t)) { t = t.replace(re, " "); b.provincia = p; filtros++; break; }
  const monto = montoDe(t);
  if (monto) {
    b.salarioMin = String(monto); filtros++;
    t = t.replace(/\d{1,3}(?:[.,]\d{3})+|\b\d{2,6}(\s*(mil|k))?\b/g, " ").replace(DINERO, " ");
  }

  const limpia = (x: string) => {
    const ps = x.split(/\s+/).filter((p) => p && !RELLENO.has(p));
    while (ps.length && NEXOS.has(ps[0]!)) ps.shift();
    while (ps.length && NEXOS.has(ps[ps.length - 1]!)) ps.pop();
    return ps.join(" ").slice(0, 60);
  };
  // Se busca sin tildes, pero se muestra como la persona lo escribió.
  const forma = new Map(texto.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).map((w) => [sinTildes(w), w] as const));
  const conTildes = (x: string) => x.split(" ").map((w) => forma.get(w) ?? w).join(" ");
  const [una, ...resto] = t.split(/\s(?:o|u)\s/).map(limpia).filter(Boolean).map(conTildes);
  return { b, q: una ?? "", otra: resto[0], cerca, filtros };
}

/* ---------------- Palabras mal escritas y sinónimos ---------------- */
const SINONIMOS: Record<string, string> = {
  doctor: "medico", doctora: "medico", rrhh: "recursos humanos", delivery: "mensajero", ninera: "cuidado de ninos", domestica: "limpieza", camarista: "habitaciones",
  profesor: "docente", profesora: "docente", maestro: "maestra", informatica: "tecnologia", informatico: "tecnologia", sistemas: "tecnologia", guachiman: "seguridad", vigilante: "seguridad",
  bartender: "bar", cocina: "cocinero", contadora: "contador", callcenter: "call center", guarderia: "docente", hostess: "anfitrion", frontend: "desarrollador", backend: "desarrollador", fullstack: "desarrollador", radiologia: "imagenes", radiografia: "imagenes", odontologo: "dental", odontologa: "dental", odontologia: "dental", dietista: "nutricion", fotografo: "contenido", photographer: "contenido", makeup: "maquillaje", reponedor: "mercaderista", merchandising: "mercaderista", preescolar: "inicial", trademarketing: "trade marketing", redactor: "contenido", geriatra: "medico", gondolera: "mercaderista", electricidad: "electricista",
};

/** Distancia entre dos palabras (letras cambiadas, de más o de menos); se corta al pasar de `max`. */
function distancia(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let antes = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const fila = [i];
    for (let j = 1; j <= b.length; j++) fila[j] = Math.min(antes[j]! + 1, fila[j - 1]! + 1, antes[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...fila) > max) return max + 1;
    antes = fila;
  }
  return antes[b.length]!;
}

type Palabra = { n: number; forma: string };
const VOCABULARIO = new WeakMap<Vacante[], Map<string, Palabra>>();
/** Palabras de los títulos abiertos (las que salen dos veces o más), con cuántas veces salen. */
function vocabulario(jobs: Vacante[]): Map<string, Palabra> {
  let v = VOCABULARIO.get(jobs);
  if (!v) {
    const n = new Map<string, Palabra>();
    for (const j of jobs) for (const w of new Set(`${j.titulo} ${j.area}`.toLowerCase().split(/[^\p{L}]+/u))) {
      if (w.length < 4) continue;
      const p = sinTildes(w), x = n.get(p);
      if (!x) n.set(p, { n: 1, forma: w }); else { x.n++; if (x.forma === p) x.forma = w; }
    }
    v = new Map([...n].filter(([, x]) => x.n >= 2));
    VOCABULARIO.set(jobs, v);
  }
  return v;
}

function corregir(p: string, voc: Map<string, Palabra>): string | null {
  if (p.length < 5) return null;
  const max = p.length >= 8 ? 2 : 1;
  let mejor: { p: string; d: number; n: number } | null = null;
  for (const [w, { n, forma }] of voc) {
    const d = distancia(p, w, max);
    if (d <= max && (!mejor || d < mejor.d || (d === mejor.d && n > mejor.n))) mejor = { p: forma, d, n };
  }
  return mejor?.p ?? null;
}

const buscar = (jobs: Vacante[], b: Busqueda) => resultadosListado(jobs, filtrosDeBusqueda(b), b.q ?? "", "reciente", new Map());
const hay = (jobs: Vacante[], q: string) => { const ps = palabras(q); return jobs.some((j) => relevancia(j, ps) > 0); };

const GENERICAS = new Set("grupo sector personal nueva nuevo trabajo experiencia fines lider servicio servicios servicio jefe tienda campo tecnico tecnica gerente supervisor supervisora encargado encargada auxiliar asistente analista especialista operador ayudante office center agent business".split(" "));

/** Si nadie usa esa palabra, prueba sinónimo, ortografía y, al final, con menos palabras. Dice también qué cambió. */
export function ajustarPalabra(q: string, jobs: Vacante[]): { q: string; cambio: "" | "palabra" | "parte" } | null {
  if (!q || hay(jobs, q)) return { q, cambio: "" };
  const ps = q.split(" ");
  const conSin = q.replace(/^cal+e? ?c[eo]nt?[er]+$/i, "call center").replace(/help ?des[kd]/i, "soporte técnico").replace(/rayos x/i, "imágenes").replace(/^(trabajo |trabajar )?(en )?casa de familia/i, "doméstica").split(" ").map((p) => SINONIMOS[sinTildes(p)] ?? p).join(" ");
  if (conSin !== q && hay(jobs, conSin)) return { q: conSin, cambio: "palabra" };
  const voc = vocabulario(jobs);
  const bien = ps.map((p) => (NEXOS.has(p) || hay(jobs, p) ? p : corregir(sinTildes(p), voc) ?? p)).join(" ");
  if (bien !== q && hay(jobs, bien)) return { q: bien, cambio: "palabra" };
  // Con menos palabras: la más específica que exista en algún título («supervisor de cobros» → «cobros», no «supervisor»).
  const partes = bien.split(/[^\p{L}]+/u).filter((p) => p.length >= 5 && voc.has(sinTildes(p)) && !NEXOS.has(p));
  const peso = (p: string) => (GENERICAS.has(sinTildes(p)) ? 1e6 : 0) + voc.get(sinTildes(p))!.n;
  const sola = partes.sort((x, y) => peso(x) - peso(y))[0];
  return sola && ps.length > 1 ? { q: sola, cambio: "parte" } : null;
}

/* ---------------- Responder una búsqueda ---------------- */
/** Con este mínimo pasan todas las que publican un sueldo. */
const DICEN_SUELDO = "1000";
export function describir(b: Busqueda): string {
  const partes = [b.q ? `de «${b.q}»` : b.area ? `de ${b.area}` : ""];
  if (b.modalidad) partes.push(b.modalidad === "Remoto" ? "desde casa" : b.modalidad.toLowerCase());
  if (b.tipo) partes.push(`${b.tipo === "Pasantía" ? "en" : "de"} ${b.tipo.toLowerCase()}`);
  if (b.experiencia) partes.push(b.experiencia === "No indica" ? "que no indican experiencia" : b.experiencia.toLowerCase());
  if (b.provincia) partes.push(`en ${lugarCorto(b.provincia)}`);
  if (b.salarioMin === DICEN_SUELDO) partes.push("que dicen el sueldo");
  else if (b.salarioMin) partes.push(`desde ${pesos(Number(b.salarioMin))}`);
  if (b.fecha) partes.push(b.fecha === "semana" ? "de esta semana" : `de ${b.fecha}`);
  return partes.filter(Boolean).join(" ");
}

export const CLAVES_FILTRO = ["provincia", "modalidad", "tipo", "experiencia", "salarioMin", "fecha", "area"] as const;
export function etiquetaFiltro(k: (typeof CLAVES_FILTRO)[number], v: string): string {
  return k === "provincia" ? lugarCorto(v) : k === "salarioMin" ? v === DICEN_SUELDO ? "Dicen el sueldo" : `Desde ${pesos(Number(v))}` : k === "fecha" ? (v === "semana" ? "Esta semana" : v === "hoy" ? "De hoy" : "De ayer") : v === "Remoto" ? "Desde casa" : v === "No indica" ? "No indican experiencia" : v;
}
const sin = (b: Busqueda, k: keyof Busqueda): Busqueda => { const c = { ...b }; delete c[k]; return c; };
export const quitarFiltro = sin;
/** «cajera · Santiago · Sin experiencia», para el botón de retomar. */
export const resumenCorto = (b: Busqueda) => [b.q, ...CLAVES_FILTRO.map((k) => (b[k] ? etiquetaFiltro(k, b[k]!) : ""))].filter(Boolean).join(" · ");

/** Sin vacantes en su provincia, primero las que quedan más cerca (centro de cada provincia, aproximado). */
function porCercania(lista: Vacante[], provincia: string): Vacante[] {
  const a = CENTRO_PROVINCIA[provincia];
  if (!a) return lista;
  const lejos = (j: Vacante) => { const c = CENTRO_PROVINCIA[j.provincia]; return j.modalidad === "Remoto" ? 0 : c ? Math.hypot(a[0] - c[0], a[1] - c[1]) : 99; };
  return [...lista].sort((x, y) => lejos(x) - lejos(y));
}

const MUESTRA = 3;
/** Las que se enseñan en el chat y los siguientes pasos. Si no hay, quita un filtro a la vez y dice cuál quitó. */
export function responderBusqueda(b0: Busqueda, jobs: Vacante[], extra?: { otra?: string }): Respuesta {
  let b = b0;
  let nota = "";
  if (b.q) {
    const aj = ajustarPalabra(b.q, jobs);
    if (!aj) {
      return {
        sin: b.q,
        texto: `Hoy no tengo vacantes que digan «${b.q}». Si es una empresa, no tiene puestos abiertos aquí en este momento. Si es un puesto, prueba con el nombre del puesto (por ejemplo «ventas» o «almacén») o te guío en 3 toques.`,
        chips: [{ t: "Guíame en 3 toques", hace: "guia" }, { t: "Ver las de hoy", b: { fecha: "hoy" } }],
        enlaces: [{ t: "Avísenme cuando salga", to: "/vacantes", search: { q: b.q } }],
      };
    }
    if (aj.cambio) {
      nota = aj.cambio === "parte" ? `No encontré «${b.q}» completo; probé solo con «${aj.q}». ` : `Nadie usa hoy «${b.q}», así que busqué «${aj.q}». `;
      b = { ...b, q: aj.q };
    }
  }

  const lista = buscar(jobs, b);
  const chips: Chip[] = [];
  if (extra?.otra) chips.push({ t: `Buscar «${extra.otra}»`, b: { ...b, q: extra.otra } });

  if (!lista.length) {
    // Primero lo que menos duele soltar. La ubicación va al final: el transporte pesa mucho al aceptar un empleo.
    const orden: [keyof Busqueda, string][] = [["fecha", "sin importar la fecha"], ["salarioMin", "sin el filtro de sueldo (muchas vacantes no lo dicen)"], ["tipo", "sin importar el horario"], ["experiencia", "sin el filtro de experiencia"], ["modalidad", "sin importar la modalidad"], ["provincia", "en otras provincias, las más cercanas primero"]];
    let c = b;
    const soltados: string[] = [];
    for (const [k, dicho] of orden) {
      if (!c[k]) continue;
      // Se prueba quitando solo ese; si no alcanza, se suelta también y se sigue.
      const uno = sin(b, k);
      const r1 = k === "provincia" ? porCercania(buscar(jobs, uno), b.provincia!) : buscar(jobs, uno);
      if (r1.length && (uno.q || uno.area || CLAVES_FILTRO.some((x) => uno[x]))) return armar(uno, r1, `${nota}No hay vacantes ${describir(b)} en este momento. Encontré esto ${dicho}:`);
      c = sin(c, k); soltados.push(dicho);
      const r = buscar(jobs, c);
      if (r.length && k === "provincia" && (c.q || c.area)) return armar(c, porCercania(r, b.provincia!), `${nota}No hay vacantes ${describir(b)} en este momento. Estas son de otras provincias, las más cercanas primero:`);
      if (r.length && (c.q || c.area)) return armar(c, r, `${nota}No hay vacantes ${describir(b)} en este momento. Encontré esto ${soltados.length > 1 ? "con menos filtros" : dicho}:`);
    }
    return { texto: `${nota}Hoy no hay vacantes ${describir(b)}.`, busqueda: b, chips: [...chips, { t: "Guíame en 3 toques", hace: "guia" }, { t: "Ver las de esta semana", b: { fecha: "semana" } }] };
  }
  return armar(b, lista, `${nota}Hay ${plural(lista.length, "vacante", "vacantes")} ${describir(b)}.`);

  function armar(u: Busqueda, r: Vacante[], texto: string): Respuesta {
    const suma = (t: string, mas: Busqueda) => {
      if (chips.length >= 4) return;
      const con = { ...u, ...mas };
      const n = buscar(jobs, con).length;
      if (n > 0 && n !== r.length) chips.push({ t: `${t} (${n.toLocaleString("es-DO")})`, b: con });
    };
    // «Santo Domingo» y «Distrito Nacional» son provincias distintas en la base, pero la gente dice «la capital» para las dos.
    if (u.provincia === "Santo Domingo") suma("Distrito Nacional", { provincia: "Distrito Nacional" });
    if (u.provincia === "Distrito Nacional") suma("Santo Domingo", { provincia: "Santo Domingo" });
    // Pocas vacantes escriben «sin experiencia»; muchas simplemente no la mencionan.
    if (u.experiencia === "Sin experiencia") suma("No indican experiencia", { experiencia: "No indica" });
    if (r.length > MUESTRA) {
      if (!u.fecha) suma("De esta semana", { fecha: "semana" });
      if (!u.salarioMin) suma("Dicen el sueldo", { salarioMin: DICEN_SUELDO });
      if (!u.experiencia) suma("Sin experiencia", { experiencia: "Sin experiencia" });
      if (!u.modalidad) suma("Desde casa", { modalidad: "Remoto" });
    }
    return { texto, jobs: r.slice(0, 30), total: r.length, busqueda: u, chips };
  }
}

/* ---------------- Preguntas frecuentes ---------------- */
type Tema = { re: RegExp; r: Respuesta };
const TEMAS: Tema[] = [
  { re: /suicid|matarme|quiero morir|quitarme la vida|no quiero (seguir )?vivi/, r: { texto: "Siento mucho que estés pasando por esto. Esto es más importante que cualquier empleo. Llama ahora al 9-1-1 o busca a alguien de confianza que pueda estar contigo en este momento. Yo soy un robot de empleo y no puedo darte la ayuda que mereces; una persona sí." } },
  { re: /^(hola|buenas|buenos dias|buenas tardes|buenas noches|saludos|klk|que lo que|hey)[\s!.,]*(nexa)?[\s!.,]*$/, r: { texto: "¡Hola! Dime qué puesto buscas y dónde. Por ejemplo: «cajera en Santiago».", chips: [{ t: "Guíame en 3 toques", hace: "guia" }] } },
  { re: /^(muchas |mil )?gracias|^(ok|dale|perfecto|excelente)[\s!.]*$/, r: { texto: "¡A la orden! Mucho éxito en tu búsqueda." } },
  { re: /quien eres|que eres|eres (un |una )?(robot|ia|persona|humano|real)|como te llamas|que (puedes|sabes) hacer/, r: { texto: "Soy Nexa, el robot de Enlace Laboral. Busco vacantes con tus palabras, calculo tu sueldo neto, reviso si una oferta tiene señales de estafa y te llevo a cada herramienta. Si no sé algo, te lo digo.", chips: [{ t: "Guíame en 3 toques", hace: "guia" }, { t: "Calcular mi sueldo neto", hace: "neto" }, { t: "Revisar una oferta", hace: "oferta" }] } },
  { re: /(publicar|subir|poner|anunciar|colgar|enviar)\b.{0,25}\b(vacante|empleo|puesto|plaza|flyer)|(busco|necesito|contratar) (a )?(personal|empleados|candidatos|gente)|soy (una |la )?(empresa|reclutador)|reclam(ar|o) (mi )?empresa/, r: { texto: "Puedes publicar tu vacante gratis: subes el flyer o escribes los datos, la revisamos y sale en la página.", enlaces: [{ t: "Publicar una vacante", to: "/empresas" }, { t: "Entrar a mi cuenta de empresa", to: "/auth" }] } },
  { re: /entrevista/, r: { texto: "Prepararte baja los nervios. Tengo las preguntas de tu puesto, cómo responderlas y qué decir cuando te pregunten por el salario.", enlaces: [{ t: "Prepararme para la entrevista", to: "/entrevista" }] } },
  { re: /\b(cv|curriculum|curriculo|hoja de vida|resume)\b/, r: { texto: "Puedes crear tu CV gratis y descargarlo en PDF o Word, sin marca de agua. Si ya tienes uno, también lo puedes importar.", enlaces: [{ t: "Crear mi CV", to: "/cv" }, { t: "Importar el que tengo", to: "/cv", search: { h: "importar" } }] } },
  { re: /liquidacion|prestaciones|cesantia|preaviso|me (botaron|despidieron|cancelaron|sacaron)|desahucio/, r: { texto: "Según el tiempo que trabajaste y la causa de la salida, te pueden tocar preaviso, cesantía, vacaciones y regalía. La calculadora te da el estimado; para un reclamo, consulta con el Ministerio de Trabajo.", enlaces: [{ t: "Calcular mi liquidación", to: "/herramientas/liquidacion" }] } },
  { re: /regalia|doble sueldo|salario 13|sueldo 13/, r: { texto: "La regalía es la doceava parte de lo que ganaste de salario ordinario en el año. Si no trabajaste el año completo, te toca la parte proporcional.", enlaces: [{ t: "Calcular mi regalía", to: "/herramientas/regalia-pascual" }] } },
  { re: /(mis|mi|las) (aplicacion|aplicaciones|postulaciones|postulacion)|ya aplique|estado de mi|(no me|nadie me) (llaman?|han llamado|responden?|han respondido|contestan?)/, r: { texto: "En «Mi búsqueda» ves lo que has aplicado desde este dispositivo y cuándo conviene dar seguimiento. Esperar respuesta cansa: mientras tanto, sigue aplicando a otras que encajen contigo.", enlaces: [{ t: "Ver mis aplicaciones", to: "/guardadas", search: { ver: "postulaciones" } }] } },
  { re: /como (se )?(aplic|postul)|como (puedo|hago para) (aplicar|postular)/, r: { texto: "Abre la vacante y toca «Aplicar». Según cómo reciba la empresa los candidatos, lo envías desde Enlace, por WhatsApp o en el portal de la empresa. Para ti es gratis.", chips: [{ t: "Guíame en 3 toques", hace: "guia" }] } },
  { re: /guardad[ao]s|mis favorit/, r: { texto: "Aquí están las vacantes que guardaste en este dispositivo.", enlaces: [{ t: "Ver mis guardadas", to: "/guardadas", search: { ver: "guardadas" } }] } },
  { re: /avis(ame|en|enme|os|ar)|(quiero|crear|recibir|poner|una|mis) alertas?\b|^alertas?$|notific|\bcanal\b|telegram/, r: { texto: "Puedes dejar una alerta con lo que buscas (está al final de la página de vacantes) o unirte al canal de WhatsApp para verlas cada día.", enlaces: [{ t: "Crear una alerta", to: "/vacantes" }, { t: "Canal de WhatsApp", to: "", fuera: "whatsapp" }] } },
  { re: /(borrar|eliminar|quitar) (mi|mis) (datos|cuenta|perfil|cv)|retirar mis datos/, r: { texto: "Estás en tu derecho. Pídelo en este formulario y el equipo lo gestiona.", enlaces: [{ t: "Pedir que borren mis datos", to: "/contacto", search: { tipo: "retiro" } }] } },
  { re: /denunci|discrimina/, r: { texto: "Gracias por avisar. Escríbenos qué pasó y en cuál vacante, y el equipo lo revisa.", enlaces: [{ t: "Reportar", to: "/contacto", search: { tipo: "denuncia" } }] } },
  { re: /(crear|abrir|hacer|tener) (una |mi )?cuenta|registrarme|iniciar sesion|contrasena|mi cuenta/, r: { texto: "Puedes buscar y aplicar sin cuenta. Si la creas, guardas tu CV y recibes vacantes que encajan contigo. Se entra sin contraseña.", enlaces: [{ t: "Mi cuenta", to: "/cuenta" }, { t: "Soy empresa", to: "/auth" }] } },
  { re: /(hablar|comunicar|contactar|contacto|escribir)\b.{0,20}(persona|humano|enlace|ustedes|equipo|alguien)|^contacto$|^ayuda$|telefono de enlace|correo de enlace/, r: { texto: "Claro. El equipo de Enlace Laboral te lee por este formulario o por correo.", enlaces: [{ t: "Escribirle al equipo", to: "/contacto" }] } },
  { re: /(es|son) gratis|(cuanto )?(cuesta|cobran)\b|hay que pagar|tengo que pagar/, r: { texto: `Buscar, aplicar, crear tu CV y usar las calculadoras es gratis.${PLUS_ACTIVO ? " Enlace Plus se paga y es opcional: te elige vacantes y te prepara los mensajes." : ""} Y recuerda: una empresa seria no te cobra por entrevistarte ni por contratarte.`, chips: [{ t: "Revisar una oferta", hace: "oferta" }] } },
  { re: /discapacidad|autis|tdah|neurodiver|neurodivergen/, r: { texto: "Hay una sección con vacantes y orientación para personas con discapacidad y neurodivergencias.", enlaces: [{ t: "Empleo para todos", to: "/empleo-para-todos" }] } },
  { re: /\bferias?\b|jornadas? de empleo/, r: { texto: "Aquí están las ferias y jornadas de empleo con su fecha y lugar.", enlaces: [{ t: "Ver ferias y jornadas", to: "/jornadas" }] } },
  { re: /banco de talento|dejar mis datos|que las empresas me (vean|encuentren)/, r: { texto: "Inscríbete en el Banco de Talento: cuando una empresa busque tu perfil, podemos recomendarte.", enlaces: [{ t: "Inscribirme", to: "/banco-de-talento" }] } },
  { re: /desesperad|deprimid|triste|frustrad|cansad[oa] de buscar|no (consigo|encuentro) (nada|trabajo|empleo)|llevo .{0,20}(meses|anos|tiempo) (sin|buscando)/, r: { texto: "Buscar empleo desgasta, y que tarde no dice cuánto vales. Vamos por algo pequeño y concreto: dime un puesto y un lugar, y vemos qué hay hoy.", chips: [{ t: "Guíame en 3 toques", hace: "guia" }, { t: "Ver las de hoy", b: { fecha: "hoy" } }], enlaces: [{ t: "Mejorar mi CV", to: "/cv" }] } },
  { re: /^conseji?os?$|consejos (para|de)/, r: { texto: "Tengo guías cortas para cada paso de la búsqueda.", enlaces: [{ t: "Ver consejos", to: "/recursos" }] } },
];

export function responderNeto(texto: string): Respuesta {
  const n = montoDe(texto, true);
  if (!n) return { texto: "Escríbeme el sueldo mensual que te ofrecen, antes de descuentos. Por ejemplo: 35,000.", espera: "neto" };
  const r = salarioNeto(n);
  return {
    texto: `De ${pesos(n)} al mes te llegan unos ${pesos(r.neto)}.`,
    puntos: [`AFP: ${pesos(r.afp)}`, `Seguro de salud (SFS): ${pesos(r.sfs)}`, r.isr > 0 ? `Impuesto sobre la renta: ${pesos(r.isr)}` : "Impuesto sobre la renta: no pagas", `Descuentos de ley ${VIGENCIA}. No incluye préstamos ni otros descuentos.`],
    enlaces: [{ t: "Ver el detalle", to: "/herramientas/salario-neto", search: { bruto: n } }],
    chips: [{ t: `Vacantes desde ${pesos(n)}`, b: { salarioMin: String(n) } }, { t: "Probar otro sueldo", hace: "neto" }],
  };
}

export function responderOferta(texto: string): Respuesta {
  if (texto.trim().length < 40) return { texto: "Pega aquí el mensaje completo de la oferta que te llegó y te digo qué señales veo. No se guarda.", espera: "oferta" };
  const a = analizarOferta(texto);
  const dicho = { riesgo: "Cuidado: esta oferta tiene señales fuertes de estafa. No envíes dinero ni documentos.", cuidado: "Hay detalles que conviene confirmar antes de dar tus datos.", normal: "No veo señales claras de estafa. Aun así, confirma que la empresa existe antes de dar tus datos." }[a.veredicto];
  return {
    texto: dicho, puntos: a.senales.slice(0, 3).map((s) => `${s.titulo}. ${s.explica}`),
    enlaces: [{ t: "Abrir el verificador", to: "/herramientas/verificar-oferta" }, { t: "Cómo evitar estafas", to: "/seguridad" }],
  };
}

/** Insignias de habilidad: qué son y por cuál empezar según el trabajo que busca. Usa los mismos datos que /insignias. */
function responderInsignia(t: string, texto: string): Respuesta {
  const puesto = t.match(/insignias?\b.*?\b(?:para|de|como)(?: (?:ser|un|una|trabajar|trabajo|puesto|vacante|de|en|el|la|como))* ([a-z].{2,38})$/)?.[1];
  // «insignia para mi CV» o «de habilidad» no nombran un trabajo.
  if (puesto && !/^(mi|mis|tu|su|cv|curriculum|linkedin|habilidad|enlace|perfila|que|quien|ustedes|empresas?|algo|todos?|cualquier|poner|aplicar|ganar|ver|hacer|conseguir)\b/.test(puesto)) return insigniaPara(comoLoEscribio(puesto, texto));
  if (/\b(cual|cuales|que insignias?|por donde)\b.*\b(conviene|convienen|sirve|sirven|empiezo|empezar|hago|escojo|elijo|toca|piden)\b/.test(t)) return { texto: "¿Qué trabajo buscas? Escríbeme el puesto y te digo por cuál empezar.", espera: "insignia" };
  return {
    texto: `Una insignia sale de una prueba gratis en línea: ${SITUACIONES} situaciones como las del trabajo, con un máximo de ${MINUTOS_MAX} minutos. Si te va bien, la pones en tu CV y la empresa puede comprobarla. No es un curso ni un título.`,
    enlaces: [{ t: "Ver las insignias", to: "/insignias" }],
    chips: [{ t: "¿Cuál me conviene?", di: "¿Qué insignia me conviene?" }],
  };
}
/** La misma palabra con sus tildes, tal como la persona la escribió. */
function comoLoEscribio(plano: string, texto: string): string {
  const t = texto.normalize("NFC");
  const i = sinTildes(t).lastIndexOf(plano);
  return i < 0 ? plano : t.slice(i, i + plano.length).toLowerCase();
}
function insigniaPara(puesto: string): Respuesta {
  const [una, otra] = pruebasParaPuesto(puesto).recomendadas.map((id) => infoPrueba(id)!);
  if (!una) return { texto: `No tenemos una prueba específica para «${puesto}». Atención al detalle y Organización sirven en casi cualquier puesto.`, enlaces: [{ t: "Ver todas las insignias", to: "/insignias" }] };
  return {
    texto: `Para «${puesto}» empieza por ${una.nombre}.${otra ? ` Después te puede servir ${otra.nombre}.` : ""}`,
    enlaces: [{ t: `Ver ${una.nombre}`, to: "/insignias", search: { prueba: una.id } }, ...(otra ? [{ t: `Ver ${otra.nombre}`, to: "/insignias", search: { prueba: otra.id } }] : [])],
    chips: [{ t: `Vacantes de ${puesto}`, b: { q: puesto } }],
  };
}

const PREGUNTA = /^(que|como|cuando|donde|por ?que|cual|quien|puedo|puedes|se puede|cuanto|es verdad|debo|tengo que|me pueden)\b/;

/** ¿Es una respuesta que no necesita la lista de vacantes? Devuelve null si lo que toca es buscar. */
export function responderSinLista(texto: string, espera?: Respuesta["espera"]): Respuesta | null {
  const t = sinTildes(texto).replace(/[¿¡]/g, "").trim();
  if (TEMAS[0]!.re.test(t)) return TEMAS[0]!.r;
  if (espera === "oferta" && t.length >= 40) return responderOferta(texto);
  if (espera === "neto" && montoDe(texto, true) && t.length < 40) return responderNeto(texto);
  if (t.length > 180) return responderOferta(texto);
  const llano = t.replace(/[?!.,;]+/g, " ").replace(/\s+/g, " ").trim();
  if (/\binsignias?\b/.test(llano)) return responderInsignia(llano, texto);
  if (espera === "insignia" && llano.length >= 3 && llano.length <= 40) return insigniaPara(comoLoEscribio(llano.replace(/^(de|como|busco|quiero|un|una|trabajo|puesto)( (de|como|un|una|ser|trabajar|trabajo))* /, ""), texto));
  if (/^(mis )?derechos( laborales)?$/.test(t)) return { texto: "¿Sobre qué tema?", chips: [] };
  if (/\bneto\b|me (llega|llegan|llegaria|queda|quedan|quedaria|descuentan|descontarian)\b|descuentos? (de|del) (ley|sueldo|salario)|sueldo libre|\b(afp|sfs|isr)\b/.test(t)) return responderNeto(texto);
  if (/estafa|fraude|(es|sera|seria) (real|confiable|falsa|segura|verdad)|me (piden|pidieron|estan pidiendo) (dinero|pagar|deposit|la cedula)|revisar? (esta|una|la) oferta/.test(t)) {
    if (/me (piden|pidieron|estan pidiendo) (dinero|pagar|deposit)/.test(t)) return { texto: "No pagues. Una empresa seria no cobra por la entrevista, el uniforme, el curso ni la inscripción.", chips: [{ t: "Revisar el mensaje", hace: "oferta" }], enlaces: [{ t: "Qué hacer si te estafaron", to: "/seguridad" }] };
    return responderOferta("");
  }
  const sueldo = t.match(/(?:cuanto (?:pagan|paga|gana|ganan|cobra|se gana)|(?:sueldo|salario) (?:de|promedio))\s*(?:promedio )?(?:a |por |de )?(?:un |una |el |la |los |las )?(.{3,40})?/);
  if (sueldo && !montoDe(texto)) {
    const q = (sueldo[1] ?? "").replace(/[?.!]+$/, "").trim();
    return { texto: q ? `En el Radar salarial ves lo que ofrecen las vacantes de ${q}. Si hay pocas con sueldo publicado, ahí mismo te lo dice.` : "En el Radar salarial ves lo que ofrecen las vacantes por puesto.", enlaces: [{ t: "Ver sueldos", to: "/salarios", search: q ? { q } : undefined }], chips: q ? [{ t: `Vacantes de ${q}`, b: { q } }] : [] };
  }
  return TEMAS.find((x) => x.re.test(t))?.r ?? null;
}

/** Busca con lo que se acaba de escribir y lo que ya se había dicho antes («chofer» → luego «en Santiago»). */
export function responderConLista(texto: string, jobs: Vacante[], previa: Busqueda | null, miProvincia: string): Respuesta {
  const e = entenderBusqueda(texto);
  const t = sinTildes(texto).replace(/[¿¡]/g, "").trim();
  if (e.cerca && !e.b.provincia) {
    if (!miProvincia) return { texto: "¿En qué provincia vives? Lo recuerdo en este dispositivo para decirte qué te queda cerca.", espera: "cerca", busqueda: { ...previa, ...e.b, ...(e.q ? { q: e.q } : {}) } };
    e.b.provincia = miProvincia;
  }
  if (!e.q && !e.filtros) return { texto: "¿De qué te gustaría trabajar? Escríbeme el puesto, o te guío en 3 toques.", chips: [{ t: "Guíame en 3 toques", hace: "guia" }, { t: "Ver las de hoy", b: { fecha: "hoy" } }] };
  // Solo filtros: afinan la búsqueda anterior. Puesto nuevo: se busca aparte, conservando dónde quiere trabajar.
  const b: Busqueda = e.q ? { ...(previa?.provincia && e.b.modalidad !== "Remoto" ? { provincia: previa.provincia } : {}), q: e.q, ...e.b } : { ...previa, ...e.b };
  if (!e.q && e.b.modalidad === "Remoto" && !e.b.provincia) delete b.provincia;
  // Una pregunta que no conocemos no se convierte en una búsqueda sin sentido.
  if (e.q && PREGUNTA.test(t) && t.split(" ").length >= 3) {
    const ps = palabras(e.q);
    if (!jobs.some((j) => relevancia(j, ps) >= 2)) return noEntendi();
  }
  return responderBusqueda(b, jobs, { otra: e.otra });
}

function noEntendi(): Respuesta {
  return {
    noSupo: true,
    texto: "Eso no lo sé responder todavía. Puedo buscar vacantes, calcular tu sueldo neto o revisar una oferta. Si es otra cosa, el equipo te ayuda.",
    chips: [{ t: "Guíame en 3 toques", hace: "guia" }, { t: "Calcular mi sueldo neto", hace: "neto" }, { t: "Revisar una oferta", hace: "oferta" }],
    enlaces: [{ t: "Preguntarle al equipo", to: "/contacto" }],
  };
}
