import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlarmClock, ArrowLeft, Bell, BellOff, Bot, Building2, CheckCircle2, Circle, ClipboardList, Clock3, Coins, ExternalLink, Eye, Flame,
  Gem, Loader2, MessageCircle, Moon, NotebookPen, PhoneCall, RefreshCw, Send, ShieldCheck, Sparkles, Sun, Users, X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { DetalleTerna, ESTADO_TERNA, ajuste, msjSigues, type Invitacion, type Persona, type Terna } from "@/components/admin/TalentoListo";
import { haceDesde } from "@/components/admin/comun";
import { supabase } from "@/integrations/supabase/client";
import { ArmarLista, BotonAvisosCelular, CajaTalento, PilotoAutomatico, RendimientoAgentes } from "@/components/admin/CentroFunciones";
import { AGENTES, FALTAN_LABEL, PREGUNTAS_COMUNES, SEGUIMIENTOS, TAREAS_EXTRA, agenteDePerfil, completitud, tipoDePerfil, agentePorId, asignarAgente, firma, planDelAgente, type Agente } from "@/lib/agentes";
import { HORAS_PROMESA, TALENTO_LISTO_ACTIVO, nombreExtra, plazoDe, rd, enlaceLlamado, enlaceTerna, origenLlamado, vigente, waLink } from "@/lib/talento-listo";

/**
 * Centro de Talento Listo (12 dic 2026). Página aparte del admin para gestionar todo el servicio:
 * el equipo de agentes virtuales (inspirado en neurocadem.com), el tablero de pedidos, lo que toca hoy,
 * el seguimiento de 15 días con cada empresa y el banco vivo. Solo para administradoras.
 */
