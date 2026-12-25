import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { colecciones } from "@/lib/colecciones";
import { areas, modalidades, nivelesExperiencia, tiposEmpleo } from "@/lib/data";
import { NIVELES_INFO, nivelDe } from "@/lib/clasificacion";
import { empresasActivas, filtrarLanding, landingsProvincia, slug } from "@/lib/empleos";
import { publicadasCompartidas, SITIO, type Vacante } from "@/lib/vacantes";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/explorar")({
  // /explorar?ver=area abre directo esa pestaña. Sin nada, abre en Provincia.
  validateSearch: (s: Record<string, unknown>): { ver?: Lente } => { const l = LENTES.find((x) => x.id === s["ver"]); return l ? { ver: l.id } : {}; },
  // 24 dic 2026: viajan las cuentas ya hechas, no la lista completa (la página pesaba 3 MB para mostrar solo números).
  loader: async ({ context }) => contar(await publicadasCompartidas(context.queryClient).catch(() => [] as Vacante[]), Date.now()),
  head: () => ({
    meta: [
      { title: "Vacantes por provincia en RD: mapa del empleo | Enlace Laboral" },
      ...metaImagen(imagenPagina("explorar"), "¿Dónde está el empleo en RD?"), { name: "description", content: "Vacantes en las 32 provincias de República Dominicana. Míralas también por área, nivel del puesto, modalidad, jornada, experiencia y sector público." },
      { property: "og:title", content: "Mapa del empleo en República Dominicana · Enlace Laboral" },
      { property: "og:description", content: "Las vacantes activas clasificadas por área, tipo de oportunidad, provincia y nivel." },
    ],
    links: [{ rel: "canonical", href: `${SITIO}/explorar` }],
  }),
  component: Explorar,
});

/* ───────── Datos ───────── */

/** Filtro del listado, para los grupos que no tienen página propia. */
type Filtro = { modalidad?: string; tipo?: string; experiencia?: string };
type Grupo = { key: string; nombre: string; slug: string | null; filtro?: Filtro; jobs: Vacante[] };
/** Un grupo ya contado: lo único que la página muestra de sus vacantes. */
type Contado = { key: string; nombre: string; slug: string | null; filtro?: Filtro; total: number; areas: { nombre: string; slug: string; total: number }[]; r: ReturnType<typeof resumen> };
type Lente = "provincia" | "area" | "puesto" | "oportunidad" | "modalidad" | "jornada" | "nivel";

const LENTES: { id: Lente; label: string; pregunta: string }[] = [
  { id: "provincia", label: "Provincia", pregunta: "¿En qué provincia buscas empleo?" },
  { id: "area", label: "Área", pregunta: "¿Qué áreas están contratando más?" },
  { id: "puesto", label: "Nivel del puesto", pregunta: "¿De qué nivel son los puestos que se buscan?" },
  { id: "oportunidad", label: "Tipo de oportunidad", pregunta: "¿Qué clase de oportunidad buscas?" },
  { id: "modalidad", label: "Modalidad", pregunta: "¿Presencial, híbrido o desde casa?" },
  { id: "jornada", label: "Jornada", pregunta: "¿Cuánto tiempo quieres trabajar?" },
  { id: "nivel", label: "Experiencia", pregunta: "¿Cuánta experiencia piden?" },
];

const nombreProv = (p: string) => p.replace(/\s*\(.*?\)\s*/g, "").replace("Remoto desde RD", "Desde casa");

