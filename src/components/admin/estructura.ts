/**
 * El mapa del panel (25 dic 2026). Un solo lugar decide dónde vive cada cosa: 6 áreas y Ajustes → páginas → vistas.
 * De aquí salen la barra, el encabezado de cada página, «Todo el panel» y el buscador (Ctrl K).
 *
 * Sección nueva: agrega su id en TABS (comun.tsx), su línea en `VISTAS` (routes/admin.tsx) y ponla aquí
 * como VISTA de una página que ya exista. Página nueva solo si de verdad es otro tema.
 */
import type { LucideIcon } from "lucide-react";
import { BadgeCheck, Ban, Banknote, Bot, Briefcase, Building2, CalendarCheck, ChartNoAxesColumn, CircleDollarSign, Clapperboard, Download, FileSpreadsheet, FileText, History, Images, ImageUp, Inbox, Instagram, LayoutDashboard, ListChecks, Mail, MailSearch, Megaphone, MessageCircle, MessageSquareQuote, MousePointerClick, Newspaper, Palette, PartyPopper, Radar, Rocket, Send, Settings, Share2, ShieldAlert, ShieldCheck, Sparkles, SquarePen, Star, Store, ToggleRight, Type, UserCog, Users, UserSearch, Vote } from "lucide-react";

import type { TabId } from "@/components/admin/comun";
import type { Pulso } from "@/lib/panel-admin";

export type Vista = {
  id: TabId; label: string; desc: string; icono: LucideIcon;
  /** Cuántas cosas esperan una decisión de Kim. Se ve en amarillo y suma en la campana. */
  aviso?: number;
  /** Listas largas sin apuro: se ve el número en gris y no suma como pendiente. */
  cola?: number;
  /** Toda la pestaña en amarillo mientras tenga algo pendiente. */
  llamativo?: boolean;
  /** Palabras con las que también se encuentra en el buscador. */
  pistas: string;
};
export type Pagina = { id: string; label: string; icono: LucideIcon; vistas: Vista[] };
export type Area = { id: string; label: string; icono: LucideIcon; color: string; paginas: Pagina[] };
export type Pendiente = { texto: string; n: number; ir: TabId; color: string };

/** Color e ícono de cada área: los mismos en la barra, el mapa y la lista de «Mi día». */
export const AREA = {
  hoy: { icono: LayoutDashboard, color: "#0a2f5c" }, vacantes: { icono: Briefcase, color: "#1d6ff2" }, candidatos: { icono: Users, color: "#7c4df0" },
  empresas: { icono: Building2, color: "#c04a08" }, difusion: { icono: Share2, color: "#d42f6d" }, ingresos: { icono: CircleDollarSign, color: "#12805a" }, ajustes: { icono: Settings, color: "#475569" },
} as const;

const suma = (l: (number | undefined)[]) => l.reduce<number>((a, n) => a + (n ?? 0), 0);
export const avisosPagina = (p: Pagina) => suma(p.vistas.map((v) => v.aviso));
export const avisosArea = (a: Area) => suma(a.paginas.map(avisosPagina));
/** Al abrir una página se llega a lo que espera; si no hay nada, a su primera vista. */
export const entrada = (p: Pagina): TabId => (p.vistas.find((v) => v.aviso) ?? p.vistas[0]!).id;
export function ubicar(areas: Area[], tab: TabId) {
  for (const area of areas) for (const pagina of area.paginas) { const vista = pagina.vistas.find((v) => v.id === tab); if (vista) return { area, pagina, vista }; }
  const area = areas[0]!, pagina = area.paginas[0]!;
  return { area, pagina, vista: pagina.vistas[0]! };
}

