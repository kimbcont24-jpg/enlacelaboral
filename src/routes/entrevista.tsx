import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import {
  ArrowRight, Check, ChevronDown, Copy, ExternalLink, HandCoins, ListChecks, MessageCircleQuestion, Mic, Radar, Scale, Search, ShieldCheck, Sparkles, TriangleAlert, Users, Wind, X, XCircle,
} from "lucide-react";

import { Entrevista } from "@/components/cv/Entrevista";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { brutoParaNeto } from "@/lib/calculos";
import { iniciarFx } from "@/lib/fx-pagina";
import { ROLES, rolDe, type Rol } from "@/lib/cv-ayuda";
import { CONSEJOS_DIA, GENERALES, POR_ROL, type Pregunta } from "@/lib/entrevista";
import { DERECHOS, FORMATOS, HISTORIA, PARA_ELLOS, PLANES, REVISADO } from "@/lib/entrevista-preparar";
import { contarEntrevista } from "@/lib/entrevista-uso";
import { ANTES_DE_ACEPTAR, SITUACIONES, rangoSugerido } from "@/lib/negociar";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { PLUS_ACTIVO } from "@/lib/plus-flag";
import { MIN_CALCULO, MIN_RANGO, fetchObservaciones, filtrar, pesos, resumir } from "@/lib/radar-salarial";
import { SITIO } from "@/lib/vacantes";

/** Ayuda de pago: apagada. Se ve con ?vista=1 o cuando se enciendan PLUS_ACTIVO o PAGOS_ACTIVOS. */
const EnEntrevista = lazy(() => import("@/components/plus/EnEntrevista"));

type Search = { q?: string; rol?: string; empresa?: string; vista?: string };
const str = (v: unknown, max = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

export const Route = createFileRoute("/entrevista")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    q: str(s["q"]),
    // Solo se revisa la forma aquí (un rol que no exista se ignora en la página) para no cargar la lista de roles en todo el sitio.
    rol: typeof s["rol"] === "string" && /^[a-z0-9-]{1,40}$/.test(s["rol"]) ? s["rol"] : undefined,
    empresa: str(s["empresa"], 100),
    vista: String(s["vista"] ?? "") === "1" ? "1" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Prepárate para tu entrevista de trabajo: preguntas, salario y nervios | Enlace Laboral" },
      { name: "description", content: "Preguntas de entrevista de trabajo en República Dominicana con respuestas de ejemplo, según tu puesto. Cuánto pedir de salario, cómo calmar los nervios y qué no te pueden exigir. Gratis." },
      { property: "og:title", content: "Prepárate para tu entrevista · Enlace Laboral" },
      { property: "og:description", content: "Qué te van a preguntar, cuánto pedir y cómo llegar con calma. Gratis, sin registro." },
      ...metaImagen(imagenPagina("entrevista"), "Prepárate para tu entrevista. Preguntas frecuentes y cómo hablar de salario."),
    ],
    links: [{ rel: "canonical", href: `${SITIO}/entrevista` }],
  }),
  component: CentroEntrevista,
});

const corto = (r: Rol) => r.nombre.split(" / ")[0]!;
type Css = CSSProperties & Record<`--${string}`, string | number>;

/** Una parte a la vista por vez. Todas quedan en la página (también para Google). */
const PARTES = [
  { id: "plan", t: "Tu plan", I: ListChecks },
  { id: "preguntas", t: "Preguntas", I: MessageCircleQuestion },
  { id: "formatos", t: "Tipos", I: Users },
  { id: "nervios", t: "Nervios", I: Wind },
  { id: "salario", t: "Salario", I: HandCoins },
  { id: "derechos", t: "Derechos", I: Scale },
] as const;
type Ir = (id: string) => void;
const VISIBLES = 7;

