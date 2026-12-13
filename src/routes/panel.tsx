import { OpinionesEmpresa } from "@/components/panel/OpinionesEmpresa";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Consentimiento } from "@/components/site/Consentimiento";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BadgeCheck, BarChart3, Bell, BellOff, Crown, Sparkles, Search, Star, Briefcase, CalendarCheck, CalendarDays, ChevronRight, ExternalLink, Home, LogOut, Menu, MessageSquareText, Plus, Settings, UserSearch, Users, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

import { Logo } from "@/components/site/Logo";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { PanelCtx, type AccionVacante, type PanelApi, type Seccion } from "@/components/panel/contexto";
import { Inicio } from "@/components/panel/Inicio";
import { Candidatos } from "@/components/panel/Candidatos";
import { Ficha } from "@/components/panel/Ficha";
import { Agendar } from "@/components/panel/Agendar";
import { CierreVacante } from "@/components/panel/CierreVacante";
import { guardarCierre, type CierreResultado } from "@/lib/contrataciones";
import { Agenda } from "@/components/panel/Agenda";
import { VacantesEmpresa } from "@/components/panel/VacantesEmpresa";
import { PublicarEmpresa } from "@/components/panel/PublicarEmpresa";
import { Mensajes } from "@/components/panel/Mensajes";
import { MiEmpresa } from "@/components/panel/MiEmpresa";
import { Planes } from "@/components/panel/Planes";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { Informe } from "@/components/panel/Informe";
import { Talento } from "@/components/panel/Talento";
import { TalentoListoEmpresa } from "@/components/panel/TalentoListoEmpresa";
import { TALENTO_LISTO_ACTIVO, VOLVER_TL } from "@/lib/talento-listo";
import { JornadasEmpresa } from "@/components/panel/JornadasEmpresa";
import { Equipo } from "@/components/panel/Equipo";
import { EstadoReclamo } from "@/components/panel/EstadoReclamo";
import { Buscador, type Comando } from "@/components/admin/Buscador";
import { useIndiceAtraccion } from "@/components/panel/Cabina";
import { leerRespuestas } from "@/lib/preguntas";
import { leerReclamo } from "@/lib/motivar-empresas";
import { cargarVistas, type Vistas } from "@/lib/vistas";
import { Titulo } from "@/components/panel/comun";
import { supabase } from "@/integrations/supabase/client";
import { todasLasFilas } from "@/lib/paginar";
import { diasRestantes } from "@/lib/claridad";
import { CAMPOS_CANDIDATO, CAMPOS_EMPRESA, enlaceContacto, etapaDe, mensajePara, planActivo, recibeCorreo, type Candidato, type EmpresaPerfil, type Etapa, type Evento } from "@/lib/panel";
import { rowToVacante, SELECT, type Vacante, type VacanteRow } from "@/lib/vacantes";

const SECCIONES: Seccion[] = ["inicio", "candidatos", "agenda", "vacantes", "publicar", "mensajes", "empresa", "planes", "informe", "talento", "talentolisto", "jornadas", "equipo", "opiniones", "mas"];
type Search = { s?: Seccion; c?: string };

export const Route = createFileRoute("/panel")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    s: SECCIONES.includes(s["s"] as Seccion) ? (s["s"] as Seccion) : undefined,
    c: typeof s["c"] === "string" && /^[0-9a-f-]{36}$/i.test(s["c"]) ? s["c"] : undefined,
  }),
  head: () => ({ meta: [{ title: "Panel de empresa | Enlace Laboral" }, { name: "robots", content: "noindex" }] }),
  component: Panel,
});

type Solicitud = { tipo: string; vacante_id: string | null; estado: string; detalle?: string | null };

