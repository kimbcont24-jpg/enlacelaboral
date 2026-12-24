import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type ComponentType, type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle, ArrowRight, BellRing, BookOpen, Brain, Check, ClipboardCheck, Copy, DoorOpen, Eye, FileText, Handshake, Lightbulb, ListChecks,
  MessagesSquare, Phone, Plus, Search, Send, ShieldCheck, Sparkles, Sprout, Target, UserCheck, X,
} from "lucide-react";

import { AlertaForm } from "@/components/site/AlertaForm";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { iniciarFx } from "@/lib/fx-pagina";
import { ETAPAS, FUENTES, GUIAS, MENTE, MITOS, PROCESO, SEMANA, type Etapa, type Guia } from "@/lib/guias";
import { SITIO } from "@/lib/vacantes";
import { Anuncio } from "@/components/site/Anuncio";

export const Route = createFileRoute("/recursos")({
  head: () => ({
    meta: [
      { title: "Consejos para conseguir empleo en RD, desde Gestión Humana | Enlace Laboral" },
      ...metaImagen(imagenPagina("recursos"), "Lo que miran al contratarte"), { name: "description", content: "Cómo se selecciona personal en República Dominicana y cómo usarlo a tu favor: CV, llamada de filtro, pruebas psicométricas, entrevista, salario, oferta y salida. Con ejemplos para copiar y fuentes." },
      { property: "og:title", content: "Lo que de verdad miran las empresas al contratar · Enlace Laboral" },
      { property: "og:description", content: "Consejos de reclutamiento y psicología del trabajo para buscar empleo en RD. Con ejemplos listos para copiar." },
    ],
    links: [{ rel: "canonical", href: `${SITIO}/recursos` }],
  }),
  component: Recursos,
});

type Css = CSSProperties & Record<`--${string}`, string | number>;

const ICONO: Record<Etapa, ComponentType<{ className?: string; style?: CSSProperties }>> = { cv: FileText, aplicar: Send, entrevista: MessagesSquare, oferta: Handshake, primer: Sprout, salida: DoorOpen };
const COLOR: Record<Etapa, string> = { cv: "#1d6ff2", aplicar: "#0e7490", entrevista: "#6d28d9", oferta: "#0f7a43", primer: "#d97706", salida: "#be185d" };
const ICONO_PROCESO = [Eye, Phone, Brain, MessagesSquare, UserCheck, Handshake];

const PASOS = [
  { id: "proceso", n: 1, t: "Cómo te seleccionan", c: "Proceso" },
  { id: "guias", n: 2, t: "Guías por etapa", c: "Guías" },
  { id: "mitos", n: 3, t: "Mitos", c: "Mitos" },
  { id: "mente", n: 4, t: "Tu mente en la búsqueda", c: "Mente" },
] as const;

const CINTA = [
  "Un logro con número pesa más que cinco adjetivos",
  "El asunto del correo es el nombre del puesto",
  "Nunca pagues por un empleo",
  "La llamada de filtro también es una entrevista",
  "Aplica si cumples lo indispensable",
  "En las pruebas, sé consistente",
  "Pide la oferta por escrito",
  "Avísale a tus referencias",
  "Una sola vez de seguimiento es interés",
];

const FRASE = "Buscar empleo cansa. Organizarlo protege tu ánimo.";
const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const CON_EJEMPLO = GUIAS.filter((g) => g.ejemplo).length;