/** Las 32 provincias por región, más el trabajo desde casa. Van los slugs de sus páginas (/empleos/azua). */
const REGIONES: { nombre: string; slugs: string[] }[] = [
  { nombre: "Gran Santo Domingo", slugs: ["distrito-nacional", "santo-domingo"] },
  { nombre: "Cibao", slugs: ["santiago", "la-vega", "puerto-plata", "duarte", "monsenor-nouel", "samana", "dajabon", "hermanas-mirabal", "valverde", "espaillat", "santiago-rodriguez", "monte-cristi", "sanchez-ramirez", "maria-trinidad-sanchez"] },
  { nombre: "Este", slugs: ["la-altagracia", "la-romana", "san-pedro-de-macoris", "el-seibo", "monte-plata", "hato-mayor"] },
  { nombre: "Sur", slugs: ["san-cristobal", "azua", "peravia", "barahona", "san-jose-de-ocoa", "san-juan", "elias-pina", "bahoruco", "pedernales", "independencia"] },
  { nombre: "A distancia", slugs: ["remoto"] },
];
const porRegion = (grupos: Contado[]) => REGIONES.map((r) => {
  const l = grupos.filter((g) => g.slug && r.slugs.includes(g.slug)).sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre));
  return { nombre: r.nombre, grupos: l, total: l.reduce((n, g) => n + g.total, 0) };
});

function agrupar(jobs: Vacante[], lente: Lente): Grupo[] {
  if (lente === "area") return areas.map((a) => ({ key: a, nombre: a, slug: slug(a), jobs: jobs.filter((j) => j.area === a) }));
  if (lente === "puesto") return NIVELES_INFO.map((n) => ({ key: n.slug, nombre: n.seccion, slug: n.slug, jobs: jobs.filter((j) => nivelDe(j) === n.nivel) }));
  if (lente === "oportunidad") return colecciones.map((c) => ({ key: c.id, nombre: c.nombre, slug: c.slug, jobs: jobs.filter(c.enColeccion) }));
  if (lente === "nivel") return nivelesExperiencia.map((n) => ({ key: n, nombre: n, slug: n === "Sin experiencia" ? "sin-experiencia" : null, filtro: { experiencia: n }, jobs: jobs.filter((j) => j.experiencia === n) }));
  if (lente === "modalidad") return modalidades.map((m) => ({ key: m, nombre: m === "Campo" ? "En la calle o en campo" : m, slug: null, filtro: { modalidad: m }, jobs: jobs.filter((j) => j.modalidad === m) }));
  if (lente === "jornada") return tiposEmpleo.map((t) => ({ key: t, nombre: t, slug: null, filtro: { tipo: t }, jobs: jobs.filter((j) => j.tipo === t) }));
  // Todas las provincias, aunque hoy no tengan vacantes. Mismo conteo que su página /empleos/<provincia>.
  return landingsProvincia.map((l) => ({ key: l.slug, nombre: nombreProv(l.nombre), slug: l.slug, jobs: filtrarLanding(l, jobs) }));
}

