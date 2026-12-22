import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, BadgeCheck, BellRing, Code2, Compass, Cpu, Database, FileText, LifeBuoy, Mail, MapPin, Mic, PenTool, Server, ShieldCheck, Terminal, UserPlus, Users, X, type LucideIcon } from "lucide-react";

import { AlertaSector } from "@/components/site/AlertaSector";
import { AliadoTechBloque, AliadoTechRuta, AliadoTechTarjeta } from "@/components/site/AliadoTech";
import { DirectorioSector } from "@/components/site/DirectorioSector";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { LogoTech, SelloTech, SimboloTech } from "@/components/site/MarcaTech";
import { slug } from "@/lib/empleos";
import { iniciarFx } from "@/lib/fx-pagina";
import { imagenLanding, metaImagen } from "@/lib/og-meta";
import { DATOS_TIC, ESPECIALIDADES, STACK, especialidadDe, esTech, nivelTech, stackDe, type Especialidad, type Nivel } from "@/lib/tech";
import { CORREO_EMPRESAS, CORREO_INFO, fetchPublicadas, hace, SITIO, type Vacante } from "@/lib/vacantes";

type Busqueda = { esp?: Especialidad; nivel?: Nivel; stack?: string; empresa?: string };
const str = (v: unknown, max = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
type Css = CSSProperties & Record<`--${string}`, string | number>;
type Fila = Vacante & { esp: Especialidad; nivel: Nivel; stack: string[] };

const POR_PAGINA = 24;
const TITULO = "Empleos de tecnología en República Dominicana: desarrollo, datos, ciberseguridad y soporte TI | Enlace Tech";
const DESC = "Vacantes de tecnología en República Dominicana: desarrolladores, datos e IA, ciberseguridad, cloud, redes y soporte TI. Mira qué tecnologías piden las empresas y aplica gratis.";
const STICKER = "border-2 border-[#39ff88] shadow-[5px_5px_0_#39ff88]";
const ESP = Object.fromEntries(ESPECIALIDADES.map((e) => [e.id, e])) as Record<Especialidad, (typeof ESPECIALIDADES)[number]>;
const ICONO: Record<Especialidad, LucideIcon> = { desarrollo: Code2, datos: Database, infra: Server, ciber: ShieldCheck, soporte: LifeBuoy, producto: PenTool };
const NIVELES: { id: Nivel; nombre: string }[] = [{ id: "junior", nombre: "Junior / entrada" }, { id: "mid", nombre: "Semi senior" }, { id: "senior", nombre: "Senior / líder" }];
const RUEDA = ["desarrolladores.", "analistas de datos.", "ciberseguridad.", "soporte TI.", "cloud y DevOps.", "desarrolladores."];
const PALABRAS = "Hello, world. Tu próximo empleo compila aquí.".split(" ");
const STACK_N = Object.fromEntries(STACK.map((s) => [s.id, s.nombre]));
const fmt = (n: number) => n.toLocaleString("en-US");

export const Route = createFileRoute("/tech")({
  validateSearch: (s: Record<string, unknown>): Busqueda => {
    const e = str(s["esp"], 20), n = str(s["nivel"], 10), k = str(s["stack"], 20);
    return { esp: ESPECIALIDADES.some((x) => x.id === e) ? (e as Especialidad) : undefined, nivel: NIVELES.some((x) => x.id === n) ? (n as Nivel) : undefined, stack: STACK.some((x) => x.id === k) ? k : undefined, empresa: str(s["empresa"], 100) };
  },
  loader: async () => {
    const todas = await fetchPublicadas().catch(() => [] as Vacante[]);
    const filas: Fila[] = todas.filter(esTech).map((v) => ({ ...v, esp: especialidadDe(v), nivel: nivelTech(v), stack: stackDe(v) }));
    return { filas };
  },
  head: () => ({
    meta: [
      { title: TITULO }, { name: "description", content: DESC },
      { property: "og:title", content: "Enlace Tech · Empleos de tecnología en RD" }, { property: "og:description", content: DESC },
      ...metaImagen(imagenLanding("tecnologia"), "Empleos de tecnología en República Dominicana"),
    ],
    links: [{ rel: "canonical", href: `${SITIO}/tech` }],
  }),
  component: Tech,
});

function Tech() {
  const { filas } = Route.useLoaderData();
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/tech" });
  const raiz = useRef<HTMLDivElement>(null);
  const [visibles, setVisibles] = useState(POR_PAGINA);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  useEffect(() => setVisibles(POR_PAGINA), [s.esp, s.nivel, s.stack, s.empresa]);

  const filtrar = (cambio: Busqueda) => void navigate({ search: (p) => ({ ...p, ...cambio }), replace: true, resetScroll: false });
  const irA = (cambio: Busqueda) => { filtrar({ esp: undefined, nivel: undefined, stack: undefined, empresa: undefined, ...cambio }); document.getElementById("vacantes")?.scrollIntoView({ behavior: "smooth" }); };

  const lista = useMemo(() => filas.filter((v) => (!s.esp || v.esp === s.esp) && (!s.nivel || v.nivel === s.nivel) && (!s.stack || v.stack.includes(s.stack)) && (!s.empresa || v.empresa === s.empresa)).sort((a, b) => b.creado.localeCompare(a.creado)), [filas, s.esp, s.nivel, s.stack, s.empresa]);
  const porEsp = useMemo(() => { const m = new Map<Especialidad, { n: number; jr: number }>(); filas.forEach((v) => { const e = m.get(v.esp) ?? { n: 0, jr: 0 }; e.n++; if (v.nivel === "junior") e.jr++; m.set(v.esp, e); }); return m; }, [filas]);
  const ranking = useMemo(() => { const m = new Map<string, number>(); filas.forEach((v) => v.stack.forEach((k) => m.set(k, (m.get(k) ?? 0) + 1))); return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10); }, [filas]);
  const nJunior = filas.filter((v) => v.nivel === "junior").length;
  const directorio = useMemo(() => {
    const m = new Map<string, { nombre: string; n: number; polo: string; aliado: boolean }>();
    filas.forEach((v) => {
      if (!v.empresa || v.confidencial || /no indicada|confidencial/i.test(v.empresa)) return;
      const e = m.get(v.empresa) ?? { nombre: v.empresa, n: 0, polo: v.esp, aliado: false };
      e.n++; if (v.fuente === "Publicada por la empresa") e.aliado = true; m.set(v.empresa, e);
    });
    return [...m.values()];
  }, [filas]);
  const vitrina = useMemo(() => [...directorio].sort((a, b) => Number(b.aliado) - Number(a.aliado) || b.n - a.n).slice(0, 8), [directorio]);
  const hayFiltro = !!(s.esp || s.nivel || s.stack || s.empresa);
  const top1 = ranking[0], top2 = ranking[1];
  const max = ranking[0]?.[1] ?? 1;

  // Líneas de la terminal de la portada (con los números reales de hoy).
  const terminal: { cmd?: string; out?: string; c?: string }[] = [
    { cmd: "enlace buscar --sector=tech --pais=RD" },
    { out: `✔ ${filas.length} vacantes de tecnología encontradas`, c: "#39ff88" },
    { cmd: `enlace match --stack=${top1 ? top1[0] : "sql"},${top2 ? top2[0] : "python"}` },
    { out: `→ ${top1 ? `${top1[1]} piden ${STACK_N[top1[0]]}` : "Cargando stack…"}${top2 ? ` · ${top2[1]} piden ${STACK_N[top2[0]]}` : ""}`, c: "#22d3ee" },
    { cmd: "enlace aplicar --gratis" },
    { out: `✔ ${nJunior} vacantes para empezar · 0 pesos`, c: "#ffd23f" },
  ];

  return (
    <div ref={raiz} className="min-h-screen bg-[#070b14] text-foreground">
      <Header />

      {/* ---------- Portada: terminal que se escribe sola, rejilla de circuito y calcomanías de código ---------- */}
      <section data-fx-stack-first data-fx-depth className="relative overflow-hidden bg-[radial-gradient(100%_80%_at_80%_10%,#13204a_0%,#070b14_60%)] text-white">
        <div aria-hidden="true" className="te-rejilla pointer-events-none absolute inset-0" />
        <div aria-hidden="true" className="te-lluvia pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 overflow-hidden font-mono text-xs leading-5 text-[#39ff88]/25 lg:block">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className="te-columna absolute top-0 whitespace-pre" style={{ left: `${i * 7.2}%`, animationDelay: `${-(i * 1.7) % 9}s`, animationDuration: `${8 + (i % 5) * 2}s` }}>
              {"01 {} </> 10 () [] => 11 && 00 ;; 01 <> 10 // 11 {} 00".split(" ").join("\n")}
            </span>
          ))}
        </div>

        <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-6 md:pt-14">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:items-center">
            <div className="min-w-0">
              <div className="fx-up flex flex-wrap items-center gap-x-4 gap-y-3">
                <LogoTech />
                <span className="-rotate-3 rounded-md border-2 border-[#070b14] bg-[#39ff88] px-3 py-1 font-mono text-xs font-extrabold uppercase tracking-widest text-[#070b14] shadow-[3px_3px_0_#ff4fd8]">free = true</span>
              </div>
              <h1 aria-label="Aquí se contrata a desarrolladores, analistas de datos, ciberseguridad, soporte TI y cloud." className="fx-up mt-5 text-balance text-[2.5rem] font-extrabold leading-[1.05] tracking-tight [animation-delay:.1s] sm:text-6xl lg:text-[4rem]">
                <span aria-hidden="true">Aquí se contrata</span>
                <span aria-hidden="true" className="block h-[1.12em] overflow-hidden font-mono">
                  <span className="tur-rueda flex flex-col whitespace-nowrap text-[#39ff88] [text-shadow:0_0_24px_rgba(57,255,136,.45)]">{RUEDA.map((w, i) => <span key={i} className="flex h-[1.12em] items-center"><span className="text-[.82em] leading-none">{w}</span></span>)}</span>
                </span>
              </h1>
              <p className="fx-up mt-6 max-w-xl text-lg leading-relaxed text-white/80 [animation-delay:.22s]">Todas las vacantes de tecnología de República Dominicana en un solo lugar: desarrollo, datos e IA, ciberseguridad, cloud, redes y soporte TI. Mira qué tecnologías piden las empresas y aplica gratis.</p>
              <div className="fx-up mt-7 flex flex-wrap gap-3 [animation-delay:.34s]">
                <a href="#vacantes" className={`fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#39ff88] px-6 font-extrabold text-[#070b14] ${STICKER} shadow-[5px_5px_0_#ff4fd8]`}>Ver {filas.length} vacantes tech <ArrowRight className="size-4" aria-hidden="true" /></a>
                <a href="#stack" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/5 px-5 font-mono font-bold text-white ring-1 ring-white/20 hover:bg-white/10"><Cpu className="size-4" aria-hidden="true" /> ¿Qué stack piden?</a>
                <a href="#alertas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/5 px-5 font-bold text-white ring-1 ring-white/20 hover:bg-white/10"><BellRing className="size-4" aria-hidden="true" /> Activar alertas</a>
              </div>
            </div>

            {/* Terminal que se escribe sola */}
            <div className="fx-depth-front relative mx-auto w-full max-w-lg" aria-label="Terminal de ejemplo con los datos de hoy">
              <div className={`overflow-hidden rounded-2xl bg-[#0f1626] font-mono text-[13px] sm:text-sm ${STICKER}`}>
                <div className="flex items-center gap-2 border-b border-white/10 bg-[#0b1120] px-4 py-2.5">
                  <span className="size-3 rounded-full bg-[#ff4fd8]" /><span className="size-3 rounded-full bg-[#ffd23f]" /><span className="size-3 rounded-full bg-[#39ff88]" />
                  <span className="ml-3 text-xs text-white/50">kim@enlace-rd: ~/empleos</span>
                </div>
                <ol className="space-y-1.5 p-4 sm:p-5">
                  {terminal.map((l, i) => (
                    <li key={i} className="te-linea" style={{ animationDelay: `${.6 + i * .75}s` } as Css}>
                      {l.cmd ? <span><span className="text-[#ff4fd8]">❯</span> <span className="text-white">{l.cmd}</span></span> : <span style={{ color: l.c }}>{l.out}</span>}
                    </li>
                  ))}
                  <li className="te-linea text-white" style={{ animationDelay: `${.6 + terminal.length * .75}s` }}><span className="text-[#ff4fd8]">❯</span> <span className="te-cursor inline-block h-4 w-2 translate-y-0.5 bg-[#39ff88]" /></li>
                </ol>
              </div>
              <span aria-hidden="true" className="fx-pop absolute -left-5 -top-6 -rotate-12 rounded-lg border-2 border-[#070b14] bg-[#ffd23f] px-2.5 py-1 font-mono text-sm font-black text-[#070b14] shadow-[3px_3px_0_#39ff88]" style={{ animationDelay: ".9s, 2s" }}>{"</>"}</span>
              <span aria-hidden="true" className="fx-pop absolute -bottom-5 -right-3 rotate-6 rounded-lg border-2 border-[#070b14] bg-[#ff4fd8] px-2.5 py-1 font-mono text-sm font-black text-white shadow-[3px_3px_0_#22d3ee]" style={{ animationDelay: "1.1s, 2.6s" }}>#hiring</span>
              <span aria-hidden="true" className="fx-pop absolute -right-6 top-10 rotate-3 rounded-lg border-2 border-[#070b14] bg-[#22d3ee] px-2.5 py-1 font-mono text-sm font-black text-[#070b14] shadow-[3px_3px_0_#a78bfa]" style={{ animationDelay: "1.3s, 3s" }}>{"{ RD }"}</span>
            </div>
          </div>

          <dl className="mt-14 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { n: filas.length, t: "vacantes de tecnología abiertas hoy", f: "Enlace Laboral, al momento" },
              { n: nJunior, t: "son para empezar (junior, auxiliar o trainee)", f: "Enlace Laboral, al momento" },
              { n: DATOS_TIC.empresas, t: "empresas con operaciones TIC en el país", f: "ONE, cierre de 2022" },
              { n: DATOS_TIC.empleos, t: "personas trabajan en esas empresas TIC", f: "ONE, cierre de 2022" },
            ].map((x, i) => (
              <div key={x.t} className="fx-pop rounded-xl border border-[#39ff88]/25 bg-[#0f1626]/80 p-4 backdrop-blur-md md:p-5" style={{ animationDelay: `${.55 + i * .12}s, ${1.4 + i * .5}s` }}>
                <dt className="sr-only">{x.t}</dt>
                <dd className="font-mono text-2xl font-extrabold tabular-nums text-[#39ff88] md:text-3xl"><span data-count={x.n} data-fmt="miles">{fmt(x.n)}</span></dd>
                <dd className="mt-1 text-xs font-semibold leading-snug text-white/75 md:text-sm">{x.t}</dd>
                <dd className="mt-2 font-mono text-[11px] text-white/45">// {x.f}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Todo lo demás se monta sobre la portada ---------- */}
      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-background">
        <div className="fx-marquee rounded-t-[40px] bg-[#39ff88] py-4 text-[#070b14]" aria-label="Tecnologías que piden las empresas">
          <ul>
            {[...STACK, ...STACK].map((t, i) => (
              <li key={i} aria-hidden={i >= STACK.length || undefined} className="flex shrink-0 items-center px-2">
                <span className={`rounded-md border-2 border-[#070b14] bg-[#070b14] px-3.5 py-1 font-mono text-base font-bold text-[#39ff88] md:text-lg ${i % 2 ? "rotate-2" : "-rotate-2"}`}>&lt;{t.nombre} /&gt;</span>
              </li>
            ))}
          </ul>
        </div>

        <main className="mx-auto max-w-6xl space-y-24 px-5 py-16 sm:px-6 md:space-y-28 md:py-20">
          {/* ---------- Ranking del stack: barras que se llenan al bajar; tocar filtra las vacantes ---------- */}
          {ranking.length > 0 && (
            <section id="stack" aria-labelledby="stack-t" className="scroll-mt-24 relative overflow-hidden rounded-[40px] bg-[#070b14] px-5 py-12 text-white sm:px-8 md:px-12 md:py-14">
              <div aria-hidden="true" className="te-rejilla pointer-events-none absolute inset-0 opacity-70" />
              <div className="relative grid gap-10 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lg:items-start">
                <div>
                  <p className="fx-reveal font-mono text-sm font-bold text-[#39ff88]">$ enlace stack --top=10</p>
                  <h2 id="stack-t" className="fx-reveal mt-3 text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">Lo que más piden las empresas hoy</h2>
                  <p className="fx-reveal mt-4 text-lg text-white/75">Contamos las tecnologías que nombran las {filas.length} vacantes tech abiertas. ¿Quieres saber qué aprender primero? Empieza por arriba.</p>
                  <p className="fx-reveal mt-4 font-mono text-sm text-white/50">// Toca una para ver sus vacantes.</p>
                </div>
                <ol data-scrub className="space-y-3">
                  {ranking.map(([k, n], i) => (
                    <li key={k} className="fx-reveal" style={{ "--fx-d": `${i * 60}ms` } as Css}>
                      <button type="button" onClick={() => irA({ stack: k })} className="group block w-full text-left">
                        <span className="flex items-baseline justify-between gap-3 font-mono text-sm"><span className="font-bold text-white group-hover:text-[#39ff88]"><span className="text-white/40">{String(i + 1).padStart(2, "0")}</span> {STACK_N[k]}</span><span className="tabular-nums text-[#39ff88]">{n} {n === 1 ? "vacante" : "vacantes"}</span></span>
                        <span className="te-barra mt-1.5 block h-3 overflow-hidden rounded-sm bg-white/10" style={{ "--v": n / max } as Css}><span style={{ background: ["#39ff88", "#22d3ee", "#a78bfa", "#ff4fd8", "#ffd23f"][i % 5] }} /></span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          )}

          {/* ---------- Elige tu camino: tarjetas que se voltean al entrar y se inclinan con el cursor ---------- */}
          <section aria-labelledby="cam-t">
            <p className="fx-reveal font-mono text-sm font-bold text-[#16a34a]">$ enlace caminos --list</p>
            <h2 id="cam-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Elige tu camino en tecnología</h2>
            <p className="fx-reveal mt-3 max-w-2xl text-lg text-muted-foreground">Seis caminos, cada uno con sus vacantes de hoy y cuántas son para empezar.</p>
            <ul data-fx-seen className="fx-cards mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[...ESPECIALIDADES].sort((a, b) => (porEsp.get(b.id)?.n ?? 0) - (porEsp.get(a.id)?.n ?? 0)).map((e, i) => {
                const I = ICONO[e.id]; const d = porEsp.get(e.id) ?? { n: 0, jr: 0 };
                return (
                  <li key={e.id} className="fx-flip" style={{ animationDelay: `${i * 80}ms` }}>
                    <button type="button" onClick={() => irA({ esp: e.id })} className="fx-tilt group flex h-full w-full flex-col rounded-2xl border-2 border-[#070b14] bg-white text-left text-[#070b14] shadow-[5px_5px_0_#070b14]">
                      <span className="flex items-center gap-2 rounded-t-[14px] border-b-2 border-[#070b14] bg-[#070b14] px-4 py-2 font-mono text-xs text-white/70">
                        <span className="size-2.5 rounded-full" style={{ background: e.color }} /> ~/{e.id} <span className="ml-auto" style={{ color: e.color }}>$ {e.cmd}</span>
                      </span>
                      <span className="flex flex-1 flex-col p-5">
                        <span className="grid size-12 place-items-center rounded-xl border-2 border-[#070b14]" style={{ background: e.color }}><I className="size-6" aria-hidden="true" /></span>
                        <span className="mt-3 text-xl font-extrabold">{e.nombre}</span>
                        <span className="mt-1 text-[15px] leading-relaxed text-[#4b5578]">{e.frase}</span>
                        <span className="mt-auto flex items-center justify-between pt-4 font-mono text-sm">
                          <span><b className="text-lg">{d.n}</b> vacantes{d.jr > 0 && <span className="text-[#16a34a]"> · {d.jr} junior</span>}</span>
                          <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* ---------- Vacantes: título que se enciende + filtros de especialidad, nivel y stack ---------- */}
          <section id="vacantes" aria-labelledby="vac-t" className="scroll-mt-24">
            <p className="fx-reveal font-mono text-sm font-bold text-[#16a34a]">$ enlace vacantes --tech</p>
            <h2 id="vac-t" data-scrub="steps" aria-label={PALABRAS.join(" ")} className="fx-words mt-2 max-w-4xl text-balance text-4xl font-extrabold tracking-tight md:text-6xl md:leading-[1.04]" style={{ "--n": PALABRAS.length } as Css}>
              {PALABRAS.map((w, i) => <span key={i} aria-hidden="true" style={{ "--i": i } as Css} className={i < 2 ? "font-mono text-[#16a34a]" : i >= 5 ? "text-[#7c3aed]" : undefined}>{w}{" "}</span>)}
            </h2>

            <div role="group" aria-label="Especialidad" className="mt-8 flex flex-wrap gap-2.5">
              <Tab activo={!s.esp} color="#070b14" onClick={() => filtrar({ esp: undefined, empresa: undefined })}>Todas <b className="opacity-70">{filas.length}</b></Tab>
              {ESPECIALIDADES.filter((e) => porEsp.get(e.id)?.n).map((e) => (
                <Tab key={e.id} activo={s.esp === e.id} color={e.color} oscuro={e.id === "soporte" || e.id === "desarrollo" || e.id === "datos"} onClick={() => filtrar({ esp: s.esp === e.id ? undefined : e.id, empresa: undefined })}>{e.nombre} <b className="opacity-70">{porEsp.get(e.id)?.n}</b></Tab>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {NIVELES.map((n) => (
                <button key={n.id} type="button" aria-pressed={s.nivel === n.id} onClick={() => filtrar({ nivel: s.nivel === n.id ? undefined : n.id, empresa: undefined })} className={`inline-flex min-h-11 items-center rounded-lg border-2 border-[#070b14] px-4 font-mono text-sm font-bold transition ${s.nivel === n.id ? "bg-[#070b14] text-[#39ff88]" : "bg-white text-[#070b14] hover:-translate-y-0.5"}`}>{n.nombre}</button>
              ))}
              {s.stack && <button type="button" onClick={() => filtrar({ stack: undefined })} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border-2 border-[#070b14] bg-[#39ff88] px-4 font-mono text-sm font-bold text-[#070b14]">&lt;{STACK_N[s.stack]} /&gt; <X className="size-4" aria-hidden="true" /></button>}
            </div>
            {s.esp && <p className="mt-4 text-[15px] text-muted-foreground">{ESP[s.esp].frase}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <p className="font-mono text-sm text-muted-foreground" aria-live="polite">{lista.length} {lista.length === 1 ? "resultado" : "resultados"}{s.empresa ? ` de ${s.empresa}` : ""}</p>
              {hayFiltro && <button type="button" onClick={() => filtrar({ esp: undefined, nivel: undefined, stack: undefined, empresa: undefined })} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#7c3aed]"><X className="size-4" aria-hidden="true" /> Quitar filtros</button>}
            </div>

            {lista.length > 0 ? (
              <ul className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {lista.slice(0, visibles).flatMap((v, i) => {
                  const e = ESP[v.esp];
                  // Aliado (NST) después de la 5.ª y de la 17.ª vacante: nunca en las primeras posiciones.
                  const aliado = i === 5 || i === 17 ? [<li key={`aliado-${i}`} className="fx-reveal"><AliadoTechTarjeta turno={i === 5 ? 0 : 1} /></li>] : [];
                  return [...aliado, (
                    <li key={v.id} className="fx-reveal" style={{ "--fx-d": `${(i % 3) * 90}ms` } as Css}>
                      <Link to="/vacantes/$id" params={{ id: v.id }} className="group flex h-full flex-col overflow-hidden rounded-2xl border-2 border-[#070b14] bg-white text-[#070b14] shadow-[5px_5px_0_#070b14] transition duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_#070b14]">
                        <span className="flex items-center gap-2 bg-[#070b14] px-4 py-2 font-mono text-xs text-white/70"><span className="size-2.5 rounded-full" style={{ background: e.color }} />{e.corto.toLowerCase()}.vacante <span className="ml-auto text-white/50">{hace(v.creado)}</span></span>
                        <span className="flex flex-1 flex-col gap-1.5 p-5">
                          <span className="font-extrabold leading-snug group-hover:text-[#7c3aed]">{v.titulo}</span>
                          <span className="truncate text-sm text-[#4b5578]">{v.confidencial ? "Empresa confidencial" : v.empresa}</span>
                          <span className="mt-1 flex flex-wrap gap-1.5 font-mono text-[11px]">
                            <span className="rounded-md bg-[#070b14] px-2 py-1 font-bold text-[#39ff88]">{NIVELES.find((n) => n.id === v.nivel)!.nombre.split(" /")[0]}</span>
                            {v.stack.slice(0, 3).map((k) => <span key={k} className="rounded-md border border-[#070b14]/20 bg-[#f1f5f9] px-2 py-1 font-semibold">{STACK_N[k]}</span>)}
                          </span>
                          <span className="mt-1 flex flex-wrap gap-1.5 text-xs">
                            <span className="rounded-full bg-[#f1f5f9] px-2.5 py-1 font-semibold"><MapPin className="mr-0.5 inline size-3" aria-hidden="true" />{v.provincia}</span>
                            {v.salario && <span className="rounded-full bg-[#dcfce7] px-2.5 py-1 font-semibold text-[#166534]">{v.salario}</span>}
                          </span>
                          <span className="mt-auto pt-3 font-mono text-sm font-bold text-[#7c3aed]">aplicar() → gratis</span>
                        </span>
                      </Link>
                    </li>
                  )];
                })}
              </ul>
            ) : (
              <div className="mt-6 rounded-2xl bg-[#070b14] p-7 font-mono text-white">
                <p className="text-xl font-bold text-[#ff4fd8]">404 · No hay vacantes con estos filtros</p>
                <p className="mt-2 max-w-xl text-white/75">Prueba con menos filtros o activa tus alertas y te avisamos cuando salgan.</p>
                <a href="#alertas" className="fx-btn mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#39ff88] px-5 font-extrabold text-[#070b14]"><BellRing className="size-4" aria-hidden="true" /> Activar alertas</a>
              </div>
            )}
            {lista.length > visibles && (
              <div className="mt-8 text-center"><button type="button" onClick={() => setVisibles((n) => n + POR_PAGINA)} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl border-2 border-[#070b14] bg-[#070b14] px-6 font-mono font-bold text-[#39ff88] shadow-[5px_5px_0_#39ff88]">cargarMás({lista.length - visibles})</button></div>
            )}
          </section>

          {/* ---------- Alertas: bloque verde neón ---------- */}
          <AlertaSector coleccion="tech" nombre="Enlace Tech" Simbolo={SimboloTech} fondo="#39ff88" frase="Recibe en tu correo las vacantes nuevas de desarrollo, datos, ciberseguridad, cloud y soporte TI." />

          {/* ---------- Cómo entrar a tech: línea que enciende cada paso ---------- */}
          <section aria-labelledby="ruta-t">
            <p className="fx-reveal font-mono text-sm font-bold text-[#16a34a]">$ enlace ruta --primer-empleo-tech</p>
            <h2 id="ruta-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">¿Cómo entro a tecnología si estoy empezando?</h2>
            <p className="fx-reveal mt-3 max-w-2xl text-lg text-muted-foreground">Hoy hay {nJunior} vacantes tech para empezar. Este es el camino, con herramientas gratis de Enlace.</p>
            <div data-scrub="steps" className="fx-steps te-ruta relative mt-10" style={{ "--n": 4 } as Css}>
              <div aria-hidden="true" className="fx-track"><span /></div>
              <ol className="relative grid gap-5 md:grid-cols-4">
                {[
                  { I: LifeBuoy, t: "Entra por soporte o QA", d: "Soporte TI, help desk y pruebas de software son las puertas más comunes para empezar.", to: "#vacantes" as const, b: "Ver vacantes junior", c: "#ffd23f", click: () => irA({ nivel: "junior" }) },
                  { I: Cpu, t: "Aprende lo que piden", d: "Mira el ranking del stack: lo que más se repite es lo que más te conviene aprender primero.", to: "#stack" as const, b: "Ver el ranking", c: "#22d3ee" },
                  { I: BadgeCheck, t: "Demuéstralo", d: "Haz una prueba de inglés, Excel o atención al detalle, y pon en tu CV tus proyectos y tu portafolio o GitHub.", to: "/insignias" as const, b: "Ver insignias", c: "#a78bfa" },
                  { I: Mic, t: "Pasa la entrevista", d: "Prepárate para la entrevista y la prueba técnica: explica cómo piensas, no solo el resultado.", to: "/entrevista" as const, b: "Prepararme", c: "#ff4fd8" },
                ].map((p, i) => (
                  <li key={p.t} className="fx-step relative flex flex-col rounded-2xl border-2 border-[#070b14] bg-white p-6 pl-16 text-[#070b14] md:pl-6 md:pt-16" style={{ "--i": i, "--c": p.c } as Css}>
                    <span aria-hidden="true" className="fx-dot absolute left-4 top-6 size-[22px] rounded-full border-2 border-[#070b14] md:left-1/2 md:top-4 md:-translate-x-1/2" />
                    <span className="grid size-12 place-items-center rounded-xl border-2 border-[#070b14]" style={{ background: p.c }}><p.I className="size-6" aria-hidden="true" /></span>
                    <h3 className="mt-3 text-lg font-extrabold leading-tight"><span className="font-mono text-[#7c3aed]">0{i + 1}.</span> {p.t}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[#4b5578]">{p.d}</p>
                    {i === 2 && <AliadoTechRuta />}
                    {p.to.startsWith("#")
                      ? <a href={p.to} onClick={p.click} className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-extrabold text-[#7c3aed] hover:underline">{p.b} <ArrowRight className="size-4" aria-hidden="true" /></a>
                      : <Link to={p.to as "/insignias"} className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-extrabold text-[#7c3aed] hover:underline">{p.b} <ArrowRight className="size-4" aria-hidden="true" /></Link>}
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* ---------- Datos del sector: cortina que se levanta ---------- */}
          <section aria-labelledby="dat-t">
            <p className="fx-reveal font-mono text-sm font-bold text-[#16a34a]">$ cat datos_tic_rd.json</p>
            <h2 id="dat-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">El país necesita más talento tech</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {[
                { n: fmt(DATOS_TIC.empresas), t: "empresas con operaciones TIC", d: `Y emplean a ${fmt(DATOS_TIC.empleos)} personas.`, f: "ONE, cierre de 2022", c: "#39ff88" },
                { n: "Talento", t: "es lo que más falta", d: "El plan del Gobierno para atraer empresas TIC (2026-2036) señala la poca disponibilidad de talento TIC como una de las limitaciones del país.", f: "MICM y PNUD, 2026", c: "#22d3ee" },
                { n: `${DATOS_TIC.mujeresPct}%`, t: "de quienes estudian carreras TIC son mujeres", d: "Hay espacio de sobra: si eres mujer y te gusta la tecnología, este camino también es tuyo.", f: "BID", c: "#ff4fd8" },
              ].map((x, i) => (
                <article key={x.t} className="fx-reveal fx-wipe te-wipe flex flex-col rounded-2xl border-2 border-[#070b14] bg-[#070b14] p-6 text-white" style={{ "--fx-d": `${i * 110}ms` } as Css}>
                  <p className="font-mono text-4xl font-extrabold" style={{ color: x.c }}>{x.n}</p>
                  <h3 className="mt-1 text-lg font-extrabold">{x.t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-white/75">{x.d}</p>
                  <p className="mt-auto pt-4 font-mono text-xs text-white/45">// Fuente: {x.f}</p>
                </article>
              ))}
            </div>
          </section>

          {/* ---------- Empresas: volteo + inclinación ---------- */}
          {vitrina.length > 0 && (
            <section aria-labelledby="emp-t">
              <p className="fx-reveal font-mono text-sm font-bold text-[#16a34a]">$ enlace empresas --hiring</p>
              <h2 id="emp-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Empresas que contratan talento tech</h2>
              <ul data-fx-seen className="fx-cards mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
                {vitrina.map((e, i) => (
                  <li key={e.nombre} className="fx-flip" style={{ animationDelay: `${(i % 8) * 80}ms` }}>
                    <Link to="/empresa/$id" params={{ id: slug(e.nombre) }} className="fx-tilt group flex h-full flex-col items-center gap-2 rounded-2xl border-2 border-[#070b14] bg-white p-5 text-center text-[#070b14] shadow-[5px_5px_0_#070b14]">
                      <SelloTech aliado={e.aliado} className="size-20 transition-transform duration-500 group-hover:rotate-[20deg]" />
                      <span className="line-clamp-2 font-extrabold leading-snug">{e.nombre}</span>
                      <span className="font-mono text-sm text-[#4b5578]">{e.n} {e.n === 1 ? "vacante" : "vacantes"}</span>
                      {e.aliado && <span className="rounded-md border-2 border-[#070b14] bg-[#39ff88] px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase">Empresa aliada</span>}
                    </Link>
                  </li>
                ))}
              </ul>
              <DirectorioSector empresas={directorio} nombrePolo={(id) => ESP[id as Especialidad]?.nombre} Sello={SelloTech} aliadoTexto="Empresa aliada" sector="tech" boton="Ver todas las empresas que contratan tech" />
            </section>
          )}

          {/* ---------- Para quien recluta: entradas desde los lados + sello que gira ---------- */}
          <section id="reclutadores" aria-labelledby="rec-t" className="relative scroll-mt-24 overflow-hidden rounded-[40px] bg-[#13204a] px-5 py-12 text-white sm:px-8 md:px-12 md:py-16">
            <div aria-hidden="true" className="te-rejilla pointer-events-none absolute inset-0" />
            <div className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,.65fr)]">
              <div className="fx-reveal fx-left min-w-0">
                <p className="font-mono text-sm font-bold text-[#39ff88]">// para quien recluta tech</p>
                <h2 id="rec-t" className="mt-3 text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">¿Buscas devs, analistas o soporte? Publica gratis aquí.</h2>
                <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/85">Encontrar talento tech en RD es difícil. Publica <b className="text-white">cada vacante</b> en Enlace Tech: di el stack, el nivel y si es remoto o híbrido, y llegas a quienes buscan justo eso. Si <b className="text-white">registras tu empresa</b>, llevas el sello verde de <b className="text-[#39ff88]">Empresa aliada</b> y sales primero.</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to="/empresas" className={`fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#39ff88] px-6 font-extrabold text-[#070b14] ${STICKER} shadow-[5px_5px_0_#ff4fd8]`}><UserPlus className="size-4" aria-hidden="true" /> Registrar mi empresa gratis</Link>
                  <a href={`mailto:${CORREO_EMPRESAS}?subject=${encodeURIComponent("Quiero publicar vacantes en Enlace Tech")}`} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20"><Mail className="size-4" aria-hidden="true" /> Escríbenos</a>
                </div>
                <p className="mt-4 text-sm text-white/75">¿Tienes varias posiciones? Envía el listado a <a href={`mailto:${CORREO_INFO}`} className="font-bold text-[#39ff88] underline underline-offset-4">{CORREO_INFO}</a> y lo publicamos por ti.</p>
              </div>
              <div className="fx-reveal fx-right flex flex-col items-center gap-4 text-center">
                <div className="relative"><div aria-hidden="true" className="absolute inset-0 scale-110 rounded-full bg-[#39ff88]/25 blur-2xl" /><SelloTech aliado gira className="relative size-52 drop-shadow-[0_24px_50px_rgba(0,0,0,.45)] md:size-60" /></div>
                <p className="max-w-xs text-sm text-white/80"><b className="text-white">El sello verde de Empresa aliada</b> es solo para las empresas que registran su cuenta en Enlace o nos envían sus vacantes directo.</p>
              </div>
            </div>
          </section>

          {/* ---------- Aliado para quien recluta tech (hoy Neuro STEM Talent); se maneja en Espacios de marcas ---------- */}
          <AliadoTechBloque vacantes={filas.length} />

          {/* ---------- Herramientas: aparecen al bajar ---------- */}
          <section aria-labelledby="her-t">
            <h2 id="her-t" className="fx-reveal text-2xl font-extrabold tracking-tight md:text-3xl">Más herramientas para tu búsqueda</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { I: FileText, t: "Tu CV en PDF", to: "/cv" as const },
                { I: Compass, t: "La Brújula", to: "/herramientas/brujula" as const },
                { I: Users, t: "Banco de Talento", to: "/banco-de-talento" as const },
                { I: Terminal, t: "Verificar una oferta", to: "/herramientas/verificar-oferta" as const },
              ].map(({ I, t, to }) => (
                <Link key={t} to={to} className="fx-reveal group flex items-center gap-3 rounded-2xl border-2 border-[#070b14] bg-white p-4 font-bold text-[#070b14] shadow-[4px_4px_0_#070b14] transition hover:-translate-y-0.5">
                  <span className="grid size-10 place-items-center rounded-lg bg-[#070b14] text-[#39ff88]"><I className="size-5" aria-hidden="true" /></span>{t}
                  <ArrowRight className="ml-auto size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>

          {/* ---------- Cierre: zoom que se abre ---------- */}
          <section data-scrub className="fx-zoom relative overflow-hidden bg-[#070b14] px-7 py-10 text-white md:px-12 md:py-14">
            <div aria-hidden="true" className="te-rejilla pointer-events-none absolute inset-0" />
            <div className="relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="fx-zoom-text">
                <p className="font-mono text-sm font-bold text-[#39ff88]">$ git commit -m "nuevo empleo"</p>
                <h2 className="mt-2 text-balance text-3xl font-extrabold tracking-tight md:text-4xl">Tu próximo empleo en tecnología empieza con un clic.</h2>
                <p className="mt-3 max-w-xl text-lg text-white/75">Mira lo que piden, ajusta tu CV y aplica a varias esta semana.</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a href="#vacantes" className={`fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#39ff88] px-6 font-extrabold text-[#070b14] ${STICKER} shadow-[5px_5px_0_#ff4fd8]`}>Ver vacantes tech <ArrowRight className="size-4" aria-hidden="true" /></a>
                  <Link to="/cv" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20"><FileText className="size-4" aria-hidden="true" /> Crear mi CV gratis</Link>
                </div>
              </div>
              <div aria-hidden="true" className="fx-zoom-art relative mx-auto hidden size-44 place-items-center md:grid">
                <svg viewBox="0 0 200 200" className="fx-orbit absolute inset-0 size-full"><circle cx="100" cy="100" r="94" fill="none" stroke="#39ff88" strokeOpacity=".6" strokeWidth="2" strokeDasharray="4 10" /></svg>
                <SimboloTech className="relative size-36 drop-shadow-[0_0_30px_rgba(57,255,136,.35)]" />
              </div>
            </div>
          </section>
        </main>
      </div>
      <div className="relative z-10"><Footer /></div>
    </div>
  );
}

function Tab({ activo, color, oscuro = false, onClick, children }: { activo: boolean; color: string; oscuro?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={activo} onClick={onClick} style={activo ? { background: color } : undefined}
      className={`inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-[#070b14] px-4 font-mono text-sm font-bold transition duration-200 ${activo ? `-translate-y-0.5 shadow-[4px_4px_0_#070b14] ${oscuro ? "text-[#070b14]" : "text-white"}` : "bg-white text-[#070b14] hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#070b14]"}`}>{children}</button>
  );
}
