import type { Nodo } from "./og";
import { EXTRAS } from "./og-extras";
import { AZUL, BLANCO, CIELO, HIELO, NAVY, NOCHE, OBJETOS, SOL } from "./og-objetos";
import { PROVINCIAS } from "./og-provincias";
import { anchoDe, dibujo, div, lienzo, logo, oscuro, placa, S, tintaDe } from "./og-vacante";

/**
 * Imagen propia de cada página (1200×630), 24 dic 2026. Se guardan en public/og/paginas/<id>.png con `npx tsx scripts/og-fijas.mts`.
 * Tres formas para que no se vean calcadas: «escena» (dibujo sobre el mismo color), «mitad» (dos colores) y «zurda» (el dibujo a la izquierda).
 */
export type Ficha = { dibujo: string; fondo: string; otro?: string; forma: "escena" | "mitad" | "zurda"; titulo: string; texto: string; boton: string; ruta: string; pantalla?: string };
export const FICHAS = {
  salarios: { dibujo: "monedas", fondo: NAVY, forma: "escena", titulo: "¿Cuánto paga|ese puesto?", texto: "Salarios de vacantes reales, por puesto, área y provincia.", boton: "Míralo gratis", ruta: "salarios" },
  "banco-de-talento": { dibujo: "curriculum", fondo: AZUL, otro: SOL, forma: "mitad", titulo: "Que las|empresas te|busquen a ti", texto: "Inscríbete en 1 minuto. Tu contacto se comparte solo si dices que sí.", boton: "Entra gratis", ruta: "banco-de-talento" },
  "salario-neto": { dibujo: "calculadora", fondo: SOL, forma: "escena", titulo: "¿Cuánto|te llega|de verdad?", texto: "Tu salario después de AFP, SFS e ISR.", boton: "Calcúlalo gratis", ruta: "herramientas/salario-neto" },
  liquidacion: { dibujo: "pertenencias", fondo: CIELO, forma: "escena", titulo: "¿Cuánto|te deben de|liquidación?", texto: "Preaviso, cesantía, vacaciones y regalía.", boton: "Calcúlala gratis", ruta: "herramientas/liquidacion" },
  "verificar-oferta": { dibujo: "estafa", fondo: NAVY, otro: "#e5483a", forma: "mitad", titulo: "¿Empleo real|o estafa?", texto: "Pega el mensaje que te llegó y mira sus señales de alerta.", boton: "Verifícalo gratis", ruta: "herramientas/verificar-oferta" },
  encuestas: { dibujo: "encuesta", fondo: SOL, forma: "escena", titulo: "¿Pensamos|igual?", texto: "Responde en 10 segundos y mira qué dicen los demás.", boton: "Opina", ruta: "encuestas" },
  "comparar-ofertas": { dibujo: "balanza", fondo: AZUL, forma: "zurda", titulo: "¿Cuál oferta|te conviene?", texto: "Salario neto, pasaje, tiempo y beneficios, lado a lado.", boton: "Compáralas", ruta: "herramientas/comparar-ofertas" },
  brujula: { dibujo: "brujula", fondo: NAVY, forma: "escena", titulo: "¿Qué trabajo|va contigo?", texto: "12 preguntas para tu primer empleo. Toma 3 minutos.", boton: "Haz la prueba", ruta: "herramientas/brujula" },
  "generador-flyers": { dibujo: "cartelpegado", fondo: NAVY, otro: CIELO, forma: "mitad", titulo: "Tu flyer|de vacante,|listo", texto: "Escribe el puesto y mira 12 diseños al instante.", boton: "Hazlo gratis", ruta: "herramientas/generador-flyers" },
  herramientas: { dibujo: "llave", fondo: AZUL, forma: "zurda", titulo: "Herramientas|gratis para|tu trabajo", texto: "Regalía, salario neto, liquidación y más.", boton: "Úsalas gratis", ruta: "herramientas" },
  explorar: { dibujo: "mapa", fondo: CIELO, forma: "escena", titulo: "¿Dónde está|el empleo|en RD?", texto: "Vacantes por área, provincia y nivel.", boton: "Mira el mapa", ruta: "explorar" },
  pulso: { dibujo: "barras", fondo: HIELO, forma: "escena", titulo: "Lo que se|mueve hoy en|el empleo", texto: "El pulso del empleo en RD.", boton: "Míralo", ruta: "pulso" },
  "empresas-claras": { dibujo: "medalla", fondo: SOL, otro: NAVY, forma: "mitad", titulo: "Empresas|que dicen las|cosas claras", texto: "Las que publican sus vacantes con la información completa.", boton: "Conócelas", ruta: "empresas-claras" },
  "empresas-contratando": { dibujo: "lupa", fondo: AZUL, forma: "escena", titulo: "¿Quién está|contratando?", texto: "Las empresas con vacantes abiertas en RD, en una sola lista.", boton: "Míralas", ruta: "empresas-contratando" },
  "empresas-sonadas": { dibujo: "trofeo", fondo: NAVY, forma: "zurda", titulo: "¿Dónde sueña|trabajar RD?", texto: "El ranking que votan los candidatos.", boton: "Vota por la tuya", ruta: "empresas-sonadas" },
  jornadas: { dibujo: "carpa", fondo: SOL, forma: "escena", titulo: "Ferias|de empleo en|todo el país", texto: "Fecha, lugar, empresas y puestos, en un mapa.", boton: "Busca la tuya", ruta: "jornadas" },
  alianzas: { dibujo: "puzle", fondo: AZUL, otro: SOL, forma: "mitad", titulo: "Unamos|talento|y empleo", texto: "Alianzas para universidades, institutos y fundaciones.", boton: "Hablemos", ruta: "alianzas" },
  nosotros: { dibujo: "entrevista", fondo: AZUL, forma: "escena", titulo: "Reclutadores|al servicio|de la gente", texto: "Quiénes somos y cómo revisamos las vacantes.", boton: "Conócenos", ruta: "nosotros" },
  contacto: { dibujo: "sobre", fondo: SOL, forma: "escena", titulo: "Escríbenos", texto: "Correo oficial, redes y respuestas a lo que más preguntan.", boton: "Contacto", ruta: "contacto" },
  cuenta: { dibujo: "marcador", fondo: HIELO, forma: "escena", titulo: "Guarda tu CV|y recibe|vacantes", texto: "Tu cuenta es gratis y no lleva contraseña.", boton: "Créala gratis", ruta: "cuenta" },
  descubrir: { dibujo: "tarjetas", fondo: CIELO, forma: "escena", titulo: "Una vacante|a la vez", texto: "Dinos qué buscas y te mostramos las que encajan contigo.", boton: "Empieza", ruta: "descubrir" },
  "empleo-para-todos": { dibujo: "sillaruedas", fondo: SOL, forma: "escena", titulo: "Empleo|para todas|las personas", texto: "Sin pedirte edad, sexo ni foto.", boton: "Elige tu caso", ruta: "empleo-para-todos" },
  emprende: { dibujo: "dajabon", fondo: NAVY, otro: CIELO, forma: "mitad", titulo: "Contrata|a quien|emprende", texto: "Pide cotización a proveedores dominicanos o crea tu perfil.", boton: "Enlace Emprende", ruta: "emprende" },
  impulso: { dibujo: "escalera", fondo: SOL, forma: "escena", titulo: "Tu próximo|paso, con|ayuda", texto: "CV profesional, carta, LinkedIn y orientación en vivo.", boton: "Impulso Laboral", ruta: "impulso" },
  recursos: { dibujo: "libros", fondo: CIELO, forma: "zurda", titulo: "Lo que miran|al contratarte", texto: "Consejos desde Gestión Humana, con ejemplos para copiar.", boton: "Léelos gratis", ruta: "recursos" },
  seguridad: { dibujo: "escudo", fondo: AZUL, otro: NAVY, forma: "mitad", titulo: "Busca empleo|sin caer|en estafas", texto: "Señales de alerta y cómo verificar una empresa.", boton: "Aprende a verlas", ruta: "seguridad" },
  "talento-listo": { dibujo: "reloj", fondo: SOL, forma: "zurda", titulo: "Candidatos|listos en|72 horas", texto: "Un equipo de reclutadores los busca, los llama y los confirma.", boton: "Talento Listo", ruta: "talento-listo" },
  "consegui-empleo": { dibujo: "cafe", fondo: SOL, forma: "escena", titulo: "¿Conseguiste|empleo?", texto: "Cuéntanos en 10 segundos.", boton: "Cuéntanos", ruta: "consegui-empleo" },
  consultoras: { dibujo: "silla", fondo: NAVY, otro: SOL, forma: "mitad", titulo: "Consultoras|que reclutan|en RD", texto: "Conócelas y mira todas sus vacantes en un solo lugar.", boton: "Míralas", ruta: "consultoras" },
  directo: { dibujo: "casa", fondo: CIELO, forma: "zurda", titulo: "Trabajos|en casas|de familia", texto: "Cuidado, niñera, doméstica, chofer y jardinería, con trato directo.", boton: "Aplica gratis", ruta: "directo" },
  legal: { dibujo: "carpeta", fondo: AZUL, forma: "escena", titulo: "Las reglas,|en palabras|claras", texto: "Privacidad, términos y seguridad de Enlace Laboral.", boton: "Léelas", ruta: "legal" },
} satisfies Record<string, Ficha>;
export type IdFicha = keyof typeof FICHAS;