function CentroEntrevista() {
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/entrevista" });
  const [texto, setTexto] = useState(s.q ?? "");
  const [practicar, setPracticar] = useState(false);
  const [parte, setParte] = useState<string>("plan");
  const [todas, setTodas] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const zona = useRef<HTMLDivElement>(null);

  // El puesto escrito se guarda en la dirección (para compartir y para volver) con un pequeño retraso.
  useEffect(() => { setTexto(s.q ?? ""); }, [s.q]);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const q = texto.trim() || undefined;
      if (q !== s.q) void navigate({ search: (p) => ({ ...p, q, rol: undefined }), replace: true, resetScroll: false });
    }, 450);
    return () => window.clearTimeout(t);
  }, [texto, s.q, navigate]);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);

  const ir: Ir = (id) => { setParte(id); requestAnimationFrame(() => zona.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })); };
  // Un enlace con #salario (o cualquier parte) abre esa pestaña.
  useEffect(() => { const h = window.location.hash.slice(1); if (PARTES.some((p) => p.id === h)) ir(h); }, []);

  const rol = useMemo<Rol | null>(() => (s.rol ? ROLES.find((r) => r.id === s.rol) ?? null : s.q ? rolDe({ puesto: s.q, experiencia: [] }) : null), [s.rol, s.q]);
  // Conteo anónimo: qué se usa y para qué área. No sale nada de lo que la persona escribe.
  useEffect(() => { contarEntrevista("entro"); }, []);
  useEffect(() => { if (rol) contarEntrevista("puesto", rol.id); }, [rol]);
  const abrirPractica = () => { contarEntrevista("practico", rol?.id); setPracticar(true); };
  const conAyuda = PLUS_ACTIVO || PAGOS_ACTIVOS || s.vista === "1";
  const elegirRol = (r: Rol) => void navigate({ search: (p) => ({ ...p, q: undefined, rol: p.rol === r.id ? undefined : r.id }), replace: true, resetScroll: false });
  const n = PARTES.findIndex((p) => p.id === parte), sigue = PARTES[n + 1];
  const paneles: Record<string, ReactNode> = {
    plan: <Plan ir={ir} />,
    preguntas: <Preguntas rol={rol} ir={ir} />,
    formatos: <Formatos />,
    nervios: <Nervios />,
    salario: <Salario puesto={s.q ?? (rol ? corto(rol) : "")} />,
    derechos: <Derechos />,
  };

  return (
    <div ref={raiz} className="min-h-screen bg-background text-foreground">
      <Header />

      <section data-fx-depth className="relative overflow-hidden bg-[#0a2f5c] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="fx-blob absolute -right-32 -top-40 size-[34rem] rounded-full bg-[#1d6ff2]/35 blur-[110px]" />
          <div className="fx-blob absolute -bottom-52 left-[20%] size-[24rem] rounded-full bg-[#ffd84d]/15 blur-[110px] [animation-delay:-6s]" />
        </div>
        <div className="relative mx-auto grid max-w-6xl gap-8 px-5 pb-24 pt-10 sm:px-6 md:pt-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] lg:items-center">
          <div className="min-w-0">
            <h1 className="fx-up text-balance text-[2.5rem] font-extrabold leading-[1.04] tracking-tight sm:text-6xl">
              Llega a tu entrevista{" "}
              <span className="relative inline-block whitespace-nowrap text-[#ffd84d]">preparado.
                <svg aria-hidden="true" viewBox="0 0 300 20" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full sm:-bottom-3 sm:h-4"><path className="ent-trazo" d="M4 14 C 70 4, 150 4, 296 10" fill="none" stroke="#ffd84d" strokeWidth="5" strokeLinecap="round" /></svg>
              </span>
            </h1>
            {s.empresa && <p className="mt-5 text-lg text-white/80">Tu entrevista en <b className="text-white">{s.empresa}</b></p>}
            <div className="fx-up mt-9 max-w-xl [animation-delay:.12s]">
              <label className="flex h-14 items-center gap-3 rounded-2xl bg-white px-4 text-foreground shadow-[0_24px_50px_-20px_rgba(0,0,0,.6)] transition focus-within:ring-4 focus-within:ring-[#ffd84d]/60">
                <Search className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <span className="sr-only">Puesto de la entrevista</span>
                <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="¿Para qué puesto?" className="h-full w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground" autoComplete="off" enterKeyHint="done" />
                {texto && <button type="button" onClick={() => setTexto("")} aria-label="Borrar puesto" className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-muted"><X className="size-4" /></button>}
              </label>
              <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Tipo de puesto">
                {ROLES.map((r, i) => (todas || i < VISIBLES || rol?.id === r.id) && (
                  <button key={r.id} type="button" aria-pressed={rol?.id === r.id} onClick={() => elegirRol(r)} className={`min-h-10 rounded-full px-3.5 text-sm font-semibold ring-1 transition ${rol?.id === r.id ? "bg-[#ffd84d] text-[#0a2f5c] ring-[#ffd84d]" : "bg-white/10 text-white ring-white/20 hover:bg-white/20"} ${!todas && i > 3 && rol?.id !== r.id ? "max-sm:hidden" : ""}`}>{corto(r)}</button>
                ))}
                {!todas && <button type="button" onClick={() => setTodas(true)} className="min-h-10 rounded-full px-3.5 text-sm font-bold text-[#ffd84d] hover:underline">Más áreas</button>}
              </div>
              <button type="button" onClick={abrirPractica} className="fx-btn mt-7 inline-flex min-h-14 items-center gap-2 rounded-xl bg-[#ffd84d] px-7 text-lg font-extrabold text-[#0a2f5c] shadow-[0_12px_24px_-12px_rgba(255,216,77,.9)]"><Mic className="size-5" aria-hidden="true" /> Practicar ahora</button>
            </div>
          </div>
          <Escenario pregunta={(rol ? POR_ROL[rol.id]?.[0]?.p : undefined) ?? GENERALES[0]!.p} />
        </div>
      </section>

      {/* ---------- La herramienta: pestañas y un solo panel ---------- */}
      <main ref={zona} className="relative z-10 mx-auto -mt-12 max-w-6xl scroll-mt-24 px-4 pb-16 sm:px-6">
        <div className="overflow-hidden rounded-[1.75rem] border border-border bg-surface shadow-[0_40px_80px_-50px_rgba(10,47,92,.55)]">
          <Fichas id="parte" etiqueta="Partes de la preparación" valor={parte} onCambio={setParte} items={PARTES.map((p) => ({ id: p.id, t: p.t, I: p.I }))} principal />
          {PARTES.map((p) => (
            <section key={p.id} role="tabpanel" id={`parte-p-${p.id}`} aria-labelledby={`parte-t-${p.id}`} hidden={p.id !== parte} className="min-h-[26rem] p-5 sm:p-8 lg:p-10">{paneles[p.id]}</section>
          ))}
          <div className="flex items-center justify-between gap-3 border-t border-border bg-background/60 px-5 py-4 sm:px-8">
            <span className="text-sm font-semibold tabular-nums text-muted-foreground">{n + 1} de {PARTES.length}</span>
            {sigue
              ? <button type="button" onClick={() => ir(sigue.id)} className="fx-btn inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0a2f5c] px-5 font-bold text-white">{sigue.t} <ArrowRight className="size-4" aria-hidden="true" /></button>
              : <button type="button" onClick={abrirPractica} className="fx-btn inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#ffd84d] px-5 font-extrabold text-[#0a2f5c]"><Mic className="size-4" aria-hidden="true" /> Practicar</button>}
          </div>
        </div>

        {conAyuda && <div className="mt-8"><Suspense fallback={null}><EnEntrevista rol={rol?.id ?? ""} vista={s.vista === "1"} /></Suspense></div>}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-5 rounded-[1.75rem] bg-[#ffd84d] px-6 py-6 text-[#0a2f5c] sm:px-10">
          <h2 className="text-2xl font-extrabold tracking-tight">¿Aún sin entrevista?</h2>
          <div className="flex flex-wrap gap-3">
            <Link to="/vacantes" className="fx-btn inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0a2f5c] px-6 font-extrabold text-white">Ver vacantes <ArrowRight className="size-4" aria-hidden="true" /></Link>
            <Link to="/cv" className="fx-btn inline-flex min-h-12 items-center rounded-xl bg-white px-5 font-bold">Hacer mi CV</Link>
          </div>
        </div>
      </main>
      <Footer />
      {practicar && <Entrevista rol={rol} onCerrar={() => setPracticar(false)} />}
    </div>
  );
}

/* ---------- Pestañas (flechas del teclado incluidas) ---------- */
function Fichas({ id, etiqueta, items, valor, onCambio, principal }: { id: string; etiqueta: string; items: { id: string; t: string; I?: typeof Mic }[]; valor: string; onCambio: (id: string) => void; principal?: boolean }) {
  const caja = useRef<HTMLDivElement>(null);
  const tecla = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const k = (items.findIndex((x) => x.id === valor) + d + items.length) % items.length;
    onCambio(items[k]!.id);
    caja.current?.querySelectorAll<HTMLElement>('[role="tab"]')[k]?.focus();
  };
  return (
    <div ref={caja} role="tablist" aria-label={etiqueta} onKeyDown={tecla} className={principal ? "grid grid-cols-3 border-b border-border sm:grid-cols-6" : "flex flex-wrap gap-2"}>
      {items.map(({ id: x, t, I }) => {
        const on = x === valor;
        return (
          <button key={x} type="button" role="tab" id={`${id}-t-${x}`} aria-controls={`${id}-p-${x}`} aria-selected={on} tabIndex={on ? 0 : -1} onClick={() => onCambio(x)}
            className={principal
              ? `flex min-h-[4.75rem] flex-col items-center justify-center gap-1.5 px-2 text-sm font-bold transition sm:min-h-[5.5rem] sm:text-[15px] ${on ? "bg-[#0a2f5c] text-white" : "text-muted-foreground hover:bg-[#e8f0fe] hover:text-[#0a2f5c]"}`
              : `min-h-11 rounded-full px-4 text-[15px] font-bold transition ${on ? "bg-[#0a2f5c] text-white" : "bg-[#e8f0fe] text-[#0a2f5c] hover:bg-[#d6e5fd]"}`}>
            {I && <I className={`size-6 ${on ? "text-[#ffd84d]" : "text-[#1d6ff2]"}`} aria-hidden="true" />}{t}
          </button>
        );
      })}
    </div>
  );
}

const Titulo = ({ children }: { children: ReactNode }) => <h2 className="text-balance text-2xl font-extrabold tracking-tight md:text-3xl">{children}</h2>;

/* ---------- Tarjetas que flotan en la portada (solo pantalla grande) ---------- */
function Escenario({ pregunta }: { pregunta: string }) {
  const C = 2 * Math.PI * 22;
  return (
    <div aria-hidden="true" className="relative hidden h-[330px] select-none lg:block">
      <div className="fx-depth-back absolute inset-0 grid place-items-center">
        <svg viewBox="0 0 400 400" className="fx-orbit size-[360px] opacity-50"><circle cx="200" cy="200" r="190" fill="none" stroke="#8ec1ff" strokeOpacity=".45" strokeWidth="1.5" strokeDasharray="3 9" /><circle cx="200" cy="200" r="130" fill="none" stroke="#ffd84d" strokeOpacity=".25" strokeWidth="1.5" strokeDasharray="2 12" /></svg>
      </div>
      <div className="fx-depth-front absolute inset-0 grid place-items-center">
        <div className="fx-pop w-[330px] rounded-3xl bg-white p-6 text-[#0a2f5c] shadow-[0_40px_80px_-30px_rgba(0,0,0,.7)] [animation-delay:.35s,1.1s]">
          <div className="flex items-center justify-between">
            <Mic className="size-7 text-[#1d6ff2]" />
            <span className="relative grid size-14 place-items-center">
              <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90"><circle cx="28" cy="28" r="22" fill="none" stroke="#e8edf5" strokeWidth="5" /><circle className="fx-ring" cx="28" cy="28" r="22" fill="none" stroke="#1d6ff2" strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * .25} style={{ "--fx-c": C } as Css} /></svg>
              <span className="text-xs font-extrabold tabular-nums">1:30</span>
            </span>
          </div>
          <p className="mt-3 text-balance text-2xl font-extrabold leading-tight">{pregunta}</p>
        </div>
      </div>
    </div>
  );
}

/* ---------- Plan ---------- */
const GRACIAS = "Buenas tardes, [nombre]. Gracias por la entrevista de hoy para el puesto de [puesto]. Me interesó lo que me contó sobre [algo que te dijeron]. Quedo pendiente de los próximos pasos. Saludos, [tu nombre].";
function Plan({ ir }: { ir: Ir }) {
  const [k, setK] = useState("manana");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Titulo>¿Cuándo es?</Titulo>
        <Fichas id="plan" etiqueta="Cuándo es la entrevista" valor={k} onCambio={setK} items={PLANES} />
      </div>
      {PLANES.map((p) => (
        <ol key={p.id} role="tabpanel" id={`plan-p-${p.id}`} aria-labelledby={`plan-t-${p.id}`} hidden={p.id !== k} className="mt-6 grid gap-3 [&[hidden]]:hidden sm:grid-cols-2 lg:grid-cols-4">
          {p.pasos.map((x, i) => {
            const dentro = <><span className="text-3xl font-extrabold tabular-nums text-[#1d6ff2]">{i + 1}</span><span className="font-bold leading-snug sm:mt-auto">{x.t}</span>{x.a && <ArrowRight className="ml-auto size-5 shrink-0 text-[#1d6ff2] sm:absolute sm:right-4 sm:top-5" aria-hidden="true" />}</>;
            const caja = "relative flex w-full items-center gap-4 rounded-2xl p-4 text-left sm:h-32 sm:flex-col sm:items-start sm:gap-2 sm:p-5";
            return <li key={x.t}>{x.a ? <button type="button" onClick={() => ir(x.a!)} className={`${caja} bg-[#e8f0fe] transition hover:bg-[#d6e5fd]`}>{dentro}</button> : <div className={`${caja} bg-background`}>{dentro}</div>}</li>;
          })}
        </ol>
      ))}
      <ListaDelDia />
      <div className="mt-6"><Copiar texto={GRACIAS} etiqueta="Copiar mensaje de gracias para después" /></div>
    </>
  );
}