function Recursos() {
  const [etapa, setEtapa] = useState<Etapa | "todas">("todas");
  const [q, setQ] = useState("");
  const [abierta, setAbierta] = useState<string | null>(null);
  const [activo, setActivo] = useState<string>("proceso");
  const raiz = useRef<HTMLDivElement>(null);
  const barraPasos = useRef<HTMLDivElement>(null);

  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);

  // Abrir una guía desde un enlace con #id (por ejemplo, desde la portada).
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id || !GUIAS.some((g) => g.id === id)) return;
    setAbierta(id);
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
  }, []);

  // Paso en el que va la persona (para la barra de pasos).
  useEffect(() => {
    const ver = () => {
      let actual: string = PASOS[0].id;
      for (const p of PASOS) { const el = document.getElementById(p.id); if (el && el.getBoundingClientRect().top < window.innerHeight * .42) actual = p.id; }
      setActivo(actual);
    };
    ver();
    window.addEventListener("scroll", ver, { passive: true });
    return () => window.removeEventListener("scroll", ver);
  }, []);
  useEffect(() => {
    const caja = barraPasos.current; const el = caja?.querySelector<HTMLElement>('[aria-current="step"]');
    if (caja && el && caja.scrollWidth > caja.clientWidth) caja.scrollTo({ left: el.offsetLeft - (caja.clientWidth - el.clientWidth) / 2, behavior: "smooth" });
  }, [activo]);

  const lista = useMemo(() => {
    const b = sinTildes(q.trim());
    return GUIAS.filter((g) => (etapa === "todas" || g.etapa === etapa) && (!b || sinTildes(`${g.titulo} ${g.resumen} ${g.pasos.join(" ")} ${g.mirada ?? ""}`).includes(b)));
  }, [etapa, q]);

  const buscar = (t: string) => {
    setQ(t);
    if (t.trim()) { setEtapa("todas"); document.getElementById("guias")?.scrollIntoView({ behavior: "smooth", block: "start" }); }
  };

  return (
    <div ref={raiz} className="min-h-screen bg-[#06142a] text-foreground">
      <Header />

      {/* ---------- Portada: entrada en cascada + tarjetas que flotan + números que cuentan ---------- */}
      <section data-fx-stack-first data-fx-depth className="relative overflow-hidden bg-[#0a2f5c] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="fx-blob absolute -right-32 -top-40 size-[34rem] rounded-full bg-[#1d6ff2]/35 blur-[110px]" />
          <div className="fx-blob absolute -bottom-40 left-[15%] size-[26rem] rounded-full bg-[#ffd84d]/15 blur-[110px] [animation-delay:-6s]" />
          <div className="fx-blob absolute left-[-10rem] top-1/3 size-[22rem] rounded-full bg-[#7ee2a8]/15 blur-[100px] [animation-delay:-11s]" />
          <div className="absolute inset-0 opacity-[.07]" style={{ backgroundImage: "radial-gradient(white 1px, transparent 1px)", backgroundSize: "18px 18px" }} />
        </div>

        <div className="relative mx-auto grid max-w-6xl gap-10 px-5 pb-24 pt-10 sm:px-6 md:pt-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,.92fr)] lg:items-center lg:gap-6 lg:pb-28">
          <div className="min-w-0">
            <p className="fx-up inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#ffd84d] ring-1 ring-white/15"><Lightbulb className="size-3.5" aria-hidden="true" /> Consejos desde Gestión Humana</p>
            <h1 className="fx-up mt-4 text-balance text-[2.4rem] font-extrabold leading-[1.04] tracking-tight [animation-delay:.1s] sm:text-[3.4rem] lg:text-[3.8rem]">
              Lo que de verdad miran las empresas{" "}
              <span className="relative inline-block whitespace-nowrap text-[#ffd84d]">al contratar.
                <svg aria-hidden="true" viewBox="0 0 300 20" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full sm:-bottom-3 sm:h-4"><path className="ent-trazo" d="M4 14 C 70 4, 150 4, 296 10" fill="none" stroke="#ffd84d" strokeWidth="5" strokeLinecap="round" /></svg>
              </span>
            </h1>
            <p className="fx-up mt-6 max-w-xl text-lg leading-relaxed text-white/80 [animation-delay:.2s]">
              Cómo se selecciona personal en República Dominicana, explicado por dentro: qué se mira en cada paso, qué dice la psicología del trabajo y qué puedes hacer tú hoy mismo.
            </p>

            <label className="fx-up mt-7 flex h-14 items-center gap-3 rounded-2xl bg-white px-4 text-foreground shadow-[0_24px_50px_-20px_rgba(0,0,0,.6)] transition [animation-delay:.3s] focus-within:ring-4 focus-within:ring-[#ffd84d]/60">
              <Search className="size-5 shrink-0 text-primary" aria-hidden="true" />
              <span className="sr-only">Buscar en los consejos</span>
              <input value={q} onChange={(e) => buscar(e.target.value)} placeholder="Busca: llamada, pruebas, salario, LinkedIn…" className="h-full w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground" autoComplete="off" enterKeyHint="search" />
              {q && <button type="button" onClick={() => setQ("")} aria-label="Borrar búsqueda" className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-muted"><X className="size-4" /></button>}
            </label>

            <div className="fx-up mt-6 flex flex-wrap gap-3 [animation-delay:.4s]">
              <a href="#proceso" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c] shadow-[0_12px_24px_-12px_rgba(255,216,77,.9)]"><Eye className="size-4" aria-hidden="true" /> Ver el proceso por dentro</a>
              <a href="#guias" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold text-white ring-1 ring-white/25 hover:bg-white/20"><BookOpen className="size-4" aria-hidden="true" /> Ir a las guías</a>
            </div>

            <dl className="fx-up mt-9 grid max-w-xl grid-cols-2 gap-x-6 gap-y-4 border-t border-white/15 pt-6 [animation-delay:.5s] sm:grid-cols-4">
              {[[GUIAS.length, "guías prácticas"], [PROCESO.length, "pasos del proceso"], [CON_EJEMPLO, "ejemplos para copiar"], [FUENTES.length, "fuentes citadas"]].map(([n, t]) => (
                <div key={t}>
                  <dt className="sr-only">{t}</dt>
                  <dd className="text-3xl font-extrabold tabular-nums text-white"><span data-count={n}>{n}</span></dd>
                  <dd className="text-xs font-semibold leading-snug text-white/65">{t}</dd>
                </div>
              ))}
            </dl>
          </div>

          <Escenario />
        </div>
      </section>

      {/* ---------- Todo lo demás se monta sobre la portada ---------- */}
      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-background">
        <div className="fx-marquee rounded-t-[40px] bg-[#ffd84d] py-4 text-[#0a2f5c]" aria-label="Ideas clave">
          <ul>
            {[...CINTA, ...CINTA].map((p, i) => (
              <li key={i} aria-hidden={i >= CINTA.length || undefined} className="flex shrink-0 items-center gap-3 px-4 text-[15px] font-extrabold md:text-base">
                <Sparkles className="size-4 shrink-0 opacity-60" aria-hidden="true" /> {p}
              </li>
            ))}
          </ul>
        </div>

        {/* Barra de pasos pegada arriba + barra de avance */}
        <div className="sticky z-40 border-b border-border/70 bg-background/85 backdrop-blur-md" style={{ top: "var(--hdr, 64px)" }}>
          <nav aria-label="Secciones de los consejos" className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-2.5 sm:px-6">
            <div ref={barraPasos} className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {PASOS.map((p) => (
                <a key={p.id} href={`#${p.id}`} aria-current={activo === p.id ? "step" : undefined} className={`inline-flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-sm font-bold transition duration-300 ${activo === p.id ? "bg-[#0a2f5c] text-white shadow-[0_8px_20px_-10px_rgba(10,47,92,.8)]" : "text-muted-foreground hover:bg-surface hover:text-foreground"}`}>
                  <span className={`grid size-6 place-items-center rounded-full text-xs font-extrabold transition ${activo === p.id ? "bg-[#ffd84d] text-[#0a2f5c]" : "bg-muted text-foreground"}`}>{p.n}</span>
                  <span className="sm:hidden">{p.c}</span><span className="hidden sm:inline">{p.t}</span>
                </a>
              ))}
            </div>
            <a href="#alerta" aria-label="Recibir vacantes" className="fx-btn inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#ffd84d] px-3 text-sm font-extrabold text-[#0a2f5c] sm:px-4"><BellRing className="size-4" aria-hidden="true" /><span className="hidden sm:inline">Recibir vacantes</span></a>
          </nav>
          <div className="h-[3px]"><div data-fx-progreso className="h-full origin-left bg-gradient-to-r from-[#1d6ff2] via-[#5aa0ff] to-[#ffd84d]" style={{ transform: "scaleX(0)" }} /></div>
        </div>

        <main className="mx-auto max-w-6xl space-y-24 px-5 py-16 sm:px-6 md:space-y-32 md:py-20">
          <Proceso />
          <Guias etapa={etapa} setEtapa={setEtapa} q={q} setQ={setQ} lista={lista} abierta={abierta} setAbierta={setAbierta} />
          <Mitos />
          <Mente />
          <Herramientas />

          <section id="alerta" className="scroll-mt-36"><AlertaForm /></section>

          {/* Fuentes */}
          <section aria-labelledby="t-fuentes" className="fx-reveal rounded-3xl border border-border bg-surface p-6 md:p-8">
            <h2 id="t-fuentes" className="flex items-center gap-2 text-lg font-extrabold"><BookOpen className="size-5 text-[#1557c4]" aria-hidden="true" /> Fuentes</h2>
            <p className="mt-1 text-sm text-muted-foreground">Los datos y estudios que citamos en esta página. Lo que no tiene fuente es experiencia de reclutamiento y lo decimos como tal.</p>
            <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted-foreground">
              {FUENTES.map((f) => <li key={f} className="pl-6 -indent-6">{f}</li>)}
            </ul>
          </section>

          {/* Cierre: zoom que se abre */}
          <section data-scrub className="fx-zoom relative overflow-hidden bg-[#0a2f5c] px-7 py-10 text-white md:px-12 md:py-14">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-[#1d6ff2]/40 blur-[90px]" />
            <div className="relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="fx-zoom-text">
                <h2 className="text-balance text-3xl font-extrabold tracking-tight md:text-4xl">¿Quieres leer con más calma?</h2>
                <p className="mt-3 max-w-xl text-lg text-white/80">En el blog «Entre líneas» explicamos a fondo cómo funciona el reclutamiento, la mente en la búsqueda de empleo y tus derechos laborales.</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link to="/blog" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c]">Ir al blog <ArrowRight className="size-4" aria-hidden="true" /></Link>
                  <Link to="/vacantes" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20">Ver vacantes</Link>
                </div>
              </div>
              <div aria-hidden="true" className="fx-zoom-art relative mx-auto hidden size-44 place-items-center md:grid">
                <svg viewBox="0 0 200 200" className="fx-orbit absolute inset-0 size-full"><circle cx="100" cy="100" r="94" fill="none" stroke="#ffd84d" strokeOpacity=".5" strokeWidth="2" strokeDasharray="4 10" /></svg>
                <span className="grid size-28 place-items-center rounded-full bg-[#ffd84d] text-[#0a2f5c] shadow-[0_20px_50px_-15px_rgba(255,216,77,.8)]"><BookOpen className="size-12" /></span>
              </div>
            </div>
          </section>
        </main>
      </div>
      <div className="relative z-10 bg-background"><Anuncio className="px-4 pb-10" /></div>
      <div className="relative z-10"><Footer /></div>
    </div>
  );
}