function Panel() {
  const navigate = useNavigate({ from: "/panel" });
  const search = Route.useSearch();
  const seccion = search.s ?? "inicio";
  const qc = useQueryClient();
  const [uid, setUid] = useState("");
  const [yo, setYo] = useState<PanelApi["yo"]>({ id: "", correo: "", dueno: true });
  const [empresa, setEmpresa] = useState<EmpresaPerfil | null | undefined>(undefined);
  const [vacantes, setVacantes] = useState<Vacante[]>([]);
  const [candidatos, setCandidatos] = useState<Candidato[]>([]);
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [vistas, setVistas] = useState<Record<string, Vistas>>({});
  const [filtro, setFiltro] = useState<{ vacante: string; etapa: Etapa | "" }>({ vacante: "", etapa: "" });
  const [base, setBase] = useState<{ v: Vacante | null; duplicar: boolean }>({ v: null, duplicar: false });
  const [agendando, setAgendando] = useState<Candidato | null>(null);
  const [cerrando, setCerrando] = useState<Vacante | null>(null);
  const [avisos, setAvisos] = useState<NotificationPermission | "no">("no");
  const [buscar, setBuscar] = useState(false);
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
  const ids = useRef<Set<string>>(new Set());
  const misVacantes = useRef<Set<string>>(new Set());
  const candidatosRef = useRef<Candidato[]>([]);
  candidatosRef.current = candidatos;

  const ir = useCallback((s: Seccion, f?: { vacante?: string; etapa?: Etapa | "" }) => {
    if (f) setFiltro((x) => ({ vacante: f.vacante ?? x.vacante, etapa: f.etapa ?? x.etapa }));
    if (s !== "publicar") setBase({ v: null, duplicar: false });
    void navigate({ search: (x: Search) => ({ ...x, s: s === "inicio" ? undefined : s }) });
    window.scrollTo({ top: 0 });
  }, [navigate]);
  const abrir = useCallback((id: string) => void navigate({ search: (x: Search) => ({ ...x, c: id }) }), [navigate]);
  const cerrarFicha = useCallback(() => void navigate({ search: (x: Search) => ({ ...x, c: undefined }) }), [navigate]);

  /* ───── Carga ───── */

  const aCandidato = (r: Record<string, unknown>): Candidato => ({ ...(r as unknown as Candidato), historial: Array.isArray(r["historial"]) ? (r["historial"] as Evento[]) : [], respuestas: leerRespuestas(r["respuestas"]) });

  const avisarNuevos = useCallback((nuevos: Candidato[]) => {
    if (!nuevos.length) return;
    const t = nuevos.length === 1 ? `Nuevo candidato: ${nuevos[0]!.nombre}` : `${nuevos.length} candidatos nuevos`;
    toast.success(t, { action: { label: "Ver", onClick: () => (nuevos.length === 1 ? abrir(nuevos[0]!.id) : ir("candidatos", { etapa: "nuevo", vacante: "" })) } });
    if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.visibilityState !== "visible") {
      try { new Notification("Enlace Laboral", { body: t, icon: "/favicon.ico", tag: "enlace-candidatos" }); } catch { /* sin avisos */ }
    }
  }, [abrir, ir]);

  const cargarCandidatos = useCallback(async (vids: string[], avisar: boolean) => {
    if (!vids.length) { setCandidatos([]); return; }
    const filas: Candidato[] = [];
    for (let i = 0; i < vids.length; i += 150) {
      const grupo = vids.slice(i, i + 150);
      const data = await todasLasFilas((a, b) => supabase.from("aplicaciones").select(CAMPOS_CANDIDATO).in("vacante_id", grupo).order("created_at", { ascending: false }).order("id").range(a, b)).catch(() => []);
      filas.push(...(data as unknown as Record<string, unknown>[]).map(aCandidato));
    }
    filas.sort((a, b) => b.created_at.localeCompare(a.created_at));
    const llegaron = filas.filter((c) => !ids.current.has(c.id));
    if (avisar && ids.current.size) avisarNuevos(llegaron);
    ids.current = new Set(filas.map((c) => c.id));
    setCandidatos(filas);
  }, [avisarNuevos]);

  const cargarTodo = useCallback(async (id: string) => {
    const [data, { data: sol }, vs30] = await Promise.all([
      todasLasFilas((a, b) => supabase.from("vacantes").select(SELECT).eq("owner_id", id).order("created_at", { ascending: false }).order("id").range(a, b)).catch(() => []),
      supabase.from("solicitudes_empresa").select("tipo,vacante_id,estado,detalle").eq("owner_id", id).order("created_at", { ascending: false }).limit(100),
      cargarVistas(),
    ]);
    setVistas(vs30);
    const vs = (data as unknown as VacanteRow[]).map(rowToVacante);
    misVacantes.current = new Set(vs.map((v) => v.id));
    setVacantes(vs);
    setSolicitudes((sol ?? []) as unknown as Solicitud[]);
    await cargarCandidatos(vs.map((v) => v.id), false);
  }, [cargarCandidatos]);

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.auth.getSession();
      const id = data.session?.user.id;
      if (!id) { await navigate({ to: "/auth" }); return; }
      if (typeof Notification !== "undefined") setAvisos(Notification.permission);
      // Equipo: si la invitaron con su correo queda unida; el panel trabaja con los datos del dueño de la empresa.
      await supabase.rpc("equipo_aceptar");
      const { data: duenoId } = await supabase.rpc("mi_dueno");
      const dueno = (duenoId as string | null) ?? id;
      setUid(dueno);
      setYo({ id, correo: data.session?.user.email ?? "", dueno: dueno === id });
      const { data: e } = await supabase.from("empresas").select(CAMPOS_EMPRESA).eq("owner_id", dueno).limit(1).maybeSingle();
      if (!e) {
        // Candidatos con cuenta (guardaron su CV) no tienen panel de empresa: van a su búsqueda.
        // Quien se registró como empresa o equipo se queda aquí y termina sus datos (aunque tenga fila de candidato).
        const tipo = (data.session?.user.user_metadata as { tipo?: string } | undefined)?.tipo;
        if (tipo !== "empresa" && tipo !== "equipo") {
          const { count } = await supabase.from("candidatos").select("user_id", { count: "exact", head: true }).eq("user_id", id);
          if (count) { await navigate({ to: "/guardadas" }); return; }
        }
      }
      setEmpresa(e ? ({ ...(e as unknown as EmpresaPerfil), plantillas: ((e as unknown as Record<string, unknown>)["plantillas"] ?? {}) as EmpresaPerfil["plantillas"] }) : null);
      await cargarTodo(dueno);
    })();
  }, [navigate, cargarTodo]);

  // «Reclamar mi empresa»: el formulario con los datos de la persona sale en Inicio (EstadoReclamo).

  // Llegan solos: en vivo cuando se puede, y revisión cada 90 s por si acaso.
  useEffect(() => {
    if (!uid) return;
    const canal = supabase.channel(`panel-${uid}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "aplicaciones" }, (pl) => {
      const fila = aCandidato(pl.new as Record<string, unknown>);
      if (!misVacantes.current.has(fila.vacante_id) || ids.current.has(fila.id)) return;
      ids.current.add(fila.id);
      setCandidatos((xs) => [fila, ...xs]);
      avisarNuevos([fila]);
    }).subscribe();
    const revisar = () => { if (document.visibilityState === "visible") void cargarCandidatos([...misVacantes.current], true); };
    const t = window.setInterval(revisar, 90_000);
    document.addEventListener("visibilitychange", revisar);
    return () => { void supabase.removeChannel(canal); window.clearInterval(t); document.removeEventListener("visibilitychange", revisar); };
  }, [uid, cargarCandidatos, avisarNuevos]);

  /* ───── Acciones ───── */

  const actualizar = useCallback<PanelApi["actualizar"]>(async (c, cambios, evento) => {
    const actual = candidatosRef.current.find((x) => x.id === c.id) ?? c;
    const completo: Partial<Candidato> = { ...cambios };
    if (evento) completo.historial = [...actual.historial, { t: new Date().toISOString(), ...evento, ...(yo.dueno ? {} : { por: yo.correo.split("@")[0] }) }].slice(-200);
    setCandidatos((xs) => xs.map((x) => (x.id === c.id ? { ...x, ...completo } : x)));
    const { error } = await supabase.from("aplicaciones").update(completo).eq("id", c.id);
    if (error) {
      setCandidatos((xs) => xs.map((x) => (x.id === c.id ? actual : x)));
      toast.error("No se pudo guardar. Revisa tu internet e intenta otra vez.");
      return false;
    }
    return true;
  }, [yo]);

  const puesto = useCallback((id: string) => vacantes.find((v) => v.id === id)?.titulo ?? "la vacante", [vacantes]);

  const abrirEnlace = (href: string, etiqueta: string) => {
    const w = window.open(href, "_blank", "noopener");
    if (!w && !href.startsWith("mailto:")) toast(etiqueta, { action: { label: "Abrir", onClick: () => window.open(href, "_blank", "noopener") } });
  };

  const contactar = useCallback<PanelApi["contactar"]>((c, etapa) => {
    if (!empresa) return;
    const texto = mensajePara(etapa ?? (c.etapa === "nuevo" ? "revision" : c.etapa), c, puesto(c.vacante_id), empresa.nombre, empresa.plantillas);
    const link = enlaceContacto(c, texto, puesto(c.vacante_id));
    if (!link) return void toast.error("Esta persona no dejó un teléfono o correo válido.");
    abrirEnlace(link.href, `Abrir ${link.tipo === "whatsapp" ? "WhatsApp" : "correo"} para ${c.nombre.split(" ")[0]}`);
    const cambios: Partial<Candidato> = c.etapa === "nuevo" ? { etapa: "revision", etapa_at: new Date().toISOString() } : {};
    void actualizar(c, cambios, { tipo: "mensaje", texto: `Le escribiste por ${link.tipo === "whatsapp" ? "WhatsApp" : "correo"}` });
  }, [empresa, puesto, actualizar]);

  const mover = useCallback<PanelApi["mover"]>(async (c, etapa, opciones) => {
    if (c.etapa === etapa) return;
    const ok = await actualizar(c, { etapa, etapa_at: new Date().toISOString() }, { tipo: "etapa", texto: `Pasó a ${etapaDe(etapa).label}` });
    if (!ok || opciones?.silencioso) return;
    const avisable = etapa === "contratado" || etapa === "descartado";
    const auto = !recibeCorreo(c) ? undefined : etapa === "contratado" ? "Le avisamos por correo en unos 30 minutos." : etapa === "descartado" ? "Le enviamos un correo amable en unas horas (si lo devuelves antes, no se envía)." : etapa === "entrevista" ? "Le avisamos por correo con la fecha." : undefined;
    toast.success(`${c.nombre.split(" ")[0]} → ${etapaDe(etapa).label}`, avisable || auto ? { description: auto, ...(avisable ? { action: { label: "Escribirle yo", onClick: () => contactar({ ...c, etapa }, etapa) } } : {}), duration: 8000 } : undefined);
  }, [actualizar, contactar]);

  const accionVacante = useCallback(async (v: Vacante, a: AccionVacante, cierre?: { resultado: CierreResultado; cuantos: number }) => {
    // Cerrar pregunta primero si se cubrió el puesto (ventana «Cerrar vacante»).
    if (a === "cerrar" && !cierre) return void setCerrando(v);
    const vencida = diasRestantes(v) <= 0;
    const cambios = a === "pausar" ? { estado: "pausada" } : a === "cerrar" ? { estado: "cerrada" } : a === "renovar" || vencida ? { estado: "publicada", created_at: new Date().toISOString() } : { estado: "publicada" };
    const { data, error } = await supabase.from("vacantes").update(cambios).eq("id", v.id).select("estado").single();
    if (error) return void toast.error("No se pudo cambiar. Intenta otra vez.");
    const estado = (data as { estado: string } | null)?.estado;
    if (a === "cerrar" && cierre) await guardarCierre(v.id, cierre.resultado, cierre.cuantos);
    if (estado === "rechazada") { toast.error("No se pudo publicar: no cumple las reglas de Enlace Laboral. Escríbenos a info@enlacelaboralrd.com si crees que es un error."); await cargarTodo(uid); return; }
    toast.success(estado === "revision" ? "Enviada a revisión." : a === "pausar" ? "Pausada: ya no se ve en la página." : a === "cerrar" ? (cierre?.resultado === "no_cubierta" ? "Cerrada. Cuando quieras, vuelve a publicarla." : "Cerrada. ¡Felicidades por la contratación!") : a === "renovar" ? "Renovada: se ve 30 días más." : "Publicada otra vez.");
    await cargarTodo(uid);
    await qc.invalidateQueries({ queryKey: ["vacantes"] });
  }, [uid, cargarTodo, qc]);

  const pedir = useCallback<PanelApi["pedir"]>(async (tipo, vacanteId, detalle) => {
    if (!empresa) return false;
    const { error } = await supabase.from("solicitudes_empresa").insert({ empresa_id: empresa.id, owner_id: uid, tipo, vacante_id: vacanteId ?? null, detalle: detalle?.trim().slice(0, 500) || null });
    if (error) { toast.error("No se pudo enviar la solicitud. Intenta otra vez."); return false; }
    setSolicitudes((s) => [{ tipo, vacante_id: vacanteId ?? null, estado: "nueva" }, ...s]);
    toast.success({ destacar: "Pedido recibido. Te escribimos hoy para activarlo. Pagas solo cuando esté activo.", prueba: "¡Listo! Activamos tu prueba de 14 días y te avisamos. No pagas nada.", asistido: "Recibido. Te escribimos para conocer el puesto. Pagas solo si contratas.", plan_empresa: "Solicitud recibida. Te escribimos para activar tu plan." }[tipo]);
    return true;
  }, [empresa, uid]);

  const api = useMemo<PanelApi | null>(() => (empresa ? {
    uid, yo, empresa, vacantes, candidatos, solicitudes, vistas, filtro, puesto,
    vacante: (id) => vacantes.find((v) => v.id === id),
    ir, abrir, actualizar, mover, contactar, accionVacante, pedir,
    agendar: (c) => setAgendando(c),
    editarVacante: (v, duplicar = false) => { setBase({ v, duplicar }); void navigate({ search: (x: Search) => ({ ...x, s: "publicar" }) }); window.scrollTo({ top: 0 }); },
    recargar: () => cargarTodo(uid),
    setEmpresa: (e) => setEmpresa(e),
  } : null), [uid, yo, empresa, vacantes, candidatos, solicitudes, vistas, filtro, puesto, ir, abrir, actualizar, mover, contactar, accionVacante, pedir, navigate, cargarTodo]);

  const salir = async () => { await supabase.auth.signOut(); await navigate({ to: "/auth" }); };
  const pedirAvisos = async () => {
    if (typeof Notification === "undefined") return void toast.error("Este navegador no permite avisos.");
    const r = await Notification.requestPermission();
    setAvisos(r);
    toast[r === "granted" ? "success" : "error"](r === "granted" ? "Listo: te avisamos cuando llegue alguien, aunque estés en otra pestaña." : "Los avisos quedaron bloqueados. Puedes activarlos en la configuración del navegador.");
  };

  // Si llegó desde Talento Listo para entrar con su cuenta, vuelve a su pedido (con lo que ya había llenado).
  useEffect(() => {
    if (!empresa) return;
    try {
      const v = localStorage.getItem(VOLVER_TL);
      if (v && v.startsWith("/talento-listo")) { localStorage.removeItem(VOLVER_TL); window.location.href = v; }
    } catch { /* nada */ }
  }, [empresa]);
  if (empresa === undefined) return <div className="grid min-h-screen place-items-center bg-background"><span className="size-8 animate-spin rounded-full border-4 border-[#1d6ff2] border-t-transparent" /></div>;
  if (empresa === null) return <CrearEmpresa uid={uid} onListo={(e) => setEmpresa(e)} onSalir={() => void salir()} />;

  const nuevos = candidatos.filter((c) => c.etapa === "nuevo").length;
  const hoy = new Date().toDateString();
  const citasHoy = candidatos.filter((c) => c.etapa === "entrevista" && c.entrevista_at && new Date(c.entrevista_at).toDateString() === hoy).length;
  const nav: { id: Seccion; label: string; Icono: typeof Home; badge?: number }[] = [
    { id: "inicio", label: "Inicio", Icono: Home },
    { id: "candidatos", label: "Candidatos", Icono: Users, badge: nuevos },
    { id: "agenda", label: "Entrevistas", Icono: CalendarDays, badge: citasHoy },
    { id: "vacantes", label: "Vacantes", Icono: Briefcase },
    { id: "talento", label: "Buscar talento", Icono: UserSearch },
    ...(TALENTO_LISTO_ACTIVO || seccion === "talentolisto" ? [{ id: "talentolisto" as Seccion, label: "Talento Listo", Icono: Sparkles }] : []),
    { id: "jornadas", label: "Jornadas", Icono: CalendarCheck },
    { id: "mensajes", label: "Mensajes", Icono: MessageSquareText },
    { id: "informe", label: "Informe", Icono: BarChart3 },
    { id: "opiniones", label: "Opiniones", Icono: Star },
    { id: "empresa", label: "Mi empresa", Icono: Settings },
    { id: "equipo", label: "Equipo", Icono: UsersRound },
    ...(PAGOS_ACTIVOS ? [{ id: "planes" as Seccion, label: planActivo(empresa) ? "Mi plan" : "Planes", Icono: Crown }] : []),
  ];
  const de = (ids: Seccion[]) => ids.map((id) => nav.find((n) => n.id === id)).filter((n): n is (typeof nav)[number] => !!n);
  const grupos = [
    { titulo: "Reclutamiento", items: de(["inicio", "candidatos", "agenda", "vacantes"]) },
    { titulo: "Encontrar talento", items: de(["talento", "talentolisto", "jornadas"]) },
    { titulo: "Candidatos y marca", items: de(["mensajes", "opiniones", "informe"]) },
    { titulo: "Tu empresa", items: de(["empresa", "equipo", "planes"]) },
  ].filter((g) => g.items.length);
  const abierto = search.c ? candidatos.find((c) => c.id === search.c) : undefined;

  const comandos: Comando[] = [
    { id: "a-publicar", titulo: "Publicar una vacante", grupo: "Acciones", pistas: "nueva crear", accion: () => ir("publicar") },
    ...(nuevos ? [{ id: "a-nuevos", titulo: `Ver ${nuevos} candidato${nuevos === 1 ? "" : "s"} nuevo${nuevos === 1 ? "" : "s"}`, grupo: "Acciones", pistas: "revisar", aviso: nuevos, accion: () => ir("candidatos", { etapa: "nuevo", vacante: "" }) }] : []),
    { id: "a-avisos", titulo: avisos === "granted" ? "Avisos activados en este dispositivo" : "Activar avisos en este dispositivo", grupo: "Acciones", pistas: "notificaciones", accion: () => void pedirAvisos() },
    ...nav.map((n) => ({ id: `s-${n.id}`, titulo: n.label, grupo: "Secciones", aviso: n.badge, accion: () => ir(n.id) })),
    ...vacantes.slice(0, 60).map((v) => ({ id: `v-${v.id}`, titulo: v.titulo, grupo: "Vacantes", pistas: `${v.provincia} ${candidatos.filter((c) => c.vacante_id === v.id).length} candidatos`, aviso: candidatos.filter((c) => c.vacante_id === v.id && c.etapa === "nuevo").length, accion: () => ir("candidatos", { vacante: v.id, etapa: "" }) })),
    ...candidatos.slice(0, 400).map((c) => ({ id: `c-${c.id}`, titulo: `${c.nombre} · ${puesto(c.vacante_id)}`, grupo: "Candidatos", pistas: `${c.contacto} ${c.etapa}`, accion: () => abrir(c.id) })),
  ];

  return (
    <PanelCtx.Provider value={api}>
      <Buscador abierto={buscar} onCerrar={() => setBuscar(false)} comandos={comandos} />
      <div className="min-h-screen bg-background text-foreground lg:pl-[17rem] print:bg-white print:pl-0">
        {/* Barra lateral (computadora) */}
        <aside className="pnl-lateral fixed inset-y-0 left-0 z-40 hidden w-[17rem] print:!hidden flex-col text-white lg:flex">
          <div className="flex h-16 items-center px-6"><Logo invertido tamano="text-[19px]" /></div>

          <TarjetaEmpresa nombre={empresa.nombre} verificada={empresa.verificada} onEmpresa={() => ir("empresa")} onIndice={() => ir("inicio")} />

          <nav className="pnl-scroll mt-4 flex-1 overflow-y-auto px-3 pb-3" aria-label="Panel">
            {grupos.map((g) => (
              <div key={g.titulo} className="mt-3 first:mt-1">
                <p className="px-3 pb-1.5 text-[11.5px] font-semibold text-white/40">{g.titulo}</p>
                <ul className="space-y-0.5">
                  {g.items.map(({ id, label, Icono, badge }) => (
                    <li key={id}>
                      <button type="button" onClick={() => ir(id)} aria-current={seccion === id ? "page" : undefined} className="pnl-item flex h-10 w-full items-center gap-3 rounded-xl px-3 text-[14px] font-semibold text-white/70 hover:bg-white/[0.06] hover:text-white">
                        <Icono className="pnl-ico size-[18px] shrink-0 text-white/55" aria-hidden="true" />
                        <span className="flex-1 truncate text-left">{label}</span>
                        {!!badge && <span className={`min-w-5 rounded-full px-1.5 py-px text-center text-[11px] font-bold tabular-nums ${id === "agenda" ? "bg-[#ffc93c] text-[#3d2c00]" : "bg-[#2b7cff] text-white shadow-[0_0_14px_rgb(43_124_255/0.7)]"}`}>{badge}</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div className="border-t border-white/[0.08] p-3">
            <button type="button" onClick={() => void pedirAvisos()} className="pnl-foco flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] text-white/75 hover:bg-white/[0.06]">
              {avisos === "granted" ? <Bell className="size-4 text-[#8ec1ff]" aria-hidden="true" /> : <BellOff className="size-4" aria-hidden="true" />}
              <span className="flex-1">{avisos === "granted" ? "Avisos activos" : "Activar avisos"}</span>
              <span className={`relative h-5 w-9 rounded-full transition-colors ${avisos === "granted" ? "bg-[#2b7cff]" : "bg-white/15"}`} aria-hidden="true"><span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-all ${avisos === "granted" ? "left-[18px]" : "left-0.5"}`} /></span>
            </button>
            <div className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/10 text-[12px] font-bold uppercase text-white/90">{(yo.correo || "?").slice(0, 1)}</span>
              <span className="min-w-0 flex-1"><span className="block truncate text-[12.5px] font-semibold text-white/90">{yo.correo.split("@")[0] || "Mi cuenta"}</span><span className="block truncate text-[11px] text-white/45">{yo.dueno ? "Dueña" : "Equipo"}</span></span>
              <Link to="/" title="Ver la página de empleos" aria-label="Ver la página de empleos" className="pnl-foco grid size-8 place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white"><ExternalLink className="size-4" /></Link>
              <button type="button" onClick={() => void salir()} title="Salir" aria-label="Salir" className="pnl-foco grid size-8 place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white"><LogOut className="size-4" /></button>
            </div>
          </div>
        </aside>

        {/* Barra superior (computadora) */}
        <header className="pnl-superior sticky top-0 z-30 hidden h-16 items-center gap-4 border-b border-border px-8 print:!hidden lg:flex">
          <p className="flex min-w-0 items-center gap-2 text-sm"><span className="truncate text-muted-foreground">{empresa.nombre}</span><ChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" aria-hidden="true" /><span className="truncate font-bold">{seccion === "mas" ? "Más" : seccion === "publicar" ? "Publicar vacante" : nav.find((n) => n.id === seccion)?.label ?? "Inicio"}</span></p>
          <span className="flex-1" />
          <button type="button" onClick={() => setBuscar(true)} className="pnl-foco flex h-10 w-[22rem] max-w-[34vw] items-center gap-2.5 rounded-xl border border-border bg-surface px-3.5 text-left text-sm text-muted-foreground shadow-[0_1px_2px_rgb(20_33_58/0.04)] hover:border-[#1d6ff2]/50">
            <Search className="size-4" aria-hidden="true" /><span className="flex-1 truncate">Buscar candidatos, vacantes o secciones</span><kbd className="rounded-md border border-border bg-background px-1.5 py-0.5 font-sans text-[10.5px] font-semibold">Ctrl K</kbd>
          </button>
          <button type="button" onClick={() => (nuevos ? ir("candidatos", { etapa: "nuevo", vacante: "" }) : void pedirAvisos())} title={nuevos ? `${nuevos} candidatos sin revisar` : "Avisos"} aria-label={nuevos ? `${nuevos} candidatos sin revisar` : "Avisos"} className="pnl-foco relative grid size-10 place-items-center rounded-xl border border-border bg-surface hover:border-[#1d6ff2]/50">
            <Bell className="size-[18px]" aria-hidden="true" />
            {nuevos > 0 && <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-[#1d6ff2] px-1 text-center text-[10px] font-bold leading-[18px] text-white ring-2 ring-background">{nuevos > 99 ? "99+" : nuevos}</span>}
          </button>
          <button type="button" onClick={() => ir("publicar")} className="btn-aplicar pnl-foco inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm"><Plus className="size-4" aria-hidden="true" /> Publicar vacante</button>
        </header>

        {/* Barra superior (celular) */}
        <header className="pnl-superior sticky top-0 z-30 flex print:!hidden items-center justify-between gap-3 border-b border-border px-4 py-2.5 lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5"><EmpresaAvatar nombre={empresa.nombre} className="size-9 text-sm" /><span className="min-w-0"><span className="block truncate text-sm font-extrabold leading-tight">{empresa.nombre}</span><span className="block text-[11px] text-muted-foreground">{empresa.verificada ? "Empresa verificada" : "Verificación en proceso"}</span></span></div>
          <span className="flex shrink-0 gap-2"><button type="button" onClick={() => setBuscar(true)} aria-label="Buscar" className="grid size-9 place-items-center rounded-xl border border-border bg-surface"><Search className="size-4" /></button><button type="button" onClick={() => ir("publicar")} className="btn-aplicar inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm"><Plus className="size-4" /> Publicar</button></span>
        </header>

        <main className="mx-auto max-w-[78rem] px-4 pb-28 pt-6 print:max-w-none print:p-0 sm:px-6 lg:px-8 lg:pb-14 lg:pt-7">
          {(seccion === "inicio" || seccion === "empresa") && <EstadoReclamo />}
          {seccion === "inicio" && <Inicio />}
          {seccion === "candidatos" && <Candidatos />}
          {seccion === "agenda" && <Agenda />}
          {seccion === "vacantes" && <VacantesEmpresa />}
          {seccion === "publicar" && (
            <>
              <Titulo titulo={base.v && !base.duplicar ? "Editar vacante" : base.duplicar ? "Nueva vacante (copia)" : "Publicar vacante"} sub={base.duplicar ? "Copiamos los datos de la otra vacante. Cambia lo que necesites." : "Gratis. Los candidatos aplican sin crear cuenta y te llegan aquí."} />
              <PublicarEmpresa key={`${base.v?.id ?? "nueva"}-${base.duplicar}`} empresa={empresa} uid={uid} base={base.v} duplicar={base.duplicar} onListo={() => { setBase({ v: null, duplicar: false }); ir("vacantes"); void cargarTodo(uid); void qc.invalidateQueries({ queryKey: ["vacantes"] }); }} />
            </>
          )}
          {seccion === "mensajes" && <Mensajes />}
          {seccion === "empresa" && <MiEmpresa />}
          {seccion === "planes" && PAGOS_ACTIVOS && <Planes />}
          {seccion === "informe" && <Informe />}
          {seccion === "talento" && <Talento />}
          {seccion === "talentolisto" && <TalentoListoEmpresa />}
          {seccion === "jornadas" && <JornadasEmpresa />}
          {seccion === "equipo" && <Equipo />}
          {seccion === "opiniones" && <OpinionesEmpresa />}
          {seccion === "mas" && (
            <>
              <Titulo titulo="Más" />
              <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
                {[
                  { t: "Buscar talento", I: UserSearch, f: () => ir("talento") },
                  ...(TALENTO_LISTO_ACTIVO ? [{ t: "Talento Listo: candidatos listos", I: Sparkles, f: () => ir("talentolisto") }] : []),
                  { t: "Jornadas de empleo", I: CalendarCheck, f: () => ir("jornadas") },
                  { t: "Mensajes a candidatos", I: MessageSquareText, f: () => ir("mensajes") },
                  { t: "Informe para gerencia", I: BarChart3, f: () => ir("informe") },
                  { t: "Mi empresa", I: Settings, f: () => ir("empresa") },
                  { t: "Equipo", I: UsersRound, f: () => ir("equipo") },
                  ...(PAGOS_ACTIVOS ? [{ t: planActivo(empresa) ? "Mi plan" : "Planes y servicios", I: Crown, f: () => ir("planes") }] : []),
                  { t: avisos === "granted" ? "Avisos activados" : "Activar avisos en este teléfono", I: Bell, f: () => void pedirAvisos() },
                  { t: "Ver la página de empleos", I: ExternalLink, f: () => void navigate({ to: "/" }) },
                  { t: "Salir", I: LogOut, f: () => void salir() },
                ].map(({ t, I, f }) => <li key={t}><button type="button" onClick={f} className="flex w-full items-center gap-3 px-4 py-4 text-left text-[15px] font-semibold"><I className="size-5 text-muted-foreground" /><span className="flex-1">{t}</span><ChevronRight className="size-4 text-muted-foreground" /></button></li>)}
              </ul>
            </>
          )}
        </main>

        {/* Navegación de abajo (celular) */}
        <nav className="pnl-superior fixed inset-x-0 bottom-0 z-40 grid print:!hidden grid-cols-5 border-t border-border pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Panel">
          {[...nav.slice(0, 4), { id: "mas" as Seccion, label: "Más", Icono: Menu }].map(({ id, label, Icono, badge }: { id: Seccion; label: string; Icono: typeof Home; badge?: number }) => {
            const activo = seccion === id || (id === "mas" && (seccion === "mensajes" || seccion === "empresa" || seccion === "planes" || seccion === "informe" || seccion === "talento" || seccion === "talentolisto" || seccion === "jornadas" || seccion === "equipo"));
            return (
              <button key={id} type="button" onClick={() => ir(id)} aria-current={activo ? "page" : undefined} className={`relative flex flex-col items-center gap-1 py-2 text-[11px] font-semibold ${activo ? "text-[#1557c4]" : "text-muted-foreground"}`}>
                <span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${activo ? "bg-[#1d6ff2]/12" : ""}`}><Icono className="size-5" /></span>{label}
                {!!badge && <span className="absolute left-1/2 top-1.5 ml-2 rounded-full bg-[#1d6ff2] px-1.5 text-[10px] font-bold text-white">{badge}</span>}
              </button>
            );
          })}
        </nav>

        {abierto && <Ficha id={abierto.id} onCerrar={cerrarFicha} onOtro={abrir} />}
        {cerrando && <CierreVacante vacante={cerrando} yaContratados={candidatos.filter((c) => c.vacante_id === cerrando.id && c.etapa === "contratado").length} onCerrar={() => setCerrando(null)} onConfirmar={async (resultado, cuantos) => { await accionVacante(cerrando, "cerrar", { resultado, cuantos }); setCerrando(null); }} />}
        {agendando && <Agendar c={candidatos.find((c) => c.id === agendando.id) ?? agendando} onCerrar={() => setAgendando(null)} />}
      </div>
    </PanelCtx.Provider>
  );
}

/** Empresa e Índice de atracción, siempre a la vista en la barra lateral. */
function TarjetaEmpresa({ nombre, verificada, onEmpresa, onIndice }: { nombre: string; verificada: boolean; onEmpresa: () => void; onIndice: () => void }) {
  const { indice } = useIndiceAtraccion();
  const color = indice >= 75 ? "#5fd49a" : indice >= 50 ? "#8ec5ff" : "#ffc93c";
  const banda = indice >= 75 ? "Muy atractiva" : indice >= 50 ? "Atractiva" : "Puede mejorar";
  return (
    <div className="pnl-vidrio mx-3 rounded-2xl p-3">
      <button type="button" onClick={onEmpresa} className="pnl-foco flex w-full items-center gap-3 rounded-xl text-left" title="Ver y editar mi empresa">
        <EmpresaAvatar nombre={nombre} className="size-10 text-base" claro />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-bold leading-tight">{nombre}</span>
          {verificada
            ? <span className="mt-0.5 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#a6f0c8]"><BadgeCheck className="size-3.5" aria-hidden="true" />Verificada</span>
            : <span className="mt-0.5 block text-[11.5px] text-[#ffe08a]">Verificación en proceso</span>}
        </span>
      </button>
      <button type="button" onClick={onIndice} className="pnl-foco mt-3 flex w-full items-center gap-3 rounded-xl bg-black/15 p-2.5 text-left hover:bg-black/25" title="Índice de atracción: qué tan atractiva se ve tu empresa para los candidatos">
        <span className="pnl-anillo grid size-10 shrink-0 place-items-center rounded-full" style={{ ["--v" as string]: indice, ["--c" as string]: color }}>
          <span className="grid size-[32px] place-items-center rounded-full bg-[#0a2a52] font-display text-[12px] font-extrabold tabular-nums">{indice}</span>
        </span>
        <span className="min-w-0 flex-1"><span className="block text-[12px] font-semibold text-white/85">Índice de atracción</span><span className="block text-[11.5px] font-semibold" style={{ color }}>{banda}</span></span>
        <ChevronRight className="size-4 text-white/40" aria-hidden="true" />
      </button>
    </div>
  );
}

function CrearEmpresa({ uid, onListo, onSalir }: { uid: string; onListo: (e: EmpresaPerfil) => void; onSalir: () => void }) {
  const [nombre, setNombre] = useState("");
  const [rnc, setRnc] = useState("");
  const [contacto, setContacto] = useState("");
  const [guardando, setGuardando] = useState(false);
  const crear = async (n: string, r: string, c: string, correo: string | null) => {
    setGuardando(true);
    let { data, error } = await supabase.from("empresas").insert({ owner_id: uid, nombre: n.trim(), rnc: r, verificada: false, contacto_nombre: c.trim() || null, contacto_email: correo }).select(CAMPOS_EMPRESA).single();
    if (error && /empresas_rnc_u/.test(error.message)) {
      setGuardando(false);
      return void toast.error("Ese RNC ya tiene una cuenta en Enlace.", { description: "Pide a la persona que la registró que te invite en Panel → Equipo. Si no sabes quién es, escríbenos a info@enlacelaboralrd.com.", duration: 12000 });
    }
    if (error && /duplicate|unique/i.test(error.message)) {
      // Ya se había creado (doble clic o se creó sola al entrar): se usa la que existe.
      ({ data, error } = await supabase.from("empresas").select(CAMPOS_EMPRESA).eq("owner_id", uid).single());
    }
    setGuardando(false);
    if (error || !data) return void toast.error(/rnc_formato/.test(error?.message ?? "") ? "Revisa el RNC: 9 dígitos (o 11 si es cédula)." : "No se pudo guardar. Intenta otra vez.");
    onListo({ ...(data as unknown as EmpresaPerfil), plantillas: {} });
  };
  // Si al crear la cuenta ya escribió empresa y RNC (y luego confirmó el correo), se crea sola.
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      const m = (data.user?.user_metadata ?? {}) as { empresa?: string; rnc?: string; nombre?: string };
      const r = (m.rnc ?? "").replace(/\D/g, "");
      setNombre(m.empresa ?? leerReclamo()?.nombre ?? ""); setRnc(r); setContacto(m.nombre ?? "");
      if ((m.empresa ?? "").trim().length >= 2 && (r.length === 9 || r.length === 11)) void crear(m.empresa!, r, m.nombre ?? "", data.user?.email ?? null);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    const d = rnc.replace(/\D/g, "");
    if (nombre.trim().length < 2) return void toast.error("Escribe el nombre de tu empresa.");
    if (d.length !== 9 && d.length !== 11) return void toast.error("El RNC tiene 9 dígitos (o 11 si es cédula).");
    if (contacto.trim().length < 3) return void toast.error("Escribe tu nombre.");
    const { data } = await supabase.auth.getUser();
    await crear(nombre, d, contacto, data.user?.email ?? null);
  };
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4">
      <form onSubmit={(e) => void guardar(e)} className="w-full max-w-md space-y-4 rounded-3xl border border-border bg-surface p-7 shadow-[var(--shadow-soft)]">
        <Logo />
        <h1 className="font-display text-2xl font-extrabold">Datos de tu empresa</h1>
        <p className="text-sm text-muted-foreground">Un último paso para usar tu panel y publicar vacantes gratis.</p>
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Nombre de la empresa" aria-label="Nombre de la empresa" className="h-12 w-full rounded-xl border border-border bg-background px-3.5" />
        <input value={rnc} onChange={(e) => setRnc(e.target.value)} inputMode="numeric" placeholder="RNC o cédula (solo números)" aria-label="RNC o cédula" className="h-12 w-full rounded-xl border border-border bg-background px-3.5" />
        <input value={contacto} onChange={(e) => setContacto(e.target.value)} placeholder="Tu nombre (persona de contacto)" aria-label="Tu nombre" className="h-12 w-full rounded-xl border border-border bg-background px-3.5" />
        <Consentimiento para="empresa" />
        <button type="submit" disabled={guardando} className="btn-aplicar h-12 w-full rounded-xl">{guardando ? "Guardando…" : "Entrar a mi panel"}</button>
        <button type="button" onClick={onSalir} className="w-full text-sm font-semibold text-muted-foreground hover:underline">Salir</button>
        <p className="text-center text-xs text-muted-foreground">¿Buscas empleo? Este panel es para empresas. <a href="/vacantes" className="font-semibold text-primary">Ver vacantes</a></p>
      </form>
    </div>
  );
}
