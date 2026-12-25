/** Junta lo que la persona escribe en una frase y le da un solo consejo. Son reglas sencillas; no inventa nada. */
export const pelar = (s) => (s ?? "").trim().replace(/\s+/g, " ").replace(/[\s.,;:]+$/, "");
const may = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const min = (s) => (/^[A-ZÁÉÍÓÚÑ]{2}/.test(s) ? s : s ? s[0].toLowerCase() + s.slice(1) : s);
const COMUN = new Set("a al ante con de del desde en entre hasta para por sin sobre el la los las un una unos unas mi mis tu tus su sus nuestro nuestra nuestros nuestras lo que quien todos todas todo toda cada varios varias muchos muchas algunos algunas dos tres cuatro cinco seis siete ocho nueve diez ese esa esos esas este esta estos estas cuando como clientes personas gente niños jóvenes compañeros compañeras".split(" "));
const bajaSiComun = (s) => (COMUN.has(s.split(" ")[0].toLowerCase()) ? min(s) : s);
const NOMBRES = /^(excel|word|power|sap|quickbooks|photoshop|autocad|oracle|python|canva|google|microsoft|siigo|odoo|salesforce|ingl[eé]s)$/i;
const bajaSalvoNombre = (s) => (NOMBRES.test(s.split(" ")[0]) ? s : min(s));
const conY = (s) => (/^(y|e)\s/i.test(s) ? min(s) : `${/^(i|hi(?![ae]))/i.test(s) ? "e" : "y"} ${s}`);

/** Hice ___ para ___ y pasó ___ */
export function unLogro(a, b, c) {
  a = may(pelar(a)); b = pelar(b); c = pelar(c); if (!a) return "";
  if (b) { b = bajaSiComun(b); if (!/^(para|a|al|con|en|por|de|del|desde|durante|cuando|porque|hasta)\b/i.test(b)) b = `para ${b}`; }
  return `${[a, b, c && conY(min(c))].filter(Boolean).join(" ")}.`;
}
const NO_ES_VERBO = /^(reclamos|ramos|tramos|primos|[uú]ltimos|pr[oó]ximos|m[ií]nimos|m[aá]ximos|mismos|pr[eé]stamos|(kilo)?gramos|racimos|leg[ií]timos|mimos|timos|amos|íntimos|an[oó]nimos|marítimos)$/i;
const NUMERO = /\d|\b(una?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta|cien|mil|docena|mitad|doble|semanas?|d[ií]as|mes(es)?|años?)\b/i;
export function consejoLogro(t, hayCambio) {
  t = pelar(t); if (!t) return ""; const n = t.split(" ").length;
  const e = t.match(/\b(encargad[oa]|responsable|a cargo)\s+del?\b/i); if (e) return `«${may(e[0].toLowerCase())}» dice cuál era tu puesto. Empieza por lo que hiciste, con un verbo como cobré, organicé, entrené o vendí.`;
  const p = t.match(/[\p{L}]+(amos|imos)(?![\p{L}])/giu)?.find((x) => !NO_ES_VERBO.test(x)); if (p) return `Dice «${p.toLowerCase()}», y en la entrevista te van a preguntar qué hiciste tú. Si lo hiciste tú, escríbelo en singular.`;
  if (!hayCambio && n < 14) return "Te falta contar qué cambió después. Puede ser algo pequeño, como «ya no se hacía fila».";
  if (n > 34) return `Tiene ${n} palabras. Dilo en voz alta y, si te falta el aire, divídelo en dos.`;
  if (!NUMERO.test(t)) return "¿Sabes cuántas personas fueron, cuántos días o cuánto dinero? Si lo sabes, ponlo. Si no, déjalo así; no lo inventes.";
  return "Se entiende qué hiciste y qué cambió. Guárdalo, que lo vas a usar en tus 60 segundos.";
}

/** Lo que soy + experiencia + en qué soy bueno */
export function unaFrase(a, b, c) {
  a = may(pelar(a)); b = pelar(b); c = pelar(c); if (!a) return "";
  if (b) { b = min(b); if (/^(\d|un[oa]?\b|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinte|treinta|varios|muchos|más de|mas de|casi)/i.test(b)) b = `con ${b}`; }
  return [a, b, c && min(c)].filter(Boolean).join(" ");
}
export function consejoFrase(t) {
  if (!t) return ""; const g = t.match(/\b(responsable|din[aá]mic[oa]|proactiv[oa]|emprendedor[a]?|en busca de|con ganas de|disponible|creativ[oa]|puntual)\b/i);
  if (g) return `«${may(g[0].toLowerCase())}» lo escribe casi todo el mundo. Cámbialo por algo que sabes hacer.`;
  if (t.length > 100) return "Está un poco larga. Prueba a decirla de una sola vez, sin respirar.";
  if (t.split(" ").length < 5) return "Va bien. Agrégale lo que haces bien y ya dice algo de ti.";
  return "Dila en voz alta. Si te suena a ti, quedó.";
}

export const PALABRAS_SEGUNDO = 2.4;
export const segundos = (t) => Math.round((t ?? "").trim().split(/\s+/).filter(Boolean).length / PALABRAS_SEGUNDO);

export function unMensaje({ quien, puesto, tiempo, parecido, logro, primero, hora = 9 }) {
  quien = pelar(quien); puesto = pelar(puesto); tiempo = min(pelar(tiempo)); parecido = pelar(parecido); const l = pelar(logro);
  const saludo = hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";
  const medio = primero ? `Sería mi primer empleo formal.${l ? ` ${may(l)}.` : ""}` : `Tengo ${tiempo || "[tiempo]"} de experiencia en ${parecido ? bajaSalvoNombre(parecido) : "[algo parecido]"}${l ? ` ${conY(min(l))}` : ""}.`;
  return `${saludo}${quien ? `, ${quien}` : ""}. Me postulé a la vacante de ${puesto ? bajaSalvoNombre(puesto) : "[puesto]"}. ${medio} Me interesa conversar sobre el puesto. Gracias por su tiempo.`;
}
export const pesos = (n) => `RD$${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
