import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, BadgeCheck, BarChart3, BellRing, Briefcase, Calculator, Check, FileText, Inbox, Lock, Mail, MapPin, MessagesSquare, Mic, Scale, Send, ShieldCheck, UserPlus, Users, X, type LucideIcon } from "lucide-react";

import { AlertaSector } from "@/components/site/AlertaSector";
import { DirectorioSector } from "@/components/site/DirectorioSector";
import { EscenaDirectivos, EscenaMandos, LogoDirectivos, LogoMandos, SelloDirectivos, SelloMandos, SimboloDirectivos, SimboloMandos } from "@/components/site/EscenaLiderazgo";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { provincias } from "@/lib/data";
import { slug } from "@/lib/empleos";
import { useAliadas } from "@/lib/aliadas";
import { iniciarFx } from "@/lib/fx-pagina";
import { CLAVES_DIRECTIVO, COMPETENCIAS_MANDO, ESCALONES, PUESTOS_DIRECTIVO, PUESTOS_MANDO, SALTOS, type Escalon } from "@/lib/liderazgo";
import { CORREO_EMPRESAS, hace, type Vacante } from "@/lib/vacantes";
import { useAhora } from "@/lib/reloj";

/**
 * Página compartida de Enlace Mandos Medios (/mandos-medios) y Enlace Directivos (/directivos) · 19 dic 2026.
 * Misma estructura que las secciones por sector (Turismo, Industria, Salud), con identidad propia:
 * morado + amarillo para mandos medios; azul noche + dorado para directivos.
 */

export type Seccion = "mandos" | "directivos";
export type FilaL = Vacante & { esc?: Escalon };
export type BusquedaL = { escalon?: Escalon; area?: string; provincia?: string; empresa?: string };
type Css = CSSProperties & Record<`--${string}`, string | number>;

const POR_PAGINA = 24;

const TEMA = {
  mandos: {
    noche: "#1e0b4b", acento: "#7c3aed", vivo: "#ffd84d", suave: "#f1ebff", textoVivo: "text-[#1e0b4b]",
    fondoPortada: "bg-[radial-gradient(120%_90%_at_80%_10%,#4c1d95_0%,#1e0b4b_62%)]",
    escenaCel: "max-sm:translate-x-[160px]", Escena: EscenaMandos, Logo: LogoMandos, Simbolo: SimboloMandos, Sello: SelloMandos,
    nombre: "Enlace Mandos Medios", sector: "mandos medios", coleccion: "mandos-medios" as const, alerta: "#e9ddff",
    etiqueta: "Para quien lidera equipos",
    h1a: "Lideras equipos.", rueda: ["Da el salto.", "Sube de nivel.", "Crece aquí.", "Elige tu reto.", "Deja huella.", "Da el salto."],
    intro: "Vacantes de supervisión, coordinación y gerencia media en todo el país, en un solo lugar. Para quien ya guía a un equipo y para quien está listo para dar el salto.",
    puestos: PUESTOS_MANDO, cinta: "#ffd84d",
    frasesVac: "Los equipos buenos tienen detrás a alguien que los sabe llevar.".split(" "), resaltaDesde: 7,
    stat3: "empresas buscan hoy a alguien que lidere",
    vacio: "¿Buscas un supervisor, un coordinador o un gerente de sucursal? Publica gratis y llega a quien ya sabe llevar un equipo.",
    recT: "¿Buscas a alguien que lleve a tu equipo? Esto es contigo.",
    recP: "Un buen supervisor cambia el ánimo, la rotación y los resultados de un área entera. Publica cada vacante de supervisión, coordinación o gerencia en Enlace Mandos Medios: llega a líderes de todo el país y no te cuesta nada. Si registras tu empresa, ganas el sello amarillo de Empresa aliada y sales primero en la vitrina.",
    cierreT: "Los equipos se parecen a quien los lidera",
    cierreP: "Publica gratis tu vacante de mando medio o inscríbete en el Banco de Talento para que las empresas te encuentren aunque hoy no estés buscando.",
  },
  directivos: {
    noche: "#0b1530", acento: "#a17a2a", vivo: "#d4a64a", suave: "#f6f1e7", textoVivo: "text-[#0b1530]",
    fondoPortada: "bg-[radial-gradient(120%_90%_at_80%_0%,#1b3266_0%,#0b1530_62%)]",
    escenaCel: "", Escena: EscenaDirectivos, Logo: LogoDirectivos, Simbolo: SimboloDirectivos, Sello: SelloDirectivos,
    nombre: "Enlace Directivos", sector: "directivos", coleccion: "directivos" as const, alerta: "#f3e6c4",
    etiqueta: "Alta dirección",
    h1a: "Las posiciones que", rueda: ["mueven empresas.", "marcan el rumbo.", "crean futuro.", "deciden.", "dejan huella.", "mueven empresas."],
    intro: "Direcciones, vicepresidencias y gerencias generales en República Dominicana. Muchas son confidenciales: aquí la empresa está verificada aunque no diga su nombre.",
    puestos: PUESTOS_DIRECTIVO, cinta: "#d4a64a",
    frasesVac: "Pocas posiciones. Mucha responsabilidad. Cada una cuenta.".split(" "), resaltaDesde: 4,
    stat3: "empresas buscan hoy a alguien que las dirija",
    vacio: "¿Buscas un director o un gerente general? Publica gratis, con tu nombre o como confidencial, y llega a quien ya ha dirigido.",
    recT: "¿Buscas a quien dirija tu empresa o un área clave? Hazlo con discreción.",
    recP: "Publica la posición gratis en Enlace Directivos, con el nombre de tu empresa o como confidencial. Si es confidencial, verificamos que la empresa es real y lo decimos en la vacante, para que los candidatos apliquen con confianza.",
    cierreT: "Dirigir también es saber cuándo moverse",
    cierreP: "Activa tus alertas para enterarte primero de cada posición directiva, o publica gratis la que tu empresa necesita cubrir.",
  },
};

