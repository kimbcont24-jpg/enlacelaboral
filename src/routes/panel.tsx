import { createFileRoute, useNavigate } from "@tanstack/react-router";
import internoCss from "@/estilos/interno.css?url";
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Esqueleto } from "@/components/panel/comun";
import { PanelCtx, SECCIONES, type AccionVacante, type CampoVacante, type Filtro, type PanelApi, type Seccion } from "@/components/panel/contexto";
import { useDatosPanel } from "@/components/panel/datos";
import { Inicio } from "@/components/panel/Inicio";
import { Marco, MarcoCargando } from "@/components/panel/Marco";
import type { Comando } from "@/components/admin/Buscador";
import type { CierreResultado } from "@/lib/contrataciones";
import { ETAPAS, etapaDe, type Candidato, type ClavePlantilla, type Etapa } from "@/lib/panel";
import { puede } from "@/lib/plan-panel";
import { tieneCanal, type MotivoRespuesta, type TipoRespuesta } from "@/lib/respuestas";
import { VOLVER_TL } from "@/lib/talento-listo-flag";
import type { Vacante } from "@/lib/vacantes";

/**
 * Panel de empresas, hecho de nuevo el 22 dic 2026.
 * Cinco secciones y una tarea clara en cada una: responder a quien aplicó, publicar y saber cómo va cada vacante.
 * Cada pantalla se descarga al abrirla (antes todo el panel venía en un solo archivo).
 * /panel?demo=1 enseña el panel con una empresa inventada: se puede tocar todo y no se guarda nada.
 */
const Candidatos = lazy(() => import("@/components/panel/Candidatos").then((m) => ({ default: m.Candidatos })));
const Vacantes = lazy(() => import("@/components/panel/VacantesEmpresa").then((m) => ({ default: m.VacantesEmpresa })));
const Publicar = lazy(() => import("@/components/panel/PublicarEmpresa").then((m) => ({ default: m.PublicarEmpresa })));
const Talento = lazy(() => import("@/components/panel/Talento").then((m) => ({ default: m.Talento })));
const TalentoListo = lazy(() => import("@/components/panel/TalentoListoEmpresa").then((m) => ({ default: m.TalentoListoEmpresa })));
const Empresa = lazy(() => import("@/components/panel/Empresa").then((m) => ({ default: m.Empresa })));
const Mas = lazy(() => import("@/components/panel/Mas").then((m) => ({ default: m.Mas })));
const CrearEmpresa = lazy(() => import("@/components/panel/CrearEmpresa").then((m) => ({ default: m.CrearEmpresa })));
const Buscador = lazy(() => import("@/components/admin/Buscador").then((m) => ({ default: m.Buscador })));
const Escribir = lazy(() => import("@/components/panel/Escribir").then((m) => ({ default: m.Escribir })));
const Agendar = lazy(() => import("@/components/panel/Agendar").then((m) => ({ default: m.Agendar })));
const Compartir = lazy(() => import("@/components/panel/Compartir").then((m) => ({ default: m.VentanaCompartir })));
const Guia = lazy(() => import("@/components/panel/GuiaEntrevista").then((m) => ({ default: m.GuiaEntrevista })));
const Comparar = lazy(() => import("@/components/panel/Comparar").then((m) => ({ default: m.Comparar })));
const Responder = lazy(() => import("@/components/panel/Responder").then((m) => ({ default: m.Responder })));
const CierreVacante = lazy(() => import("@/components/panel/CierreVacante").then((m) => ({ default: m.CierreVacante })));

type Search = { s?: Seccion; c?: string; v?: string; e?: Etapa | "todas"; demo?: 1 };
const UUID = /^[0-9a-f-]{36}$/i;
/** Quien aplicó a esa vacante y todavía no tiene un sí ni un no. */
const sinDecidir = (vacante: string) => (c: Candidato) => c.vacante_id === vacante && ["nuevo", "revision", "entrevista"].includes(c.etapa);

