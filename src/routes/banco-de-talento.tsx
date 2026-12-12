import { createFileRoute } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { ArrowRight, BadgeCheck, Ban, Building2, Check, Eye, Gauge, Handshake, Inbox, Loader2, MapPin, MessageCircle, Pause, Play, RefreshCw, Search, ShieldCheck, Sparkles, ThumbsUp, Trash2, TrendingUp, UserPlus, Users, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { FormBanco, VacantesParaTi } from "@/components/site/FormBanco";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { miFicha, misOportunidades, responderOportunidad, resumenBanco, salirBanco, type MiFicha, type Oportunidad, type ResumenBanco } from "@/lib/banco";
import { iniciarFx } from "@/lib/fx-pagina";
import { useVacantes } from "@/lib/vacantes";
import { TALENTO_LISTO_ACTIVO, seguirBuscando, vigente } from "@/lib/talento-listo";

type Css = CSSProperties & Record<`--${string}`, string | number>;

export const Route = createFileRoute("/banco-de-talento")({
  validateSearch: (s: Record<string, unknown>): { t?: string; o?: string } => ({
    t: typeof s["t"] === "string" ? (s["t"] as string) : undefined,
    o: typeof s["o"] === "string" ? (s["o"] as string).slice(0, 40) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Banco de Talento: que las empresas te busquen a ti | Enlace Laboral" },
      { name: "description", content: "Inscríbete gratis en 1 minuto. Las empresas verificadas de República Dominicana buscan en el Banco de Talento de Enlace Laboral y piden los perfiles que encajan. Tú decides: tu contacto solo se comparte si dices que sí." },
      { property: "og:title", content: "Banco de Talento de Enlace Laboral" },
      { property: "og:description", content: "Gratis. Las empresas verificadas te encuentran y tú decides. Inscríbete en 1 minuto." },
    ],
    links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/banco-de-talento" }],
  }),
  component: Pagina,
});

const PROBLEMA = "Mandar CV tras CV y nunca saber nada. Eso se acabó.";

const ANTES_AHORA = [
  { viejo: "Aplicar a ciegas a 50 vacantes", nuevo: "Las empresas te piden a ti", d: "Buscan en el banco y te solicitan para su vacante." },
  { viejo: "Esperar una llamada que no llega", nuevo: "Ves quién te pidió", d: "Empresa, puesto y salario, en tu enlace privado." },
  { viejo: "Que tu número ande por ahí", nuevo: "Tu contacto, solo con tu sí", d: "Si dices que no, no compartimos nada." },
];

const PASOS = [
  { t: "Te inscribes", d: "1 minuto, con o sin cuenta. Gratis siempre.", I: UserPlus, c: "#1d6ff2" },
  { t: "Una empresa te pide", d: "Ve tu perfil sin contacto, con su % de coincidencia, y te solicita.", I: Search, c: "#0f7a43" },
  { t: "Tú decides", d: "Ves empresa, puesto y salario. Sí o no con un toque.", I: Handshake, c: "#e0a800" },
  { t: "Te contactan", d: "Si dijiste que sí, tu perfil llega directo a la empresa.", I: Inbox, c: "#c2410c" },
];

const BENEFICIOS = [
  { I: Handshake, t: "Las empresas llegan a ti", d: "No tienes que estar pendiente de cada anuncio: las empresas verificadas piden los perfiles que encajan con su vacante." },
  { I: ShieldCheck, t: "Doble sí: nada sin tu permiso", d: "La empresa ve tu experiencia, no tu teléfono ni tu correo. Tu contacto solo sale si aceptas esa oportunidad." },
  { I: BadgeCheck, t: "Solo empresas verificadas", d: "Revisamos el RNC de cada empresa antes de que pueda buscar en el banco. Nada de ofertas dudosas." },
];

const EMPRESAS = [
  { k: -1, I: Search, t: "Busca por vacante", d: "Elige tu vacante y mira primero a quienes más encajan." },
  { k: 0, I: Gauge, t: "% de coincidencia", d: "Área, lugar y puesto en un número claro. Tú decides, no el sistema." },
  { k: 1, I: Inbox, t: "Llega a tus Candidatos", d: "Cuando la persona dice que sí, aparece en tu panel con su contacto." },
];

