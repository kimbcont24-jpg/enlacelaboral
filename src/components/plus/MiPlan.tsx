import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowUpRight, Check, FileText, Loader2, Mail, MessageCircle, PartyPopper, Pause, Play, Plus, Send } from "lucide-react";
import { toast } from "sonner";

import "./plus.css";
import { Busco } from "@/components/plus/Pedido";
import { Anillo, BotonCopiar, copiar, empresaVisible } from "@/components/plus/Piezas";
import { FotoAgente } from "@/components/site/FotoAgente";
import { leerContacto } from "@/components/site/ContactoDirecto";
import { asignarAgente } from "@/lib/agentes";
import { areaPorTitulo } from "@/lib/clasificacion";
import { venceTexto, yaVencio } from "@/lib/claridad";
import { leerCV, type CV } from "@/lib/cv";
import { ponerVersion } from "@/lib/cv-versiones";
import { rangoSugerido } from "@/lib/negociar";
import { cvAlcanza, errorPlus, guardarLlave, irAPlus, rd, rpcPlus, tomarLlave, type EstadoVacante, type MiPlan as TPlan, type VacantePlus } from "@/lib/plus";
import { adaptarCV, detalle, limpiarPrefs, loQuePiden, seleccionar, type Elegida } from "@/lib/plus-motor";
import { cvSeguro } from "@/lib/plus-cv";
import { acercaDeLinkedIn, kitRecomendacion, mensajesPara, planSemanas, preguntasPara, titularesLinkedIn } from "@/lib/plus-textos";
import { useReferenciaSalario } from "@/lib/radar-salarial";
import { fetchVacante, useVacantes, type Vacante } from "@/lib/vacantes";

const dia = (d: string | null) => (d ? new Date(d).toLocaleDateString("es-DO", { day: "numeric", month: "long", timeZone: "America/Santo_Domingo" }) : "");
const caja = "rounded-3xl border border-[#e4dcfa] bg-white p-5 sm:p-7";
const VISTAS = [["vacantes", "Mis vacantes"], ["kit", "Kit de recomendación"], ["semanas", "Mis cuatro semanas"], ["ajustes", "Ajustes"]] as const;
type Vista = (typeof VISTAS)[number][0];

export function MiPlan({ ver }: { ver?: string }) {
  const [t, setT] = useState(""), [d, setD] = useState<TPlan | null | undefined>(undefined);
  const traer = useCallback(async (k: string) => { try { setD(k ? await rpcPlus<TPlan | null>("plus_mi_plan", { p_token: k }) : null); } catch { setD(null); } }, []);
  useEffect(() => { const k = tomarLlave(); setT(k); void traer(k); }, [traer]);
  // Recién activado: la primera selección tarda unos minutos. Se revisa sola mientras la página está abierta.
  const esperando = !!d && d.estado === "activo" && d.entrega === 0;
  // La selección suele estar lista en segundos: se mira seguido el primer minuto y después con calma.
  useEffect(() => { if (!esperando || !t) return; let n = 0; const i = window.setInterval(() => { n++; if (document.visibilityState === "visible" && (n < 6 || n % 4 === 0)) void traer(t); }, 12_000); return () => window.clearInterval(i); }, [esperando, t, traer]);
  return <div className="pl pl-claro min-h-[70vh] !bg-[#f6f2ff]">{d === undefined ? <Loader2 className="mx-auto block size-7 animate-spin py-24 text-[#5b2fc7]" aria-label="Cargando" style={{ boxSizing: "content-box" }} /> : d === null ? <Entrar /> : <Dentro d={d} t={t} setD={setD} ver={ver} salir={() => { guardarLlave(""); setT(""); setD(null); }} />}</div>;
}

function Entrar() {
  const [c, setC] = useState(""), [listo, setListo] = useState(false);
  async function enviar(e: FormEvent) { e.preventDefault(); try { await rpcPlus("plus_pedir_acceso", { p_correo: c }); setListo(true); } catch (x) { toast.error(errorPlus(x)); } }
  return <div className="mx-auto max-w-lg px-4 py-16"><div className={caja}><h1 className="text-3xl font-extrabold leading-tight">Entra a tu plan</h1>{listo ? <p role="status" className="mt-3 leading-relaxed text-[#443a66]">Si ese correo tiene un plan, en unos minutos te llega el enlace para entrar.</p> : <form onSubmit={(e) => void enviar(e)}><p className="mt-2 leading-relaxed text-[#443a66]">Se entra con el enlace personal que te enviamos. Si no lo encuentras, te lo mandamos otra vez.</p><label className="mt-5 block text-sm font-extrabold">Tu correo<input required type="email" autoComplete="email" value={c} onChange={(e) => setC(e.target.value)} className="pl-campo mt-1.5 font-normal" /></label><button className="pl-btn pl-btn-m mt-4 w-full">Enviarme el enlace</button><a href={irAPlus()} className="mt-5 block text-center font-bold text-[#5b2fc7] underline underline-offset-4">Todavía no tengo un plan</a></form>}</div></div>;
}