/** El título ya viene partido a mano con «|»: aquí solo se busca el tamaño con el que caben todas las líneas. */
export const renglones = (x: string, ancho: number, alto: number, color: string, max = 172) => {
  const ls = x.split("|"), tam = Math.floor(Math.min(max, alto / (ls.length * 0.86), ancho / Math.max(...ls.map((l) => anchoDe(l) - l.length * 0.012))));
  return div({ flexDirection: "column", fontFamily: S, fontWeight: 900, fontSize: tam, lineHeight: 0.86, letterSpacing: -tam * 0.012, color }, ...ls.map((l) => div({ whiteSpace: "nowrap" }, l)));
};
export const obj = (n: string) => OBJETOS[n] ?? EXTRAS[n] ?? PROVINCIAS[n]!;
export const pagina = (id: IdFicha): Nodo => deFicha(FICHAS[id]);
/** La misma composición con cualquier ficha. `arte`: una escena propia (og-escenas) en lugar del dibujo. */
export function deFicha(f: Ficha, arte?: (k: number) => Nodo): Nodo {
  const bg = f.fondo, t = tintaDe(bg), o = obj(f.dibujo), art = arte ? arte(1) : dibujo(o, ""), zurda = f.forma === "zurda", mitad = f.forma === "mitad", ancho = mitad ? 540 : 560;
  const col = div({ position: "absolute", ...(zurda ? { left: 632 } : { left: 52 }), top: 42, bottom: 48, width: ancho, flexDirection: "column", justifyContent: "space-between" },
    logo(30, t, oscuro(bg) ? CIELO : bg === HIELO ? AZUL : NAVY),
    div({ flexDirection: "column", gap: 22 }, renglones(f.titulo, ancho - 20, 296, t), div({ fontSize: 30, fontWeight: 600, lineHeight: 1.24, color: t, maxWidth: ancho - 24 }, f.texto)),
    div({ alignItems: "center", gap: 20 }, placa(f.boton, 46, oscuro(bg) ? SOL : NOCHE, oscuro(bg) ? NOCHE : BLANCO), div({ fontSize: 25, fontWeight: 800, color: t, whiteSpace: "nowrap" }, "enlacelaboralrd.com")));
  const piso = !arte && o.piso ? div({ position: "absolute", left: mitad ? 616 : 0, top: 588, width: mitad ? 584 : 1200, height: 42, background: "rgba(0,0,0,0.13)" }) : null;
  if (mitad) return lienzo(bg, div({ position: "absolute", left: 616, top: 0, width: 584, height: 630, background: f.otro! }), piso, div({ position: "absolute", left: 616, top: 0, width: 584, height: 630, overflow: "hidden" }, div({ position: "absolute", left: -14, top: 0 }, art)), col);
  return lienzo(bg, piso, div({ position: "absolute", left: zurda ? -24 : 580, top: 0 }, art), col);
}
