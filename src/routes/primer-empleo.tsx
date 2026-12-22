import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, BadgeCheck, BellRing, BookOpen, Calculator, Compass, FileText, GraduationCap, Hammer, HandHeart, Layers, MapPin, Megaphone, Mic, Palette, Search, ShieldCheck, Sparkles, Table2, UserPlus, Users, X, type LucideIcon } from "lucide-react";

import { AlertaSector } from "@/components/site/AlertaSector";
import { DirectorioSector } from "@/components/site/DirectorioSector";
import { EscenaPrimerEmpleo, LogoPrimerEmpleo, SelloPrimerEmpleo, SimboloPrimerEmpleo } from "@/components/site/EscenaPrimerEmpleo";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { provincias } from "@/lib/data";
import { slug } from "@/lib/empleos";
import { useAliadas } from "@/lib/aliadas";
import { iniciarFx } from "@/lib/fx-pagina";
import { imagenLanding, metaImagen } from "@/lib/og-meta";
import { LO_QUE_YA_SABES, PRIMEROS_PUESTOS, TIPOS_PE, tipoPrimerEmpleo, type TipoPE } from "@/lib/primer-empleo";
import { CORREO_EMPRESAS, publicadasCompartidas, hace, SITIO, type Vacante } from "@/lib/vacantes";
import { useAhora } from "@/lib/reloj";