export function mapaPanel(u: Pulso, editando: boolean): Area[] {
  return [
    {
      id: "hoy", label: "Hoy", ...AREA.hoy,
      paginas: [
        { id: "dia", label: "Mi día", icono: CalendarCheck, vistas: [{ id: "inicio", label: "Mi día", desc: "Lo que te toca hoy y lo que está pasando", icono: CalendarCheck, pistas: "inicio resumen de hoy jornada pendientes tareas" }] },
        { id: "colawa", label: "Cola de WhatsApp", icono: MessageCircle, vistas: [{ id: "colawa", label: "Cola de WhatsApp", desc: "Mensajes ya escritos, uno tras otro. Tú tocas enviar", icono: MessageCircle, pistas: "whatsapp recordar empresas candidatos sin responder mensajes cola confirmar" }] },
        {
          id: "numeros", label: "Cómo vamos", icono: ChartNoAxesColumn,
          vistas: [
            { id: "numeros", label: "General", desc: "Salud, metas, robots, mercado y audiencia", icono: ChartNoAxesColumn, pistas: "centro de mando indicadores metas salud tablero dashboard analisis completo numeros metricas robots mercado provincias embudo" },
            { id: "usonexa", label: "Nexa", desc: "Cuánto la usan, para qué y qué no supo responder", icono: Sparkles, pistas: "nexa robot asistente chat preguntas uso numeros metricas" },
            { id: "usocv", label: "Creador de CV", desc: "Cuántos entran, cuántos lo descargan y qué diseños usan", icono: FileText, pistas: "cv curriculum descargas diseños plantillas uso numeros metricas pdf" },
            { id: "usoredes", label: "Toques en redes", desc: "Cuánta gente va a Instagram, WhatsApp, LinkedIn y Telegram, y desde qué lugar", icono: MousePointerClick, pistas: "seguidores seguir instagram whatsapp linkedin telegram canal redes toques clics pie numeros metricas" },
          ],
        },
        { id: "robots", label: "Centro de robots", icono: Bot, vistas: [{ id: "robots", label: "Centro de robots", desc: "Qué trabaja solo, si algo falló y su interruptor", icono: Bot, pistas: "robots automatizaciones tareas programadas claude fallas pausar redes navidad avisos celular encender apagar" }] },
      ],
    },
    {
      id: "vacantes", label: "Vacantes", ...AREA.vacantes,
      paginas: [
        {
          id: "revisar", label: "Por revisar", icono: Inbox,
          vistas: [
            { id: "aprobar", label: "Por aprobar", desc: "Las que detuvo el supervisor y esperan tu decisión", icono: ShieldAlert, aviso: u.revision, llamativo: true, pistas: "vacantes por aprobar supervisor dudosas sospechosas estafa revisar aprobar descartar interior provincias confianza" },
            { id: "borradores", label: "Borradores", desc: "Vacantes que llegaron y esperan tu revisión", icono: Inbox, aviso: u.borradores, pistas: "revisar pendientes correo" },
            { id: "reportes", label: "Reportes", desc: "Avisos de la gente y vacantes que discriminan", icono: Megaphone, aviso: u.reportes, pistas: "estafa denuncia discriminan discriminacion edad sexo foto" },
            { id: "sincorreo", label: "Consígueme el correo", desc: "Vacantes que esperan por el correo de la empresa", icono: MailSearch, pistas: "sin correo email empresa falta conseguir reclutamiento linkedin aldaba" },
          ],
        },
        {
          id: "publicar", label: "Publicar", icono: SquarePen,
          vistas: [
            { id: "publicar", label: editando ? "Editando vacante" : "Escribir o pegar", desc: editando ? "Cambia lo que haga falta y guarda" : "Pega el texto de una vacante y se llena sola", icono: SquarePen, pistas: "publicar nueva vacante pegar texto escribir" },
            { id: "fotos", label: "Desde fotos", desc: "Sube flyers y se leen solos", icono: ImageUp, pistas: "flyer imagen ocr subir" },
            { id: "masiva", label: "Desde una hoja", desc: "Muchas a la vez, desde Google Sheets o Excel", icono: FileSpreadsheet, pistas: "carga masiva hoja google csv excel" },
          ],
        },
        {
          id: "publicadas", label: "Publicadas", icono: ListChecks,
          vistas: [
            { id: "vacantes", label: "Todas", desc: "Vistas y aplicaciones de cada una; pausar, renovar o editar", icono: ListChecks, pistas: "vistas visitas contador aplicaciones mas vistas publicadas pausar renovar destacar borrar editar" },
            { id: "destacadas", label: "Destacadas", desc: "Cuáles salen primero y hasta cuándo", icono: Star, pistas: "destacar destacadas estrella arriba primero inicio portada fijar vencer dias" },
            { id: "origen", label: "Quién las publicó", desc: "Con cuenta o sin cuenta, y si las aprobó Claude o tú", icono: ShieldCheck, pistas: "origen aprobacion aprobada claude kim cuenta sin cuenta flyer formulario quien publico quien aprobo control registro" },
            { id: "listanegra", label: "Lista negra", desc: "De quién nunca se publica nada, en todos los robots", icono: Ban, pistas: "bloquear prohibido recludr rey duran competencia fuente vetar" },
          ],
        },
      ],
    },
    {
      id: "candidatos", label: "Candidatos", ...AREA.candidatos,
      paginas: [
        {
          id: "aplicaciones", label: "Aplicaciones", icono: Send,
          vistas: [
            { id: "aplicaciones", label: "Quién aplicó", desc: "Las aplicaciones y su reenvío a las empresas", icono: Send, pistas: "aplicaciones candidatos postulaciones reenvio" },
            { id: "contrataciones", label: "Contrataciones", desc: "Quién consiguió empleo por Enlace", icono: PartyPopper, aviso: u.contrataciones, pistas: "contratados consiguio empleo trabajo exito historias testimonios colocaciones resultados impacto" },
          ],
        },
        {
          id: "talento", label: "Talento", icono: UserSearch,
          vistas: [
            { id: "banco", label: "Banco de Talento", desc: "Inscritos, meta de 1,000 y perfiles para empresas", icono: Users, pistas: "banco elegibles talento inscritos meta perfiles recomendar empresas premium candidatos" },
            { id: "talento", label: "Talento Listo", desc: "Ternas para empresas: invitar, recibir el sí y enviar", icono: Sparkles, aviso: u.ternas + u.si, pistas: "talento listo terna ternas candidatos listos empresas pedido invitar whatsapp si sigues buscando banco vivo" },
            { id: "insignias", label: "Insignias", desc: "Resultados y las situaciones con su respuesta", icono: BadgeCheck, pistas: "pruebas habilidades competencias resultados banco preguntas perfila verificadas nivel" },
          ],
        },
        {
          id: "voz", label: "Lo que opinan", icono: MessageSquareQuote,
          vistas: [
            { id: "encuestas", label: "Encuestas", desc: "Pregunta de la semana: resultados y nombres por revisar", icono: Vote, aviso: u.encuestas, pistas: "encuestas pregunta semana votacion sondeo empresa sueño soñada entrevista opinion candidatos resultados" },
            { id: "opiniones", label: "Opiniones", desc: "Reseñas de empresas por moderar", icono: MessageSquareQuote, aviso: u.opiniones, pistas: "reseñas moderar" },
            { id: "salarios", label: "Salarios", desc: "Sueldos aportados y empresas que quieren el informe", icono: Banknote, pistas: "salario sueldo aportes radar informe lista espera empresas pro" },
          ],
        },
      ],
    },
    {
      id: "empresas", label: "Empresas", ...AREA.empresas,
      paginas: [
        {
          id: "directorio", label: "Tus empresas", icono: Building2,
          vistas: [
            { id: "empresas", label: "Cuentas", desc: "Verificar, planes y pedidos de ayuda", icono: BadgeCheck, aviso: u.pedidos, pistas: "cuentas de empresas verificar planes pedidos ayuda acceso mensajes" },
            { id: "aliadas", label: "Las que publican", desc: "Con cuenta, por formulario o flyer, y hacerles su flyer", icono: Star, pistas: "empresas que publican aliadas gracias instagram destacar flyer whatsapp canal registradas formulario" },
            { id: "marcaemp", label: "Marca empleadora", desc: "Beneficios, fotos y cultura", icono: Sparkles, aviso: u.marca, pistas: "marca empleadora employer branding beneficios fotos cultura meta 10" },
            { id: "radar", label: "Radar", desc: "Todas las empresas: ranking, vistas, aplicaciones y si tienen cuenta", icono: Radar, pistas: "radar de empresas ranking vistas aplicaciones registradas todas empresas top podio publicaciones oportunidades buscar existe cuenta verificada" },
          ],
        },
        {
          id: "atraer", label: "Atraer empresas", icono: Rocket,
          vistas: [
            { id: "crm", label: "Motor de empresas", desc: "Correos para atraer empresas nuevas", icono: Mail, pistas: "crm prospeccion correos alianzas inclusivas" },
            { id: "avisosrec", label: "Avisos a reclutadores", desc: "Avisa con un toque a quien publicó en LinkedIn", icono: Megaphone, cola: u.avisos, pistas: "linkedin reclutadores avisar comentar mensaje conexion seguir pagina publicar reclamar empresa muro publicacion" },
          ],
        },
      ],
    },
    {
      id: "difusion", label: "Difusión", ...AREA.difusion,
      paginas: [
        {
          id: "compartir", label: "Compartir", icono: Share2,
          vistas: [
            { id: "grupos", label: "Por grupos", desc: "Enlaces con su imagen por oficio, área o provincia, y cuánta gente trajo cada uno", icono: Share2, pistas: "grupos oficios profesiones areas enlaces canal whatsapp estado facebook linkedin telegram compartir imagen tarjeta choferes servicio limpieza visitas" },
            { id: "disenos", label: "Todos los diseños", desc: "Cada imagen de Enlace con su enlace. Busca por empresa y sale todo lo suyo", icono: Images, pistas: "diseños disenos imagenes miniaturas galeria todas empresa logo enlace link copiar vacante pagina blog provincia oficio modelo descargar arte" },
            { id: "estudio", label: "Estudio viral", desc: "Carruseles para Instagram, Facebook y WhatsApp", icono: Clapperboard, pistas: "instagram carrusel redes whatsapp" },
          ],
        },
        { id: "instagram", label: "Instagram", icono: Instagram, vistas: [{ id: "feed", label: "Feed de Instagram", desc: "Lo publicado y lo que viene, como se ve en el perfil", icono: Instagram, pistas: "instagram feed cuadricula programadas proximas publicadas calendario contenido" }] },
        { id: "blog", label: "Blog", icono: Newspaper, vistas: [{ id: "blog", label: "Blog", desc: "Escribir y publicar artículos de «Entre líneas»", icono: Newspaper, pistas: "articulos escribir entre lineas" }] },
      ],
    },
    {
      id: "ingresos", label: "Ingresos", ...AREA.ingresos,
      paginas: [
        {
          id: "candidatos-pago", label: "Enlace Plus", icono: Sparkles,
          vistas: [
            { id: "plus", label: "Plan Plus", desc: "Pagos por confirmar, precios, correos y resultados", icono: Sparkles, pistas: "enlace plus premium pagos transferencias paypal planes candidatos suscripcion dinero ingresos" },
            { id: "pedidos", label: "Pedidos de CV", desc: "Servicios que pidieron los candidatos", icono: FileText, pistas: "impulso cobros" },
          ],
        },
        { id: "emprende", label: "Enlace Emprende", icono: Store, vistas: [{ id: "vitrina", label: "Enlace Emprende", desc: "Independientes que le venden a empresas: radar, pedidos, correos y lanzamiento", icono: Store, pistas: "emprende vitrina proveedores independientes microempresarios emprendedores pedidos cotizacion catering uniformes sellos fundador" }] },
        { id: "marcas", label: "Espacios de marcas", icono: Megaphone, vistas: [{ id: "marcas", label: "Espacios de marcas", desc: "Anuncios de NST, Perfila y CENTALIA", icono: Megaphone, pistas: "anuncios publicidad marcas neuro stem talent perfila centalia patrocinio" }] },
      ],
    },
    {
      id: "ajustes", label: "Ajustes", ...AREA.ajustes,
      paginas: [
        {
          id: "sitio", label: "El sitio", icono: ToggleRight,
          vistas: [
            { id: "control", label: "Interruptores y avisos", desc: "Encender o pausar funciones del sitio", icono: ToggleRight, pistas: "pausar apagar encender aviso sitio" },
            { id: "textos", label: "Textos", desc: "Títulos de la portada y datos de pago", icono: Type, pistas: "textos del sitio portada titulos pago" },
            { id: "apariencia", label: "Apariencia", desc: "Página de la vacante, colores y letras", icono: Palette, pistas: "colores portada taller vacante diseño secciones" },
          ],
        },
        {
          id: "registro", label: "Cuentas y registro", icono: UserCog,
          vistas: [
            { id: "usuarios", label: "Usuarios", desc: "Cuentas y permisos de administración", icono: UserCog, pistas: "admin roles cuentas" },
            { id: "correos", label: "Correos enviados", desc: "Lo que sale por Brevo, Resend y Zoho", icono: Mail, pistas: "correos emails alertas enviados brevo resend zoho envios" },
            { id: "actividad", label: "Actividad", desc: "Historial de cambios en el panel", icono: History, pistas: "auditoria historial" },
            { id: "exportar", label: "Descargar datos", desc: "Bajar listas en Excel o CSV", icono: Download, pistas: "csv excel exportar" },
          ],
        },
      ],
    },
  ];
}

/** Lo que espera una decisión, dicho completo (la campana). */
const FRASE: Partial<Record<TabId, string>> = {
  aprobar: "Vacantes por aprobar", borradores: "Borradores por revisar", reportes: "Reportes de vacantes", empresas: "Pedidos de empresas",
  opiniones: "Opiniones por moderar", marcaemp: "Empresas que mejoraron su marca", contrataciones: "Personas que consiguieron empleo",
  encuestas: "Nombres de empresa por revisar en encuestas", talento: "Talento Listo: ternas y respuestas",
};
export const pendientesDe = (areas: Area[]): Pendiente[] =>
  areas.flatMap((a) => a.paginas.flatMap((p) => p.vistas.filter((v) => v.aviso).map((v) => ({ texto: FRASE[v.id] ?? v.label, n: v.aviso!, ir: v.id, color: a.color }))));
