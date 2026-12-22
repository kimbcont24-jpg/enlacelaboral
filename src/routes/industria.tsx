import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, BadgeCheck, BellRing, Check, ClipboardCheck, Cog, DraftingCompass, Factory, Forklift, HardHat, Inbox, Mail, Send, UserPlus, Briefcase, Building2, Calculator, MapPin, Mic, Users, Wrench, X, type LucideIcon } from "lucide-react";

import { EscenaIndustria, LogoIndustria, PostalIndustria, SelloIndustria, SimboloIndustria } from "@/components/site/EscenaIndustria";
import { AlertaSector } from "@/components/site/AlertaSector";
import { DirectorioSector } from "@/components/site/DirectorioSector";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { useAliadas } from "@/lib/aliadas";
import { iniciarFx } from "@/lib/fx-pagina";
import { imagenLanding, metaImagen } from "@/lib/og-meta";
import { AREAS_INDUSTRIA, OFICIOS_INDUSTRIA as OFICIOS, PARQUES as POLOS, areaIndustriaDe, esIndustrial, parqueDe } from "@/lib/industria";
import { slug } from "@/lib/empleos";
import { CORREO_EMPRESAS, CORREO_INFO, publicadasCompartidas, hace, SITIO, type Vacante } from "@/lib/vacantes";
import { useAhora } from "@/lib/reloj";

