import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight, Building2, CalendarCheck, Check, ChevronDown, Copy, HandCoins, Lightbulb, MessageCircleQuestion, Mic,
  Radar, Search, ShieldCheck, Sparkles, Target, Wind, X, XCircle,
} from "lucide-react";

import { Entrevista } from "@/components/cv/Entrevista";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { brutoParaNeto } from "@/lib/calculos";
import { ROLES, rolDe, type Rol } from "@/lib/cv-ayuda";
import { slug } from "@/lib/empleos";
import { CONSEJOS_DIA, GENERALES, POR_ROL, type Pregunta } from "@/lib/entrevista";
import { ANTES_DE_ACEPTAR, ERRORES_SALARIO, SITUACIONES, rangoSugerido } from "@/lib/negociar";
import { MIN_CALCULO, MIN_RANGO, MINIMO_GRANDE, TEXTO_NIVEL, fetchObservaciones, filtrar, pesos, resumir } from "@/lib/radar-salarial";
import { SITIO } from "@/lib/vacantes";

type Search = { q?: string; rol?: string; empresa?: string };
const str = (v: unknown, max = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

export const Route = createFileRoute("/entrevista")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    q: str(s["q"]),
    rol: typeof s["rol"] === "string" && ROLES.some((r) => r.id === s["rol"]) ? (s["rol"] as string) : undefined,
    empresa: str(s["empresa"], 100),
  }),
  head: () => ({
    meta: [
      { title: "Prepárate para tu entrevista de trabajo: preguntas, salario y nervios | Enlace Laboral" },
      { name: "description", content: "Las preguntas que más hacen en las entrevistas en República Dominicana, cómo responderlas, cuánto pedir de salario según vacantes reales y cómo calmar los nervios. Gratis y sin registro." },
      { property: "og:title", content: "Prepárate para tu entrevista · Enlace Laboral" },
      { property: "og:description", content: "Qué te van a preguntar, cuánto pedir y cómo llegar con calma. Gratis, sin registro." },
    ],
    links: [{ rel: "canonical", href: `${SITIO}/entrevista` }],
  }),
  component: CentroEntrevista,
});

const corto = (r: Rol) => r.nombre.split(" / ")[0]!;