export const Route = createFileRoute("/centro-talento")({
  head: () => ({ meta: [{ title: "Centro de Talento Listo | Enlace Laboral" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Centro,
});

type Columna = { id: string; t: string; d: string; filtro: (t: Terna) => boolean };
const dias = (iso: string | null) => (iso ? (Date.now() - new Date(iso).getTime()) / 864e5 : 0);
const COLUMNAS: Columna[] = [
  { id: "nueva", t: "Nuevos", d: "Asignar y verificar", filtro: (t) => t.estado === "nueva" },
  { id: "armando", t: "Conversando", d: "Invitar, llamar, armar la lista", filtro: (t) => t.estado === "armando" },
  { id: "enviada", t: "Entregados", d: "Seguimiento de 15 días", filtro: (t) => t.estado === "enviada" && dias(t.enviada_at) <= 16 },
  { id: "cerrada", t: "Cerrados", d: "Resultado y aprendizaje", filtro: (t) => t.estado === "cerrada" || t.estado === "descartada" || (t.estado === "enviada" && dias(t.enviada_at) > 16) },
];

function Centro() {
  const navigate = useNavigate();
  const [acceso, setAcceso] = useState<"cargando" | "si" | "no">("cargando");
  const [ternas, setTernas] = useState<Terna[] | null>(null);
  const [banco, setBanco] = useState<Persona[]>([]);
  const [invs, setInvs] = useState<Invitacion[]>([]);
  const [abierta, setAbierta] = useState("");
  const [filtroAgente, setFiltroAgente] = useState("");
  const [alertas, setAlertas] = useState(false);
  const [tema, setTema] = useState<Tema>("claro");
  useEffect(() => setTema(leerTema()), []);
  const cambiarTema = () => setTema((x) => { const n: Tema = x === "claro" ? "oscuro" : "claro"; try { localStorage.setItem("centro-tema", n); } catch { /* nada */ } return n; });
  const previo = useRef<{ nuevas: number; si: number; reemp: number } | null>(null);

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return void navigate({ to: "/auth" });
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id).eq("role", "admin");
      setAcceso(roles && roles.length ? "si" : "no");
    })();
    try { setAlertas(localStorage.getItem("centro-alertas") === "1" && typeof Notification !== "undefined" && Notification.permission === "granted"); } catch { /* nada */ }
  }, [navigate]);

  const cargar = useCallback(async () => {
    const [t, b, i] = await Promise.all([
      supabase.from("ternas" as never).select("*").order("created_at", { ascending: false }).limit(500),
      supabase.from("banco_elegibles" as never).select("id,created_at,nombre,correo,whatsapp,provincia,area,puesto,nivel,experiencia,estudios,habilidades,disponibilidad,modalidad,movilidad,resumen,estado,ultimo_si,token,sigues_preguntado_at,salario_esperado,turnos,ingles,licencia,vehiculo,otros_puestos,origen").limit(5000),
      supabase.from("terna_invitaciones" as never).select("*").order("created_at").limit(10000),
    ]);
    if (t.error) { toast.error("No se pudo cargar el centro."); setTernas([]); return; }
    let lista = (t.data ?? []) as unknown as Terna[];
    // Asignación automática: cada pedido sin agente recibe al especialista de su sector.
    const sinAgente = lista.filter((x) => !x.agente);
    if (sinAgente.length) {
      await Promise.all(sinAgente.map((x) => {
        const ag = asignarAgente(x.area, x.tipo);
        const bit = [...(x.bitacora ?? []), { at: new Date().toISOString(), quien: ag.nombre, publico: true, texto: `${ag.nombre}, ${ag.rol.toLowerCase()} virtual de ${ag.sector.toLowerCase()}, tomó tu pedido y empezó a revisar el Banco de Talento.` }];
        return supabase.from("ternas" as never).update({ agente: ag.id, bitacora: bit } as never).eq("id", x.id);
      }));
      lista = lista.map((x) => (x.agente ? x : { ...x, agente: asignarAgente(x.area, x.tipo).id }));
    }
    setTernas(lista);
    setBanco((b.data ?? []) as unknown as Persona[]);
    const iv = (i.data ?? []) as unknown as Invitacion[];
    setInvs(iv);
    // Alertas: pedidos nuevos y personas que dijeron sí desde la última revisión.
    const reemp = iv.filter((x) => x.reemplazo_at && !iv.some((y) => y.reemplaza_a === x.id)).length;
    const ahora = { nuevas: lista.filter((x) => x.estado === "nueva").length, si: iv.filter((x) => x.estado === "si" && !x.en_terna).length, reemp };
    const ant = previo.current; previo.current = ahora;
    if (ant) {
      const m: string[] = [];
      if (ahora.nuevas > ant.nuevas) m.push(`${ahora.nuevas - ant.nuevas} pedido(s) nuevo(s)`);
      if (ahora.si > ant.si) m.push(`${ahora.si - ant.si} candidato(s) dijeron que sí`);
      if (ahora.reemp > ant.reemp) m.push(`${ahora.reemp - ant.reemp} empresa(s) pidieron reemplazo`);
      if (m.length) {
        toast.info(`Talento Listo: ${m.join(" · ")}`);
        try { if (localStorage.getItem("centro-alertas") === "1" && Notification.permission === "granted") new Notification("Talento Listo", { body: m.join("\n"), icon: "/favicon.ico", tag: "centro-talento" }); } catch { /* sin permiso */ }
      }
    }
  }, []);
  useEffect(() => { if (acceso !== "si") return; void cargar(); const x = setInterval(() => void cargar(), 60_000); return () => clearInterval(x); }, [acceso, cargar]);

  const alternarAlertas = async () => {
    if (alertas) { try { localStorage.setItem("centro-alertas", "0"); } catch { /* nada */ } setAlertas(false); return; }
    if (typeof Notification === "undefined") return void toast.error("Este navegador no permite avisos.");
    const p = await Notification.requestPermission();
    if (p !== "granted") return void toast.error("Sin permiso para avisos.");
    try { localStorage.setItem("centro-alertas", "1"); } catch { /* nada */ }
    setAlertas(true); toast.success("Te avisaremos de pedidos nuevos y de cada «sí».");
  };

  const guardarTerna = async (t: Terna, cambios: Partial<Terna>, nota?: string, publico = false) => {
    const ag = agentePorId(cambios.agente ?? t.agente);
    const bitacora = nota ? [...(t.bitacora ?? []), { at: new Date().toISOString(), quien: ag?.nombre ?? "Equipo", texto: nota, publico }] : t.bitacora;
    const { error } = await supabase.from("ternas" as never).update({ ...cambios, ...(nota ? { bitacora } : {}), updated_at: new Date().toISOString() } as never).eq("id", t.id);
    if (error) { toast.error("No se pudo guardar."); return; }
    setTernas((x) => x?.map((y) => (y.id === t.id ? { ...y, ...cambios, ...(nota ? { bitacora } : {}) } : y)) ?? null);
  };

  const activos = useMemo(() => banco.filter((p) => p.estado === "activo"), [banco]);
  const vivos = activos.filter((p) => vigente(p.ultimo_si)).length;

  if (acceso === "cargando") return <Fondo tema={tema}><Loader2 className="mx-auto mt-40 size-8 animate-spin text-[var(--c-acento)]" /></Fondo>;
  if (acceso === "no") return <Fondo tema={tema}><div className="mx-auto max-w-md py-40 text-center"><h1 className="text-2xl font-extrabold">Solo para el equipo de Enlace</h1><Link to="/" className="mt-4 inline-block text-[var(--c-acento)] underline">Volver al sitio</Link></div></Fondo>;

  const lista = (ternas ?? []).filter((t) => !filtroAgente || t.agente === filtroAgente);
  const activas = (ternas ?? []).filter((t) => t.estado === "nueva" || t.estado === "armando");
  const entregadas = (ternas ?? []).filter((t) => t.estado === "enviada" || t.estado === "cerrada");
  const enListas = invs.filter((i) => i.en_terna).length;
  const invitadas = invs.filter((i) => i.invitado_at).length;
  const tasaSi = invitadas ? Math.round((invs.filter((i) => i.estado === "si").length / invitadas) * 100) : 0;
  const contratados = invs.filter((i) => i.resultado === "contratado").length;
  const aTiempo = entregadas.filter((t) => t.enviada_at && (new Date(t.enviada_at).getTime() - new Date(t.created_at).getTime()) / 36e5 <= plazoDe(t)).length;

  const tareas = (ternas ?? []).flatMap((t) => {
    const ag = agentePorId(t.agente) ?? AGENTES[2]!;
    return planDelAgente(t, invs.filter((i) => i.terna_id === t.id)).filter((p) => !p.hecho && (p.urgente || ["enviar", "recordar", "llamar", "rnc", "cobro", "renovar"].includes(p.id) || p.id.startsWith("d") || p.id.startsWith("x-")))
      .map((p) => ({ t, ag, p }));
  }).sort((a, b) => Number(!!b.p.urgente) - Number(!!a.p.urgente)).slice(0, 12);

  const terna = ternas?.find((t) => t.id === abierta);

  return (
    <Fondo tema={tema}>
      {/* Barra superior */}
      <header className="sticky top-0 z-30 border-b border-[var(--c-borde)] bg-[var(--c-barra)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <Link to="/admin" className="grid size-9 place-items-center rounded-xl bg-[var(--c-card)] hover:bg-[var(--c-card2)]" aria-label="Volver al admin"><ArrowLeft className="size-4" /></Link>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-[var(--c-acento)]">Enlace Laboral · solo el equipo</p>
            <h1 className="font-display text-lg font-extrabold leading-tight sm:text-xl">Centro de Talento Listo</h1>
          </div>
          {!TALENTO_LISTO_ACTIVO && <span className="hidden rounded-full bg-[var(--c-amar-bg)] px-3 py-1 text-xs font-bold text-[var(--c-amar)] sm:inline">Oculto al público hasta enero</span>}
          <a href="/talento-listo?vista=1" target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--c-card)] px-3 text-xs font-semibold hover:bg-[var(--c-card2)]"><Eye className="size-3.5" /> Página</a>
          <button type="button" onClick={cambiarTema} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--c-card)] px-3 text-xs font-semibold ring-1 ring-[var(--c-borde)] hover:bg-[var(--c-card2)]" aria-label={tema === "claro" ? "Cambiar a fondo oscuro" : "Cambiar a fondo blanco"}>{tema === "claro" ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />} {tema === "claro" ? "Oscuro" : "Blanco"}</button>
          <button type="button" onClick={() => void alternarAlertas()} className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold ${alertas ? "bg-[#a78bfa] text-[#1e1048]" : "bg-[var(--c-card)] hover:bg-[var(--c-card2)]"}`}>{alertas ? <Bell className="size-3.5" /> : <BellOff className="size-3.5" />} Alertas</button>
          <BotonAvisosCelular />
          <button type="button" onClick={() => void cargar()} className="grid size-9 place-items-center rounded-xl bg-[var(--c-card)] hover:bg-[var(--c-card2)]" aria-label="Recargar"><RefreshCw className="size-4" /></button>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] space-y-8 px-4 py-8 sm:px-6">
        {/* Cifras */}
        <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Cifra t="Pedidos activos" v={activas.length} I={Flame} />
          <Cifra t="Candidatos en listas" v={enListas} I={Users} />
          <Cifra t="Dicen que sí" v={`${tasaSi} %`} I={CheckCircle2} nota={`${invitadas} invitados`} />
          <Cifra t="Entregas a tiempo" v={entregadas.length ? `${Math.round((aTiempo / entregadas.length) * 100)} %` : "—"} I={AlarmClock} nota={`promesa: ${HORAS_PROMESA} h (exprés 48 h)`} />
          <Cifra t="Contrataciones" v={contratados} I={Sparkles} nota="meta enero: 3" />
          <Cifra t="Banco vivo" v={vivos} I={ShieldCheck} nota={`de ${activos.length} activos`} />
        </section>

        <PilotoAutomatico onCambio={() => void cargar()} />

        {/* El equipo de agentes */}
        <section>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-[var(--c-acento)]">Tu equipo</p>
              <h2 className="mt-1 text-2xl font-extrabold">Agentes de reclutamiento</h2>
              <p className="mt-1 max-w-2xl text-sm text-[var(--c-suave)]">Cada agente toma los pedidos de su sector, propone a quién invitar, escribe los mensajes con su estilo y te dice qué toca. Tú supervisas, llamas y decides.</p>
            </div>
            {filtroAgente && <button type="button" onClick={() => setFiltroAgente("")} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--c-card2)] px-3 text-xs font-semibold"><X className="size-3.5" /> Ver todos los pedidos</button>}
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {AGENTES.map((ag) => {
              const suyas = (ternas ?? []).filter((t) => t.agente === ag.id);
              const act = suyas.filter((t) => t.estado === "nueva" || t.estado === "armando");
              const ids = new Set(suyas.map((t) => t.id));
              const susInv = invs.filter((i) => ids.has(i.terna_id));
              const si = susInv.filter((i) => i.estado === "si").length;
              const inv = susInv.filter((i) => i.invitado_at).length;
              const ahora = act[0] ? (() => {
                const p = planDelAgente(act[0], invs.filter((i) => i.terna_id === act[0].id)).find((x) => !x.hecho);
                return `${p?.texto ?? "Trabajando"} · ${act[0].puesto}`;
              })() : "Disponible para nuevos pedidos";
              const sel = filtroAgente === ag.id;
              return (
                <button key={ag.id} type="button" onClick={() => setFiltroAgente(sel ? "" : ag.id)} className={`group relative overflow-hidden rounded-3xl border p-5 text-left transition ${sel ? "border-[var(--c-borde2)] bg-[var(--c-card2)]" : "border-[var(--c-borde)] bg-[var(--c-card)] hover:border-[var(--c-borde2)] hover:bg-[var(--c-card2)]"}`}>
                  <span className={`pointer-events-none absolute -right-10 -top-10 size-36 rounded-full blur-3xl ${tema === "claro" ? "opacity-20" : "opacity-30"}`} style={{ background: ag.de }} aria-hidden="true" />
                  <div className="flex items-center gap-3">
                    <Avatar ag={ag} activo={act.length > 0} />
                    <div className="min-w-0">
                      <p className="text-lg font-extrabold leading-tight">{ag.nombre}</p>
                      <p className="text-xs font-semibold" style={{ color: tema === "claro" ? ag.a : ag.acento }}>{ag.rol}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-[var(--c-suave)]">{ag.sector}</p>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <Mini v={act.length} t="activos" /><Mini v={susInv.filter((i) => i.en_terna).length} t="en listas" /><Mini v={inv ? `${Math.round((si / inv) * 100)}%` : "—"} t="dicen sí" />
                  </div>
                  <p className="mt-4 flex items-start gap-1.5 rounded-xl bg-[var(--c-hundido)] p-2.5 text-[12px] leading-snug text-[var(--c-suave)]"><Bot className="mt-0.5 size-3.5 shrink-0" style={{ color: tema === "claro" ? ag.a : ag.acento }} /> <span>{ahora}</span></p>
                  <p className="mt-3 text-[11px] italic text-[var(--c-tenue)]">«{ag.frase}» · Tono: {ag.tono.toLowerCase()}</p>
                </button>
              );
            })}
          </div>
        </section>

        <div className="grid gap-8 xl:grid-cols-[1fr_360px]">
          {/* Tablero */}
          <section>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-[var(--c-acento)]">Tablero</p>
                <h2 className="mt-1 text-2xl font-extrabold">Pedidos {filtroAgente ? `de ${agentePorId(filtroAgente)?.nombre}` : ""}</h2>
              </div>
            </div>
            {!ternas ? <Loader2 className="mt-8 size-6 animate-spin text-[var(--c-acento)]" /> : (
              <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
                {COLUMNAS.map((c) => {
                  const items = lista.filter(c.filtro);
                  return (
                    <div key={c.id} className="rounded-3xl border border-[var(--c-borde)] bg-[var(--c-card)] p-3">
                      <div className="flex items-center justify-between px-2 py-1">
                        <p className="font-extrabold">{c.t} <span className="ml-1 rounded-full bg-[var(--c-card2)] px-2 py-0.5 text-xs">{items.length}</span></p>
                      </div>
                      <p className="px-2 text-[11px] text-[var(--c-tenue)]">{c.d}</p>
                      <div className="mt-3 space-y-3">
                        {!items.length && <p className="rounded-2xl border border-dashed border-[var(--c-borde)] p-4 text-center text-xs text-[var(--c-tenue)]">Vacío</p>}
                        {items.map((t) => <Tarjeta key={t.id} t={t} invs={invs.filter((i) => i.terna_id === t.id)} onAbrir={() => setAbierta(t.id)} />)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {ternas && !ternas.length && (
              <div className="mt-6 rounded-3xl border border-[var(--c-borde)] bg-[var(--c-card)] p-8 text-center">
                <Bot className="mx-auto size-10 text-[var(--c-acento)]" />
                <p className="mt-3 text-lg font-extrabold">Tu equipo está listo y esperando el primer pedido</p>
                <p className="mx-auto mt-1 max-w-md text-sm text-[var(--c-suave)]">Cuando una empresa pida candidatos en /talento-listo, el agente de su sector lo toma solo y aparece aquí.</p>
              </div>
            )}
          </section>

          {/* Hoy toca + banco vivo */}
          <aside className="space-y-6">
            <div className="rounded-3xl border border-[var(--c-borde)] bg-[var(--c-card)] p-5">
              <p className="flex items-center gap-2 font-extrabold"><ClipboardList className="size-5 text-[var(--c-acento)]" /> Hoy toca</p>
              {!tareas.length ? <p className="mt-3 text-sm text-[var(--c-suave)]">Nada urgente. Tu equipo está al día.</p> : (
                <ul className="mt-3 space-y-2">
                  {tareas.map(({ t, ag, p }) => (
                    <li key={`${t.id}-${p.id}`}>
                      <button type="button" onClick={() => setAbierta(t.id)} className="flex w-full items-start gap-2.5 rounded-2xl bg-[var(--c-hundido)] p-3 text-left hover:bg-[var(--c-hundido)]">
                        <Avatar ag={ag} chico />
                        <span className="min-w-0 flex-1 text-sm"><span className={p.urgente ? "font-bold text-[var(--c-urg)]" : "font-semibold"}>{p.texto}</span><span className="block truncate text-xs text-[var(--c-suave)]">{t.puesto} · {t.empresa}</span></span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <BancoVivo banco={activos} onCambio={(id, iso) => setBanco((x) => x.map((y) => (y.id === id ? { ...y, sigues_preguntado_at: iso } : y)))} />
          </aside>
        </div>
        {ternas && <CajaTalento ternas={ternas} />}
        {ternas && <RendimientoAgentes ternas={ternas} invs={invs} />}
        {ternas && <BancoClasificado banco={activos} ternas={ternas} />}
        {ternas && <Empresas360 ternas={ternas} invs={invs} onAbrir={setAbierta} />}
      </main>

      {terna && (
        <Cajon onCerrar={() => setAbierta("")}>
          <PanelPedido t={terna} banco={banco} invs={invs.filter((i) => i.terna_id === terna.id)} onGuardar={(c, n, pub) => guardarTerna(terna, c, n, pub)} onCambio={() => void cargar()} onCerrar={() => setAbierta("")} />
        </Cajon>
      )}
    </Fondo>
  );
}

function Tarjeta({ t, invs, onAbrir }: { t: Terna; invs: Invitacion[]; onAbrir: () => void }) {
  const ag = agentePorId(t.agente);
  const enLista = invs.filter((i) => i.en_terna).length;
  const si = invs.filter((i) => i.estado === "si").length;
  const horas = (Date.now() - new Date(t.created_at).getTime()) / 36e5;
  const quedan = Math.round(plazoDe(t) - horas);
  const enCurso = t.estado === "nueva" || t.estado === "armando";
  const diaSeg = t.enviada_at ? Math.floor(dias(t.enviada_at)) : 0;
  return (
    <button type="button" onClick={onAbrir} className="block w-full rounded-2xl border border-[var(--c-borde)] bg-[var(--c-tarjeta)] p-4 text-left shadow-lg transition hover:-translate-y-0.5 hover:border-[var(--c-borde2)]">
      <div className="flex items-start justify-between gap-2">
        <p className="font-extrabold leading-tight">{t.puesto}</p>
        {ag && <Avatar ag={ag} chico />}
      </div>
      <p className="mt-0.5 flex items-center gap-1 text-xs text-[var(--c-suave)]"><Building2 className="size-3" /> {t.empresa} · {t.provincia}</p>
      <div className="mt-3">
        <div className="flex justify-between text-[11px] text-[var(--c-suave)]"><span>{enLista}/{t.cantidad} en lista · {si} sí</span>{t.gratis && <span className="font-bold text-[var(--c-amar)]">1.er pedido</span>}</div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--c-card2)]"><div className="h-full rounded-full" style={{ width: `${Math.min(100, (enLista / t.cantidad) * 100)}%`, background: ag ? `linear-gradient(90deg, ${ag.acento}, ${ag.de})` : "#a78bfa" }} /></div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className={`rounded-full px-2 py-0.5 font-bold ${ESTADO_TERNA[t.estado][1]}`}>{ESTADO_TERNA[t.estado][0]}</span>
        {enCurso && <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold ${quedan < 12 ? "bg-[var(--c-urg-bg)] text-[var(--c-urg)]" : "bg-[var(--c-card2)]"}`}><Clock3 className="size-3" /> {quedan > 0 ? `${quedan} h` : "vencido"}</span>}
        {t.estado === "enviada" && <span className="rounded-full bg-[var(--c-card2)] px-2 py-0.5 font-bold">día {diaSeg} de 15</span>}
        {invs.some((i) => i.reemplazo_at && !invs.some((x) => x.reemplaza_a === i.id)) && <span className="rounded-full bg-[var(--c-urg-bg)] px-2 py-0.5 font-bold text-[var(--c-urg)]">Reemplazo pedido</span>}
        {t.calificacion ? <span className="rounded-full bg-[var(--c-amar-bg)] px-2 py-0.5 font-bold text-[var(--c-amar)]">{"★".repeat(t.calificacion)}</span> : null}
        {t.repite_de && <span className="rounded-full bg-[var(--c-card2)] px-2 py-0.5 font-bold">Repite</span>}
        {!t.verificada && enCurso && <span className="rounded-full bg-[var(--c-amar-bg)] px-2 py-0.5 font-bold text-[var(--c-amar)]">RNC sin verificar</span>}
        {t.extras?.includes("urgente") && <span className="rounded-full bg-[var(--c-urg-bg)] px-2 py-0.5 font-bold text-[var(--c-urg)]">Exprés 48 h</span>}
        {t.frecuencia === "mensual" && <span className="rounded-full bg-[var(--c-card2)] px-2 py-0.5 font-bold text-[var(--c-ok)]">Cada mes</span>}
        {(t.extras?.filter((x) => x !== "urgente").length ?? 0) > 0 && <span className="rounded-full bg-[var(--c-card2)] px-2 py-0.5 font-bold">+{t.extras!.filter((x) => x !== "urgente").length} extra</span>}
      </div>
    </button>
  );
}