export function PaginaLiderazgo({ seccion, filas, s, filtrar }: { seccion: Seccion; filas: FilaL[]; s: BusquedaL; filtrar: (c: BusquedaL) => void }) {
  // La hora con que se calculan los tiempos («hace 3 h»): la de la página al conectarla; después, la real (ver lib/reloj).
  const ahora = useAhora();
  const T = TEMA[seccion];
  const mandos = seccion === "mandos";
  const raiz = useRef<HTMLDivElement>(null);
  const [visibles, setVisibles] = useState(POR_PAGINA);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  useEffect(() => setVisibles(POR_PAGINA), [s.escalon, s.area, s.provincia, s.empresa]);

  const lista = useMemo(() => filas
    .filter((v) => (!s.escalon || v.esc === s.escalon) && (!s.area || v.area === s.area) && (!s.provincia || v.provincia === s.provincia) && (!s.empresa || v.empresa === s.empresa))
    .sort((a, b) => b.creado.localeCompare(a.creado)), [filas, s.escalon, s.area, s.provincia, s.empresa]);
  const base = useMemo(() => filas.filter((v) => !s.escalon || v.esc === s.escalon), [filas, s.escalon]);
  const porEsc = useMemo(() => { const m = new Map<Escalon, number>(); filas.forEach((v) => v.esc && m.set(v.esc, (m.get(v.esc) ?? 0) + 1)); return m; }, [filas]);
  const porArea = useMemo(() => { const m = new Map<string, number>(); base.forEach((v) => v.area && m.set(v.area, (m.get(v.area) ?? 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1]); }, [base]);
  const provs = useMemo(() => { const m = new Map<string, number>(); base.forEach((v) => m.set(v.provincia, (m.get(v.provincia) ?? 0) + 1)); return provincias.filter((p) => m.get(p)).map((p) => ({ p, n: m.get(p)! })); }, [base]);
  const { esAliada } = useAliadas();
  const directorio = useMemo(() => {
    const m = new Map<string, { nombre: string; n: number; polo: string; aliado: boolean; puestos: string[] }>();
    filas.forEach((v) => {
      if (!v.empresa || v.confidencial || /no indicada|confidencial/i.test(v.empresa)) return;
      const e = m.get(v.empresa) ?? { nombre: v.empresa, n: 0, polo: v.provincia, aliado: false, puestos: [] };
      e.n++; if (e.puestos.length < 3 && !e.puestos.includes(v.titulo)) e.puestos.push(v.titulo); if (esAliada(v.empresa, v.fuente)) e.aliado = true; m.set(v.empresa, e);
    });
    return [...m.values()];
  }, [filas, esAliada]);
  const vitrina = useMemo(() => [...directorio].sort((a, b) => Number(b.aliado) - Number(a.aliado) || b.n - a.n).slice(0, 8), [directorio]);
  const recientes = useMemo(() => [...filas].sort((a, b) => b.creado.localeCompare(a.creado)).slice(0, 3), [filas]);
  const nConf = filas.filter((v) => v.confidencial).length;
  const nSal = filas.filter((v) => v.salarioMin > 0).length;
  const maxArea = porArea[0]?.[1] ?? 1;
  const hayFiltro = !!(s.escalon || s.area || s.provincia || s.empresa);
  const esc = ESCALONES.find((e) => e.id === s.escalon);

  const Chip = ({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: ReactNode }) => (
    <button type="button" aria-pressed={activo} onClick={onClick} style={activo ? { background: T.noche, color: "#fff" } : undefined} className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ring-1 transition duration-300 ${activo ? "ring-transparent shadow-md" : "bg-surface text-foreground ring-border hover:-translate-y-0.5"}`}>{children}</button>
  );

  const stats: { n: number | null; v?: string; t: string }[] = mandos
    ? [
        { n: filas.length, t: "vacantes de mando medio abiertas hoy" },
        { n: porEsc.get("supervision") ?? 0, t: "de supervisión y coordinación" },
        { n: porEsc.get("gerencia") ?? 0, t: "de gerencia media" },
        { n: directorio.length, t: T.stat3 },
      ]
    : [
        { n: filas.length, t: "posiciones directivas abiertas hoy" },
        nConf > 0 ? { n: nConf, t: nConf === 1 ? "búsqueda confidencial y verificada" : "búsquedas confidenciales y verificadas" } : { n: porArea.length, t: "áreas buscan hoy quién las dirija" },
        { n: directorio.length, t: T.stat3 },
        { n: null, v: "RD$0", t: "te cuesta aplicar. Siempre" },
      ];

  return (
    <div ref={raiz} className="min-h-screen text-foreground" style={{ background: T.noche }}>
      <Header />

      {/* ---------- Portada: escena, palabra que rueda, vacantes recientes que flotan ---------- */}
      <section data-fx-stack-first data-fx-depth className={`relative overflow-hidden text-white ${T.fondoPortada}`}>
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -left-32 top-10 size-[28rem] rounded-full blur-[120px]" style={{ background: `${T.vivo}22` }} />
        <div aria-hidden="true" className="fx-depth-back pointer-events-none absolute -inset-x-4 -bottom-2 flex justify-end"><T.Escena className={`block w-full min-w-[1100px] shrink-0 ${T.escenaCel}`} /></div>

        <div className="relative mx-auto max-w-6xl px-5 pb-64 pt-10 sm:px-6 md:pt-14 lg:pb-[24rem]">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] lg:items-center">
            <div className="min-w-0">
              <div className="fx-up flex flex-wrap items-center gap-x-4 gap-y-3">
                <T.Logo claro />
                <span className="rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-widest" style={{ background: T.vivo, color: T.noche }}>{T.etiqueta}</span>
              </div>
              <h1 aria-label={`${T.h1a} ${T.rueda[0]}`} className="fx-up mt-5 text-balance text-[2.5rem] font-extrabold leading-[1.05] tracking-tight [animation-delay:.1s] sm:text-6xl lg:text-[4rem]">
                <span aria-hidden="true">{T.h1a}</span>
                <span aria-hidden="true" className="block h-[1.12em] overflow-hidden">
                  <span className="tur-rueda flex flex-col whitespace-nowrap" style={{ color: T.vivo }}>{T.rueda.map((w, i) => <span key={i} className="h-[1.12em]">{w}</span>)}</span>
                </span>
              </h1>
              <p className="fx-up mt-6 max-w-xl text-lg leading-relaxed text-white/85 [animation-delay:.22s]">{T.intro}</p>
              <div className="fx-up mt-7 flex flex-wrap gap-3 [animation-delay:.34s]">
                <a href="#vacantes" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl px-6 font-extrabold shadow-[0_14px_30px_-12px_rgba(0,0,0,.6)]" style={{ background: T.vivo, color: T.noche }}>Ver vacantes <ArrowRight className="size-4" aria-hidden="true" /></a>
                <a href="#alertas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold text-white ring-1 ring-white/25 hover:bg-white/20"><BellRing className="size-4" aria-hidden="true" /> Activar alertas</a>
                <a href="#reclutadores" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold text-white ring-1 ring-white/25 hover:bg-white/20"><Briefcase className="size-4" aria-hidden="true" /> Soy reclutador</a>
              </div>
            </div>

            {recientes.length > 0 && (
              <div className="fx-depth-front hidden flex-col gap-4 lg:flex" aria-label="Vacantes recientes">
                {recientes.map((v, i) => (
                  <Link key={v.id} to="/vacantes/$id" params={{ id: v.id }} className="fx-pop relative flex max-w-sm items-center gap-3.5 rounded-2xl bg-white/95 p-4 text-[#0a1430] shadow-[0_24px_50px_-20px_rgba(0,0,0,.7)] ring-1 ring-white/40 transition hover:-translate-y-1" style={{ marginLeft: [0, 44, 16][i], animationDelay: `${.5 + i * .18}s, ${1.3 + i * .6}s` }}>
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl" style={{ background: T.noche }}><T.Simbolo className="size-8" /></span>
                    <span className="min-w-0">
                      <span className="block text-[11px] font-extrabold uppercase tracking-wider" style={{ color: T.acento }}>{v.esc ? ESCALONES.find((e) => e.id === v.esc)!.corto : "Directivo"} · {hace(v.creado, ahora)}</span>
                      <span className="block truncate font-extrabold">{v.titulo}</span>
                      <span className="block truncate text-sm text-[#4b5672]">{v.confidencial ? "Empresa confidencial verificada" : v.empresa}</span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <dl className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-4">
            {stats.map((x, i) => (
              <div key={x.t} className="fx-pop rounded-2xl bg-black/25 p-4 ring-1 ring-white/20 backdrop-blur-md md:p-5" style={{ animationDelay: `${.55 + i * .12}s, ${1.4 + i * .5}s` }}>
                <dt className="sr-only">{x.t}</dt>
                <dd className="text-2xl font-extrabold tabular-nums md:text-3xl" style={{ color: T.vivo }}>{x.n === null ? x.v : <span data-count={x.n}>{x.n}</span>}</dd>
                <dd className="mt-1 text-xs font-semibold leading-snug text-white/80 md:text-sm">{x.t}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Todo lo demás se monta sobre la portada ---------- */}
      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-background">
        <div className="fx-marquee rounded-t-[40px] py-4" style={{ background: T.cinta, color: T.noche }} aria-label="Puestos de esta sección">
          <ul>
            {[...T.puestos, ...T.puestos].map((o, i) => (
              <li key={i} aria-hidden={i >= T.puestos.length || undefined} className="flex shrink-0 items-center gap-4 px-3 text-base font-extrabold md:text-lg">
                {o}<T.Simbolo className="size-6" />
              </li>
            ))}
          </ul>
        </div>

        <main className="mx-auto max-w-6xl space-y-24 px-5 py-16 sm:px-6 md:space-y-28 md:py-20">
          {mandos ? (
            /* ---------- Tu escalón + los saltos del liderazgo ---------- */
            <section aria-labelledby="esc-t">
              <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest" style={{ color: T.acento }}>¿En qué escalón estás?</p>
              <h2 id="esc-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">El mando medio es el puente entre lo que se decide arriba y lo que pasa en el piso</h2>
              <p className="fx-reveal mt-3 max-w-2xl text-lg text-muted-foreground">No es lo mismo supervisar un turno que gerenciar una sucursal. Elige tu escalón y te mostramos solo esas vacantes.</p>
              <div className="mt-8 grid gap-4 md:grid-cols-2">
                {ESCALONES.map((e, i) => (
                  <a key={e.id} href="#vacantes" onClick={() => filtrar({ escalon: e.id, area: undefined, empresa: undefined })} className="fx-reveal group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-surface p-6 transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-30px_rgba(30,11,75,.6)] md:p-8" style={{ "--fx-d": `${i * 120}ms` } as Css}>
                    <span aria-hidden="true" className="absolute -right-10 -top-10 size-40 rounded-full opacity-15 transition-transform duration-500 group-hover:scale-125" style={{ background: e.color }} />
                    <span className="text-xs font-extrabold uppercase tracking-widest" style={{ color: e.color }}>{e.lidera}</span>
                    <h3 className="mt-2 text-2xl font-extrabold md:text-3xl">{e.nombre}</h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">{e.frase}</p>
                    <p className="mt-3 text-sm font-semibold">{e.ejemplos}</p>
                    <span className="mt-auto flex items-center justify-between pt-6 font-extrabold" style={{ color: e.color }}>
                      <span><span className="text-3xl tabular-nums">{porEsc.get(e.id) ?? 0}</span> vacantes abiertas</span>
                      <span className="grid size-10 place-items-center rounded-full text-white transition-transform group-hover:translate-x-1" style={{ background: e.color }}><ArrowRight className="size-5" aria-hidden="true" /></span>
                    </span>
                  </a>
                ))}
              </div>

              <div className="mt-14 rounded-[40px] px-5 py-10 text-white sm:px-8 md:px-12 md:py-12" style={{ background: T.noche }}>
                <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest" style={{ color: T.vivo }}>Cada salto cambia tres cosas</p>
                <h3 className="fx-reveal mt-2 max-w-3xl text-balance text-2xl font-extrabold tracking-tight md:text-4xl">Lo que valoras, en qué usas tu tiempo y qué tienes que saber hacer</h3>
                <p className="fx-reveal mt-3 max-w-2xl text-white/75">Es la idea del modelo de la «tubería del liderazgo» (Charan, Drotter y Noel): quien sube sin cambiar esas tres cosas sigue haciendo el trabajo de antes y su equipo se estanca.</p>
                <div data-scrub="steps" className="fx-steps relative mt-10" style={{ "--n": SALTOS.length } as Css}>
                  <div aria-hidden="true" className="fx-track !bg-white/15"><span /></div>
                  <ol className="relative grid gap-5 md:grid-cols-3">
                    {SALTOS.map((x, i) => (
                      <li key={x.a} className="fx-step relative rounded-3xl bg-white p-6 pl-16 text-[#1e0b4b] md:pl-6 md:pt-16" style={{ "--i": i, "--c": [ESCALONES[0]!.color, ESCALONES[1]!.color, "#0b1530"][i]! } as Css}>
                        <span aria-hidden="true" className="fx-dot absolute left-4 top-6 size-[22px] rounded-full ring-4 ring-white md:left-1/2 md:top-4 md:-translate-x-1/2" />
                        <p className="text-sm font-semibold text-[#6b5b8f]">De «{x.de}»</p>
                        <h4 className="text-xl font-extrabold leading-tight">a «{x.a}»</h4>
                        <dl className="mt-4 space-y-2.5 text-[15px] leading-relaxed text-[#3b3355]">
                          <div><dt className="text-xs font-extrabold uppercase tracking-wider text-[#7c3aed]">Valoras</dt><dd>{x.valoras}</dd></div>
                          <div><dt className="text-xs font-extrabold uppercase tracking-wider text-[#7c3aed]">Tu tiempo</dt><dd>{x.tiempo}</dd></div>
                          <div><dt className="text-xs font-extrabold uppercase tracking-wider text-[#7c3aed]">Te toca aprender</dt><dd>{x.habilidad}</dd></div>
                        </dl>
                        {i === 2 && <Link to="/directivos" className="mt-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#a17a2a]">Ver Enlace Directivos <ArrowRight className="size-4" aria-hidden="true" /></Link>}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </section>
          ) : (
            /* ---------- Confidencial pero verificada + cómo se mueve el mercado directivo ---------- */
            <section aria-labelledby="claves-t">
              <div className="fx-reveal grid items-center gap-6 rounded-[40px] p-6 md:grid-cols-[auto_minmax(0,1fr)] md:p-10" style={{ background: T.suave }}>
                <span className="mx-auto grid size-20 place-items-center rounded-3xl text-[#f3d98b] md:size-24" style={{ background: T.noche }}><Lock className="size-10" aria-hidden="true" /></span>
                <div>
                  <p className="text-sm font-extrabold uppercase tracking-widest" style={{ color: T.acento }}>Confidencial, pero verificada</p>
                  <h2 className="mt-1 text-balance text-2xl font-extrabold tracking-tight md:text-3xl">Si una posición no dice el nombre de la empresa, es porque así lo pidió. No porque sea dudosa.</h2>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">Antes de publicar una búsqueda confidencial, Enlace confirma que la empresa es real. Lo verás dicho en cada vacante. Y aplicar sigue siendo gratis: nadie serio cobra por una entrevista, tampoco en la alta dirección.</p>
                </div>
              </div>
              <p className="fx-reveal mt-16 text-sm font-extrabold uppercase tracking-widest" style={{ color: T.acento }}>Buscar empleo cuando diriges</p>
              <h2 id="claves-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">En este nivel, las reglas del juego cambian</h2>
              <div className="mt-8 grid gap-4 md:grid-cols-2">
                {CLAVES_DIRECTIVO.map((c, i) => (
                  <article key={c.t} className="fx-reveal rounded-3xl border border-border bg-surface p-6 md:p-7" style={{ "--fx-d": `${(i % 2) * 120}ms` } as Css}>
                    <span className="grid size-11 place-items-center rounded-2xl text-lg font-extrabold" style={{ background: T.noche, color: T.vivo }}>{i + 1}</span>
                    <h3 className="mt-4 text-xl font-extrabold">{c.t}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{c.d}</p>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* ---------- Vacantes: título que se enciende + filtros ---------- */}
          <section id="vacantes" aria-labelledby="vac-t" className="scroll-mt-24">
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest" style={{ color: T.acento }}>Vacantes de {T.sector}</p>
            <h2 id="vac-t" data-scrub="steps" aria-label={T.frasesVac.join(" ")} className="fx-words mt-2 max-w-4xl text-balance text-4xl font-extrabold tracking-tight md:text-6xl md:leading-[1.04]" style={{ "--n": T.frasesVac.length } as Css}>
              {T.frasesVac.map((w, i) => <span key={i} aria-hidden="true" style={{ "--i": i, color: i >= T.resaltaDesde ? T.acento : undefined } as Css}>{w}{" "}</span>)}
            </h2>
            {nSal > 0 && <p className="fx-reveal mt-3 text-muted-foreground">{nSal} de estas vacantes dicen el salario.</p>}

            <div className="mt-8 space-y-4">
              {mandos && (
                <div>
                  <p className="mb-2 text-sm font-bold">Escalón</p>
                  <div role="group" aria-label="Escalón" className="flex flex-wrap gap-2">
                    <Chip activo={!s.escalon} onClick={() => filtrar({ escalon: undefined, area: undefined, empresa: undefined })}>Todos <b className="opacity-60">{filas.length}</b></Chip>
                    {ESCALONES.map((e) => <Chip key={e.id} activo={s.escalon === e.id} onClick={() => filtrar({ escalon: s.escalon === e.id ? undefined : e.id, area: undefined, empresa: undefined })}>{e.nombre} <b className="opacity-60">{porEsc.get(e.id) ?? 0}</b></Chip>)}
                  </div>
                </div>
              )}
              <div>
                <p className="mb-2 text-sm font-bold">Área</p>
                <div role="group" aria-label="Área" className="flex flex-wrap gap-2">
                  <Chip activo={!s.area} onClick={() => filtrar({ area: undefined, empresa: undefined })}>Todas</Chip>
                  {porArea.map(([a, n]) => <Chip key={a} activo={s.area === a} onClick={() => filtrar({ area: s.area === a ? undefined : a, empresa: undefined })}>{a} <b className="opacity-60">{n}</b></Chip>)}
                </div>
              </div>
              <label className="block max-w-xs">
                <span className="mb-2 block text-sm font-bold">Provincia</span>
                <select value={s.provincia ?? ""} onChange={(e) => filtrar({ provincia: e.target.value || undefined })} className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-[15px]">
                  <option value="">Todo el país</option>
                  {provs.map(({ p, n }) => <option key={p} value={p}>{p} ({n})</option>)}
                </select>
              </label>
            </div>

            {esc && <p className="mt-6 rounded-2xl p-4 text-[15px]" style={{ background: T.suave }}><b>{esc.nombre}</b> · {esc.frase}</p>}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground" aria-live="polite">{lista.length === 1 ? "1 vacante" : `${lista.length} vacantes`}{s.empresa ? ` de ${s.empresa}` : ""}</p>
              {hayFiltro && <button type="button" onClick={() => filtrar({ escalon: undefined, area: undefined, provincia: undefined, empresa: undefined })} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold" style={{ color: T.acento }}><X className="size-4" aria-hidden="true" /> Quitar filtros</button>}
            </div>

            {lista.length > 0 ? (
              <ul className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {lista.slice(0, visibles).map((v, i) => {
                  const e = v.esc ? ESCALONES.find((x) => x.id === v.esc) : undefined;
                  return (
                    <li key={v.id} className="fx-reveal" style={{ "--fx-d": `${(i % 3) * 90}ms` } as Css}>
                      <Link to="/vacantes/$id" params={{ id: v.id }} className="group flex h-full flex-col gap-1.5 rounded-3xl border border-border bg-surface p-5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-30px_rgba(11,21,48,.55)]">
                        <span className="w-fit rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white" style={{ background: e?.color ?? T.noche }}>{e?.corto ?? "Directivo"}</span>
                        <span className="mt-1 font-extrabold leading-snug">{v.titulo}</span>
                        <span className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">{v.confidencial ? <><ShieldCheck className="size-4 shrink-0" style={{ color: T.acento }} aria-hidden="true" /> Confidencial · empresa verificada</> : v.empresa}</span>
                        <span className="mt-1 flex flex-wrap gap-1.5 text-xs">
                          <span className="rounded-full px-2.5 py-1 font-semibold" style={{ background: T.suave }}>{v.provincia}</span>
                          {v.area && <span className="rounded-full bg-muted px-2.5 py-1 font-semibold text-muted-foreground">{v.area}</span>}
                          {v.salario && <span className="rounded-full bg-[#e6f4ec] px-2.5 py-1 font-semibold text-[#0b5e33]">{v.salario}</span>}
                          <span className="rounded-full bg-muted px-2.5 py-1 font-semibold text-muted-foreground">{hace(v.creado, ahora)}</span>
                        </span>
                        <span className="mt-auto pt-2 text-sm font-extrabold" style={{ color: T.acento }}>Ver y aplicar gratis <ArrowRight className="inline size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="mt-4 rounded-3xl p-7 text-white" style={{ background: T.noche }}>
                <p className="text-xl font-extrabold">Aún no hay vacantes con estos filtros</p>
                <p className="mt-2 max-w-xl text-white/80">{T.vacio}</p>
                <Link to="/empresas" className="fx-btn mt-5 inline-flex h-11 items-center gap-2 rounded-xl px-5 font-extrabold" style={{ background: T.vivo, color: T.noche }}>Publicar gratis <ArrowRight className="size-4" aria-hidden="true" /></Link>
              </div>
            )}
            {lista.length > visibles && (
              <div className="mt-6 text-center"><button type="button" onClick={() => setVisibles((n) => n + POR_PAGINA)} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl px-6 font-extrabold text-white" style={{ background: T.noche }}>Ver más vacantes ({lista.length - visibles})</button></div>
            )}
          </section>

          {/* ---------- Dónde se necesitan: barras que se llenan con el scroll ---------- */}
          {porArea.length > 1 && (
            <section aria-labelledby="donde-t" className="relative overflow-hidden rounded-[40px] px-5 py-12 text-white sm:px-8 md:px-12 md:py-14" style={{ background: T.noche }}>
              <p className="fx-reveal inline-flex items-center gap-2 text-sm font-extrabold uppercase tracking-widest" style={{ color: T.vivo }}><BarChart3 className="size-4" aria-hidden="true" /> En vivo</p>
              <h2 id="donde-t" className="fx-reveal mt-3 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">{mandos ? "Dónde se están buscando líderes" : "Qué áreas buscan quién las dirija"}</h2>
              <p className="fx-reveal mt-3 max-w-2xl text-lg text-white/75">Vacantes abiertas en Enlace por área{s.escalon ? `, solo de ${esc?.nombre.toLowerCase()}` : ""}. Toca una para verlas.</p>
              <ul data-scrub className="mt-10 grid gap-x-10 gap-y-4 md:grid-cols-2">
                {porArea.slice(0, 10).map(([a, n]) => (
                  <li key={a} className="fx-reveal">
                    <a href="#vacantes" onClick={() => filtrar({ area: a, empresa: undefined })} className="group block">
                      <span className="flex items-baseline justify-between gap-3"><span className="font-bold group-hover:underline">{a}</span><span className="text-xl font-extrabold tabular-nums" style={{ color: T.vivo }}>{n}</span></span>
                      <span className="sa-barra mt-2 block h-3 overflow-hidden rounded-full bg-white/10" style={{ "--v": n / maxArea } as Css}><span style={{ background: T.vivo }} /></span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {mandos ? (
            /* ---------- Competencias que evalúan + herramientas ---------- */
            <section aria-labelledby="comp-t">
              <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest" style={{ color: T.acento }}>Para tu próxima entrevista</p>
              <h2 id="comp-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Lo que evalúan cuando te entrevistan para liderar</h2>
              <p className="fx-reveal mt-3 max-w-2xl text-lg text-muted-foreground">Te van a pedir ejemplos reales. Responde con una situación, lo que hiciste tú y el resultado, mejor si tiene números.</p>
              <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {COMPETENCIAS_MANDO.map((c, i) => (
                  <article key={c.t} className="fx-reveal fx-wipe flex flex-col rounded-3xl border border-border bg-surface p-6" style={{ "--fx-d": `${(i % 3) * 110}ms` } as Css}>
                    <span className="ent-ico grid size-11 place-items-center rounded-2xl" style={{ background: T.noche, color: T.vivo }}><MessagesSquare className="size-5" aria-hidden="true" /></span>
                    <h3 className="mt-4 text-xl font-extrabold">{c.t}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{c.d}</p>
                    <p className="mt-4 rounded-2xl p-3.5 text-[15px] font-semibold italic" style={{ background: T.suave }}>«{c.p}»</p>
                  </article>
                ))}
              </div>
              <Herramientas T={T} items={[
                { I: Mic, t: "Prepárate para la entrevista", to: "/entrevista" },
                { I: BadgeCheck, t: "Prueba de organización y prioridades", to: "/insignias" },
                { I: FileText, t: "Arma tu CV con logros", to: "/cv" },
                { I: Scale, t: "Cuánto pagan los puestos", to: "/salarios" },
              ]} />
            </section>
          ) : (
            <section aria-labelledby="herr-t">
              <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest" style={{ color: T.acento }}>Herramientas gratis</p>
              <h2 id="herr-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Decide con números, no con corazonadas</h2>
              <Herramientas T={T} items={[
                { I: Scale, t: "Compara dos ofertas", to: "/herramientas/comparar-ofertas" },
                { I: BarChart3, t: "Radar salarial", to: "/salarios" },
                { I: Calculator, t: "Calcula tu salario neto", to: "/herramientas/salario-neto" },
                { I: Users, t: "Banco de Talento", to: "/banco-de-talento" },
              ]} />
            </section>
          )}

          {/* ---------- Alertas ---------- */}
          <AlertaSector coleccion={T.coleccion} nombre={T.nombre} Simbolo={T.Simbolo} fondo={T.alerta} frase={mandos ? "Recibe en tu correo las vacantes nuevas de supervisión, coordinación y gerencia." : "Entérate primero de cada posición directiva nueva, también las confidenciales."} />

          {/* ---------- Empresas que buscan líderes ---------- */}
          {vitrina.length > 0 && (
            <section aria-labelledby="emp-t">
              <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest" style={{ color: T.acento }}>Empresas</p>
              <h2 id="emp-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">{mandos ? "Las que hoy buscan a alguien que lidere" : "Las que hoy buscan quién las dirija"}</h2>
              <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {vitrina.map((e, i) => (
                  <li key={e.nombre} className="fx-reveal" style={{ "--fx-d": `${(i % 4) * 80}ms` } as Css}>
                    <Link to="/empleos/$slug" params={{ slug: slug(e.nombre) }} className="group flex h-full flex-col gap-2 rounded-3xl border border-border bg-surface p-5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-30px_rgba(11,21,48,.55)]">
                      <span className="flex items-center justify-between gap-2"><T.Sello aliado={e.aliado} className="size-12 transition-transform duration-500 group-hover:rotate-[20deg]" /><span className="rounded-full px-2.5 py-1 text-xs font-extrabold text-white" style={{ background: T.noche }}>{e.n} {e.n === 1 ? "vacante" : "vacantes"}</span></span>
                      <span className="mt-1 line-clamp-2 font-extrabold leading-snug">{e.nombre}</span>
                      <span className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3.5 shrink-0" aria-hidden="true" />{e.polo}</span>
                      {e.aliado && <span className="w-fit rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider" style={{ background: T.vivo, color: T.noche }}>Empresa aliada</span>}
                      <span className="text-sm text-muted-foreground">{e.puestos.join(" · ")}</span>
                      <span className="mt-auto pt-2 text-sm font-extrabold" style={{ color: T.acento }}>Ver perfil y vacantes <ArrowRight className="inline size-4" aria-hidden="true" /></span>
                    </Link>
                  </li>
                ))}
              </ul>
              {directorio.length > vitrina.length && <DirectorioSector empresas={directorio} nombrePolo={(p) => p} Sello={T.Sello} aliadoTexto="Empresa aliada" sector={T.sector} boton="Ver todas las empresas" />}
            </section>
          )}

          {/* ---------- Para quien recluta ---------- */}
          <section id="reclutadores" aria-labelledby="rec-t" className="relative scroll-mt-24 overflow-hidden rounded-[40px] px-5 py-12 text-white sm:px-8 md:px-12 md:py-16" style={{ background: T.noche }}>
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-24 -top-24 size-96 rounded-full blur-[100px]" style={{ background: `${T.vivo}33` }} />
            <div className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,.65fr)]">
              <div className="fx-reveal fx-left min-w-0">
                <p className="text-sm font-extrabold uppercase tracking-widest" style={{ color: T.vivo }}>Para quien recluta</p>
                <h2 id="rec-t" className="mt-3 text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">{T.recT}</h2>
                <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/90">{T.recP}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to="/empresas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl px-6 font-extrabold" style={{ background: T.vivo, color: T.noche }}><UserPlus className="size-4" aria-hidden="true" /> Publicar gratis</Link>
                  <a href={`mailto:${CORREO_EMPRESAS}?subject=${encodeURIComponent(`Quiero publicar en ${T.nombre}`)}`} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20"><Mail className="size-4" aria-hidden="true" /> Escríbenos</a>
                </div>
              </div>
              <div className="fx-reveal fx-right flex flex-col items-center gap-4 text-center">
                <div className="relative">
                  <div aria-hidden="true" className="absolute inset-0 scale-110 rounded-full blur-2xl" style={{ background: `${T.vivo}44` }} />
                  <T.Sello aliado className="fx-orbit relative size-52 drop-shadow-[0_24px_50px_rgba(0,0,0,.45)] md:size-60" />
                </div>
                <p className="max-w-xs text-sm text-white/85"><b className="text-white">El sello de Empresa aliada</b> es para las empresas que registran su cuenta en Enlace o nos envían sus vacantes directo.</p>
              </div>
            </div>
            <ol className="relative mt-12 grid gap-4 md:grid-cols-3">
              {[
                { I: UserPlus, t: "Registra tu empresa", d: "Gratis, en 2 minutos." },
                { I: Send, t: mandos ? "Publica el puesto con su salario" : "Publica con tu nombre o confidencial", d: mandos ? "Las vacantes que dicen cuánto pagan reciben más aplicaciones." : "Si es confidencial, verificamos tu empresa antes de publicarla." },
                { I: Inbox, t: "Recibe candidatos", d: "Las aplicaciones te llegan a tu panel." },
              ].map((p, i) => (
                <li key={p.t} className="fx-reveal flex gap-3 rounded-3xl bg-white p-5 text-[#0a1430]" style={{ "--fx-d": `${i * 110}ms` } as Css}>
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl text-white" style={{ background: i === 1 ? T.acento : T.noche }}><p.I className="size-5" aria-hidden="true" /></span>
                  <span><b className="block leading-tight">{i + 1}. {p.t}</b><span className="mt-1 flex gap-1.5 text-sm text-[#4b5672]"><Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{p.d}</span></span>
                </li>
              ))}
            </ol>
          </section>

          {/* ---------- Cierre ---------- */}
          <section data-scrub className="fx-zoom relative overflow-hidden px-7 py-10 text-white md:px-12 md:py-14" style={{ background: T.noche }}>
            <div className="relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="fx-zoom-text">
                <p className="text-sm font-extrabold uppercase tracking-widest" style={{ color: T.vivo }}>Gratis para todos</p>
                <h2 className="mt-2 text-balance text-3xl font-extrabold tracking-tight md:text-4xl">{T.cierreT}</h2>
                <p className="mt-3 max-w-xl text-lg text-white/80">{T.cierreP}</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a href="#vacantes" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl px-6 font-extrabold" style={{ background: T.vivo, color: T.noche }}>Ver vacantes <ArrowRight className="size-4" aria-hidden="true" /></a>
                  <Link to={mandos ? "/directivos" : "/mandos-medios"} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20">{mandos ? "Ir a Enlace Directivos" : "Ir a Enlace Mandos Medios"}</Link>
                </div>
              </div>
              <div aria-hidden="true" className="fx-zoom-art relative mx-auto hidden size-44 place-items-center md:grid">
                <svg viewBox="0 0 200 200" className="fx-orbit absolute inset-0 size-full"><circle cx="100" cy="100" r="94" fill="none" stroke={T.vivo} strokeOpacity=".5" strokeWidth="2" strokeDasharray="4 10" /></svg>
                <T.Simbolo className="relative size-36" />
              </div>
            </div>
          </section>
        </main>
      </div>
      <div className="relative z-10"><Footer /></div>
    </div>
  );
}

function Herramientas({ T, items }: { T: (typeof TEMA)[Seccion]; items: { I: LucideIcon; t: string; to: string }[] }) {
  return (
    <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map(({ I, t, to }, i) => (
        <li key={to} className="fx-reveal" style={{ "--fx-d": `${i * 80}ms` } as Css}>
          <Link to={to} className="group flex h-full items-center gap-3 rounded-2xl border border-border bg-surface p-4 font-extrabold transition hover:-translate-y-0.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl" style={{ background: T.suave, color: T.acento }}><I className="size-5" aria-hidden="true" /></span>
            <span className="flex-1 leading-snug">{t}</span>
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" style={{ color: T.acento }} aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