const NUNCA = [
  "Cobrarte por recomendarte o por conseguirte empleo.",
  "Darle tu teléfono o tu correo a una empresa sin tu sí.",
  "Pedirte cédula, foto, edad, estado civil o religión.",
  "Dejar que una empresa sin verificar vea tu perfil.",
];

function Pagina() {
  const { t, o } = Route.useSearch();
  const [ficha, setFicha] = useState<MiFicha | null | undefined>(undefined);
  const [resumen, setResumen] = useState<ResumenBanco | null>(null);
  const { jobs, cargando } = useVacantes();
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  useEffect(() => { void miFicha(t).then(setFicha); void resumenBanco().then(setResumen); }, [t]);

  const demanda = useMemo(() => {
    const m = new Map<string, number>();
    jobs.forEach((j) => j.area && m.set(j.area, (m.get(j.area) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [jobs]);
  const cinta = useMemo(() => (demanda.length ? demanda.map(([a]) => a) : ["Ventas", "Servicio al Cliente", "Administración", "Tecnología", "Logística", "Hotelería y Turismo"]), [demanda]);
  const total = resumen?.total ?? 0;
  const inscrito = !!ficha;

  return (
    <div ref={raiz} className="min-h-screen bg-[#06142a] text-foreground">
      <Header />

      {/* 1 · Portada: entrada en cascada + tarjetas que flotan + profundidad con el cursor */}
      <header data-fx-stack-first data-fx-depth className="hero-dark relative overflow-x-clip px-4 pb-24 pt-10 sm:px-6 md:pb-28 md:pt-14">
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -left-24 top-20 size-80 rounded-full bg-[#1d6ff2]/30 blur-[100px]" />
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-16 bottom-0 size-96 rounded-full bg-[#ffd84d]/15 blur-[110px] [animation-delay:-7s]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="fx-up inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-white/90 ring-1 ring-white/15"><Sparkles className="size-4 text-[#ffd84d]" aria-hidden="true" /> Banco de Talento · Gratis · 1 minuto</p>
            <h1 className="fx-up mt-4 max-w-3xl text-balance font-display text-[2.2rem] font-extrabold leading-[1.05] tracking-tight [animation-delay:.1s] md:text-[3.6rem]">
              Que las empresas <span className="bg-gradient-to-r from-[#ffd84d] via-[#8ec1ff] to-[#7ee2a8] bg-clip-text text-transparent">te busquen a ti</span>
            </h1>
            <p className="fx-up mt-4 max-w-xl text-lg text-white/85 [animation-delay:.2s]">Entra al Banco de Talento de Enlace Laboral. Las empresas verificadas piden los perfiles que encajan con sus vacantes, y tú decides a cuál le dices que sí.</p>
            <div className="fx-up mt-6 flex flex-wrap gap-3 [animation-delay:.3s]">
              <a href="#inscribirme" className="fx-btn btn-aplicar inline-flex h-12 items-center gap-2 rounded-xl px-6 text-base">{inscrito ? <><Users className="size-5" aria-hidden="true" /> Ver mi lugar en el banco</> : <><UserPlus className="size-5" aria-hidden="true" /> Quiero entrar</>}</a>
              <a href="#doble-si" className="fx-btn vidrio inline-flex h-12 items-center gap-2 rounded-xl px-5 text-base font-bold text-white hover:bg-white/15"><Handshake className="size-5" aria-hidden="true" /> Cómo funciona</a>
            </div>
            <dl className="fx-up mt-8 grid max-w-xl grid-cols-3 gap-3 [animation-delay:.4s]">
              <div className="vidrio rounded-2xl px-3.5 py-3"><dd className="text-2xl font-extrabold tabular-nums">{cargando ? "…" : <span data-count={jobs.length}>{jobs.length}</span>}</dd><dt className="text-[11px] font-semibold leading-tight text-white/75">vacantes abiertas hoy</dt></div>
              <div className="vidrio rounded-2xl px-3.5 py-3"><dd className="text-2xl font-extrabold tabular-nums">{total >= 25 ? <span data-count={total}>{total}</span> : "Nuevo"}</dd><dt className="text-[11px] font-semibold leading-tight text-white/75">{total >= 25 ? "personas en el banco" : "sé de los primeros"}</dt></div>
              <div className="vidrio rounded-2xl px-3.5 py-3"><dd className="text-2xl font-extrabold">RD$0</dd><dt className="text-[11px] font-semibold leading-tight text-white/75">para ti, siempre</dt></div>
            </dl>
          </div>
          <Escena />
        </div>
      </header>

      {/* Todo lo demás se monta sobre la portada */}
      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-background">
        {/* 2 · Cinta infinita: lo que más se contrata hoy */}
        <div className="fx-marquee rounded-t-[40px] bg-gradient-to-r from-[#ffd84d] via-[#8ec1ff] to-[#7ee2a8] py-4 text-[#0a2f5c]" aria-label="Áreas que más contratan hoy">
          <ul>
            {[...cinta, ...cinta, ...cinta, ...cinta].map((a, i) => (
              <li key={i} aria-hidden={i >= cinta.length || undefined} className="flex shrink-0 items-center gap-3 px-4 text-[15px] font-extrabold md:text-base"><TrendingUp className="size-4 shrink-0 opacity-60" aria-hidden="true" /> Empresas buscando: {a}</li>
            ))}
          </ul>
        </div>
        <div className="sticky z-40 h-[3px]" style={{ top: "var(--hdr, 64px)" }}><div data-fx-progreso className="h-full origin-left bg-gradient-to-r from-[#ffd84d] via-[#1d6ff2] to-[#0f7a43]" style={{ transform: "scaleX(0)" }} /></div>

        <main className="px-4 py-16 sm:px-6"><div className="mx-auto max-w-6xl space-y-24">

          {/* 3 · El problema: palabras que se encienden + lo viejo se tacha */}
          <section aria-labelledby="t-problema" className="grid gap-8 lg:grid-cols-[1fr_1.15fr] lg:items-center">
            <h2 id="t-problema" data-scrub="steps" aria-label={PROBLEMA} className="fx-words font-display text-[2rem] font-extrabold leading-[1.1] tracking-tight md:text-[2.8rem]" style={{ "--n": PROBLEMA.split(" ").length } as Css}>
              {PROBLEMA.split(" ").map((w, i) => <span key={i} aria-hidden="true" style={{ "--i": i } as Css} className={i >= 7 ? "text-[#1557c4]" : undefined}>{w}{" "}</span>)}
            </h2>
            <ul data-scrub="steps" className="fx-strike space-y-6" style={{ "--n": ANTES_AHORA.length } as Css}>
              {ANTES_AHORA.map((x, i) => (
                <li key={x.viejo} style={{ "--i": i } as Css} className="grid gap-x-4 gap-y-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.2fr)] sm:items-center">
                  <span className="ent-viejo-caja text-lg font-bold text-muted-foreground"><span className="ent-viejo">{x.viejo}</span></span>
                  <ArrowRight className="ent-flecha hidden size-5 text-[#e0a800] sm:block" aria-hidden="true" />
                  <span className="ent-nuevo block"><span className="text-lg font-extrabold">{x.nuevo}</span><span className="block text-sm leading-snug text-muted-foreground">{x.d}</span></span>
                </li>
              ))}
            </ul>
          </section>

          {/* 4 · Inscripción: entra desde los lados + borde de luz que gira */}
          <section id="inscribirme" aria-labelledby="t-inscribirme" className="scroll-mt-28 grid gap-8 lg:grid-cols-[1fr_1.15fr] lg:items-start">
            <div className="fx-reveal fx-left lg:sticky lg:top-32">
              <p className="text-sm font-extrabold uppercase tracking-widest text-[#1557c4]">{inscrito ? "Tu lugar" : "Inscríbete"}</p>
              <h2 id="t-inscribirme" className="mt-1 font-display text-[2rem] font-extrabold leading-tight md:text-[2.5rem]">{inscrito ? "Ya estás en el banco" : "Un minuto que trabaja por ti"}</h2>
              <p className="mt-3 max-w-md text-muted-foreground">{inscrito ? "Aquí ves si una empresa pidió tu perfil, respondes con un toque y encuentras vacantes que encajan contigo hoy." : "Llena lo básico y listo. Mientras más completo tu perfil, más fácil es que una empresa te pida. Si ya hiciste tu CV en Enlace, se llena solo."}</p>
              <ul className="mt-6 space-y-3 text-sm">
                {["Gratis siempre, para ti", "Tu teléfono y tu correo no se muestran", "Pausas o borras tus datos cuando quieras"].map((x) => (
                  <li key={x} className="flex items-center gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#0f7a43]/12 text-[#0f7a43]"><Check className="size-4" aria-hidden="true" /></span><span className="font-semibold">{x}</span></li>
                ))}
              </ul>
            </div>
            <div className="fx-reveal fx-right">
              <div className="bt-luz rounded-[1.75rem]">
                <div className="rounded-[1.6rem] bg-surface p-5 sm:p-7">
                  {ficha === undefined ? <Loader2 className="mx-auto size-6 animate-spin text-primary" />
                    : ficha ? <MiInscripcion ficha={ficha} onCambio={setFicha} />
                    : <FormBanco origen={o ?? "pagina"} />}
                </div>
              </div>
            </div>
          </section>

          {/* 5 · El doble sí: línea que recorre y enciende cada paso */}
          <section id="doble-si" aria-labelledby="t-doble" className="scroll-mt-28">
            <p className="fx-reveal text-center text-sm font-extrabold uppercase tracking-widest text-[#1557c4]">Así funciona</p>
            <h2 id="t-doble" className="fx-reveal mt-1 text-center font-display text-[2rem] font-extrabold md:text-[2.5rem]">El doble sí</h2>
            <p className="fx-reveal mx-auto mt-2 max-w-xl text-center text-muted-foreground">La empresa dice «me interesa». Tú dices «a mí también». Solo entonces se conectan.</p>
            <div data-scrub="steps" className="fx-steps bt-pasos relative mt-10" style={{ "--n": PASOS.length } as Css}>
              <div aria-hidden="true" className="fx-track"><span /></div>
              <ol className="relative grid gap-5 md:grid-cols-4">
                {PASOS.map((p, i) => (
                  <li key={p.t} className="fx-step relative rounded-3xl border border-border bg-surface p-6 pl-16 md:pl-6 md:pt-16" style={{ "--i": i, "--c": p.c } as Css}>
                    <span aria-hidden="true" className="fx-dot absolute left-4 top-6 size-[22px] rounded-full ring-4 ring-surface md:left-1/2 md:top-4 md:-translate-x-1/2" />
                    <span className="grid size-12 place-items-center rounded-2xl text-white shadow-[0_12px_24px_-12px_var(--c)]" style={{ background: p.c }}><p.I className="size-5" aria-hidden="true" /></span>
                    <h3 className="mt-4 text-xl font-extrabold">{i + 1}. {p.t}</h3>
                    <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{p.d}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* 6 · Demanda del día: tarjetas que se voltean + barras que se llenan + inclinación con el cursor */}
          {demanda.length > 0 && (
            <section aria-labelledby="t-demanda">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#1557c4]">En vivo</p>
                  <h2 id="t-demanda" className="fx-reveal mt-1 font-display text-[2rem] font-extrabold md:text-[2.5rem]">Lo que más buscan las empresas hoy</h2>
                </div>
                <a href="/vacantes" className="fx-reveal inline-flex items-center gap-1 text-sm font-bold text-[#1557c4]">Ver todas las vacantes <ArrowRight className="size-4" aria-hidden="true" /></a>
              </div>
              <div data-fx-seen className="fx-cards mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {demanda.map(([a, n], i) => (
                  <a key={a} href={`/vacantes?area=${encodeURIComponent(a)}`} style={{ animationDelay: `${i * 100}ms` }} className="fx-flip fx-tilt group block rounded-3xl border border-border bg-surface p-6">
                    <p className="text-sm font-bold text-muted-foreground">#{i + 1}</p>
                    <p className="mt-1 text-xl font-extrabold">{a}</p>
                    <p className="mt-3 text-4xl font-extrabold tabular-nums text-[#1557c4]"><span data-count={n}>{n}</span> <span className="text-base font-bold text-muted-foreground">vacantes</span></p>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-secondary"><div className="fx-bar h-full rounded-full bg-gradient-to-r from-[#1d6ff2] to-[#0f7a43]" style={{ width: `${(n / demanda[0][1]) * 100}%`, animationDelay: `${300 + i * 120}ms` }} /></div>
                    <p className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[#1557c4]">Ver vacantes <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></p>
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* 7 · Beneficios: cortina que se levanta + íconos que entran girando */}
          <section aria-labelledby="t-beneficios">
            <h2 id="t-beneficios" className="fx-reveal text-center font-display text-[2rem] font-extrabold md:text-[2.5rem]">Por qué funciona</h2>
            <ul className="mt-8 grid gap-4 md:grid-cols-3">
              {BENEFICIOS.map((b, i) => (
                <li key={b.t} className="fx-reveal fx-wipe rounded-3xl border border-border bg-surface p-6" style={{ "--fx-d": `${i * 110}ms` } as Css}>
                  <span className="ent-ico grid size-12 place-items-center rounded-2xl bg-[#ffd84d] text-[#0a2f5c]"><b.I className="size-6" aria-hidden="true" /></span>
                  <h3 className="mt-4 text-xl font-extrabold">{b.t}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{b.d}</p>
                </li>
              ))}
            </ul>
          </section>

          {/* 8 · Para empresas: cartas que se reparten desde el centro */}
          <section aria-labelledby="t-empresas" className="rounded-[2rem] bg-[#0a2f5c] p-6 text-white sm:p-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-2xl">
                <p className="text-sm font-extrabold uppercase tracking-widest text-[#ffd84d]">¿Eres empresa?</p>
                <h2 id="t-empresas" className="mt-1 font-display text-[1.9rem] font-extrabold leading-tight md:text-[2.4rem]">Talento que ya dijo «me interesa»</h2>
                <p className="mt-2 text-white/80">{TALENTO_LISTO_ACTIVO ? "Busca en el banco desde tu panel y pide los perfiles que encajan, o pide una terna: te enviamos de 3 a 5 personas que ya dijeron que sí, en 72 horas (la primera es gratis). Solo te llegan personas que aceptaron tu oportunidad." : "Busca en el banco desde tu panel y pide los perfiles que encajan. Solo te llegan personas que aceptaron tu oportunidad."}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {TALENTO_LISTO_ACTIVO && <a href="/talento-listo?o=banco" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-5 font-bold text-[#0a2f5c]"><Sparkles className="size-5" aria-hidden="true" /> Candidatos listos en 72 h</a>}
                <a href="/panel?s=talento" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/15 px-5 font-bold text-white ring-1 ring-white/25"><Building2 className="size-5" aria-hidden="true" /> Buscar talento</a>
              </div>
            </div>
            <div data-scrub className="fx-deal mt-8 grid gap-4 md:grid-cols-3">
              {EMPRESAS.map((e) => (
                <div key={e.t} className="relative rounded-3xl bg-white/[0.08] p-6 ring-1 ring-white/15 backdrop-blur" style={{ "--k": e.k, zIndex: e.k === 0 ? 2 : 1 } as Css}>
                  <span className="grid size-11 place-items-center rounded-2xl bg-white text-[#0a2f5c]"><e.I className="size-5" aria-hidden="true" /></span>
                  <h3 className="mt-4 text-lg font-extrabold">{e.t}</h3>
                  <p className="mt-1 text-sm text-white/75">{e.d}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 9 · Lo que nunca hacemos: entran desde la derecha, una tras otra */}
          <section aria-labelledby="t-nunca" className="grid gap-6 lg:grid-cols-[1fr_1.4fr] lg:items-center">
            <div className="fx-reveal">
              <h2 id="t-nunca" className="font-display text-[2rem] font-extrabold leading-tight md:text-[2.5rem]">Lo que nunca hacemos</h2>
              <p className="mt-2 text-muted-foreground">Tus datos son tuyos. Esto es lo que te prometemos.</p>
              <a href="/privacidad#banco" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#1557c4]">Cómo cuidamos tus datos <ArrowRight className="size-4" aria-hidden="true" /></a>
            </div>
            <ul data-fx-seen className="fx-qlist space-y-3">
              {NUNCA.map((x, i) => (
                <li key={x} style={{ "--i": i } as Css} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive"><Ban className="size-4" aria-hidden="true" /></span>
                  <span className="font-semibold">{x}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 10 · Cierre: zoom que se abre */}
          <section data-scrub aria-labelledby="t-cierre" className="fx-zoom relative grid items-center gap-6 overflow-hidden bg-gradient-to-br from-[#0a2f5c] to-[#1557c4] p-8 text-white sm:p-12 md:grid-cols-[auto_1fr_auto]">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-[#ffd84d]/25 blur-[90px]" />
            <span className="fx-zoom-art relative grid size-20 place-items-center rounded-3xl bg-[#ffd84d] text-[#0a2f5c]"><Handshake className="size-10" aria-hidden="true" /></span>
            <div className="fx-zoom-text relative">
              <h2 id="t-cierre" className="font-display text-[1.9rem] font-extrabold leading-tight md:text-[2.5rem]">Tu próximo empleo puede encontrarte a ti</h2>
              <p className="mt-2 text-white/85">Un minuto hoy. Las empresas verificadas te piden, tú decides.</p>
            </div>
            <div className="fx-zoom-text relative flex flex-wrap gap-2">
              <a href="#inscribirme" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 font-bold text-[#0a2f5c]">{inscrito ? "Ver mi lugar" : "Quiero entrar"} <ArrowRight className="size-5" aria-hidden="true" /></a>
              <a href={`https://wa.me/?text=${encodeURIComponent("Mira esto: el Banco de Talento de Enlace Laboral. Es gratis, las empresas verificadas te piden y tú decides. https://enlacelaboralrd.com/banco-de-talento?o=amigo")}`} target="_blank" rel="noreferrer" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/15 px-5 font-bold text-white ring-1 ring-white/25"><MessageCircle className="size-5" aria-hidden="true" /> Compartir</a>
            </div>
          </section>
        </div></main>
      </div>
      <Footer />
    </div>
  );
}

/** Ejemplo de cómo funciona: la empresa ve el perfil sin contacto, la persona dice sí. Datos ilustrativos, marcados como ejemplo. */
function Escena() {
  return (
    <div className="fx-up relative hidden h-[26rem] [animation-delay:.3s] lg:block" aria-hidden="true">
      <p className="absolute -top-2 right-2 z-10 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white/70 ring-1 ring-white/15">Ejemplo</p>
      <div className="fx-depth-back absolute inset-0 rounded-[2rem] bg-white/[0.04] ring-1 ring-white/10" />
      <div className="fx-depth-front absolute inset-0">
        <div className="fx-pop absolute left-4 top-8 w-72 rounded-3xl bg-white p-5 text-[#0a1a33] shadow-[0_30px_60px_-25px_rgb(0_0_0/.6)]" style={{ animationDelay: ".55s, 1.3s" }}>
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-full bg-[#1d6ff2]/12 font-extrabold text-[#1557c4]">MR</span>
            <div className="min-w-0 flex-1"><p className="font-extrabold">María R.</p><p className="truncate text-sm font-semibold text-[#1557c4]">Auxiliar contable</p></div>
            <svg viewBox="0 0 44 44" className="size-12 -rotate-90"><circle cx="22" cy="22" r="18" fill="none" stroke="#e8eef8" strokeWidth="5" /><circle cx="22" cy="22" r="18" fill="none" stroke="#0f7a43" strokeWidth="5" strokeLinecap="round" strokeDasharray="113" strokeDashoffset="9" className="fx-ring" style={{ "--fx-c": 113 } as Css} /></svg>
          </div>
          <p className="mt-1 text-right text-xs font-extrabold text-[#0f7a43]">92% coincide</p>
          <p className="flex items-center gap-1 text-xs text-[#5b6b82]"><MapPin className="size-3" />Santiago · 3 a 5 años · Excel</p>
          <p className="mt-3 rounded-xl bg-[#f2f5fb] px-3 py-2 text-xs font-semibold text-[#5b6b82]">Teléfono y correo ocultos</p>
          <p className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#1d6ff2] text-sm font-bold text-white">Pedir este perfil</p>
        </div>
        <div className="fx-pop absolute right-2 top-40 w-64 overflow-hidden rounded-3xl bg-white text-[#0a1a33] shadow-[0_30px_60px_-25px_rgb(0_0_0/.6)]" style={{ animationDelay: ".85s, 2s" }}>
          <p className="flex items-center gap-1.5 bg-[#1d6ff2] px-4 py-2 text-xs font-bold text-white"><Sparkles className="size-3.5" /> Una empresa quiere tu perfil</p>
          <div className="p-4">
            <p className="font-extrabold">Auxiliar contable</p>
            <p className="text-xs text-[#5b6b82]">Empresa verificada · RD$30,000</p>
            <div className="mt-3 flex gap-2"><span className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-[#0f7a43] text-xs font-bold text-white"><Check className="size-3.5" /> Sí</span><span className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-[#eef1f6] text-xs font-bold text-[#5b6b82]"><X className="size-3.5" /> No</span></div>
          </div>
        </div>
        <div className="fx-pop absolute bottom-6 left-16 flex items-center gap-3 rounded-2xl bg-[#ffd84d] px-4 py-3 font-extrabold text-[#0a2f5c] shadow-[0_20px_40px_-20px_rgb(0_0_0/.6)]" style={{ animationDelay: "1.15s, 2.6s" }}>
          <span className="grid size-8 place-items-center rounded-full bg-[#0a2f5c] text-[#ffd84d]"><Check className="size-4" /></span> ¡Conectados!
        </div>
      </div>
    </div>
  );
}

const pesos = (n: number) => `RD$${n.toLocaleString("es-DO")}`;

function MiInscripcion({ ficha, onCambio }: { ficha: MiFicha; onCambio: (f: MiFicha | null) => void }) {
  const [ocupado, setOcupado] = useState("");
  const [ops, setOps] = useState<Oportunidad[] | null>(null);
  const cargar = () => void misOportunidades(ficha.token).then(setOps);
  useEffect(cargar, [ficha.token]); // eslint-disable-line react-hooks/exhaustive-deps

  const accion = async (a: "ocultar" | "activar" | "borrar") => {
    if (a === "borrar" && !window.confirm("¿Borrar tu inscripción? Se eliminan todos tus datos del Banco de Talento. No se puede deshacer.")) return;
    setOcupado(a);
    const ok = await salirBanco(ficha.token, a);
    setOcupado("");
    if (!ok) return void toast.error("No se pudo. Intenta otra vez.");
    if (a === "borrar") { toast.success("Listo. Borramos tus datos del Banco de Talento."); return onCambio(null); }
    onCambio({ ...ficha, estado: a === "ocultar" ? "oculto" : "activo" });
    toast.success(a === "ocultar" ? "Pausamos tu inscripción. Ninguna empresa te verá hasta que la actives." : "¡Activa otra vez! Las empresas pueden encontrarte.");
  };

  const responder = async (o: Oportunidad, si: boolean) => {
    setOcupado(o.id);
    const r = await responderOportunidad(ficha.token, o.id, si);
    setOcupado("");
    if (r === "aceptada") toast.success(`¡Listo! ${o.empresa} ya tiene tu perfil y tu contacto. Mucho éxito.`);
    else if (r === "rechazada") toast.success("Entendido. No compartimos nada con esa empresa.");
    else if (r === "vencida") toast.error("Esa vacante ya se cerró. Seguiremos tomándote en cuenta.");
    else toast.error("No se pudo responder. Intenta otra vez.");
    cargar();
  };

  const activo = ficha.estado === "activo";
  const pendientes = ops?.filter((o) => o.estado === "pendiente") ?? [];
  const pasadas = ops?.filter((o) => o.estado !== "pendiente") ?? [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-[#1557c4]">Tu lugar en el Banco de Talento</p>
        <h3 className="mt-1 text-2xl font-extrabold">{ficha.nombre.split(" ")[0]}, {activo ? "las empresas pueden encontrarte" : "tu inscripción está en pausa"}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground"><span className="font-semibold text-foreground">{ficha.puesto}</span> · {ficha.area} · <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{ficha.provincia}</span></p>
      </div>

      {activo && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-secondary/60 p-3"><p className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><Eye className="size-3.5" /> Te consideramos</p><p className="mt-1 text-2xl font-extrabold">{ficha.considerado ?? 0} <span className="text-sm font-semibold text-muted-foreground">{(ficha.considerado ?? 0) === 1 ? "vez" : "veces"}</span></p></div>
          <div className="rounded-2xl bg-secondary/60 p-3"><p className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><ThumbsUp className="size-3.5" /> Dijiste que sí</p><p className="mt-1 text-2xl font-extrabold">{ficha.interesado ?? 0}</p></div>
        </div>
      )}
      {activo && ficha.ultimo_si && !vigente(ficha.ultimo_si) && (
        <div className="rounded-2xl border border-[#ffd84d] bg-[#fff8db] p-4 text-sm text-[#5c4300]">
          <p className="font-bold">¿Sigues buscando? Confírmalo para que te sigamos recomendando.</p>
          <button type="button" disabled={!!ocupado} onClick={async () => { setOcupado("sigo"); const r = await seguirBuscando(ficha.token, "sigo"); setOcupado(""); if (r === "error" || r === "no_existe") return void toast.error("No se pudo. Intenta otra vez."); onCambio({ ...ficha, ultimo_si: new Date().toISOString() }); toast.success("¡Listo! Te seguimos tomando en cuenta."); }} className="btn-aplicar mt-3 inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm">{ocupado === "sigo" ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Sí, sigo buscando</button>
        </div>
      )}

      {ops === null ? <Loader2 className="size-5 animate-spin text-primary" /> : pendientes.length > 0 ? (
        <div className="space-y-3">
          {pendientes.map((o) => (
            <div key={o.id} className="fx-sobre overflow-hidden rounded-2xl border-2 border-[#1d6ff2]">
              <p className="flex items-center gap-2 bg-[#1d6ff2] px-4 py-2 text-sm font-bold text-white"><Sparkles className="size-4" /> Una empresa quiere tu perfil</p>
              <div className="p-4">
                <p className="text-lg font-extrabold leading-tight">{o.titulo}</p>
                <p className="inline-flex items-center gap-1 text-sm font-semibold"><Building2 className="size-4 text-[#1557c4]" />{o.empresa}{o.verificada && <BadgeCheck className="size-4 text-success" aria-label="Empresa verificada" />}</p>
                <p className="text-sm text-muted-foreground">{o.provincia}{o.modalidad ? ` · ${o.modalidad}` : ""}{o.salario_min ? ` · ${pesos(o.salario_min)}${o.salario_max ? ` – ${pesos(o.salario_max)}` : ""}` : ""}</p>
                {o.mensaje && <p className="mt-2 rounded-xl bg-secondary/70 p-3 text-sm">«{o.mensaje}»</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" disabled={!!ocupado} onClick={() => void responder(o, true)} className="fx-btn btn-aplicar inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm">{ocupado === o.id ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Sí, me interesa</button>
                  <a href={`/vacantes/${o.vacante_id}`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold hover:border-primary">Ver la vacante</a>
                  <button type="button" disabled={!!ocupado} onClick={() => void responder(o, false)} className="inline-flex h-11 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:text-foreground"><X className="size-4" /> No, gracias</button>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Si dices que sí, le enviamos tu perfil con tu WhatsApp o correo. Nunca pagues por un empleo.</p>
              </div>
            </div>
          ))}
        </div>
      ) : activo ? (
        <p className="flex items-start gap-2 rounded-2xl bg-success/10 p-4 text-sm"><Users className="mt-0.5 size-4 shrink-0 text-success" /> Tu perfil está activo. Cuando una empresa verificada te pida, la oportunidad aparece aquí. Guarda tu enlace privado o vuelve desde este mismo teléfono.</p>
      ) : null}

      {pasadas.length > 0 && (
        <ul className="space-y-1 text-sm">
          {pasadas.slice(0, 5).map((o) => <li key={o.id} className="flex justify-between gap-2"><span className="truncate">{o.titulo} · {o.empresa}</span><span className={o.estado === "aceptada" ? "font-semibold text-success" : "text-muted-foreground"}>{o.estado === "aceptada" ? "Dijiste que sí" : o.estado === "rechazada" ? "No te interesó" : "Cerró"}</span></li>)}
        </ul>
      )}

      <VacantesParaTi ficha={ficha} />

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        {activo
          ? <button type="button" disabled={!!ocupado} onClick={() => void accion("ocultar")} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold hover:border-primary">{ocupado === "ocultar" ? <Loader2 className="size-4 animate-spin" /> : <Pause className="size-4" />} Pausar</button>
          : <button type="button" disabled={!!ocupado} onClick={() => void accion("activar")} className="btn-aplicar inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm">{ocupado === "activar" ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} Activar otra vez</button>}
        <button type="button" disabled={!!ocupado} onClick={() => void accion("borrar")} className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:text-destructive">{ocupado === "borrar" ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />} Borrar mis datos</button>
        <a href="/insignias" className="inline-flex h-10 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-[#1557c4]">Destaca con una insignia <ArrowRight className="size-4" /></a>
      </div>
    </div>
  );
}
