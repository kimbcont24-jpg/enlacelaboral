import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Calculator, ChevronDown, Info, MapPin, Radar, Search, Share2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { BarraRango, Comparador, Contador } from "@/components/salarios/Piezas";
import { EsperanCandidatos } from "@/components/salarios/EsperanCandidatos";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { areas, nivelesExperiencia, provincias } from "@/lib/data";
import {
  FUENTES_RADAR, MINIMOS, MIN_CALCULO, MIN_RANGO, MIN_RANKING, TEXTO_NIVEL,
  agrupar, confiable, filtrar, pesos, por, resumir, tramos, useObservaciones,
  type FilaPor, type Filtro, type Observacion,
} from "@/lib/radar-salarial";
import { SITIO } from "@/lib/vacantes";
import { Anuncio } from "@/components/site/Anuncio";

type Search = { q?: string; area?: string; provincia?: string; experiencia?: string; todas?: boolean };
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 80) : undefined);

export const Route = createFileRoute("/salarios")({
  validateSearch: (s: Record<string, unknown>): Search => ({ q: str(s["q"]), area: str(s["area"]), provincia: str(s["provincia"]), experiencia: str(s["experiencia"]), todas: s["todas"] === true || s["todas"] === "1" ? true : undefined }),
  head: () => ({
    meta: [
      { title: "Salarios en República Dominicana por puesto y área | Enlace Laboral" },
      { name: "description", content: "¿Cuánto gana un auxiliar de contabilidad o un analista de recursos humanos en República Dominicana? Salarios publicados en vacantes reales, por puesto, área y provincia, con la cantidad de vacantes detrás de cada cifra." },
      { property: "og:title", content: "Radar salarial dominicano · Enlace Laboral" },
      { property: "og:description", content: "Lo que ofrecen las vacantes publicadas, por puesto, área y provincia." },
    ],
    links: [{ rel: "canonical", href: `${SITIO}/salarios` }],
  }),
  component: RadarSalarial,
});

const EJEMPLOS = ["Auxiliar de contabilidad", "Cajero", "Chofer", "Servicio al cliente"];
const selectCls = "h-12 w-full rounded-xl border border-input bg-surface px-3 text-sm font-semibold text-foreground outline-none focus:border-[#1d6ff2] focus:ring-2 focus:ring-[#1d6ff2]/25";