function PanelPedido({ t, banco, invs, onGuardar, onCambio, onCerrar }: { t: Terna; banco: Persona[]; invs: Invitacion[]; onGuardar: (c: Partial<Terna>, nota?: string, publico?: boolean) => Promise<void>; onCambio: () => void; onCerrar: () => void }) {
  const ag = agentePorId(t.agente) ?? AGENTES[2]!;
  const plan = planDelAgente(t, invs);
  const [nota, setNota] = useState("");
  const [vista, setVista] = useState<"plan" | "candidatos">("plan");
  const nombre = t.contacto_nombre.split(" ")[0];
  const msjSeg: Record<string, string> = {
    d1: `Hola, ${nombre}. ${ag.nombre} de Enlace Laboral por aquí. ¿Pudo escribirles a los candidatos de ${t.puesto}? Si alguien no le responde, me avisa y lo reemplazamos sin costo.\n\n${firma(ag)}`,
    d3: `Hola, ${nombre}. ¿Cómo van las entrevistas para ${t.puesto}? Si me dice a quién va a entrevistar, les aviso para que estén pendientes. Su lista: ${enlaceTerna(t.token)}\n\n${firma(ag)}`,
    d7: `Hola, ${nombre}. ¿Pudo cubrir la plaza de ${t.puesto}? Si necesita reemplazos o más candidatos, todavía está dentro de los 15 días sin costo.\n\n${firma(ag)}`,
    d15: `Hola, ${nombre}. Cerramos el acompañamiento de ${t.puesto}. ¿Nos cuenta cómo le fue? Puede marcarlo en cada ficha: ${enlaceTerna(t.token)}. Cuando vuelva a necesitar personal, aquí estamos.\n\n${firma(ag)}`,
  };
  const guion = [...PREGUNTAS_COMUNES, ...ag.preguntas, ...(t.requisitos ? [`Sobre lo que pide la empresa: ${t.requisitos.split(/\n|\.|;/)[0]!.trim()}. ¿Cumples con eso?`] : [])];

  return (
    <div>
      {/* Cabecera con el agente */}
      <div className="relative overflow-hidden rounded-3xl p-5 text-[var(--c-texto)]" style={{ ...TEMAS.oscuro.vars, background: `linear-gradient(135deg, ${ag.a}, #050f22 75%)` } as React.CSSProperties}>
        <button type="button" onClick={onCerrar} className="absolute right-3 top-3 grid size-9 place-items-center rounded-xl bg-[var(--c-hundido)] hover:bg-[var(--c-hundido)]" aria-label="Cerrar"><X className="size-4" /></button>
        <div className="flex items-center gap-4">
          <Avatar ag={ag} activo grande />
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--c-suave)]">Lo lleva {ag.nombre} · {ag.rol}</p>
            <h2 className="mt-1 text-2xl font-extrabold leading-tight">{t.puesto}</h2>
            <p className="text-sm text-[var(--c-suave)]">{t.empresa} · {t.provincia} · {t.cantidad} candidatos · {t.tipo}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <label className="inline-flex items-center gap-2 rounded-xl bg-[var(--c-hundido)] px-3 py-1.5">Agente:
            <select className="bg-transparent font-bold outline-none" value={ag.id} onChange={(e) => { const n = agentePorId(e.target.value)!; void onGuardar({ agente: n.id }, `Pedido reasignado a ${n.nombre}.`); }}>
              {AGENTES.map((a) => <option key={a.id} value={a.id} className="text-black">{a.nombre} · {a.sector}</option>)}
            </select>
          </label>
          <span className="rounded-xl bg-[var(--c-hundido)] px-3 py-1.5">Pedido {haceDesde(t.created_at)}</span>
          {t.total_cotizado ? <span className="rounded-xl bg-[var(--c-hundido)] px-3 py-1.5">Cotizado {rd(t.total_cotizado)}{t.frecuencia === "mensual" ? " al mes" : ""} + ITBIS</span> : null}
          <span className="rounded-xl bg-[var(--c-hundido)] px-3 py-1.5">{t.empresa_id ? "Pidió desde su cuenta de empresa" : "Pedido de prueba del equipo"}</span>
          <button type="button" onClick={() => void onGuardar({ auto: !(t.auto ?? true) }, (t.auto ?? true) ? "Piloto automático apagado para este pedido." : "Piloto automático encendido para este pedido.")}
            className={`rounded-xl px-3 py-1.5 font-bold ${(t.auto ?? true) ? "bg-[#16a34a] text-white" : "bg-[var(--c-hundido)]"}`}>{(t.auto ?? true) ? "Piloto automático: encendido" : "Piloto automático: apagado"}</button>
          {t.extras?.includes("urgente") && <span className="rounded-xl bg-[#ef4444] px-3 py-1.5 font-bold text-white">Exprés · 48 h</span>}
          {t.frecuencia === "mensual" && <span className="rounded-xl bg-[#16a34a] px-3 py-1.5 font-bold text-white">Plan mensual</span>}
          <a href={enlaceTerna(t.token)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-[var(--c-hundido)] px-3 py-1.5 hover:bg-[var(--c-hundido)]"><ExternalLink className="size-3" /> Lo que ve la empresa</a>
          {t.contacto_whatsapp && <a href={waLink(t.contacto_whatsapp, `Hola, ${nombre}. Le escribe ${ag.nombre}, ${ag.rol.toLowerCase()} virtual del equipo de reclutadores de Enlace Laboral. Recibimos su pedido de ${t.cantidad} candidatos para ${t.puesto}. Para afinar la búsqueda: ¿qué es lo que no puede faltar y en qué horario trabajarían? En ${plazoDe(t)} horas tiene su lista.\n\n${firma(ag)}`)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-xl bg-[#25D366] text-white px-3 py-1.5 font-bold"><MessageCircle className="size-3" /> Primer contacto con la empresa</a>}
        </div>
      </div>

      <div className="mt-4 flex gap-1 rounded-2xl bg-[var(--c-card)] p-1 text-sm font-bold">
        <button type="button" onClick={() => setVista("plan")} className={`flex-1 rounded-xl py-2 ${vista === "plan" ? "bg-[var(--c-inv)] text-[var(--c-inv-t)]" : "text-[var(--c-suave)]"}`}>Plan del agente</button>
        <button type="button" onClick={() => setVista("candidatos")} className={`flex-1 rounded-xl py-2 ${vista === "candidatos" ? "bg-[var(--c-inv)] text-[var(--c-inv-t)]" : "text-[var(--c-suave)]"}`}>Candidatos e invitaciones</button>
      </div>

      {vista === "plan" ? (
        <div className="mt-4 space-y-4">
          <Caja titulo={`Lo que ${ag.nombre} propone ahora`} I={Bot}>
            <ul className="space-y-2">
              {plan.map((p) => (
                <li key={p.id} className="flex items-start gap-2.5 text-sm">
                  {p.hecho ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[var(--c-ok)]" /> : <Circle className={`mt-0.5 size-4 shrink-0 ${p.urgente ? "text-[var(--c-urg)]" : "text-[var(--c-tenue)]"}`} />}
                  <span className={p.hecho ? "text-[var(--c-tenue)] line-through" : p.urgente ? "font-bold text-[var(--c-urg)]" : ""}>{p.texto}</span>
                </li>
              ))}
            </ul>
            {(t.estado === "nueva" || t.estado === "armando" || plan.some((p) => p.id === "reemplazo")) && <button type="button" onClick={() => setVista("candidatos")} className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--c-inv)] px-4 text-sm font-bold text-[var(--c-inv-t)]"><Send className="size-4" /> Ir a invitar y armar la lista</button>}
          </Caja>

          {(t.estado === "nueva" || t.estado === "armando") && <ArmarLista t={t} banco={banco} invs={invs} ag={ag} onCambio={onCambio} />}
          <Fuentes t={t} banco={banco} invs={invs} ag={ag} onVer={() => setVista("candidatos")} />

          {t.comentario || t.calificacion ? (
            <Caja titulo="Lo que dijo la empresa" I={Sparkles}>
              <p className="text-lg text-[var(--c-amar)]">{"★".repeat(t.calificacion ?? 0)}<span className="text-[var(--c-tenue)]">{"★".repeat(5 - (t.calificacion ?? 0))}</span></p>
              {t.comentario && <p className="mt-1 text-sm">«{t.comentario}»</p>}
            </Caja>
          ) : null}

          {t.frecuencia === "mensual" && (t.estado === "enviada" || t.estado === "cerrada") && <RenovarMensual t={t} ag={ag} onCambio={onCambio} />}

          <Caja titulo="Cobro de este pedido" I={Coins}>
            <div className="flex flex-wrap gap-1.5">
              {([["pendiente", "Pendiente"], ["facturado", "Facturado"], ["pagado", "Pagado"], ["cortesia", "Cortesía"]] as const).map(([v, l]) => (
                <button key={v} type="button" onClick={() => void onGuardar({ cobro: v, cobro_monto: t.cobro_monto ?? t.total_cotizado ?? null, cobro_at: v === "pagado" ? new Date().toISOString() : t.cobro_at ?? null }, `Cobro: ${l.toLowerCase()}.`)}
                  className={`h-9 rounded-xl px-3 text-xs font-bold ${ (t.cobro ?? "pendiente") === v ? "bg-[var(--c-inv)] text-[var(--c-inv-t)]" : "bg-[var(--c-hundido)]"}`}>{l}</button>
              ))}
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="text-xs font-bold text-[var(--c-suave)]">Monto sin ITBIS (RD$)
                <input type="number" min={0} defaultValue={t.cobro_monto ?? t.total_cotizado ?? ""} onBlur={(e) => { const v = e.target.value ? Number(e.target.value) : null; if (v !== (t.cobro_monto ?? null)) void onGuardar({ cobro_monto: v }); }}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--c-borde)] bg-[var(--c-card2)] px-3 text-sm font-bold text-[var(--c-texto)] outline-none focus:border-[var(--c-acento)]" />
              </label>
              <label className="text-xs font-bold text-[var(--c-suave)]">Comprobante fiscal (NCF)
                <input defaultValue={t.comprobante ?? ""} maxLength={20} onBlur={(e) => { if (e.target.value !== (t.comprobante ?? "")) void onGuardar({ comprobante: e.target.value || null }); }}
                  className="mt-1 h-10 w-full rounded-xl border border-[var(--c-borde)] bg-[var(--c-card2)] px-3 text-sm font-bold text-[var(--c-texto)] outline-none focus:border-[var(--c-acento)]" placeholder="B0100000001" />
              </label>
            </div>
            <p className="mt-2 text-xs text-[var(--c-tenue)]">{t.gratis ? "Primer pedido: los primeros gratis ya están descontados en la cotización. " : ""}Cotizado en la página: {t.total_cotizado ? `RD$${t.total_cotizado.toLocaleString("es-DO")}` : "sin monto"}{t.frecuencia === "mensual" ? " al mes" : ""}.</p>
          </Caja>

          {(t.extras ?? []).some((x) => TAREAS_EXTRA[x]) && (
            <Caja titulo="Extras que compró la empresa" I={Gem}>
              <ul className="space-y-2">
                {(t.extras ?? []).filter((x) => TAREAS_EXTRA[x]).map((x) => {
                  const hecho = t.seguimientos?.[`x-${x}`];
                  return (
                    <li key={x} className="flex items-start gap-3 rounded-2xl bg-[var(--c-card2)] p-3 text-sm">
                      {hecho ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[var(--c-ok)]" /> : <Circle className="mt-0.5 size-4 shrink-0 text-[var(--c-tenue)]" />}
                      <span className="min-w-0 flex-1"><b className="block">{nombreExtra(x)}</b><span className="text-[var(--c-suave)]">{TAREAS_EXTRA[x]}</span></span>
                      {!hecho && <button type="button" onClick={() => void onGuardar({ seguimientos: { ...(t.seguimientos ?? {}), [`x-${x}`]: new Date().toISOString() } }, `Listo: ${nombreExtra(x).toLowerCase()}.`, true)} className="h-8 shrink-0 rounded-lg bg-[var(--c-inv)] px-2.5 text-xs font-bold text-[var(--c-inv-t)]">Marcar hecho</button>}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-xs text-[var(--c-tenue)]">Al marcarlo, la empresa lo ve en la línea de tiempo de su pedido.</p>
            </Caja>
          )}

          {(t.estado === "enviada" || t.estado === "cerrada") && (
            <Caja titulo="Seguimiento de 15 días con la empresa" I={AlarmClock}>
              <ul className="space-y-2">
                {SEGUIMIENTOS.map((s) => {
                  const hecho = t.seguimientos?.[s.id];
                  return (
                    <li key={s.id} className="flex flex-wrap items-center gap-2 rounded-2xl bg-[var(--c-hundido)] p-3 text-sm">
                      {hecho ? <CheckCircle2 className="size-4 text-[var(--c-ok)]" /> : <Circle className="size-4 text-[var(--c-tenue)]" />}
                      <span className="min-w-0 flex-1 font-semibold">{s.t}{hecho ? <span className="ml-1 text-xs font-normal text-[var(--c-suave)]">· {haceDesde(hecho)}</span> : null}</span>
                      {t.contacto_whatsapp && <a href={waLink(t.contacto_whatsapp, msjSeg[s.id]!)} target="_blank" rel="noreferrer" onClick={() => { if (!hecho) void onGuardar({ seguimientos: { ...(t.seguimientos ?? {}), [s.id]: new Date().toISOString() } }, `Te escribimos para el seguimiento: ${s.t.split(": ")[1] ?? s.t}`, true); }} className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#25D366] text-white px-2.5 text-xs font-bold"><MessageCircle className="size-3" /> WhatsApp</a>}
                      {!t.contacto_whatsapp && !hecho && <button type="button" onClick={() => void onGuardar({ seguimientos: { ...(t.seguimientos ?? {}), [s.id]: new Date().toISOString() } }, `Seguimiento hecho: ${s.t}.`)} className="h-8 rounded-lg bg-[var(--c-card2)] px-2.5 text-xs font-bold">Marcar hecho</button>}
                    </li>
                  );
                })}
              </ul>
            </Caja>
          )}

          <Caja titulo={`Guion de llamada de ${ag.nombre}`} I={PhoneCall}>
            <p className="text-xs text-[var(--c-suave)]">Para la llamada de 3 minutos con cada persona que dijo que sí. Anota lo que responda en «Candidatos».</p>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm">{guion.map((g) => <li key={g}>{g}</li>)}</ol>
          </Caja>

          <Caja titulo="Bitácora" I={NotebookPen}>
            <div className="flex gap-2">
              <input className="h-10 flex-1 rounded-xl border border-[var(--c-borde)] bg-[var(--c-hundido)] px-3 text-sm outline-none focus:border-[var(--c-acento)]" value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Nota interna del pedido (la empresa no la ve)" maxLength={300} onKeyDown={(e) => { if (e.key === "Enter" && nota.trim()) { void onGuardar({}, nota.trim()); setNota(""); } }} />
              <button type="button" disabled={!nota.trim()} onClick={() => { void onGuardar({}, nota.trim()); setNota(""); }} className="h-10 rounded-xl bg-[var(--c-inv)] px-4 text-sm font-bold text-[var(--c-inv-t)] disabled:opacity-40">Anotar</button>
            </div>
            <ul className="mt-3 space-y-2">
              {[...(t.bitacora ?? [])].reverse().slice(0, 20).map((b, i) => (
                <li key={`${b.at}-${i}`} className="text-sm"><span className="font-semibold">{b.quien ?? "Equipo"}</span> <span className="text-xs text-[var(--c-tenue)]">· {haceDesde(b.at)}{b.publico ? " · la ve la empresa" : " · interna"}</span><p className="text-[var(--c-suave)]">{b.texto}</p></li>
              ))}
              {!(t.bitacora ?? []).length && <li className="text-sm text-[var(--c-tenue)]">Sin notas todavía.</li>}
            </ul>
          </Caja>
        </div>
      ) : (
        <div className="mt-4 rounded-3xl bg-background p-4 text-foreground">
          <DetalleTerna t={t} banco={banco} invs={invs} onVolver={onCerrar} onCambio={onCambio} />
        </div>
      )}
    </div>
  );
}

/**
 * De dónde salen los candidatos de este pedido: el banco que ya encaja, los que se inscribieron después del pedido
 * y un «llamado» listo para redes (Instagram, canal de WhatsApp, Telegram) con su enlace medible.
 * Es la lógica de Enlace: cuando el banco está flaco para un puesto, la demanda llena el banco.
 */
function Fuentes({ t, banco, invs, ag, onVer }: { t: Terna; banco: Persona[]; invs: Invitacion[]; ag: Agente; onVer: () => void }) {
  if (t.estado === "descartada") return null;
  const ya = new Set(invs.map((i) => i.banco_id));
  const libres = banco.filter((p) => p.estado === "activo" && !ya.has(p.id)).map((p) => ({ p, a: ajuste(p, t).puntos }));
  const encajan = libres.filter((x) => x.a >= 45).length;
  const nuevos = libres.filter((x) => x.a >= 45 && new Date(x.p.created_at).getTime() > new Date(t.created_at).getTime()).length;
  const porLlamado = banco.filter((p) => p.origen === origenLlamado(t.id)).length;
  const falta = Math.max(0, t.cantidad * 2 - invs.filter((i) => i.invitado_at).length);
  const flaco = encajan < falta;
  const texto = `📢 ${t.empresa && !t.confidencial ? `${t.empresa} busca` : "Empresa busca"} ${t.puesto} en ${t.provincia}${t.salario ? ` · ${t.salario}` : ""}.\n\n¿Te interesa o conoces a alguien? Inscríbete gratis en el Banco de Talento de Enlace Laboral y te contactamos con esta oportunidad:\n${enlaceLlamado(t.id)}\n\nNunca cobramos por un empleo. #EmpleoRD #VacantesRD`;
  return (
    <Caja titulo="De dónde salen los candidatos" I={Users}>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Mini v={encajan} t="del banco encajan" /><Mini v={nuevos} t="nuevos desde el pedido" /><Mini v={porLlamado} t="llegaron por el llamado" />
      </div>
      {encajan > 0 && <button type="button" onClick={onVer} className="mt-3 text-sm font-bold text-[var(--c-acento)] hover:underline">Ver sugeridos e invitar →</button>}
      <div className={`mt-4 rounded-2xl p-4 ${flaco ? "bg-[var(--c-amar-bg)]" : "bg-[var(--c-hundido)]"}`}>
        <p className="text-sm font-bold">{flaco ? `${ag.nombre}: el banco está flaco para este puesto. Lancemos un llamado.` : `${ag.nombre}: si quieres más opciones, lanza un llamado.`}</p>
        <p className="mt-1 text-xs text-[var(--c-suave)]">Publícalo en Instagram, el canal de WhatsApp y Telegram. Cada persona que se inscriba por ese enlace aparece aquí y en sugeridos.</p>
        <pre className="mt-3 max-h-40 overflow-auto whitespace-pre-wrap rounded-xl bg-[var(--c-card)] p-3 font-sans text-xs">{texto}</pre>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => { void navigator.clipboard?.writeText(texto); toast.success("Llamado copiado. Pégalo en tus redes."); }} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[var(--c-inv)] px-3 text-xs font-bold text-[var(--c-inv-t)]"><ClipboardList className="size-3.5" /> Copiar llamado</button>
          <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#25D366] px-3 text-xs font-bold text-white"><MessageCircle className="size-3.5" /> Compartir por WhatsApp</a>
        </div>
      </div>
    </Caja>
  );
}

/** Empresas 360: cada empresa con su historia en Talento Listo (pedidos, entregados, contrataciones, calificación). */
function Empresas360({ ternas, invs, onAbrir }: { ternas: Terna[]; invs: Invitacion[]; onAbrir: (id: string) => void }) {
  const grupos = new Map<string, Terna[]>();
  for (const t of ternas) {
    const k = (t.contacto_correo || t.contacto_whatsapp || t.empresa).toLowerCase();
    grupos.set(k, [...(grupos.get(k) ?? []), t]);
  }
  const filas = [...grupos.values()].map((ts) => {
    const ids = new Set(ts.map((t) => t.id));
    const mias = invs.filter((i) => ids.has(i.terna_id));
    const cal = ts.filter((t) => t.calificacion).map((t) => t.calificacion!);
    return { ts, empresa: ts[0]!.empresa, entregados: mias.filter((i) => i.en_terna).length, contratados: mias.filter((i) => i.resultado === "contratado").length, cal: cal.length ? cal.reduce((a, b) => a + b, 0) / cal.length : null, ultimo: ts[0]! };
  }).sort((a, b) => b.ultimo.created_at.localeCompare(a.ultimo.created_at));
  if (!filas.length) return null;
  return (
    <section>
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-[var(--c-acento)]">Clientes</p>
      <h2 className="mt-1 text-2xl font-extrabold">Empresas 360</h2>
      <div className="mt-4 overflow-x-auto rounded-3xl border border-[var(--c-borde)] bg-[var(--c-card)]">
        <table className="w-full min-w-[640px] text-sm">
          <thead><tr className="text-left text-xs text-[var(--c-tenue)]"><th className="p-3">Empresa</th><th className="p-3">Pedidos</th><th className="p-3">Candidatos entregados</th><th className="p-3">Contratados</th><th className="p-3">Calificación</th><th className="p-3">Último</th></tr></thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.ultimo.id} className="border-t border-[var(--c-borde)] hover:bg-[var(--c-card2)]">
                <td className="p-3"><button type="button" onClick={() => onAbrir(f.ultimo.id)} className="text-left font-bold hover:underline">{f.empresa}</button>{f.ts.length > 1 && <span className="ml-2 rounded-full bg-[var(--c-card2)] px-2 py-0.5 text-[11px] font-bold">cliente recurrente</span>}</td>
                <td className="p-3">{f.ts.length}</td>
                <td className="p-3">{f.entregados}</td>
                <td className="p-3 font-bold text-[var(--c-ok)]">{f.contratados}</td>
                <td className="p-3 text-[var(--c-amar)]">{f.cal ? `${"★".repeat(Math.round(f.cal))} ${f.cal.toFixed(1)}` : "—"}</td>
                <td className="p-3 text-[var(--c-suave)]">{f.ultimo.puesto} · {haceDesde(f.ultimo.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/**
 * Banco clasificado: cada perfil activo queda asignado a su agente (por área), marcado como operativo o profesional
 * y medido por qué tan completo está. Se compara con lo que piden los pedidos abiertos para saber dónde faltan perfiles.
 */
/** Plan mensual: cuando pasan 4 semanas de la entrega, el agente propone renovar el pedido con un toque. */
function RenovarMensual({ t, ag, onCambio }: { t: Terna; ag: Agente; onCambio: () => void }) {
  const [ocupado, setOcupado] = useState(false);
  const dias = t.enviada_at ? Math.floor((Date.now() - new Date(t.enviada_at).getTime()) / 864e5) : 0;
  const toca = dias >= 28 && !t.seguimientos?.["renovar"];
  if (t.seguimientos?.["renovar"]) return <p className="rounded-2xl bg-[var(--c-hundido)] p-3 text-sm"><RefreshCw className="mr-1.5 inline size-4 text-[#16a34a]" /> Plan mensual renovado el {new Date(t.seguimientos["renovar"]).toLocaleDateString("es-DO", { day: "numeric", month: "short" })}: el pedido del nuevo mes está en el tablero.</p>;
  const renovar = async () => {
    setOcupado(true);
    const { data, error } = await supabase.rpc("terna_repetir" as never, { p_token: t.token, p_cantidad: t.cantidad } as never);
    setOcupado(false);
    if (error || !data) return void toast.error("No se pudo renovar.");
    await supabase.from("ternas" as never).update({ seguimientos: { ...(t.seguimientos ?? {}), renovar: new Date().toISOString() }, updated_at: new Date().toISOString() } as never).eq("id", t.id);
    toast.success(`Pedido del nuevo mes creado. ${ag.nombre} ya lo tiene.`);
    onCambio();
  };
  return (
    <div className={`rounded-3xl border-2 p-4 ${toca ? "border-[#16a34a] bg-[var(--c-card2)]" : "border-[var(--c-borde)]"}`}>
      <p className="flex items-center gap-2 font-extrabold"><RefreshCw className="size-5 text-[#16a34a]" /> Plan mensual · {dias} días desde la entrega</p>
      <p className="mt-1 text-sm text-[var(--c-suave)]">{toca ? `Ya toca el pedido del nuevo mes. Escríbele a ${t.contacto_nombre.split(" ")[0]} para confirmar si sigue igual y renuévalo.` : `El pedido del próximo mes toca en ${28 - dias} días.`}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={ocupado} onClick={() => void renovar()} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#16a34a] px-4 text-sm font-bold text-white disabled:opacity-50">{ocupado ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Renovar: {t.cantidad} candidatos</button>
        {t.contacto_whatsapp && <a href={waLink(t.contacto_whatsapp, `Hola, ${t.contacto_nombre.split(" ")[0]}. ${ag.nombre} de Enlace Laboral por aquí. Ya toca el pedido de este mes de ${t.puesto}: ¿le preparamos otra vez ${t.cantidad} candidatos con las mismas condiciones o cambia algo?\n\n${firma(ag)}`)} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#25D366] px-4 text-sm font-bold text-white"><MessageCircle className="size-4" /> Confirmar con la empresa</a>}
      </div>
    </div>
  );
}

function BancoClasificado({ banco, ternas }: { banco: Persona[]; ternas: Terna[] }) {
  const [ver, setVer] = useState<string>("");
  const filas = AGENTES.map((ag) => {
    const suyos = banco.filter((p) => agenteDePerfil(p).id === ag.id);
    const abiertos = ternas.filter((t) => (t.estado === "nueva" || t.estado === "armando") && (t.agente ?? asignarAgente(t.area, t.tipo).id) === ag.id);
    const necesita = abiertos.reduce((a, t) => a + t.cantidad * 2, 0);
    const prom = suyos.length ? Math.round(suyos.reduce((a, p) => a + completitud(p).pct, 0) / suyos.length) : 0;
    return { ag, suyos, abiertos, necesita, vivos: suyos.filter((p) => vigente(p.ultimo_si)).length, prof: suyos.filter((p) => tipoDePerfil(p.nivel) === "profesional").length, prom };
  });
  const incompletos = banco.map((p) => ({ p, c: completitud(p) })).filter((x) => x.c.pct < 75).sort((a, b) => a.c.pct - b.c.pct);
  const lista = ver ? incompletos.filter((x) => agenteDePerfil(x.p).id === ver) : incompletos;
  return (
    <section className="mt-6 rounded-3xl border border-[var(--c-borde)] bg-[var(--c-card)] p-5">
      <p className="flex items-center gap-2 font-extrabold"><Users className="size-5 text-[var(--c-acento)]" /> Banco clasificado por agente</p>
      <p className="mt-1 text-sm text-[var(--c-suave)]">Cada persona que se inscribe queda asignada sola al agente de su área, como operativa o profesional, con una medida de qué tan completo está su perfil. Así, cuando entra un pedido, el agente ya sabe a quién proponer.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {filas.map(({ ag, suyos, abiertos, necesita, vivos, prof, prom }) => {
          const falta = Math.max(0, necesita - suyos.length);
          return (
            <button key={ag.id} type="button" onClick={() => setVer(ver === ag.id ? "" : ag.id)} className={`rounded-2xl border p-4 text-left transition ${ver === ag.id ? "border-[var(--c-acento)] bg-[var(--c-card2)]" : "border-[var(--c-borde)] hover:border-[var(--c-acento)]"}`}>
              <div className="flex items-center gap-2"><Avatar ag={ag} chico /><span className="min-w-0"><b className="block text-sm">{ag.nombre}</b><span className="block truncate text-[11px] text-[var(--c-suave)]">{ag.sector}</span></span></div>
              <p className="mt-3 font-display text-3xl font-extrabold tabular-nums">{suyos.length}<span className="ml-1 text-xs font-semibold text-[var(--c-suave)]">perfiles</span></p>
              <p className="text-[11px] text-[var(--c-suave)]">{vivos} confirmados en 30 días · {suyos.length - prof} operativos · {prof} profesionales</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--c-hundido)]"><div className="h-full rounded-full" style={{ width: `${prom}%`, background: ag.de }} /></div>
              <p className="mt-1 text-[11px] text-[var(--c-suave)]">Perfiles completos al {prom} %</p>
              {abiertos.length > 0 && (
                <p className={`mt-2 rounded-lg px-2 py-1 text-[11px] font-bold ${falta ? "bg-[var(--c-urg-bg)] text-[var(--c-urg)]" : "bg-[var(--c-hundido)] text-[var(--c-ok)]"}`}>
                  {abiertos.length} pedido{abiertos.length > 1 ? "s" : ""} abierto{abiertos.length > 1 ? "s" : ""} · {falta ? `faltan ~${falta} perfiles: lanza un llamado` : "hay gente suficiente"}
                </p>
              )}
            </button>
          );
        })}
      </div>
      {lista.length > 0 && (
        <>
          <p className="mt-5 text-xs font-bold uppercase tracking-widest text-[var(--c-suave)]">Pedir que completen su perfil ({lista.length}){ver && ` · ${agentePorId(ver)?.nombre}`}</p>
          <ul className="mt-2 grid max-h-80 gap-1.5 overflow-auto pr-1 md:grid-cols-2">
            {lista.slice(0, 60).map(({ p, c }) => {
              const ag = agenteDePerfil(p);
              const msj = `${ag.saludo(p.nombre.split(" ")[0]!)} Te escribe ${ag.nombre}, ${ag.rol.toLowerCase()} virtual del equipo de reclutadores de Enlace Laboral. Para recomendarte a las empresas correctas, completa tu perfil del Banco de Talento (te toma 1 minuto): ${c.faltan.map((k) => FALTAN_LABEL[k]).join(", ")}.\n\nTu enlace privado: https://enlacelaboralrd.com/banco-de-talento?t=${p.token}\n\n${firma(ag)}`;
              return (
                <li key={p.id} className="flex items-center gap-2 rounded-xl bg-[var(--c-hundido)] px-3 py-2 text-sm">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--c-card2)] text-[11px] font-extrabold">{c.pct}%</span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{p.nombre} <span className="font-normal text-[var(--c-tenue)]">· {p.puesto}</span></span><span className="block truncate text-[11px] text-[var(--c-suave)]">Falta: {c.faltan.map((k) => FALTAN_LABEL[k]).join(", ")}</span></span>
                  {p.whatsapp && <a href={waLink(p.whatsapp, msj)} target="_blank" rel="noreferrer" className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-[#25D366] px-2.5 text-xs font-bold text-white"><MessageCircle className="size-3" /> Pedir</a>}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

function BancoVivo({ banco, onCambio }: { banco: Persona[]; onCambio: (id: string, iso: string) => void }) {
  const porConfirmar = banco.filter((p) => !vigente(p.ultimo_si) && (!p.sigues_preguntado_at || dias(p.sigues_preguntado_at) > 7));
  const vivos = banco.filter((p) => vigente(p.ultimo_si)).length;
  const pct = banco.length ? Math.round((vivos / banco.length) * 100) : 0;
  return (
    <div className="rounded-3xl border border-[var(--c-borde)] bg-[var(--c-card)] p-5">
      <p className="flex items-center gap-2 font-extrabold"><ShieldCheck className="size-5 text-[var(--c-ok)]" /> Banco vivo</p>
      <div className="mt-4 flex items-center gap-4">
        <div className="relative size-20 shrink-0 rounded-full" style={{ background: `conic-gradient(#86efac ${pct * 3.6}deg, var(--c-card2) 0)` }}>
          <div className="absolute inset-2 grid place-items-center rounded-full bg-[var(--c-cajon)] text-lg font-extrabold">{pct}%</div>
        </div>
        <p className="text-sm text-[var(--c-suave)]"><b className="text-[var(--c-texto)]">{vivos}</b> de {banco.length} activos confirmaron en 30 días. Eso es lo que prometemos a las empresas: gente que sigue buscando.</p>
      </div>
      {porConfirmar.length > 0 && (
        <>
          <p className="mt-4 text-xs font-bold uppercase tracking-widest text-[var(--c-suave)]">Preguntar «¿sigues buscando?» ({porConfirmar.length})</p>
          <ul className="mt-2 max-h-72 space-y-1.5 overflow-auto pr-1">
            {porConfirmar.slice(0, 40).map((p) => (
              <li key={p.id} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate">{p.nombre} <span className="text-[var(--c-tenue)]">· {p.puesto}</span></span>
                {p.whatsapp && <a href={waLink(p.whatsapp, msjSigues(p))} target="_blank" rel="noreferrer" onClick={() => { const iso = new Date().toISOString(); void supabase.from("banco_elegibles" as never).update({ sigues_preguntado_at: iso } as never).eq("id", p.id); onCambio(p.id, iso); }} className="inline-flex h-7 items-center rounded-lg bg-[#25D366] text-white px-2 text-xs font-bold"><MessageCircle className="size-3" /></a>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Avatar del agente: una esfera con su color, su inicial y un anillo que late cuando está trabajando. No imita a ninguna persona real. */
function Avatar({ ag, activo, chico, grande }: { ag: Agente; activo?: boolean; chico?: boolean; grande?: boolean }) {
  const tam = chico ? "size-8 text-xs" : grande ? "size-16 text-2xl" : "size-12 text-lg";
  return (
    <span className={`relative grid shrink-0 place-items-center rounded-full font-extrabold text-white ${tam}`} style={{ background: `radial-gradient(circle at 30% 25%, ${ag.acento}, ${ag.de} 45%, ${ag.a})`, boxShadow: `0 0 24px -6px ${ag.de}` }} title={`${ag.nombre} · ${ag.rol}`}>
      {activo && <span className="absolute inset-0 animate-ping rounded-full opacity-30" style={{ background: ag.de }} aria-hidden="true" />}
      <span className="relative">{ag.nombre[0]}</span>
      {!chico && <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-[#050f22] ring-2 ring-[#050f22]"><Bot className="size-3" style={{ color: ag.acento }} /></span>}
    </span>
  );
}

function Cifra({ t, v, I, nota }: { t: string; v: React.ReactNode; I: typeof Flame; nota?: string }) {
  return (
    <div className="rounded-3xl border border-[var(--c-borde)] bg-gradient-to-br from-[var(--c-card2)] to-[var(--c-card)] p-4">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--c-suave)]"><I className="size-3.5 text-[var(--c-acento)]" /> {t}</p>
      <p className="mt-2 font-display text-3xl font-extrabold tabular-nums">{v}</p>
      {nota && <p className="mt-0.5 text-[11px] text-[var(--c-tenue)]">{nota}</p>}
    </div>
  );
}
const Mini = ({ v, t }: { v: React.ReactNode; t: string }) => <div className="rounded-xl bg-[var(--c-hundido)] py-2"><p className="text-lg font-extrabold leading-none">{v}</p><p className="mt-1 text-[10px] text-[var(--c-suave)]">{t}</p></div>;
const Caja = ({ titulo, I, children }: { titulo: string; I: typeof Flame; children: React.ReactNode }) => (
  <section className="rounded-3xl border border-[var(--c-borde)] bg-[var(--c-card)] p-5"><p className="mb-3 flex items-center gap-2 font-extrabold"><I className="size-4 text-[var(--c-acento)]" /> {titulo}</p>{children}</section>
);

function Cajon({ children, onCerrar }: { children: React.ReactNode; onCerrar: () => void }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); };
    window.addEventListener("keydown", f); document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", f); document.body.style.overflow = ""; };
  }, [onCerrar]);
  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <button type="button" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCerrar} aria-label="Cerrar" />
      <div className="tl-cajon relative h-full w-full max-w-3xl overflow-y-auto border-l border-[var(--c-borde)] bg-[var(--c-cajon)] p-4 text-[var(--c-texto)] shadow-2xl sm:p-6">{children}</div>
    </div>
  );
}

const TEMAS = {
  oscuro: {
    fondo: "radial-gradient(1200px 600px at 85% -10%, rgb(167 139 250 / .18), transparent 60%), radial-gradient(900px 500px at -10% 30%, rgb(29 111 242 / .18), transparent 60%), #050f22",
    vars: {
      "--c-texto": "#ffffff", "--c-suave": "rgb(255 255 255 / .65)", "--c-tenue": "rgb(255 255 255 / .45)", "--c-card": "rgb(255 255 255 / .04)", "--c-card2": "rgb(255 255 255 / .08)",
      "--c-borde": "rgb(255 255 255 / .1)", "--c-borde2": "rgb(255 255 255 / .3)", "--c-hundido": "rgb(0 0 0 / .22)", "--c-tarjeta": "#0b1d3d", "--c-cajon": "#071330",
      "--c-barra": "rgb(5 15 34 / .8)", "--c-acento": "#c4b5fd", "--c-urg": "#fca5a5", "--c-urg-bg": "#7f1d1d", "--c-ok": "#86efac", "--c-amar": "#ffd84d",
      "--c-amar-bg": "rgb(255 216 77 / .15)", "--c-inv": "#ffffff", "--c-inv-t": "#050f22",
    },
  },
  claro: {
    fondo: "radial-gradient(1200px 600px at 85% -10%, rgb(167 139 250 / .16), transparent 60%), radial-gradient(900px 500px at -10% 30%, rgb(29 111 242 / .08), transparent 60%), #f7f6fb",
    vars: {
      "--c-texto": "#0f172a", "--c-suave": "#475569", "--c-tenue": "#64748b", "--c-card": "#ffffff", "--c-card2": "#f5f3ff",
      "--c-borde": "#e6e3ef", "--c-borde2": "#c4b5fd", "--c-hundido": "#f4f2f9", "--c-tarjeta": "#ffffff", "--c-cajon": "#fbfaff",
      "--c-barra": "rgb(255 255 255 / .85)", "--c-acento": "#6d28d9", "--c-urg": "#b91c1c", "--c-urg-bg": "#fee2e2", "--c-ok": "#16a34a", "--c-amar": "#a16207",
      "--c-amar-bg": "#fef3c7", "--c-inv": "#0f172a", "--c-inv-t": "#ffffff",
    },
  },
} as const;
export type Tema = keyof typeof TEMAS;
const leerTema = (): Tema => { try { return localStorage.getItem("centro-tema") === "oscuro" ? "oscuro" : "claro"; } catch { return "claro"; } };

function Fondo({ children, tema = "claro" }: { children: React.ReactNode; tema?: Tema }) {
  const t = TEMAS[tema];
  return (
    <div className={`centro-${tema} min-h-screen text-[var(--c-texto)]`} style={{ ...t.vars, background: t.fondo } as React.CSSProperties}>
      {children}
    </div>
  );
}
