import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import {
  ArrowRight, BriefcaseBusiness, CalendarCheck, Check, CircleHelp, Copy, ExternalLink, HandCoins, Handshake, Hourglass, Lightbulb, ListChecks, Lock,
  Map as MapIcon, MessageCircleQuestion, Mic, Plus, Radar, Search, ShieldCheck, Sparkles, Target, TrendingDown, TriangleAlert, Trophy, Wind, Wrench, X, XCircle,
} from "lucide-react";

import { Entrevista } from "@/components/cv/Entrevista";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { brutoParaNeto } from "@/lib/calculos";
import { iniciarFx } from "@/lib/fx-pagina";
import { ROLES, rolDe, type Rol } from "@/lib/cv-ayuda";
import { slug } from "@/lib/empleos";
import { CONSEJOS_DIA, GENERALES, POR_ROL, type Pregunta } from "@/lib/entrevista";
import { DERECHOS, FORMATOS, HISTORIA, PARA_ELLOS, PLANES, REVISADO } from "@/lib/entrevista-preparar";
import { contarEntrevista } from "@/lib/entrevista-uso";
import { ANTES_DE_ACEPTAR, ERRORES_SALARIO, SITUACIONES, rangoSugerido, type Situacion } from "@/lib/negociar";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { PLUS_ACTIVO } from "@/lib/plus-flag";
import { MIN_CALCULO, MIN_RANGO, MINIMO_GRANDE, TEXTO_NIVEL, fetchObservaciones, filtrar, pesos, resumir } from "@/lib/radar-salarial";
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

const PASOS = [
  { id: "plan", n: 1, t: "Tu plan", c: "Plan" },
  { id: "preguntas", n: 2, t: "Las preguntas", c: "Preguntas" },
  { id: "formatos", n: 3, t: "Tipos de entrevista", c: "Tipos" },
  { id: "nervios", n: 4, t: "Los nervios", c: "Nervios" },
  { id: "salario", n: 5, t: "El salario", c: "Salario" },
  { id: "derechos", n: 6, t: "Tus derechos", c: "Derechos" },
] as const;

const TOTAL_PREGUNTAS = GENERALES.length + Object.values(POR_ROL).reduce((a, l) => a + l.length, 0);
const CINTA = [...GENERALES.map((q) => q.p), ...Object.values(POR_ROL).map((l) => l[0]?.p).filter(Boolean) as string[]]
  .map((p) => p.replace(/\s*\(.*?\)\s*/g, " ").trim())
  .filter((p) => p.length <= 70);