/* ---------- Tarjetas que flotan en la portada (solo pantalla grande) ---------- */
function Escenario() {
  const C = 2 * Math.PI * 22;
  return (
    <div aria-hidden="true" className="relative hidden h-[470px] select-none lg:block">
      <div className="fx-depth-back absolute inset-0 grid place-items-center">
        <svg viewBox="0 0 400 400" className="fx-orbit size-[420px] opacity-50"><circle cx="200" cy="200" r="190" fill="none" stroke="#8ec1ff" strokeOpacity=".45" strokeWidth="1.5" strokeDasharray="3 9" /><circle cx="200" cy="200" r="130" fill="none" stroke="#ffd84d" strokeOpacity=".25" strokeWidth="1.5" strokeDasharray="2 12" /></svg>
      </div>
      <div className="fx-depth-front absolute inset-0">
        {/* CV con la primera pasada */}
        <div className="fx-pop absolute left-0 top-10 z-10 w-[290px] rounded-3xl bg-white p-5 text-[#0a2f5c] shadow-[0_40px_80px_-30px_rgba(0,0,0,.7)] [animation-delay:.55s,1.3s]">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-[#e8f0fe] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#1557c4]">Primera pasada</span>
            <span className="relative grid size-14 place-items-center">
              <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90"><circle cx="28" cy="28" r="22" fill="none" stroke="#e8edf5" strokeWidth="5" /><circle className="fx-ring" cx="28" cy="28" r="22" fill="none" stroke="#1d6ff2" strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * .3} style={{ "--fx-c": C } as Css} /></svg>
              <span className="text-xs font-extrabold tabular-nums">7 s</span>
            </span>
          </div>
          <div className="mt-2 space-y-2">
            <span className="block h-3 w-2/3 rounded-full bg-[#0a2f5c]" />
            <span className="block h-2 w-1/2 rounded-full bg-[#cfd8e6]" />
          </div>
          <ul className="mt-4 space-y-2.5 text-[13px] font-bold">
            {["Puesto que busca", "Último empleo", "Requisitos indispensables"].map((t, i) => (
              <li key={t} className="flex items-center gap-2"><span className="grid size-5 place-items-center rounded-full bg-[#0f7a43] text-white"><Check className="size-3" strokeWidth={3} /></span>{t}<span className="ml-auto h-1.5 w-12 overflow-hidden rounded-full bg-[#e8edf5]"><span className="fx-bar block h-full rounded-full bg-[#1d6ff2]" style={{ width: `${100 - i * 15}%`, animationDelay: `${1.2 + i * .25}s` }} /></span></li>
            ))}
          </ul>
          <p className="mt-3 text-[11px] text-[#5b6b80]">Lo que se mira primero en un CV</p>
        </div>
        {/* Llamada de filtro */}
        <div className="fx-pop absolute right-0 top-0 w-[210px] rounded-3xl bg-[#ffd84d] p-5 text-[#0a2f5c] shadow-[0_30px_60px_-25px_rgba(0,0,0,.6)] [animation-delay:.8s,2s]">
          <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider"><Phone className="size-3.5" /> Llamada de filtro</p>
          <ul className="mt-3 space-y-1.5 text-[13px] font-bold">
            {["¿Te interesa?", "¿Cuánto aspiras?", "¿Puedes llegar?", "¿Qué horario tienes?"].map((t) => <li key={t} className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-[#0a2f5c]" />{t}</li>)}
          </ul>
        </div>
        {/* Mirada psicológica */}
        <div className="fx-pop absolute bottom-16 right-0 w-[230px] rounded-3xl bg-white/10 p-5 text-white ring-1 ring-white/25 backdrop-blur-xl [animation-delay:1.05s,2.6s]">
          <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#8ec1ff]"><Brain className="size-3.5" /> Mirada psicológica</p>
          <p className="mt-2 text-[15px] font-bold leading-snug">En las pruebas de personalidad no hay respuestas buenas. Hay respuestas consistentes.</p>
        </div>
        {/* Nunca pagues */}
        <div className="fx-pop absolute bottom-0 left-0 inline-flex items-center gap-3 rounded-full bg-[#06142a]/70 py-2.5 pl-3 pr-5 text-sm font-bold text-white ring-1 ring-white/15 backdrop-blur [animation-delay:1.3s,3.1s]">
          <ShieldCheck className="size-5 text-[#7ee2a8]" /> Nunca pagues por un empleo
        </div>
      </div>
    </div>
  );
}

/* ---------- Encabezado de cada sección ---------- */
function Cabeza({ n, id, titulo, children, accion }: { n: number; id: string; titulo: ReactNode; children?: ReactNode; accion?: ReactNode }) {
  return (
    <div className="fx-reveal flex flex-wrap items-end justify-between gap-5">
      <div className="max-w-2xl">
        <p className="flex items-center gap-3 text-sm font-extrabold uppercase tracking-widest text-[#1557c4]">
          <span className="text-5xl font-extrabold leading-none text-transparent [-webkit-text-stroke:1.5px_#1d6ff2] md:text-6xl">0{n}</span> Paso {n}
        </p>
        <h2 id={id} className="mt-3 text-balance text-3xl font-extrabold tracking-tight md:text-[2.6rem] md:leading-[1.1]">{titulo}</h2>
        {children && <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{children}</p>}
      </div>
      {accion}
    </div>
  );
}

/* ---------- 1. El proceso por dentro: línea vertical que se llena al bajar ---------- */
function Proceso() {
  return (
    <section id="proceso" aria-labelledby="proc-t" className="scroll-mt-36">
      <Cabeza n={1} id="proc-t" titulo="Así se decide quién pasa">
        La mayoría de los procesos de selección en RD siguen estos pasos. En cada uno, quien selecciona busca algo distinto. Si sabes qué es, sabes qué preparar.
      </Cabeza>
      <ol data-scrub="steps" className="rc-proceso relative mt-10 space-y-4" style={{ "--n": PROCESO.length } as Css}>
        <li aria-hidden="true" className="rc-linea"><span /></li>
        {PROCESO.map((p, i) => {
          const I = ICONO_PROCESO[i]!;
          return (
            <li key={p.t} className="rc-paso relative grid gap-4 rounded-3xl border border-border bg-surface p-5 pl-20 md:grid-cols-[minmax(0,.8fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-center md:p-6 md:pl-24" style={{ "--i": i } as Css}>
              <span className="rc-nodo absolute left-4 top-5 grid size-12 place-items-center rounded-2xl text-white md:left-6 md:top-1/2"><I className="size-5" aria-hidden="true" /></span>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest text-muted-foreground">Paso {i + 1}</p>
                <h3 className="text-xl font-extrabold leading-tight">{p.t}</h3>
              </div>
              <div className="rounded-2xl bg-background p-4"><p className="text-xs font-extrabold uppercase tracking-wide text-[#1557c4]">Lo que miran</p><p className="mt-1 text-[15px] leading-relaxed">{p.mira}</p></div>
              <div className="rounded-2xl bg-[#ffd84d]/20 p-4"><p className="text-xs font-extrabold uppercase tracking-wide text-[#6b5000]">Lo que haces tú</p><p className="mt-1 text-[15px] leading-relaxed">{p.tu}</p></div>
            </li>
          );
        })}
      </ol>
      <p className="fx-reveal mt-5 text-sm text-muted-foreground">No todas las empresas hacen todos los pasos ni en este orden. En puestos operativos el proceso puede durar días; en puestos gerenciales, semanas.</p>
    </section>
  );
}

/* ---------- 2. Guías por etapa ---------- */
function Guias({ etapa, setEtapa, q, setQ, lista, abierta, setAbierta }: {
  etapa: Etapa | "todas"; setEtapa: (e: Etapa | "todas") => void; q: string; setQ: (t: string) => void; lista: Guia[]; abierta: string | null; setAbierta: (id: string | null) => void;
}) {
  return (
    <section id="guias" aria-labelledby="guias-t" className="scroll-mt-36">
      <Cabeza n={2} id="guias-t" titulo="Guías cortas para cada etapa">
        Elige en qué momento estás. Cada guía trae los pasos, lo que ve quien selecciona, el error más común y, cuando aplica, un ejemplo para copiar.
      </Cabeza>

      <nav aria-label="¿En qué etapa estás?" data-fx-seen className="fx-cards mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {ETAPAS.map((e, i) => {
          const I = ICONO[e.id];
          const on = etapa === e.id;
          const n = GUIAS.filter((g) => g.etapa === e.id).length;
          return (
            <button key={e.id} type="button" aria-pressed={on} onClick={() => { setEtapa(on ? "todas" : e.id); setAbierta(null); }}
              className={`fx-flip fx-tilt rounded-2xl border p-4 text-left shadow-[0_18px_40px_-28px_rgb(10_47_92/0.6)] transition-colors ${on ? "border-transparent text-white" : "border-border bg-surface hover:border-[var(--c)]"}`}
              style={{ "--c": COLOR[e.id], animationDelay: `${i * 90}ms`, ...(on ? { background: COLOR[e.id] } : {}) } as Css}>
              <I className={`size-6 ${on ? "text-white" : ""}`} style={on ? undefined : { color: COLOR[e.id] }} />
              <p className="mt-2 text-sm font-extrabold leading-tight">{e.t}</p>
              <p className={`mt-0.5 text-xs ${on ? "text-white/85" : "text-muted-foreground"}`}>{e.d}</p>
              <p className={`mt-2 text-[11px] font-bold ${on ? "text-white/90" : "text-muted-foreground"}`}>{n} {n === 1 ? "guía" : "guías"}</p>
            </button>
          );
        })}
      </nav>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-muted-foreground">{q ? <>Resultados para «{q}»</> : etapa === "todas" ? "Todas las guías" : ETAPAS.find((e) => e.id === etapa)?.t} · <strong className="text-foreground">{lista.length}</strong></p>
        {(etapa !== "todas" || q) && <button type="button" onClick={() => { setEtapa("todas"); setQ(""); }} className="font-semibold text-primary hover:underline">Ver todas</button>}
      </div>

      <ul key={`${etapa}-${q}`} data-fx-seen className="fx-qlist mt-3 grid gap-3 lg:grid-cols-2">
        {lista.map((g, i) => <GuiaItem key={g.id} g={g} i={i} abierta={abierta === g.id} alternar={() => setAbierta(abierta === g.id ? null : g.id)} />)}
        {!lista.length && <li className="rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground lg:col-span-2">No encontramos guías con «{q}». Prueba con otra palabra.</li>}
      </ul>
    </section>
  );
}

function GuiaItem({ g, i, abierta, alternar }: { g: Guia; i: number; abierta: boolean; alternar: () => void }) {
  const I = ICONO[g.etapa];
  const c = COLOR[g.etapa];
  const [copiado, setCopiado] = useState(false);
  const copiar = async (t: string) => {
    try { await navigator.clipboard.writeText(t); setCopiado(true); window.setTimeout(() => setCopiado(false), 2000); } catch { /* sin permiso del navegador */ }
  };
  const idCuerpo = `g-${g.id}`;
  return (
    <li id={g.id} style={{ "--i": Math.min(i, 8), "--c": c } as Css} className={`scroll-mt-36 self-start ${abierta ? "lg:col-span-2" : ""}`}>
      <div data-open={abierta} className="rc-guia rounded-2xl border border-border bg-surface transition-shadow duration-300">
        <button type="button" aria-expanded={abierta} aria-controls={idCuerpo} onClick={alternar} className="flex w-full items-center gap-4 px-5 py-4 text-left">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl" style={{ background: `${c}14`, color: c }}><I className="size-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-extrabold leading-snug sm:text-lg">{g.titulo}</span>
            <span className="mt-0.5 block text-sm text-muted-foreground">{g.resumen} <span className="whitespace-nowrap font-semibold">· {g.minutos} min</span></span>
          </span>
          <span className="rc-mas grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"><Plus className="size-4" aria-hidden="true" /></span>
        </button>
        <div id={idCuerpo} className="fx-acc" inert={!abierta}>
          <div>
            <div className="grid gap-5 border-t border-border p-5 sm:p-6 md:grid-cols-[1.1fr_1fr]">
              <div>
                <ol className="space-y-2.5">
                  {g.pasos.map((p, k) => (
                    <li key={p} className="flex gap-3 text-[15px] leading-relaxed">
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-extrabold text-white" style={{ background: c }}>{k + 1}</span>{p}
                    </li>
                  ))}
                </ol>
                <p className="mt-4 flex gap-2 rounded-xl bg-[#fff4e0] p-3 text-sm text-[#7a4a00]"><AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span><strong>Error común:</strong> {g.error}</span></p>
                {g.accion && (
                  <Link to={g.accion.to as "/cv"} hash={g.accion.hash} search={g.accion.search as never} className="fx-btn mt-4 inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold text-white" style={{ background: c }}>
                    {g.accion.t} <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                )}
              </div>
              <div className="space-y-4 self-start">
                {g.mirada && (
                  <div className="rounded-2xl p-4" style={{ background: `${c}10` }}>
                    <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide" style={{ color: c }}><Eye className="size-3.5" aria-hidden="true" /> Lo que ve quien selecciona</p>
                    <p className="mt-1.5 text-[15px] leading-relaxed">{g.mirada}</p>
                  </div>
                )}
                {g.ejemplo && (
                  <figure className="rounded-2xl border border-border bg-background p-4">
                    <figcaption className="flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wide" style={{ color: c }}>
                      {g.ejemplo.titulo}
                      <button type="button" onClick={() => void copiar(g.ejemplo!.texto)} className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1 text-[11px] normal-case tracking-normal text-foreground hover:border-primary">
                        {copiado ? <><Check className="size-3.5 text-success" /> Copiado</> : <><Copy className="size-3.5" /> Copiar</>}
                      </button>
                    </figcaption>
                    <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{g.ejemplo.texto}</p>
                  </figure>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

/* ---------- 3. Mitos: el mito se tacha y aparece la realidad al bajar ---------- */
function Mitos() {
  return (
    <section id="mitos" aria-labelledby="mitos-t" className="scroll-mt-36">
      <Cabeza n={3} id="mitos-t" titulo="Mitos que te hacen perder oportunidades">
        Ideas que se repiten mucho entre quienes buscan empleo y que, vistas desde dentro de un proceso de selección, no se sostienen.
      </Cabeza>
      <div className="fx-reveal mt-10 rounded-3xl border border-border bg-surface p-6 md:p-8">
        <ul data-scrub="steps" className="fx-strike space-y-7" style={{ "--n": MITOS.length } as Css}>
          {MITOS.map((x, i) => (
            <li key={x.mito} style={{ "--i": i } as Css} className="grid gap-x-5 gap-y-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.25fr)] sm:items-center">
              <span className="ent-viejo-caja text-lg font-bold text-muted-foreground"><span className="ent-viejo">«{x.mito}»</span></span>
              <ArrowRight className="ent-flecha hidden size-5 text-[#e0a800] sm:block" aria-hidden="true" />
              <span className="ent-nuevo block">
                <span className="text-lg font-extrabold text-foreground">{x.realidad}</span>
                <span className="block text-sm leading-snug text-muted-foreground">{x.d}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- 4. La mente en la búsqueda: palabras que se encienden + tarjetas + plan de la semana ---------- */
function Mente() {
  const palabras = FRASE.split(" ");
  return (
    <section id="mente" aria-labelledby="mente-t" className="scroll-mt-36">
      <p className="fx-reveal flex items-center gap-3 text-sm font-extrabold uppercase tracking-widest text-[#1557c4]">
        <span className="text-5xl font-extrabold leading-none text-transparent [-webkit-text-stroke:1.5px_#1d6ff2] md:text-6xl">04</span> Paso 4
      </p>
      <h2 id="mente-t" data-scrub="steps" aria-label={FRASE} className="fx-words mt-3 max-w-4xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]" style={{ "--n": palabras.length } as Css}>
        {palabras.map((w, i) => <span key={i} aria-hidden="true" style={{ "--i": i } as Css} className={i >= 3 ? "text-[#1557c4]" : undefined}>{w}{" "}</span>)}
      </h2>
      <p className="fx-reveal mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">Buscar trabajo también es un trabajo, con su carga emocional. Esto es lo que la psicología ha encontrado que ayuda a sostenerlo.</p>

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] lg:items-start">
        <ul data-fx-seen className="fx-cards grid gap-3 sm:grid-cols-2">
          {MENTE.map((m, i) => (
            <li key={m.t} className={`fx-flip fx-tilt rounded-3xl border border-border bg-surface p-5 ${i === 0 ? "sm:col-span-2" : ""}`} style={{ animationDelay: `${i * 110}ms` }}>
              <div className="flex items-center justify-between gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-[#0a2f5c] text-[#ffd84d]"><Brain className="size-5" aria-hidden="true" /></span>
                <span className="text-3xl font-extrabold text-[#0a2f5c]/10">{i + 1}</span>
              </div>
              <p className="mt-3 text-lg font-extrabold leading-tight">{m.t}</p>
              <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{m.d}</p>
              <p className="mt-3 text-xs font-bold text-[#1557c4]">({m.fuente})</p>
            </li>
          ))}
        </ul>
        <PlanSemana />
      </div>
    </section>
  );
}

const CLAVE_SEMANA = "enlace-plan-semana";
const semanaDe = (d: Date) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toISOString().slice(0, 10); };

function PlanSemana() {
  const [hechos, setHechos] = useState<Set<number>>(() => new Set());
  useEffect(() => {
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE_SEMANA) ?? "null") as { s: string; h: number[] } | null;
      if (g && g.s === semanaDe(new Date())) setHechos(new Set(g.h));
    } catch { /* sin almacenamiento */ }
  }, []);
  const marcar = (i: number) => setHechos((h) => {
    const n = new Set(h); if (n.has(i)) n.delete(i); else n.add(i);
    try { localStorage.setItem(CLAVE_SEMANA, JSON.stringify({ s: semanaDe(new Date()), h: [...n] })); } catch { /* sin almacenamiento */ }
    return n;
  });
  const total = SEMANA.length;
  const listo = hechos.size === total;
  return (
    <div className="fx-reveal fx-right overflow-hidden rounded-3xl bg-[#0a2f5c] text-white lg:sticky lg:top-40">
      <div className="relative px-6 pb-4 pt-6">
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-16 -top-20 size-60 rounded-full bg-[#1d6ff2]/40 blur-[70px]" />
        <p className="relative flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#ffd84d]"><ListChecks className="size-4" aria-hidden="true" /> Mi semana de búsqueda</p>
        <p className="relative mt-2 text-lg font-extrabold leading-snug">Acciones que dependen de ti. Márcalas a medida que las hagas.</p>
        <p className="relative mt-1 text-sm text-white/70" aria-live="polite">{listo ? "Semana completa. Eso es avanzar, aunque todavía no llegue la llamada." : `${hechos.size} de ${total} esta semana · se reinicia el lunes`}</p>
      </div>
      <div className="h-1 bg-white/10"><div className="h-full origin-left bg-gradient-to-r from-[#ffd84d] to-[#7ee2a8] transition-transform duration-500" style={{ transform: `scaleX(${hechos.size / total})` }} /></div>
      <ul className="grid gap-1 p-3">
        {SEMANA.map((c, i) => {
          const ok = hechos.has(i);
          return (
            <li key={c}>
              <button type="button" role="checkbox" aria-checked={ok} onClick={() => marcar(i)} className={`flex w-full items-start gap-3 rounded-2xl p-3 text-left text-[15px] transition ${ok ? "bg-white/10 text-white/60" : "hover:bg-white/5"}`}>
                <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 transition duration-300 ${ok ? "scale-110 border-[#7ee2a8] bg-[#7ee2a8] text-[#0a2f5c]" : "border-white/40"}`}>{ok && <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />}</span>
                <span className={ok ? "line-through decoration-[#7ee2a8]/70" : ""}>{c}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- Herramientas ---------- */
function Herramientas() {
  const items: [string, string, string, ComponentType<{ className?: string }>][] = [
    ["/cv", "Hacer mi CV", "Listo en minutos, en PDF y Word.", FileText],
    ["/entrevista", "Preparar mi entrevista", "Preguntas, salario y nervios.", Target],
    ["/herramientas/salario-neto", "Salario neto", "Cuánto te llega de verdad.", ClipboardCheck],
    ["/herramientas/verificar-oferta", "¿Es estafa?", "Revisa una oferta dudosa.", ShieldCheck],
  ];
  return (
    <section aria-labelledby="t-herr">
      <div className="fx-reveal">
        <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#e08a00]">Para pasar a la acción</p>
        <h2 id="t-herr" className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Herramientas gratis que te ahorran tiempo</h2>
      </div>
      <div data-fx-seen className="fx-cards mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(([to, t, d, I], i) => (
          <Link key={to} to={to as "/cv"} className="fx-flip fx-tilt group rounded-3xl border border-border bg-surface p-5 hover:border-primary" style={{ animationDelay: `${i * 100}ms` }}>
            <span className="grid size-11 place-items-center rounded-2xl bg-[#e8f0fe] text-[#1557c4]"><I className="size-5" aria-hidden="true" /></span>
            <p className="mt-3 font-extrabold">{t}</p>
            <p className="mt-1 text-sm text-muted-foreground">{d}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-primary">Abrir <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden="true" /></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
