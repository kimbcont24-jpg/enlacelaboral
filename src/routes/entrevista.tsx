import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, Layers, Lightbulb, List, Quote, ChevronDown, Copy, ExternalLink, FileText, HandCoins, ListChecks, MessageCircleQuestion, Mic, Radar, Scale, Search, ShieldCheck, Sparkles, TriangleAlert, Users, Wind, X, XCircle,
} from "lucide-react";

import MiEntrevista, { cuando, useHoy } from "@/components/entrevista/MiEntrevista";
import MisHistorias from "@/components/entrevista/MisHistorias";
import { Nexa } from "@/components/entrevista/Nexa";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { brutoParaNeto } from "@/lib/calculos";
import { iniciarFx } from "@/lib/fx-pagina";
import { ROLES, rolDe, type Rol } from "@/lib/cv-ayuda";
import { CONSEJOS_DIA, GENERALES, POR_ROL, type Pregunta } from "@/lib/entrevista";
import { DERECHOS, FORMATOS, HISTORIA, PARA_ELLOS, PENSAMIENTOS, PLANES, REVISADO } from "@/lib/entrevista-preparar";
import type { Tema } from "@/lib/entrevista-escucha";
import { guardarPrep, prepActual, usePrep } from "@/lib/entrevista-prep";
import { contarEntrevista } from "@/lib/entrevista-uso";
import { ANTES_DE_ACEPTAR, ERRORES_SALARIO, SITUACIONES, rangoSugerido } from "@/lib/negociar";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { PLUS_ACTIVO } from "@/lib/plus-flag";
import { RESERVA_ACTIVA } from "@/lib/reserva-flag";
import { MIN_CALCULO, MIN_RANGO, fetchObservaciones, filtrar, pesos, resumir } from "@/lib/radar-salarial";
import { SITIO, fetchVacante } from "@/lib/vacantes";

/** Ayuda de pago: apagada. Se ve con ?vista=1 o cuando se enciendan PLUS_ACTIVO o PAGOS_ACTIVOS. */
/** La entrevista en vivo baja solo cuando alguien la abre (o acerca el dedo al botón). */
const cargarEnVivo = () => import("@/components/entrevista/EnVivo");
const EnVivo = lazy(cargarEnVivo);
const EnEntrevista = lazy(() => import("@/components/plus/EnEntrevista"));

type Search = { q?: string; rol?: string; empresa?: string; vista?: string; /** Vacante de donde viene: la práctica pregunta por lo que pide. */ v?: string };
const str = (v: unknown, max = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

export const Route = createFileRoute("/entrevista")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    q: str(s["q"]),
    // Solo se revisa la forma aquí (un rol que no exista se ignora en la página) para no cargar la lista de roles en todo el sitio.
    rol: typeof s["rol"] === "string" && /^[a-z0-9-]{1,40}$/.test(s["rol"]) ? s["rol"] : undefined,
    empresa: str(s["empresa"], 100),
    v: typeof s["v"] === "string" && /^(r-)?[0-9a-f-]{6,40}$/i.test(s["v"]) ? s["v"] : undefined,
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
  { id: "plan", t: "Mi entrevista", I: ListChecks },
  { id: "preguntas", t: "Preguntas", I: MessageCircleQuestion },
  { id: "formatos", t: "Tipos", I: Users },
  { id: "nervios", t: "Nervios", I: Wind },
  { id: "salario", t: "Salario", I: HandCoins },
  { id: "derechos", t: "Derechos", I: Scale },
] as const;
type Ir = (id: string) => void;
/** Las mismas partes, también dentro de la práctica con Nexa. Primero lo que más pide quien está por entrar. */
const AYUDAS = (["nervios", "salario", "preguntas", "formatos", "derechos", "plan"] as const).map((id) => PARTES.find((p) => p.id === id)!);
const VISIBLES = 7;