type Busqueda = { tipo?: TipoPE; provincia?: string; empresa?: string };
const str = (v: unknown, max = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
type Css = CSSProperties & Record<`--${string}`, string | number>;
type Fila = Vacante & { tpe: TipoPE };

const POR_PAGINA = 24;
const TITULO = "Primer empleo y pasantías en República Dominicana: vacantes sin experiencia | Enlace Primer Empleo";
const DESC = "Pasantías, vacantes sin experiencia y puestos para estudiantes en República Dominicana. Descubre para qué eres bueno con la Brújula, arma tu CV gratis y prepárate para tu primera entrevista.";

export const Route = createFileRoute("/primer-empleo")({
  validateSearch: (s: Record<string, unknown>): Busqueda => {
    const t = str(s["tipo"], 20);
    return { tipo: TIPOS_PE.some((x) => x.id === t) ? (t as TipoPE) : undefined, provincia: str(s["provincia"], 40), empresa: str(s["empresa"], 100) };
  },
  loader: async ({ context }) => {
    const todas = await publicadasCompartidas(context.queryClient).catch(() => [] as Vacante[]);
    const filas: Fila[] = [];
    for (const v of todas) { const t = tipoPrimerEmpleo(v); if (t) filas.push({ ...v, tpe: t }); }
    return { filas };
  },
  head: () => ({
    meta: [
      { title: TITULO }, { name: "description", content: DESC },
      { property: "og:title", content: "Enlace Primer Empleo · Pasantías y vacantes sin experiencia en RD" }, { property: "og:description", content: DESC },
      ...metaImagen(imagenLanding("sin-experiencia"), "Primer empleo y pasantías en República Dominicana"),
    ],
    links: [{ rel: "canonical", href: `${SITIO}/primer-empleo` }],
  }),
  component: PrimerEmpleo,
});

const PALABRAS = "Nadie nace con experiencia. Todos empezamos por una.".split(" ");
const RUEDA = ["hoy.", "aquí.", "sin miedo.", "con tu CV.", "con Enlace.", "hoy."];
const TIPO = Object.fromEntries(TIPOS_PE.map((t) => [t.id, t])) as Record<TipoPE, (typeof TIPOS_PE)[number]>;
/** Borde y sombra «de calcomanía» (estilo juvenil). */
const STICKER = "border-2 border-[#1b0b3a] shadow-[5px_5px_0_#1b0b3a]";

/** Perfiles de la Brújula del primer empleo (mismos nombres, colores y áreas que /herramientas/brujula). */
const PERFILES: { id: string; nombre: string; I: LucideIcon; color: string; frase: string; areas: string[] }[] = [
  { id: "ayudar", nombre: "Ayudar y atender", I: HandHeart, color: "#be185d", frase: "Te sale natural cuidar a la gente y que se sienta bien atendida.", areas: ["Servicio al Cliente", "Hotelería y Turismo", "Salud", "Recursos Humanos"] },
  { id: "convencer", nombre: "Convencer y vender", I: Megaphone, color: "#d97706", frase: "Tienes chispa para hablar, negociar y entusiasmar a otros.", areas: ["Ventas", "Hotelería y Turismo", "Servicio al Cliente"] },
  { id: "organizar", nombre: "Organizar y ordenar", I: Table2, color: "#1d6ff2", frase: "Eres de los que tienen todo en su sitio y no dejan nada a medias.", areas: ["Administración", "Contabilidad y Finanzas", "Logística"] },
  { id: "manos", nombre: "Hacer con las manos", I: Hammer, color: "#0f7a43", frase: "Lo tuyo es la acción: arreglar, armar, mover y ver el resultado.", areas: ["Producción", "Operaciones", "Logística"] },
  { id: "resolver", nombre: "Investigar y resolver", I: Search, color: "#6d28d9", frase: "Te gusta entender cómo funcionan las cosas y encontrar la solución.", areas: ["Tecnología", "Salud", "Contabilidad y Finanzas"] },
  { id: "crear", nombre: "Crear e imaginar", I: Palette, color: "#0e7490", frase: "Tienes ojo para lo visual y ganas de hacer cosas nuevas.", areas: ["Ventas", "Tecnología", "Hotelería y Turismo"] },
];

/** La ruta: las herramientas de Enlace en el orden en que sirven para conseguir el primer empleo. */
const RUTA: { I: LucideIcon; t: string; d: string; c: string; to: string; b: string }[] = [
  { I: Compass, t: "Descubre para qué eres bueno", d: "La Brújula: 12 preguntas, 3 minutos. Te dice qué áreas van contigo y qué puestos buscar.", c: "#3de0ff", to: "/herramientas/brujula", b: "Hacer la Brújula" },
  { I: FileText, t: "Arma tu CV gratis", d: "Con ejemplos para primer empleo. Lo descargas en PDF y lo usas para aplicar desde aquí.", c: "#c6ff3d", to: "/cv", b: "Crear mi CV" },
  { I: BadgeCheck, t: "Demuestra lo que sabes", d: "Haz una prueba corta de servicio al cliente, Excel o caja. Si te va bien, llevas la insignia en tu CV aunque nunca hayas trabajado.", c: "#ffd84d", to: "/insignias", b: "Ver insignias" },
  { I: Mic, t: "Prepárate para la entrevista", d: "Preguntas reales, qué responder y cómo calmar los nervios el día de la entrevista.", c: "#ff4fa3", to: "/entrevista", b: "Prepararme" },
  { I: Layers, t: "Aplica sin miedo", d: "En Descubrir ves una vacante a la vez y te decimos por qué encaja contigo. Aplica a varias.", c: "#c4b5fd", to: "/descubrir", b: "Descubrir vacantes" },
];

function PrimerEmpleo() {
  // La hora con que se calculan los tiempos («hace 3 h», «Nueva»…): la de la página al conectarla; después, la real (ver lib/reloj).
  const ahora = useAhora();
  const { filas } = Route.useLoaderData();
  const { esAliada } = useAliadas();
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/primer-empleo" });
  const raiz = useRef<HTMLDivElement>(null);
  const [visibles, setVisibles] = useState(POR_PAGINA);
  const [perfil, setPerfil] = useState(PERFILES[0]!.id);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  useEffect(() => setVisibles(POR_PAGINA), [s.tipo, s.provincia, s.empresa]);

  const filtrar = (cambio: Busqueda) => void navigate({ search: (p) => ({ ...p, ...cambio }), replace: true, resetScroll: false });

  const lista = useMemo(() => filas
    .filter((v) => (!s.tipo || v.tpe === s.tipo) && (!s.provincia || v.provincia === s.provincia) && (!s.empresa || v.empresa === s.empresa))
    .sort((a, b) => b.creado.localeCompare(a.creado)), [filas, s.tipo, s.provincia, s.empresa]);
  const porTipo = useMemo(() => { const m = new Map<TipoPE, number>(); filas.filter((v) => !s.provincia || v.provincia === s.provincia).forEach((v) => m.set(v.tpe, (m.get(v.tpe) ?? 0) + 1)); return m; }, [filas, s.provincia]);
  const provs = useMemo(() => { const m = new Map<string, number>(); filas.forEach((v) => m.set(v.provincia, (m.get(v.provincia) ?? 0) + 1)); return provincias.filter((p) => m.get(p)).map((p) => ({ p, n: m.get(p)! })); }, [filas]);
  const directorio = useMemo(() => {
    const m = new Map<string, { nombre: string; n: number; polo: string; aliado: boolean; tipos: Set<TipoPE> }>();
    filas.forEach((v) => {
      if (!v.empresa || v.confidencial || /no indicada/i.test(v.empresa)) return;
      const e = m.get(v.empresa) ?? { nombre: v.empresa, n: 0, polo: v.provincia, aliado: false, tipos: new Set<TipoPE>() };
      e.n++; e.tipos.add(v.tpe); if (esAliada(v.empresa, v.fuente)) e.aliado = true; m.set(v.empresa, e);
    });
    return [...m.values()];
  }, [filas, esAliada]);
  const vitrina = useMemo(() => [...directorio].sort((a, b) => Number(b.aliado) - Number(a.aliado) || b.n - a.n).slice(0, 8), [directorio]);
  const recientes = useMemo(() => [...filas].filter((v) => !v.confidencial).sort((a, b) => b.creado.localeCompare(a.creado)).slice(0, 3), [filas]);
  const nPas = filas.filter((v) => v.tpe === "pasantia").length;
  const p = PERFILES.find((x) => x.id === perfil)!;
  const delPerfil = useMemo(() => filas.filter((v) => p.areas.includes(v.area)), [filas, p]);
  const hayFiltro = !!(s.tipo || s.provincia || s.empresa);

  return (
    <div ref={raiz} className="min-h-screen bg-[#1b0b3a] text-foreground">
      <Header />

      {/* ---------- Portada: atardecer, camino con avioncito, palabra que rueda, notificaciones que flotan ---------- */}
      <section data-fx-stack-first data-fx-depth className="relative overflow-hidden bg-[radial-gradient(120%_90%_at_80%_10%,#4c1d95_0%,#1b0b3a_60%)] text-white">
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -left-32 top-10 size-[28rem] rounded-full bg-[#ff4fa3]/20 blur-[120px]" />
        <div aria-hidden="true" className="fx-depth-back pointer-events-none absolute -inset-x-4 -bottom-2 flex justify-end"><EscenaPrimerEmpleo className="block w-full min-w-[1100px] shrink-0" /></div>

        <div className="relative mx-auto max-w-6xl px-5 pb-64 pt-10 sm:px-6 md:pt-14 lg:pb-[24rem]">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] lg:items-center">
            <div className="min-w-0">
              <div className="fx-up flex flex-wrap items-center gap-x-4 gap-y-3">
                <LogoPrimerEmpleo claro />
                <span className="-rotate-3 rounded-full border-2 border-[#1b0b3a] bg-[#c6ff3d] px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-[#1b0b3a] shadow-[3px_3px_0_#ff4fa3]">100 % gratis</span>
              </div>
              <h1 aria-label="Nadie nace con experiencia. Tu primer empleo empieza hoy." className="fx-up mt-5 text-balance text-[2.5rem] font-extrabold leading-[1.05] tracking-tight [animation-delay:.1s] sm:text-6xl lg:text-[4rem]">
                <span aria-hidden="true">Tu primer empleo empieza</span>
                <span aria-hidden="true" className="block h-[1.12em] overflow-hidden">
                  <span className="tur-rueda flex flex-col whitespace-nowrap bg-gradient-to-r from-[#c6ff3d] via-[#3de0ff] to-[#ff4fa3] bg-clip-text text-transparent">{RUEDA.map((w, i) => <span key={i} className="h-[1.12em]">{w}</span>)}</span>
                </span>
              </h1>
              <p className="fx-up mt-6 max-w-xl text-lg leading-relaxed text-white/85 [animation-delay:.22s]">Pasantías, vacantes sin experiencia y puestos para estudiantes, todo en un solo lugar. Y las herramientas para que llegues con todo: descubre para qué eres bueno, arma tu CV y prepárate para tu primera entrevista.</p>
              <div className="fx-up mt-7 flex flex-wrap gap-3 [animation-delay:.34s]">
                <a href="#vacantes" className={`fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#c6ff3d] px-6 font-extrabold text-[#1b0b3a] ${STICKER}`}>Ver oportunidades <ArrowRight className="size-4" aria-hidden="true" /></a>
                <Link to="/herramientas/brujula" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold text-white ring-1 ring-white/25 hover:bg-white/20"><Compass className="size-4" aria-hidden="true" /> Hacer la Brújula</Link>
                <a href="#alertas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold text-white ring-1 ring-white/25 hover:bg-white/20"><BellRing className="size-4" aria-hidden="true" /> Activar alertas</a>
              </div>
            </div>

            {recientes.length > 0 && (
              <div className="fx-depth-front hidden flex-col gap-4 lg:flex" aria-label="Oportunidades recientes para empezar">
                {recientes.map((v, i) => (
                  <Link key={v.id} to="/vacantes/$id" params={{ id: v.id }} className={`fx-pop relative flex max-w-sm items-center gap-3.5 rounded-2xl bg-white p-4 text-[#1b0b3a] transition hover:-translate-y-1 ${STICKER}`} style={{ marginLeft: [0, 44, 16][i], animationDelay: `${.5 + i * .18}s, ${1.3 + i * .6}s` }}>
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl border-2 border-[#1b0b3a]" style={{ background: TIPO[v.tpe].color }}><Sparkles className="size-5 text-white" aria-hidden="true" /></span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#7c3aed]">{TIPO[v.tpe].corto} · {hace(v.creado, ahora)}</span>
                      <span className="block truncate font-extrabold">{v.titulo}</span>
                      <span className="block truncate text-sm text-[#4b3f63]">{v.empresa}</span>
                    </span>
                    {i === 0 && <span className="absolute -right-3 -top-3 rotate-6 rounded-full border-2 border-[#1b0b3a] bg-[#ff4fa3] px-2.5 py-0.5 text-[11px] font-extrabold uppercase text-white">¡Nueva!</span>}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <dl className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { n: filas.length, t: "oportunidades para empezar abiertas hoy" },
              { n: nPas, t: nPas === 1 ? "pasantía o programa trainee" : "pasantías y programas trainee" },
              { n: directorio.length, t: "empresas que hoy abren la puerta a quien empieza" },
              { n: null, v: "RD$0", t: "te cuesta usar Enlace. Y nadie serio te cobra por un empleo" },
            ].map((x, i) => (
              <div key={x.t} className="fx-pop rounded-2xl bg-[#1b0b3a]/70 p-4 ring-1 ring-white/20 backdrop-blur-md md:p-5" style={{ animationDelay: `${.55 + i * .12}s, ${1.4 + i * .5}s` }}>
                <dt className="sr-only">{x.t}</dt>
                <dd className="text-2xl font-extrabold tabular-nums text-[#c6ff3d] md:text-3xl">{x.n === null ? x.v : <span data-count={x.n}>{x.n}</span>}</dd>
                <dd className="mt-1 text-xs font-semibold leading-snug text-white/80 md:text-sm">{x.t}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Todo lo demás se monta sobre la portada ---------- */}
      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-background">
        <div className="fx-marquee rounded-t-[40px] bg-[#c6ff3d] py-4 text-[#1b0b3a]" aria-label="Puestos con los que mucha gente empieza">
          <ul>
            {[...PRIMEROS_PUESTOS, ...PRIMEROS_PUESTOS].map((o, i) => (
              <li key={i} aria-hidden={i >= PRIMEROS_PUESTOS.length || undefined} className="flex shrink-0 items-center px-2">
                <span className={`rounded-full border-2 border-[#1b0b3a] px-4 py-1 text-base font-extrabold md:text-lg ${["bg-white", "bg-[#ff4fa3] text-white", "bg-[#c4b5fd]", "bg-[#3de0ff]"][i % 4]} ${i % 2 ? "rotate-2" : "-rotate-2"}`}>{o}</span>
              </li>
            ))}
          </ul>
        </div>

        <main className="mx-auto max-w-6xl space-y-24 px-5 py-16 sm:px-6 md:space-y-28 md:py-20">
          {/* ---------- La ruta: línea que enciende cada paso (las herramientas de Enlace) ---------- */}
          <section aria-labelledby="ruta-t">
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#7c3aed]">Tu ruta, paso a paso</p>
            <h2 id="ruta-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Del «no tengo experiencia» al «empiezo el lunes»</h2>
            <p className="fx-reveal mt-3 max-w-2xl text-lg text-muted-foreground">Cinco pasos con herramientas gratis de Enlace. Hazlos en orden o empieza por el que más te haga falta.</p>
            <div data-scrub="steps" className="fx-steps pe-ruta relative mt-10" style={{ "--n": RUTA.length } as Css}>
              <div aria-hidden="true" className="fx-track"><span /></div>
              <ol className="relative grid gap-5 lg:grid-cols-5 lg:gap-4">
                {RUTA.map((r, i) => (
                  <li key={r.t} className={`fx-step relative flex flex-col rounded-3xl bg-white p-6 pl-16 text-[#1b0b3a] lg:p-5 lg:pt-16 ${STICKER}`} style={{ "--i": i, "--c": r.c } as Css}>
                    <span aria-hidden="true" className="fx-dot absolute left-4 top-6 size-[22px] rounded-full border-2 border-[#1b0b3a] lg:left-1/2 lg:top-4 lg:-translate-x-1/2" />
                    <span className="grid size-12 place-items-center rounded-2xl border-2 border-[#1b0b3a]" style={{ background: r.c }}><r.I className="size-6" aria-hidden="true" /></span>
                    <h3 className="mt-3 text-lg font-extrabold leading-tight">{i + 1}. {r.t}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[#4b3f63]">{r.d}</p>
                    <Link to={r.to} className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-extrabold text-[#7c3aed] hover:underline">{r.b} <ArrowRight className="size-4" aria-hidden="true" /></Link>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* ---------- Brújula: tocas lo que te sale natural y la tarjeta se abre en círculo ---------- */}
          <section aria-labelledby="bru-t" className="relative overflow-hidden rounded-[40px] bg-[#1b0b3a] px-5 py-12 text-white sm:px-8 md:px-12 md:py-14">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-[#7c3aed]/45 blur-[100px]" />
            <div className="relative grid gap-10 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:items-center">
              <div className="fx-reveal fx-left">
                <p className="inline-flex items-center gap-2 text-sm font-extrabold uppercase tracking-widest text-[#3de0ff]"><Compass className="size-4" aria-hidden="true" /> La Brújula del primer empleo</p>
                <h2 id="bru-t" className="mt-3 text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">¿Qué te sale natural?</h2>
                <p className="mt-4 max-w-xl text-lg text-white/85">Toca la que más va contigo y mira las oportunidades de hoy en esas áreas. Para un resultado completo, haz la Brújula: son 12 preguntas y te toma 3 minutos.</p>
                <div role="group" aria-label="Lo que te sale natural" className="mt-6 flex flex-wrap gap-2.5">
                  {PERFILES.map((x) => (
                    <button key={x.id} type="button" aria-pressed={perfil === x.id} onClick={() => setPerfil(x.id)} className={`inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-4 text-sm font-extrabold transition duration-300 ${perfil === x.id ? "-translate-y-0.5 border-white bg-white text-[#1b0b3a] shadow-[4px_4px_0_#c6ff3d]" : "border-white/30 text-white hover:border-white"}`}>
                      <x.I className="size-4" style={{ color: perfil === x.id ? x.color : undefined }} aria-hidden="true" />{x.nombre}
                    </button>
                  ))}
                </div>
              </div>
              <div key={p.id} className="pe-iris fx-reveal fx-right rounded-3xl bg-white p-6 text-[#1b0b3a] md:p-8" style={{ boxShadow: `8px 8px 0 ${p.color}` }}>
                <div className="flex items-center gap-4">
                  <span className="grid size-14 shrink-0 place-items-center rounded-2xl text-white" style={{ background: p.color }}><p.I className="size-7" aria-hidden="true" /></span>
                  <div><p className="text-xs font-extrabold uppercase tracking-widest" style={{ color: p.color }}>Tu fuerte</p><h3 className="text-2xl font-extrabold">{p.nombre}</h3></div>
                </div>
                <p className="mt-4 text-[17px] leading-relaxed text-[#4b3f63]">{p.frase}</p>
                <p className="mt-4 text-sm font-bold">Áreas que van contigo: <span className="font-semibold text-[#4b3f63]">{p.areas.join(" · ")}</span></p>
                <p className="mt-5 text-4xl font-extrabold tabular-nums" style={{ color: p.color }}>{delPerfil.length} <span className="text-base font-bold text-[#4b3f63]">{delPerfil.length === 1 ? "oportunidad para empezar en esas áreas" : "oportunidades para empezar en esas áreas"}</span></p>
                {delPerfil.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {delPerfil.slice(0, 3).map((v) => (
                      <li key={v.id}><Link to="/vacantes/$id" params={{ id: v.id }} className="flex items-center justify-between gap-3 rounded-2xl bg-[#f4f0ff] px-4 py-3 text-[15px] font-semibold hover:bg-[#ebe4ff]"><span className="min-w-0 truncate">{v.titulo} <span className="font-normal text-[#4b3f63]">· {v.empresa}</span></span><ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link></li>
                    ))}
                  </ul>
                )}
                <Link to="/herramientas/brujula" className={`fx-btn mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-[#c6ff3d] px-6 font-extrabold text-[#1b0b3a] ${STICKER}`}><Compass className="size-4" aria-hidden="true" /> Hacer la Brújula completa</Link>
              </div>
            </div>
          </section>

          {/* ---------- Oportunidades: título que se enciende + pestañas tipo calcomanía ---------- */}
          <section id="vacantes" aria-labelledby="vac-t" className="scroll-mt-24">
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#7c3aed]">Oportunidades para empezar</p>
            <h2 id="vac-t" data-scrub="steps" aria-label={PALABRAS.join(" ")} className="fx-words mt-2 max-w-4xl text-balance text-4xl font-extrabold tracking-tight md:text-6xl md:leading-[1.04]" style={{ "--n": PALABRAS.length } as Css}>
              {PALABRAS.map((w, i) => <span key={i} aria-hidden="true" style={{ "--i": i } as Css} className={i >= 4 ? "text-[#7c3aed]" : undefined}>{w}{" "}</span>)}
            </h2>

            <div role="group" aria-label="Tipo de oportunidad" className="mt-8 flex flex-wrap gap-3">
              <Tab activo={!s.tipo} color="#1b0b3a" onClick={() => filtrar({ tipo: undefined, empresa: undefined })}>Todas <b className="opacity-70">{[...porTipo.values()].reduce((a, b) => a + b, 0)}</b></Tab>
              {TIPOS_PE.filter((t) => porTipo.get(t.id)).map((t, i) => (
                <Tab key={t.id} activo={s.tipo === t.id} color={t.color} giro={i % 2 ? 2 : -2} onClick={() => filtrar({ tipo: s.tipo === t.id ? undefined : t.id, empresa: undefined })}>{t.nombre} <b className="opacity-70">{porTipo.get(t.id)}</b></Tab>
              ))}
            </div>
            {s.tipo && <p className="mt-4 text-[15px] text-muted-foreground">{TIPO[s.tipo].frase}</p>}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm font-bold">
                <MapPin className="size-4" aria-hidden="true" /> Provincia
                <select value={s.provincia ?? ""} onChange={(e) => filtrar({ provincia: e.target.value || undefined, empresa: undefined })} className="h-11 rounded-xl border-2 border-[#1b0b3a] bg-white px-3 text-sm font-semibold text-[#1b0b3a]">
                  <option value="">Todo el país</option>
                  {provs.map(({ p: pr, n }) => <option key={pr} value={pr}>{pr} ({n})</option>)}
                </select>
              </label>
              <p className="text-sm text-muted-foreground" aria-live="polite">{lista.length === 1 ? "1 oportunidad" : `${lista.length} oportunidades`}{s.empresa ? ` de ${s.empresa}` : ""}</p>
              {hayFiltro && <button type="button" onClick={() => filtrar({ tipo: undefined, provincia: undefined, empresa: undefined })} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#7c3aed]"><X className="size-4" aria-hidden="true" /> Quitar filtros</button>}
            </div>

            {lista.length > 0 ? (
              <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {lista.slice(0, visibles).map((v, i) => (
                  <li key={v.id} className="fx-reveal" style={{ "--fx-d": `${(i % 3) * 90}ms` } as Css}>
                    <Link to="/vacantes/$id" params={{ id: v.id }} className={`group relative flex h-full flex-col gap-1.5 rounded-3xl bg-white p-5 pt-7 text-[#1b0b3a] transition duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_#1b0b3a] ${STICKER}`}>
                      <span className={`absolute -top-3 left-4 rounded-full border-2 border-[#1b0b3a] px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white ${i % 2 ? "rotate-2" : "-rotate-2"}`} style={{ background: TIPO[v.tpe].color }}>{TIPO[v.tpe].corto}</span>
                      <span className="font-extrabold leading-snug group-hover:text-[#7c3aed]">{v.titulo}</span>
                      <span className="truncate text-sm text-[#4b3f63]">{v.confidencial ? "Empresa confidencial" : v.empresa}</span>
                      <span className="mt-1 flex flex-wrap gap-1.5 text-xs">
                        <span className="rounded-full bg-[#f4f0ff] px-2.5 py-1 font-semibold">{v.provincia}</span>
                        {v.salario && <span className="rounded-full bg-[#ecffd0] px-2.5 py-1 font-semibold text-[#2f5200]">{v.salario}</span>}
                        <span className="rounded-full bg-muted px-2.5 py-1 font-semibold text-muted-foreground">{hace(v.creado, ahora)}</span>
                      </span>
                      <span className="mt-auto pt-3 text-sm font-extrabold text-[#7c3aed]">Ver y aplicar gratis <ArrowRight className="inline size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-6 rounded-3xl bg-[#1b0b3a] p-7 text-white">
                <p className="text-xl font-extrabold">Ahora mismo no hay oportunidades con estos filtros</p>
                <p className="mt-2 max-w-xl text-white/80">Prueba con todo el país o activa tus alertas: te escribimos cuando salgan nuevas.</p>
                <a href="#alertas" className={`fx-btn mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#c6ff3d] px-5 font-extrabold text-[#1b0b3a] ${STICKER}`}><BellRing className="size-4" aria-hidden="true" /> Activar alertas</a>
              </div>
            )}
            {lista.length > visibles && (
              <div className="mt-8 text-center"><button type="button" onClick={() => setVisibles((n) => n + POR_PAGINA)} className={`fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#7c3aed] px-6 font-extrabold text-white ${STICKER}`}>Ver más oportunidades ({lista.length - visibles})</button></div>
            )}
          </section>

          {/* ---------- Alertas: bloque lima con campana que suena ---------- */}
          <AlertaSector coleccion="sin-experiencia" nombre="Enlace Primer Empleo" Simbolo={SimboloPrimerEmpleo} fondo="#c6ff3d" frase="Recibe en tu correo las pasantías y vacantes nuevas para empezar." />

          {/* ---------- Lo que ya sabes: lo de siempre se tacha y se traduce al lenguaje del trabajo ---------- */}
          <section aria-labelledby="sabes-t" className="relative overflow-hidden rounded-[40px] bg-[#f4f0ff] px-5 py-12 sm:px-8 md:px-12 md:py-14">
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#7c3aed]">Lo que ya sabes hacer</p>
            <h2 id="sabes-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight text-[#1b0b3a] md:text-5xl md:leading-[1.08]">«No tengo experiencia». ¿Seguro?</h2>
            <p className="fx-reveal mt-3 max-w-2xl text-lg text-[#4b3f63]">Lo que haces en tu casa, tu liceo, tu iglesia o tu barrio también cuenta. Solo hay que decirlo como lo dicen las empresas.</p>
            <ul data-scrub="steps" className="fx-strike mt-8 space-y-3" style={{ "--n": LO_QUE_YA_SABES.length, "--tachado": "#ff4fa3" } as Css}>
              {LO_QUE_YA_SABES.map((x, i) => (
                <li key={x.viejo} style={{ "--i": i } as Css} className={`grid items-center gap-3 rounded-2xl bg-white p-4 text-[#1b0b3a] md:grid-cols-[1fr_auto_1fr] md:p-5 ${STICKER}`}>
                  <span className="ent-viejo-caja text-[17px] font-semibold"><span className="ent-viejo">{x.viejo}</span></span>
                  <span aria-hidden="true" className="ent-flecha hidden size-9 place-items-center rounded-full bg-[#c6ff3d] md:grid"><ArrowRight className="size-5" /></span>
                  <span className="ent-nuevo text-[17px] font-extrabold text-[#7c3aed]"><span className="sr-only">En tu CV: </span>{x.nuevo}</span>
                </li>
              ))}
            </ul>
            <div className="fx-reveal mt-8 flex flex-wrap gap-3">
              <Link to="/cv" className={`fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#7c3aed] px-6 font-extrabold text-white ${STICKER}`}><FileText className="size-4" aria-hidden="true" /> Ponerlo en mi CV</Link>
              <Link to="/recursos" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white px-5 font-bold text-[#1b0b3a] ring-2 ring-[#1b0b3a]"><BookOpen className="size-4" aria-hidden="true" /> Más consejos para empezar</Link>
            </div>
          </section>

          {/* ---------- Empresas que abren puertas: volteo al entrar + inclinación ---------- */}
          {vitrina.length > 0 && (
            <section aria-labelledby="emp-t">
              <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#7c3aed]">Empresas que abren puertas</p>
              <h2 id="emp-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Aquí te dan la primera oportunidad</h2>
              <p className="fx-reveal mt-3 max-w-2xl text-lg text-muted-foreground">Estas empresas tienen hoy pasantías o vacantes para quien empieza. Toca una para ver su perfil.</p>
              <ul data-fx-seen className="fx-cards mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
                {vitrina.map((e, i) => (
                  <li key={e.nombre} className="fx-flip" style={{ animationDelay: `${(i % 8) * 80}ms` }}>
                    <Link to="/empresa/$id" params={{ id: slug(e.nombre) }} className={`fx-tilt group flex h-full flex-col items-center gap-2 rounded-3xl bg-white p-5 text-center text-[#1b0b3a] ${STICKER}`}>
                      <SelloPrimerEmpleo aliado={e.aliado} className="size-20 transition-transform duration-500 group-hover:rotate-[20deg]" />
                      <span className="line-clamp-2 font-extrabold leading-snug">{e.nombre}</span>
                      <span className="text-sm text-[#4b3f63]">{e.n} {e.n === 1 ? "oportunidad" : "oportunidades"}</span>
                      <span className="flex flex-wrap justify-center gap-1">{[...e.tipos].map((t) => <span key={t} className="rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase text-white" style={{ background: TIPO[t].color }}>{TIPO[t].corto}</span>)}</span>
                      {e.aliado && <span className="rounded-full border-2 border-[#1b0b3a] bg-[#c6ff3d] px-2.5 py-0.5 text-[11px] font-extrabold uppercase">Empresa aliada</span>}
                    </Link>
                  </li>
                ))}
              </ul>
              <DirectorioSector empresas={directorio} nombrePolo={(id) => id} Sello={SelloPrimerEmpleo} aliadoTexto="Empresa aliada" sector="primer empleo" boton="Ver todas las empresas que abren puertas" />
            </section>
          )}

          {/* ---------- Tus derechos y tus cuentas: cortina que se levanta + íconos que entran girando ---------- */}
          <section aria-labelledby="der-t">
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#7c3aed]">Llega sabiendo</p>
            <h2 id="der-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Tu primer empleo, con los ojos abiertos</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[
                { I: ShieldCheck, t: "Nadie serio te cobra", d: "Si te piden dinero por una entrevista, un curso o un uniforme, es estafa. Revisa cualquier oferta antes de ir.", to: "/herramientas/verificar-oferta", b: "Verificar una oferta" },
                { I: Calculator, t: "Tu primer cheque, claro", d: "Desde el primer día te corresponde al menos el salario mínimo de tu sector y estar en la TSS. Calcula cuánto te llega.", to: "/herramientas/salario-neto", b: "Calcular mi salario" },
                { I: GraduationCap, t: "Pasantía con preguntas", d: "Antes de aceptar, pregunta si es pagada, el horario, qué vas a aprender y si te dan constancia al terminar.", to: "/entrevista", b: "Qué preguntar en la entrevista" },
                { I: Users, t: "Que las empresas te encuentren", d: "Inscríbete en el Banco de Talento y las empresas te ven aunque hoy no haya una vacante para ti.", to: "/banco-de-talento", b: "Inscribirme gratis" },
                { I: BadgeCheck, t: "Aquí nadie te pide edad ni foto", d: "En Enlace está prohibido pedir edad, sexo o foto. El primer empleo llega a cualquier edad.", to: "/empleo-para-todos", b: "Empleo para todas las personas" },
                { I: BookOpen, t: "Consejos para empezar", d: "Qué poner en tu CV sin experiencia, cómo hablar de ti y cómo responder «¿cuánto quieres ganar?».", to: "/recursos", b: "Ver consejos" },
              ].map(({ I, t, d, to, b }, i) => (
                <article key={t} className="fx-reveal fx-wipe pe-wipe flex flex-col rounded-3xl border-2 border-[#1b0b3a] bg-white p-6 text-[#1b0b3a]" style={{ "--fx-d": `${(i % 3) * 110}ms` } as Css}>
                  <span className="ent-ico grid size-12 place-items-center rounded-2xl bg-[#7c3aed] text-[#c6ff3d]"><I className="size-6" aria-hidden="true" /></span>
                  <h3 className="mt-4 text-xl font-extrabold">{t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#4b3f63]">{d}</p>
                  <Link to={to} className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-extrabold text-[#7c3aed]">{b} <ArrowRight className="size-4" aria-hidden="true" /></Link>
                </article>
              ))}
            </div>
          </section>

          {/* ---------- Para empresas: entradas desde los lados + sello que gira ---------- */}
          <section id="empresas" aria-labelledby="rec-t" className="relative scroll-mt-24 overflow-hidden rounded-[40px] bg-[#7c3aed] px-5 py-12 text-white sm:px-8 md:px-12 md:py-16">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -bottom-32 -left-24 size-96 rounded-full bg-[#ff4fa3]/40 blur-[100px]" />
            <div className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,.65fr)]">
              <div className="fx-reveal fx-left min-w-0">
                <p className="text-sm font-extrabold uppercase tracking-widest text-[#c6ff3d]">Para empresas</p>
                <h2 id="rec-t" className="mt-3 text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">¿Tu empresa abre puertas? Que se sepa.</h2>
                <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/90">Publica gratis tus pasantías y tus vacantes para quien empieza. Al publicar, marca el compromiso <b className="text-white">Primer empleo</b> y tu empresa sale aquí con el sello <b className="text-[#c6ff3d]">Abre puertas</b>. Si registras tu cuenta, llevas el sello lima de <b className="text-[#c6ff3d]">Empresa aliada</b> y sales primero.</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to="/empresas" className={`fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#c6ff3d] px-6 font-extrabold text-[#1b0b3a] ${STICKER}`}><UserPlus className="size-4" aria-hidden="true" /> Publicar gratis una pasantía</Link>
                  <a href={`mailto:${CORREO_EMPRESAS}?subject=${encodeURIComponent("Quiero publicar pasantías en Enlace Primer Empleo")}`} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/30 hover:bg-white/20">Escríbenos</a>
                </div>
              </div>
              <div className="fx-reveal fx-right flex flex-col items-center gap-4 text-center">
                <div className="relative"><div aria-hidden="true" className="absolute inset-0 scale-110 rounded-full bg-[#c6ff3d]/30 blur-2xl" /><SelloPrimerEmpleo aliado gira className="relative size-52 drop-shadow-[0_24px_50px_rgba(0,0,0,.45)] md:size-60" /></div>
                <p className="max-w-xs text-sm text-white/85"><b className="text-white">El sello lima de Empresa aliada</b> es solo para las empresas que registran su cuenta en Enlace o nos envían sus vacantes directo.</p>
              </div>
            </div>
          </section>

          {/* ---------- Cierre: zoom que se abre ---------- */}
          <section data-scrub className="fx-zoom relative overflow-hidden bg-[#1b0b3a] px-7 py-10 text-white md:px-12 md:py-14">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-[#ff4fa3]/35 blur-[90px]" />
            <div className="relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="fx-zoom-text">
                <p className="text-sm font-extrabold uppercase tracking-widest text-[#c6ff3d]">Empieza hoy</p>
                <h2 className="mt-2 text-balance text-3xl font-extrabold tracking-tight md:text-4xl">Todos empezamos por una. Esta puede ser la tuya.</h2>
                <p className="mt-3 max-w-xl text-lg text-white/80">Haz la Brújula, arma tu CV y aplica a varias esta semana. Mientras más apliques, más rápido llega la primera llamada.</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link to="/herramientas/brujula" className={`fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#c6ff3d] px-6 font-extrabold text-[#1b0b3a] ${STICKER}`}><Compass className="size-4" aria-hidden="true" /> Hacer la Brújula</Link>
                  <Link to="/cv" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20"><FileText className="size-4" aria-hidden="true" /> Crear mi CV gratis</Link>
                </div>
              </div>
              <div aria-hidden="true" className="fx-zoom-art relative mx-auto hidden size-44 place-items-center md:grid">
                <svg viewBox="0 0 200 200" className="fx-orbit absolute inset-0 size-full"><circle cx="100" cy="100" r="94" fill="none" stroke="#c6ff3d" strokeOpacity=".6" strokeWidth="2" strokeDasharray="4 10" /></svg>
                <SimboloPrimerEmpleo className="relative size-36 drop-shadow-[0_20px_40px_rgba(198,255,61,.35)]" />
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
      className={`inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-[#1b0b3a] px-5 text-[15px] font-extrabold transition duration-200 ${activo ? "text-white shadow-[4px_4px_0_#1b0b3a]" : "bg-white text-[#1b0b3a] hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#1b0b3a]"}`}>{children}</button>
  );
}