type Busqueda = { polo?: string; area?: string; empresa?: string };
const str = (v: unknown, max = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
type Css = CSSProperties & Record<`--${string}`, string | number>;
type Fila = Vacante & { polo: string; areaT: string };

const POR_PAGINA = 24;
const TITULO = "Empleos en zonas francas, fábricas y manufactura en República Dominicana | Enlace Industria";
const DESC = "Vacantes de operarios, técnicos, calidad, almacén e ingeniería en zonas francas y plantas de Haina, Santiago, Las Américas, Santo Domingo, San Pedro y La Romana. Gratis para candidatos y para empresas.";

export const Route = createFileRoute("/industria")({
  validateSearch: (s: Record<string, unknown>): Busqueda => ({ polo: str(s["polo"], 30), area: str(s["area"], 30), empresa: str(s["empresa"], 100) }),
  loader: async ({ context }) => {
    const todas = await publicadasCompartidas(context.queryClient).catch(() => [] as Vacante[]);
    const filas: Fila[] = todas.filter(esIndustrial).map((v) => ({ ...v, polo: parqueDe(v), areaT: areaIndustriaDe(v) }));
    return { filas };
  },
  head: () => ({
    meta: [
      { title: TITULO }, { name: "description", content: DESC },
      { property: "og:title", content: "Enlace Industria · Empleos en zonas francas y fábricas de RD" }, { property: "og:description", content: DESC },
      ...metaImagen(imagenLanding("produccion"), "Empleos en producción y manufactura en República Dominicana"),
    ],
    links: [{ rel: "canonical", href: `${SITIO}/industria` }],
  }),
  component: Industria,
});

/** Ícono del oficio (en lugar de la inicial de la empresa). */
const ICONO_AREA: Record<string, { I: LucideIcon; c: string }> = {
  produccion: { I: Factory, c: "#1d6ff2" }, calidad: { I: ClipboardCheck, c: "#0f7a43" }, mantenimiento: { I: Wrench, c: "#475569" },
  almacen: { I: Forklift, c: "#c2410c" }, ingenieria: { I: DraftingCompass, c: "#5b2a86" }, seguridad: { I: HardHat, c: "#b45309" },
  supervision: { I: Users, c: "#0b6e7a" }, administracion: { I: Briefcase, c: "#0a2f5c" },
};
function IconoOficio({ area, className = "size-12" }: { area: string; className?: string }) {
  const { I, c } = ICONO_AREA[area] ?? ICONO_AREA.administracion!;
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-2xl text-white shadow-[0_10px_20px_-10px_rgba(10,47,92,.6)] ${className}`} style={{ backgroundColor: c }}><I className="size-[48%]" strokeWidth={2.2} /></span>;
}

const PALABRAS = "Tu próximo trabajo arranca en la planta".split(" ");
const RUEDA = ["operarios.", "técnicos.", "ingenieros.", "supervisores.", "montacarguistas.", "operarios."];

function Industria() {
  // La hora con que se calculan los tiempos («hace 3 h», «Nueva»…): la de la página al conectarla; después, la real (ver lib/reloj).
  const ahora = useAhora();
  const { filas } = Route.useLoaderData();
  const { esAliada } = useAliadas();
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/industria" });
  const raiz = useRef<HTMLDivElement>(null);
  const [visibles, setVisibles] = useState(POR_PAGINA);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  useEffect(() => setVisibles(POR_PAGINA), [s.polo, s.area, s.empresa]);

  const filtrar = (cambio: Busqueda) => void navigate({ search: (p) => ({ ...p, ...cambio }), replace: true, resetScroll: false });

  const lista = useMemo(() => filas.filter((v) => (!s.polo || v.polo === s.polo) && (!s.area || v.areaT === s.area) && (!s.empresa || v.empresa === s.empresa)), [filas, s.polo, s.area, s.empresa]);
  const porPolo = useMemo(() => { const m = new Map<string, number>(); filas.forEach((v) => m.set(v.polo, (m.get(v.polo) ?? 0) + 1)); return m; }, [filas]);
  const porArea = useMemo(() => { const m = new Map<string, number>(); filas.filter((v) => !s.polo || v.polo === s.polo).forEach((v) => m.set(v.areaT, (m.get(v.areaT) ?? 0) + 1)); return m; }, [filas, s.polo]);
  // Todas las empresas del sector (sin confidenciales). «aliado»: registró su cuenta y publica directo en Enlace.
  const directorio = useMemo(() => {
    const m = new Map<string, { nombre: string; n: number; polo: string; aliado: boolean; areas: Map<string, number>; puestos: string[] }>();
    filas.forEach((v) => {
      if (!v.empresa || v.confidencial || /no indicada/i.test(v.empresa)) return;
      const h = m.get(v.empresa) ?? { nombre: v.empresa, n: 0, polo: v.polo, aliado: false, areas: new Map<string, number>(), puestos: [] };
      h.n++; if (esAliada(v.empresa, v.fuente)) h.aliado = true;
      if (h.puestos.length < 3 && !h.puestos.includes(v.titulo)) h.puestos.push(v.titulo); h.areas.set(v.areaT, (h.areas.get(v.areaT) ?? 0) + 1); m.set(v.empresa, h);
    });
    return [...m.values()].map((h) => ({ ...h, top: [...h.areas.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([a]) => a) }));
  }, [filas, esAliada]);
  // Vitrina: la que más contrata en grande; luego las aliadas (registradas) y después las demás, de más a menos vacantes.
  const hoteles = useMemo(() => {
    const base = directorio.filter((e) => true).sort((a, b) => b.n - a.n);
    const [primera, ...resto] = base;
    return primera ? [primera, ...resto.sort((a, b) => Number(b.aliado) - Number(a.aliado) || b.n - a.n)].slice(0, 13) : [];
  }, [directorio]);
  const totalHoteles = useMemo(() => new Set(filas.filter((v) => !v.confidencial && !/no indicada/i.test(v.empresa)).map((v) => v.empresa)).size, [filas]);
  const recientes = useMemo(() => [...filas].filter((v) => !v.confidencial && !/no indicada/i.test(v.empresa)).sort((a, b) => b.creado.localeCompare(a.creado)).slice(0, 3), [filas]);
  const polo = POLOS.find((p) => p.id === s.polo);
  const hayFiltro = !!(s.polo || s.area || s.empresa);

  return (
    <div ref={raiz} className="min-h-screen bg-[#06142a] text-foreground">
      <Header />

      {/* ---------- Portada: cascada, palabra que rueda, números que cuentan, avisos que flotan, profundidad ---------- */}
      <section data-fx-stack-first data-fx-depth className="relative overflow-hidden bg-[#06142a] text-white">
        <div aria-hidden="true" className="fx-depth-back pointer-events-none absolute -inset-x-4 -bottom-2 flex justify-end"><EscenaIndustria className="block w-full min-w-[1100px] shrink-0" /></div>

        <div className="relative mx-auto max-w-6xl px-5 pb-64 pt-10 sm:px-6 md:pt-14 lg:pb-[27rem]">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] lg:items-center">
            <div className="min-w-0">
              <div className="fx-up flex flex-wrap items-center gap-x-4 gap-y-3">
                <LogoIndustria claro />
                <span className="rounded-full bg-[#0f7a43] px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-white">100 % gratis</span>
              </div>
              <h1 aria-label="La mayor economía manufacturera de Centroamérica y el Caribe. Aquí trabajan los mejores de la industria." className="fx-up mt-5 text-balance text-[2.5rem] font-extrabold leading-[1.05] tracking-tight [animation-delay:.1s] sm:text-6xl lg:text-[4rem]">
                <span aria-hidden="true">La mayor industria de Centroamérica y el Caribe. Aquí trabajan los mejores</span>
                <span aria-hidden="true" className="block h-[1.12em] overflow-hidden text-[#ffd84d]">
                  <span className="tur-rueda flex flex-col">{RUEDA.map((w, i) => <span key={i} className="h-[1.12em]">{w}</span>)}</span>
                </span>
              </h1>
              <p className="fx-up mt-6 max-w-xl text-lg leading-relaxed text-white/80 [animation-delay:.22s]">La casa del talento industrial dominicano. Aquí reunimos las vacantes de zonas francas, plantas y fábricas, para que la gente que mueve la producción del país las encuentre primero. Gratis para empresas y candidatos.</p>
              <div className="fx-up mt-7 flex flex-wrap gap-3 [animation-delay:.34s]">
                <a href="#vacantes" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c] shadow-[0_12px_24px_-12px_rgba(255,216,77,.9)]">Ver vacantes industriales <ArrowRight className="size-4" aria-hidden="true" /></a>
                <a href="#alertas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold text-white ring-1 ring-white/25 hover:bg-white/20"><BellRing className="size-4" aria-hidden="true" /> Activar alertas</a>
                <Link to="/empresas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold text-white ring-1 ring-white/25 hover:bg-white/20"><Factory className="size-4" aria-hidden="true" /> Publicar gratis mi vacante</Link>
              </div>
            </div>

            {recientes.length > 0 && (
              <div className="fx-depth-front hidden flex-col gap-3.5 lg:flex" aria-label="Vacantes industriales recientes">
                {recientes.map((v, i) => (
                  <Link key={v.id} to="/vacantes/$id" params={{ id: v.id }} className="fx-pop flex max-w-sm items-center gap-3.5 rounded-2xl bg-white p-4 text-[#0a2f5c] shadow-[0_24px_50px_-24px_rgba(0,0,0,.6)] transition hover:-translate-y-1" style={{ marginLeft: [0, 44, 16][i], animationDelay: `${.5 + i * .18}s, ${1.3 + i * .6}s` }}>
                    <IconoOficio area={v.areaT} className="size-11" />
                    <span className="min-w-0">
                      <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#0f7a43]">Nueva vacante · {hace(v.creado, ahora)}</span>
                      <span className="block truncate font-extrabold">{v.titulo}</span>
                      <span className="block truncate text-sm text-[#3b4a63]">{v.empresa}</span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <dl className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { n: null, v: "#1", t: "economía manufacturera de Centroamérica y el Caribe, y la octava de América Latina", f: "AIRD, estudio de la manufactura local" },
              { n: 200000, v: "200,000", s: "+", t: "empleos en las zonas francas del país", f: "CNZFE, cierre de 2025" },
              { n: 153218, v: "153,218", t: "empleos formales en la manufactura local (mayo de 2026)", f: "AIRD con datos de la TSS" },
              { n: filas.length, v: String(filas.length), t: "vacantes industriales abiertas hoy en Enlace", f: "Enlace Laboral, al momento" },
            ].map((x, i) => (
              <div key={x.t} className="fx-pop rounded-2xl bg-[#06142a]/70 p-4 ring-1 ring-white/20 backdrop-blur-md md:p-5" style={{ animationDelay: `${.55 + i * .12}s, ${1.4 + i * .5}s` }}>
                <dt className="sr-only">{x.t}</dt>
                <dd className="text-2xl font-extrabold tabular-nums text-[#ffd84d] md:text-3xl">{x.n === null ? x.v : <span data-count={x.n} data-fmt="miles">{x.v}</span>}{x.s}</dd>
                <dd className="mt-1 text-xs font-semibold leading-snug text-white/75 md:text-sm">{x.t}</dd>
                <dd className="mt-2 text-[11px] text-white/55">Fuente: {x.f}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Todo lo demás se monta sobre la portada ---------- */}
      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-background">
        <div className="fx-marquee rounded-t-[40px] bg-[#ffd84d] py-4 text-[#0a2f5c]" aria-label="Oficios de la industria">
          <ul>
            {[...OFICIOS, ...OFICIOS].map((o, i) => (
              <li key={i} aria-hidden={i >= OFICIOS.length || undefined} className="flex shrink-0 items-center gap-3 px-4 text-base font-extrabold md:text-lg">
                <Cog className="size-4 shrink-0 opacity-70" aria-hidden="true" /> {o}
              </li>
            ))}
          </ul>
        </div>

        <main className="mx-auto max-w-6xl space-y-24 px-5 py-16 sm:px-6 md:space-y-28 md:py-20">
          {/* ---------- Hoteles: volteo al entrar + inclinación con brillo ---------- */}
          {hoteles.length > 0 && (
            <section aria-labelledby="hot-t">
              <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#0f7a43]">Con vacantes abiertas</p>
              <h2 id="hot-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Las plantas que mueven al país están buscando equipo</h2>
              <p className="fx-reveal mt-3 max-w-2xl text-lg text-muted-foreground">Toca una para conocer la empresa, lo que dicen de ella y todas sus vacantes.</p>
              <ul data-fx-seen className="fx-cards mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
                {hoteles.map((h, i) => {
                  const grande = i === 0;
                  const polo = POLOS.find((p) => p.id === h.polo)?.nombre;
                  return (
                    <li key={h.nombre} className={`fx-flip ${grande ? "col-span-2 md:row-span-2" : ""}`} style={{ animationDelay: `${(i % 8) * 80}ms` }}>
                      <Link to="/empresa/$id" params={{ id: slug(h.nombre) }} className="fx-tilt group flex h-full w-full flex-col overflow-hidden rounded-3xl border border-border bg-surface text-left shadow-[0_18px_40px_-30px_rgba(10,47,92,.55)]">
                        <span className="relative block overflow-hidden">
                          <PostalIndustria parque={h.polo} className={`block w-full transition-transform duration-700 group-hover:scale-105 ${grande ? "h-40 md:h-64" : "h-24 md:h-28"}`} />
                          <span className={`absolute left-2.5 top-2.5 drop-shadow-[0_6px_12px_rgba(6,20,42,.45)] transition-transform duration-500 group-hover:rotate-[20deg] ${grande ? "size-16 md:size-20" : "size-12"}`} title={h.aliado ? "Empresa aliada · trato directo con Enlace" : "Enlace Industria"}><SelloIndustria aliado={h.aliado} className="size-full" /></span>
                          <span className="absolute right-3 top-3 rounded-full bg-[#0a2f5c] px-2.5 py-1 text-xs font-extrabold text-white shadow-md">{h.n} {h.n === 1 ? "vacante" : "vacantes"}</span>
                          {grande && <span className="absolute bottom-3 left-3 rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#0a2f5c] shadow-md">La que más contrata</span>}
                        </span>
                        <span className={`flex flex-1 flex-col gap-2 ${grande ? "p-5 md:p-7" : "p-4 md:p-5"}`}>
                          <span className={`font-extrabold leading-snug ${grande ? "text-xl md:text-3xl md:leading-tight" : "line-clamp-2"}`}>{h.nombre}</span>
                          <span className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3.5 shrink-0" aria-hidden="true" />{polo}</span>
                          {h.aliado && <span className="w-fit rounded-full bg-[#ffd84d] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#0a2f5c]">Empresa aliada</span>}
                          <span className="flex flex-wrap gap-1.5" aria-label="Áreas en las que contrata">
                            {h.top.slice(0, grande ? 4 : 3).map((a) => <IconoOficio key={a} area={a} className={grande ? "size-10" : "size-7 rounded-xl"} />)}
                            {grande && <span className="ml-1 self-center text-sm text-muted-foreground">{h.top.map((a) => AREAS_INDUSTRIA.find((x) => x.id === a)?.nombre).join(" · ")}</span>}
                          </span>
                          {grande && h.puestos.length > 0 && (
                            <span className="mt-3 hidden flex-col gap-2 md:flex">
                              <span className="text-xs font-extrabold uppercase tracking-widest text-[#0f7a43]">Está buscando</span>
                              {h.puestos.map((t) => <span key={t} className="flex items-center gap-2 rounded-2xl bg-background px-3.5 py-2.5 text-[15px] font-semibold"><Cog className="size-4 shrink-0 text-[#0f7a43]" aria-hidden="true" />{t}</span>)}
                            </span>
                          )}
                          <span className={`mt-auto flex items-center justify-between gap-2 pt-2 text-sm font-extrabold text-[#1557c4] ${grande ? "" : "translate-y-1 opacity-80 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100"}`}>
                            Ver perfil y vacantes
                            <span className="grid size-8 place-items-center rounded-full bg-[#eef5ff] transition-colors duration-300 group-hover:bg-[#1557c4] group-hover:text-white"><ArrowRight className="size-4" aria-hidden="true" /></span>
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <DirectorioSector empresas={directorio} nombrePolo={(id) => POLOS.find((p) => p.id === id)?.nombre} Sello={SelloIndustria} aliadoTexto="Empresa aliada" sector="la industria" />
            </section>
          )}

          {/* ---------- Vacantes: título que se enciende + filtros ---------- */}
          <section id="vacantes" aria-labelledby="vac-t" className="scroll-mt-24">
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#0f7a43]">Vacantes industriales</p>
            <h2 id="vac-t" data-scrub="steps" aria-label={PALABRAS.join(" ")} className="fx-words mt-2 max-w-4xl text-balance text-4xl font-extrabold tracking-tight md:text-6xl md:leading-[1.04]" style={{ "--n": PALABRAS.length } as Css}>
              {PALABRAS.map((w, i) => <span key={i} aria-hidden="true" style={{ "--i": i } as Css} className={i >= 5 ? "text-[#1557c4]" : undefined}>{w}{" "}</span>)}
            </h2>

            <div className="mt-8 space-y-4">
              <div>
                <p className="mb-2 text-sm font-bold">Parque o zona</p>
                <div role="group" aria-label="Parque o zona" className="flex flex-wrap gap-2">
                  <Chip activo={!s.polo} onClick={() => filtrar({ polo: undefined, area: undefined, empresa: undefined })}>Todos <b className="opacity-60">{filas.length}</b></Chip>
                  {POLOS.filter((p) => porPolo.get(p.id)).map((p) => (
                    <Chip key={p.id} activo={s.polo === p.id} onClick={() => filtrar({ polo: s.polo === p.id ? undefined : p.id, area: undefined, empresa: undefined })}>{p.nombre} <b className="opacity-60">{porPolo.get(p.id)}</b></Chip>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-sm font-bold">Área</p>
                <div role="group" aria-label="Área" className="flex flex-wrap gap-2">
                  <Chip activo={!s.area} onClick={() => filtrar({ area: undefined, empresa: undefined })}>Todas</Chip>
                  {AREAS_INDUSTRIA.filter((a) => porArea.get(a.id)).map((a) => (
                    <Chip key={a.id} activo={s.area === a.id} onClick={() => filtrar({ area: s.area === a.id ? undefined : a.id, empresa: undefined })}>{a.nombre} <b className="opacity-60">{porArea.get(a.id)}</b></Chip>
                  ))}
                </div>
              </div>
            </div>

            {polo && <p className="mt-6 rounded-2xl bg-[#eef5ff] p-4 text-[15px] text-[#0a2f5c]"><b>{polo.nombre}</b> · {polo.resumen}</p>}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground" aria-live="polite">{lista.length === 1 ? "1 vacante" : `${lista.length} vacantes`}{s.empresa ? ` de ${s.empresa}` : ""}</p>
              {hayFiltro && <button type="button" onClick={() => filtrar({ polo: undefined, area: undefined, empresa: undefined })} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#1557c4]"><X className="size-4" aria-hidden="true" /> Quitar filtros</button>}
            </div>

            {lista.length > 0 ? (
              <ul className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {lista.slice(0, visibles).map((v, i) => (
                  <li key={v.id} className="fx-reveal" style={{ "--fx-d": `${(i % 3) * 90}ms` } as Css}>
                    <Link to="/vacantes/$id" params={{ id: v.id }} className="group flex h-full gap-4 rounded-3xl border border-border bg-surface p-5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-30px_rgba(10,47,92,.55)]">
                      <IconoOficio area={v.areaT} />
                      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <span className="font-extrabold leading-snug group-hover:text-[#1557c4]">{v.titulo}</span>
                        <span className="truncate text-sm text-muted-foreground">{v.empresa}</span>
                        <span className="mt-1 flex flex-wrap gap-1.5 text-xs">
                          <span className="rounded-full bg-[#eef5ff] px-2.5 py-1 font-semibold text-[#0a2f5c]">{POLOS.find((p) => p.id === v.polo)?.nombre}</span>
                          {v.salario && <span className="rounded-full bg-[#e6f4ec] px-2.5 py-1 font-semibold text-[#0b5e33]">{v.salario}</span>}
                          <span className="rounded-full bg-muted px-2.5 py-1 font-semibold text-muted-foreground">{hace(v.creado, ahora)}</span>
                        </span>
                        <span className="mt-auto pt-2 text-sm font-extrabold text-[#1557c4]">Ver y aplicar gratis <ArrowRight className="inline size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4 rounded-3xl bg-[#0a2f5c] p-7 text-white">
                <p className="text-xl font-extrabold">Aún no hay vacantes con estos filtros</p>
                <p className="mt-2 max-w-xl text-white/80">¿Tienes una planta o empresa en esta zona? Publica gratis y sé la primera que el talento de la zona va a ver.</p>
                <Link to="/empresas" className="fx-btn mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#ffd84d] px-5 font-extrabold text-[#0a2f5c]">Publicar gratis <ArrowRight className="size-4" aria-hidden="true" /></Link>
              </div>
            )}
            {lista.length > visibles && (
              <div className="mt-6 text-center"><button type="button" onClick={() => setVisibles((n) => n + POR_PAGINA)} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#0a2f5c] px-6 font-extrabold text-white">Ver más vacantes ({lista.length - visibles})</button></div>
            )}
          </section>

          {/* ---------- Alertas del sector: bloque amarillo con campana que suena ---------- */}
          <AlertaSector coleccion="industria" nombre="Enlace Industria" Simbolo={SimboloIndustria} frase="Recibe las vacantes nuevas de fábricas, zonas francas y plantas de producción en tu correo." />

          {/* ---------- Para quien recluta: entradas desde los lados + sello que gira + pasos que se encienden ---------- */}
          <section id="reclutadores" aria-labelledby="rec-t" className="relative scroll-mt-24 overflow-hidden rounded-[40px] bg-[#0a2f5c] px-5 py-12 text-white sm:px-8 md:px-12 md:py-16">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-[#1d6ff2]/35 blur-[100px]" />
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -bottom-32 right-0 size-96 rounded-full bg-[#ffd84d]/15 blur-[100px] [animation-delay:-7s]" />
            <div className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,.65fr)]">
              <div className="fx-reveal fx-left min-w-0">
                <p className="text-sm font-extrabold uppercase tracking-widest text-[#ffd84d]">Para quien recluta en la industria</p>
                <h2 id="rec-t" className="mt-3 text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">¿Reclutas para una zona franca, una planta o una fábrica? Esto es contigo.</h2>
                <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/85">Tú eres quien mantiene las líneas llenas y las máquinas andando. Publica <b className="text-white">cada vacante</b> en Enlace Industria: llega a candidatos de todo el país y no te cuesta nada. Y si <b className="text-white">registras tu empresa</b>, ganas el sello dorado de <b className="text-[#ffd84d]">Empresa aliada</b>: sales antes en esta vitrina y en el directorio. Mientras más vacantes publiques, más arriba sale tu empresa.</p>
                <dl className="mt-7 flex flex-wrap gap-3">
                  <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15"><dt className="sr-only">Empresas industriales con vacantes</dt><dd className="text-3xl font-extrabold tabular-nums text-[#ffd84d]"><span data-count={totalHoteles}>{totalHoteles}</span></dd><dd className="text-sm text-white/75">plantas y empresas industriales con vacantes</dd></div>
                  <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15"><dt className="sr-only">Vacantes industriales abiertas</dt><dd className="text-3xl font-extrabold tabular-nums text-[#ffd84d]"><span data-count={filas.length}>{filas.length}</span></dd><dd className="text-sm text-white/75">vacantes industriales abiertas hoy</dd></div>
                  <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15"><dt className="sr-only">Costo</dt><dd className="text-3xl font-extrabold text-[#ffd84d]">RD$0</dd><dd className="text-sm text-white/75">por publicar, siempre</dd></div>
                </dl>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to="/empresas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c] shadow-[0_12px_24px_-12px_rgba(255,216,77,.9)]"><UserPlus className="size-4" aria-hidden="true" /> Registrar mi empresa gratis</Link>
                  <a href={`mailto:${CORREO_EMPRESAS}?subject=${encodeURIComponent("Quiero publicar vacantes de mi empresa en Enlace Industria")}`} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20"><Mail className="size-4" aria-hidden="true" /> Escríbenos</a>
                </div>
                <p className="mt-4 text-sm text-white/70">¿Tienes una contratación masiva o una planta nueva? Envía el listado o el flyer a <a href={`mailto:${CORREO_INFO}`} className="font-bold text-[#ffd84d] underline underline-offset-4">{CORREO_INFO}</a> y lo publicamos por ti.</p>
              </div>
              <div className="fx-reveal fx-right flex flex-col items-center gap-4 text-center">
                <div className="relative">
                  <div aria-hidden="true" className="absolute inset-0 scale-110 rounded-full bg-[#ffd84d]/25 blur-2xl" />
                  <SelloIndustria gira className="relative size-56 drop-shadow-[0_24px_50px_rgba(0,0,0,.45)] md:size-64" />
                </div>
                <p className="max-w-xs text-sm text-white/80"><b className="text-white">El sello dorado de Empresa aliada</b> es solo para las plantas y empresas industriales que registran su cuenta en Enlace o nos envían sus vacantes directo.</p>
              </div>
            </div>

            <div data-scrub="steps" className="fx-steps relative mt-14" style={{ "--n": 3 } as Css}>
              <div aria-hidden="true" className="fx-track !bg-white/15"><span /></div>
              <ol className="relative grid gap-5 md:grid-cols-3">
                {[
                  { I: UserPlus, t: "Registra tu empresa", sub: "Gratis, en 2 minutos", c: "#1d6ff2", items: ["Crea la cuenta de tu planta o zona franca.", "Completa tu perfil: quiénes son, dónde están y por qué trabajar con ustedes."] },
                  { I: Send, t: "Publica tus vacantes", sub: "Todas las que tengas", c: "#0f7a43", items: ["Operarios, calidad, mantenimiento, almacén, ingeniería…", "Las que dicen salario y beneficios reciben más aplicaciones."] },
                  { I: Inbox, t: "Recibe candidatos", sub: "Y vuelve por más", c: "#e0a800", items: ["Las aplicaciones te llegan a tu panel.", "Ganas el sello dorado de Empresa aliada y tus vacantes salen en nuestras redes."] },
                ].map((p, i) => (
                  <li key={p.t} className="fx-step relative rounded-3xl bg-white p-6 pl-16 text-[#0a2f5c] md:pl-6 md:pt-16" style={{ "--i": i, "--c": p.c } as Css}>
                    <span aria-hidden="true" className="fx-dot absolute left-4 top-6 size-[22px] rounded-full ring-4 ring-white md:left-1/2 md:top-4 md:-translate-x-1/2" />
                    <div className="flex items-center gap-3">
                      <span className="grid size-12 shrink-0 place-items-center rounded-2xl text-white" style={{ background: p.c }}><p.I className="size-5" aria-hidden="true" /></span>
                      <div><h3 className="text-xl font-extrabold leading-tight">{i + 1}. {p.t}</h3><p className="text-sm font-bold" style={{ color: p.c === "#e0a800" ? "#8a6400" : p.c }}>{p.sub}</p></div>
                    </div>
                    <ul className="mt-4 space-y-2.5 text-[15px] leading-relaxed text-[#3b4a63]">
                      {p.items.map((it) => <li key={it} className="flex gap-2"><Check className="mt-1 size-4 shrink-0" style={{ color: p.c }} aria-hidden="true" /><span>{it}</span></li>)}
                    </ul>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* ---------- Talento: cortina que se levanta + íconos que entran girando ---------- */}
          <section aria-labelledby="tal-t">
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#0f7a43]">El mejor talento industrial</p>
            <h2 id="tal-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Hecho en RD. Hecho por nuestra gente.</h2>
            <p className="fx-reveal mt-3 max-w-2xl text-lg text-muted-foreground">Detrás de cada exportación hay un operario, una técnica y un supervisor dominicano. En Enlace los hacemos visibles para que cada planta encuentre a quien sabe producir.</p>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[
                { I: Users, t: "Banco de Talento", d: "Operarios, técnicos e ingenieros se inscriben para que las plantas los encuentren aunque hoy no haya una vacante abierta.", to: "/banco-de-talento" as const, b: "Inscribirme gratis" },
                { I: BadgeCheck, t: "Insignias de habilidad", d: "Almacén e inventario, atención al detalle, organización. La persona hace una prueba en línea y, si le va bien, la insignia sale en su CV.", to: "/insignias" as const, b: "Ver insignias" },
                { I: Mic, t: "Listos para la entrevista", d: "Preguntas reales, pruebas técnicas, cómo hablar de salario y cómo calmar los nervios antes de la entrevista en la planta.", to: "/entrevista" as const, b: "Prepararme" },
                { I: Calculator, t: "Cuentas claras", d: "Calcula tu salario neto, tus horas extra, tu regalía y tu liquidación. Saber cuánto llega al bolsillo lo cambia todo.", to: "/herramientas" as const, b: "Calcular" },
                { I: Building2, t: "Empresas con vacantes claras", d: "Las empresas que dicen salario y beneficios se destacan. Así el que acepta llega sabiendo y se queda.", to: "/empresas-claras" as const, b: "Ver empresas" },
                { I: Factory, t: "Gratis para la industria", d: "Zonas francas, plantas, fábricas y centros de distribución pueden publicar sin pagar y llegar a candidatos de todo el país.", to: "/empresas" as const, b: "Publicar vacante" },
              ].map(({ I, t, d, to, b }, i) => (
                <article key={t} className="fx-reveal fx-wipe flex flex-col rounded-3xl border border-border bg-surface p-6" style={{ "--fx-d": `${(i % 3) * 110}ms` } as Css}>
                  <span className="ent-ico grid size-12 place-items-center rounded-2xl bg-[#0a2f5c] text-[#ffd84d]"><I className="size-6" aria-hidden="true" /></span>
                  <h3 className="mt-4 text-xl font-extrabold">{t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{d}</p>
                  <Link to={to} className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-extrabold text-[#1557c4]">{b} <ArrowRight className="size-4" aria-hidden="true" /></Link>
                </article>
              ))}
            </div>
          </section>

          {/* ---------- Cierre: zoom que se abre ---------- */}
          <section data-scrub className="fx-zoom relative overflow-hidden bg-[#0a2f5c] px-7 py-10 text-white md:px-12 md:py-14">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-[#1d6ff2]/40 blur-[90px]" />
            <div className="relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="fx-zoom-text">
                <p className="text-sm font-extrabold uppercase tracking-widest text-[#ffd84d]">Gratis para todos</p>
                <h2 className="mt-2 text-balance text-3xl font-extrabold tracking-tight md:text-4xl">Tu próximo turno empieza hoy</h2>
                <p className="mt-3 max-w-xl text-lg text-white/80">Publica tu vacante industrial sin pagar un peso, o inscríbete para que las mejores plantas del país te encuentren.</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link to="/empresas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c]">Publicar gratis <ArrowRight className="size-4" aria-hidden="true" /></Link>
                  <Link to="/banco-de-talento" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20">Unirme al Banco de Talento</Link>
                </div>
              </div>
              <div aria-hidden="true" className="fx-zoom-art relative mx-auto hidden size-44 place-items-center md:grid">
                <svg viewBox="0 0 200 200" className="fx-orbit absolute inset-0 size-full"><circle cx="100" cy="100" r="94" fill="none" stroke="#ffd84d" strokeOpacity=".5" strokeWidth="2" strokeDasharray="4 10" /></svg>
                <SimboloIndustria className="relative size-36 drop-shadow-[0_20px_40px_rgba(255,216,77,.35)]" />
              </div>
            </div>
          </section>
        </main>
      </div>
      <div className="relative z-10"><Footer /></div>
    </div>
  );
}

function Chip({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={activo} onClick={onClick} className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ring-1 transition duration-300 ${activo ? "bg-[#0a2f5c] text-white ring-[#0a2f5c] shadow-[0_8px_20px_-10px_rgba(10,47,92,.8)]" : "bg-surface text-foreground ring-border hover:-translate-y-0.5 hover:ring-[#0a2f5c]/40"}`}>{children}</button>
  );
}