const LISTA = "enlace-entrevista-lista";
/* Lista del día que la persona puede ir marcando */
function ListaDelDia() {
  const [hechos, setHechos] = useState<Set<number>>(() => new Set());
  // Lo marcado se queda en este equipo por ese día, por si cierra la página.
  const hoy = () => new Date().toLocaleDateString("en-CA");
  useEffect(() => { try { const g = JSON.parse(localStorage.getItem(LISTA) ?? "null") as { dia?: string; m?: number[] } | null; if (g?.dia === hoy() && Array.isArray(g.m)) setHechos(new Set(g.m)); } catch { /* sin almacenamiento */ } }, []);
  const total = CONSEJOS_DIA.length;
  const marcar = (i: number) => {
    const n = new Set(hechos); if (n.has(i)) n.delete(i); else n.add(i);
    setHechos(n);
    try { localStorage.setItem(LISTA, JSON.stringify({ dia: hoy(), m: [...n] })); } catch { /* sin almacenamiento */ }
  };
  return (
    <div className="mt-8 border-t border-border pt-6">
      <div className="flex items-center justify-between gap-3"><h3 className="text-lg font-extrabold">Antes de salir</h3><p className="text-sm font-bold tabular-nums text-muted-foreground" aria-live="polite">{hechos.size === total ? "Todo listo" : `${hechos.size}/${total}`}</p></div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full origin-left rounded-full bg-[#0f7a43] transition-transform duration-500" style={{ transform: `scaleX(${hechos.size / total})` }} /></div>
      <ul className="mt-3 grid gap-x-4 sm:grid-cols-2 lg:grid-cols-4">
        {CONSEJOS_DIA.map((c, i) => { const ok = hechos.has(i); return (
          <li key={c}><button type="button" role="checkbox" aria-checked={ok} onClick={() => marcar(i)} className="flex min-h-11 w-full items-center gap-2.5 text-left text-[15px]">
            <span className={`grid size-5 shrink-0 place-items-center rounded-md border-2 transition ${ok ? "border-[#0f7a43] bg-[#0f7a43] text-white" : "border-[#b9c6d8]"}`}>{ok && <Check className="size-3.5" aria-hidden="true" />}</span>
            <span className={ok ? "text-muted-foreground line-through" : ""}>{c}</span>
          </button></li>
        ); })}
      </ul>
    </div>
  );
}

/* ---------- Preguntas ---------- */
const STAR = ["Qué pasó", "Qué te tocaba", "Qué hiciste", "Qué lograste"];
function Preguntas({ rol, ir }: { rol: Rol | null; ir: Ir }) {
  const mias = rol ? POR_ROL[rol.id] ?? [] : [];
  const [k, setK] = useState("generales");
  useEffect(() => { setK(rol ? "puesto" : "generales"); }, [rol]);
  const grupos = [...(rol ? [{ id: "puesto", t: corto(rol), l: mias }] : []), { id: "generales", t: "Las de siempre", l: GENERALES }, { id: "tuyas", t: "Pregunta tú", l: [] as Pregunta[] }];
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Titulo>Lo que te van a preguntar</Titulo>
        <Fichas id="preg" etiqueta="Grupo de preguntas" valor={k} onCambio={setK} items={grupos} />
      </div>
      <details className="group mt-6 rounded-2xl bg-[#ffd84d] text-[#0a2f5c]">
        <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 font-extrabold [&::-webkit-details-marker]:hidden">
          <Sparkles className="size-5 shrink-0" aria-hidden="true" /> Responde con una historia <span className="ml-auto inline-flex items-center gap-1 text-sm">Ver cómo <ChevronDown className="size-4 transition group-open:rotate-180" aria-hidden="true" /></span>
        </summary>
        <ol className="grid gap-2 px-5 pb-5 sm:grid-cols-2 lg:grid-cols-4">{STAR.map((t, i) => <li key={t} className="rounded-xl bg-white p-4"><p className="font-extrabold">{i + 1}. {t}</p><p className="mt-1 text-[15px] leading-snug text-[#3b4a63]">«{HISTORIA[i]}»</p></li>)}</ol>
      </details>
      {grupos.map((g) => (
        <div key={g.id} role="tabpanel" id={`preg-p-${g.id}`} aria-labelledby={`preg-t-${g.id}`} hidden={g.id !== k} className="mt-4">
          {g.id === "tuyas"
            ? <ul className="grid gap-3 lg:grid-cols-3">{PARA_ELLOS.map((x) => <li key={x} className="rounded-2xl bg-[#e8f0fe] p-5 text-lg font-bold leading-snug text-[#0a2f5c]">{x}</li>)}</ul>
            : <div className="grid items-start gap-x-8 lg:grid-cols-2">{enDos(g.l).map((l, c) => <ul key={c}>{l.map((q) => <PreguntaItem key={q.id} q={q} ir={ir} />)}</ul>)}</div>}
        </div>
      ))}
    </>
  );
}
/** Dos columnas independientes: al abrir una no queda un hueco al lado, y en el celular se mantiene el orden. */
const enDos = <T,>(l: T[]): T[][] => { const m = Math.ceil(l.length / 2); return [l.slice(0, m), l.slice(m)]; };

