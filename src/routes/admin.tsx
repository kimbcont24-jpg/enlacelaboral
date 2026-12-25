import { createFileRoute, useNavigate } from "@tanstack/react-router";
import internoCss from "@/estilos/interno.css?url";
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { ShieldCheck, ImageUp, Inbox, Instagram, Star, Loader2, Send, Settings, ToggleRight, Type, Palette, UserCog, History, Download, LayoutDashboard, Briefcase, SquarePen, ListChecks, FileSpreadsheet, ShieldAlert, Users, FileText, MessageSquareQuote, Building2, BadgeCheck, Sparkles, Mail, Megaphone, Rocket, Clapperboard, Newspaper, PartyPopper, Radar, Vote, LayoutGrid, MousePointerClick, Store, Share2, Images, Bot, MailSearch, Ban, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { Header } from "@/components/site/Header";
import { supabase } from "@/integrations/supabase/client";
import { Inicio } from "@/components/admin/Inicio";
import { Ficha } from "@/components/admin/Ficha";
import { Buscador, type Comando } from "@/components/admin/Buscador";
import { MenuAdmin, PestanasArea, type AreaMenu, type Pendiente } from "@/components/admin/MenuAdmin";
import { CLAVE_MARCA_VISTO, TABS, type TabId } from "@/components/admin/comun";
import type { BorradorRow } from "@/lib/borradores";
import { noContarEsteEquipo } from "@/lib/cv-uso";
import { PULSO_CERO, pedirPulso, type Pulso, type RefFicha } from "@/lib/panel-admin";
import { SELECT, rowToVacante, type Vacante, type VacanteRow } from "@/lib/vacantes";

/** Cada sección se baja solo cuando se abre. Si hubo una publicación nueva y el archivo viejo ya no existe, recarga una vez. */
async function seguro<M>(traer: () => Promise<M>): Promise<M> {
  try {
    const m = await traer();
    try { sessionStorage.removeItem("admin-recarga"); } catch { /* nada */ }
    return m;
  } catch (e) {
    let ya = true;
    try { ya = sessionStorage.getItem("admin-recarga") === "1"; sessionStorage.setItem("admin-recarga", "1"); } catch { /* sin almacenamiento */ }
    if (!ya) { window.location.reload(); return new Promise<never>(() => undefined); }
    throw e;
  }
}
const Actividad = lazy(() => seguro(() => import("@/components/admin/Actividad")).then((m) => ({ default: m.Actividad })));
const Exportar = lazy(() => seguro(() => import("@/components/admin/Exportar")).then((m) => ({ default: m.Exportar })));
const Estudio = lazy(() => seguro(() => import("@/components/admin/Estudio")).then((m) => ({ default: m.Estudio })));
const FeedIG = lazy(() => seguro(() => import("@/components/admin/FeedIG")).then((m) => ({ default: m.FeedIG })));
const Apariencia = lazy(() => seguro(() => import("@/components/admin/Apariencia")).then((m) => ({ default: m.Apariencia })));
const Blog = lazy(() => seguro(() => import("@/components/admin/Blog")).then((m) => ({ default: m.Blog })));
const DesdeFotos = lazy(() => seguro(() => import("@/components/admin/DesdeFotos")).then((m) => ({ default: m.DesdeFotos })));
const Control = lazy(() => seguro(() => import("@/components/admin/Control")).then((m) => ({ default: m.Control })));
const CorreosEnviados = lazy(() => seguro(() => import("@/components/admin/CorreosEnviados")).then((m) => ({ default: m.CorreosEnviados })));
const Empresas = lazy(() => seguro(() => import("@/components/admin/Empresas")).then((m) => ({ default: m.Empresas })));
const MarcaEmpleadora = lazy(() => seguro(() => import("@/components/admin/MarcaEmpleadora")).then((m) => ({ default: m.MarcaEmpleadora })));
const CrmEmpresas = lazy(() => seguro(() => import("@/components/admin/CrmEmpresas")).then((m) => ({ default: m.CrmEmpresas })));
const Aliadas = lazy(() => seguro(() => import("@/components/admin/Aliadas")).then((m) => ({ default: m.Aliadas })));
const OrigenVacantes = lazy(() => seguro(() => import("@/components/admin/OrigenVacantes")).then((m) => ({ default: m.OrigenVacantes })));
const RadarEmpresas = lazy(() => seguro(() => import("@/components/admin/RadarEmpresas")).then((m) => ({ default: m.RadarEmpresas })));
const AvisosReclutadores = lazy(() => seguro(() => import("@/components/admin/AvisosReclutadores")).then((m) => ({ default: m.AvisosReclutadores })));
const Destacadas = lazy(() => seguro(() => import("@/components/admin/Destacadas")).then((m) => ({ default: m.Destacadas })));
const Contrataciones = lazy(() => seguro(() => import("@/components/admin/Contrataciones")).then((m) => ({ default: m.Contrataciones })));
const Insignias = lazy(() => seguro(() => import("@/components/admin/Insignias")).then((m) => ({ default: m.Insignias })));
const Encuestas = lazy(() => seguro(() => import("@/components/admin/Encuestas")).then((m) => ({ default: m.Encuestas })));
const BancoTalento = lazy(() => seguro(() => import("@/components/admin/BancoTalento")).then((m) => ({ default: m.BancoTalento })));
const TalentoListo = lazy(() => seguro(() => import("@/components/admin/TalentoListo")).then((m) => ({ default: m.TalentoListo })));
const PlusAdmin = lazy(() => seguro(() => import("@/components/admin/Plus")).then((m) => ({ default: m.Plus })));
const Vitrina = lazy(() => seguro(() => import("@/components/admin/Vitrina")).then((m) => ({ default: m.Vitrina })));
const EspaciosMarcas = lazy(() => seguro(() => import("@/components/admin/EspaciosMarcas")).then((m) => ({ default: m.EspaciosMarcas })));
const Reportes = lazy(() => seguro(() => import("@/components/admin/Reportes")).then((m) => ({ default: m.Reportes })));
const Usuarios = lazy(() => seguro(() => import("@/components/admin/Usuarios")).then((m) => ({ default: m.Usuarios })));
const Opiniones = lazy(() => seguro(() => import("@/components/admin/Opiniones")).then((m) => ({ default: m.Opiniones })));
const secciones = () => seguro(() => import("@/components/admin/Secciones"));
const CompartirEnCanal = lazy(() => secciones().then((m) => ({ default: m.CompartirEnCanal })));
const Publicar = lazy(() => secciones().then((m) => ({ default: m.Publicar })));
const Borradores = lazy(() => seguro(() => import("@/components/admin/Borradores")).then((m) => ({ default: m.Borradores })));
const PorAprobar = lazy(() => seguro(() => import("@/components/admin/PorAprobar")).then((m) => ({ default: m.PorAprobar })));
const UsoNexa = lazy(() => seguro(() => import("@/components/admin/UsoNexa")).then((m) => ({ default: m.UsoNexa })));
const SalariosPanel = lazy(() => seguro(() => import("@/components/admin/SalariosPanel")).then((m) => ({ default: m.SalariosPanel })));
const UsoCV = lazy(() => seguro(() => import("@/components/admin/UsoCV")).then((m) => ({ default: m.UsoCV })));
const UsoRedes = lazy(() => seguro(() => import("@/components/admin/UsoRedes")).then((m) => ({ default: m.UsoRedes })));
const CompartirGrupos = lazy(() => seguro(() => import("@/components/admin/CompartirGrupos")).then((m) => ({ default: m.CompartirGrupos })));
const CentroRobots = lazy(() => seguro(() => import("@/components/admin/CentroRobots")).then((m) => ({ default: m.CentroRobots })));
const CorreosPorConseguir = lazy(() => seguro(() => import("@/components/admin/CorreosPorConseguir")).then((m) => ({ default: m.CorreosPorConseguir })));
const ListaNegra = lazy(() => seguro(() => import("@/components/admin/ListaNegra")).then((m) => ({ default: m.ListaNegra })));
const ColaWhatsApp = lazy(() => seguro(() => import("@/components/admin/ColaWhatsApp")).then((m) => ({ default: m.ColaWhatsApp })));
const Disenos = lazy(() => seguro(() => import("@/components/admin/Disenos")).then((m) => ({ default: m.Disenos })));
const MisVacantes = lazy(() => secciones().then((m) => ({ default: m.MisVacantes })));
const Aplicaciones = lazy(() => secciones().then((m) => ({ default: m.Aplicaciones })));
const CargaMasiva = lazy(() => secciones().then((m) => ({ default: m.CargaMasiva })));
const Pedidos = lazy(() => secciones().then((m) => ({ default: m.Pedidos })));
const Textos = lazy(() => secciones().then((m) => ({ default: m.Textos })));

export const Route = createFileRoute("/admin")({
  validateSearch: (s: Record<string, unknown>): { s?: TabId; editar?: string } => ({
    s: s["s"] !== "inicio" && (TABS as readonly unknown[]).includes(s["s"]) ? (s["s"] as TabId) : undefined,
    editar: typeof s["editar"] === "string" ? (s["editar"] as string) : undefined,
  }),
  head: () => ({ links: [{ rel: "stylesheet", href: internoCss }], meta: [{ title: "Administración | Enlace Laboral" }, { name: "robots", content: "noindex" }] }),
  component: Admin,
});

type Tab = TabId;
/** Cola de WhatsApp, correos por conseguir y lista negra: se muestran cuando su parte de la base esté aplicada (sql/2026-12-25-lista-negra-sin-correo-cola.sql). */
const HERRAMIENTAS_25DIC = false;


function Admin() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [estado, setEstado] = useState<"cargando" | "no" | "si">("cargando");
  const [uid, setUid] = useState("");
  // La sección vive en la dirección (?s=borradores): sobrevive al refrescar y funciona «atrás».
  const tab: Tab = search.s ?? "inicio";
  const setTab = useCallback((t: Tab) => void navigate({ to: "/admin", search: t === "inicio" ? {} : { s: t } }), [navigate]);
  const [pila, setPila] = useState<RefFicha[]>([]);
  const verFicha = useCallback((f: RefFicha) => setPila((p) => [...p, f]), []);
  const cerrarFicha = useCallback(() => setPila([]), []);
  const [editar, setEditar] = useState<Vacante | null>(null);
  const [desde, setDesde] = useState<BorradorRow | null>(null);
  const [pulso, setPulso] = useState<Pulso>(PULSO_CERO);
  const { borradores: pendientes, reportes: reportesNuevos, revision: porAprobar, pedidos: pedidosEmp, opiniones: opinionesPend, marca: marcaNueva, contrataciones: contratNuevas, encuestas: encuestasPend, avisos: avisosRec } = pulso;
  const ternasAviso = pulso.ternas + pulso.si;
  const [buscar, setBuscar] = useState(false);
  const [avisos, setAvisos] = useState(false);
  const previo = useRef<Record<string, number> | null>(null);

  useEffect(() => { try { setAvisos(localStorage.getItem("admin-avisos") === "1" && typeof Notification !== "undefined" && Notification.permission === "granted"); } catch { /* sin almacenamiento */ } }, []);

  /** Todos los contadores en una sola consulta (`panel_pulso`). */
  const contar = useCallback(async () => {
    let ahora: Pulso;
    try {
      let visto: string | null = null;
      try { visto = localStorage.getItem(CLAVE_MARCA_VISTO); } catch { /* sin almacenamiento */ }
      ahora = await pedirPulso(visto);
    } catch { return; /* sin conexión: se queda lo último que se supo */ }
    setPulso(ahora);
    // Avisos en este dispositivo: solo cuando algo sube desde la última revisión
    const ant = previo.current;
    previo.current = ahora;
    if (!ant) return;
    const textos: Partial<Record<keyof Pulso, [string, string]>> = { aplicaciones: ["aplicación nueva", "aplicaciones nuevas"], reportes: ["reporte de vacante", "reportes de vacantes"], borradores: ["borrador por revisar", "borradores por revisar"], pedidos: ["pedido de empresa", "pedidos de empresas"], revision: ["vacante por aprobar", "vacantes por aprobar"], opiniones: ["opinión por moderar", "opiniones por moderar"], marca: ["empresa mejoró su marca empleadora", "empresas mejoraron su marca empleadora"], contrataciones: ["persona consiguió empleo", "personas consiguieron empleo"], ternas: ["pedido de terna (Talento Listo)", "pedidos de ternas (Talento Listo)"], si: ["candidato dijo que sí a una terna", "candidatos dijeron que sí a una terna"] };
    const nuevos = (Object.keys(textos) as (keyof Pulso)[]).filter((k) => ahora[k] > ant[k]).map((k) => { const n = ahora[k] - ant[k]; return `${n} ${textos[k]![n === 1 ? 0 : 1]}`; });
    if (!nuevos.length) return;
    toast.info(`Enlace Laboral: ${nuevos.join(" · ")}`);
    try {
      if (localStorage.getItem("admin-avisos") === "1" && typeof Notification !== "undefined" && Notification.permission === "granted") {
        new Notification("Enlace Laboral", { body: nuevos.join("\n"), icon: "/favicon.ico", tag: "enlace-admin" });
      }
    } catch { /* el navegador no deja */ }
  }, []);
  useEffect(() => { if (estado === "si") noContarEsteEquipo(); }, [estado]);
  useEffect(() => { if (estado === "si") void contar(); }, [estado, contar, tab]);
  useEffect(() => {
    if (estado !== "si") return;
    const t = setInterval(() => void contar(), 60_000);
    return () => clearInterval(t);
  }, [estado, contar]);

  const totalAvisos = pendientes + reportesNuevos + porAprobar + pedidosEmp + opinionesPend + marcaNueva + contratNuevas + ternasAviso + encuestasPend;
  useEffect(() => {
    document.title = `${totalAvisos ? `(${totalAvisos}) ` : ""}Administración | Enlace Laboral`;
  }, [totalAvisos]);

  const alternarAvisos = async () => {
    if (avisos) { try { localStorage.setItem("admin-avisos", "0"); } catch { /* nada */ } setAvisos(false); toast("Avisos desactivados en este dispositivo"); return; }
    if (typeof Notification === "undefined") return void toast.error("Este navegador no permite notificaciones. En iPhone: agrega el sitio a la pantalla de inicio primero.");
    const permiso = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (permiso !== "granted") return void toast.error("No diste permiso. Puedes activarlo en los ajustes del navegador para este sitio.");
    try { localStorage.setItem("admin-avisos", "1"); } catch { /* nada */ }
    setAvisos(true);
    new Notification("Enlace Laboral", { body: "Listo: te aviso aquí cuando entren aplicaciones, reportes o borradores (con el panel abierto).", icon: "/favicon.ico" });
  };

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const escribiendo = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); setBuscar((b) => !b); }
      else if (e.key === "/" && !escribiendo) { e.preventDefault(); setBuscar(true); }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return void navigate({ to: "/auth" });
      setUid(data.user.id);
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id).eq("role", "admin");
      setEstado(roles && roles.length ? "si" : "no");
    })();
  }, [navigate]);

  useEffect(() => {
    if (estado !== "si" || !search.editar) return;
    void (async () => {
      const { data } = await supabase.from("vacantes").select(SELECT).eq("id", search.editar!).maybeSingle();
      if (data) {
        setEditar(rowToVacante(data as unknown as VacanteRow));
        void navigate({ to: "/admin", search: { s: "publicar", editar: search.editar }, replace: true });
      } else {
        toast.error("No encontré esa vacante.");
      }
    })();
  }, [estado, search.editar, navigate]);

  const cerrarEdicion = () => {
    setEditar(null);
    if (search.editar) void navigate({ to: "/admin", search: { s: "publicar" }, replace: true });
  };

  const salir = async () => {
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  };

  const ajustes: AreaMenu = {
    id: "ajustes", label: "Ajustes", icono: Settings,
    items: [
      { id: "control", label: "Interruptores y avisos", desc: "Encender o pausar funciones del sitio", icono: ToggleRight, pistas: "pausar apagar encender aviso sitio" },
      { id: "textos", label: "Textos del sitio", desc: "Títulos de la portada y datos de pago", icono: Type, pistas: "portada titulos pago" },
      { id: "apariencia", label: "Apariencia", desc: "Diseño de la página de la vacante, colores y letras", icono: Palette, pistas: "colores portada taller vacante diseño secciones" },
      { id: "usuarios", label: "Usuarios", desc: "Cuentas y permisos de administración", icono: UserCog, pistas: "admin roles cuentas" },
      { id: "actividad", label: "Actividad", desc: "Historial de cambios en el panel", icono: History, pistas: "auditoria historial" },
      { id: "exportar", label: "Descargar datos", desc: "Bajar listas en Excel o CSV", icono: Download, pistas: "csv excel exportar" },
    ],
  };
  const areasMenu: AreaMenu[] = [
    { id: "inicio", label: "Hoy", icono: LayoutDashboard, items: [{ id: "inicio", label: "Resumen de hoy", icono: LayoutDashboard, pistas: "inicio centro de mando indicadores metas salud tablero dashboard" }, { id: "robots", label: "Centro de robots", desc: "Qué trabaja solo, si algo falló y su interruptor", icono: Bot, pistas: "robots automatizaciones tareas programadas claude fallas pausar redes navidad avisos celular encender apagar" }, ...(HERRAMIENTAS_25DIC ? [{ id: "colawa" as TabId, label: "Cola de WhatsApp", desc: "Mensajes ya escritos, uno tras otro. Tú tocas enviar", icono: MessageCircle, pistas: "whatsapp recordar empresas candidatos sin responder mensajes cola confirmar" }] : []), { id: "correos", label: "Correos enviados", desc: "Lo que sale por Brevo, Resend y Zoho", icono: Mail, pistas: "correos emails alertas enviados brevo resend zoho envios" }] },
    {
      id: "vacantes", label: "Vacantes", icono: Briefcase, aviso: pendientes + reportesNuevos + porAprobar,
      items: [
        { id: "aprobar", label: "Vacantes por aprobar", desc: "Las que detuvo el supervisor y esperan tu decisión", icono: ShieldAlert, aviso: porAprobar, llamativo: true, pistas: "supervisor dudosas sospechosas estafa revisar aprobar descartar interior provincias confianza" },
        { id: "publicar", label: editar ? "Editando vacante" : "Publicar", desc: "Escribe o pega el texto de una vacante", icono: SquarePen, pistas: "nueva vacante pegar texto" },
        { id: "fotos", label: "Desde fotos", desc: "Sube flyers y se leen solos", icono: ImageUp, pistas: "flyer imagen ocr subir" },
        { id: "borradores", label: "Borradores", desc: "Vacantes que esperan tu revisión", icono: Inbox, aviso: pendientes, pistas: "revisar pendientes correo" },
        { id: "vacantes", label: "Publicadas", desc: "Pausar, renovar, destacar o editar", icono: ListChecks, pistas: "pausar renovar destacar borrar editar" },
        { id: "destacadas", label: "Destacadas", desc: "Cuáles salen primero y hasta cuándo", icono: Star, pistas: "destacar destacadas estrella arriba primero inicio portada fijar vencer dias" },
        { id: "masiva", label: "Carga masiva", desc: "Desde hojas de Google o Excel", icono: FileSpreadsheet, pistas: "hoja google csv excel" },
        ...(HERRAMIENTAS_25DIC ? [{ id: "sincorreo" as TabId, label: "Consígueme el correo", desc: "Vacantes que esperan por el correo de la empresa", icono: MailSearch, pistas: "sin correo email empresa falta conseguir reclutamiento linkedin aldaba" }] : []),
        ...(HERRAMIENTAS_25DIC ? [{ id: "listanegra" as TabId, label: "Lista negra", desc: "De quién nunca se publica nada, en todos los robots", icono: Ban, pistas: "bloquear prohibido recludr rey duran competencia fuente vetar" }] : []),
        { id: "reportes", label: "Reportes", desc: "Avisos de posibles estafas", icono: ShieldAlert, aviso: reportesNuevos, pistas: "estafa denuncia" },
      ],
    },
    {
      id: "candidatos", label: "Candidatos", icono: Users, aviso: opinionesPend + contratNuevas + ternasAviso + encuestasPend,
      items: [
        { id: "talento", label: "Talento Listo", desc: "Ternas para empresas: invitar, recibir el sí y enviar", icono: Sparkles, aviso: ternasAviso, pistas: "talento listo terna ternas candidatos listos empresas pedido invitar whatsapp si sigues buscando banco vivo" },
        { id: "banco", label: "Banco de Talento", desc: "Inscritos, meta de 1,000 y perfiles para empresas", icono: Users, pistas: "banco elegibles talento inscritos meta perfiles recomendar empresas premium candidatos" },
        { id: "aplicaciones", label: "Aplicaciones", desc: "Quién aplicó y el reenvío a empresas", icono: Send, pistas: "candidatos postulaciones reenvio" },
        { id: "contrataciones", label: "Contrataciones", desc: "Quién consiguió empleo por Enlace", icono: PartyPopper, aviso: contratNuevas, pistas: "contratados consiguio empleo trabajo exito historias testimonios colocaciones resultados impacto" },
        { id: "encuestas", label: "Encuestas", desc: "Pregunta de la semana: resultados y nombres por revisar", icono: Vote, aviso: encuestasPend, pistas: "encuestas pregunta semana votacion sondeo empresa sueño soñada entrevista opinion candidatos resultados" },
        { id: "salarios", label: "Salarios", desc: "Sueldos aportados y empresas que quieren el informe", icono: Radar, pistas: "salario sueldo aportes radar informe lista espera empresas pro" },
        { id: "insignias", label: "Insignias", desc: "Resultados y las situaciones con su respuesta", icono: BadgeCheck, pistas: "pruebas habilidades competencias resultados banco preguntas perfila verificadas nivel" },
        { id: "usonexa", label: "Nexa", desc: "Cuánto la usan, para qué y qué no supo responder", icono: FileText, pistas: "nexa robot asistente chat preguntas uso numeros metricas" },
        { id: "usocv", label: "Creador de CV", desc: "Cuántos entran, cuántos lo descargan y qué diseños usan", icono: FileText, pistas: "cv curriculum descargas diseños plantillas uso numeros metricas pdf" },
        { id: "pedidos", label: "Pedidos de CV", desc: "Servicios que pidieron los candidatos", icono: FileText, pistas: "impulso cobros" },
        { id: "opiniones", label: "Opiniones", desc: "Reseñas de empresas por moderar", icono: MessageSquareQuote, aviso: opinionesPend, pistas: "reseñas moderar" },
      ],
    },
    {
      id: "empresas", label: "Empresas", icono: Building2, aviso: pedidosEmp + marcaNueva,
      items: [
        { id: "radar", label: "Radar de empresas", desc: "Todas las empresas: rankings, vistas, aplicaciones y si ya están registradas", icono: Radar, pistas: "radar ranking vistas aplicaciones registradas todas empresas top podio publicaciones oportunidades buscar existe cuenta verificada" },
        { id: "origen", label: "¿Quién publicó y quién aprobó?", desc: "Con cuenta vs. enviadas sin cuenta y aprobadas por Claude o por ti", icono: ShieldCheck, pistas: "origen aprobacion aprobada claude kim cuenta sin cuenta flyer formulario quien publico control registro" },
        { id: "aliadas", label: "Empresas que publican", desc: "Con cuenta, por formulario o flyer · hacer flyers", icono: Star, pistas: "aliadas gracias instagram destacar flyer whatsapp canal registradas formulario" },
        { id: "empresas", label: "Cuentas de empresas", desc: "Verificar, planes y pedidos", icono: BadgeCheck, aviso: pedidosEmp, pistas: "verificar planes" },
        { id: "marcaemp", label: "Marca empleadora", desc: "Beneficios, fotos y cultura", icono: Sparkles, aviso: marcaNueva, pistas: "marca empleadora employer branding beneficios fotos cultura meta 10" },
        { id: "crm", label: "Motor de empresas", desc: "Correos para atraer empresas nuevas", icono: Mail, pistas: "crm prospeccion correos alianzas inclusivas" },
        { id: "marcas", label: "Espacios de marcas", desc: "Anuncios de NST, Perfila y CENTALIA", icono: Megaphone, pistas: "anuncios publicidad marcas neuro stem talent perfila centalia patrocinio" },
        { id: "plus", label: "Enlace Plus", desc: "Plan para candidatos: pagos por confirmar, precios, correos y resultados", icono: Sparkles, pistas: "plus premium pagos transferencias paypal planes candidatos suscripcion dinero ingresos" },
        { id: "vitrina", label: "Enlace Emprende", desc: "Independientes que le venden a empresas: radar, pedidos, correos y lanzamiento", icono: Store, pistas: "emprende vitrina proveedores independientes microempresarios emprendedores pedidos cotizacion catering uniformes sellos fundador" },
      ],
    },
    {
      id: "crecer", label: "Crecer", icono: Rocket, aviso: avisosRec,
      items: [
        { id: "avisosrec", label: "Avisos a reclutadores", desc: "Avisa con un toque a quien publicó en LinkedIn: que te siga, publique y reclame su empresa", icono: Megaphone, aviso: avisosRec, pistas: "linkedin reclutadores avisar comentar mensaje conexion seguir pagina publicar reclamar empresa muro publicacion" },
        { id: "grupos", label: "Compartir por grupos", desc: "Enlaces con su imagen por oficio, área o provincia, listos para tu canal, y cuánta gente trajo cada uno", icono: Share2, pistas: "grupos oficios profesiones areas enlaces canal whatsapp estado facebook linkedin telegram compartir imagen tarjeta choferes servicio limpieza visitas" },
        { id: "disenos", label: "Todos los diseños", desc: "Cada imagen de Enlace en pequeño, con su enlace. Busca por empresa y sale todo lo suyo", icono: Images, pistas: "diseños disenos imagenes miniaturas galeria todas empresa logo enlace link copiar vacante pagina blog provincia oficio modelo descargar arte" },
        { id: "usoredes", label: "Toques en tus redes", desc: "Cuánta gente va a Instagram, WhatsApp, LinkedIn y Telegram, y desde qué lugar", icono: MousePointerClick, pistas: "seguidores seguir instagram whatsapp linkedin telegram canal redes toques clics pie numeros metricas" },
        { id: "feed", label: "Feed de Instagram", desc: "Lo publicado y lo que viene, como se ve en el perfil", icono: LayoutGrid, pistas: "instagram feed cuadricula programadas proximas publicadas calendario contenido" },
        { id: "estudio", label: "Estudio viral", desc: "Piezas para Instagram y WhatsApp", icono: Clapperboard, pistas: "instagram carrusel redes whatsapp" },
        { id: "blog", label: "Blog", desc: "Escribir y publicar artículos", icono: Newspaper, pistas: "articulos escribir" },
      ],
    },
  ];
  const todas = [...areasMenu, ajustes];
  const areaActual = todas.find((g) => g.items.some((t) => t.id === tab)) ?? areasMenu[0]!;
  const itemActual = areaActual.items.find((t) => t.id === tab);
  const ir = (t: Tab) => { setPila([]); setTab(t); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const publicarNueva = () => { cerrarEdicion(); setDesde(null); ir("publicar"); };
  const listaPendientes: Pendiente[] = ([
    ["Borradores por revisar", pendientes, "borradores"],
    ["Vacantes por aprobar", porAprobar, "aprobar"],
    ["Reportes de vacantes", reportesNuevos, "reportes"],
    ["Pedidos de empresas", pedidosEmp, "empresas"],
    ["Opiniones por moderar", opinionesPend, "opiniones"],
    ["Empresas que mejoraron su marca", marcaNueva, "marcaemp"],
    ["Personas que consiguieron empleo", contratNuevas, "contrataciones"],
    ["Encuestas: nombres de empresa por revisar", encuestasPend, "encuestas"],
    ["Talento Listo: ternas y respuestas por atender", ternasAviso, "talento"],
    ["Reclutadores por avisar en LinkedIn", avisosRec, "avisosrec"],
  ] as [string, number, Tab][]).filter(([, n]) => n > 0).map(([texto, n, ir]) => ({ texto, n, ir }));

  const comandos: Comando[] = [
    ...todas.flatMap((g) => g.items.map((t) => ({ id: `tab-${t.id}`, titulo: t.label, grupo: g.label, pistas: `${t.pistas ?? ""} ${t.desc ?? ""}`, aviso: t.aviso, accion: () => ir(t.id) }))),
    { id: "a-publicar", titulo: "Publicar una vacante nueva", grupo: "Acciones", pistas: "crear", accion: () => { cerrarEdicion(); ir("publicar"); } },
    { id: "a-fotos", titulo: "Subir flyers de vacantes", grupo: "Acciones", pistas: "fotos imagen", accion: () => ir("fotos") },
    { id: "a-avisos", titulo: avisos ? "Desactivar avisos en este dispositivo" : "Activar avisos en este dispositivo", grupo: "Acciones", pistas: "notificaciones celular alerta", accion: () => void alternarAvisos() },
    { id: "a-sitio", titulo: "Abrir el sitio público", grupo: "Acciones", pistas: "ver pagina inicio", accion: () => window.open("/", "_blank") },
    { id: "a-vacantes", titulo: "Ver vacantes como candidato", grupo: "Acciones", pistas: "pagina publica", accion: () => window.open("/vacantes", "_blank") },
    { id: "a-salir", titulo: "Cerrar sesión", grupo: "Acciones", pistas: "salir", accion: () => void salir() },
  ];

  return (
    <div className="min-h-screen bg-background pb-24 text-foreground lg:pb-0">
      {estado === "si" ? (
        <MenuAdmin areas={areasMenu} ajustes={ajustes} tab={tab} onIr={ir} onBuscar={() => setBuscar(true)} onPublicar={publicarNueva} pendientes={listaPendientes} avisosActivos={avisos} onAlternarAvisos={() => void alternarAvisos()} onSalir={() => void salir()} />
      ) : <Header />}
      <Buscador abierto={buscar} onCerrar={() => setBuscar(false)} comandos={comandos} onVer={verFicha} onBorradores={() => ir("borradores")} />
      <Ficha pila={pila} onVer={verFicha} onAtras={() => setPila((p) => p.slice(0, -1))} onCerrar={cerrarFicha} onEditar={(id) => { cerrarFicha(); void navigate({ to: "/admin", search: { s: "publicar", editar: id } }); }} />
      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        {estado === "cargando" && <div className="flex justify-center py-20"><Loader2 className="size-6 animate-spin text-primary" /></div>}
        {estado === "no" && <p className="py-20 text-center text-muted-foreground">Esta sección es solo para la administradora.</p>}
        {estado === "si" && (
          <div>
            {tab !== "inicio" && (
              <div className="border-b border-border pb-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-primary"><areaActual.icono className="size-3.5" aria-hidden="true" />{areaActual.label}</p>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{itemActual?.label ?? "Panel de Enlace Laboral"}</h1>
                {itemActual?.desc && <p className="mt-1 text-sm text-muted-foreground">{itemActual.desc}</p>}
                <PestanasArea area={areaActual} tab={tab} onIr={ir} />
              </div>
            )}
          <Suspense fallback={null}>{tab !== "inicio" && <CompartirEnCanal />}</Suspense>
          <div className={tab === "inicio" ? "" : "mt-6"}>
          <Suspense fallback={<div className="flex justify-center py-20"><Loader2 className="size-6 animate-spin text-primary" aria-label="Abriendo la sección" /></div>}>
            {tab === "inicio" && <Inicio onIr={ir} onVer={verFicha} pulso={pulso} uid={uid} avisos={avisos} onAvisos={() => void alternarAvisos()} />}
            {tab === "fotos" && <DesdeFotos uid={uid} />}
            {tab === "estudio" && <Estudio />}
            {tab === "feed" && <FeedIG />}
            {tab === "exportar" && <Exportar />}
            {tab === "publicar" && <Publicar uid={uid} editar={editar} desde={desde} alPublicarBorrador={() => { setDesde(null); void contar(); setTab("borradores"); }} alTerminar={() => { cerrarEdicion(); setTab("vacantes"); }} cancelar={() => { setDesde(null); cerrarEdicion(); }} />}
            {tab === "borradores" && <Borradores uid={uid} onRevisar={(r) => { cerrarEdicion(); setDesde(r); setTab("publicar"); window.scrollTo({ top: 0, behavior: "smooth" }); }} onCambio={() => void contar()} />}
            {tab === "aprobar" && <PorAprobar onEditar={(id) => void navigate({ to: "/admin", search: { s: "publicar", editar: id } })} onCambio={() => void contar()} />}
            {tab === "masiva" && <CargaMasiva />}
            {tab === "vacantes" && <MisVacantes onEditar={(v) => { setEditar(v); setTab("publicar"); window.scrollTo({ top: 0, behavior: "smooth" }); }} />}
            {tab === "aplicaciones" && <Aplicaciones />}
            {tab === "contrataciones" && <Contrataciones onVisto={() => setPulso((p) => ({ ...p, contrataciones: 0 }))} />}
            {tab === "encuestas" && <Encuestas onCambio={() => void contar()} />}
            {tab === "insignias" && <Insignias />}
            {tab === "usonexa" && <UsoNexa />}
            {tab === "salarios" && <SalariosPanel />}
            {tab === "usocv" && <UsoCV />}
            {tab === "usoredes" && <UsoRedes />}
            {tab === "grupos" && <CompartirGrupos />}
            {tab === "disenos" && <Disenos />}
            {tab === "robots" && <CentroRobots />}
            {HERRAMIENTAS_25DIC && tab === "colawa" && <ColaWhatsApp onIr={ir} />}
            {HERRAMIENTAS_25DIC && tab === "sincorreo" && <CorreosPorConseguir />}
            {HERRAMIENTAS_25DIC && tab === "listanegra" && <ListaNegra />}
            {tab === "banco" && <BancoTalento />}
            {tab === "talento" && <TalentoListo onCambio={() => void contar()} />}
            {tab === "vitrina" && <Vitrina />}
            {tab === "plus" && <PlusAdmin />}
            {tab === "pedidos" && <Pedidos />}
            {tab === "reportes" && <Reportes onCambio={() => void contar()} />}
            {tab === "empresas" && <Empresas />}
            {tab === "marcaemp" && <MarcaEmpleadora onVisto={() => setPulso((p) => ({ ...p, marca: 0 }))} />}
            {tab === "crm" && <CrmEmpresas />}
            {tab === "aliadas" && <Aliadas />}
            {tab === "origen" && <OrigenVacantes />}
            {tab === "radar" && <RadarEmpresas onIr={ir} />}
            {tab === "avisosrec" && <AvisosReclutadores />}
            {tab === "destacadas" && <Destacadas />}
            {tab === "opiniones" && <Opiniones onCambio={() => void contar()} />}
            {tab === "control" && <Control />}
            {tab === "correos" && <CorreosEnviados />}
            {tab === "marcas" && <EspaciosMarcas />}
            {tab === "actividad" && <Actividad />}
            {tab === "usuarios" && <Usuarios uid={uid} />}
            {tab === "textos" && <Textos />}
            {tab === "apariencia" && <Apariencia />}
            {tab === "blog" && <Blog />}
          </Suspense>
          </div>
          </div>
        )}
      </main>
    </div>
  );
}
