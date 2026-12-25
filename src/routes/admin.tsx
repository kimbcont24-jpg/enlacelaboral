import { createFileRoute, useNavigate } from "@tanstack/react-router";
import internoCss from "@/estilos/interno.css?url";
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Header } from "@/components/site/Header";
import { supabase } from "@/integrations/supabase/client";
import { Inicio } from "@/components/admin/Inicio";
import { Ficha } from "@/components/admin/Ficha";
import { Buscador, type Comando } from "@/components/admin/Buscador";
import { AlertaDiscriminan } from "@/components/admin/Discriminan";
import { Limite } from "@/components/admin/Limite";
import { Encabezado, MenuAdmin } from "@/components/admin/MenuAdmin";
import { CLAVE_MARCA_VISTO, TABS, type TabId } from "@/components/admin/comun";
import { mapaPanel, pendientesDe } from "@/components/admin/estructura";
import type { BorradorRow } from "@/lib/borradores";
import { abrirAccesibilidad } from "@/lib/accesibilidad";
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
const Numeros = lazy(() => seguro(() => import("@/components/admin/Numeros")).then((m) => ({ default: m.Numeros })));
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

  const areas = useMemo(() => mapaPanel(pulso, !!editar), [pulso, editar]);
  const pendientes = useMemo(() => pendientesDe(areas), [areas]);
  const totalAvisos = pendientes.reduce((n, p) => n + p.n, 0);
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

  const ir = (t: Tab) => { setPila([]); setTab(t); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const publicarNueva = () => { cerrarEdicion(); setDesde(null); ir("publicar"); };
  const comandos: Comando[] = [
    ...areas.flatMap((a) => a.paginas.flatMap((p) => p.vistas.map((v) => ({ id: `tab-${v.id}`, titulo: p.vistas.length > 1 ? `${p.label}: ${v.label}` : v.label, grupo: a.label, pistas: `${v.pistas} ${v.desc}`, aviso: v.aviso, accion: () => ir(v.id) })))),
    { id: "a-publicar", titulo: "Publicar una vacante nueva", grupo: "Acciones", pistas: "crear", accion: () => { cerrarEdicion(); ir("publicar"); } },
    { id: "a-fotos", titulo: "Subir flyers de vacantes", grupo: "Acciones", pistas: "fotos imagen", accion: () => ir("fotos") },
    { id: "a-avisos", titulo: avisos ? "Desactivar avisos en este dispositivo" : "Activar avisos en este dispositivo", grupo: "Acciones", pistas: "notificaciones celular alerta", accion: () => void alternarAvisos() },
    { id: "a-sitio", titulo: "Abrir el sitio público", grupo: "Acciones", pistas: "ver pagina inicio", accion: () => window.open("/", "_blank") },
    { id: "a-vacantes", titulo: "Ver vacantes como candidato", grupo: "Acciones", pistas: "pagina publica", accion: () => window.open("/vacantes", "_blank") },
    { id: "a-letra", titulo: "Tamaño de letra y contraste", grupo: "Acciones", pistas: "accesibilidad letra grande contraste", accion: abrirAccesibilidad },
    { id: "a-salir", titulo: "Cerrar sesión", grupo: "Acciones", pistas: "salir", accion: () => void salir() },
  ];

  return (
    <div className="min-h-screen bg-background pb-24 text-foreground lg:pb-0">
      {estado === "si" ? (
        <>
          <MenuAdmin areas={areas} tab={tab} onIr={ir} onBuscar={() => setBuscar(true)} onPublicar={publicarNueva} pendientes={pendientes} avisosActivos={avisos} onAlternarAvisos={() => void alternarAvisos()} onSalir={() => void salir()} />
          <Encabezado areas={areas} tab={tab} onIr={ir} />
        </>
      ) : <Header />}
      <Buscador abierto={buscar} onCerrar={() => setBuscar(false)} comandos={comandos} onVer={verFicha} onBorradores={() => ir("borradores")} />
      <Ficha pila={pila} onVer={verFicha} onAtras={() => setPila((p) => p.slice(0, -1))} onCerrar={cerrarFicha} onEditar={(id) => { cerrarFicha(); void navigate({ to: "/admin", search: { s: "publicar", editar: id } }); }} />
      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6">
        {estado === "cargando" && <div className="flex justify-center py-20"><Loader2 className="size-6 animate-spin text-primary" /></div>}
        {estado === "no" && <p className="py-20 text-center text-muted-foreground">Esta sección es solo para la administradora.</p>}
        {estado === "si" && (
          <div>
          <Suspense fallback={null}>{tab !== "inicio" && <CompartirEnCanal />}</Suspense>
          <Limite key={tab}>
          <Suspense fallback={<div className="flex justify-center py-20"><Loader2 className="size-6 animate-spin text-primary" aria-label="Abriendo la sección" /></div>}>
            {tab === "inicio" && <Inicio onIr={ir} onVer={verFicha} pulso={pulso} uid={uid} />}
            {tab === "numeros" && <Numeros onIr={ir} />}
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
            {tab === "colawa" && <ColaWhatsApp onIr={ir} />}
            {tab === "sincorreo" && <CorreosPorConseguir />}
            {tab === "listanegra" && <ListaNegra />}
            {tab === "banco" && <BancoTalento />}
            {tab === "talento" && <TalentoListo onCambio={() => void contar()} />}
            {tab === "vitrina" && <Vitrina />}
            {tab === "plus" && <PlusAdmin />}
            {tab === "pedidos" && <Pedidos />}
            {tab === "reportes" && <div className="space-y-6"><AlertaDiscriminan /><Reportes onCambio={() => void contar()} /></div>}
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
          </Limite>
          </div>
        )}
      </main>
    </div>
  );
}