function CentroEntrevista() {
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/entrevista" });
  const [texto, setTexto] = useState(s.q ?? "");
  const [practicar, setPracticar] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const [activo, setActivo] = useState<string>("plan");
  const barraPasos = useRef<HTMLDivElement>(null);

  // El puesto escrito se guarda en la dirección (para compartir y para volver) con un pequeño retraso.
  useEffect(() => { setTexto(s.q ?? ""); }, [s.q]);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const q = texto.trim() || undefined;
      if (q !== s.q) void navigate({ search: (p) => ({ ...p, q, rol: undefined }), replace: true, resetScroll: false });
    }, 450);
    return () => window.clearTimeout(t);
  }, [texto, s.q, navigate]);

  // Efectos de la página (aparecer, scroll, inclinación, portada que queda detrás).
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);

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
  useEffect(() => { // en el celular, la pastilla activa se centra sola
    const caja = barraPasos.current; const el = caja?.querySelector<HTMLElement>('[aria-current="step"]');
    if (caja && el && caja.scrollWidth > caja.clientWidth) caja.scrollTo({ left: el.offsetLeft - (caja.clientWidth - el.clientWidth) / 2, behavior: "smooth" });
  }, [activo]);

  const rol = useMemo<Rol | null>(() => (s.rol ? ROLES.find((r) => r.id === s.rol) ?? null : s.q ? rolDe({ puesto: s.q, experiencia: [] }) : null), [s.rol, s.q]);
  // Conteo anónimo: qué se usa y para qué área. No sale nada de lo que la persona escribe.
  useEffect(() => { contarEntrevista("entro"); }, []);
  useEffect(() => { if (rol) contarEntrevista("puesto", rol.id); }, [rol]);
  const abrirPractica = () => { contarEntrevista("practico", rol?.id); setPracticar(true); };
  const conAyuda = PLUS_ACTIVO || PAGOS_ACTIVOS || s.vista === "1";
  const elegirRol = (r: Rol) => void navigate({ search: (p) => ({ ...p, rol: p.rol === r.id ? undefined : r.id }), replace: true, resetScroll: false });

  return (
    <div ref={raiz} className="min-h-screen bg-[#06142a] text-foreground">
      <Header />

      {/* ---------- Portada: entrada en cascada + tarjetas que flotan + números que cuentan + profundidad ---------- */}
      <section data-fx-stack-first data-fx-depth className="relative overflow-hidden bg-[#0a2f5c] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="fx-blob absolute -right-32 -top-40 size-[34rem] rounded-full bg-[#1d6ff2]/35 blur-[110px]" />
          <div className="fx-blob absolute -bottom-40 left-[20%] size-[26rem] rounded-full bg-[#ffd84d]/15 blur-[110px] [animation-delay:-6s]" />
          <div className="fx-blob absolute left-[-10rem] top-1/3 size-[22rem] rounded-full bg-[#5aa0ff]/20 blur-[100px] [animation-delay:-11s]" />
          <div className="absolute inset-0 opacity-[.07] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_at_75%_40%,#000,transparent_70%)]" />
        </div>

        <div className="relative mx-auto grid max-w-6xl gap-10 px-5 pb-24 pt-10 sm:px-6 md:pt-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,.92fr)] lg:items-center lg:gap-6 lg:pb-28">
          <div className="min-w-0">
            <p className="fx-up inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#ffd84d] ring-1 ring-white/15"><Target className="size-3.5" aria-hidden="true" /> Centro de preparación</p>
            <h1 className="fx-up mt-4 text-balance text-[2.6rem] font-extrabold leading-[1.02] tracking-tight [animation-delay:.1s] sm:text-6xl lg:text-[4.1rem]">
              Llega a tu entrevista{" "}
              <span className="relative inline-block whitespace-nowrap text-[#ffd84d]">preparado.
                <svg aria-hidden="true" viewBox="0 0 300 20" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full sm:-bottom-3 sm:h-4"><path className="ent-trazo" d="M4 14 C 70 4, 150 4, 296 10" fill="none" stroke="#ffd84d" strokeWidth="5" strokeLinecap="round" /></svg>
              </span>
            </h1>
            <p className="fx-up mt-6 max-w-xl text-lg leading-relaxed text-white/80 [animation-delay:.2s]">
              {s.empresa ? <>Para tu entrevista en <b className="text-white">{s.empresa}</b>: qué</> : "Qué"} te van a preguntar, cómo responder, cuánto pedir de salario y qué no te pueden exigir. Gratis y sin registro.
            </p>

            <div className="fx-up [animation-delay:.3s]">
              <label className="mt-7 flex h-14 items-center gap-3 rounded-2xl bg-white px-4 text-foreground shadow-[0_24px_50px_-20px_rgba(0,0,0,.6)] transition focus-within:ring-4 focus-within:ring-[#ffd84d]/60">
                <Search className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <span className="sr-only">Puesto de la entrevista</span>
                <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="¿Para qué puesto es? Ej.: cajera, auxiliar…" className="h-full w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground" autoComplete="off" enterKeyHint="done" />
                {texto && <button type="button" onClick={() => setTexto("")} aria-label="Borrar puesto" className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-muted"><X className="size-4" /></button>}
              </label>
              <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden" role="group" aria-label="Tipo de puesto">
                {ROLES.map((r) => (
                  <button key={r.id} type="button" aria-pressed={rol?.id === r.id} onClick={() => elegirRol(r)} className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition duration-300 ${rol?.id === r.id ? "scale-105 bg-[#ffd84d] text-[#0a2f5c] ring-[#ffd84d] shadow-[0_8px_20px_-8px_rgba(255,216,77,.8)]" : "bg-white/10 text-white ring-white/20 hover:-translate-y-0.5 hover:bg-white/20"}`}>{corto(r)}</button>
                ))}
              </div>
            </div>

            <div className="fx-up mt-7 flex flex-wrap gap-3 [animation-delay:.4s]">
              <button type="button" onClick={abrirPractica} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c] shadow-[0_12px_24px_-12px_rgba(255,216,77,.9)]"><Mic className="size-4" aria-hidden="true" /> Practicar ahora</button>
              <a href="#salario" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold text-white ring-1 ring-white/25 hover:bg-white/20"><HandCoins className="size-4" aria-hidden="true" /> Cuánto pedir de salario</a>
            </div>

            <dl className="fx-up mt-9 grid max-w-xl grid-cols-2 gap-x-6 gap-y-4 border-t border-white/15 pt-6 [animation-delay:.5s] sm:grid-cols-4">
              {[
                [TOTAL_PREGUNTAS, "preguntas explicadas"],
                [ROLES.length, "áreas de trabajo"],
                [FORMATOS.length, "tipos de entrevista"],
                [SITUACIONES.length, "frases para el salario"],
              ].map(([n, t]) => (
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
        {/* Cinta infinita de preguntas */}
        <div className="fx-marquee rounded-t-[40px] bg-[#ffd84d] py-4 text-[#0a2f5c]" aria-label="Algunas preguntas que vas a escuchar">
          <ul>
            {[...CINTA, ...CINTA].map((p, i) => (
              <li key={i} aria-hidden={i >= CINTA.length || undefined} className="flex shrink-0 items-center gap-3 px-4 text-[15px] font-extrabold md:text-base">
                <Sparkles className="size-4 shrink-0 opacity-60" aria-hidden="true" /> «{p}»
              </li>
            ))}
          </ul>
        </div>

        {/* Barra de pasos pegada arriba + barra de avance */}
        <div className="sticky z-40 border-b border-border/70 bg-background/85 backdrop-blur-md" style={{ top: "var(--hdr, 64px)" }}>
          <nav aria-label="Pasos de la preparación" className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-2.5 sm:px-6">
            <div ref={barraPasos} className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {PASOS.map((p) => (
                <a key={p.id} href={`#${p.id}`} aria-current={activo === p.id ? "step" : undefined} className={`inline-flex shrink-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-sm font-bold transition duration-300 ${activo === p.id ? "bg-[#0a2f5c] text-white shadow-[0_8px_20px_-10px_rgba(10,47,92,.8)]" : "text-muted-foreground hover:bg-surface hover:text-foreground"}`}>
                  <span className={`grid size-6 place-items-center rounded-full text-xs font-extrabold transition ${activo === p.id ? "bg-[#ffd84d] text-[#0a2f5c]" : "bg-muted text-foreground"}`}>{p.n}</span>
                  <span className="sm:hidden">{p.c}</span><span className="hidden sm:inline">{p.t}</span>
                </a>
              ))}
            </div>
            <button type="button" onClick={abrirPractica} aria-label="Practicar ahora" className="fx-btn inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#ffd84d] px-3 text-sm font-extrabold text-[#0a2f5c] sm:px-4"><Mic className="size-4" aria-hidden="true" /><span className="hidden sm:inline">Practicar</span></button>
          </nav>
          <div className="h-[3px]"><div data-fx-progreso className="h-full origin-left bg-gradient-to-r from-[#1d6ff2] via-[#5aa0ff] to-[#ffd84d]" style={{ transform: "scaleX(0)" }} /></div>
        </div>

        <main className="mx-auto max-w-6xl space-y-24 px-5 py-16 sm:px-6 md:space-y-32 md:py-20">
          <Plan empresa={s.empresa} />
          <Preguntas rol={rol} onPracticar={abrirPractica} />
          <Formatos />
          <Nervios />
          <Salario puesto={s.q ?? (rol ? corto(rol) : "")} />
          <Derechos />
          {conAyuda && <Suspense fallback={null}><EnEntrevista rol={rol?.id ?? ""} vista={s.vista === "1"} /></Suspense>}

          {/* Cierre: zoom que se abre */}
          <section data-scrub className="fx-zoom relative overflow-hidden bg-[#0a2f5c] px-7 py-10 text-white md:px-12 md:py-14">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-[#1d6ff2]/40 blur-[90px]" />
            <div className="relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="fx-zoom-text">
                <h2 className="text-balance text-3xl font-extrabold tracking-tight md:text-4xl">¿Todavía buscando la entrevista?</h2>
                <p className="mt-3 max-w-xl text-lg text-white/80">Arma tu CV gratis y aplica a vacantes reales. También puedes ver solo las que dicen cuánto pagan.</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link to="/vacantes" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c]">Ver vacantes <ArrowRight className="size-4" /></Link>
                  <Link to="/cv" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20">Hacer mi CV</Link>
                </div>
              </div>
              <div aria-hidden="true" className="fx-zoom-art relative mx-auto hidden size-44 place-items-center md:grid">
                <svg viewBox="0 0 200 200" className="fx-orbit absolute inset-0 size-full"><circle cx="100" cy="100" r="94" fill="none" stroke="#ffd84d" strokeOpacity=".5" strokeWidth="2" strokeDasharray="4 10" /></svg>
                <span className="grid size-28 place-items-center rounded-full bg-[#ffd84d] text-[#0a2f5c] shadow-[0_20px_50px_-15px_rgba(255,216,77,.8)]"><BriefcaseBusiness className="size-12" /></span>
              </div>
            </div>
          </section>
        </main>
      </div>
      <div className="relative z-10"><Footer /></div>
      {practicar && <Entrevista rol={rol} onCerrar={() => setPracticar(false)} />}
    </div>
  );
}

/* ---------- Tarjetas que flotan en la portada (solo pantalla grande) ---------- */
function Escenario() {
  const q = GENERALES[0]!;
  const ejemploNeto = 25000;
  const ejemploBruto = Math.ceil(brutoParaNeto(ejemploNeto) / 500) * 500;
  const C = 2 * Math.PI * 22;
  return (
    <div aria-hidden="true" className="relative hidden h-[470px] select-none lg:block">
      <div className="fx-depth-back absolute inset-0 grid place-items-center">
        <svg viewBox="0 0 400 400" className="fx-orbit size-[420px] opacity-50"><circle cx="200" cy="200" r="190" fill="none" stroke="#8ec1ff" strokeOpacity=".45" strokeWidth="1.5" strokeDasharray="3 9" /><circle cx="200" cy="200" r="130" fill="none" stroke="#ffd84d" strokeOpacity=".25" strokeWidth="1.5" strokeDasharray="2 12" /></svg>
      </div>
      <div className="fx-depth-front absolute inset-0">
        {/* Pregunta con cronómetro */}
        <div className="fx-pop absolute left-0 top-14 z-10 w-[290px] rounded-3xl bg-white p-5 text-[#0a2f5c] shadow-[0_40px_80px_-30px_rgba(0,0,0,.7)] [animation-delay:.55s,1.3s]">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-[#e8f0fe] px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#1557c4]">Pregunta 1 de 10</span>
            <span className="relative grid size-14 place-items-center">
              <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90"><circle cx="28" cy="28" r="22" fill="none" stroke="#e8edf5" strokeWidth="5" /><circle className="fx-ring" cx="28" cy="28" r="22" fill="none" stroke="#1d6ff2" strokeWidth="5" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * .25} style={{ "--fx-c": C } as Css} /></svg>
              <span className="text-xs font-extrabold tabular-nums">1:30</span>
            </span>
          </div>
          <p className="mt-1 text-2xl font-extrabold leading-tight">«{q.p}»</p>
          <p className="mt-3 rounded-2xl bg-[#f4f6f9] p-3 text-[13px] leading-snug text-[#3b4a63]"><b className="text-[#1557c4]">Qué buscan:</b> {q.buscan}</p>
        </div>
        {/* Método STAR */}
        <div className="fx-pop absolute right-0 top-0 w-[200px] rounded-3xl bg-[#ffd84d] p-5 text-[#0a2f5c] shadow-[0_30px_60px_-25px_rgba(0,0,0,.6)] [animation-delay:.8s,2s]">
          <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider"><Lightbulb className="size-3.5" /> Tu historia en 4 partes</p>
          <ul className="mt-3 space-y-2.5 text-[13px] font-bold">
            {["Qué pasó", "Qué te tocaba", "Qué hiciste tú", "Qué lograste"].map((t, i) => (
              <li key={t}><span>{i + 1}. {t}</span><span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[#0a2f5c]/15"><span className="fx-bar block h-full rounded-full bg-[#0a2f5c]" style={{ width: `${100 - i * 12}%`, animationDelay: `${1.2 + i * .25}s` }} /></span></li>
            ))}
          </ul>
        </div>
        {/* Piso salarial */}
        <div className="fx-pop absolute bottom-0 right-0 w-[240px] rounded-3xl bg-white/10 p-5 text-white ring-1 ring-white/25 backdrop-blur-xl [animation-delay:1.05s,2.6s]">
          <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#8ec1ff]"><ShieldCheck className="size-3.5" /> Tu piso salarial</p>
          <p className="mt-2 text-sm text-white/75">Para que te lleguen {pesos(ejemploNeto)}, pide al menos</p>
          <p className="text-3xl font-extrabold tabular-nums text-[#ffd84d]">{pesos(ejemploBruto)}</p>
          <p className="mt-1 text-[11px] text-white/55">Ejemplo con descuentos de ley</p>
        </div>
        {/* Respira */}
        <div className="fx-pop absolute bottom-14 left-4 inline-flex items-center gap-3 rounded-full bg-[#06142a]/70 py-2.5 pl-3 pr-5 text-sm font-bold text-white ring-1 ring-white/15 backdrop-blur [animation-delay:1.3s,3.1s]">
          <span className="relative grid size-7 place-items-center"><span className="ent-ola !inset-0" /><Wind className="size-4 text-[#8ec1ff]" /></span> Respira 4 · 4 · 6
        </div>
      </div>
    </div>
  );
}

/* ---------- Encabezado de cada paso ---------- */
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

/* ---------- Pestañas: todo el texto queda en la página (también para Google) y se enseña un panel a la vez ---------- */
function Pestanas({ id, etiqueta, items, inicial = 0 }: { id: string; etiqueta: string; items: { id: string; t: ReactNode; panel: ReactNode }[]; inicial?: number }) {
  const [k, setK] = useState(inicial);
  const caja = useRef<HTMLDivElement>(null);
  const tecla = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (k + d + items.length) % items.length;
    setK(n);
    caja.current?.querySelectorAll<HTMLElement>('[role="tab"]')[n]?.focus();
  };
  return (
    <div>
      <div ref={caja} role="tablist" aria-label={etiqueta} onKeyDown={tecla} className="flex flex-wrap gap-2">
        {items.map((x, i) => (
          <button key={x.id} type="button" role="tab" id={`${id}-t-${x.id}`} aria-controls={`${id}-p-${x.id}`} aria-selected={i === k} tabIndex={i === k ? 0 : -1} onClick={() => setK(i)} className={`min-h-11 rounded-full px-4 text-left text-[15px] font-bold transition ${i === k ? "bg-[#0a2f5c] text-white" : "bg-[#e8f0fe] text-[#0a2f5c] hover:bg-[#d6e5fd]"}`}>{x.t}</button>
        ))}
      </div>
      {items.map((x, i) => <div key={x.id} role="tabpanel" id={`${id}-p-${x.id}`} aria-labelledby={`${id}-t-${x.id}`} hidden={i !== k} className="mt-4">{x.panel}</div>)}
    </div>
  );
}

/* ---------- 1. Tu plan según el tiempo que queda ---------- */
function Plan({ empresa }: { empresa?: string }) {
  return (
    <section id="plan" aria-labelledby="plan-t" className="scroll-mt-36">
      <Cabeza n={1} id="plan-t" titulo="¿Cuándo es tu entrevista?">Según el tiempo que tengas, esto es lo que más te conviene hacer.</Cabeza>
      <div className="fx-reveal mt-8 rounded-3xl border border-border bg-surface p-5 md:p-7">
        <Pestanas id="plan" etiqueta="Cuándo es la entrevista" inicial={1} items={PLANES.map((p) => ({ id: p.id, t: p.t, panel: (
          <>
            <p className="text-muted-foreground">{p.nota} {empresa && <Link to="/empresa/$id" params={{ id: slug(empresa) }} className="font-semibold text-primary underline">Ver el perfil de {empresa}</Link>}</p>
            <ol className="mt-4 grid gap-x-8 gap-y-3 md:grid-cols-2">
              {p.pasos.map((x, i) => (
                <li key={x.t} className="flex gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#ffd84d] text-sm font-extrabold tabular-nums text-[#0a2f5c]">{i + 1}</span>
                  <span className="pt-0.5 leading-relaxed">{x.t} {x.a && <a href={`#${x.a}`} className="whitespace-nowrap font-semibold text-primary underline">Ir a esa parte</a>}</span>
                </li>
              ))}
            </ol>
          </>
        ) }))} />
      </div>
      <ListaDelDia />
      <div className="fx-reveal mt-6 flex gap-4 rounded-3xl border border-border bg-surface p-6">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#0f7a43] text-white"><CalendarCheck className="size-5" aria-hidden="true" /></span>
        <div>
          <h3 className="text-lg font-extrabold">Cuando salgas</h3>
          <p className="mt-1 leading-relaxed text-muted-foreground">Agradece el tiempo con un mensaje corto ese mismo día y anota la fecha en <Link to="/guardadas" search={{ ver: "postulaciones" } as never} className="font-semibold text-primary underline">Mis aplicaciones</Link>. A los 5 días sin respuesta te damos el mensaje de seguimiento. Si te dicen que no, pregunta con respeto qué podrías mejorar.</p>
          <div className="mt-3"><Copiar texto={GRACIAS} etiqueta="Copiar mensaje de agradecimiento" /></div>
        </div>
      </div>
    </section>
  );
}
const GRACIAS = "Buenas tardes, [nombre]. Gracias por la entrevista de hoy para el puesto de [puesto]. Me interesó lo que me contó sobre [algo que te dijeron]. Quedo pendiente de los próximos pasos. Saludos, [tu nombre].";

const LISTA = "enlace-entrevista-lista";
/* Lista del día que la persona puede ir marcando */
function ListaDelDia() {
  const [hechos, setHechos] = useState<Set<number>>(() => new Set());
  // Lo marcado se queda en este equipo por ese día, por si cierra la página.
  const hoy = () => new Date().toLocaleDateString("en-CA");
  useEffect(() => { try { const g = JSON.parse(localStorage.getItem(LISTA) ?? "null") as { dia?: string; m?: number[] } | null; if (g?.dia === hoy() && Array.isArray(g.m)) setHechos(new Set(g.m)); } catch { /* sin almacenamiento */ } }, []);
  const total = CONSEJOS_DIA.length;
  const listo = hechos.size === total;
  const marcar = (i: number) => {
    const n = new Set(hechos); if (n.has(i)) n.delete(i); else n.add(i);
    setHechos(n);
    try { localStorage.setItem(LISTA, JSON.stringify({ dia: hoy(), m: [...n] })); } catch { /* sin almacenamiento */ }
  };
  return (
    <div className="fx-reveal mt-6 overflow-hidden rounded-3xl border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
        <p className="flex items-center gap-2 font-extrabold"><ListChecks className="size-5 text-[#1557c4]" aria-hidden="true" /> El día de la entrevista: márcalo antes de salir</p>
        <p className="text-sm font-bold tabular-nums text-muted-foreground" aria-live="polite">{listo ? "¡Todo listo! Ve con calma." : `${hechos.size} de ${total} listos`}</p>
      </div>
      <div className="h-1 bg-muted"><div className="h-full origin-left bg-gradient-to-r from-[#0f7a43] to-[#3ddc84] transition-transform duration-500" style={{ transform: `scaleX(${hechos.size / total})` }} /></div>
      <ul className="grid gap-1 p-3 sm:grid-cols-2">
        {CONSEJOS_DIA.map((c, i) => {
          const ok = hechos.has(i);
          return (
            <li key={c}>
              <button type="button" role="checkbox" aria-checked={ok} onClick={() => marcar(i)} className={`flex w-full items-start gap-3 rounded-2xl p-3 text-left text-[15px] transition ${ok ? "bg-[#0f7a43]/8 text-muted-foreground" : "hover:bg-background"}`}>
                <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 transition duration-300 ${ok ? "scale-110 border-[#0f7a43] bg-[#0f7a43] text-white" : "border-border"}`}>{ok && <Check className="size-3.5" aria-hidden="true" />}</span>
                <span className={ok ? "line-through decoration-[#0f7a43]/60" : ""}>{c}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- 2. Las preguntas: tarjetas que se voltean + preguntas que entran desde la derecha ---------- */
const STAR = [
  { t: "Qué pasó", d: "La situación, en una frase.", I: MapIcon },
  { t: "Qué te tocaba", d: "Tu responsabilidad.", I: Target },
  { t: "Qué hiciste tú", d: "Lo que hiciste, no el equipo.", I: Wrench },
  { t: "Qué lograste", d: "El resultado, con un número si puedes.", I: Trophy },
];

function Preguntas({ rol, onPracticar }: { rol: Rol | null; onPracticar: () => void }) {
  const delPuesto = rol ? POR_ROL[rol.id] ?? [] : [];
  return (
    <section id="preguntas" aria-labelledby="preg-t" className="scroll-mt-36">
      <Cabeza n={2} id="preg-t" titulo="Las preguntas que más hacen"
        accion={<button type="button" onClick={onPracticar} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#0a2f5c] px-5 font-bold text-white"><Mic className="size-4" aria-hidden="true" /> Practicar con cronómetro</button>}>
        Toca cada una para ver qué buscan con ella y cómo responder. {rol ? <>Arriba van las de <b className="text-foreground">{rol.nombre.toLowerCase()}</b>.</> : "Escribe tu puesto arriba para ver también las de tu área."}
      </Cabeza>

      <div className="fx-reveal relative mt-10 overflow-hidden rounded-[2rem] bg-[#ffd84d] p-6 text-[#0a2f5c] md:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-white/30 blur-2xl" />
        <p className="relative flex items-center gap-2 text-lg font-extrabold md:text-xl"><Lightbulb className="size-5" aria-hidden="true" /> El truco para casi todas: cuenta una historia en 4 partes</p>
        <ol data-fx-seen className="fx-cards relative mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STAR.map(({ t, d, I }, i) => (
            <li key={t} className="fx-flip fx-tilt rounded-2xl bg-white p-4 shadow-[0_16px_30px_-22px_rgba(10,47,92,.6)]" style={{ animationDelay: `${i * 110}ms` }}>
              <div className="flex items-center justify-between"><span className="grid size-10 place-items-center rounded-xl bg-[#0a2f5c] text-[#ffd84d]"><I className="size-5" aria-hidden="true" /></span><span className="text-3xl font-extrabold text-[#0a2f5c]/15">{i + 1}</span></div>
              <p className="mt-3 text-base font-extrabold leading-tight sm:text-lg">{t}</p>
              <p className="text-sm text-[#3b4a63]">{d}</p>
              <p className="mt-3 border-t border-[#0a2f5c]/10 pt-3 text-[15px] leading-snug">«{HISTORIA[i]}»</p>
            </li>
          ))}
        </ol>
        <p className="relative mt-4 text-sm font-semibold text-[#5a4300]">En Gestión Humana se conoce como método STAR. Prepara 2 o 3 historias tuyas y te sirven para casi todas las preguntas.</p>
      </div>

      {delPuesto.length > 0 && <Lista key={`rol-${rol!.id}`} titulo={`Para ${corto(rol!).toLowerCase()}`} preguntas={delPuesto} destacado />}
      <Lista titulo="En casi todas las entrevistas" preguntas={GENERALES} />
      <p className="mt-4 text-sm text-muted-foreground">Las respuestas de ejemplo son de personas inventadas, para que veas la forma. Cuenta siempre tus propios datos.</p>

      <div className="fx-reveal mt-10 rounded-3xl border border-border bg-surface p-6 md:p-8">
        <h3 className="flex items-center gap-2.5 text-xl font-extrabold"><MessageCircleQuestion className="size-6 text-[#1557c4]" aria-hidden="true" /> Lo que puedes preguntar tú</h3>
        <p className="mt-1 text-muted-foreground">Escoge dos. También te ayudan a decidir si te conviene ese trabajo.</p>
        <ul className="mt-5 grid gap-x-8 gap-y-5 md:grid-cols-2">{PARA_ELLOS.map((x) => <li key={x.p} className="border-t border-border pt-4"><p className="font-bold leading-snug">«{x.p}»</p><p className="mt-1 text-[15px] text-muted-foreground">{x.dice}</p></li>)}</ul>
      </div>
    </section>
  );
}

/** Dos columnas independientes: al abrir una pregunta no queda un hueco al lado, y en el celular se mantiene el orden. */
const enDos = <T,>(l: T[]): [T, number][][] => { const x = l.map((q, i): [T, number] => [q, i]), m = Math.ceil(l.length / 2); return [x.slice(0, m), x.slice(m)]; };

function Lista({ titulo, preguntas, destacado }: { titulo: string; preguntas: Pregunta[]; destacado?: boolean }) {
  return (
    <div className="mt-10">
      <h3 className={`flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider ${destacado ? "text-[#1557c4]" : "text-muted-foreground"}`}>
        {destacado && <span className="ent-punto size-2 rounded-full bg-[#1d6ff2]" aria-hidden="true" />}{titulo}
      </h3>
      <div className="mt-4 grid items-start gap-3 lg:grid-cols-2">
        {enDos(preguntas).map((l, c) => (
          <ul key={c} data-fx-seen className="fx-qlist grid gap-3">
            {l.map(([q, i]) => <PreguntaItem key={q.id} q={q} n={i + 1} destacado={destacado} i={i} />)}
          </ul>
        ))}
      </div>
    </div>
  );
}

function PreguntaItem({ q, n, i, destacado }: { q: Pregunta; n: number; i: number; destacado?: boolean }) {
  const [abierta, setAbierta] = useState(false);
  const id = `resp-${q.id}`;
  return (
    <li style={{ "--i": Math.min(i, 8) } as Css} className="self-start">
      <div data-open={abierta} className={`ent-q rounded-2xl border bg-surface transition-shadow duration-300 ${destacado ? "border-[#1d6ff2]/40" : "border-border"}`}>
        <button type="button" aria-expanded={abierta} aria-controls={id} onClick={() => setAbierta((a) => !a)} className="flex w-full items-center gap-4 px-5 py-4 text-left">
          <span className={`grid size-9 shrink-0 place-items-center rounded-xl text-sm font-extrabold tabular-nums ${destacado ? "bg-[#1d6ff2] text-white" : "bg-[#e8f0fe] text-[#1557c4]"}`}>{String(n).padStart(2, "0")}</span>
          <span className="flex-1 font-bold leading-snug">«{q.p}»</span>
          <span className="ent-q-mas grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"><Plus className="size-4" aria-hidden="true" /></span>
        </button>
        <div id={id} className="fx-acc" inert={!abierta}>
          <div>
            <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
              <div className="rounded-2xl bg-background p-4"><p className="text-xs font-extrabold uppercase tracking-wide text-[#1557c4]">Qué buscan</p><p className="mt-1 text-[15px] leading-relaxed">{q.buscan}</p></div>
              <div className="rounded-2xl bg-[#ffd84d]/20 p-4"><p className="text-xs font-extrabold uppercase tracking-wide text-[#6b5000]">Cómo responder</p><p className="mt-1 text-[15px] leading-relaxed">{q.como}</p>{q.tipo === "salario" && <a href="#salario" className="mt-2 inline-block text-sm font-bold text-primary underline">Calcula tu rango</a>}</div>
              {q.ejemplo && <div className="rounded-2xl border border-border p-4 sm:col-span-2"><p className="text-xs font-extrabold uppercase tracking-wide text-[#0f7a43]">Así puede sonar</p><p className="mt-1 text-[15px] leading-relaxed">«{q.ejemplo}»</p></div>}
              {q.evita && <p className="flex gap-2 text-[15px] leading-relaxed sm:col-span-2"><XCircle className="mt-1 size-4 shrink-0 text-[#c27803]" aria-hidden="true" /><span><b>Evita:</b> {q.evita}</span></p>}
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

/* ---------- 3. Tipos de entrevista ---------- */
function Formatos() {
  return (
    <section id="formatos" aria-labelledby="form-t" className="scroll-mt-36">
      <Cabeza n={3} id="form-t" titulo="¿Cómo va a ser la entrevista?">Si no te lo dijeron, pregúntalo cuando te citen. La preparación cambia.</Cabeza>
      <div className="fx-reveal mt-8 rounded-3xl border border-border bg-surface p-5 md:p-7">
        <Pestanas id="form" etiqueta="Tipo de entrevista" items={FORMATOS.map((f) => ({ id: f.id, t: f.t, panel: (
          <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <div>
              <p className="text-lg leading-relaxed">{f.que}</p>
              <p className="mt-4 flex gap-2 rounded-2xl bg-[#fff4cc] p-4 text-[15px] leading-relaxed text-[#5a4300]"><TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{f.ojo}</p>
            </div>
            <ul className="space-y-3">{f.haz.map((x) => <li key={x} className="flex gap-3 leading-relaxed"><Check className="mt-1 size-4 shrink-0 text-[#0f7a43]" aria-hidden="true" />{x}</li>)}</ul>
          </div>
        ) }))} />
      </div>
    </section>
  );
}

/* ---------- 4. Los nervios: palabras que se encienden + pensamientos que se tachan ---------- */
const FASES = [{ t: "Inhala por la nariz", s: 4 }, { t: "Sostén el aire", s: 4 }, { t: "Bota el aire despacio", s: 6 }] as const;
const VUELTAS = 4;
const PENSAMIENTOS = [
  { viejo: "Estoy nervioso", nuevo: "Estoy entusiasmado", d: "El cuerpo se siente igual. En un estudio de Harvard, quienes se lo dijeron así rindieron mejor que quienes intentaron calmarse." },
  { viejo: "Me voy a quedar en blanco", nuevo: "Ya lo practiqué en voz alta", d: "Lo que ya dijiste una vez sale más fácil la segunda." },
  { viejo: "Me están examinando", nuevo: "Es una conversación", d: "Tú también estás viendo si esa empresa te conviene." },
  { viejo: "No puedo calmarme", nuevo: "Boto el aire despacio", d: "Botar el aire más lento de lo que lo tomas calma el cuerpo." },
];
const TITULO_NERVIOS = "Los nervios son normales. Solo hay que bajarles el volumen.";

function Nervios() {
  const [activo, setActivo] = useState(false);
  const [paso, setPaso] = useState(0);
  const reloj = useRef(0);
  useEffect(() => {
    if (!activo) return;
    if (paso >= FASES.length * VUELTAS) { setActivo(false); return; }
    reloj.current = window.setTimeout(() => setPaso((p) => p + 1), FASES[paso % FASES.length]!.s * 1000);
    return () => window.clearTimeout(reloj.current);
  }, [activo, paso]);
  const empezar = () => { contarEntrevista("respiro"); setPaso(0); setActivo(true); };
  const fase = FASES[paso % FASES.length]!;
  const terminado = !activo && paso >= FASES.length * VUELTAS;
  const grande = activo && paso % FASES.length !== 2;
  const vuelta = Math.floor(paso / FASES.length);
  const palabras = TITULO_NERVIOS.split(" ");
  const C = 2 * Math.PI * 96;

  return (
    <section id="nervios" aria-labelledby="nerv-t" className="scroll-mt-36">
      <p className="fx-reveal flex items-center gap-3 text-sm font-extrabold uppercase tracking-widest text-[#1557c4]">
        <span className="text-5xl font-extrabold leading-none text-transparent [-webkit-text-stroke:1.5px_#1d6ff2] md:text-6xl">04</span> Paso 4
      </p>
      <h2 id="nerv-t" data-scrub="steps" aria-label={TITULO_NERVIOS} className="fx-words mt-3 max-w-4xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]" style={{ "--n": palabras.length } as Css}>
        {palabras.map((w, i) => <span key={i} aria-hidden="true" style={{ "--i": i } as Css} className={i >= 4 ? "text-[#1557c4]" : undefined}>{w}{" "}</span>)}
      </h2>
      <p className="fx-reveal mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">Antes de una entrevista el cuerpo se activa: el corazón se acelera y las manos sudan. Es la misma energía que te ayuda a concentrarte. No hay que eliminarla.</p>

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] lg:items-start">
        <div className="fx-reveal fx-left rounded-3xl border border-border bg-surface p-6 md:p-8">
          <p className="text-sm font-extrabold uppercase tracking-wider text-muted-foreground">Cambia lo que te dices</p>
          <ul data-scrub="steps" className="fx-strike mt-5 space-y-6" style={{ "--n": PENSAMIENTOS.length } as Css}>
            {PENSAMIENTOS.map((x, i) => (
              <li key={x.viejo} style={{ "--i": i } as Css} className="grid gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.2fr)] sm:items-center">
                <span className="ent-viejo-caja text-lg font-bold text-muted-foreground"><span className="ent-viejo">«{x.viejo}»</span></span>
                <ArrowRight className="ent-flecha hidden size-5 text-[#e0a800] sm:block" aria-hidden="true" />
                <span className="ent-nuevo block">
                  <span className="text-lg font-extrabold text-foreground">«{x.nuevo}»</span>
                  <span className="block text-sm leading-snug text-muted-foreground">{x.d}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-6 border-t border-border pt-4 text-sm text-muted-foreground">Estudio: Brooks, A. W. (2014), <a href="https://pubmed.ncbi.nlm.nih.gov/24364682/" target="_blank" rel="noreferrer" className="font-semibold text-primary underline">Journal of Experimental Psychology: General</a>. Si la ansiedad te impide hacer tu vida normal, habla con un profesional de la salud mental.</p>
        </div>

        <div className="fx-reveal fx-right relative overflow-hidden rounded-3xl bg-[#0a2f5c] p-8 text-center text-white lg:sticky lg:top-40">
          <div aria-hidden="true" className="fx-blob pointer-events-none absolute -left-20 -top-24 size-72 rounded-full bg-[#1d6ff2]/40 blur-[80px]" />
          <p className="relative text-xs font-extrabold uppercase tracking-widest text-[#ffd84d]">Respiración guiada</p>
          <div className="relative mx-auto mt-5 grid size-56 place-items-center" aria-hidden="true">
            {activo && <><span className="ent-ola" /><span className="ent-ola [animation-delay:-2s]" /></>}
            <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90">
              <circle cx="100" cy="100" r="96" fill="none" stroke="rgb(255 255 255 / .1)" strokeWidth="4" />
              {activo && <circle key={paso} className="ent-cuenta" cx="100" cy="100" r="96" fill="none" stroke="#ffd84d" strokeWidth="4" strokeLinecap="round" strokeDasharray={C} style={{ "--fx-c": C, animationDuration: `${fase.s}s` } as Css} />}
            </svg>
            <div
              className="absolute inset-10 rounded-full bg-gradient-to-br from-[#8ec1ff] via-[#5aa0ff] to-[#1d6ff2] shadow-[0_0_70px_rgba(90,160,255,.55)] ease-in-out motion-reduce:transition-none"
              style={{ transform: grande ? "scale(1.18)" : "scale(.72)", transitionProperty: "transform", transitionDuration: activo ? `${fase.s}s` : ".6s" }}
            />
            <Wind className="relative size-9 text-white/90" />
          </div>
          <p className="relative mt-6 min-h-[1.75rem] text-xl font-extrabold" aria-live="polite">{activo ? fase.t : terminado ? "Listo. Así se entra." : "Un minuto para calmarte"}</p>
          <p className="relative mt-1 text-sm text-white/70">{activo ? `Vuelta ${vuelta + 1} de ${VUELTAS}` : "4 segundos inhalas, 4 sostienes, 6 botas el aire."}</p>
          <div className="relative mx-auto mt-4 flex max-w-[180px] gap-1.5" aria-hidden="true">
            {Array.from({ length: VUELTAS }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${terminado || i < vuelta ? "bg-[#ffd84d]" : i === vuelta && activo ? "bg-[#ffd84d]/60" : "bg-white/15"}`} />)}
          </div>
          <button type="button" onClick={activo ? () => { setActivo(false); setPaso(0); } : empezar} className="fx-btn relative mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c]">
            {activo ? "Detener" : terminado ? "Otra vez" : "Empezar"}
          </button>
        </div>
      </div>
    </section>
  );
}

/* ---------- 5. El salario ---------- */
const ICONOS_SIT = [HandCoins, CircleHelp, Hourglass, TrendingDown, Lock, Handshake];
const num = (t: string) => Number(t.replace(/[^\d]/g, "")) || 0;
const miles = (t: string) => { const n = num(t); return n ? n.toLocaleString("es-DO") : ""; };

function Salario({ puesto }: { puesto: string }) {
  const [necesito, setNecesito] = useState("");
  const q = puesto.trim();
  const datos = useQuery({ queryKey: ["radar-salarial", 3], queryFn: fetchObservaciones, staleTime: 5 * 60_000, enabled: q.length >= 3 });
  const resumen = useMemo(() => (datos.data && q.length >= 3 ? resumir(filtrar(datos.data.obs, { q })) : null), [datos.data, q]);
  const hayDatos = !!resumen && resumen.n >= MIN_CALCULO;
  const rango = hayDatos ? rangoSugerido(resumen) : null;
  const neto = num(necesito);
  const piso = neto > 0 ? Math.ceil(brutoParaNeto(neto) / 500) * 500 : 0;
  useEffect(() => { if (piso > 0) contarEntrevista("salario"); }, [piso]);
  const frase = rango ? `Por lo que he visto en vacantes parecidas, aspiro a entre ${pesos(Math.max(rango.desde, piso))} y ${pesos(Math.max(rango.hasta, piso + 2000))} al mes. Estoy en disposición de conversarlo según los beneficios.` : "";

  return (
    <section id="salario" aria-labelledby="sal-t" className="scroll-mt-36">
      <Cabeza n={5} id="sal-t" titulo="Cómo hablar de salario">Hablar de dinero da pena a casi todo el mundo. Es más fácil cuando llegas con un número que tiene base y sabes qué decir en cada momento.</Cabeza>

      {/* Tu número */}
      <div data-scrub className="fx-tilt3d mt-10 grid gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border border-border bg-surface p-6 shadow-[0_30px_60px_-40px_rgba(10,47,92,.5)] md:p-7">
          <p className="flex items-center gap-2.5 text-sm font-extrabold text-[#1557c4]"><span className="grid size-9 place-items-center rounded-xl bg-[#e8f0fe]"><Radar className="size-4" aria-hidden="true" /></span> Lo que pagan puestos parecidos</p>
          {q.length < 3 ? (
            <p className="mt-3 text-muted-foreground">Escribe el puesto arriba, en el buscador, y te mostramos lo que dicen las vacantes parecidas en Enlace.</p>
          ) : datos.isLoading ? (
            <p className="mt-3 text-muted-foreground">Buscando vacantes de «{q}»…</p>
          ) : datos.isError ? (
            <p className="mt-3 text-muted-foreground">No pudimos cargar los salarios ahora. <Link to="/salarios" search={{ q }} className="font-semibold text-primary underline">Prueba en el Radar salarial</Link>.</p>
          ) : !hayDatos ? (
            <p className="mt-3 text-muted-foreground">Todavía no hay suficientes vacantes con salario para «{q}» (necesitamos al menos {MIN_CALCULO}). Prueba con un nombre más corto, como «cajero» o «auxiliar», o <Link to="/salarios" className="font-semibold text-primary underline">explora el Radar salarial</Link>.</p>
          ) : (
            <>
              <p className="mt-3 text-sm text-muted-foreground">Vacantes de «{q}» publicadas en Enlace en los últimos 12 meses</p>
              <p className="mt-1 text-3xl font-extrabold tabular-nums">{resumen.n >= MIN_RANGO ? `${pesos(resumen.p25)} a ${pesos(resumen.p75)}` : `Alrededor de ${pesos(resumen.mediana)}`}</p>
              <p className="mt-1 text-sm text-muted-foreground">{resumen.n >= MIN_RANGO ? `La mitad de las vacantes paga en ese rango. La del medio: ${pesos(resumen.mediana)}.` : "Es la vacante del medio."} Basado en {resumen.n} vacantes.</p>
              <span className={`mt-3 inline-block rounded-full px-2.5 py-1 text-xs font-bold ${TEXTO_NIVEL[resumen.nivel].tono}`}>{TEXTO_NIVEL[resumen.nivel].t}</span>
              <p className="mt-1 text-xs text-muted-foreground">{TEXTO_NIVEL[resumen.nivel].d}</p>
              <Link to="/salarios" search={{ q }} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline">Ver el detalle en el Radar <ArrowRight className="size-4" /></Link>
            </>
          )}
        </div>
        <div className="rounded-3xl border border-border bg-surface p-6 shadow-[0_30px_60px_-40px_rgba(10,47,92,.5)] md:p-7">
          <p className="flex items-center gap-2.5 text-sm font-extrabold text-[#0f7a43]"><span className="grid size-9 place-items-center rounded-xl bg-[#0f7a43]/10"><ShieldCheck className="size-4" aria-hidden="true" /></span> Tu piso: lo mínimo que necesitas</p>
          <label className="mt-3 block"><span className="text-sm font-semibold">¿Cuánto necesitas que te llegue al mes, ya con descuentos? (RD$)</span>
            <input inputMode="numeric" autoComplete="off" value={necesito} onChange={(e) => setNecesito(miles(e.target.value))} placeholder="Ej. 25,000" className="mt-1 w-full rounded-xl border border-input bg-background px-4 py-3 text-base outline-none focus:border-primary" />
          </label>
          {piso > 0 ? (
            <div aria-live="polite">
              <p className="mt-4 text-sm text-muted-foreground">Para que te lleguen {pesos(neto)} necesitas un salario bruto de al menos</p>
              <p className="text-3xl font-extrabold tabular-nums text-success">{pesos(piso)}</p>
              <p className="mt-2 text-sm text-muted-foreground">Ese es tu piso. Si te ofrecen menos, no digas que sí en el momento: piénsalo o negocia otras cosas.</p>
              {hayDatos && piso > resumen.p75 && <p className="mt-2 rounded-xl bg-[#fff4cc] p-3 text-sm text-[#7a5a00]">Tu piso está por encima de lo que pagan la mayoría de estas vacantes. Prepara bien por qué vales más (experiencia, certificaciones, idiomas) o mira puestos un nivel más arriba.</p>}
              {piso < MINIMO_GRANDE && <p className="mt-2 text-xs text-muted-foreground">Referencia: el salario mínimo de una gran empresa es {pesos(MINIMO_GRANDE)} al mes (2026).</p>}
            </div>
          ) : <p className="mt-3 text-sm text-muted-foreground">Piensa en tus gastos fijos: casa, comida, pasaje, luz, internet. Con eso sabrás qué oferta no te conviene aunque suene bien.</p>}
        </div>
      </div>

      {rango && (
        <div className="fx-sobre relative mt-4 overflow-hidden rounded-3xl bg-[#0a2f5c] p-6 text-white md:p-8">
          <p className="flex items-center gap-2 text-sm font-extrabold text-[#ffd84d]"><Sparkles className="size-4" aria-hidden="true" /> Tu respuesta a «¿Cuánto aspiras?»</p>
          <p className="mt-2 text-lg font-semibold leading-relaxed">«{frase}»</p>
          <div className="mt-4 flex flex-wrap items-center gap-3"><Copiar texto={frase} claro /> <span className="text-xs text-white/60">Ajústala a tu experiencia. Si tienes más años o certificaciones, apunta a la parte alta.</span></div>
        </div>
      )}

      {/* Situaciones */}
      <h3 className="fx-reveal mt-14 text-2xl font-extrabold tracking-tight md:text-3xl">Qué decir en cada momento</h3>
      <p className="fx-reveal mt-2 text-muted-foreground">Toca el momento en que estás y copia la frase.</p>
      <div className="mt-6 grid items-start gap-3 lg:grid-cols-2">
        {enDos(SITUACIONES).map((l, c) => <div key={c} className="grid gap-3">{l.map(([x, i]) => <SituacionItem key={x.id} x={x} I={ICONOS_SIT[i % ICONOS_SIT.length]!} primera={i === 0} />)}</div>)}
      </div>

      {/* Antes de aceptar */}
      <div className="mt-16 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="fx-reveal fx-left rounded-3xl border border-border bg-surface p-6 md:p-7">
          <h3 className="text-xl font-extrabold">Antes de decir que sí</h3>
          <ul className="mt-4 space-y-4">
            {ANTES_DE_ACEPTAR.map((a) => (
              <li key={a.t} className="flex gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-success/15 text-success"><Check className="size-3.5" aria-hidden="true" /></span>
                <div><p className="font-bold">{a.t}</p><p className="text-sm text-muted-foreground">{a.d} {a.to && <Link to={a.to} className="font-semibold text-primary underline">{a.enlace}</Link>}</p></div>
              </li>
            ))}
          </ul>
        </div>
        <div className="fx-reveal fx-right rounded-3xl border border-[#e0a800]/30 bg-[#fffbea] p-6 md:p-7">
          <h3 className="text-xl font-extrabold">Lo que conviene evitar</h3>
          <ul className="mt-4 space-y-3">{ERRORES_SALARIO.map((e) => <li key={e} className="flex gap-2 text-[15px]"><XCircle className="mt-0.5 size-4 shrink-0 text-[#c27803]" aria-hidden="true" />{e}</li>)}</ul>
          <p className="mt-5 rounded-2xl bg-surface p-4 text-sm text-muted-foreground">Las cifras de esta página salen de vacantes publicadas en Enlace y son orientativas. No incluyen comisiones ni bonos.</p>
        </div>
      </div>
    </section>
  );
}

function SituacionItem({ x, I, primera }: { x: Situacion; I: typeof HandCoins; primera: boolean }) {
  const [abierta, setAbierta] = useState(primera);
  const id = `sit-${x.id}`;
  return (
    <div data-open={abierta} className="ent-q self-start rounded-2xl border border-border bg-surface">
      <button type="button" aria-expanded={abierta} aria-controls={id} onClick={() => setAbierta((a) => !a)} className="flex w-full items-center gap-4 px-5 py-4 text-left">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0a2f5c] text-[#ffd84d]"><I className="size-5" aria-hidden="true" /></span>
        <span className="flex-1 font-bold leading-snug">{x.titulo}</span>
        <span className="ent-q-mas grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"><Plus className="size-4" aria-hidden="true" /></span>
      </button>
      <div id={id} className="fx-acc" inert={!abierta}>
        <div><div className="px-5 pb-5">
          <p className="text-[15px] text-muted-foreground">{x.pasa}</p>
          <blockquote className="mt-3 rounded-2xl bg-background p-4 leading-relaxed">«{x.frase}»</blockquote>
          <p className="mt-3 flex gap-2 text-[15px] text-[#6b5000]"><Lightbulb className="mt-1 size-4 shrink-0" aria-hidden="true" />{x.clave}</p>
          <div className="mt-4"><Copiar texto={x.frase} /></div>
        </div></div>
      </div>
    </div>
  );
}

/* ---------- 6. Tus derechos ---------- */
function Derechos() {
  return (
    <section id="derechos" aria-labelledby="der-t" className="scroll-mt-36">
      <Cabeza n={6} id="der-t" titulo="Lo que no deberían pedirte">Si pasa, puedes responder con calma. Aquí está lo que dice la norma y una frase para cada caso.</Cabeza>
      <ul className="mt-8 grid gap-4 md:grid-cols-2">
        {DERECHOS.map((x) => (
          <li key={x.t} className="fx-reveal flex flex-col rounded-3xl border border-border bg-surface p-6">
            <h3 className="text-xl font-extrabold leading-snug">{x.t}</h3>
            <p className="mt-2 leading-relaxed text-muted-foreground">{x.ley}</p>
            <blockquote className="mb-4 mt-4 rounded-2xl bg-background p-4 leading-relaxed">«{x.di}»</blockquote>
            <a href={x.url} target="_blank" rel="noreferrer" className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline">{x.fuente} <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" /></a>
          </li>
        ))}
      </ul>
      <p className="mt-5 max-w-3xl text-[15px] leading-relaxed text-muted-foreground">Si te pasó, puedes consultar al Ministerio de Trabajo. Si fue con una vacante que viste aquí, <Link to="/contacto" search={{ tipo: "denuncia" } as never} className="font-semibold text-primary underline">repórtala y la revisamos</Link>. ¿Dudas de una oferta? <Link to="/herramientas/verificar-oferta" className="font-semibold text-primary underline">Verifícala</Link>.</p>
      <p className="mt-2 text-sm text-muted-foreground">Es información general y no sustituye la consulta con un abogado. Normas revisadas el {REVISADO}.</p>
    </section>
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