function CentroEntrevista() {
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/entrevista" });
  const [texto, setTexto] = useState(s.q ?? "");
  const [practicar, setPracticar] = useState(false);

  // El puesto escrito se guarda en la dirección (para compartir y para volver) con un pequeño retraso.
  useEffect(() => { setTexto(s.q ?? ""); }, [s.q]);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const q = texto.trim() || undefined;
      if (q !== s.q) void navigate({ search: (p) => ({ ...p, q, rol: undefined }), replace: true, resetScroll: false });
    }, 450);
    return () => window.clearTimeout(t);
  }, [texto, s.q, navigate]);

  const rol = useMemo<Rol | null>(() => (s.rol ? ROLES.find((r) => r.id === s.rol) ?? null : s.q ? rolDe({ puesto: s.q, experiencia: [] }) : null), [s.rol, s.q]);
  const elegirRol = (r: Rol) => void navigate({ search: (p) => ({ ...p, rol: p.rol === r.id ? undefined : r.id }), replace: true, resetScroll: false });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      {/* ---------- Encabezado ---------- */}
      <section className="relative overflow-hidden bg-[#0a2f5c] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-[28rem] rounded-full bg-[#1d6ff2]/30 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/3 size-[22rem] rounded-full bg-[#ffd84d]/10 blur-3xl" />
        <div className="relative mx-auto max-w-5xl px-6 pb-12 pt-12 md:pb-16 md:pt-16">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#ffd84d]"><Target className="size-3.5" aria-hidden="true" /> Centro de preparación</p>
          <h1 className="mt-4 max-w-3xl text-balance text-4xl font-extrabold tracking-tight md:text-6xl">Llega a tu entrevista <span className="text-[#ffd84d]">preparado.</span></h1>
          <p className="mt-4 max-w-2xl text-lg text-white/80">
            {s.empresa ? <>Para tu entrevista en <b className="text-white">{s.empresa}</b>: qué</> : "Qué"} te van a preguntar, cómo responder con tus palabras, cuánto pedir de salario y cómo calmar los nervios. Gratis y sin registro.
          </p>

          <label className="mt-7 flex h-14 items-center gap-3 rounded-2xl bg-white px-4 text-foreground shadow-[0_20px_40px_-20px_rgba(0,0,0,.5)] focus-within:ring-4 focus-within:ring-[#ffd84d]/60">
            <Search className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <span className="sr-only">Puesto de la entrevista</span>
            <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="¿Para qué puesto es? Ej.: cajera, auxiliar de contabilidad…" className="h-full w-full bg-transparent text-base outline-none placeholder:text-muted-foreground" autoComplete="off" enterKeyHint="done" />
            {texto && <button type="button" onClick={() => setTexto("")} aria-label="Borrar puesto" className="grid size-8 place-items-center rounded-full hover:bg-muted"><X className="size-4" /></button>}
          </label>
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Tipo de puesto">
            {ROLES.map((r) => (
              <button key={r.id} type="button" aria-pressed={rol?.id === r.id} onClick={() => elegirRol(r)} className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition ${rol?.id === r.id ? "bg-[#ffd84d] text-[#0a2f5c] ring-[#ffd84d]" : "bg-white/10 text-white ring-white/20 hover:bg-white/20"}`}>{corto(r)}</button>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <button type="button" onClick={() => setPracticar(true)} className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c] shadow-[0_12px_24px_-12px_rgba(255,216,77,.9)] transition hover:-translate-y-0.5"><Mic className="size-4" aria-hidden="true" /> Practicar ahora</button>
            <a href="#salario" className="inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold text-white ring-1 ring-white/25 hover:bg-white/20"><HandCoins className="size-4" aria-hidden="true" /> Cuánto pedir de salario</a>
          </div>
          <nav aria-label="En esta página" className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-white/70">
            <a href="#ruta" className="hover:text-white">1. Antes, durante y después</a>
            <a href="#preguntas" className="hover:text-white">2. Las preguntas</a>
            <a href="#nervios" className="hover:text-white">3. Los nervios</a>
            <a href="#salario" className="hover:text-white">4. El salario</a>
          </nav>
        </div>
      </section>

      <main className="mx-auto max-w-5xl space-y-16 px-6 py-14">
        <Ruta empresa={s.empresa} />
        <Preguntas rol={rol} onPracticar={() => setPracticar(true)} />
        <Nervios />
        <Salario puesto={s.q ?? (rol ? corto(rol) : "")} />

        <section className="rounded-3xl bg-[#0a2f5c] p-8 text-white md:p-10">
          <h2 className="text-balance text-2xl font-extrabold md:text-3xl">¿Todavía buscando la entrevista?</h2>
          <p className="mt-2 max-w-2xl text-white/80">Arma tu CV gratis y aplica a vacantes reales. Muchas dicen cuánto pagan.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/vacantes" className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c]">Ver vacantes <ArrowRight className="size-4" /></Link>
            <Link to="/cv" className="inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20">Hacer mi CV</Link>
          </div>
        </section>
      </main>
      <Footer />
      {practicar && <Entrevista rol={rol} onCerrar={() => setPracticar(false)} />}
    </div>
  );
}

/* ---------- 1. Antes, durante y después ---------- */
function Ruta({ empresa }: { empresa?: string }) {
  const pasos = [
    {
      I: Building2, t: "Antes", color: "#1d6ff2",
      items: [
        <>Investiga la empresa: qué hacen, qué dicen quienes trabajaron ahí. {empresa ? <Link to="/empresa/$id" params={{ id: slug(empresa) }} className="font-semibold text-primary underline">Ver el perfil de {empresa}</Link> : <Link to="/empresas-contratando" className="font-semibold text-primary underline">Busca la empresa aquí</Link>}.</>,
        <>Relee la vacante y marca 3 requisitos. Para cada uno, piensa un ejemplo real tuyo.</>,
        <>Prepara tu presentación de un minuto: quién eres, qué sabes hacer y por qué te interesa el puesto.</>,
        <>Ten listo tu número de salario (abajo te ayudamos).</>,
      ],
    },
    {
      I: MessageCircleQuestion, t: "Durante", color: "#0f7a43",
      items: [
        <>Responde con historias, no con adjetivos: qué pasó, qué te tocaba, qué hiciste y qué lograste.</>,
        <>Si no entiendes una pregunta, pide que la repitan. Tomarte 3 segundos para pensar está bien.</>,
        <>Nunca hables mal de un jefe o empresa anterior.</>,
        <>Al final, haz 1 o 2 preguntas y pregunta cuáles son los próximos pasos.</>,
      ],
    },
    {
      I: CalendarCheck, t: "Después", color: "#c27803",
      items: [
        <>Ese mismo día, envía un mensaje corto para agradecer el tiempo.</>,
        <>Anota la fecha en <Link to="/guardadas" search={{ ver: "postulaciones" } as never} className="font-semibold text-primary underline">Mis aplicaciones</Link>: a los 5 días sin respuesta te damos un mensaje de seguimiento listo.</>,
        <>Si te dicen que no, pregunta con respeto qué podrías mejorar. Cada entrevista es práctica.</>,
      ],
    },
  ];
  return (
    <section id="ruta" aria-labelledby="ruta-t" className="scroll-mt-24">
      <p className="text-sm font-bold uppercase tracking-widest text-primary">Paso 1</p>
      <h2 id="ruta-t" className="mt-1 text-3xl font-extrabold tracking-tight">Antes, durante y después</h2>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {pasos.map((p) => (
          <div key={p.t} className="rounded-3xl border border-border bg-surface p-6">
            <span className="grid size-11 place-items-center rounded-2xl text-white" style={{ background: p.color }}><p.I className="size-5" aria-hidden="true" /></span>
            <h3 className="mt-4 text-xl font-extrabold">{p.t}</h3>
            <ul className="mt-3 space-y-2.5 text-[15px] leading-relaxed text-muted-foreground">
              {p.items.map((it, i) => <li key={i} className="flex gap-2"><Check className="mt-1 size-4 shrink-0" style={{ color: p.color }} aria-hidden="true" /><span>{it}</span></li>)}
            </ul>
          </div>
        ))}
      </div>
      <details className="group mt-4 rounded-2xl border border-border bg-surface p-5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold">El día de la entrevista: lista rápida <ChevronDown className="size-5 transition group-open:rotate-180" aria-hidden="true" /></summary>
        <ul className="mt-3 grid gap-2 text-[15px] text-muted-foreground sm:grid-cols-2">{CONSEJOS_DIA.map((c) => <li key={c} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-success" aria-hidden="true" />{c}</li>)}</ul>
      </details>
    </section>
  );
}

/* ---------- 2. Las preguntas ---------- */
function Preguntas({ rol, onPracticar }: { rol: Rol | null; onPracticar: () => void }) {
  const delPuesto = rol ? POR_ROL[rol.id] ?? [] : [];
  return (
    <section id="preguntas" aria-labelledby="preg-t" className="scroll-mt-24">
      <p className="text-sm font-bold uppercase tracking-widest text-primary">Paso 2</p>
      <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="preg-t" className="text-3xl font-extrabold tracking-tight">Las preguntas que más hacen</h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">Toca cada una para ver qué buscan con ella y cómo responder. {rol ? <>Arriba van las de <b className="text-foreground">{rol.nombre.toLowerCase()}</b>.</> : "Escribe tu puesto arriba para ver también las de tu área."}</p>
        </div>
        <button type="button" onClick={onPracticar} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0a2f5c] px-5 text-sm font-bold text-white"><Mic className="size-4" aria-hidden="true" /> Practicar con cronómetro</button>
      </div>

      <div className="mt-6 rounded-3xl bg-[#ffd84d]/15 p-5 ring-1 ring-[#e0a800]/25">
        <p className="flex items-center gap-2 font-extrabold text-[#6b5000]"><Lightbulb className="size-4" aria-hidden="true" /> El truco para casi todas: cuenta una historia en 4 partes</p>
        <ol className="mt-3 grid gap-2 text-[15px] sm:grid-cols-4">
          {[["Qué pasó", "La situación, en una frase."], ["Qué te tocaba", "Tu responsabilidad."], ["Qué hiciste tú", "Lo que hiciste, no el equipo."], ["Qué lograste", "El resultado, con un número si puedes."]].map(([t, d], i) => (
            <li key={t} className="rounded-2xl bg-surface p-3"><span className="text-xs font-extrabold text-[#8a5200]">{i + 1}</span><p className="font-bold">{t}</p><p className="text-sm text-muted-foreground">{d}</p></li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-[#6b5000]">En Gestión Humana lo llaman método STAR. Las empresas que entrevistan por competencias esperan respuestas así.</p>
      </div>

      {delPuesto.length > 0 && <Lista titulo={`Para ${corto(rol!).toLowerCase()}`} preguntas={delPuesto} destacado />}
      <Lista titulo="En casi todas las entrevistas" preguntas={GENERALES} />
    </section>
  );
}

function Lista({ titulo, preguntas, destacado }: { titulo: string; preguntas: Pregunta[]; destacado?: boolean }) {
  return (
    <div className="mt-6">
      <h3 className={`text-sm font-extrabold uppercase tracking-wider ${destacado ? "text-[#1557c4]" : "text-muted-foreground"}`}>{titulo}</h3>
      <ul className="mt-3 space-y-2">
        {preguntas.map((q) => (
          <li key={q.id}>
            <details className={`group rounded-2xl border bg-surface ${destacado ? "border-[#1d6ff2]/40" : "border-border"}`}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-bold">
                <span>«{q.p}»</span>
                <ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="grid gap-3 px-5 pb-5 sm:grid-cols-2">
                <div className="rounded-2xl bg-background p-4"><p className="text-xs font-extrabold text-[#1557c4]">Qué buscan</p><p className="mt-1 text-[15px] leading-relaxed">{q.buscan}</p></div>
                <div className="rounded-2xl bg-[#ffd84d]/15 p-4"><p className="text-xs font-extrabold text-[#6b5000]">Cómo responder</p><p className="mt-1 text-[15px] leading-relaxed">{q.como}</p>{q.tipo === "salario" && <a href="#salario" className="mt-2 inline-block text-sm font-bold text-primary underline">Calcula tu rango</a>}</div>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- 3. Los nervios ---------- */
const FASES = [{ t: "Inhala por la nariz", s: 4 }, { t: "Sostén el aire", s: 4 }, { t: "Bota el aire despacio", s: 6 }] as const;
const VUELTAS = 4;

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
  const empezar = () => { setPaso(0); setActivo(true); };
  const fase = FASES[paso % FASES.length]!;
  const terminado = !activo && paso >= FASES.length * VUELTAS;
  const grande = activo && paso % FASES.length !== 2;

  return (
    <section id="nervios" aria-labelledby="nerv-t" className="scroll-mt-24">
      <p className="text-sm font-bold uppercase tracking-widest text-primary">Paso 3</p>
      <h2 id="nerv-t" className="mt-1 text-3xl font-extrabold tracking-tight">Los nervios son normales</h2>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="space-y-4 text-[15px] leading-relaxed text-muted-foreground">
          <p>Antes de una entrevista el cuerpo se activa: el corazón se acelera y las manos sudan. Es la misma energía que te ayuda a concentrarte. No hay que eliminarla, hay que bajarle un poco el volumen.</p>
          <ul className="space-y-2.5">
            <li className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-success" aria-hidden="true" /><span><b className="text-foreground">Dile «estoy entusiasmado» en vez de «estoy nervioso».</b> Es la misma sensación con otro nombre, y cambiarle el nombre ayuda a rendir mejor.</span></li>
            <li className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-success" aria-hidden="true" /><span><b className="text-foreground">Practica en voz alta.</b> Lo que ya dijiste una vez sale más fácil la segunda.</span></li>
            <li className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-success" aria-hidden="true" /><span><b className="text-foreground">Recuerda que es una conversación.</b> Tú también estás viendo si esa empresa te conviene.</span></li>
            <li className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-success" aria-hidden="true" /><span><b className="text-foreground">Respira largo antes de entrar.</b> Botar el aire más lento de lo que lo tomas calma el cuerpo.</span></li>
          </ul>
        </div>
        <div className="grid place-items-center rounded-3xl bg-[#0a2f5c] p-8 text-center text-white">
          <div className="relative grid size-48 place-items-center" aria-hidden="true">
            <div className="absolute inset-0 rounded-full bg-[#1d6ff2]/25" />
            <div
              className="absolute inset-6 rounded-full bg-gradient-to-br from-[#5aa0ff] to-[#1d6ff2] shadow-[0_0_60px_rgba(90,160,255,.45)] ease-in-out motion-reduce:transition-none"
              style={{ transform: grande ? "scale(1.25)" : "scale(.7)", transitionProperty: "transform", transitionDuration: activo ? `${fase.s}s` : ".6s" }}
            />
            <Wind className="relative size-8 text-white/90" />
          </div>
          <p className="mt-6 min-h-[1.75rem] text-xl font-extrabold" aria-live="polite">{activo ? fase.t : terminado ? "Listo. Así se entra." : "Un minuto para calmarte"}</p>
          <p className="mt-1 text-sm text-white/70">{activo ? `Vuelta ${Math.floor(paso / FASES.length) + 1} de ${VUELTAS}` : "4 segundos inhalas, 4 sostienes, 6 botas el aire."}</p>
          <button type="button" onClick={activo ? () => { setActivo(false); setPaso(0); } : empezar} className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#ffd84d] px-5 font-extrabold text-[#0a2f5c]">
            {activo ? "Detener" : terminado ? "Otra vez" : "Empezar"}
          </button>
        </div>
      </div>
    </section>
  );
}

/* ---------- 4. El salario ---------- */
const num = (t: string) => Number(t.replace(/[^\d]/g, "")) || 0;
const miles = (t: string) => { const n = num(t); return n ? n.toLocaleString("es-DO") : ""; };

function Salario({ puesto }: { puesto: string }) {
  const [necesito, setNecesito] = useState("");
  const q = puesto.trim();
  const datos = useQuery({ queryKey: ["radar-salarial", 2], queryFn: fetchObservaciones, staleTime: 5 * 60_000, enabled: q.length >= 3 });
  const resumen = useMemo(() => (datos.data && q.length >= 3 ? resumir(filtrar(datos.data.obs, { q })) : null), [datos.data, q]);
  const hayDatos = !!resumen && resumen.n >= MIN_CALCULO;
  const rango = hayDatos ? rangoSugerido(resumen) : null;
  const neto = num(necesito);
  const piso = neto > 0 ? Math.ceil(brutoParaNeto(neto) / 500) * 500 : 0;
  const frase = rango ? `Por lo que he visto en vacantes parecidas, aspiro a entre ${pesos(Math.max(rango.desde, piso))} y ${pesos(Math.max(rango.hasta, piso + 2000))} al mes. Estoy en disposición de conversarlo según los beneficios.` : "";

  return (
    <section id="salario" aria-labelledby="sal-t" className="scroll-mt-24">
      <p className="text-sm font-bold uppercase tracking-widest text-primary">Paso 4</p>
      <h2 id="sal-t" className="mt-1 text-3xl font-extrabold tracking-tight">Cómo hablar de salario</h2>
      <p className="mt-2 max-w-2xl text-muted-foreground">Hablar de dinero da pena a casi todo el mundo. Es más fácil cuando llegas con un número que tiene base y sabes qué decir en cada momento.</p>

      {/* Tu número */}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <div className="rounded-3xl border border-border bg-surface p-6">
          <p className="flex items-center gap-2 text-sm font-extrabold text-[#1557c4]"><Radar className="size-4" aria-hidden="true" /> Lo que pagan puestos parecidos</p>
          {q.length < 3 ? (
            <p className="mt-3 text-muted-foreground">Escribe el puesto arriba, en el buscador, y te mostramos lo que publican las vacantes parecidas en Enlace.</p>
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
        <div className="rounded-3xl border border-border bg-surface p-6">
          <p className="flex items-center gap-2 text-sm font-extrabold text-[#0f7a43]"><ShieldCheck className="size-4" aria-hidden="true" /> Tu piso: lo mínimo que necesitas</p>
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
        <div className="mt-4 rounded-3xl bg-[#0a2f5c] p-6 text-white">
          <p className="flex items-center gap-2 text-sm font-extrabold text-[#ffd84d]"><Sparkles className="size-4" aria-hidden="true" /> Tu respuesta a «¿Cuánto aspiras?»</p>
          <p className="mt-2 text-lg font-semibold leading-relaxed">«{frase}»</p>
          <div className="mt-4 flex flex-wrap items-center gap-3"><Copiar texto={frase} claro /> <span className="text-xs text-white/60">Ajústala a tu experiencia. Si tienes más años o certificaciones, apunta a la parte alta.</span></div>
        </div>
      )}

      {/* Situaciones */}
      <h3 className="mt-10 text-xl font-extrabold">Qué decir en cada momento</h3>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {SITUACIONES.map((x) => (
          <article key={x.id} className="flex flex-col rounded-3xl border border-border bg-surface p-6">
            <h4 className="text-lg font-extrabold">{x.titulo}</h4>
            <p className="mt-1 text-sm text-muted-foreground">{x.pasa}</p>
            <blockquote className="mt-3 rounded-2xl bg-background p-4 text-[15px] leading-relaxed">«{x.frase}»</blockquote>
            <p className="mt-3 flex gap-2 text-sm text-[#6b5000]"><Lightbulb className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{x.clave}</p>
            <div className="mt-auto pt-4"><Copiar texto={x.frase} /></div>
          </article>
        ))}
      </div>

      {/* Antes de aceptar */}
      <div className="mt-10 grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="rounded-3xl border border-border bg-surface p-6">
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
        <div className="rounded-3xl border border-border bg-surface p-6">
          <h3 className="text-xl font-extrabold">Lo que conviene evitar</h3>
          <ul className="mt-4 space-y-3">{ERRORES_SALARIO.map((e) => <li key={e} className="flex gap-2 text-[15px]"><XCircle className="mt-0.5 size-4 shrink-0 text-[#c27803]" aria-hidden="true" />{e}</li>)}</ul>
          <p className="mt-5 rounded-2xl bg-background p-4 text-sm text-muted-foreground">Las cifras de esta página salen de vacantes publicadas en Enlace y son orientativas. No incluyen comisiones ni bonos.</p>
        </div>
      </div>
    </section>
  );
}

function Copiar({ texto, claro }: { texto: string; claro?: boolean }) {
  const [ok, setOk] = useState(false);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(texto); setOk(true); window.setTimeout(() => setOk(false), 2000); } catch { window.prompt("Copia el texto", texto); }
  };
  return (
    <button type="button" onClick={() => void copiar()} className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-bold ${claro ? "bg-white/10 ring-1 ring-white/25 hover:bg-white/20" : "border border-border hover:border-primary"}`}>
      {ok ? <Check className="size-4 text-success" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />} {ok ? "Copiada" : "Copiar frase"}
    </button>
  );
}