function Abrir({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  const [abierta, setAbierta] = useState(false);
  return (
    <li className="border-b border-border">
      <button type="button" aria-expanded={abierta} aria-controls={id} onClick={() => setAbierta((a) => !a)} className="flex min-h-[3.75rem] w-full items-center gap-4 py-3 text-left font-bold leading-snug hover:text-[#1557c4]">
        <span className="flex-1">{titulo}</span><ChevronDown className={`size-5 shrink-0 text-[#1d6ff2] transition ${abierta ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <div id={id} className="fx-acc" inert={!abierta}><div><div className="pb-5">{children}</div></div></div>
    </li>
  );
}
function PreguntaItem({ q, ir }: { q: Pregunta; ir: Ir }) {
  return (
    <Abrir id={`resp-${q.id}`} titulo={q.p}>
      <p className="leading-relaxed">{q.como}</p>
      {q.evita && <p className="mt-3 flex gap-2 text-[15px] leading-relaxed text-muted-foreground"><XCircle className="mt-1 size-4 shrink-0 text-[#c27803]" aria-hidden="true" /><span><b className="text-foreground">Evita:</b> {q.evita}</span></p>}
      {q.ejemplo && <details className="mt-3"><summary className="cursor-pointer py-1 text-[15px] font-bold text-primary">Ver ejemplo</summary><p className="mt-1 rounded-2xl bg-background p-4 leading-relaxed">«{q.ejemplo}»</p></details>}
      {q.tipo === "salario" && <button type="button" onClick={() => ir("salario")} className="mt-2 py-1 text-[15px] font-bold text-primary underline">Calcular mi rango</button>}
    </Abrir>
  );
}

/* ---------- Tipos de entrevista ---------- */
function Formatos() {
  const [k, setK] = useState(FORMATOS[0]!.id);
  return (
    <>
      <Titulo>¿Cómo será?</Titulo>
      <div className="mt-5"><Fichas id="form" etiqueta="Tipo de entrevista" valor={k} onCambio={setK} items={FORMATOS} /></div>
      {FORMATOS.map((f) => (
        <div key={f.id} role="tabpanel" id={`form-p-${f.id}`} aria-labelledby={`form-t-${f.id}`} hidden={f.id !== k} className="mt-6">
          <ul className="grid gap-3 sm:grid-cols-3">{f.haz.map((x) => <li key={x} className="flex items-center gap-3 rounded-2xl bg-background p-4 text-lg font-bold leading-snug sm:min-h-32 sm:flex-col sm:items-start sm:justify-between sm:p-5"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#dff5e8] text-[#0f7a43]"><Check className="size-5" aria-hidden="true" /></span>{x}</li>)}</ul>
          <p className="mt-4 flex items-center gap-2.5 font-semibold text-[#6b5000]"><TriangleAlert className="size-5 shrink-0" aria-hidden="true" />{f.ojo}</p>
        </div>
      ))}
    </>
  );
}

/* ---------- Nervios ---------- */
const FASES = [{ t: "Inhala", s: 4 }, { t: "Sostén", s: 4 }, { t: "Bota el aire", s: 6 }] as const;
const VUELTAS = 4;
const PENSAMIENTOS = [["Estoy nervioso", "Estoy entusiasmado"], ["Me voy a quedar en blanco", "Ya lo practiqué"], ["Me están examinando", "Es una conversación"]] as const;

function Nervios() {
  const [activo, setActivo] = useState(false);
  const [paso, setPaso] = useState(0);
  useEffect(() => {
    if (!activo) return;
    if (paso >= FASES.length * VUELTAS) { setActivo(false); return; }
    const t = window.setTimeout(() => setPaso((p) => p + 1), FASES[paso % FASES.length]!.s * 1000);
    return () => window.clearTimeout(t);
  }, [activo, paso]);
  const fase = FASES[paso % FASES.length]!, terminado = !activo && paso >= FASES.length * VUELTAS, grande = activo && paso % FASES.length !== 2, vuelta = Math.floor(paso / FASES.length), C = 2 * Math.PI * 96;
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-center">
      <div>
        <Titulo>Cambia lo que te dices</Titulo>
        <ul className="mt-6">{PENSAMIENTOS.map(([a, b]) => <li key={a} className="grid gap-x-6 gap-y-1 border-b border-border py-4 sm:grid-cols-2 sm:items-center"><span className="text-muted-foreground line-through decoration-[#e0a800] decoration-2">{a}</span><span className="text-xl font-extrabold text-[#0a2f5c]">{b}</span></li>)}</ul>
        <a href="https://pubmed.ncbi.nlm.nih.gov/24364682/" target="_blank" rel="noreferrer" className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary underline">Por qué funciona (estudio de 2014) <ExternalLink className="size-3.5" aria-hidden="true" /></a>
      </div>
      <div className="rounded-3xl bg-[#0a2f5c] p-6 text-center text-white">
        <div className="relative mx-auto grid size-44 place-items-center" aria-hidden="true">
          <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90"><circle cx="100" cy="100" r="96" fill="none" stroke="rgb(255 255 255 / .12)" strokeWidth="4" />{activo && <circle key={paso} className="ent-cuenta" cx="100" cy="100" r="96" fill="none" stroke="#ffd84d" strokeWidth="4" strokeLinecap="round" strokeDasharray={C} style={{ "--fx-c": C, animationDuration: `${fase.s}s` } as Css} />}</svg>
          <div className="absolute inset-9 rounded-full bg-gradient-to-br from-[#8ec1ff] to-[#1d6ff2] ease-in-out motion-reduce:transition-none" style={{ transform: grande ? "scale(1.18)" : "scale(.78)", transitionProperty: "transform", transitionDuration: activo ? `${fase.s}s` : ".6s" }} />
          <Wind className="relative size-8" />
        </div>
        <p className="mt-4 text-xl font-extrabold" aria-live="polite">{activo ? fase.t : terminado ? "Listo" : "Respira un minuto"}</p>
        <p className="mt-1 min-h-5 text-sm text-white/70">{activo ? `${vuelta + 1} de ${VUELTAS}` : ""}</p>
        <button type="button" onClick={() => { if (activo) { setActivo(false); setPaso(0); } else { contarEntrevista("respiro"); setPaso(0); setActivo(true); } }} className="fx-btn mt-3 inline-flex min-h-12 items-center rounded-xl bg-[#ffd84d] px-7 font-extrabold text-[#0a2f5c]">{activo ? "Detener" : terminado ? "Otra vez" : "Empezar"}</button>
      </div>
    </div>
  );
}

/* ---------- Salario ---------- */
const num = (t: string) => Number(t.replace(/[^\d]/g, "")) || 0;
const miles = (t: string) => { const n = num(t); return n ? n.toLocaleString("es-DO") : ""; };

function Salario({ puesto }: { puesto: string }) {
  const [necesito, setNecesito] = useState("");
  const q = puesto.trim();
  const datos = useQuery({ queryKey: ["radar-salarial", 3], queryFn: fetchObservaciones, staleTime: 5 * 60_000, enabled: q.length >= 3 });
  const resumen = useMemo(() => (datos.data && q.length >= 3 ? resumir(filtrar(datos.data.obs, { q })) : null), [datos.data, q]);
  const hayDatos = !!resumen && resumen.n >= MIN_CALCULO;
  const rango = hayDatos ? rangoSugerido(resumen) : null;
  const neto = num(necesito), piso = neto > 0 ? Math.ceil(brutoParaNeto(neto) / 500) * 500 : 0;
  useEffect(() => { if (piso > 0) contarEntrevista("salario"); }, [piso]);
  const frase = rango ? `Por lo que he visto en vacantes parecidas, aspiro a entre ${pesos(Math.max(rango.desde, piso))} y ${pesos(Math.max(rango.hasta, piso + 2000))} al mes. Podemos conversarlo según los beneficios.` : "";
  const caja = "flex flex-col rounded-2xl bg-background p-5 sm:p-6", rotulo = "flex items-center gap-2 font-extrabold";
  return (
    <>
      <Titulo>Cuánto pedir</Titulo>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className={caja}>
          <p className={rotulo}><Radar className="size-5 text-[#1d6ff2]" aria-hidden="true" /> Lo que pagan{q ? `: ${q}` : ""}</p>
          {q.length < 3 ? <p className="mt-3 text-muted-foreground">Elige tu puesto arriba.</p>
            : datos.isLoading ? <p className="mt-3 text-muted-foreground">Buscando…</p>
            : !hayDatos ? <p className="mt-3 text-muted-foreground">{datos.isError ? "No pudimos cargarlo ahora." : "Aún hay pocas vacantes con salario."} <Link to="/salarios" search={{ q }} className="font-semibold text-primary underline">Ver el Radar</Link></p>
            : <>
              <p className="mt-3 text-3xl font-extrabold tabular-nums">{resumen.n >= MIN_RANGO ? `${pesos(resumen.p25)} a ${pesos(resumen.p75)}` : pesos(resumen.mediana)}</p>
              <p className="mt-1 text-sm text-muted-foreground">Al mes. {resumen.n} vacantes en 12 meses, cifra orientativa. <Link to="/salarios" search={{ q }} className="font-semibold text-primary underline">Ver detalle</Link></p>
            </>}
        </div>
        <div className={caja}>
          <label className="block"><span className={rotulo}><ShieldCheck className="size-5 text-[#0f7a43]" aria-hidden="true" /> ¿Cuánto necesitas que te llegue?</span>
            <input inputMode="numeric" autoComplete="off" value={necesito} onChange={(e) => setNecesito(miles(e.target.value))} placeholder="RD$ 25,000" className="mt-3 w-full rounded-xl border border-input bg-surface px-4 py-3 text-lg font-bold outline-none focus:border-primary" />
          </label>
          <p className="mt-3 min-h-9 text-muted-foreground" aria-live="polite">{piso > 0 && <>Pide al menos <b className="text-2xl font-extrabold tabular-nums text-success">{pesos(piso)}</b></>}</p>
        </div>
      </div>
      {rango && <div className="mt-4 rounded-2xl bg-[#0a2f5c] p-5 text-white sm:p-6"><p className="text-lg font-semibold leading-relaxed">«{frase}»</p><div className="mt-3"><Copiar texto={frase} claro /></div></div>}

      <h3 className="mt-9 text-lg font-extrabold">Qué decir</h3>
      <div className="mt-2 grid items-start gap-x-8 lg:grid-cols-2">
        {enDos(SITUACIONES).map((l, c) => <ul key={c}>{l.map((x) => <Abrir key={x.id} id={`sit-${x.id}`} titulo={x.titulo}><p className="mb-3 rounded-2xl bg-background p-4 leading-relaxed">«{x.frase}»</p><Copiar texto={x.frase} /></Abrir>)}</ul>)}
      </div>

      <h3 className="mt-9 text-lg font-extrabold">Antes de decir que sí</h3>
      <ul className="mt-3 grid gap-x-8 gap-y-1 sm:grid-cols-2">{ANTES_DE_ACEPTAR.map((a) => <li key={a.t} className="flex min-h-11 items-center gap-2.5"><Check className="size-5 shrink-0 text-[#0f7a43]" aria-hidden="true" /><span>{a.t} {a.to && <Link to={a.to} className="whitespace-nowrap font-semibold text-primary underline">{a.enlace}</Link>}</span></li>)}</ul>
    </>
  );
}

/* ---------- Derechos ---------- */
function Derechos() {
  return (
    <>
      <Titulo>Lo que no deberían pedirte</Titulo>
      <div className="mt-4 grid items-start gap-x-8 lg:grid-cols-2">
        {enDos(DERECHOS).map((l, c) => <ul key={c}>{l.map((x) => (
          <Abrir key={x.t} id={`der-${x.fuente.length}-${x.t.length}`} titulo={x.t}>
            <p className="leading-relaxed">{x.ley}</p>
            <p className="my-3 rounded-2xl bg-background p-4 leading-relaxed">«{x.di}»</p>
            <a href={x.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary underline">{x.fuente} <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" /></a>
          </Abrir>
        ))}</ul>)}
      </div>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link to="/herramientas/verificar-oferta" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#e8f0fe] px-5 font-bold text-[#0a2f5c] hover:bg-[#d6e5fd]"><ShieldCheck className="size-5" aria-hidden="true" /> Verificar una oferta</Link>
        <Link to="/contacto" search={{ tipo: "denuncia" } as never} className="inline-flex min-h-12 items-center rounded-xl border border-border px-5 font-bold hover:border-primary">Reportar una vacante</Link>
      </div>
      <p className="mt-6 text-sm text-muted-foreground">Información general, no sustituye a un abogado. Revisado el {REVISADO}.</p>
    </>
  );
}

function Copiar({ texto, claro, etiqueta = "Copiar frase" }: { texto: string; claro?: boolean; etiqueta?: string }) {
  const [ok, setOk] = useState(false);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); setOk(true); contarEntrevista("copio"); window.setTimeout(() => setOk(false), 2000); } catch { window.prompt("Copia el texto", texto); }
  };
  return (
    <button type="button" onClick={() => void copiar()} className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-sm font-bold ${claro ? "bg-white/10 ring-1 ring-white/25 hover:bg-white/20" : "border border-border hover:border-primary"}`}>
      {ok ? <Check className="size-4 text-success" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />} {ok ? "Copiado" : etiqueta}
    </button>
  );
}
