/* ───────── Feed editorial de Instagram/Facebook (contenido que NO es vacante) ─────────
 * Línea aprobada por Kim el 13 dic 2026: las plantillas viven en src/lib/linea.ts (las mismas de las vacantes).
 * La `paleta` de cada post elige el fondo: «azul» = azul eléctrico, «oro» = amarillo, «cielo» y «crema» = blanco,
 * «noche» y «navy» = navy. Algunos formatos tienen su fondo propio (tip en amarillo, alerta en navy).
 * Se generan en GitHub Actions (scripts/contenido.mts), 1080×1350.
 */
import { renderLinea, temaDe, cPortada, cPunto, cFrase, cMito, cSenal, cLista, cCierre, cDato, cCuenta, cGuion, cExpectativa, cPov, cChat, cNiveles, cVersus, cQuiz, cRespuesta, cTip, cHerramienta, cAlerta, cEncuesta, cResultadoEncuesta, cFoto, type Fondo, type N } from "./linea";

export type Paleta = "navy" | "noche" | "azul" | "crema" | "cielo" | "oro";
export type Lamina =
  | { tipo: "frase"; texto: string; firma?: string; resaltar?: string }
  | { tipo: "portada"; kicker: string; titulo: string; sub?: string; resaltar?: string; icono?: string }
  | { tipo: "punto"; n: number; titulo: string; texto: string }
  | { tipo: "mito"; mito: string; realidad: string }
  | { tipo: "lista"; titulo: string; items: string[] }
  | { tipo: "cierre"; titulo: string; texto?: string }
  | { tipo: "dato"; kicker: string; grande: string; texto: string }
  | { tipo: "cuenta"; titulo: string; formula: [string, string]; ejemplos: [string, string][]; nota?: string }
  | { tipo: "guion"; titulo: string; lineas: { rotulo: string; texto: string }[]; nota?: string }
  | { tipo: "senal"; n: number; titulo: string; buena: string; alerta: string }
  | { tipo: "expectativa"; titulo?: string; expectativa: string; realidad: string; emojis?: [string, string] }
  | { tipo: "pov"; texto: string; emoji: string; remate?: string }
  | { tipo: "chat"; titulo?: string; contacto?: string; mensajes: { de: "yo" | "otro"; texto: string }[] }
  | { tipo: "niveles"; titulo: string; niveles: { texto: string; emoji: string }[] }
  | { tipo: "versus"; pregunta: string; a: { texto: string; emoji: string }; b: { texto: string; emoji: string }; cta?: string }
  | { tipo: "quiz"; kicker?: string; pregunta: string; opciones: string[]; cta?: string }
  | { tipo: "respuesta"; correcta: string; texto: string }
  // 13 dic 2026: formatos nuevos aprobados por Kim.
  | { tipo: "tip"; titulo: string; texto: string }
  | { tipo: "herramienta"; tema?: string; titulo: string; puntos: string[]; ruta: string; icono?: string }
  | { tipo: "alerta"; titulo: string; senales: string[] }
  // 13 dic 2026: encuestas a candidatos. En el plan basta { tipo: "encuesta", slug, modo? }: scripts/contenido.mts
  // busca la pregunta y sus resultados en la base antes de dibujar. modo «auto» (por defecto): resultados si ya
  // llegó a su mínimo de respuestas; si no, la invitación a votar.
  | { tipo: "encuesta"; slug: string; modo?: "auto" | "pregunta" | "resultado"; pregunta?: string; tipoEncuesta?: "opciones" | "empresa" | "salario"; opciones?: string[] }
  // 14 dic 2026: «foto con gancho». En el plan: { tipo: "foto", buscar: "palabras en inglés", lineas: [...], resaltar?: [...] }.
  // scripts/contenido.mts busca la foto en Openverse (solo CC0 / dominio público, uso comercial libre) o usa `foto` (URL).
  | { tipo: "foto"; lineas: string[]; resaltar?: string[]; arriba?: string[]; posicion?: "abajo" | "arriba"; buscar?: string; n?: number; foto?: string }
  | { tipo: "resultadoEncuesta"; pregunta: string; tipoEncuesta: "opciones" | "empresa" | "salario"; items: { t: string; v: number; etiqueta: string }[]; total: number };

export const FONDO: Record<Paleta, Fondo> = { azul: "azul", oro: "sol", cielo: "blanco", crema: "blanco", noche: "navy", navy: "navy" };