function CentroEntrevista() {
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/entrevista" });
  const [texto, setTexto] = useState(s.q ?? "");
  const [practicar, setPracticar] = useState<{ una: Pregunta | null } | null>(null);
  const [dentro, setDentro] = useState<string | null>(null); // la parte abierta dentro de la práctica: no se dibuja dos veces
  const [temas, setTemas] = useState<Tema[]>([]);
  const [parte, setParte] = useState<string>("plan");
  const [todas, setTodas] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const zona = useRef<HTMLDivElement>(null);
  const [grupo, setGrupo] = useState<{ id: string } | null>(null); // qué parte de «Preguntas» se abre
  const prep = usePrep(), falta = cuando(prep, useHoy());

  // El puesto escrito se guarda en la dirección (para compartir y para volver) con un pequeño retraso.
  useEffect(() => { setTexto(s.q ?? ""); }, [s.q]);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const q = texto.trim() || undefined;
      if (q !== s.q) void navigate({ search: (p) => ({ ...p, q, rol: undefined, v: undefined, empresa: undefined }), replace: true, resetScroll: false });
    }, 450);
    return () => window.clearTimeout(t);
  }, [texto, s.q, navigate]);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);

  // Quien vuelve encuentra su puesto donde lo dejó.
  useEffect(() => { const g = prepActual().puesto; if (g && !s.q && !s.rol && !s.v) setTexto(g); if (s.empresa && !prepActual().dia) guardarPrep({ empresa: s.empresa }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  /** Lleva a una parte, a un grupo de «Preguntas» o directo a la práctica («nexa», «decir:g1»). */
  const ir: Ir = (id) => {
    if (id === "nexa") { abrirPractica(); return; }
    if (id.startsWith("decir:")) { abrirPractica(GENERALES.find((x) => x.id === id.slice(6))); return; }
    if (id === "historias" || id === "tuyas") { setGrupo({ id }); id = "preguntas"; }
    setParte(id); requestAnimationFrame(() => zona.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })); };
  // Un enlace con #salario (o cualquier parte) abre esa pestaña.
  useEffect(() => { const h = window.location.hash.slice(1); if (h === "historias" || PARTES.some((p) => p.id === h)) ir(h); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const rol = useMemo<Rol | null>(() => (s.rol ? ROLES.find((r) => r.id === s.rol) ?? null : s.q ? rolDe({ puesto: s.q, experiencia: [] }) : null), [s.rol, s.q]);
  const puesto = s.q ?? (rol ? corto(rol) : "");
  useEffect(() => { if (puesto.length > 2 && !prepActual().dia) guardarPrep({ puesto }); }, [puesto]);
  // Conteo anónimo: qué se usa y para qué área. No sale nada de lo que la persona escribe.
  useEffect(() => { contarEntrevista("entro"); }, []);
  useEffect(() => { if (rol) contarEntrevista("puesto", rol.id); }, [rol]);
  const { data: vacante } = useQuery({ queryKey: ["vacante-entrevista", s.v], queryFn: () => fetchVacante(s.v!), enabled: !!s.v, staleTime: 10 * 60_000 });
  useEffect(() => { let vale = true; if (!vacante) { setTemas([]); return; } void import("@/lib/entrevista-escucha").then((m) => { if (vale) setTemas(m.temasDe(vacante)); }, () => {}); return () => { vale = false; }; }, [vacante]);
  const abrirPractica = (una?: Pregunta) => { contarEntrevista("practico", rol?.id); setPracticar({ una: una ?? null }); };
  const preparar = () => { void cargarEnVivo().catch(() => {}); };
  const conAyuda = PLUS_ACTIVO || PAGOS_ACTIVOS || RESERVA_ACTIVA || s.vista === "1";
  // Se vacía lo escrito primero: si no, el puesto guardado de la visita anterior le ganaba al que se acaba de tocar.
  const elegirRol = (r: Rol) => { setTexto(""); void navigate({ search: (p) => ({ ...p, q: undefined, v: undefined, empresa: undefined, rol: p.rol === r.id ? undefined : r.id }), replace: true, resetScroll: false }); };
  const n = PARTES.findIndex((p) => p.id === parte), sigue = PARTES[n + 1];
  const panelDe = (id: string, va: Ir, decirla: (q: Pregunta) => void, enPractica = false): ReactNode => (({
    plan: () => <MiEntrevista ir={va} puesto={puesto} sinRepetir={enPractica} lista={<ListaDelDia />} fichas={(v, c) => <Fichas id="plan" etiqueta="Cuánto falta" valor={v} onCambio={c} items={PLANES} />} />,
    preguntas: () => <Preguntas rol={rol} ir={va} onDecir={decirla} grupo={grupo} />,
    formatos: () => <Formatos />,
    nervios: () => <Nervios />,
    salario: () => <Salario puesto={puesto} />,
    derechos: () => <Derechos />,
  }) as Record<string, () => ReactNode>)[id]?.();

  return (
    <div ref={raiz} className="min-h-screen bg-background text-foreground">
      <Header />

      <section data-fx-depth data-nexa-no className="overflow-hidden bg-[#d9ccff] text-[#0a2f5c]">
        <div className="mx-auto max-w-6xl px-4 pb-28 pt-7 text-center sm:px-6 sm:pt-12">
          <h1 className="text-balance text-[2.1rem] font-extrabold leading-[1.04] tracking-tight sm:text-6xl">Practica tu entrevista con Nexa</h1>
          {falta ? <p className="ent-sale mt-3 text-lg">{falta}</p> : s.empresa && <p className="mt-3 text-lg">Tu entrevista en <b>{s.empresa}</b></p>}
          <Escena pregunta={rol ? POR_ROL[rol.id]?.[0]?.p ?? null : null} quieta={!!practicar}>
            <div className="relative z-10 mx-auto max-w-3xl rounded-3xl bg-white p-3.5 shadow-[0_28px_0_-14px_#b9a5f5] sm:p-5" onFocus={(e) => e.currentTarget.closest<HTMLElement>("section")?.style.setProperty("--ny", "5px")} onBlur={(e) => e.currentTarget.closest<HTMLElement>("section")?.style.removeProperty("--ny")}>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <label className="flex h-14 shrink-0 items-center gap-3 rounded-2xl bg-[#f3efff] sm:flex-1 px-4 transition focus-within:ring-4 focus-within:ring-[#c4b2ff]">
                  <Search className="size-5 shrink-0 text-[#5b3fc4]" aria-hidden="true" />
                  <span className="sr-only">Puesto de la entrevista</span>
                  <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="¿Para qué puesto?" className="h-full w-full min-w-0 bg-transparent text-lg outline-none placeholder:text-[#5b6b84]" autoComplete="off" enterKeyHint="done" />
                  {texto && <button type="button" onClick={() => { setTexto(""); if (!prepActual().dia) guardarPrep({ puesto: undefined }); }} aria-label="Borrar puesto" className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-white"><X className="size-4" /></button>}
                </label>
                <button type="button" onClick={() => abrirPractica()} onPointerEnter={preparar} onFocus={preparar} className="fx-btn inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#ffd84d] px-7 text-lg font-extrabold"><Mic className="size-5" aria-hidden="true" /> Practicar en vivo</button>
              </div>
              {temas.length > 0 && <p className="mt-3 text-[15px]">La vacante pide <b>{temas.slice(0, 3).map((t) => t.k.toLowerCase()).join(", ")}</b>. Nexa te preguntará por eso.</p>}
              <div className="mt-3 flex flex-wrap justify-center gap-2" role="group" aria-label="Tipo de puesto">
                {ROLES.map((r, i) => (todas || i < VISIBLES || rol?.id === r.id) && (
                  <button key={r.id} type="button" aria-pressed={rol?.id === r.id} onClick={() => elegirRol(r)} className={`min-h-10 rounded-full px-3.5 text-sm font-bold transition ${rol?.id === r.id ? "bg-[#0a2f5c] text-white" : "bg-[#f3efff] hover:bg-[#e0d6ff]"} ${!todas && i > 2 && rol?.id !== r.id ? "max-sm:hidden" : ""}`}>{corto(r)}</button>
                ))}
                {!todas && <button type="button" onClick={() => setTodas(true)} className="min-h-10 rounded-full px-2 text-sm font-bold text-[#5b3fc4] hover:underline">Más áreas</button>}
              </div>
            </div>
          </Escena>
        </div>
      </section>

      {/* ---------- La herramienta: pestañas y un solo panel ---------- */}
      <main ref={zona} className="relative z-10 mx-auto -mt-12 max-w-6xl scroll-mt-24 px-4 pb-16 sm:px-6">
        <div className="overflow-hidden rounded-[1.75rem] border border-border bg-surface shadow-[0_40px_80px_-50px_rgba(10,47,92,.55)]">
          <Fichas id="parte" etiqueta="Partes de la preparación" valor={parte} onCambio={setParte} items={PARTES.map((p) => ({ id: p.id, t: p.t, I: p.I }))} principal />
          {PARTES.map((p) => (
            <section key={p.id} role="tabpanel" id={`parte-p-${p.id}`} aria-labelledby={`parte-t-${p.id}`} hidden={p.id !== parte} className="min-h-[26rem] p-5 sm:p-8 lg:p-10">{p.id !== dentro && panelDe(p.id, ir, abrirPractica)}</section>
          ))}
          <div className="flex items-center justify-between gap-3 border-t border-border bg-background/60 px-5 py-4 sm:px-8">
            <span className="text-sm font-semibold tabular-nums text-muted-foreground">{n + 1} de {PARTES.length}</span>
            {sigue
              ? <button type="button" onClick={() => ir(sigue.id)} className="fx-btn inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0a2f5c] px-5 font-bold text-white">{sigue.t} <ArrowRight className="size-4" aria-hidden="true" /></button>
              : <button type="button" onClick={() => abrirPractica()} className="fx-btn inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#ffd84d] px-5 font-extrabold text-[#0a2f5c]"><Mic className="size-4" aria-hidden="true" /> Practicar</button>}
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
      {practicar && <Suspense fallback={<div className="fixed inset-0 z-[70] grid place-items-center bg-[#d9ccff] font-bold text-[#0a2f5c]" role="status">Preparando la entrevista…</div>}><EnVivo key={practicar.una?.id ?? "todas"} rol={rol} temas={temas} titulo={vacante?.titulo ?? s.q} una={practicar.una} ayudas={AYUDAS} panelDe={(id, va) => panelDe(id, (x) => {
        // Las mismas acciones de la página, sin salir de la práctica.
        if (x === "nexa") { va(""); return; }
        if (x.startsWith("decir:")) { setDentro(null); setPracticar({ una: GENERALES.find((q) => q.id === x.slice(6)) ?? null }); return; }
        if (x === "historias" || x === "tuyas") { setGrupo({ id: x }); va("preguntas"); return; }
        va(x);
      }, (q) => { setDentro(null); setPracticar({ una: q }); }, true)} onAyuda={setDentro} onHoja={() => { setPracticar(null); setDentro(null); ir("plan"); }} onCerrar={() => { setPracticar(null); setDentro(null); }} /></Suspense>}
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

/* ---------- Nube de ideas: se ven las ideas cortas; al tocar una sale su explicación ---------- */
const TINTES = ["bg-[#e8f0fe]", "bg-[#fff0b8]", "bg-[#dff5e8]", "bg-[#ece6ff]"], FORMAS = ["58% 42% 48% 52% / 55% 50% 50% 45%", "45% 55% 55% 45% / 50% 58% 42% 50%", "52% 48% 42% 58% / 45% 52% 48% 55%"];
function Nube({ id, items, centro }: { id: string; items: { k: string; panel: ReactNode }[]; centro?: string }) {
  const [k, setK] = useState(0);
  const [vistas, setVistas] = useState<Set<number>>(() => new Set([0]));
  const abrir = (i: number) => { setK(i); setVistas((v) => new Set(v).add(i)); mostrar(`${id}-idea`); };
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center">
      <div>
        <ul className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5">
          {items.map((x, i) => (
            <li key={x.k} className="ent-flota" style={{ animationDelay: `${i * -1.3}s` }}>
              <button type="button" aria-pressed={i === k} aria-controls={`${id}-idea`} onClick={() => abrir(i)} style={{ borderRadius: FORMAS[i % FORMAS.length] }}
                className={`relative min-h-16 px-6 font-extrabold leading-tight transition sm:min-h-20 sm:px-8 sm:text-lg ${i === k ? "scale-105 bg-[#0a2f5c] text-white shadow-[0_16px_30px_-16px_rgba(10,47,92,.8)]" : `${TINTES[i % TINTES.length]} text-[#0a2f5c] hover:scale-105`}`}>
                {x.k}
                {vistas.has(i) && i !== k && <span className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-[#0f7a43] text-white"><Check className="size-3" aria-hidden="true" /><span className="sr-only">vista</span></span>}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-center text-sm font-semibold text-muted-foreground">{vistas.size === items.length ? "Las viste todas" : centro ?? "Toca una idea"}</p>
      </div>
      <div id={`${id}-idea`} aria-live="polite" className="scroll-my-24">{items.map((x, i) => <div key={x.k} hidden={i !== k} className="ent-sale rounded-3xl border border-border bg-background p-6 text-lg leading-relaxed sm:p-7">{x.panel}</div>)}</div>
    </div>
  );
}
/** En el celular la explicación sale debajo: se acerca a la vista solo si quedó fuera de la pantalla. */
const mostrar = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
const Globo = ({ children }: { children: ReactNode }) => <p className="ent-globo relative rounded-3xl bg-[#0a2f5c] px-5 py-4 text-lg font-semibold leading-relaxed text-white">{children}</p>;

/* ---------- La portada: Nexa en su escritorio. Pregunta, escucha y dice qué faltó, para que se entienda sin leer ---------- */
const MUESTRA = { p: "Cuéntame de un problema difícil que resolviste.", r: <><mark className="rounded bg-[#d6e5fd] px-0.5 text-inherit">Trabajaba en una tienda</mark> y se cayó el sistema. <mark className="rounded bg-[#c9f0d8] px-0.5 text-inherit">Anoté cada venta</mark> a mano…</>, n: "Bien, se entiende qué hiciste. ¿Y en qué terminó?" };
function Escena({ pregunta, quieta, children }: { pregunta: string | null; quieta: boolean; children: ReactNode }) {
  const [paso, setPaso] = useState(0);
  useEffect(() => { setPaso(0); }, [pregunta]);
  useEffect(() => {
    if (quieta || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setTimeout(() => setPaso((x) => (x + 1) % (pregunta ? 2 : 3)), [3400, pregunta ? 4200 : 5200, 4200][paso]);
    return () => window.clearTimeout(t);
  }, [paso, quieta, pregunta]);
  const dice = pregunta ? (paso ? "Respóndela en voz alta y te digo qué faltó." : pregunta) : paso === 2 ? MUESTRA.n : MUESTRA.p, oye = !pregunta && paso === 1;
  const globo = "nx-globo nx-entra w-fit max-w-sm rounded-3xl px-5 py-3.5 text-left text-base leading-snug sm:text-xl";
  return (
    <div className="mt-3 sm:mt-6">
      <div className="grid justify-items-center lg:grid-cols-[1fr_auto_1fr] lg:items-end lg:gap-7" aria-hidden="true">
        <div className={`flex h-[7.25rem] items-end lg:h-auto lg:justify-self-end lg:pb-24 ${oye ? "max-lg:hidden" : ""}`}><p key={dice} className={`${globo} nx-pico-b nx-pico-d bg-[#0a2f5c] font-bold text-white`}>{dice}</p></div>
        <Nexa animo={quieta ? "espera" : oye ? "oye" : pregunta && paso ? "feliz" : "habla"} className="nx-sube relative -mb-7 mt-4 h-40 w-auto sm:-mb-10 sm:h-56 lg:order-none lg:h-64 max-lg:order-last" />
        <div className={`flex h-[7.25rem] items-end lg:h-auto lg:justify-self-start lg:pb-20 ${oye ? "" : "max-lg:hidden"}`}>{(oye || paso === 2) && <p className={`${globo} nx-pico-b nx-pico-i bg-white text-[#0a2f5c]`}>{MUESTRA.r}<span className="mt-1 block text-sm text-[#5b6b84]">Respuesta de ejemplo</span></p>}</div>
      </div>
      {children}
    </div>
  );
}

/* ---------- Mi entrevista ---------- */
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
const STAR = [["Qué pasó", "La situación, en una frase."], ["Qué te tocaba", "Tu responsabilidad."], ["Qué hiciste tú", "Lo tuyo, no lo del equipo."], ["Qué lograste", "Con un número si puedes."]] as const;
function Preguntas({ rol, ir, onDecir, grupo }: { rol: Rol | null; ir: Ir; onDecir: (q: Pregunta) => void; grupo: { id: string } | null }) {
  const prep = usePrep();
  const mias = rol ? POR_ROL[rol.id] ?? [] : [];
  const [k, setK] = useState("generales");
  const [lista, setLista] = useState(false);
  useEffect(() => { setK(rol ? "puesto" : "generales"); }, [rol]);
  useEffect(() => { if (grupo) setK(grupo.id); }, [grupo]);
  const llevar = (x: string) => guardarPrep((a) => ({ preguntas: a.preguntas.includes(x) ? a.preguntas.filter((y) => y !== x) : [...a.preguntas, x] }));
  const grupos = [...(rol ? [{ id: "puesto", t: corto(rol), l: mias }] : []), { id: "generales", t: "Las de siempre", l: GENERALES }, { id: "historias", t: "Mis historias", l: [] as Pregunta[] }, { id: "tuyas", t: "Pregunta tú", l: [] as Pregunta[] }];
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Titulo>Lo que te van a preguntar</Titulo>
        <Fichas id="preg" etiqueta="Grupo de preguntas" valor={k} onCambio={setK} items={grupos} />
      </div>
      {grupos.map((g) => (
        <div key={g.id} role="tabpanel" id={`preg-p-${g.id}`} aria-labelledby={`preg-t-${g.id}`} hidden={g.id !== k} className="mt-6">
          {g.id === "tuyas" ? <>
              <p className="mb-6 text-lg text-muted-foreground">Al final te dirán «¿tienes alguna pregunta?». Escoge dos de estas y llévalas en tu hoja.</p>
              <Nube id="tuyas" centro="Toca un tema y sale la pregunta" items={PARA_ELLOS.map((x) => ({ k: x.k, panel: <><Globo>{x.p}</Globo><p className="mt-5">{x.d}</p><EnHoja puesta={prep.preguntas.includes(x.p)} onClick={() => llevar(x.p)} /></> }))} />
            </>
            : g.id === "historias" ? <MisHistorias onDecir={onDecir} ejemplo={<Historia />} />
            : <>
              <div hidden={lista}><Mazo key={`${g.id}-${rol?.id ?? ""}`} preguntas={g.l} ir={ir} onDecir={onDecir} /></div>
              <div hidden={!lista}><div className="grid items-start gap-x-8 lg:grid-cols-2">{enDos(g.l).map((l, c) => <ul key={c}>{l.map((q) => <PreguntaItem key={q.id} q={q} ir={ir} />)}</ul>)}</div></div>
              <button type="button" onClick={() => setLista((v) => !v)} className="mx-auto mt-5 flex min-h-11 items-center gap-2 px-3 text-[15px] font-bold text-primary hover:underline">{lista ? <Layers className="size-4" aria-hidden="true" /> : <List className="size-4" aria-hidden="true" />}{lista ? "Verlas una por una" : "Ver todas en lista"}</button>
            </>}
        </div>
      ))}
    </>
  );
}

/** Pone o quita algo de «Mi hoja». */
function EnHoja({ puesta, onClick, claro }: { puesta: boolean; onClick: () => void; claro?: boolean }) {
  return <button type="button" aria-pressed={puesta} onClick={onClick} className={`mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-[15px] font-bold transition ${puesta ? "bg-[#c9f0d8] text-[#0a2f5c]" : claro ? "bg-white/10 ring-1 ring-white/25 hover:bg-white/20" : "bg-[#ece6ff] text-[#0a2f5c] hover:bg-[#e0d6ff]"}`}>{puesta ? <Check className="size-4" aria-hidden="true" /> : <FileText className="size-4" aria-hidden="true" />}{puesta ? "Está en mi hoja" : "Poner en mi hoja"}</button>;
}

/** Una pregunta a la vez. Primero se piensa, después salen las pistas y al final un ejemplo. */
function Mazo({ preguntas, ir, onDecir }: { preguntas: Pregunta[]; ir: Ir; onDecir: (q: Pregunta) => void }) {
  const [i, setI] = useState(0);
  const [capa, setCapa] = useState(0);
  const q = preguntas[i];
  if (!q) return null;
  const mover = (n: number) => { setI(n); setCapa(0); };
  const conMas = !!(q.ejemplo || q.evita), ultima = i === preguntas.length - 1;
  const b = "inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 font-extrabold sm:px-5";
  return (
    <div className="relative mx-auto max-w-3xl pt-4">
      <span aria-hidden="true" className="absolute inset-x-8 top-0 h-16 rounded-3xl bg-[#d6e5fd]" /><span aria-hidden="true" className="absolute inset-x-4 top-2 h-16 rounded-3xl bg-[#e8f0fe]" />
      <article key={q.id} className="ent-sale relative rounded-3xl border border-border bg-surface p-5 shadow-[0_30px_60px_-40px_rgba(10,47,92,.6)] sm:p-8">
        <div className="flex items-center justify-between gap-4 text-sm font-bold text-muted-foreground"><span className="tabular-nums">{i + 1} de {preguntas.length}</span><span className="flex gap-1.5" aria-hidden="true">{preguntas.map((x, n) => <span key={x.id} className={`h-1.5 rounded-full transition-all ${n === i ? "w-6 bg-[#1d6ff2]" : n < i ? "w-1.5 bg-[#0f7a43]" : "w-1.5 bg-[#cfd9e6]"}`} />)}</span></div>
        <h3 className="mt-4 text-balance text-2xl font-extrabold leading-tight sm:text-3xl">{q.p}</h3>
        <div aria-live="polite">
          {capa === 0 && <p className="mt-3 text-lg text-muted-foreground">Piénsalo un momento. ¿Qué dirías tú?</p>}
          {capa > 0 && <div className="ent-sale mt-5 grid gap-3 sm:grid-cols-[1fr_1.5fr]">
            <div className="rounded-2xl bg-[#e8f0fe] p-4 text-[#0a2f5c]"><p className="flex items-center gap-2 text-sm font-extrabold"><Search className="size-4" aria-hidden="true" /> Qué buscan</p><p className="mt-1.5 leading-relaxed">{q.buscan}</p></div>
            <div className="rounded-2xl bg-[#fff0b8] p-4 text-[#0a2f5c]"><p className="flex items-center gap-2 text-sm font-extrabold"><Lightbulb className="size-4" aria-hidden="true" /> Cómo responder</p><p className="mt-1.5 leading-relaxed">{q.como}</p>{q.tipo === "salario" && <button type="button" onClick={() => ir("salario")} className="mt-1 min-h-11 font-bold underline">Calcular mi rango</button>}</div>
          </div>}
          {capa > 1 && <div className="ent-sale mt-3 space-y-3">
            {q.ejemplo && <div className="rounded-2xl bg-[#dff5e8] p-4 text-[#0a2f5c]"><p className="flex items-center gap-2 text-sm font-extrabold"><Quote className="size-4" aria-hidden="true" /> Así puede sonar</p><p className="mt-1.5 leading-relaxed">«{q.ejemplo}»</p><p className="mt-2 text-sm text-[#3b4a63]">Persona inventada. Cuenta tus propios datos.</p></div>}
            {q.evita && <p className="flex gap-2.5 rounded-2xl bg-background p-4 leading-relaxed"><XCircle className="mt-1 size-5 shrink-0 text-[#c27803]" aria-hidden="true" /><span><b>Evita:</b> {q.evita}</span></p>}
          </div>}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => mover(i - 1)} disabled={i === 0} aria-label="Pregunta anterior" className="grid size-12 shrink-0 place-items-center rounded-xl border border-border disabled:hidden"><ArrowLeft className="size-5" /></button>
          {capa === 0 && <button type="button" onClick={() => setCapa(1)} className={`${b} fx-btn flex-1 bg-[#0a2f5c] text-white sm:flex-none`}>Ver pistas</button>}
          {capa === 1 && conMas && <button type="button" onClick={() => setCapa(2)} className={`${b} fx-btn flex-1 bg-[#0a2f5c] text-white sm:flex-none`}>Ver un ejemplo</button>}
          {capa > 0 && <button type="button" onClick={() => onDecir(q)} className={`${b} flex-1 bg-[#ece6ff] text-[#0a2f5c] sm:flex-none`}><Mic className="size-4" aria-hidden="true" /> Decirla</button>}
          <button type="button" onClick={() => mover(ultima ? 0 : i + 1)} className={`${b} ml-auto ${capa === 2 || (capa === 1 && !conMas) ? "bg-[#ffd84d] text-[#0a2f5c]" : "text-[#1557c4]"}`}>{ultima ? "Volver a la primera" : "Siguiente"} <ArrowRight className="size-4" aria-hidden="true" /></button>
        </div>
      </article>
    </div>
  );
}

/** El método STAR: la historia se arma parte por parte. */
function Historia() {
  const [n, setN] = useState(1);
  return (
    <>
      <p className="text-lg text-muted-foreground">La misma historia, parte por parte. En Gestión Humana se conoce como método STAR.</p>
      <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {STAR.map(([t, d], i) => { const ya = i < n; return (
          <li key={t} className={`rounded-3xl p-5 transition ${ya ? "bg-[#ffd84d] text-[#0a2f5c]" : "border-2 border-dashed border-[#cfd9e6] text-muted-foreground"}`}>
            <p className="text-3xl font-extrabold tabular-nums">{i + 1}</p><p className="mt-1 text-lg font-extrabold">{t}</p><p className="text-[15px] leading-snug">{d}</p>
            {ya && <p className="ent-sale mt-4 rounded-2xl bg-white p-3.5 leading-snug">«{HISTORIA[i]}»</p>}
          </li>
        ); })}
      </ol>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        {n < 4 ? <button type="button" onClick={() => setN(n + 1)} className="fx-btn inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0a2f5c] px-5 font-extrabold text-white">Sigue la historia <ArrowRight className="size-4" aria-hidden="true" /></button>
          : <p className="ent-sale flex items-center gap-2 text-lg font-bold"><CheckCircle2 className="size-6 text-[#0f7a43]" aria-hidden="true" /> Ahora cuenta una tuya con las mismas partes.</p>}
      </div>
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
      <p className="mb-1 text-[15px] text-muted-foreground"><b>Buscan:</b> {q.buscan}</p><p className="leading-relaxed">{q.como}</p>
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
          <p className="max-w-3xl text-lg leading-relaxed">{f.que}</p>
          <div className="mt-7"><Nube id={`form-${f.id}`} items={f.ideas.map((x) => ({ k: x.k, panel: <><b className="block text-xl font-extrabold">{x.k}</b><span className="mt-1.5 block">{x.d}</span></> }))} /></div>
          <p className="mt-7 flex items-start gap-3 rounded-2xl bg-[#fff4cc] p-4 font-semibold leading-snug text-[#5a4300]"><TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />{f.ojo}</p>
        </div>
      ))}
    </>
  );
}

/* ---------- Nervios ---------- */
const FASES = [{ t: "Inhala", s: 4 }, { t: "Sostén", s: 4 }, { t: "Bota el aire", s: 6 }] as const;
const VUELTAS = 4;
/** Nube de pensamiento: al tocarla, la idea que pesa se cambia por una que ayuda. */
function Pensamiento({ malo, bueno, d, i }: { malo: string; bueno: string; d: string; i: number }) {
  const [ya, setYa] = useState(false);
  return (
    <li className="ent-flota" style={{ animationDelay: `${i * -1.6}s` }}>
      <button type="button" aria-pressed={ya} onClick={() => setYa((v) => !v)} style={{ borderRadius: ya ? "1.75rem" : FORMAS[i % FORMAS.length] }} className={`relative w-full px-6 py-5 text-center transition-all duration-300 sm:min-h-36 ${ya ? "bg-[#ffd84d] text-[#0a2f5c]" : "bg-[#e6eaf1] text-[#3b4a63] hover:bg-[#dbe2ec]"}`}>
        {ya ? <span key="b" className="ent-sale block"><span className="block text-xl font-extrabold">{bueno}</span><span className="mt-1.5 block text-[15px] leading-snug">{d}</span></span>
          : <span key="m" className="block"><span className="block text-lg font-bold">«{malo}»</span><span className="mt-1.5 block text-sm font-bold text-[#1557c4]">Cambiar</span></span>}
        {!ya && <><span aria-hidden="true" className="absolute -bottom-2 left-8 size-4 rounded-full bg-[#e6eaf1]" /><span aria-hidden="true" className="absolute -bottom-5 left-5 size-2.5 rounded-full bg-[#e6eaf1]" /></>}
      </button>
    </li>
  );
}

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
        <p className="mt-2 text-lg text-muted-foreground">Toca el pensamiento que más te pesa.</p>
        <ul className="mt-6 grid gap-x-4 gap-y-7 sm:grid-cols-2">{PENSAMIENTOS.map((x, i) => <Pensamiento key={x.malo} {...x} i={i} />)}</ul>
        <a href="https://pubmed.ncbi.nlm.nih.gov/24364682/" target="_blank" rel="noreferrer" className="mt-6 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary underline">Ver el estudio (2014) <ExternalLink className="size-3.5" aria-hidden="true" /></a>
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
  const enHoja = usePrep().salario, monto = rango ? `${pesos(Math.max(rango.desde, piso))} a ${pesos(Math.max(rango.hasta, piso + 2000))} al mes` : piso > 0 ? `Mínimo ${pesos(piso)} al mes, en bruto` : "";
  const alternar = () => guardarPrep({ salario: enHoja === monto ? undefined : monto });
  const [k, setK] = useState("calcula");
  const SUB = [{ id: "calcula", t: "Calcula" }, { id: "decir", t: "Qué decir" }, { id: "aceptar", t: "Antes de aceptar" }];
  const caja = "flex flex-col rounded-2xl bg-background p-5 sm:p-6", rotulo = "flex items-center gap-2 font-extrabold";
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4"><Titulo>Hablar de dinero sin pena</Titulo><Fichas id="sal" etiqueta="Partes del salario" valor={k} onCambio={setK} items={SUB} /></div>
      <div role="tabpanel" id="sal-p-calcula" aria-labelledby="sal-t-calcula" hidden={k !== "calcula"} className="mt-6">
      <div className="grid gap-4 lg:grid-cols-2">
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
          <p className="mt-3 min-h-9 text-muted-foreground" aria-live="polite">{piso > 0 && <>Pide al menos <b className="text-2xl font-extrabold tabular-nums text-success">{pesos(piso)}</b> en bruto. Los descuentos de ley se llevan el resto.</>}</p>
          {!rango && monto && <div><EnHoja puesta={enHoja === monto} onClick={alternar} /></div>}
        </div>
      </div>
      {rango && <div className="mt-4 rounded-2xl bg-[#0a2f5c] p-5 text-white sm:p-6"><p className="text-lg font-semibold leading-relaxed">«{frase}»</p><div className="flex flex-wrap items-end gap-2.5"><Copiar texto={frase} claro /><EnHoja puesta={enHoja === monto} onClick={alternar} claro /></div></div>}

      <h3 className="mt-8 text-lg font-extrabold">Mejor evita</h3>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{ERRORES_SALARIO.map((x, i) => <li key={x} className={`rounded-sm bg-[#fff0b8] p-4 leading-snug text-[#0a2f5c] shadow-[0_12px_20px_-14px_rgba(10,47,92,.6)] ${i % 2 ? "sm:rotate-1" : "sm:-rotate-1"}`}><X className="mb-2 size-5 text-[#c0392b]" aria-hidden="true" />{x}</li>)}</ul>
      </div>
      <div role="tabpanel" id="sal-p-decir" aria-labelledby="sal-t-decir" hidden={k !== "decir"} className="mt-6"><Momentos /></div>
      <div role="tabpanel" id="sal-p-aceptar" aria-labelledby="sal-t-aceptar" hidden={k !== "aceptar"} className="mt-6">
        <p className="mb-6 text-lg text-muted-foreground">Seis cosas que conviene aclarar antes de decir que sí.</p>
        <Nube id="aceptar" items={ANTES_DE_ACEPTAR.map((a) => ({ k: a.k, panel: <><p className="text-xl font-extrabold leading-snug">{a.t}</p><p className="mt-2">{a.d}</p>{a.to && <Link to={a.to} className="mt-3 inline-flex min-h-11 items-center gap-1.5 font-bold text-primary underline">{a.enlace} <ArrowRight className="size-4" aria-hidden="true" /></Link>}</> }))} />
      </div>
    </>
  );
}

/** Escoge el momento y sale la frase, como en una conversación. */
function Momentos() {
  const [k, setK] = useState(0);
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]">
      <div role="group" aria-label="En qué momento estás" className="grid content-start gap-2 sm:grid-cols-2 lg:grid-cols-1">
        {SITUACIONES.map((x, i) => <button key={x.id} type="button" aria-pressed={i === k} aria-controls="momento" onClick={() => { setK(i); mostrar("momento"); }} className={`flex min-h-12 items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-left font-bold leading-snug transition ${i === k ? "bg-[#ffd84d] text-[#0a2f5c]" : "bg-background hover:bg-[#e8f0fe]"}`}>{x.titulo}<ArrowRight className={`size-4 shrink-0 ${i === k ? "" : "opacity-30"}`} aria-hidden="true" /></button>)}
      </div>
      <div id="momento" aria-live="polite" className="scroll-my-24">
        {SITUACIONES.map((x, i) => <div key={x.id} hidden={i !== k} className="ent-sale">
          <p className="mb-4 text-lg leading-relaxed">{x.pasa}</p>
          <Globo>«{x.frase}»</Globo>
          <div className="mt-5"><Copiar texto={x.frase} /></div>
          <p className="mt-5 flex gap-3 rounded-2xl bg-[#fff0b8] p-4 leading-relaxed text-[#0a2f5c]"><Lightbulb className="mt-1 size-5 shrink-0" aria-hidden="true" />{x.clave}</p>
        </div>)}
      </div>
    </div>
  );
}

/* ---------- Derechos: primero responde, después sale la explicación ---------- */
function Derechos() {
  const [r, setR] = useState<Record<number, boolean>>({});
  const n = Object.keys(r).length, bien = DERECHOS.filter((x, i) => r[i] === x.si).length;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3"><Titulo>¿Te lo pueden pedir?</Titulo><p className="font-bold tabular-nums text-muted-foreground" aria-live="polite">{n === DERECHOS.length ? `Acertaste ${bien} de ${n}` : `${n} de ${DERECHOS.length}`}</p></div>
      <p className="mt-2 text-lg text-muted-foreground">Responde sí o no y mira por qué.</p>
      <ul className="mt-6 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DERECHOS.map((x, i) => { const v = r[i], ya = v !== undefined; return (
          <li key={x.t} className={`rounded-3xl p-5 transition ${!ya ? "bg-background" : x.si ? "bg-[#dff5e8] text-[#0a2f5c]" : "bg-[#ffe9e4] text-[#0a2f5c]"}`}>
            <h3 className="text-balance text-xl sm:min-h-14 font-extrabold leading-snug">{x.t}</h3>
            {!ya ? <div className="mt-3 grid grid-cols-2 gap-2">{[true, false].map((o) => <button key={String(o)} type="button" aria-label={`${o ? "Sí" : "No"}, ${x.t}`} onClick={() => setR((p) => ({ ...p, [i]: o }))} className="min-h-12 rounded-xl border border-border bg-surface text-lg font-extrabold hover:border-[#1d6ff2] hover:text-[#1557c4]">{o ? "Sí" : "No"}</button>)}</div>
              : <div className="ent-sale">
                <p className="mt-2 flex items-center gap-2 font-extrabold">{x.si ? <CheckCircle2 className="size-5 text-[#0f7a43]" aria-hidden="true" /> : <XCircle className="size-5 text-[#c0392b]" aria-hidden="true" />}{v === x.si ? "Correcto. " : "Ojo. "}{x.si ? "Sí pueden" : "No deberían"}</p>
                <p className="mt-2 leading-relaxed">{x.ley}</p>
                <p className="mt-3 rounded-2xl bg-white p-3.5 leading-snug"><b className="block text-sm">Puedes decir</b>«{x.di}»</p>
                {x.url && <a href={x.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold underline">{x.fuente} <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" /></a>}
              </div>}
          </li>
        ); })}
      </ul>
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