export const Route = createFileRoute("/panel")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    s: SECCIONES.includes(s["s"] as Seccion) ? (s["s"] as Seccion) : undefined,
    c: typeof s["c"] === "string" && UUID.test(s["c"]) ? s["c"] : undefined,
    v: typeof s["v"] === "string" && UUID.test(s["v"]) ? s["v"] : undefined,
    e: s["e"] === "todas" || ETAPAS.some((x) => x.id === s["e"]) ? (s["e"] as Search["e"]) : undefined,
    demo: String(s["demo"]) === "1" ? 1 : undefined,
  }),
  head: () => ({ links: [{ rel: "stylesheet", href: internoCss }], meta: [{ title: "Panel de empresa | Enlace Laboral" }, { name: "robots", content: "noindex" }] }),
  component: Panel,
});

function Panel() {
  const navigate = useNavigate({ from: "/panel" });
  const search = Route.useSearch();
  const seccion = search.s ?? "inicio";
  const demo = search.demo === 1;

  const [escribiendo, setEscribiendo] = useState<{ c: Candidato; clave?: ClavePlantilla } | null>(null);
  const [agendando, setAgendando] = useState<Candidato | null>(null);
  const [compartiendo, setCompartiendo] = useState<Vacante | null>(null);
  const [cerrando, setCerrando] = useState<Vacante | null>(null);
  const [respondiendo, setRespondiendo] = useState<{ ids: string[]; tipo: TipoRespuesta; motivo?: MotivoRespuesta; alCerrar?: boolean } | null>(null);
  const [entrevistando, setEntrevistando] = useState<Candidato | null>(null);
  const [comparando, setComparando] = useState<string[] | null>(null);
  const [base, setBase] = useState<{ v: Vacante | null; duplicar: boolean; campo?: CampoVacante }>({ v: null, duplicar: false });
  const [buscar, setBuscar] = useState(false);

  const poner = useCallback((f: (x: Search) => Search, replace = false) => void navigate({ search: f, replace, resetScroll: false }), [navigate]);
  const ir = useCallback<PanelApi["ir"]>((s, f) => {
    if (s !== "publicar") setBase({ v: null, duplicar: false });
    poner((x) => ({
      demo: x.demo, s: s === "inicio" ? undefined : s,
      ...(f ? { v: (f.vacante ?? x.v) || undefined, e: f.etapa === "" ? "todas" : f.etapa ?? (x.s === s ? x.e : undefined) } : {}),
    }));
    window.scrollTo({ top: 0 });
  }, [poner]);
  /** Lo que cambia dentro de Candidatos: pestaña, vacante o persona elegida. */
  const cambiar = useCallback((x: { c?: string; e?: Etapa | ""; v?: string }, replace = false) => poner((y) => ({
    demo: y.demo, s: "candidatos",
    v: "v" in x ? x.v || undefined : y.v,
    e: "e" in x ? x.e || "todas" : y.s === "agenda" ? "entrevista" : y.e,
    c: "c" in x ? x.c : y.c,
  }), replace), [poner]);
  /** Abre a la persona en su pestaña, para que el resto de la lista tenga sentido alrededor de ella. */
  const abrir = useCallback((c: Candidato) => {
    poner((x) => ({ demo: x.demo, s: "candidatos", e: c.etapa, c: c.id }));
    window.scrollTo({ top: 0 });
  }, [poner]);

  const alLlegar = useCallback((nuevos: Candidato[]) => {
    const [uno] = nuevos;
    if (!uno) return;
    toast.success(nuevos.length === 1 ? `${uno.nombre} acaba de aplicar` : `Llegaron ${nuevos.length} candidatos nuevos`, { duration: 9000, action: { label: "Ver", onClick: () => abrir(uno) } });
  }, [abrir]);

  const d = useDatosPanel({ demo, alLlegar });
  const { datos } = d;

  useEffect(() => {
    if (d.estado === "sin-sesion") void navigate({ to: "/auth" });
    if (d.estado === "es-candidato") void navigate({ to: "/guardadas" });
  }, [d.estado, navigate]);

  useEffect(() => { if (buscar) toast.dismiss(); }, [buscar]);
  // Buscador: Ctrl + K o «/».
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const escribe = !!t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
      if (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); setBuscar((b) => !b); }
      else if (e.key === "/" && !escribe) { e.preventDefault(); setBuscar(true); }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  const porRevisar = datos?.candidatos.filter((c) => c.etapa === "nuevo").length ?? 0;
  // La pestaña del navegador también avisa: «(3) Panel de empresa».
  useEffect(() => {
    if (!datos) return;
    document.title = `${porRevisar ? `(${porRevisar}) ` : ""}Panel de empresa | Enlace Laboral`;
  }, [datos, porRevisar, seccion]);

  // Con la portada ya en pantalla, se adelantan las secciones que más se usan.
  const listo = d.estado === "listo";
  useEffect(() => {
    if (!listo) return;
    const t = window.setTimeout(() => { void import("@/components/panel/Candidatos"); void import("@/components/panel/Escribir"); void import("@/components/panel/VacantesEmpresa"); void import("@/components/panel/PublicarEmpresa"); }, 1500);
    return () => window.clearTimeout(t);
  }, [listo]);

  // Si llegó desde Talento Listo para entrar con su cuenta, vuelve a su pedido (con lo que ya había llenado).
  useEffect(() => {
    if (!listo || demo) return;
    try {
      const v = localStorage.getItem(VOLVER_TL);
      if (v?.startsWith("/talento-listo")) { localStorage.removeItem(VOLVER_TL); window.location.href = v; }
    } catch { /* sin almacenamiento */ }
  }, [listo, demo]);

  const escribir = useCallback((c: Candidato, clave?: ClavePlantilla) => setEscribiendo({ c, clave }), []);
  const { mover: moverBase, accionVacante: accionBase } = d;
  const mover = useCallback<PanelApi["mover"]>((c, etapa, o) => moverBase(c, etapa, { ...o, escribir }), [moverBase, escribir]);
  const accionVacante = useCallback(async (v: Vacante, a: AccionVacante, cierre?: { resultado: CierreResultado; cuantos: number }) => {
    // Cerrar pregunta primero si se cubrió el puesto.
    if (a === "cerrar" && !cierre) return void setCerrando(v);
    await accionBase(v, a, cierre);
  }, [accionBase]);

  const filtro = useMemo<Filtro>(() => {
    const etapa = seccion === "agenda" ? "entrevista" : search.e === "todas" ? "" : search.e ?? (porRevisar ? "nuevo" : "");
    return { vacante: search.v ?? "", etapa };
  }, [seccion, search.e, search.v, porRevisar]);

  const { recargar, cargarMas, actualizar, moverVarios, enviarRespuestas, cancelarRespuestas, pedir, pedirAvisos, setEmpresa, avisos } = d;
  /** Abre la ventana. Sin decir qué, se toma la decisión que la persona tiene hoy. */
  const responder = useCallback<PanelApi["responder"]>((ids, o) => {
    const etapa = datos?.candidatos.find((c) => c.id === ids[0])?.etapa;
    const tipo = o?.tipo ?? (etapa === "entrevista" || etapa === "contratado" ? etapa : "descartado");
    if (ids.length) setRespondiendo({ ids, tipo, motivo: o?.motivo, alCerrar: o?.alCerrar });
  }, [datos]);
  const api = useMemo<PanelApi | null>(() => {
    if (!datos) return null;
    const porId = new Map(datos.vacantes.map((v) => [v.id, v]));
    return {
      demo, uid: datos.uid, yo: datos.yo, empresa: datos.empresa, vacantes: datos.vacantes, totalVacantes: datos.total, candidatos: datos.candidatos, solicitudes: datos.solicitudes, vistas: datos.vistas, respuestas: datos.respuestas,
      filtro, ir, escribir, mover, moverVarios, responder, enviarRespuestas, cancelarRespuestas, entrevistar: (c) => (puede(datos.empresa, "guia") ? setEntrevistando(c) : ir("planes")), comparar: (ids) => (puede(datos.empresa, "comparar") ? setComparando(ids) : ir("planes")), accionVacante, recargar, cargarMas, actualizar, pedir, pedirAvisos, setEmpresa, avisos,
      puesto: (id) => porId.get(id)?.titulo ?? "la vacante",
      vacante: (id) => porId.get(id),
      enlace: (s) => `/panel${s === "inicio" ? (demo ? "?demo=1" : "") : `?s=${s}${demo ? "&demo=1" : ""}`}`,
      abrir: (id) => { const c = datos.candidatos.find((x) => x.id === id); if (c) abrir(c); },
      agendar: setAgendando,
      compartir: setCompartiendo,
      editarVacante: (v, o) => { setBase({ v, duplicar: !!o?.duplicar, campo: o?.campo }); poner((x) => ({ demo: x.demo, s: "publicar" })); window.scrollTo({ top: 0 }); },
    };
  }, [datos, demo, filtro, ir, abrir, escribir, mover, moverVarios, responder, enviarRespuestas, cancelarRespuestas, accionVacante, recargar, cargarMas, actualizar, pedir, pedirAvisos, setEmpresa, avisos, poner]);

  const salir = async () => {
    await d.salir();
    // De la demo se sale con la página entera: así no queda nada de la empresa inventada en memoria.
    if (demo) window.location.href = "/empresas"; else await navigate({ to: "/auth" });
  };

  if (d.estado === "crear") return <Suspense fallback={<MarcoCargando />}><CrearEmpresa uid={d.idSesion} onListo={d.alCrear} onSalir={() => void salir()} /></Suspense>;
  if (d.estado === "error") return <MarcoCargando error onReintentar={d.reintentar} />;
  if (!api || !datos || d.estado !== "listo") return <MarcoCargando />;

  const seleccion = search.c && datos.candidatos.some((c) => c.id === search.c) ? search.c : undefined;
  const vivo = (c: Candidato) => datos.candidatos.find((x) => x.id === c.id) ?? c;
  const comandos: Comando[] = !buscar ? [] : [
    { id: "a-publicar", titulo: "Publicar una vacante", grupo: "Acciones", pistas: "nueva crear", accion: () => ir("publicar") },
    ...(porRevisar ? [{ id: "a-nuevos", titulo: `Revisar a ${porRevisar === 1 ? "la persona que espera" : `las ${porRevisar} personas que esperan`}`, grupo: "Acciones", pistas: "nuevos candidatos", aviso: porRevisar, accion: () => ir("candidatos", { etapa: "nuevo", vacante: "" }) }] : []),
    ...([["candidatos", "Candidatos", ""], ["agenda", "Entrevistas", "agenda citas calendario"], ["vacantes", "Vacantes", ""], ["talento", "Buscar talento", "banco perfiles"], ["jornadas", "Jornadas de empleo", "ferias"], ["empresa", "Mi empresa", "perfil logo datos"], ["equipo", "Equipo", "usuarios invitar"], ["mensajes", "Mensajes a candidatos", "plantillas whatsapp"], ["opiniones", "Opiniones", "calificaciones"], ["informe", "Informe para gerencia", "reporte pdf"]] as const).map(([s, t, pistas]) => ({ id: `s-${s}`, titulo: t, grupo: "Ir a", pistas, accion: () => ir(s, s === "candidatos" ? { etapa: "", vacante: "" } : undefined) })),
    ...datos.vacantes.slice(0, 200).map((v) => ({ id: `v-${v.id}`, titulo: v.titulo, grupo: "Vacantes", pistas: v.provincia, detalle: v.provincia, accion: () => ir("vacantes", { vacante: v.id }) })),
    ...datos.candidatos.slice(0, 600).map((c) => ({ id: `c-${c.id}`, titulo: c.nombre, grupo: "Candidatos", pistas: `${c.contacto} ${api.puesto(c.vacante_id)}`, detalle: `${api.puesto(c.vacante_id)}, ${etapaDe(c.etapa).corto.toLowerCase()}`, accion: () => abrir(c) })),
  ];

  return (
    <PanelCtx.Provider value={api}>
      <Marco seccion={seccion} porRevisar={porRevisar} ajustado={seccion === "candidatos" || seccion === "agenda"} onBuscar={() => setBuscar(true)} onSalir={() => void salir()}>
        <Suspense fallback={<Esqueleto />}>
          {seccion === "inicio" && <Inicio />}
          {(seccion === "candidatos" || seccion === "agenda") && <Candidatos seleccion={seleccion} sinPestana={!search.e && seccion !== "agenda"} cambiar={cambiar} />}
          {(seccion === "vacantes" || seccion === "jornadas") && <Vacantes vista={seccion} abierta={seccion === "vacantes" ? search.v : undefined} />}
          {seccion === "publicar" && <Publicar key={`${base.v?.id ?? "nueva"}-${base.duplicar}`} base={base.v} duplicar={base.duplicar} campo={base.campo} />}
          {seccion === "talento" && <Talento />}
          {seccion === "talentolisto" && <TalentoListo />}
          {(seccion === "empresa" || seccion === "equipo" || seccion === "mensajes" || seccion === "opiniones" || seccion === "informe" || seccion === "planes") && <Empresa vista={seccion} />}
          {seccion === "mas" && <Mas onSalir={() => void salir()} />}
        </Suspense>
      </Marco>
      <Suspense fallback={null}>
        {buscar && <Buscador abierto onCerrar={() => setBuscar(false)} comandos={comandos} ayuda="Busca a una persona, una vacante o una sección" />}
        {agendando && <Agendar c={vivo(agendando)} onCerrar={() => setAgendando(null)} />}
        {escribiendo && <Escribir key={`${escribiendo.c.id}-${escribiendo.clave ?? ""}`} c={vivo(escribiendo.c)} clave={escribiendo.clave} onCerrar={() => setEscribiendo(null)} />}
        {entrevistando && <Guia key={entrevistando.id} c={vivo(entrevistando)} onCerrar={() => setEntrevistando(null)} />}
        {comparando && <Comparar ids={comparando} onCambiar={setComparando} onCerrar={() => setComparando(null)} />}
        {compartiendo && <Compartir v={compartiendo} onCerrar={() => setCompartiendo(null)} />}
        {cerrando && <CierreVacante vacante={cerrando} yaContratados={datos.candidatos.filter((c) => c.vacante_id === cerrando.id && c.etapa === "contratado").length}
          esperan={datos.candidatos.filter(sinDecidir(cerrando.id)).length} onCerrar={() => setCerrando(null)}
          onConfirmar={async (resultado, cuantos, pasar) => {
            const xs = pasar ? datos.candidatos.filter(sinDecidir(cerrando.id)) : [];
            await accionVacante(cerrando, "cerrar", { resultado, cuantos });
            setCerrando(null);
            if (!xs.length) return;
            // Cerrar no le escribe a nadie. Si alguien dejó correo, se ofrece responderles, y ahí se confirma.
            const sinCubrir = resultado === "no_cubierta", ofrecer = xs.some((c) => tieneCanal(c, datos.respuestas));
            const n = await moverVarios(xs, "descartado", sinCubrir ? undefined : "El puesto se cubrió", ofrecer);
            if (ofrecer && n) responder(xs.map((c) => c.id), { tipo: "descartado", motivo: sinCubrir ? "cancelada" : "cubierto", alCerrar: true });
          }} />}
        {respondiendo && <Responder key={respondiendo.ids.join()} {...respondiendo} onCerrar={() => setRespondiendo(null)} />}
      </Suspense>
    </PanelCtx.Provider>
  );
}
