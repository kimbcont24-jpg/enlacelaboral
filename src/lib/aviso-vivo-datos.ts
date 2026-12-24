/** Solo servidor: escribe los mensajes vivos con los números de las vacantes abiertas. Cada número es el mismo que se ve al abrir el enlace. */
import type { AvisoVivo, MensajeVivo } from "@/lib/aviso-vivo";
import { esBilingue } from "@/lib/bilingue";
import { esSectorPublico } from "@/lib/colecciones";
import { esPrimerEmpleo } from "@/lib/primer-empleo";
import { esRemotoOHibrido } from "@/lib/remoto";
import { diaRD, type Vacante } from "@/lib/vacantes";

const n = (x: number) => x.toLocaleString("es-DO");
/** Con menos de esto el número no invita: el mensaje no sale. */
const MINIMO = 8;

export function escribirAvisos(jobs: Vacante[], ahora = Date.now()): AvisoVivo {
  const dia = diaRD(ahora), ayer = diaRD(ahora - 864e5);
  const dias: Record<string, number> = {};
  for (let i = 0; i < 7; i++) dias[diaRD(ahora - i * 864e5)] = 0;
  for (const j of jobs) { const d = diaRD(j.creado); if (d in dias) dias[d]!++; }
  const cuenta = (f: (j: Vacante) => boolean) => jobs.reduce((s, j) => s + Number(f(j)), 0);
  const semana = cuenta((j) => ahora - new Date(j.creado).getTime() <= 7 * 864e5);

  const m: MensajeVivo[] = [];
  const dato = (total: number, x: Omit<MensajeVivo, "grupo">) => { if (total >= MINIMO) m.push({ ...x, grupo: "dato" }); };
  const mas = (grupo: MensajeVivo["grupo"], x: Omit<MensajeVivo, "grupo">) => m.push({ ...x, grupo });

  // Lo nuevo (siempre abre la barra)
  if (dias[dia]! >= MINIMO) mas("nuevo", { id: "hoy", icono: "rayo", tono: "verde", etiqueta: "Hoy", texto: `Hoy entraron **${n(dias[dia]!)} vacantes nuevas**. Míralas antes que los demás.`, enlace: "/vacantes?fecha=hoy", boton: "Ver las de hoy" });
  else if (dias[ayer]! >= MINIMO) mas("nuevo", { id: "ayer", icono: "rayo", tono: "verde", etiqueta: "Recientes", texto: `Ayer entraron **${n(dias[ayer]!)} vacantes nuevas**. Todavía estás a tiempo.`, enlace: "/vacantes?fecha=ayer", boton: "Verlas" });
  else if (semana >= MINIMO) mas("nuevo", { id: "semana", icono: "rayo", tono: "verde", etiqueta: "Esta semana", texto: `Esta semana entraron **${n(semana)} vacantes nuevas**.`, enlace: "/vacantes?fecha=semana", boton: "Verlas" });

  // Datos: rotan por día
  const primer = cuenta(esPrimerEmpleo), remoto = cuenta(esRemotoOHibrido), ingles = cuenta(esBilingue), estado = cuenta(esSectorPublico);
  const sueldo = cuenta((j) => j.salarioMin > 0), alto = cuenta((j) => j.salarioMin >= 50_000);
  dato(primer, { id: "primer-empleo", icono: "brote", tono: "verde", etiqueta: "Primer empleo", texto: `¿Sin experiencia? Hay **${n(primer)} oportunidades** para empezar.`, enlace: "/primer-empleo", boton: "Quiero empezar" });
  dato(alto, { id: "sueldo-alto", icono: "dinero", tono: "azul", etiqueta: "Sueldo", texto: `**${n(alto)} vacantes** pagan RD$50,000 o más.`, enlace: "/vacantes?salarioMin=50000", boton: "Ver cuáles" });
  dato(remoto, { id: "desde-casa", icono: "casa", tono: "morado", etiqueta: "Sin tapones", texto: `**${n(remoto)} vacantes** remotas o híbridas para trabajar desde casa.`, enlace: "/remoto", boton: "Ver vacantes" });
  dato(ingles, { id: "ingles", icono: "idioma", tono: "azul", etiqueta: "Bilingües", texto: `¿Hablas otro idioma? **${n(ingles)} vacantes** lo están pidiendo.`, enlace: "/bilingue", boton: "Aprovecharlo" });
  dato(sueldo, { id: "con-sueldo", icono: "dinero", tono: "verde", etiqueta: "Claro", texto: `**${n(sueldo)} vacantes** te dicen el sueldo antes de aplicar.`, enlace: "/empleos/con-salario-visible", boton: "Verlas" });
  dato(estado, { id: "estado", icono: "edificio", tono: "azul", etiqueta: "Estado", texto: `**${n(estado)} vacantes** en instituciones públicas están abiertas.`, enlace: "/empleos/sector-publico", boton: "Ver vacantes" });
  // La provincia del día, entre las 5 con más vacantes después del Gran Santo Domingo.
  const porProv = new Map<string, number>();
  for (const j of jobs) if (j.provincia && !/distrito nacional|santo domingo|remoto|toda|varias|nacional/i.test(j.provincia)) porProv.set(j.provincia, (porProv.get(j.provincia) ?? 0) + 1);
  const top = [...porProv].filter(([, c]) => c >= 15).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const p = top[Math.floor(ahora / 864e5) % (top.length || 1)];
  if (p) dato(p[1], { id: "provincia", icono: "mapa", tono: "morado", etiqueta: "Tu zona", texto: `En ${p[0].replace(/\s*\(.*?\)/, "")} hay **${n(p[1])} vacantes** abiertas.`, enlace: `/vacantes?provincia=${encodeURIComponent(p[0])}`, boton: "Ver vacantes" });

  // Herramientas: una por día
  mas("ayuda", { id: "cv", icono: "cv", tono: "morado", etiqueta: "Gratis", texto: "Haz tu CV en minutos: **15 diseños**, en PDF y sin crear cuenta.", enlace: "/cv", boton: "Crear mi CV" });
  mas("ayuda", { id: "estafa", icono: "escudo", tono: "rojo", etiqueta: "Ojo", texto: "¿Te piden dinero para darte empleo? **Verifica esa oferta** antes de responder.", enlace: "/herramientas/verificar-oferta", boton: "Verificar" });
  mas("ayuda", { id: "salarios", icono: "dinero", tono: "azul", etiqueta: "Dato", texto: "¿Sabes **cuánto pagan** por lo que haces? Míralo antes de tu próxima entrevista.", enlace: "/salarios", boton: "Ver salarios" });
  mas("ayuda", { id: "entrevista", icono: "charla", tono: "morado", etiqueta: "Practica", texto: "¿Tienes entrevista? **Practica las preguntas** y llega con menos nervios.", enlace: "/entrevista", boton: "Practicar" });
  mas("ayuda", { id: "neto", icono: "dinero", tono: "verde", etiqueta: "Calcula", texto: "Te ofrecen un sueldo, pero **¿cuánto te llega?** Calcúlalo con los descuentos.", enlace: "/herramientas/salario-neto", boton: "Calcular" });
  mas("ayuda", { id: "insignias", icono: "medalla", tono: "morado", etiqueta: "Gratis", texto: "Demuestra lo que sabes hacer con una **insignia de habilidad**.", enlace: "/insignias", boton: "Ganar la mía" });

  // Para quien contrata: en sus páginas, y una vez cada cuatro días en las demás
  mas("empresa", { id: "publicar", icono: "publicar", tono: "azul", etiqueta: "Empresas", texto: "¿Tu empresa busca gente? **Publica tu vacante gratis**.", enlace: "/empresas", boton: "Publicar" });
  mas("empresa", { id: "flyer", icono: "publicar", tono: "morado", etiqueta: "Empresas", texto: "Haz el **flyer de tu vacante** gratis y compártelo donde quieras.", enlace: "/herramientas/generador-flyers", boton: "Crear flyer" });
  mas("empresa", { id: "mercado", icono: "dinero", tono: "verde", etiqueta: "Empresas", texto: "Antes de publicar, mira **cuánto se está ofreciendo** por ese puesto.", enlace: "/salarios", boton: "Ver salarios" });

  // Temporada
  const md = dia.slice(5);
  if (md >= "12-15" && md <= "12-25" && semana >= MINIMO) mas("nuevo", { id: "navidad", icono: "regalo", tono: "rojo", etiqueta: "Navidad", texto: `En Navidad también se contrata: **${n(semana)} vacantes** en los últimos 7 días.`, enlace: "/vacantes?fecha=semana", boton: "Verlas" });
  if (md >= "12-26" || md <= "01-20") mas("ayuda", { id: "ano-nuevo", icono: "regalo", tono: "rojo", etiqueta: "Año nuevo", texto: "Año nuevo, trabajo nuevo: **deja tu CV listo** antes de que arranque enero.".replace("antes de que arranque enero", md >= "12-26" ? "antes de que arranque enero" : "y empieza a aplicar"), enlace: "/cv", boton: "Crear mi CV" });
  return { dia, dias, mensajes: m };
}