function lamina(l: Lamina, p: Paleta, pagina: string | null): N {
  const f = FONDO[p] ?? "blanco";
  switch (l.tipo) {
    case "frase": return cFrase(f, l.texto, l.resaltar, l.firma);
    case "portada": return cPortada(f, l.kicker, l.titulo, l.sub, l.icono ?? temaDe(`${l.kicker} ${l.titulo}`), pagina, l.resaltar);
    case "punto": return cPunto(f, l.n, l.titulo, l.texto, pagina);
    case "mito": return cMito(f, l.mito, l.realidad);
    case "lista": return cLista(f, l.titulo, l.items);
    case "cierre": return cCierre(f, l.titulo, l.texto, pagina);
    case "dato": return cDato(f, l.kicker, l.grande, l.texto, pagina);
    case "cuenta": return cCuenta(f, l.titulo, l.formula, l.ejemplos, l.nota, pagina);
    case "guion": return cGuion(f, l.titulo, l.lineas, l.nota, pagina);
    case "senal": return cSenal(f, l.n, l.titulo, l.buena, l.alerta, pagina);
    case "expectativa": return cExpectativa(f, l.titulo, l.expectativa, l.realidad, l.emojis);
    case "pov": return cPov(f, l.texto, l.emoji, l.remate);
    case "chat": return cChat(f, l.titulo, l.contacto, l.mensajes);
    case "niveles": return cNiveles(f, l.titulo, l.niveles);
    case "versus": return cVersus(f, l.pregunta, l.a, l.b, l.cta);
    case "quiz": return cQuiz(f, l.kicker, l.pregunta, l.opciones, l.cta, pagina);
    case "respuesta": return cRespuesta(f, l.correcta, l.texto, pagina);
    case "tip": return cTip(f, l.titulo, l.texto);
    case "herramienta": return cHerramienta(f, l.tema ?? "Herramienta gratis", l.titulo, l.puntos, l.ruta, l.icono ?? temaDe(l.titulo));
    case "alerta": return cAlerta(f, l.titulo, l.senales);
    case "encuesta": return cEncuesta(f, l.pregunta ?? "", l.tipoEncuesta ?? "opciones", l.opciones ?? []);
    case "foto": return cFoto(l.foto ?? null, l.lineas, l.resaltar, l.arriba, pagina, l.posicion);
    case "resultadoEncuesta": return cResultadoEncuesta(f, l.pregunta, l.tipoEncuesta, l.items, l.total);
  }
}

export async function imagenLamina(l: Lamina, p: Paleta, pagina: string | null, origen: string): Promise<Uint8Array> {
  return renderLinea(lamina(l, p, pagina), origen);
}

/* ───────── Encuestas: completar la lámina con datos reales ───────── */
type DatosRedes = { slug: string; pregunta: string; tipo: "opciones" | "empresa" | "salario"; opciones: string[]; total: number; listo: boolean;
  resultado: { total: number; mediana?: number | null; items: { t: string; n: number; mediana?: number | null }[] } | null };

/** Convierte { tipo: "encuesta", slug } en la lámina de pregunta o de resultados, leyendo la base pública. */
export function completarEncuesta(l: Extract<Lamina, { tipo: "encuesta" }>, d: DatosRedes | null): Lamina {
  if (!d) throw new Error(`Encuesta «${l.slug}» no existe`);
  const modo = l.modo ?? "auto";
  if (modo === "pregunta" || !d.listo || !d.resultado) return { tipo: "encuesta", slug: d.slug, pregunta: d.pregunta, tipoEncuesta: d.tipo, opciones: d.opciones };
  const r = d.resultado;
  const pct = (n: number) => (r.total ? Math.round((n / r.total) * 100) : 0);
  const items = d.tipo === "salario"
    ? r.items.filter((i) => i.mediana).sort((a, b) => b.n - a.n).slice(0, 5).sort((a, b) => b.mediana! - a.mediana!).map((i) => ({ t: i.t, v: i.mediana!, etiqueta: `RD$${Math.round(i.mediana! / 1000)}k` }))
    : [...r.items].sort((a, b) => b.n - a.n).map((i) => ({ t: i.t, v: i.n, etiqueta: `${pct(i.n)} %` }));
  return { tipo: "resultadoEncuesta", pregunta: d.pregunta, tipoEncuesta: d.tipo, items, total: r.total };
}
