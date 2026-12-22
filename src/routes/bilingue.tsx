import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, BadgeCheck, BellRing, Compass, FileText, Globe2, Headphones, Laptop, Mail, MapPin, Mic, RotateCcw, ShieldCheck, Sparkles, UserPlus, Users, X } from "lucide-react";

import { AlertaSector } from "@/components/site/AlertaSector";
import { DirectorioSector } from "@/components/site/DirectorioSector";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { LogoBilingue, SelloBilingue, SimboloBilingue } from "@/components/site/MarcaBilingue";
import { CNZFE_CC, PARES, PREGUNTAS, TIPOS_B, esBilingue, idiomasDe, nivelBilingue, tipoBilingue, type TipoB } from "@/lib/bilingue";
import { slug } from "@/lib/empleos";
import { iniciarFx } from "@/lib/fx-pagina";
import { imagenLanding, metaImagen } from "@/lib/og-meta";
import { CORREO_EMPRESAS, CORREO_INFO, fetchPublicadas, hace, SITIO, type Vacante } from "@/lib/vacantes";

type Busqueda = { tipo?: TipoB; nivel?: "avanzado" | "intermedio"; empresa?: string };
const str = (v: unknown, max = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
type Css = CSSProperties & Record<`--${string}`, string | number>;
type Fila = Vacante & { tb: TipoB; nivel: "avanzado" | "intermedio"; idiomas: string[] };

const POR_PAGINA = 24;
const TITULO = "Empleos bilingües en República Dominicana: call centers, remoto y hoteles | Enlace Bilingüe";
const DESC = "Vacantes que piden inglés u otro idioma en República Dominicana: call centers, servicio al cliente, trabajo remoto, hoteles y empresas globales. Prepárate para la entrevista en inglés y aplica gratis.";
const STICKER = "border-2 border-[#0d1440] shadow-[5px_5px_0_#0d1440]";
const TIPO = Object.fromEntries(TIPOS_B.map((t) => [t.id, t])) as Record<TipoB, (typeof TIPOS_B)[number]>;
const RUEDA = ["call centers.", "hoteles.", "trabajo remoto.", "empresas globales.", "más puertas.", "call centers."];
const PALABRAS = "Your English is your superpower. Úsalo aquí.".split(" ");
const fmt = (n: number) => n.toLocaleString("en-US");

export const Route = createFileRoute("/bilingue")({
  validateSearch: (s: Record<string, unknown>): Busqueda => {
    const t = str(s["tipo"], 20), n = str(s["nivel"], 20);
    return { tipo: TIPOS_B.some((x) => x.id === t) ? (t as TipoB) : undefined, nivel: n === "avanzado" || n === "intermedio" ? n : undefined, empresa: str(s["empresa"], 100) };
  },
  loader: async () => {
    const todas = await fetchPublicadas().catch(() => [] as Vacante[]);
    const filas: Fila[] = todas.filter(esBilingue).map((v) => ({ ...v, tb: tipoBilingue(v), nivel: nivelBilingue(v), idiomas: idiomasDe(v) }));
    return { filas };
  },
  head: () => ({
    meta: [
      { title: TITULO }, { name: "description", content: DESC },
      { property: "og:title", content: "Enlace Bilingüe · Empleos donde tu inglés vale en RD" }, { property: "og:description", content: DESC },
      ...metaImagen(imagenLanding("empleos-bilingues"), "Empleos bilingües en República Dominicana"),
    ],
    links: [{ rel: "canonical", href: `${SITIO}/bilingue` }],
  }),
  component: Bilingue,
});

function Bilingue() {
  const { filas } = Route.useLoaderData();
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/bilingue" });
  const raiz = useRef<HTMLDivElement>(null);
  const [visibles, setVisibles] = useState(POR_PAGINA);
  const [volteadas, setVolteadas] = useState<Set<number>>(new Set());
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  useEffect(() => setVisibles(POR_PAGINA), [s.tipo, s.nivel, s.empresa]);

  const filtrar = (cambio: Busqueda) => void navigate({ search: (p) => ({ ...p, ...cambio }), replace: true, resetScroll: false });
  const voltear = (i: number) => setVolteadas((v) => { const n = new Set(v); if (n.has(i)) n.delete(i); else n.add(i); return n; });

  const lista = useMemo(() => filas.filter((v) => (!s.tipo || v.tb === s.tipo) && (!s.nivel || v.nivel === s.nivel) && (!s.empresa || v.empresa === s.empresa)).sort((a, b) => b.creado.localeCompare(a.creado)), [filas, s.tipo, s.nivel, s.empresa]);
  const porTipo = useMemo(() => { const m = new Map<TipoB, number>(); filas.forEach((v) => m.set(v.tb, (m.get(v.tb) ?? 0) + 1)); return m; }, [filas]);
  const nAvanzado = filas.filter((v) => v.nivel === "avanzado").length;
  const otrosIdiomas = useMemo(() => { const m = new Map<string, number>(); filas.forEach((v) => v.idiomas.slice(1).forEach((l) => m.set(l, (m.get(l) ?? 0) + 1))); return [...m.entries()].sort((a, b) => b[1] - a[1]); }, [filas]);
  const directorio = useMemo(() => {
    const m = new Map<string, { nombre: string; n: number; polo: string; aliado: boolean }>();
    filas.forEach((v) => {
      if (!v.empresa || v.confidencial || /no indicada|confidencial/i.test(v.empresa)) return;
      const e = m.get(v.empresa) ?? { nombre: v.empresa, n: 0, polo: v.tb, aliado: false };
      e.n++; if (v.fuente === "Publicada por la empresa") e.aliado = true; m.set(v.empresa, e);
    });
    return [...m.values()];
  }, [filas]);
  const vitrina = useMemo(() => [...directorio].sort((a, b) => Number(b.aliado) - Number(a.aliado) || b.n - a.n).slice(0, 8), [directorio]);
  const recientes = useMemo(() => [...filas].filter((v) => !v.confidencial && !/confidencial/i.test(v.empresa)).sort((a, b) => b.creado.localeCompare(a.creado)).slice(0, 2), [filas]);
  const hayFiltro = !!(s.tipo || s.nivel || s.empresa);
  const pct = (n: number) => (filas.length ? Math.round((n / filas.length) * 100) : 0);

  return (
    <div ref={raiz} className="min-h-screen bg-[#0d1440] text-foreground">
      <Header />

      {/* ---------- Portada: chat que se escribe solo en dos idiomas, palabras gigantes de fondo y calcomanías ---------- */}
      <section data-fx-stack-first data-fx-depth className="relative overflow-hidden bg-[radial-gradient(110%_90%_at_80%_10%,#2b3bd1_0%,#0d1440_62%)] text-white">
        <div aria-hidden="true" className="bi-halftone pointer-events-none absolute inset-0" />
        <div aria-hidden="true" className="fx-depth-back pointer-events-none absolute inset-x-0 bottom-6 select-none overflow-hidden">
          <div className="bi-palabras flex w-max gap-10 whitespace-nowrap text-[7rem] font-black leading-none tracking-tight md:text-[10rem]">
            {[...Array(2)].map((_, k) => <span key={k} className="flex gap-10">{["HELLO", "HOLA", "BONJOUR", "OLÁ", "CIAO", "HALLO"].map((w) => <span key={w}>{w}</span>)}</span>)}
          </div>
        </div>

        <div className="relative mx-auto max-w-6xl px-5 pb-40 pt-10 sm:px-6 md:pt-14 lg:pb-48">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] lg:items-center">
            <div className="min-w-0">
              <div className="fx-up flex flex-wrap items-center gap-x-4 gap-y-3">
                <LogoBilingue claro />
                <span className="rotate-3 rounded-full border-2 border-[#0d1440] bg-[#ffd23f] px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-[#0d1440] shadow-[3px_3px_0_#ff3b5c]">Free · Gratis</span>
              </div>
              <h1 aria-label="Tu inglés te abre call centers, hoteles, trabajo remoto y empresas globales." className="fx-up mt-5 text-balance text-[2.5rem] font-extrabold leading-[1.05] tracking-tight [animation-delay:.1s] sm:text-6xl lg:text-[4rem]">
                <span aria-hidden="true">Tu inglés te abre</span>
                <span aria-hidden="true" className="block h-[1.12em] overflow-hidden">
                  <span className="tur-rueda flex flex-col whitespace-nowrap text-[#ffd23f]">{RUEDA.map((w, i) => <span key={i} className="h-[1.12em]">{w}</span>)}</span>
                </span>
              </h1>
              <p className="fx-up mt-6 max-w-xl text-lg leading-relaxed text-white/85 [animation-delay:.22s]">Todas las vacantes que piden inglés u otro idioma, en un solo lugar: call centers, servicio al cliente, trabajo remoto, hoteles y empresas globales. Y te preparamos para la entrevista en inglés.</p>
              <div className="fx-up mt-7 flex flex-wrap gap-3 [animation-delay:.34s]">
                <a href="#vacantes" className={`fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd23f] px-6 font-extrabold text-[#0d1440] ${STICKER}`}>Ver {filas.length} vacantes bilingües <ArrowRight className="size-4" aria-hidden="true" /></a>
                <a href="#entrevista" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold text-white ring-1 ring-white/25 hover:bg-white/20"><Mic className="size-4" aria-hidden="true" /> Practicar la entrevista</a>
                <a href="#alertas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold text-white ring-1 ring-white/25 hover:bg-white/20"><BellRing className="size-4" aria-hidden="true" /> Activar alertas</a>
              </div>
            </div>

            {/* Chat que se escribe solo */}
            <div className="fx-depth-front relative mx-auto w-full max-w-md" aria-label="Conversación de ejemplo en inglés y español">
              <div className={`relative rounded-[28px] bg-white p-4 text-[#0d1440] sm:p-5 ${STICKER} shadow-[8px_8px_0_#ff3b5c]`}>
                <div className="flex items-center gap-3 border-b-2 border-[#0d1440]/10 pb-3">
                  <span className="grid size-10 place-items-center rounded-full border-2 border-[#0d1440] bg-[#2b59ff] text-white"><Headphones className="size-5" aria-hidden="true" /></span>
                  <span className="leading-tight"><span className="block font-extrabold">Enlace Bilingüe</span><span className="flex items-center gap-1.5 text-xs text-[#4b5578]"><span className="size-2 rounded-full bg-[#22c55e]" /> online · en línea</span></span>
                  <span className="ml-auto rounded-full border-2 border-[#0d1440] px-2 py-0.5 text-[11px] font-extrabold">EN ⇄ ES</span>
                </div>
                <ul className="mt-4 space-y-2.5 text-[15px] font-semibold">
                  <li className="bi-msg max-w-[85%] rounded-2xl rounded-tl-md bg-[#eef1ff] px-4 py-2.5" style={{ animationDelay: ".6s" }}>Hi! How can I help you today?</li>
                  <li className="bi-msg ml-auto max-w-[85%] rounded-2xl rounded-tr-md bg-[#2b59ff] px-4 py-2.5 text-white" style={{ animationDelay: "1.5s" }}>¡Hola! Busco un trabajo donde use mi inglés.</li>
                  <li className="bi-msg max-w-[85%] rounded-2xl rounded-tl-md bg-[#eef1ff] px-4 py-2.5" style={{ animationDelay: "2.5s" }}>Great! We have <b className="text-[#2b59ff]">{filas.length} jobs</b> for you right now.</li>
                  <li className="bi-msg ml-auto max-w-[85%] rounded-2xl rounded-tr-md bg-[#ff3b5c] px-4 py-2.5 text-white" style={{ animationDelay: "3.5s" }}>¿En serio? ¿Dónde aplico?</li>
                  <li className="bi-msg flex max-w-[85%] items-center gap-1.5 rounded-2xl rounded-tl-md bg-[#eef1ff] px-4 py-3" style={{ animationDelay: "4.3s" }} aria-label="Escribiendo">
                    <span className="bi-punto size-2 rounded-full bg-[#0d1440]/50" /><span className="bi-punto size-2 rounded-full bg-[#0d1440]/50 [animation-delay:.15s]" /><span className="bi-punto size-2 rounded-full bg-[#0d1440]/50 [animation-delay:.3s]" />
                  </li>
                </ul>
              </div>
              <span aria-hidden="true" className={`fx-pop absolute -left-6 -top-6 -rotate-12 rounded-2xl bg-[#ffd23f] px-3 py-1.5 text-sm font-black text-[#0d1440] ${STICKER}`} style={{ animationDelay: ".9s, 2s" }}>Hiring now!</span>
              <span aria-hidden="true" className={`fx-pop absolute -bottom-5 -right-3 rotate-6 rounded-2xl bg-[#8fd3ff] px-3 py-1.5 text-sm font-black text-[#0d1440] ${STICKER}`} style={{ animationDelay: "1.1s, 2.6s" }}>¡Contratando!</span>
              {recientes[0] && (
                <Link to="/vacantes/$id" params={{ id: recientes[0].id }} className={`fx-pop absolute -bottom-16 left-2 hidden max-w-[17rem] items-center gap-2.5 rounded-2xl bg-white px-3 py-2.5 text-[#0d1440] lg:flex ${STICKER}`} style={{ animationDelay: "1.3s, 3s" }}>
                  <Sparkles className="size-5 shrink-0 text-[#ff3b5c]" aria-hidden="true" />
                  <span className="min-w-0"><span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#2b59ff]">Nueva · {hace(recientes[0].creado)}</span><span className="block truncate text-sm font-extrabold">{recientes[0].titulo}</span></span>
                </Link>
              )}
            </div>
          </div>

          <dl className="mt-24 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { n: CNZFE_CC.empleos, v: fmt(CNZFE_CC.empleos), t: "empleos en contact centers y BPO de zonas francas", f: "CNZFE, cierre de 2025" },
              { n: CNZFE_CC.empresas, v: String(CNZFE_CC.empresas), t: "empresas de contact center y BPO en zonas francas", f: "CNZFE, cierre de 2025" },
              { n: filas.length, v: String(filas.length), t: "vacantes bilingües abiertas hoy en Enlace", f: "Enlace Laboral, al momento" },
              { n: directorio.length, v: String(directorio.length), t: "empresas buscan hoy talento bilingüe aquí", f: "Enlace Laboral, al momento" },
            ].map((x, i) => (
              <div key={x.t} className="fx-pop rounded-2xl bg-[#0d1440]/70 p-4 ring-1 ring-white/20 backdrop-blur-md md:p-5" style={{ animationDelay: `${.55 + i * .12}s, ${1.4 + i * .5}s` }}>
                <dt className="sr-only">{x.t}</dt>
                <dd className="text-2xl font-extrabold tabular-nums text-[#ffd23f] md:text-3xl"><span data-count={x.n} data-fmt="miles">{x.v}</span></dd>
                <dd className="mt-1 text-xs font-semibold leading-snug text-white/80 md:text-sm">{x.t}</dd>
                <dd className="mt-2 text-[11px] text-white/50">Fuente: {x.f}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Todo lo demás se monta sobre la portada ---------- */}
      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-background">
        <div className="fx-marquee rounded-t-[40px] bg-[#ffd23f] py-4 text-[#0d1440]" aria-label="Puestos en dos idiomas">
          <ul>
            {[...PARES, ...PARES].map(([en, es], i) => (
              <li key={i} aria-hidden={i >= PARES.length || undefined} className="flex shrink-0 items-center px-2">
                <span className={`flex items-center gap-2 rounded-full border-2 border-[#0d1440] bg-white px-4 py-1 text-base font-extrabold md:text-lg ${i % 2 ? "rotate-2" : "-rotate-2"}`}>
                  <span className="text-[#2b59ff]">{en}</span><span aria-hidden="true" className="text-[#0d1440]/40">⇄</span><span className="text-[#ff3b5c]">{es}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <main className="mx-auto max-w-6xl space-y-24 px-5 py-16 sm:px-6 md:space-y-28 md:py-20">
          {/* ---------- ¿Qué tanto inglés piden?: barras que se llenan al bajar ---------- */}
          <section aria-labelledby="nivel-t" className="grid gap-10 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:items-center">
            <div>
              <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#2b59ff]">Datos de hoy</p>
              <h2 id="nivel-t" className="fx-reveal mt-2 text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">¿Qué tanto inglés piden de verdad?</h2>
              <p className="fx-reveal mt-4 text-lg text-muted-foreground">Contamos lo que dicen las {filas.length} vacantes bilingües abiertas hoy. No necesitas ser nativo para empezar: muchas piden un nivel intermedio o conversacional.</p>
            </div>
            <div data-scrub className={`fx-reveal rounded-[32px] bg-white p-6 text-[#0d1440] md:p-8 ${STICKER}`}>
              {[
                { t: "Piden inglés intermedio o conversacional", n: filas.length - nAvanzado, c: "#2b59ff" },
                { t: "Piden inglés avanzado o ser bilingüe", n: nAvanzado, c: "#ff3b5c" },
              ].map((x) => (
                <div key={x.t} className="mb-6">
                  <div className="flex items-baseline justify-between gap-3"><p className="font-bold">{x.t}</p><p className="text-3xl font-black tabular-nums" style={{ color: x.c }}>{pct(x.n)}%</p></div>
                  <div className="bi-barra mt-2 h-4 overflow-hidden rounded-full border-2 border-[#0d1440] bg-[#f1f3ff]" style={{ "--v": pct(x.n) / 100 } as Css}><span style={{ background: x.c }} /></div>
                </div>
              ))}
              <p className="mb-3 text-sm font-extrabold uppercase tracking-widest text-[#4b5578]">Dónde piden más</p>
              <div className="grid grid-cols-2 gap-3">
                {TIPOS_B.map((t) => (
                  <button key={t.id} type="button" onClick={() => { filtrar({ tipo: t.id, nivel: undefined, empresa: undefined }); document.getElementById("vacantes")?.scrollIntoView({ behavior: "smooth" }); }} className="rounded-2xl border-2 border-[#0d1440] p-3 text-left transition hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#0d1440]">
                    <span className="block text-2xl font-black tabular-nums" style={{ color: t.color }}>{porTipo.get(t.id) ?? 0}</span>
                    <span className="block text-sm font-semibold leading-snug">{t.nombre}</span>
                  </button>
                ))}
              </div>
              {otrosIdiomas.length > 0 && <p className="mt-4 text-sm text-[#4b5578]">Además del inglés: {otrosIdiomas.map(([l, n]) => `${l} (${n})`).join(", ")}.</p>}
            </div>
          </section>

          {/* ---------- Entrevista en inglés: tarjetas que se voltean al tocarlas ---------- */}
          <section id="entrevista" aria-labelledby="ent-t" className="scroll-mt-24 relative overflow-hidden rounded-[40px] bg-[#2b59ff] px-5 py-12 text-white sm:px-8 md:px-12 md:py-14">
            <div aria-hidden="true" className="bi-halftone pointer-events-none absolute inset-0 opacity-60" />
            <div className="relative">
              <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#ffd23f]">Practica la entrevista en inglés</p>
              <h2 id="ent-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">Las 4 preguntas que casi seguro te van a hacer</h2>
              <p className="fx-reveal mt-3 max-w-2xl text-lg text-white/85">Toca cada tarjeta para ver qué te están preguntando y cómo empezar tu respuesta.</p>
              <ul data-fx-seen className="fx-cards mt-8 grid gap-5 md:grid-cols-2">
                {PREGUNTAS.map((q, i) => {
                  const v = volteadas.has(i);
                  return (
                    <li key={q.en} className="fx-flip" style={{ animationDelay: `${i * 90}ms` }}>
                      <button type="button" aria-pressed={v} onClick={() => voltear(i)} className="bi-carta group block h-60 w-full text-left [perspective:1200px] sm:h-56" aria-label={`${q.en} ${v ? "Ver la pregunta" : "Ver cómo responder"}`}>
                        <span className={`bi-carta-in relative block size-full ${v ? "bi-volteada" : ""}`}>
                          <span className={`bi-cara absolute inset-0 flex flex-col rounded-3xl bg-white p-6 text-[#0d1440] ${STICKER}`}>
                            <span className="text-xs font-extrabold uppercase tracking-widest text-[#ff3b5c]">Pregunta {i + 1}</span>
                            <span className="mt-2 text-2xl font-black leading-tight md:text-[1.7rem]">“{q.en}”</span>
                            <span className="mt-auto flex items-center justify-between text-sm font-bold text-[#4b5578]">{q.es}<span className="inline-flex items-center gap-1 text-[#2b59ff]"><RotateCcw className="size-4" aria-hidden="true" /> Voltear</span></span>
                          </span>
                          <span className={`bi-cara bi-atras absolute inset-0 flex flex-col rounded-3xl bg-[#ffd23f] p-6 text-[#0d1440] ${STICKER}`}>
                            <span className="text-xs font-extrabold uppercase tracking-widest text-[#2b59ff]">Cómo responder</span>
                            <span className="mt-2 text-[15px] font-semibold leading-relaxed">{q.tip}</span>
                            <span className="mt-auto rounded-2xl bg-white/70 px-3 py-2 text-sm font-bold italic">“{q.ejemplo}”</span>
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="fx-reveal mt-8 flex flex-wrap gap-3">
                <Link to="/entrevista" className={`fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd23f] px-6 font-extrabold text-[#0d1440] ${STICKER}`}><Mic className="size-4" aria-hidden="true" /> Prepararme a fondo</Link>
                <Link to="/herramientas/brujula" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/30 hover:bg-white/20"><Compass className="size-4" aria-hidden="true" /> Descubrir para qué soy bueno</Link>
              </div>
            </div>
          </section>

          {/* ---------- Vacantes: título que se enciende + pestañas calcomanía ---------- */}
          <section id="vacantes" aria-labelledby="vac-t" className="scroll-mt-24">
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#2b59ff]">Vacantes bilingües</p>
            <h2 id="vac-t" data-scrub="steps" aria-label="Your English is your superpower. Úsalo aquí." className="fx-words mt-2 max-w-4xl text-balance text-4xl font-extrabold tracking-tight md:text-6xl md:leading-[1.04]" style={{ "--n": PALABRAS.length } as Css}>
              {PALABRAS.map((w, i) => <span key={i} aria-hidden="true" style={{ "--i": i } as Css} className={i >= 5 ? "text-[#ff3b5c]" : i === 3 ? "text-[#2b59ff]" : undefined}>{w}{" "}</span>)}
            </h2>

            <div role="group" aria-label="Tipo de empleo" className="mt-8 flex flex-wrap gap-3">
              <Tab activo={!s.tipo} color="#0d1440" onClick={() => filtrar({ tipo: undefined, empresa: undefined })}>Todas <b className="opacity-70">{filas.length}</b></Tab>
              {TIPOS_B.filter((t) => porTipo.get(t.id)).map((t, i) => (
                <Tab key={t.id} activo={s.tipo === t.id} color={t.color} giro={i % 2 ? 2 : -2} onClick={() => filtrar({ tipo: s.tipo === t.id ? undefined : t.id, empresa: undefined })}>{t.nombre} <b className="opacity-70">{porTipo.get(t.id)}</b></Tab>
              ))}
            </div>
            {s.tipo && <p className="mt-4 text-[15px] text-muted-foreground">{TIPO[s.tipo].frase}</p>}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div role="group" aria-label="Nivel de inglés" className="flex flex-wrap gap-2">
                {([["intermedio", "Inglés intermedio"], ["avanzado", "Avanzado / bilingüe"]] as const).map(([id, t]) => (
                  <button key={id} type="button" aria-pressed={s.nivel === id} onClick={() => filtrar({ nivel: s.nivel === id ? undefined : id, empresa: undefined })} className={`inline-flex min-h-11 items-center rounded-full border-2 border-[#0d1440] px-4 text-sm font-extrabold transition ${s.nivel === id ? "bg-[#0d1440] text-white" : "bg-white text-[#0d1440] hover:-translate-y-0.5"}`}>{t}</button>
                ))}
              </div>
              <p className="text-sm text-muted-foreground" aria-live="polite">{lista.length === 1 ? "1 vacante" : `${lista.length} vacantes`}{s.empresa ? ` de ${s.empresa}` : ""}</p>
              {hayFiltro && <button type="button" onClick={() => filtrar({ tipo: undefined, nivel: undefined, empresa: undefined })} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#2b59ff]"><X className="size-4" aria-hidden="true" /> Quitar filtros</button>}
            </div>

            {lista.length > 0 ? (
              <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {lista.slice(0, visibles).map((v, i) => (
                  <li key={v.id} className="fx-reveal" style={{ "--fx-d": `${(i % 3) * 90}ms` } as Css}>
                    <Link to="/vacantes/$id" params={{ id: v.id }} className={`group relative flex h-full flex-col gap-1.5 rounded-3xl bg-white p-5 pt-7 text-[#0d1440] transition duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_#0d1440] ${STICKER}`}>
                      <span className={`absolute -top-3 left-4 rounded-full border-2 border-[#0d1440] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white ${i % 2 ? "rotate-2" : "-rotate-2"}`} style={{ background: TIPO[v.tb].color }}>{TIPO[v.tb].corto}</span>
                      <span className="font-extrabold leading-snug group-hover:text-[#2b59ff]">{v.titulo}</span>
                      <span className="truncate text-sm text-[#4b5578]">{v.confidencial ? "Empresa confidencial" : v.empresa}</span>
                      <span className="mt-1 flex flex-wrap gap-1.5 text-xs">
                        <span className={`rounded-full px-2.5 py-1 font-extrabold ${v.nivel === "avanzado" ? "bg-[#ffe3e8] text-[#b3123a]" : "bg-[#e9eeff] text-[#1f3fd1]"}`}>{v.idiomas.join(" + ")} {v.nivel === "avanzado" ? "avanzado" : "intermedio"}</span>
                        <span className="rounded-full bg-[#f1f3ff] px-2.5 py-1 font-semibold"><MapPin className="mr-0.5 inline size-3" aria-hidden="true" />{v.provincia}</span>
                        {v.salario && <span className="rounded-full bg-[#fff6d6] px-2.5 py-1 font-semibold text-[#6b5200]">{v.salario}</span>}
                      </span>
                      <span className="mt-auto flex items-center justify-between pt-3 text-sm font-extrabold text-[#2b59ff]">Apply · Aplicar gratis <span className="text-xs font-semibold text-muted-foreground">{hace(v.creado)}</span></span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-6 rounded-3xl bg-[#0d1440] p-7 text-white">
                <p className="text-xl font-extrabold">No hay vacantes con estos filtros ahora mismo</p>
                <p className="mt-2 max-w-xl text-white/80">Activa tus alertas y te escribimos cuando salgan nuevas.</p>
                <a href="#alertas" className={`fx-btn mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#ffd23f] px-5 font-extrabold text-[#0d1440] ${STICKER}`}><BellRing className="size-4" aria-hidden="true" /> Activar alertas</a>
              </div>
            )}
            {lista.length > visibles && (
              <div className="mt-8 text-center"><button type="button" onClick={() => setVisibles((n) => n + POR_PAGINA)} className={`fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#2b59ff] px-6 font-extrabold text-white ${STICKER}`}>Ver más vacantes ({lista.length - visibles})</button></div>
            )}
          </section>

          {/* ---------- Alertas: bloque amarillo con campana ---------- */}
          <AlertaSector coleccion="bilingues" nombre="Enlace Bilingüe" Simbolo={SimboloBilingue} fondo="#ffd23f" frase="Recibe en tu correo las vacantes nuevas que piden inglés u otro idioma." />

          {/* ---------- Empresas: volteo al entrar + inclinación ---------- */}
          {vitrina.length > 0 && (
            <section aria-labelledby="emp-t">
              <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#2b59ff]">They're hiring · Están contratando</p>
              <h2 id="emp-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Empresas que buscan tu inglés hoy</h2>
              <ul data-fx-seen className="fx-cards mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
                {vitrina.map((e, i) => (
                  <li key={e.nombre} className="fx-flip" style={{ animationDelay: `${(i % 8) * 80}ms` }}>
                    <Link to="/empresa/$id" params={{ id: slug(e.nombre) }} className={`fx-tilt group flex h-full flex-col items-center gap-2 rounded-3xl bg-white p-5 text-center text-[#0d1440] ${STICKER}`}>
                      <SelloBilingue aliado={e.aliado} className="size-20 transition-transform duration-500 group-hover:rotate-[20deg]" />
                      <span className="line-clamp-2 font-extrabold leading-snug">{e.nombre}</span>
                      <span className="text-sm text-[#4b5578]">{e.n} {e.n === 1 ? "vacante bilingüe" : "vacantes bilingües"}</span>
                      <span className="rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase text-white" style={{ background: TIPO[e.polo as TipoB].color }}>{TIPO[e.polo as TipoB].corto}</span>
                      {e.aliado && <span className="rounded-full border-2 border-[#0d1440] bg-[#ffd23f] px-2.5 py-0.5 text-[11px] font-extrabold uppercase">Empresa aliada</span>}
                    </Link>
                  </li>
                ))}
              </ul>
              <DirectorioSector empresas={directorio} nombrePolo={(id) => TIPO[id as TipoB]?.nombre} Sello={SelloBilingue} aliadoTexto="Empresa aliada" sector="bilingüe" boton="Ver todas las empresas que contratan bilingües" />
            </section>
          )}

          {/* ---------- Prepárate: cortina que se levanta ---------- */}
          <section aria-labelledby="prep-t">
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#2b59ff]">Get ready · Prepárate</p>
            <h2 id="prep-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Llega a la entrevista con todo</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[
                { I: FileText, t: "Tu CV listo", d: "Créalo gratis y pon tu nivel de inglés bien claro: «Inglés avanzado (conversacional)» dice más que «inglés».", to: "/cv" as const, b: "Crear mi CV" },
                { I: Mic, t: "Entrevista sin nervios", d: "Preguntas reales, qué responder y cómo calmarte antes de la llamada o la prueba de inglés.", to: "/entrevista" as const, b: "Prepararme" },
                { I: BadgeCheck, t: "Insignias de habilidad", d: "Inglés de trabajo y servicio al cliente. Haz la prueba en línea y, si te va bien, lleva la insignia en tu CV.", to: "/insignias" as const, b: "Ver insignias" },
                { I: Users, t: "Banco de Talento", d: "Inscríbete y deja que las empresas que buscan bilingües te encuentren aunque hoy no apliques.", to: "/banco-de-talento" as const, b: "Inscribirme gratis" },
                { I: Laptop, t: "Trabajo remoto", d: "Todas las vacantes para trabajar desde tu casa en República Dominicana.", to: "/remoto" as const, b: "Ver Enlace Remoto" },
                { I: ShieldCheck, t: "Nadie serio te cobra", d: "Ni el curso de inglés «obligatorio» ni la prueba. Si te piden dinero para contratarte, es estafa.", to: "/herramientas/verificar-oferta" as const, b: "Verificar una oferta" },
              ].map(({ I, t, d, to, b, ...resto }, i) => (
                <article key={t} className="fx-reveal fx-wipe bi-wipe flex flex-col rounded-3xl border-2 border-[#0d1440] bg-white p-6 text-[#0d1440]" style={{ "--fx-d": `${(i % 3) * 110}ms` } as Css}>
                  <span className="ent-ico grid size-12 place-items-center rounded-2xl border-2 border-[#0d1440] bg-[#ffd23f]"><I className="size-6" aria-hidden="true" /></span>
                  <h3 className="mt-4 text-xl font-extrabold">{t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#4b5578]">{d}</p>
                  <Link to={to} params={("params" in resto ? resto.params : undefined) as never} className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-extrabold text-[#2b59ff]">{b} <ArrowRight className="size-4" aria-hidden="true" /></Link>
                </article>
              ))}
            </div>
          </section>

          {/* ---------- Para quien recluta: entradas desde los lados + sello que gira ---------- */}
          <section id="reclutadores" aria-labelledby="rec-t" className="relative scroll-mt-24 overflow-hidden rounded-[40px] bg-[#ff3b5c] px-5 py-12 text-white sm:px-8 md:px-12 md:py-16">
            <div aria-hidden="true" className="bi-halftone pointer-events-none absolute inset-0 opacity-50" />
            <div className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,.65fr)]">
              <div className="fx-reveal fx-left min-w-0">
                <p className="text-sm font-extrabold uppercase tracking-widest text-[#ffd23f]">Para quien recluta bilingües</p>
                <h2 id="rec-t" className="mt-3 text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">¿Contratas por olas? Publica cada campaña aquí.</h2>
                <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/95">Si reclutas para un call center, un BPO, un hotel o una empresa que trabaja en inglés, publica <b>todas tus vacantes</b> en Enlace Bilingüe: gratis y frente a candidatos que ya buscan usar su idioma. Di el nivel de inglés que pides y el horario, y llegan perfiles que encajan. Si <b>registras tu empresa</b>, llevas el sello amarillo de <b className="text-[#ffd23f]">Empresa aliada</b> y sales primero.</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to="/empresas" className={`fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd23f] px-6 font-extrabold text-[#0d1440] ${STICKER}`}><UserPlus className="size-4" aria-hidden="true" /> Registrar mi empresa gratis</Link>
                  <a href={`mailto:${CORREO_EMPRESAS}?subject=${encodeURIComponent("Quiero publicar vacantes bilingües en Enlace Bilingüe")}`} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/15 px-5 font-bold ring-1 ring-white/40 hover:bg-white/25"><Mail className="size-4" aria-hidden="true" /> Escríbenos</a>
                </div>
                <p className="mt-4 text-sm text-white/90">¿Tienes una campaña con muchas posiciones? Envía el flyer a <a href={`mailto:${CORREO_INFO}`} className="font-bold text-[#ffd23f] underline underline-offset-4">{CORREO_INFO}</a> y la publicamos por ti.</p>
              </div>
              <div className="fx-reveal fx-right flex flex-col items-center gap-4 text-center">
                <div className="relative"><div aria-hidden="true" className="absolute inset-0 scale-110 rounded-full bg-[#ffd23f]/40 blur-2xl" /><SelloBilingue aliado gira className="relative size-52 drop-shadow-[0_24px_50px_rgba(0,0,0,.35)] md:size-60" /></div>
                <p className="max-w-xs text-sm text-white/95"><b>El sello amarillo de Empresa aliada</b> es solo para las empresas que registran su cuenta en Enlace o nos envían sus vacantes directo.</p>
              </div>
            </div>
          </section>

          {/* ---------- Cierre: zoom que se abre ---------- */}
          <section data-scrub className="fx-zoom relative overflow-hidden bg-[#0d1440] px-7 py-10 text-white md:px-12 md:py-14">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-[#2b59ff]/50 blur-[90px]" />
            <div className="relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="fx-zoom-text">
                <p className="text-sm font-extrabold uppercase tracking-widest text-[#ffd23f]">Let's go · Vamos</p>
                <h2 className="mt-2 text-balance text-3xl font-extrabold tracking-tight md:text-4xl">Tu inglés ya es una ventaja. Úsala esta semana.</h2>
                <p className="mt-3 max-w-xl text-lg text-white/80">Practica las preguntas, arma tu CV y aplica a varias. Mientras más apliques, más rápido llega la llamada.</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a href="#vacantes" className={`fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd23f] px-6 font-extrabold text-[#0d1440] ${STICKER}`}><Globe2 className="size-4" aria-hidden="true" /> Ver vacantes bilingües</a>
                  <Link to="/cv" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20"><FileText className="size-4" aria-hidden="true" /> Crear mi CV gratis</Link>
                </div>
              </div>
              <div aria-hidden="true" className="fx-zoom-art relative mx-auto hidden size-44 place-items-center md:grid">
                <svg viewBox="0 0 200 200" className="fx-orbit absolute inset-0 size-full"><circle cx="100" cy="100" r="94" fill="none" stroke="#ffd23f" strokeOpacity=".6" strokeWidth="2" strokeDasharray="4 10" /></svg>
                <SimboloBilingue className="relative size-36 drop-shadow-[0_20px_40px_rgba(255,210,63,.3)]" />
              </div>
            </div>
          </section>
        </main>
      </div>
      <div className="relative z-10"><Footer /></div>
    </div>
  );
}

function Tab({ activo, color, giro = 0, onClick, children }: { activo: boolean; color: string; giro?: number; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={activo} onClick={onClick} style={activo ? { background: color, transform: `rotate(${giro}deg) translateY(-2px)` } : undefined}
      className={`inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-[#0d1440] px-5 text-[15px] font-extrabold transition duration-200 ${activo ? "text-white shadow-[4px_4px_0_#0d1440]" : "bg-white text-[#0d1440] hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#0d1440]"}`}>{children}</button>
  );
}