export function Dentro({ d, t, setD, ver, salir }: { d: TPlan; t: string; setD: (x: TPlan | null) => void; ver?: string; salir: () => void }) {
  const [vista, setVista] = useState<Vista>(() => (VISTAS.some(([k]) => k === ver) ? (ver as Vista) : "vacantes"));
  const cv = useMemo(() => cvSeguro(d.cv), [d.cv]), prefs = useMemo(() => limpiarPrefs(d.prefs), [d.prefs]);
  const { jobs } = useVacantes(), ag = asignarAgente(areaPorTitulo(prefs.puestos[0] ?? cv.puesto), "profesional");
  const cerca = useMemo(() => (jobs.length ? seleccionar(cv, prefs, jobs, { max: 1 }).todas : []), [cv, prefs, jobs]);
  const piden = useMemo(() => loQuePiden(cv, cerca), [cv, cerca]);
  const enviadas = d.vacantes.filter((v) => v.enviada_at).length, nombre = cv.nombre.trim().split(/\s+/)[0] ?? "";
  const guardar = async (cambios: Record<string, unknown>, ok?: string) => { try { setD(await rpcPlus<TPlan>("plus_guardar", { p_token: t, p_cambios: cambios })); if (ok) toast.success(ok); return true; } catch (e) { toast.error(errorPlus(e)); return false; } };
  const accion = async (a: string, ok: string) => { try { const x = await rpcPlus<TPlan & { borrado?: boolean }>("plus_accion", { p_token: t, p_accion: a }); if (x.borrado) { toast.success(ok); salir(); return; } setD(x); toast.success(ok); } catch (e) { toast.error(errorPlus(e)); } };
  const activo = d.estado === "activo";
  return (
    <div className="mx-auto max-w-[80rem] px-4 py-8 sm:px-6 md:py-12">
      <div className="flex flex-wrap items-center gap-5 rounded-[28px] bg-[#1c1140] p-5 text-white sm:p-7">
        <FotoAgente ag={ag} px={76} />
        <div className="min-w-0 flex-1 basis-64"><h1 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">{ver === "gracias" ? `Pago recibido${nombre ? `, ${nombre}` : ""}` : `Hola${nombre ? `, ${nombre}` : ""}`}</h1><p className="mt-1.5 leading-relaxed text-white/85">{d.estado === "pausado" ? "Tu plan está en pausa. Tus días no corren." : activo ? d.entrega === 0 ? `${ag.nombre}, tu reclutador${ag.ella ? "a" : ""} virtual, está armando tu primera selección. Aparece aquí en unos minutos.` : d.proxima ? `${ag.nombre} te prepara la próxima selección para el ${dia(d.proxima)}.` : "Ya recibiste tu selección. Tu kit sigue abierto." : d.estado === "vencido" ? "Tu plan terminó. Tus vacantes y tus mensajes siguen aquí." : "Falta confirmar tu pago."}</p></div>
        <div className="flex gap-7"><Dato n={d.vacantes.length} t="elegidas" /><Dato n={enviadas} t="enviadas" /><Dato n={d.vacantes.filter((v) => v.estado === "entrevista" || v.estado === "contratado").length} t="entrevistas" /></div>
      </div>
      {d.provisional && activo && <p className="mt-4 rounded-2xl bg-[#fff6d6] px-5 py-3.5 leading-relaxed">Entraste mientras confirmamos tu transferencia. Si no la encontramos antes del {new Date(d.vence!).toLocaleString("es-DO", { weekday: "long", hour: "numeric", minute: "2-digit", timeZone: "America/Santo_Domingo" })}, el acceso se detiene y te escribimos.</p>}
      {(d.estado === "vencido" || d.estado === "espera") && <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5"><p className="font-bold">{d.estado === "vencido" ? "¿Sigues buscando? Agrega más días y mañana mismo tienes vacantes nuevas." : "Cuando confirmemos tu pago, tu selección se arma sola."}</p>{d.estado === "vencido" && <a href={irAPlus("plan=mes")} className="pl-btn pl-btn-m">Agregar días</a>}</div>}
      <div className="-mx-4 mt-6 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="tablist" aria-label="Secciones de tu plan">{VISTAS.map(([k, n]) => <button key={k} type="button" role="tab" aria-selected={vista === k} onClick={() => setVista(k)} className="pl-tab">{n}</button>)}</div>
      <div key={vista} className="pl-cambia mt-4">
        {vista === "vacantes" && <Vacantes d={d} cv={cv} t={t} setD={setD} jobs={jobs} abrir={ver} />}
        {vista === "kit" && <Kit cv={cv} piden={piden} />}
        {vista === "semanas" && <Semanas cv={cv} piden={piden} tareas={d.tareas ?? {}} guardar={(x) => void guardar({ tareas: x })} />}
        {vista === "ajustes" && <Ajustes d={d} cv={cv} guardar={guardar} accion={accion} salir={salir} />}
      </div>
    </div>
  );
}
const Dato = ({ n, t }: { n: number; t: string }) => <div><p className="font-display text-3xl font-extrabold tabular-nums">{n}</p><p className="text-sm text-white/75">{t}</p></div>;

// ───────── Vacantes ─────────

const ESTADOS: Record<EstadoVacante, string> = { nueva: "Sin enviar", enviada: "Enviada", seguimiento: "Con seguimiento", entrevista: "Te llamaron", contratado: "Te contrataron", no_va: "No te interesó" };
/** Cinco días hábiles después de enviarla. */
const tocaSeguir = (v: VacantePlus, ahora = Date.now()) => v.estado === "enviada" && !!v.enviada_at && ahora - new Date(v.enviada_at).getTime() > 7 * 864e5 - 36e5;

function Vacantes({ d, cv, t, setD, jobs, abrir }: { d: TPlan; cv: CV; t: string; setD: (x: TPlan | null) => void; jobs: Vacante[]; abrir?: string }) {
  const [sueltas, setSueltas] = useState<Record<string, Vacante | null>>({}), [id, setId] = useState<string | null>(abrir && d.vacantes.some((v) => v.id === abrir) ? abrir : null), [filtro, setFiltro] = useState<"todas" | "pendientes" | "enviadas">("todas");
  const mapa = useMemo(() => new Map(jobs.map((j) => [j.id, j])), [jobs]), panel = useRef<HTMLDivElement>(null);
  // Las que ya salieron de la lista (cerraron) se piden una por una para que sus mensajes sigan disponibles.
  useEffect(() => { if (!jobs.length) return; const faltan = d.vacantes.filter((v) => !mapa.has(v.id) && !(v.id in sueltas)).slice(0, 30); if (!faltan.length) return; let vivo = true; void Promise.all(faltan.map(async (v) => [v.id, await fetchVacante(v.id).catch(() => null)] as const)).then((l) => { if (vivo) setSueltas((x) => ({ ...x, ...Object.fromEntries(l) })); }); return () => { vivo = false; }; }, [d.vacantes, mapa, sueltas, jobs.length]);
  const de = (v: VacantePlus) => mapa.get(v.id) ?? sueltas[v.id] ?? null;
  const lista = d.vacantes.filter((v) => filtro === "todas" || (filtro === "enviadas" ? !!v.enviada_at : v.estado === "nueva"));
  const actual = d.vacantes.find((v) => v.id === id) ?? null, primera = lista.find((v) => v.estado !== "no_va") ?? lista[0] ?? null, enPantalla = actual ?? primera, job = enPantalla ? de(enPantalla) : null;
  const marcar = async (v: VacantePlus, estado: EstadoVacante) => {
    const antes = d; setD({ ...d, vacantes: d.vacantes.map((x) => (x.id === v.id ? { ...x, estado, enviada_at: estado === "nueva" ? null : estado === "no_va" ? x.enviada_at : (x.enviada_at ?? new Date().toISOString()) } : x)) });
    try { await rpcPlus("plus_marcar", { p_token: t, p_vacante: v.id, p_estado: estado }); } catch (e) { setD(antes); toast.error(errorPlus(e)); }
  };
  if (!d.vacantes.length) return <div className={`${caja} text-center`}><Loader2 className={`mx-auto size-8 text-[#5b2fc7] ${d.estado === "activo" ? "animate-spin" : "hidden"}`} aria-hidden="true" /><p className="mt-3 text-xl font-extrabold">{d.estado === "activo" ? "Estamos revisando las vacantes de hoy con tu CV" : "Aquí verás tus vacantes"}</p><p className="mx-auto mt-1.5 max-w-lg leading-relaxed text-[#443a66]">{d.estado === "activo" ? "Puedes cerrar esta página. Te escribimos cuando estén listas. Mientras tanto, tu kit de recomendación ya está abierto." : "Cuando tu plan esté activo, llegan solas."}</p></div>;
  let entrega = -1;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[23rem_1fr]">
      <div className={`${actual ? "max-lg:hidden" : ""} min-w-0`}>
        <div className="mb-3 flex gap-1.5" role="group" aria-label="Filtrar">{([["todas", "Todas"], ["pendientes", "Sin enviar"], ["enviadas", "Enviadas"]] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={filtro === k} onClick={() => setFiltro(k)} className="pl-chip">{n}</button>)}</div>
        <ul className="pl-lista">{lista.map((v) => { const j = de(v), nueva = v.entrega !== entrega; entrega = v.entrega; return (
          <li key={v.id}>{nueva && <p className="mb-2 mt-3 text-sm font-extrabold text-[#625a7d] first:mt-0">{v.entrega === d.entrega ? "Tu selección más reciente" : `Selección del ${dia(v.creado)}`}</p>}
            <button type="button" onClick={() => { setId(v.id); if (window.innerWidth < 1024) requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "start" })); }} aria-pressed={enPantalla?.id === v.id} className={`pl-ficha ${enPantalla?.id === v.id ? "is-activa" : ""} ${v.estado === "no_va" ? "opacity-60" : ""}`}><span className="flex items-center gap-3"><Anillo pct={v.pct} px={48} /><span className="min-w-0 flex-1"><span className="block truncate font-extrabold">{j?.titulo ?? "Vacante cerrada"}</span><span className="block truncate text-sm text-[#625a7d]">{j ? `${empresaVisible(j)} · ${j.provincia}` : "Ya no está publicada"}</span><span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold ${tocaSeguir(v) ? "bg-[#ffd84d]" : v.estado === "nueva" ? "bg-[#f1ecff] text-[#4c22b0]" : v.estado === "entrevista" || v.estado === "contratado" ? "bg-[#dff5e8] text-[#0b5f34]" : "bg-[#eeebf6] text-[#443a66]"}`}>{tocaSeguir(v) ? "Toca dar seguimiento" : ESTADOS[v.estado]}</span></span></span></button></li>); })}</ul>
        {!lista.length && <p className={`${caja} text-[#443a66]`}>No hay ninguna aquí todavía.</p>}
      </div>
      <div ref={panel} className={`${actual ? "" : "max-lg:hidden"} min-w-0 scroll-mt-20`}>
        <button type="button" onClick={() => setId(null)} className="pl-btn-claro mb-3 lg:hidden"><ArrowLeft className="size-4" aria-hidden="true" /> Todas mis vacantes</button>
        {enPantalla && (job ? <Una key={enPantalla.id} v={enPantalla} job={job} cv={cv} prefs={d.prefs} marcar={(e) => void marcar(enPantalla, e)} /> : <div className={caja}>{enPantalla.id in sueltas ? "Esta vacante ya no está publicada." : <Loader2 className="size-6 animate-spin" aria-label="Cargando" />}</div>)}
      </div>
    </div>
  );
}

function Una({ v, job, cv, prefs, marcar }: { v: VacantePlus; job: Vacante; cv: CV; prefs: unknown; marcar: (e: EstadoVacante) => void }) {
  const x: Elegida = useMemo(() => ({ ...detalle(cv, limpiarPrefs(prefs), job), pct: v.pct, porque: v.porque }), [cv, prefs, job, v]);
  const c = useMemo(() => leerContacto(job.aplicar), [job.aplicar]), m = useMemo(() => mensajesPara(x, cv, c.asunto ? { asuntoPedido: c.asunto } : {}), [x, cv, c.asunto]);
  const ref = useReferenciaSalario(job, true), rango = ref ? rangoSugerido(ref.resumen) : null, pre = useMemo(() => preguntasPara(x, cv, rango), [x, cv, rango?.desde, rango?.hasta]); // eslint-disable-line react-hooks/exhaustive-deps
  const cerro = yaVencio(job), seguir = tocaSeguir(v);
  return (
    <article className="grid gap-4">
      <div className={caja}>
        <div className="flex flex-wrap items-start gap-4"><Anillo pct={x.pct} px={68} /><div className="min-w-0 flex-1 basis-52"><h2 className="text-2xl font-extrabold leading-tight">{job.titulo}</h2><p className="mt-0.5 text-[#443a66]">{empresaVisible(job)} · {job.provincia}{job.salarioMin > 0 ? ` · ${job.salario}` : ""}</p><p className={`mt-1 text-sm font-bold ${cerro ? "text-[#b42318]" : "text-[#625a7d]"}`}>{venceTexto(job)}</p></div><a href={`/vacantes/${job.id}`} target="_blank" rel="noreferrer" className="pl-btn-claro">Ver el aviso <ArrowUpRight className="size-4" aria-hidden="true" /></a></div>
        <div className="mt-5 grid gap-5 border-t border-[#ece5ff] pt-5 md:grid-cols-2"><div><h3 className="font-extrabold">Por qué te la elegimos</h3><ul className="mt-2 space-y-2">{x.porque.map((p) => <li key={p} className="flex gap-2.5 text-[15px] leading-relaxed"><Check className="mt-1 size-4 shrink-0 text-[#5b2fc7]" aria-hidden="true" /> {p}</li>)}</ul></div>
          {(x.faltan.length > 0 || x.confirma.length > 0) && <div><h3 className="font-extrabold">Antes de enviar</h3><ul className="mt-2 space-y-2 text-[15px] leading-relaxed text-[#443a66]">{x.faltan.slice(0, 3).map((f) => <li key={f}>Piden «{f}» y tu CV no lo dice. Si lo tienes, agrégalo.</li>)}{x.confirma.slice(0, 2).map((f) => <li key={f}>Confirma que puedes con esto: «{f}».</li>)}</ul></div>}</div>
      </div>
      {seguir && <div className="rounded-3xl bg-[#ffd84d] p-5 sm:p-7"><h3 className="text-xl font-extrabold">Toca dar seguimiento</h3><p className="mt-1 text-[15px]">La enviaste el {dia(v.enviada_at)}. Un solo mensaje, corto. Si no responden, sigue con la próxima.</p><p className="pl-carta mt-3 rounded-2xl bg-white p-4">{m.seguimiento}</p><div className="mt-3 flex flex-wrap gap-2"><BotonCopiar texto={m.seguimiento} /><button type="button" onClick={() => marcar("seguimiento")} className="pl-btn-claro"><Check className="size-4" aria-hidden="true" /> Ya lo hice</button></div></div>}
      <Mensaje m={m} c={c} titulo={job.titulo} enlace={`/vacantes/${job.id}`} />
      <CvPara x={x} cv={cv} />
      <div className={caja}><h3 className="text-xl font-extrabold">Lo que te van a preguntar</h3><div className="mt-2">{pre.map((q) => <details key={q.id} className="pl-faq last:border-0"><summary>{q.p}<Plus className="size-5" aria-hidden="true" /></summary><div className="space-y-2 pb-5 text-[15.5px] leading-relaxed text-[#443a66]"><p><strong className="text-[#1c1140]">Qué quieren saber:</strong> {q.buscan}</p><p><strong className="text-[#1c1140]">Cómo responder:</strong> {q.como}</p>{q.tuya && <p className="rounded-xl bg-[#f6f2ff] p-3.5"><strong className="text-[#1c1140]">En tu caso:</strong> {q.tuya}</p>}</div></details>)}</div></div>
      {(v.estado === "entrevista" || v.estado === "contratado") && <div className={caja}><h3 className="text-xl font-extrabold">El mensaje de gracias</h3><p className="mt-1 text-[15px] text-[#443a66]">Envíalo el mismo día. Completa lo que está entre corchetes.</p><p className="pl-carta mt-3 rounded-2xl bg-[#f6f2ff] p-4">{m.gracias}</p><div className="mt-3"><BotonCopiar texto={m.gracias} /></div></div>}
      <div className={`${caja} flex flex-wrap items-center justify-between gap-4`}><p className="font-extrabold">¿Cómo va esta?</p><div className="flex flex-wrap gap-2" role="group" aria-label="Estado de esta vacante">{([["enviada", "Ya la envié"], ["entrevista", "Me llamaron"], ["contratado", "Me contrataron"], ["no_va", "No me interesa"]] as const).map(([k, n]) => { const on = v.estado === k || (k === "enviada" && v.estado === "seguimiento"); return <button key={k} type="button" aria-pressed={on} onClick={() => marcar(on ? "nueva" : k)} className="pl-chip">{on && <Check className="size-4" aria-hidden="true" />}{n}</button>; })}</div></div>
    </article>
  );
}

function Mensaje({ m, c, titulo, enlace }: { m: ReturnType<typeof mensajesPara>; c: ReturnType<typeof leerContacto>; titulo: string; enlace: string }) {
  const [tipo, setTipo] = useState(m.mejor), [textos, setTextos] = useState({ correo: m.correo, whatsapp: m.whatsapp, linkedin: m.linkedin });
  useEffect(() => { setTipo(m.mejor); setTextos({ correo: m.correo, whatsapp: m.whatsapp, linkedin: m.linkedin }); }, [m]);
  const texto = textos[tipo], correo = c.correos[0], tel = c.telefonos[0]?.replace(/\D/g, ""), id = `msj-${titulo.length}-${tipo}`;
  const href = tipo === "correo" && correo ? `mailto:${correo}?subject=${encodeURIComponent(m.asunto)}&body=${encodeURIComponent(texto)}` : tipo === "whatsapp" && tel ? `https://wa.me/${tel.length === 10 ? `1${tel}` : tel}?text=${encodeURIComponent(texto)}` : "";
  return (
    <div className={caja}><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-xl font-extrabold">El mensaje para enviarla</h3><div className="flex gap-1.5" role="group" aria-label="Por dónde lo envías">{([["correo", "Correo"], ["whatsapp", "WhatsApp"], ["linkedin", "LinkedIn"]] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={tipo === k} onClick={() => setTipo(k)} className="pl-chip">{n}</button>)}</div></div>
      {tipo === "correo" && <p className="mt-4 text-[15px] text-[#443a66]">Asunto: <strong className="text-[#1c1140]">{m.asunto}</strong>{correo ? <> · Para: <strong className="break-all text-[#1c1140]">{correo}</strong></> : ""}</p>}
      <label htmlFor={id} className="sr-only">Mensaje</label><textarea id={id} value={texto} onChange={(e) => setTextos((x) => ({ ...x, [tipo]: e.target.value }))} rows={Math.min(16, Math.max(5, texto.split("\n").length + Math.ceil(texto.length / 95)))} className="pl-campo mt-3 leading-relaxed" />
      <div className="mt-3 flex flex-wrap items-center gap-2.5">{href ? <a href={href} target={tipo === "whatsapp" ? "_blank" : undefined} rel="noreferrer" className="pl-btn pl-btn-m">{tipo === "correo" ? <><Mail className="size-4" aria-hidden="true" /> Abrir en mi correo</> : <><MessageCircle className="size-4" aria-hidden="true" /> Abrir WhatsApp</>}</a> : <a href={c.url || enlace} target="_blank" rel="noreferrer" className="pl-btn pl-btn-m"><Send className="size-4" aria-hidden="true" /> {c.url ? "Ir a donde se aplica" : "Ver cómo aplicar"}</a>}<BotonCopiar texto={tipo === "correo" ? `Asunto: ${m.asunto}\n\n${texto}` : texto}>Copiar mensaje</BotonCopiar></div>
      <p className="mt-3 text-sm leading-relaxed text-[#625a7d]">{tipo === "correo" ? "Adjunta tu CV en PDF antes de enviarlo. " : tipo === "linkedin" ? "Cabe en la nota de una invitación de LinkedIn (300 letras). " : ""}Léelo y cámbiale lo que quieras, que suene a ti.</p></div>
  );
}

function CvPara({ x, cv }: { x: Elegida; cv: CV }) {
  const a = useMemo(() => adaptarCV(cv, x), [cv, x]);
  // Se guarda como una versión aparte: «Mi CV» queda intacto y se cambia de una a otra dentro de la página del CV.
  const abrir = () => { ponerVersion(`Para ${x.job.titulo}`, a.cv); window.location.href = "/cv"; };
  return <div className={caja}><h3 className="text-xl font-extrabold">Tu CV para este puesto</h3>{a.cambios.length ? <><ul className="mt-3 space-y-2">{a.cambios.map((t) => <li key={t} className="flex gap-2.5 text-[15px] leading-relaxed"><Check className="mt-1 size-4 shrink-0 text-[#5b2fc7]" aria-hidden="true" /> {t}</li>)}</ul><p className="mt-3 text-sm leading-relaxed text-[#625a7d]">Se abre como una versión aparte y tu CV de siempre queda igual. No agregamos nada que no hayas escrito.</p></> : <p className="mt-2 leading-relaxed text-[#443a66]">Tu CV ya está en el orden que conviene para este puesto. Descárgalo como está.</p>}<button type="button" onClick={abrir} className="pl-btn-claro mt-4"><FileText className="size-4" aria-hidden="true" /> Abrirlo en Mi CV y descargarlo</button></div>;
}

// ───────── Kit ─────────

function Bloque({ t, d, texto, alto = 0 }: { t: string; d: string; texto: string; alto?: number }) {
  const [v, setV] = useState(texto);
  useEffect(() => setV(texto), [texto]);
  return <div className="border-t border-[#ece5ff] py-6 first:border-0 first:pt-0 last:pb-0"><h3 className="text-lg font-extrabold">{t}</h3><p className="mt-0.5 max-w-[62ch] text-[15px] leading-relaxed text-[#443a66]">{d}</p><textarea aria-label={t} value={v} onChange={(e) => setV(e.target.value)} rows={alto || Math.min(18, Math.max(3, v.split("\n").length + Math.ceil(v.length / 110)))} className="pl-campo mt-3 leading-relaxed" /><div className="mt-2.5"><BotonCopiar texto={v} /></div></div>;
}
function Kit({ cv, piden }: { cv: CV; piden: ReturnType<typeof loQuePiden> }) {
  const exps = cv.experiencia.filter((e) => e.puesto.trim()), [i, setI] = useState(0), k = useMemo(() => kitRecomendacion(cv, i), [cv, i]), tit = useMemo(() => titularesLinkedIn(cv, piden), [cv, piden]), acerca = useMemo(() => acercaDeLinkedIn(cv), [cv]);
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
      <div className={caja}><h2 className="text-2xl font-extrabold">Carta y referencias</h2>{exps.length > 1 && <label className="mt-3 block text-sm font-extrabold">¿De qué trabajo?<select value={i} onChange={(e) => setI(Number(e.target.value))} className="pl-campo mt-1.5 font-normal">{exps.map((e, n) => <option key={n} value={n}>{e.puesto}{e.empresa ? ` · ${e.empresa}` : ""}</option>)}</select></label>}
        <div className="mt-6"><Bloque t="Pídele la carta" d="Envíalo por WhatsApp a quien fue tu jefe o supervisor." texto={k.pedirCarta} /><Bloque t="El borrador de la carta" d="Se lo mandas para que lo corrija y lo firme. La firma es de esa persona, no la firmes tú. Lo que está entre corchetes lo completa quien la escribe." texto={k.carta} /><Bloque t="Pide permiso para poner una referencia" d="Nunca pongas a alguien sin avisarle." texto={k.pedirReferencia} /><Bloque t="Avísale antes de que la llamen" d="Cuando la empresa te pida las referencias, manda este mensaje primero." texto={k.avisoReferencia} /><Bloque t="Tu hoja de referencias" d="Tenla lista y entrégala solo cuando te la pidan. No va dentro del CV." texto={k.hoja} /></div></div>
      <div className="grid gap-5">
        {piden.length > 0 && <div className={caja}><h2 className="text-2xl font-extrabold">Lo que más piden para tu perfil</h2><p className="mt-1 text-[15px] leading-relaxed text-[#443a66]">En las {piden[0]!.de} vacantes de hoy que más se parecen a tu CV.</p><ul className="mt-4 space-y-3">{piden.map((s) => <li key={s.nombre}><p className="flex justify-between gap-3 text-[15px]"><span className="font-bold">{s.nombre}</span><span className={`shrink-0 font-bold ${s.tienes ? "text-[#0b5f34]" : "text-[#9a3b00]"}`}>{s.tienes ? "Está en tu CV" : "No lo dice tu CV"}</span></p><span className="mt-1 block h-2 overflow-hidden rounded-full bg-[#f1ecff]"><span className={`block h-full rounded-full ${s.tienes ? "bg-[#5b2fc7]" : "bg-[#ffb72b]"}`} style={{ width: `${Math.max(6, (s.n / s.de) * 100)}%` }} /></span></li>)}</ul><p className="mt-4 text-sm leading-relaxed text-[#625a7d]">Si sabes algo de lo que falta, agrégalo hoy en <a href="/cv" className="font-bold text-[#5b2fc7] underline underline-offset-4">Mi CV</a>. Si no, INFOTEP tiene cursos gratis.</p></div>}
        <div className={caja}><h2 className="text-2xl font-extrabold">LinkedIn</h2><p className="mt-1 text-[15px] leading-relaxed text-[#443a66]">Tu titular. Elige uno y pégalo en tu perfil.</p><ul className="mt-3 space-y-2">{tit.map((x) => <li key={x}><button type="button" onClick={() => void copiar(x, "Titular copiado")} className="w-full rounded-2xl border border-[#e4dcfa] px-4 py-3 text-left text-[15px] font-semibold leading-snug hover:border-[#5b2fc7]">{x}</button></li>)}</ul><div className="mt-6"><Bloque t="Tu «Acerca de»" d="Cámbiale lo que no dirías así." texto={acerca} /><Bloque t="Pide una recomendación" d="Para alguien que trabajó contigo." texto={k.pedirLinkedIn} /><Bloque t="Si te pide que la escribas tú" d="Mándale este borrador. Que lo cambie antes de publicarlo." texto={k.muestraLinkedIn} /></div></div>
      </div>
    </div>
  );
}

// ───────── Cuatro semanas ─────────

function Semanas({ cv, piden, tareas, guardar }: { cv: CV; piden: ReturnType<typeof loQuePiden>; tareas: Record<string, boolean>; guardar: (x: Record<string, boolean>) => void }) {
  const plan = useMemo(() => planSemanas(cv, piden), [cv, piden]), [h, setH] = useState(tareas), todas = plan.flatMap((s) => s.tareas), van = todas.filter((x) => h[x.id]).length;
  const tocar = (id: string) => { const n = { ...h, [id]: !h[id] }; setH(n); guardar(n); };
  return (
    <div className={caja}><div className="flex flex-wrap items-end justify-between gap-3"><h2 className="text-2xl font-extrabold">Tus cuatro semanas</h2><p className="font-bold text-[#5b2fc7]">{van} de {todas.length} hechas</p></div>
      <ol className="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-2">{plan.map((s) => <li key={s.semana}><h3 className="border-b-2 border-[#1c1140] pb-2 text-lg font-extrabold leading-snug">{s.semana}</h3><ul className="divide-y divide-[#ece5ff]">{s.tareas.map((x) => <li key={x.id} className="flex gap-3 py-3.5"><input id={`pl-${x.id}`} type="checkbox" checked={!!h[x.id]} onChange={() => tocar(x.id)} className="mt-1 size-5 shrink-0 accent-[#5b2fc7]" /><div><label htmlFor={`pl-${x.id}`} className={`cursor-pointer font-bold leading-snug ${h[x.id] ? "text-[#625a7d] line-through" : ""}`}>{x.t}</label><p className="mt-0.5 text-[15px] leading-relaxed text-[#443a66]">{x.d}{x.to && <> <a href={x.to} className="whitespace-nowrap font-bold text-[#5b2fc7] underline underline-offset-4">Abrir</a></>}</p></div></li>)}</ul></li>)}</ol></div>
  );
}

// ───────── Ajustes ─────────

function Ajustes({ d, cv, guardar, accion, salir }: { d: TPlan; cv: CV; guardar: (c: Record<string, unknown>, ok?: string) => Promise<boolean>; accion: (a: string, ok: string) => Promise<void>; salir: () => void }) {
  const [p, setP] = useState(() => limpiarPrefs(d.prefs)), [ocupado, setOcupado] = useState(false), [aqui, setAqui] = useState<CV | null>(null);
  useEffect(() => { const c = leerCV(); setAqui(cvAlcanza(c) && JSON.stringify(cvSeguro(c)) !== JSON.stringify(cv) ? c : null); }, [cv]);
  const enPlazo = !!d.garantia_hasta && new Date(d.garantia_hasta).getTime() + 864e5 > Date.now();
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1.35fr_1fr]">
      <form className={caja} onSubmit={(e) => { e.preventDefault(); setOcupado(true); void guardar({ prefs: p }, "Guardado. Tu próxima selección lo toma en cuenta.").finally(() => setOcupado(false)); }}><h2 className="mb-5 text-2xl font-extrabold">Lo que buscas</h2><Busco prefs={p} cambiar={(x) => setP((y) => ({ ...y, ...x }))} /><button disabled={ocupado || !p.puestos.length} className="pl-btn pl-btn-m mt-7">{ocupado ? "Guardando…" : "Guardar cambios"}</button></form>
      <div className="grid gap-5">
        <div className={caja}><h2 className="text-xl font-extrabold">Tu CV</h2><p className="mt-1.5 text-[15px] leading-relaxed text-[#443a66]">{aqui ? "El CV de este equipo es distinto al que usamos para elegir tus vacantes." : "Usamos el CV que enviaste con tu pedido. Si lo cambias en Mi CV, vuelve aquí para actualizarlo."}</p><div className="mt-3 flex flex-wrap gap-2">{aqui && <button type="button" onClick={() => void guardar({ cv: aqui }, "Listo. Ya usamos tu CV nuevo.")} className="pl-btn pl-btn-m">Usar el de este equipo</button>}<a href="/cv" className="pl-btn-claro">Abrir Mi CV</a></div></div>
        <div className={caja}><h2 className="text-xl font-extrabold">Tu plan</h2><dl className="mt-3 divide-y divide-[#ece5ff] text-[15px]">{([["Plan", d.plan_nombre ?? "Sin confirmar"], ["Termina", d.vence ? dia(d.vence) : "—"], ...d.pedidos.filter((x) => x.estado === "pagado").slice(0, 3).map((x) => [`Recibo ${x.codigo}`, `${x.precio ? rd(x.precio) : "Con código"} · ${dia(x.pagado_at)}`] as [string, string])] as [string, string][]).map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2.5"><dt className="text-[#625a7d]">{k}</dt><dd className="text-right font-bold">{v}</dd></div>)}</dl>
          <div className="mt-4 flex flex-wrap gap-2">{d.estado === "activo" && !d.provisional && <button type="button" onClick={() => void accion("pausar", "En pausa. Tus días no corren.")} className="pl-btn-claro"><Pause className="size-4" aria-hidden="true" /> Pausar</button>}{d.estado === "pausado" && <button type="button" onClick={() => void accion("reanudar", "Listo, seguimos buscando.")} className="pl-btn pl-btn-m"><Play className="size-4" aria-hidden="true" /> Reanudar</button>}<a href={irAPlus("plan=mes")} className="pl-btn-claro">Agregar días</a></div>
          {d.empleo_at ? <p className="mt-5 rounded-2xl bg-[#dff5e8] p-4 leading-relaxed text-[#0b5f34]"><strong>¡Qué buena noticia!</strong> Si quieres contarlo para animar a otras personas, <a href="/consegui-empleo" className="font-bold underline underline-offset-4">hazlo aquí</a>.</p> : <button type="button" onClick={() => void accion("empleo", "¡Felicidades! Pausamos tu plan.")} className="pl-btn mt-5 w-full"><PartyPopper className="size-4" aria-hidden="true" /> Conseguí empleo</button>}</div>
        <div className={caja}><h2 className="text-xl font-extrabold">Tu dinero y tus datos</h2><div className="mt-3 grid gap-2.5 text-[15px] leading-relaxed text-[#443a66]">
          {d.devolver_at ? <p className="rounded-2xl bg-[#fff6d6] p-4">Recibimos tu solicitud de devolución. Te escribimos al terminarla.</p> : enPlazo ? <p>Puedes pedir tu dinero de vuelta hasta el {dia(d.garantia_hasta)}. <button type="button" onClick={() => { if (window.confirm("¿Pedir la devolución? Al hacerla se termina tu plan.")) void accion("devolver", "Recibimos tu solicitud."); }} className="font-bold text-[#5b2fc7] underline underline-offset-4">Pedir devolución</button></p> : null}
          <p>{d.baja_correos ? "No te enviamos correos. Tus vacantes siguen llegando a esta página. " : "Te escribimos cuando hay una selección nueva. "}<button type="button" onClick={() => void accion(d.baja_correos ? "alta" : "baja", d.baja_correos ? "Volverás a recibirlos." : "Listo, sin correos.")} className="font-bold text-[#5b2fc7] underline underline-offset-4">{d.baja_correos ? "Volver a recibir correos" : "Dejar de recibir correos"}</button></p>
          <p><button type="button" onClick={() => { if (window.confirm("Se borran tu CV, tus vacantes y tus mensajes de Plus. Pierdes los días que te queden. ¿Borrar todo?")) void accion("borrar", "Borramos tus datos."); }} className="font-bold text-[#b42318] underline underline-offset-4">Borrar mis datos</button></p></div></div>
        <button type="button" onClick={salir} className="justify-self-start font-bold text-[#625a7d] underline underline-offset-4">Salir en este equipo</button>
      </div>
    </div>
  );
}