/** Las áreas con más vacantes dentro de una provincia, con enlace a su página (/empleos/ventas-en-azua). */
const areasDe = (g: Grupo) => {
  const m = new Map<string, number>();
  for (const j of g.jobs) if (j.area && j.area !== "Otros") m.set(j.area, (m.get(j.area) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([nombre, total]) => ({ nombre, slug: `${slug(nombre)}-en-${g.slug}`, total }));
};

const semana = (ahora: number) => ahora - 7 * 864e5;
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

function resumen(g: Grupo, ahora: number) {
  const s = semana(ahora);
  const sueldos = g.jobs.filter((j) => j.salarioMin > 0).map((j) => (j.salarioMax ? (j.salarioMin + j.salarioMax) / 2 : j.salarioMin)).sort((a, b) => a - b);
  const mediana = sueldos.length >= 3 ? sueldos[Math.floor(sueldos.length / 2)] : null;
  return {
    nuevas: g.jobs.filter((j) => new Date(j.creado).getTime() >= s).length,
    conSalario: pct(sueldos.length, g.jobs.length),
    mediana,
    sinExp: pct(g.jobs.filter((j) => j.experiencia === "Sin experiencia").length, g.jobs.length),
    empresas: empresasActivas(g.jobs).slice(0, 4),
    recientes: [...g.jobs].sort((a, b) => b.creado.localeCompare(a.creado)).slice(0, 4).map(({ id, titulo, empresa, provincia }) => ({ id, titulo, empresa, provincia })),
  };
}

function contar(jobs: Vacante[], ahora: number) {
  const s = semana(ahora);
  const grupos = Object.fromEntries(LENTES.map((l) => [l.id, agrupar(jobs, l.id).map((g): Contado => ({ key: g.key, nombre: g.nombre, slug: g.slug, filtro: g.filtro, total: g.jobs.length, areas: l.id === "provincia" && g.slug !== "remoto" ? areasDe(g) : [], r: resumen(g, ahora) }))])) as Record<Lente, Contado[]>;
  return {
    grupos,
    totales: {
      vacantes: jobs.length,
      empresas: empresasActivas(jobs).length,
      nuevas: jobs.filter((j) => new Date(j.creado).getTime() >= s).length,
      salario: pct(jobs.filter((j) => j.salarioMin > 0).length, jobs.length),
    },
  };
}

/* ───────── Ranking ───────── */

/** Ranking con barras: cada nombre se lee completo, en computadora y en celular. */
function Ranking({ grupos, activo, onElegir }: { grupos: Contado[]; activo: string; onElegir: (k: string) => void }) {
  const visibles = grupos.filter((g) => g.total > 0).sort((a, b) => b.total - a.total);
  const total = visibles.reduce((a, g) => a + g.total, 0);
  const max = Math.max(1, ...visibles.map((g) => g.total));
  if (!visibles.length) return <p className="rounded-2xl bg-secondary/60 p-8 text-center text-sm text-muted-foreground">Cargando vacantes…</p>;
  return (
    <ol className="space-y-1.5">
      {visibles.map((g, i) => {
        const sel = g.key === activo;
        const nuevas = g.r.nuevas;
        const ancho = Math.max(3, (g.total / max) * 100);
        return (
          <li key={g.key} className="mosaico-tile" style={{ animationDelay: `${i * 30}ms` }}>
            <button
              type="button"
              onClick={() => onElegir(g.key)}
              aria-pressed={sel}
              aria-label={`${g.nombre}: ${g.total} vacantes`}
              className={cn(
                "group grid w-full grid-cols-[1.75rem_1fr_auto] items-center gap-x-3 gap-y-1.5 rounded-2xl border px-3 py-3 text-left transition-all sm:grid-cols-[1.75rem_minmax(9rem,13rem)_1fr_5.5rem] sm:px-4",
                sel ? "border-[#0a2f5c] bg-[#0a2f5c] text-white shadow-lg" : "border-transparent hover:border-border hover:bg-secondary/60",
              )}
            >
              <span className={cn("text-sm font-extrabold tabular-nums", sel ? "text-[#7fb2ff]" : i < 3 ? "text-primary" : "text-muted-foreground")}>{i + 1}</span>
              <span className="min-w-0">
                <span className="block truncate font-bold leading-tight">{g.nombre}</span>
                {nuevas > 0 && <span className={cn("block text-xs", sel ? "text-white/70" : "text-muted-foreground")}>+{nuevas} esta semana</span>}
              </span>
              <span aria-hidden="true" className={cn("col-span-2 col-start-2 row-start-2 h-2.5 overflow-hidden rounded-full sm:col-span-1 sm:col-start-3 sm:row-start-1", sel ? "bg-white/15" : "bg-secondary")}>
                <span className={cn("block h-full rounded-full transition-[width] duration-700", sel ? "bg-white" : i < 3 ? "bg-primary" : "bg-primary/45 group-hover:bg-primary/70")} style={{ width: `${ancho}%` }} />
              </span>
              <span className="col-start-3 row-start-1 text-right leading-none sm:col-start-4">
                <span className="block text-lg font-extrabold tabular-nums tracking-tight sm:text-xl">{g.total.toLocaleString("es-DO")}</span>
                <span className={cn("text-xs font-semibold tabular-nums", sel ? "text-white/65" : "text-muted-foreground")}>{pct(g.total, total)}%</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/* ───────── Provincias ───────── */

/** Las 32 provincias a la vista, agrupadas por región. Son enlaces a su página (Google los sigue); al tocarlos aquí se abre el resumen. */
function Provincias({ grupos, activo, onElegir }: { grupos: Contado[]; activo: string; onElegir: (k: string) => void }) {
  return (
    <div className="space-y-6">
      {porRegion(grupos).map((reg) => (
        <section key={reg.nombre} aria-label={reg.nombre}>
          <h3 className="flex items-baseline justify-between gap-3 border-b border-border pb-2">
            <span className="font-extrabold tracking-tight">{reg.nombre}</span>
            <span className="text-sm tabular-nums text-muted-foreground">{reg.total.toLocaleString("es-DO")} {reg.total === 1 ? "vacante" : "vacantes"}</span>
          </h3>
          <ul className="mt-2.5 grid grid-cols-2 gap-2 xl:grid-cols-3">
            {reg.grupos.map((g) => {
              const sel = g.key === activo;
              return (
                <li key={g.key}>
                  <Link
                    to="/empleos/$slug"
                    params={{ slug: g.slug! }}
                    preload={false}
                    onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onElegir(g.key); }}
                    aria-current={sel ? "true" : undefined}
                    aria-label={`${g.nombre}: ${g.total} ${g.total === 1 ? "vacante" : "vacantes"}`}
                    className={cn(
                      "flex min-h-14 w-full items-center justify-between gap-2 rounded-xl border px-3 sm:px-3.5 py-2 text-left transition-colors",
                      sel ? "border-[#0a2f5c] bg-[#0a2f5c] text-white" : "border-border hover:border-primary hover:bg-secondary/60",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block text-sm font-bold leading-tight">{g.nombre}</span>
                      {g.r.nuevas > 0 && <span className={cn("block text-xs", sel ? "text-white/70" : "text-muted-foreground")}>+{g.r.nuevas} esta semana</span>}
                    </span>
                    <span className={cn("text-lg font-extrabold tabular-nums tracking-tight", !sel && (g.total ? "text-primary" : "text-muted-foreground"))}>{g.total.toLocaleString("es-DO")}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** Lista de enlaces del índice. */
function Indice({ titulo, grupos }: { titulo: string; grupos: Contado[] }) {
  return (
    <div>
      <h3 className="border-b border-border pb-2 text-sm font-extrabold">{titulo}</h3>
      <ul className="mt-1">
        {grupos.map((x) => {
          const clase = "flex items-baseline justify-between gap-3 border-b border-dashed border-border py-2.5 text-sm hover:text-primary";
          const dentro = <><span className="font-semibold">{x.nombre}</span><span className="tabular-nums text-muted-foreground">{x.total.toLocaleString("es-DO")}</span></>;
          return <li key={x.key}>{x.slug ? <Link to="/empleos/$slug" params={{ slug: x.slug }} className={clase}>{dentro}</Link> : <Link to="/vacantes" search={x.filtro ?? {}} className={clase}>{dentro}</Link>}</li>;
        })}
      </ul>
    </div>
  );
}

/* ───────── Página ───────── */

function Explorar() {
  const { grupos: todos, totales } = Route.useLoaderData();
  const [lente, setLente] = useState<Lente>(Route.useSearch().ver ?? "provincia");
  const grupos = todos[lente];
  const mayor = useMemo(() => [...grupos].sort((a, b) => b.total - a.total)[0]?.key ?? "", [grupos]);
  const [elegido, setElegido] = useState<string | null>(null);
  const activo = grupos.find((g) => g.key === elegido) ? (elegido as string) : mayor;
  const g = grupos.find((x) => x.key === activo);
  const r = g?.r ?? null;

  const lenteInfo = LENTES.find((l) => l.id === lente)!;
  // En el celular el detalle queda debajo de la lista: al tocar una fila, la página baja hasta él.
  const detalle = useRef<HTMLElement>(null);
  const elegir = (k: string) => {
    setElegido(k);
    if (window.matchMedia("(max-width: 1023px)").matches) requestAnimationFrame(() => detalle.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }));
  };
  const cambiar = (l: Lente) => { setLente(l); setElegido(null); };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      {/* Portada */}
      <section className="relative overflow-hidden bg-[#0a2f5c] px-4 pb-24 pt-12 text-white sm:px-6 sm:pt-16">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:22px_22px]" />
        <div className="relative mx-auto max-w-6xl">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#7fb2ff]">Mapa del empleo</p>
          <h1 className="mt-2 max-w-3xl text-balance text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">Así se mueve el empleo en República Dominicana</h1>
          <p className="mt-3 max-w-2xl text-white/75 sm:text-lg">Todas las vacantes activas en Enlace, en las 32 provincias. Elige la tuya y mira quién contrata, cuánto pagan y qué salió esta semana.</p>
          <dl className="mt-9 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-4">
            {[
              [totales.vacantes.toLocaleString("es-DO"), "vacantes activas"],
              [totales.empresas.toLocaleString("es-DO"), "empresas contratando"],
              [`+${totales.nuevas.toLocaleString("es-DO")}`, "nuevas esta semana"],
              [`${totales.salario}%`, "con salario visible"],
            ].map(([n, t]) => (
              <div key={t} className="bg-[#0a2f5c] px-5 py-4">
                <dt className="sr-only">{t}</dt>
                <dd className="text-3xl font-extrabold tabular-nums tracking-tight sm:text-4xl">{n}</dd>
                <dd className="mt-0.5 text-sm text-white/65">{t}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Mosaico + detalle */}
      <section className="relative -mt-14 px-4 sm:px-6" aria-labelledby="mosaico-titulo">
        <div className="mx-auto max-w-6xl rounded-[28px] border border-border bg-surface p-4 shadow-xl sm:p-6">
          <div className="flex flex-col gap-4">
            <h2 id="mosaico-titulo" className="text-xl font-extrabold tracking-tight sm:text-2xl">{lenteInfo.pregunta}</h2>
            <div role="tablist" aria-label="Clasificar por" className="flex flex-wrap gap-1.5 text-sm font-bold">
              {LENTES.map((l) => (
                <button key={l.id} type="button" role="tab" aria-selected={lente === l.id} onClick={() => cambiar(l.id)} className={cn("min-h-10 rounded-full px-3.5 py-2 transition-colors", lente === l.id ? "bg-primary text-white" : "bg-secondary text-foreground/75 hover:text-foreground")}>
                  {l.label}
                </button>
              ))}
            </div>
          </div>
          {lente === "oportunidad" && <p className="mt-2 text-xs text-muted-foreground">Una misma vacante puede estar en varios tipos (por ejemplo, sin experiencia y con salario visible).</p>}

          <div className="mt-5 grid gap-5 lg:grid-cols-12">
            <div key={lente} className="min-w-0 lg:col-span-8">
              <p className="mb-3 text-sm text-muted-foreground">{lente === "provincia" ? "Toca tu provincia para ver quién contrata y lo más reciente." : "Toca una fila para ver quién contrata y lo más reciente."}</p>
              {lente === "provincia" ? <Provincias grupos={grupos} activo={activo} onElegir={elegir} /> : <Ranking grupos={grupos} activo={activo} onElegir={elegir} />}
            </div>

            {/* Detalle del bloque elegido */}
            <aside ref={detalle} className="min-w-0 scroll-mt-20 lg:col-span-4" aria-live="polite">
              {g && r && (
                <div key={g.key} className="flex flex-col rounded-3xl border border-border p-5 lg:sticky lg:top-24 [animation:entra-arriba_.35s_ease-out]">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{lenteInfo.label}</p>
                  <h3 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight">{g.nombre}</h3>
                  <p className="mt-1 text-sm text-muted-foreground"><b className="text-foreground">{g.total}</b> {g.total === 1 ? "vacante" : "vacantes"}{r.nuevas > 0 && <> · <b className="text-[#1d6ff2]">+{r.nuevas}</b> esta semana</>}</p>

                  {g.total > 0 ? (
                    <>
                      <dl className="mt-5 grid grid-cols-3 divide-x divide-border rounded-2xl bg-secondary/60 py-3 text-center">
                        <div className="px-2"><dd className="text-lg font-extrabold tabular-nums">{r.conSalario}%</dd><dt className="text-[11px] leading-tight text-muted-foreground">con salario</dt></div>
                        <div className="px-2"><dd className="text-lg font-extrabold tabular-nums">{r.sinExp}%</dd><dt className="text-[11px] leading-tight text-muted-foreground">sin experiencia</dt></div>
                        <div className="px-2"><dd className="text-lg font-extrabold tabular-nums">{r.mediana ? `$${Math.round(r.mediana / 1000)}k` : "—"}</dd><dt className="text-[11px] leading-tight text-muted-foreground">sueldo típico</dt></div>
                      </dl>

                      {r.empresas.length > 0 && (
                        <div className="mt-5">
                          <p className="text-sm font-bold">Quién contrata</p>
                          <ul className="mt-2 space-y-1.5 text-sm">
                            {r.empresas.map((e) => (
                              <li key={e.slug}><Link to="/empresa/$id" params={{ id: e.slug }} className="flex justify-between gap-3 hover:text-primary"><span className="truncate">{e.nombre}</span><span className="tabular-nums text-muted-foreground">{e.total}</span></Link></li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {g.areas.length > 0 && (
                        <div className="mt-5">
                          <p className="text-sm font-bold">Por área en {g.nombre}</p>
                          <ul className="mt-2 flex flex-wrap gap-1.5">
                            {g.areas.map((a) => (
                              <li key={a.slug}><Link to="/empleos/$slug" params={{ slug: a.slug }} className="inline-flex gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary hover:text-primary">{a.nombre} <span className="tabular-nums text-muted-foreground">{a.total}</span></Link></li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="mt-5">
                        <p className="text-sm font-bold">Lo más reciente</p>
                        <ul className="mt-2 divide-y divide-border">
                          {r.recientes.map((j) => (
                            <li key={j.id}>
                              <Link to="/vacantes/$id" params={{ id: j.id }} className="group flex items-start justify-between gap-2 py-2">
                                <span className="min-w-0">
                                  <span className="block truncate text-sm font-semibold group-hover:text-primary">{j.titulo}</span>
                                  <span className="block truncate text-xs text-muted-foreground">{j.empresa} · {nombreProv(j.provincia)}</span>
                                </span>
                                <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  ) : (
                    <p className="mt-4 text-sm text-muted-foreground">Ahora mismo no hay vacantes aquí. Activa una alerta en su página y te avisamos.</p>
                  )}

                  <div className="mt-auto pt-5">
                    {g.slug ? (
                      <Link to="/empleos/$slug" params={{ slug: g.slug }} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary font-bold text-white transition-transform hover:-translate-y-0.5">Ver {g.total > 1 ? `las ${g.total.toLocaleString("es-DO")} vacantes` : g.total === 1 ? "la vacante" : "la página"} <ArrowRight className="size-4" aria-hidden="true" /></Link>
                    ) : (
                      <Link to="/vacantes" search={g.filtro ?? {}} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary font-bold text-white">Ver y filtrar vacantes <ArrowRight className="size-4" aria-hidden="true" /></Link>
                    )}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      </section>

      {/* Índice completo, sobrio */}
      <section className="px-4 py-14 sm:px-6" aria-labelledby="indice-titulo">
        <div className="mx-auto max-w-6xl">
          <h2 id="indice-titulo" className="text-xl font-extrabold tracking-tight sm:text-2xl">Otras formas de buscar</h2>
          <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-8 sm:gap-x-10 lg:grid-cols-4">
            {([["area"], ["puesto"], ["oportunidad"], ["modalidad", "jornada", "nivel"]] as Lente[][]).map((col) => (
              <div key={col[0]} className="space-y-8">
                {col.map((l) => <Indice key={l} titulo={LENTES.find((x) => x.id === l)!.label} grupos={todos[l].filter((x) => x.total > 0 || x.slug).sort((a, b) => b.total - a.total)} />)}
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