function RadarSalarial() {
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/salarios" });
  const { obs, total, conSalario, cargando, error } = useObservaciones();
  const [miSalario, setMiSalario] = useState(0);
  const [texto, setTexto] = useState(s.q ?? "");

  // La búsqueda queda en el enlace (para compartirla), sin llenar el historial.
  useEffect(() => {
    const t = setTimeout(() => {
      if ((s.q ?? "") !== texto.trim()) void navigate({ search: (p) => ({ ...p, q: texto.trim() || undefined }), replace: true, resetScroll: false });
    }, 400);
    return () => clearTimeout(t);
  }, [texto]); // eslint-disable-line react-hooks/exhaustive-deps

  const poner = (cambio: Partial<Search>) => void navigate({ search: (p) => ({ ...p, ...cambio }), replace: true, resetScroll: false });
  const buscar = (q: string) => { setTexto(q); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const q = texto.trim() || undefined;
  const filtro: Filtro = { area: s.area, provincia: s.provincia, experiencia: s.experiencia, todas: s.todas };
  const base = useMemo(() => filtrar(obs, filtro), [obs, s.area, s.provincia, s.experiencia, s.todas]); // eslint-disable-line react-hooks/exhaustive-deps
  const encontradas = useMemo(() => (q ? filtrar(base, { q, todas: true }) : []), [base, q]);
  const hayFiltros = !!(s.area || s.provincia || s.experiencia);
  const general = useMemo(() => resumir(base), [base]);
  const puestos = useMemo(() => agrupar(base).filter((g) => confiable(g.obs, MIN_RANKING, 3, 0.67)).sort((a, b) => b.resumen.mediana - a.resumen.mediana).slice(0, 8), [base]);
  const filasArea = useMemo(() => por("area", base).filter((f) => f.nombre !== "Otros"), [base]);
  const filasProv = useMemo(() => por("provincia", base).filter((f) => f.confiable).sort((a, b) => b.resumen.mediana - a.resumen.mediana), [base]);
  const abiertas = useMemo(() => base.filter((o) => o.abierta).sort((a, b) => b.valor - a.valor).slice(0, 6), [base]);

  const porBusqueda = !!q && encontradas.length >= MIN_RANGO;
  const etiquetaComp = porBusqueda ? `vacantes de “${q}”` : hayFiltros ? "vacantes con tus filtros" : "vacantes publicadas";
  const primera = obs.reduce((m, o) => (!m || o.fecha < m ? o.fecha : m), "");
  const desde = primera ? new Date(primera).toLocaleDateString("es-DO", { month: "long", year: "numeric" }) : "";
  const verResultado = !!q && !cargando && !error;
  const filtrosTxt = [s.area, s.provincia, s.experiencia].filter(Boolean).join(", ");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      <section className="relative overflow-hidden bg-[#0a2f5c] text-white">
        <RadarFondo />
        <div className="relative mx-auto max-w-5xl px-6 pb-24 pt-12 md:pb-28 md:pt-16">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-bold text-[#ffd84d]"><Radar className="size-4" aria-hidden="true" /> Radar salarial dominicano</p>
          <h1 className="mt-4 max-w-3xl text-balance text-4xl font-extrabold tracking-tight md:text-6xl">¿Cuánto se ofrece por <span className="text-[#ffd84d]">tu puesto?</span></h1>
          <p className="mt-4 max-w-2xl text-lg text-white/85">Busca un puesto y mira los sueldos que publican las vacantes en República Dominicana.</p>
          <label className="mt-7 flex h-16 items-center gap-3 rounded-2xl bg-white px-4 text-[#14213a] focus-within:ring-4 focus-within:ring-[#ffd84d]">
            <Search className="size-5 shrink-0 text-[#1d6ff2]" aria-hidden="true" />
            <span className="sr-only">Puesto</span>
            <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribe un puesto" className="h-full w-full min-w-0 bg-transparent text-lg outline-none placeholder:text-[#556275]" autoComplete="off" enterKeyHint="search" />
            {texto && <button type="button" onClick={() => setTexto("")} aria-label="Borrar búsqueda" className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-[#eef1f5]"><X className="size-4" /></button>}
          </label>
          <div className="mt-3 flex flex-wrap gap-2">
            {EJEMPLOS.map((c) => <button key={c} type="button" onClick={() => setTexto(c)} className="min-h-9 rounded-full bg-white/10 px-3.5 text-sm font-semibold ring-1 ring-white/25 transition-colors hover:bg-white/20">{c}</button>)}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-5xl space-y-14 px-6 pb-14 md:space-y-20">
        {verResultado && <div className="relative z-10 -mt-14"><Resultado consulta={q} obs={encontradas} hayFiltros={hayFiltros} /></div>}

        <section aria-label="Resumen y filtros" className={`relative z-10 ${verResultado ? "" : "-mt-14"} rounded-3xl border border-border bg-surface p-5 shadow-[var(--shadow-soft)] md:p-7`}>
          {verResultado && <h2 className="mb-5 text-xl font-extrabold md:text-2xl">Todos los puestos{hayFiltros ? " con tus filtros" : ""}</h2>}
          <dl className="grid gap-5 sm:grid-cols-3 sm:divide-x sm:divide-border">
            <Cifra t="Sueldo típico" nota="La mitad ofrece menos y la mitad más">{cargando ? "…" : general ? <Contador valor={general.mediana} formato={pesos} /> : "Sin datos"}</Cifra>
            <Cifra t="La mitad ofrece entre" nota="Una cuarta parte paga menos y otra cuarta parte paga más">{cargando ? "…" : general && general.n >= MIN_RANGO ? `${miles(general.p25)} a ${miles(general.p75)}` : "Pocos datos"}</Cifra>
            <Cifra t="Sueldos analizados" nota={desde ? `Vacantes publicadas desde ${desde}` : ""}>{cargando ? "…" : <Contador valor={base.length} />}</Cifra>
          </dl>
          <div className="mt-6 grid gap-2 border-t border-border pt-5 sm:grid-cols-3">
            <select aria-label="Área" value={s.area ?? ""} onChange={(e) => poner({ area: e.target.value || undefined })} className={selectCls}>
              <option value="">Todas las áreas</option>
              {areas.map((a) => <option key={a}>{a}</option>)}
            </select>
            <select aria-label="Provincia" value={s.provincia ?? ""} onChange={(e) => poner({ provincia: e.target.value || undefined })} className={selectCls}>
              <option value="">Todo el país</option>
              {provincias.slice(1).map((p) => <option key={p}>{p}</option>)}
            </select>
            <select aria-label="Experiencia" value={s.experiencia ?? ""} onChange={(e) => poner({ experiencia: e.target.value || undefined })} className={selectCls}>
              <option value="">Cualquier experiencia</option>
              {nivelesExperiencia.map((n) => <option key={n}>{n}</option>)}
            </select>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <label className="inline-flex min-h-9 cursor-pointer items-center gap-2 text-muted-foreground">
              <input type="checkbox" checked={!!s.todas} onChange={(e) => poner({ todas: e.target.checked || undefined })} className="size-4 accent-[#1d6ff2]" />
              Incluir medio tiempo y pasantías
            </label>
            {hayFiltros && <button type="button" onClick={() => poner({ area: undefined, provincia: undefined, experiencia: undefined })} className="inline-flex min-h-9 items-center gap-1.5 font-bold text-[#1557c4] hover:underline"><X className="size-4" aria-hidden="true" /> Quitar filtros: {filtrosTxt}</button>}
          </div>
        </section>

        {error && <p className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">No pudimos cargar los sueldos ahora mismo. Intenta de nuevo en unos minutos.</p>}
        {cargando && <div role="status" className="h-64 animate-pulse rounded-3xl bg-muted" aria-label="Cargando" />}

        {!cargando && !error && (
          <>
            {base.length >= MIN_RANGO ? (
              <div className="grid gap-6 lg:grid-cols-2">
                <Tramos obs={base} />
                <Experiencia obs={base} />
              </div>
            ) : (
              <p className="rounded-3xl border border-dashed border-border bg-surface p-8 text-center text-muted-foreground">Hay {base.length} {base.length === 1 ? "sueldo publicado" : "sueldos publicados"} con estos filtros. Con {MIN_RANGO} o más te mostramos los gráficos.</p>
            )}

            {!s.area && <Areas filas={filasArea} onArea={(area) => { poner({ area }); window.scrollTo({ top: 0, behavior: "smooth" }); }} />}

            {(puestos.length > 0 || filasProv.length > 1) && (
              <div className={`grid gap-10 ${puestos.length > 0 && filasProv.length > 1 ? "lg:grid-cols-2" : ""}`}>
                {puestos.length > 0 && (
                  <section aria-labelledby="puestos">
                    <Encabezado id="puestos" titulo="Puestos que más se repiten" texto="Sueldo típico. Toca uno para ver el detalle." />
                    <ul className="mt-5 divide-y divide-border rounded-3xl border border-border bg-surface px-5">
                      {puestos.map((g) => (
                        <li key={g.clave}><button type="button" onClick={() => buscar(g.nombre)} className="group flex w-full items-center justify-between gap-4 py-3.5 text-left">
                          <span><span className="block font-bold group-hover:text-[#1557c4] group-hover:underline">{g.nombre}</span><span className="text-sm text-muted-foreground">{g.resumen.n} vacantes</span></span>
                          <span className="font-extrabold tabular-nums">{pesos(g.resumen.mediana)}</span>
                        </button></li>
                      ))}
                    </ul>
                  </section>
                )}
                {filasProv.length > 1 && (
                  <section aria-labelledby="provincias">
                    <Encabezado id="provincias" titulo="Según la provincia" texto="Sueldo típico donde ya hay datos suficientes." />
                    <ul className="mt-5 divide-y divide-border rounded-3xl border border-border bg-surface px-5">
                      {filasProv.map((f) => (
                        <li key={f.nombre} className="flex items-center justify-between gap-4 py-3.5">
                          <span className="flex items-center gap-3"><MapPin className="size-5 shrink-0 text-[#1d6ff2]" aria-hidden="true" /><span><span className="block font-bold">{f.nombre}</span><span className="text-sm text-muted-foreground">{f.resumen.n} vacantes</span></span></span>
                          <span className="font-extrabold tabular-nums">{pesos(f.resumen.mediana)}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            )}

            <section aria-labelledby="compara">
              <Comparador salario={miSalario} onSalario={setMiSalario} comparables={porBusqueda ? encontradas : base} etiqueta={etiquetaComp} />
            </section>

            {abiertas.length >= 3 && !q && (
              <section aria-labelledby="abiertas">
                <Encabezado id="abiertas" titulo="Vacantes abiertas con los sueldos más altos" texto={hayFiltros ? "Con los filtros que elegiste." : "Puedes aplicar hoy mismo."} />
                <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{abiertas.map((o) => <TarjetaVacante key={o.id} o={o} />)}</ul>
              </section>
            )}
          </>
        )}

        <EsperanCandidatos />

        <Referencias total={total} conSalario={conSalario} desde={desde} />

        <section className="rounded-3xl bg-[#ffd84d] p-7 text-[#0a2f5c] md:flex md:items-center md:justify-between md:gap-8 md:p-10">
          <div>
            <h2 className="text-2xl font-extrabold md:text-3xl">¿Tu empresa está contratando?</h2>
            <p className="mt-2 max-w-xl">Publicar es gratis. Si incluyes el sueldo, la persona sabe desde el principio si la oferta le conviene.</p>
          </div>
          <Link to="/empresas" className="mt-5 inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#0a2f5c] px-5 py-3.5 font-extrabold text-white transition-colors hover:bg-[#123f78] md:mt-0">Publicar una vacante <ArrowRight className="size-4" aria-hidden="true" /></Link>
        </section>
      </main>
      <Anuncio className="px-4 pb-10" />
      <Footer />
    </div>
  );
}

const miles = (n: number) => Math.round(n).toLocaleString("en-US");

function Cifra({ t, nota, children }: { t: string; nota: string; children: React.ReactNode }) {
  return (
    <div className="sm:px-5 sm:first:pl-0">
      <dt className="text-sm font-bold text-muted-foreground">{t}</dt>
      <dd className="mt-1 text-2xl font-extrabold tracking-tight tabular-nums md:text-[1.75rem]">{children}</dd>
      <dd className="mt-1 text-sm text-muted-foreground">{nota}</dd>
    </div>
  );
}

// ---------- Gráficos ----------

function Tramos({ obs }: { obs: Observacion[] }) {
  const ts = tramos(obs);
  const mayor = Math.max(...ts.map((t) => t.n));
  const top = ts.find((t) => t.n === mayor)!;
  return (
    <section aria-labelledby="tramos" className="rounded-3xl border border-border bg-surface p-6 md:p-7">
      <h2 id="tramos" className="text-xl font-extrabold md:text-2xl">En qué rango están los sueldos</h2>
      <p className="mt-1 text-muted-foreground">El más frecuente: <b className="text-foreground">RD${top.t.charAt(0).toLowerCase() + top.t.slice(1)}</b>.</p>
      <ul className="mt-6 space-y-3">
        {ts.map((t) => (
          <li key={t.t} className="grid grid-cols-[8.5rem_1fr_2.5rem] items-center gap-3 text-sm">
            <span className="tabular-nums">{t.t}</span>
            <span className="h-6 rounded-md bg-muted" aria-hidden="true"><span className={`block h-6 rounded-md ${t === top ? "bg-[#ffc61a]" : "bg-[#1d6ff2]"}`} style={{ width: `${(t.n / mayor) * 100}%` }} /></span>
            <span className="text-right font-bold tabular-nums">{t.n}</span>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-sm text-muted-foreground">Cantidad de vacantes en cada rango, en pesos al mes.</p>
    </section>
  );
}

const PELDANOS = [{ k: "Sin experiencia", t: "Sin experiencia" }, { k: "1-3 años", t: "1 a 3 años" }, { k: "3+ años", t: "Más de 3 años" }];

function Experiencia({ obs }: { obs: Observacion[] }) {
  const filas = por("experiencia", obs);
  const ps = PELDANOS.map((p) => ({ ...p, r: filas.find((f) => f.nombre === p.k && f.resumen.n >= MIN_RANGO)?.resumen }));
  const con = ps.filter((p) => p.r);
  const techo = Math.max(1, ...con.map((p) => p.r!.mediana));
  return (
    <section aria-labelledby="experiencia" className="flex flex-col rounded-3xl border border-border bg-surface p-6 md:p-7">
      <h2 id="experiencia" className="text-xl font-extrabold md:text-2xl">Según la experiencia que piden</h2>
      <p className="mt-1 text-muted-foreground">Sueldo típico en cada nivel.</p>
      {con.length < 2 ? <p className="my-auto py-10 text-center text-muted-foreground">Todavía hay pocas vacantes para comparar niveles con estos filtros.</p> : (
        <ol className="mt-6 grid min-h-64 flex-1 grid-cols-3 items-end gap-3">
          {ps.map((p, i) => (
            <li key={p.k} className="flex h-full flex-col justify-end text-center">
              <span className="text-base font-extrabold tabular-nums sm:text-lg">{p.r ? pesos(p.r.mediana) : "Pocos datos"}</span>
              <span className={`mt-2 block rounded-t-xl ${["bg-[#b9d5ff]", "bg-[#1d6ff2]", "bg-[#0a2f5c]"][i]}`} style={{ height: p.r ? `${(p.r.mediana / techo) * 11}rem` : "0.25rem" }} aria-hidden="true" />
              <span className="mt-2 min-h-9 text-sm font-bold leading-tight sm:min-h-0">{p.t}</span>
              <span className="min-h-4 text-xs text-muted-foreground">{p.r ? `${p.r.n} vacantes` : ""}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-5 text-sm text-muted-foreground">Solo cuenta las vacantes que dicen cuánta experiencia piden.</p>
    </section>
  );
}

function Areas({ filas, onArea }: { filas: FilaPor[]; onArea: (a: string) => void }) {
  const [orden, setOrden] = useState<"sueldo" | "vacantes">("sueldo");
  const buenas = filas.filter((f) => f.confiable).sort((a, b) => (orden === "sueldo" ? b.resumen.mediana - a.resumen.mediana : b.resumen.n - a.resumen.n));
  const pocas = filas.filter((f) => !f.confiable);
  if (!buenas.length) return null;
  const techo = Math.max(...buenas.map((f) => f.resumen.p75)) * 1.04;
  return (
    <section aria-labelledby="areas">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Encabezado id="areas" titulo="Sueldos por área" texto="Toca un área para ver solo sus datos." />
        <div className="flex rounded-xl border border-border bg-surface p-1 text-sm font-bold" role="group" aria-label="Ordenar">
          {([["sueldo", "Mejor sueldo"], ["vacantes", "Más vacantes"]] as const).map(([k, t]) => <button key={k} type="button" aria-pressed={orden === k} onClick={() => setOrden(k)} className={`min-h-9 rounded-lg px-3 ${orden === k ? "bg-[#0a2f5c] text-white" : "text-muted-foreground hover:text-foreground"}`}>{t}</button>)}
        </div>
      </div>
      <ul className="mt-5 divide-y divide-border rounded-3xl border border-border bg-surface px-5 md:px-7">
        {buenas.map(({ nombre, resumen: r }) => (
          <li key={nombre}>
            <button type="button" onClick={() => onArea(nombre)} className="group grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 py-4 text-left md:grid-cols-[15rem_1fr_7rem]">
              <span><span className="block font-bold leading-tight group-hover:text-[#1557c4] group-hover:underline">{nombre}</span><span className="text-sm text-muted-foreground">{r.n} vacantes</span></span>
              <span className="text-right text-lg font-extrabold tabular-nums md:order-last">{pesos(r.mediana)}</span>
              <span className="col-span-2 md:col-span-1">
                <BarraRango desde={r.p25} hasta={r.p75} medio={r.mediana} techo={techo} />
                <span className="mt-2 block text-sm tabular-nums text-muted-foreground">De {miles(r.p25)} a {miles(r.p75)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-2"><span className="h-2.5 w-7 rounded-full bg-[#8ebcff]" aria-hidden="true" /> Donde cae la mitad de las vacantes</span>
        <span className="inline-flex items-center gap-2"><span className="h-4 w-1.5 rounded-full bg-[#ffc61a]" aria-hidden="true" /> Sueldo típico</span>
      </p>
      {pocas.length > 0 && <p className="mt-2 text-sm text-muted-foreground">Todavía con pocos datos: {pocas.map((f) => f.nombre).join(", ")}.</p>}
    </section>
  );
}

function TarjetaVacante({ o }: { o: Observacion }) {
  return (
    <li>
      <Link to="/vacantes/$id" params={{ id: o.id }} className="group flex h-full flex-col rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-[#1d6ff2]">
        <span className="font-bold leading-snug group-hover:text-[#1557c4]">{o.titulo}</span>
        <span className="mt-1 text-sm text-muted-foreground">{o.provincia}</span>
        <span className="mt-auto flex items-center justify-between gap-2 pt-4 text-lg font-extrabold tabular-nums text-success">{o.salarioMax ? `${pesos(o.salarioMin)} a ${miles(o.salarioMax)}` : pesos(o.salarioMin)} <ArrowRight className="size-4 shrink-0 text-[#1d6ff2]" aria-hidden="true" /></span>
      </Link>
    </li>
  );
}

// ---------- Resultado de una búsqueda ----------

function Resultado({ consulta, obs, hayFiltros }: { consulta: string; obs: Observacion[]; hayFiltros: boolean }) {
  const r = resumir(obs);
  const nombres = useMemo(() => agrupar(obs).sort((a, b) => b.resumen.n - a.resumen.n), [obs]);
  const titulo = consulta.charAt(0).toUpperCase() + consulta.slice(1);

  if (!r) {
    return (
      <section className="rounded-3xl border border-dashed border-border bg-surface p-8 text-center" aria-live="polite">
        <p className="text-lg font-bold">Todavía no hay vacantes con sueldo para “{consulta}”{hayFiltros ? " con estos filtros" : ""}.</p>
        <p className="mt-2 text-muted-foreground">Prueba con otra forma de decirlo (por ejemplo “contable” en vez de “contabilidad”) o quita algún filtro.</p>
        <Link to="/vacantes" search={{ q: consulta }} className="mt-4 inline-flex items-center gap-1.5 font-bold text-primary hover:underline">Ver vacantes de {consulta} <ArrowRight className="size-4" /></Link>
      </section>
    );
  }

  const nivel = TEXTO_NIVEL[r.nivel];
  const conRango = r.n >= MIN_RANGO;
  const compartir = () => {
    const linea = r.n >= MIN_CALCULO ? `${titulo}: sueldo típico publicado ${pesos(r.mediana)} (${r.n} vacantes).` : `${titulo}: mira los sueldos publicados.`;
    const url = typeof window !== "undefined" ? window.location.href : `${SITIO}/salarios`;
    const msg = `${linea}\nRadar salarial de Enlace Laboral:\n${url}`;
    if (navigator.share) { void navigator.share({ text: msg }).catch(() => undefined); return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
  };

  return (
    <section className="rounded-3xl border border-border bg-surface p-6 md:p-8" aria-live="polite" aria-label={`Salarios de ${consulta}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-muted-foreground">Sueldos publicados para</p>
          <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">{titulo}</h2>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${nivel.tono}`} title={nivel.d}>{nivel.t} · {r.n} {r.n === 1 ? "vacante" : "vacantes"}</span>
      </div>

      {r.n >= MIN_CALCULO ? (
        <>
          <p className="mt-5 text-4xl font-extrabold tracking-tight tabular-nums md:text-5xl">{pesos(r.mediana)}</p>
          <p className="mt-1 text-muted-foreground">sueldo típico al mes, antes de descuentos</p>
          <div className="mt-7 max-w-2xl">
            <BarraRango desde={conRango ? r.p25 : r.min} hasta={conRango ? r.p75 : r.max} medio={r.mediana} techo={r.max * 1.05} alta />
            <p className="mt-3 text-sm">{conRango ? <>La mitad de las vacantes ofrece entre <b>{pesos(r.p25)}</b> y <b>{pesos(r.p75)}</b>.</> : <>Van desde <b>{pesos(r.min)}</b> hasta <b>{pesos(r.max)}</b>.</>}</p>
          </div>
          <p className={`mt-5 flex items-start gap-2 rounded-xl px-3 py-2 text-sm ${nivel.tono}`}><Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> {nivel.d}</p>
        </>
      ) : <p className="mt-4 max-w-2xl text-muted-foreground">{nivel.d}</p>}

      {(r.n < MIN_CALCULO ? obs : obs.filter((o) => o.abierta).slice(0, 6)).length > 0 && (
        <>
          <h3 className="mt-7 font-extrabold">{r.n < MIN_CALCULO ? "Lo que se ha publicado" : "Abiertas ahora mismo"}</h3>
          <ul className="mt-3 divide-y divide-border rounded-2xl border border-border">
            {(r.n < MIN_CALCULO ? obs : obs.filter((o) => o.abierta).slice(0, 6)).map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
                <span>{o.abierta ? <Link to="/vacantes/$id" params={{ id: o.id }} className="font-semibold text-[#1557c4] hover:underline">{o.titulo}</Link> : <span className="font-semibold">{o.titulo} <span className="font-normal text-muted-foreground">(ya cerró)</span></span>} <span className="block text-sm text-muted-foreground">{o.provincia}</span></span>
                <span className="font-bold tabular-nums">{o.salarioMax ? `${pesos(o.salarioMin)} a ${miles(o.salarioMax)}` : pesos(o.salarioMin)}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      {nombres.length > 1 && (
        <p className="mt-5 text-sm text-muted-foreground">Incluye: {nombres.slice(0, 6).map((g) => `${g.nombre} (${g.resumen.n})`).join(", ")}{nombres.length > 6 ? "…" : ""}</p>
      )}

      <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
        <Link to="/vacantes" search={{ q: consulta }} className="inline-flex items-center gap-1.5 text-primary hover:underline">Ver vacantes abiertas <ArrowRight className="size-4" /></Link>
        {r.n >= MIN_CALCULO && <Link to="/herramientas/salario-neto" search={{ bruto: r.mediana }} className="inline-flex items-center gap-1.5 text-primary hover:underline"><Calculator className="size-4" /> ¿Cuánto te llega de {pesos(r.mediana)}?</Link>}
        <button type="button" onClick={compartir} className="inline-flex items-center gap-1.5 text-primary hover:underline"><Share2 className="size-4" /> Compartir</button>
      </div>
    </section>
  );
}

// ---------- Salario mínimo y metodología ----------

function Referencias({ total, conSalario, desde }: { total: number; conSalario: number; desde: string }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
      <section aria-labelledby="minimos" className="rounded-3xl border border-border bg-surface p-6 md:p-7">
        <h2 id="minimos" className="text-xl font-extrabold md:text-2xl">Salario mínimo 2026</h2>
        <p className="mt-1 text-muted-foreground">Sector privado, según el tamaño de la empresa.</p>
        <dl className="mt-4 divide-y divide-border">
          {[...MINIMOS].reverse().map((m) => <div key={m.t} className="flex justify-between gap-4 py-3"><dt>{m.t}</dt><dd className="font-extrabold tabular-nums">RD${m.v.toLocaleString("en-US", { minimumFractionDigits: 2 })}</dd></div>)}
        </dl>
        <p className="mt-3 text-sm text-muted-foreground">Zonas francas, hoteles, construcción y otros sectores tienen tarifas propias. {FUENTES_RADAR.map((f) => <a key={f.url} href={f.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#1557c4] underline">{f.nombre}</a>)}</p>
      </section>

      <section aria-labelledby="metodo" className="rounded-3xl border border-border bg-surface p-6 md:p-7">
        <h2 id="metodo" className="text-xl font-extrabold md:text-2xl">De dónde salen estos datos</h2>
        <p className="mt-1 text-muted-foreground">De las vacantes que pasan por Enlace Laboral y dicen el sueldo. Son una referencia, no una encuesta de todo el país.{total > 0 && ` Desde ${desde}, ${miles(conSalario)} de ${miles(total)} vacantes lo publicaron.`}</p>
        <div className="mt-4 divide-y divide-border border-t border-border">
          <Pregunta t="¿Qué es el sueldo típico?">Es el del medio: la mitad de las vacantes ofrece menos y la otra mitad más. Se usa en lugar del promedio porque un solo sueldo muy alto no lo mueve.</Pregunta>
          <Pregunta t="¿Es antes o después de descuentos?">Antes. Es el sueldo mensual que publica la vacante, sin AFP, SFS ni impuestos, y sin comisiones o bonos aparte.</Pregunta>
          <Pregunta t="¿Cuándo muestran una cifra?">Por área y provincia, con {MIN_RANGO} vacantes o más de al menos 5 empresas. En la búsqueda por puesto damos una cifra desde {MIN_CALCULO} vacantes y te avisamos si son pocas.</Pregunta>
          <Pregunta t="¿Y si la vacante da un rango?">Usamos el punto medio. Una misma vacante publicada dos veces cuenta una sola vez.</Pregunta>
        </div>
      </section>
    </div>
  );
}

function Pregunta({ t, children }: { t: string; children: React.ReactNode }) {
  return (
    <details className="group py-1">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden">{t}<ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
      <p className="pb-3 text-muted-foreground">{children}</p>
    </details>
  );
}

function Encabezado({ id, titulo, texto }: { id: string; titulo: string; texto: string }) {
  return (
    <header>
      <h2 id={id} className="text-2xl font-extrabold md:text-3xl">{titulo}</h2>
      <p className="mt-1 text-muted-foreground">{texto}</p>
    </header>
  );
}

/** Ondas de radar de fondo. Se quedan quietas si la persona pidió menos movimiento. */
function RadarFondo() {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-[520px] opacity-30 md:right-0" viewBox="0 0 400 400">
      {[60, 110, 160, 200].map((r) => <circle key={r} cx={200} cy={200} r={r} fill="none" stroke="#ffd84d" strokeOpacity={0.35} />)}
      <g className="motion-safe:animate-[spin_8s_linear_infinite]" style={{ transformOrigin: "200px 200px" }}>
        <path d="M200 200 L200 0 A200 200 0 0 1 341 59 Z" fill="url(#barrido)" />
      </g>
      <defs><linearGradient id="barrido" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ffd84d" stopOpacity="0" /><stop offset="1" stopColor="#ffd84d" stopOpacity="0.5" /></linearGradient></defs>
      {[[260, 90], [120, 140], [300, 250], [170, 300]].map(([cx, cy]) => <circle key={`${cx}`} cx={cx} cy={cy} r={4} fill="#ffd84d" />)}
    </svg>
  );
}
