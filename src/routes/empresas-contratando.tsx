import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { useAliadas } from "@/lib/aliadas";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, BadgeCheck, Banknote, Building2, Check, Flame, GraduationCap, Home, Landmark, MapPin, Search, Star, X } from "lucide-react";
import { EmpresasClarasBanda } from "@/components/site/EmpresasClarasBanda";

import { SelloEmpresa } from "@/components/empresa/Sello";
import { ChipEstado } from "@/components/site/SelloEstado";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { provincias } from "@/lib/data";
import { desempacar, directorioEmpresas, empacar, filasHistorial, letraDe, ORDENES, ordenar, pasaFiltro, sinAcentos, type FilaDirectorio, type FilaHistorial } from "@/lib/directorio-empresas";
import { iniciarFx } from "@/lib/fx-pagina";
import { landingsArea } from "@/lib/empleos";
import { supabase } from "@/integrations/supabase/client";
import { publicadasCompartidas, hace, SITIO } from "@/lib/vacantes";
import { NOMBRE_SELLO, resumirClaras } from "@/lib/motivar-empresas";
import { useAhora } from "@/lib/reloj";

type Busqueda = { q?: string; area?: string; provincia?: string; f?: string; orden?: string; letra?: string };
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 80) : undefined);
const PROVINCIAS = provincias.slice(1).map((p) => p.replace(/\s*\(.*?\)\s*/g, "").trim()).filter((p) => !/^remoto/i.test(p));
const LETRAS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", "#"];
const POR_PAGINA = 24;
/** Solo los filtros que más usa quien busca empleo. */
const FILTROS_RAPIDOS = [
  { id: "nuevas", t: "Nuevas esta semana", Ico: Flame },
  { id: "sueldo", t: "Dicen el sueldo", Ico: Banknote },
  { id: "aliadas", t: "Trato directo", Ico: BadgeCheck },
  { id: "sin-experiencia", t: "Primer empleo", Ico: GraduationCap },
  { id: "remoto", t: "Desde casa", Ico: Home },
  { id: "publico", t: "Del Estado", Ico: Landmark },
] as const;
const RUEDA = ["Santo Domingo.", "Santiago.", "Punta Cana.", "La Romana.", "Puerto Plata.", "Santo Domingo."];

export const Route = createFileRoute("/empresas-contratando")({
  validateSearch: (s: Record<string, unknown>): Busqueda => ({
    q: str(s["q"]), area: str(s["area"]), provincia: str(s["provincia"]), f: str(s["f"]), orden: str(s["orden"]),
    letra: (() => { const l = str(s["letra"])?.toUpperCase(); return l && LETRAS.includes(l) ? l : undefined; })(),
  }),
  loader: async ({ context }) => {
    const [jobs, historial] = await Promise.all([
      publicadasCompartidas(context.queryClient).catch(() => []),
      // Empresas que ya publicaron pero hoy no tienen vacantes en las listas. Si falla, el directorio sigue con las activas.
      Promise.resolve(supabase.rpc("directorio_historial" as never)).then((r) => ((r as { data: FilaHistorial[] | null }).data ?? []), () => [] as FilaHistorial[]),
    ]);
    const activas = directorioEmpresas(jobs);
    const filas = [...activas, ...filasHistorial(historial, activas)];
    // Viaja empacado (≈3 veces más liviano) y se arma en el navegador.
    // El ranking de la banda de abajo sale de esta misma lista: así el navegador no la vuelve a bajar entera solo para eso.
    return { paquete: empacar(filas), abiertas: activas.length, vacantes: activas.reduce((s, f) => s + f.vacantes, 0), claras: jobs.length ? resumirClaras(jobs) : null };
  },
  head: ({ loaderData }) => {
    const n = loaderData?.abiertas ?? 0;
    const title = `${n ? `${n} empresas` : "Empresas"} contratando en República Dominicana | Enlace Laboral`;
    const desc = "Directorio de las empresas dominicanas con vacantes abiertas hoy en Enlace Laboral. Búscalas por nombre, letra, área o provincia.";
    return {
      meta: [{ title }, ...metaImagen(imagenPagina("empresas-contratando"), "¿Quién está contratando?"), { name: "description", content: desc }, { property: "og:title", content: title }, { property: "og:description", content: desc }],
      links: [{ rel: "canonical", href: `${SITIO}/empresas-contratando` }],
    };
  },
  component: Directorio,
});

function Directorio() {
  // La hora con que se calculan los tiempos («hace 3 h», «Nueva»…): la de la página al conectarla; después, la real (ver lib/reloj).
  const ahora = useAhora();
  const d = Route.useLoaderData();
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/empresas-contratando" });
  const raiz = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLElement>(null);
  const [texto, setTexto] = useState(s.q ?? "");
  const [visibles, setVisibles] = useState(POR_PAGINA);

  const filas = useMemo(() => desempacar(d.paquete), [d.paquete]);
  const orden = s.orden ?? (s.letra ? "az" : "vacantes");
  const filtro = s.f ?? "";

  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);

  const poner = (cambios: Partial<Busqueda>, subir = false) => {
    setVisibles(POR_PAGINA);
    void navigate({ search: (prev: Busqueda) => { const n = { ...prev, ...cambios }; for (const k of Object.keys(n) as (keyof Busqueda)[]) if (!n[k]) delete n[k]; return n; }, replace: true, resetScroll: false });
    if (subir && lista.current && lista.current.getBoundingClientRect().top < 0) requestAnimationFrame(() => lista.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  useEffect(() => {
    const t = setTimeout(() => { if ((s.q ?? "") !== texto.trim()) poner({ q: texto.trim() || undefined }); }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto]);

  const abiertas = useMemo(() => filas.filter((f) => f.abierta), [filas]);
  const areas = useMemo(() => { const m = new Map<string, number>(); for (const f of filas) for (const a of f.areas) m.set(a, (m.get(a) ?? 0) + 1); return [...m.entries()].filter(([a]) => a && a !== "Otros").sort((a, b) => b[1] - a[1]); }, [filas]);
  const conteoProv = useMemo(() => { const m = new Map<string, number>(); for (const f of filas) for (const p of f.provincias) m.set(p, (m.get(p) ?? 0) + 1); return m; }, [filas]);
  const conteoFiltro = useMemo(() => Object.fromEntries(FILTROS_RAPIDOS.map((x) => [x.id, filas.filter((f) => pasaFiltro(f, x.id)).length])), [filas]);
  const nuevasSemana = useMemo(() => abiertas.reduce((t, f) => t + f.nuevas, 0), [abiertas]);
  const conSello = useMemo(() => abiertas.filter((f) => f.sello).length, [abiertas]);

  // Vitrina: las que publican claro, publican directo y tienen vacantes nuevas.
  const destacadas = useMemo(() => [...abiertas].filter((f) => !f.recluta)
    .map((f) => ({ f, p: (f.sello ? 4 : 0) + (f.aliada ? 3 : 0) + Math.min(f.nuevas, 6) + Math.min(f.vacantes, 10) / 4 + (f.conSueldo >= 50 ? 1 : 0) }))
    .sort((a, b) => b.p - a.p).slice(0, 7).map((x) => x.f), [abiertas]);
  // Las 3 que flotan en la portada: las más recientes que publican directo.
  const recientes = useMemo(() => [...abiertas].filter((f) => !f.recluta && f.nuevas > 0).sort((a, b) => b.ultima.localeCompare(a.ultima)).slice(0, 3), [abiertas]);
  const cinta = useMemo(() => [...abiertas].sort((a, b) => b.vacantes - a.vacantes).slice(0, 18).map((f) => f.nombre), [abiertas]);

  // Todo menos la letra: así el índice A–Z sabe qué letras tienen empresas con los demás filtros puestos.
  const sinLetra = useMemo(() => {
    const q = sinAcentos(texto.trim());
    return filas.filter((f) =>
      pasaFiltro(f, filtro)
      && (!s.area || f.areas.includes(s.area))
      && (!s.provincia || f.provincias.includes(s.provincia))
      && (!q || sinAcentos(`${f.nombre} ${f.puestos.join(" ")} ${f.areas.join(" ")}`).includes(q)),
    );
  }, [filas, texto, filtro, s.area, s.provincia]);
  const porLetra = useMemo(() => { const m = new Map<string, number>(); for (const f of sinLetra) { const l = letraDe(f.nombre); m.set(l, (m.get(l) ?? 0) + 1); } return m; }, [sinLetra]);
  const resultado = useMemo(() => ordenar(s.letra ? sinLetra.filter((f) => letraDe(f.nombre) === s.letra) : sinLetra, orden), [sinLetra, s.letra, orden]);

  const hayFiltros = Boolean(texto.trim() || filtro || s.area || s.provincia || s.letra);
  const limpiar = () => { setTexto(""); setVisibles(POR_PAGINA); void navigate({ search: {}, replace: true, resetScroll: false }); };
  const mostradas = resultado.slice(0, visibles);
  const buscar = (v: string) => { setTexto(v); setVisibles(POR_PAGINA); };
  const irALista = () => lista.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const datos = [
    { n: d.abiertas, t: "empresas contratando ahora" },
    { n: d.vacantes, t: "vacantes abiertas hoy" },
    { n: nuevasSemana, t: "vacantes nuevas esta semana" },
    { n: filas.length, t: "empresas en el directorio" },
  ];

  return (
    <div ref={raiz} className="min-h-screen bg-[#06142a] text-foreground">
      <Header />

      {/* ---------- Portada: mismo lenguaje de Enlace Turismo, sin capas desenfocadas ---------- */}
      <section data-fx-stack-first className="relative overflow-hidden bg-[#06142a] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_30rem_at_85%_-10%,rgba(124,92,240,.35),transparent_60%),radial-gradient(50rem_28rem_at_-10%_110%,rgba(29,111,242,.3),transparent_60%)]" />

        <div className="relative mx-auto max-w-6xl px-5 pb-20 pt-10 sm:px-6 md:pt-14 lg:pb-28">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)] lg:items-center">
            <div className="min-w-0">
              <p className="fx-up inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider ring-1 ring-white/15">
                <span className="size-2 rounded-full bg-[#4ade80]" aria-hidden="true" /> Directorio de empresas · actualizado hoy
              </p>
              <h1 aria-label={`${d.abiertas} empresas están contratando hoy en República Dominicana`} className="fx-up mt-5 text-balance text-[2.4rem] font-extrabold leading-[1.05] tracking-tight [animation-delay:.1s] sm:text-6xl lg:text-[4rem]">
                <span aria-hidden="true"><span className="text-[#ffd84d]">{d.abiertas.toLocaleString("es-DO")}</span> empresas están contratando hoy en</span>
                <span aria-hidden="true" className="block h-[1.12em] overflow-hidden text-[#c4b5fd]">
                  <span className="tur-rueda flex flex-col">{RUEDA.map((w, i) => <span key={i} className="h-[1.12em]">{w}</span>)}</span>
                </span>
              </h1>
              <p className="fx-up mt-6 max-w-xl text-lg leading-relaxed text-white/80 [animation-delay:.22s]">Mira quién está buscando gente, qué puestos tiene abiertos y si dice el sueldo. Sin vueltas.</p>

              <label className="fx-up mt-7 flex h-14 max-w-xl items-center gap-3 rounded-2xl bg-white pl-4 pr-2 text-foreground shadow-[0_24px_50px_-24px_rgba(0,0,0,.6)] [animation-delay:.34s] focus-within:ring-4 focus-within:ring-[#ffd84d]/60">
                <Search className="size-5 shrink-0 text-[#1d6ff2]" aria-hidden="true" />
                <span className="sr-only">Buscar empresa o puesto</span>
                <input value={texto} onChange={(e) => buscar(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") irALista(); }} placeholder="Busca una empresa o un puesto" className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground" type="search" autoComplete="off" enterKeyHint="search" />
                {texto
                  ? <button type="button" onClick={() => setTexto("")} aria-label="Borrar búsqueda" className="grid size-10 place-items-center rounded-xl hover:bg-secondary"><X className="size-5" /></button>
                  : <button type="button" onClick={irALista} className="hidden h-10 items-center gap-2 rounded-xl bg-[#ffd84d] px-4 font-extrabold text-[#0a2f5c] sm:inline-flex">Ver empresas <ArrowRight className="size-4" aria-hidden="true" /></button>}
              </label>

              {areas.length > 0 && (
                <div className="fx-up mt-4 flex flex-wrap gap-2 [animation-delay:.44s]">
                  {areas.slice(0, 5).map(([a]) => (
                    <button key={a} type="button" onClick={() => { poner({ area: s.area === a ? undefined : a }); irALista(); }} aria-pressed={s.area === a}
                      className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition-colors ${s.area === a ? "bg-[#ffd84d] text-[#0a2f5c] ring-[#ffd84d]" : "bg-white/5 ring-white/20 hover:bg-white/15"}`}>{a}</button>
                  ))}
                </div>
              )}
            </div>

            {recientes.length > 0 && (
              <div className="hidden flex-col gap-3.5 lg:flex" aria-label="Empresas con vacantes recientes">
                {recientes.map((f, i) => (
                  <Link key={f.slug} to="/empleos/$slug" params={{ slug: f.slug }} className="fx-pop flex max-w-sm items-center gap-3.5 rounded-2xl bg-white p-4 text-[#0a2f5c] shadow-[0_24px_50px_-24px_rgba(0,0,0,.6)] transition hover:-translate-y-1" style={{ marginLeft: [0, 44, 16][i], animationDelay: `${.5 + i * .18}s, ${1.3 + i * .6}s` }}>
                    <EmpresaAvatar nombre={f.nombre} className="size-11 text-lg" />
                    <span className="min-w-0">
                      <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#0f7a43]">Vacante nueva {hace(f.ultima, ahora)}</span>
                      <span className="block truncate font-extrabold">{f.nombre}</span>
                      <span className="block truncate text-sm text-[#3b4a63]">{f.vacantes} {f.vacantes === 1 ? "vacante" : "vacantes"}{f.puestos[0] ? ` · ${f.puestos[0]}` : ""}</span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <dl className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-4">
            {datos.map((x, i) => (
              <div key={x.t} className="fx-up rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/15 md:p-5" style={{ animationDelay: `${.5 + i * .1}s` }}>
                <dt className="sr-only">{x.t}</dt>
                <dd className="text-2xl font-extrabold tabular-nums text-[#ffd84d] md:text-3xl"><span data-count={x.n} data-fmt="miles">{x.n.toLocaleString("es-DO")}</span></dd>
                <dd className="mt-1 text-xs font-semibold leading-snug text-white/75 md:text-sm">{x.t}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Todo lo demás se monta sobre la portada ---------- */}
      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-[#f6f8fb]">
        {cinta.length > 4 && (
          <div className="fx-marquee rounded-t-[40px] bg-[#ffd84d] py-4 text-[#0a2f5c]" aria-hidden="true">
            <ul>
              {[...cinta, ...cinta].map((n, i) => (
                <li key={i} className="flex shrink-0 items-center gap-3 px-4 text-base font-extrabold md:text-lg"><Building2 className="size-4 shrink-0 opacity-60" /> {n}</li>
              ))}
            </ul>
          </div>
        )}

        <main className="mx-auto max-w-6xl space-y-20 px-5 py-14 sm:px-6 md:space-y-24 md:py-20">
          {/* ---------- Vitrina: una grande y seis pequeñas ---------- */}
          {!hayFiltros && destacadas.length >= 4 && (
            <section aria-labelledby="t-destacadas">
              <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#7c5cf0]">Destacadas esta semana</p>
              <h2 id="t-destacadas" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight text-[#0a2f5c] md:text-5xl md:leading-[1.08]">Las que más están contratando</h2>
              <p className="fx-reveal mt-3 max-w-2xl text-lg text-muted-foreground">Tienen vacantes claras y recientes. Toca una para ver todo lo que tiene abierto.</p>
              <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
                {destacadas.map((f, i) => <Vitrina key={f.slug} f={f} grande={i === 0} />)}
              </ul>
            </section>
          )}

          {/* ---------- Directorio completo ---------- */}
          <section ref={lista} aria-labelledby="t-todas" className="scroll-mt-20">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold uppercase tracking-widest text-[#1d6ff2]">Directorio</p>
                <h2 id="t-todas" className="mt-1 text-3xl font-extrabold tracking-tight text-[#0a2f5c] md:text-4xl" aria-live="polite">
                  {s.letra ? <>Empresas con <span className="text-[#1d6ff2]">{s.letra === "#" ? "número o símbolo" : s.letra}</span></> : texto.trim() ? <>Resultados para <span className="text-[#1d6ff2]">«{texto.trim()}»</span></> : "Todas las empresas"}
                  <span className="ml-2 text-lg font-semibold text-muted-foreground">{resultado.length.toLocaleString("es-DO")}</span>
                </h2>
              </div>
              {hayFiltros && <button type="button" onClick={limpiar} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-muted-foreground ring-1 ring-border hover:text-foreground"><X className="size-4" /> Quitar filtros</button>}
            </div>

            {/* Barra de filtros: fija al bajar, sin desenfoque */}
            <div className="sticky top-16 z-20 -mx-5 mt-5 border-y border-border bg-[#f6f8fb] px-5 py-3 sm:mx-0 sm:rounded-2xl sm:border sm:bg-white sm:px-4">
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex h-10 min-w-0 flex-1 basis-56 items-center gap-2 rounded-xl bg-[#f3f6fb] px-3 ring-1 ring-border focus-within:ring-2 focus-within:ring-[#1d6ff2]">
                  <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="sr-only">Buscar empresa o puesto</span>
                  <input value={texto} onChange={(e) => buscar(e.target.value)} placeholder="Empresa o puesto" className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" type="search" autoComplete="off" />
                  {texto && <button type="button" onClick={() => setTexto("")} aria-label="Borrar búsqueda" className="grid size-7 place-items-center rounded-full hover:bg-white"><X className="size-4" /></button>}
                </label>
                <Selector valor={s.area ?? ""} onChange={(v) => poner({ area: v || undefined }, true)} opciones={areas.map(([a]) => [a, a])} todas="Todas las áreas" etiqueta="Área" />
                <Selector valor={s.provincia ?? ""} onChange={(v) => poner({ provincia: v || undefined }, true)} opciones={PROVINCIAS.filter((p) => conteoProv.get(p)).map((p) => [p, p])} todas="Todo el país" etiqueta="Provincia" />
                <Selector valor={s.letra ?? ""} onChange={(v) => poner({ letra: v || undefined }, true)} opciones={LETRAS.filter((l) => porLetra.get(l) || s.letra === l).map((l) => [l, `Letra ${l} (${porLetra.get(l) ?? 0})`])} todas="A – Z" etiqueta="Letra" />
                <Selector valor={orden} onChange={(v) => poner({ orden: v === (s.letra ? "az" : "vacantes") ? undefined : v })} opciones={ORDENES.map((o) => [o.id, o.t])} etiqueta="Ordenar" />
              </div>
              <div className="-mx-5 mt-2 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
                {FILTROS_RAPIDOS.map(({ id, t, Ico }) => (
                  <button key={id} type="button" aria-pressed={filtro === id} onClick={() => poner({ f: filtro === id ? undefined : id }, true)}
                    className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors ${filtro === id ? "border-[#0a2f5c] bg-[#0a2f5c] font-semibold text-white" : "border-border bg-white text-foreground/80 hover:border-[#0a2f5c]"}`}>
                    <Ico className="size-3.5" aria-hidden="true" /> {t}
                    <span className={`rounded-full px-1.5 text-[11px] font-bold tabular-nums ${filtro === id ? "bg-white/20" : "bg-[#f3f6fb] text-muted-foreground"}`}>{conteoFiltro[id]}</span>
                  </button>
                ))}
              </div>
            </div>

            {resultado.length === 0 ? (
              <div className="mt-6 rounded-3xl border border-dashed border-border bg-white p-10 text-center">
                <Building2 className="mx-auto size-10 text-muted-foreground/50" aria-hidden="true" />
                <p className="mt-3 font-semibold">No encontramos empresas con esa búsqueda.</p>
                <p className="mt-1 text-sm text-muted-foreground">Prueba con otra palabra o <button type="button" onClick={limpiar} className="font-semibold text-[#1557c4] underline">mira todas las empresas</button>.</p>
              </div>
            ) : (
              <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {mostradas.map((f) => <Tarjeta key={f.slug} f={f} />)}
              </ul>
            )}

            {resultado.length > visibles && (
              <div className="mt-8 text-center">
                <button type="button" onClick={() => setVisibles((v) => v + POR_PAGINA)} className="h-12 rounded-full border border-border bg-white px-7 text-sm font-bold hover:border-[#0a2f5c]">Ver más empresas ({(resultado.length - visibles).toLocaleString("es-DO")})</button>
              </div>
            )}
          </section>

          {/* ---------- Para empresas: un solo bloque, como el de reclutadores de Turismo ---------- */}
          <section aria-labelledby="t-aparecer" className="fx-reveal overflow-hidden rounded-[32px] bg-[#06142a] text-white">
            <div className="grid gap-8 p-7 md:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] md:p-12">
              <div>
                <p className="text-sm font-extrabold uppercase tracking-widest text-[#ffd84d]">¿Tu empresa no aparece?</p>
                <h2 id="t-aparecer" className="mt-2 text-balance text-3xl font-extrabold leading-tight md:text-5xl">Que el talento te encuentre a ti</h2>
                <p className="mt-4 max-w-xl text-lg text-white/80">Cada día, personas de todo el país entran aquí a buscar dónde trabajar. Aparecer es gratis.</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link to="/empresas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c]">Publica tu vacante gratis <ArrowRight className="size-4" aria-hidden="true" /></Link>
                  <Link to="/vacantes" className="inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20"><Search className="size-4" aria-hidden="true" /> Busco empleo</Link>
                </div>
              </div>
              <ol className="space-y-3">
                {[
                  { t: "Te ven primero", d: "Sales en este directorio, en tu perfil público y en Google con tus vacantes abiertas." },
                  { t: "Ganas confianza", d: `Con sueldo y requisitos claros ganas el sello «${NOMBRE_SELLO}».${conSello ? ` Ya ${conSello} ${conSello === 1 ? "empresa lo tiene" : "empresas lo tienen"}.` : ""}` },
                  { t: "Recibes mejores candidatos", d: "Quien sabe lo que ofreces aplica sabiendo a lo que va. Menos sorpresas en la entrevista." },
                ].map((x, i) => (
                  <li key={x.t} className="flex gap-4 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#ffd84d] font-extrabold text-[#0a2f5c]">{i + 1}</span>
                    <span><span className="block font-extrabold">{x.t}</span><span className="mt-0.5 block text-sm text-white/70">{x.d}</span></span>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <EmpresasClarasBanda variante="compacta" resumen={d.claras} />
        </main>
        <Footer />
      </div>
    </div>
  );
}

function Selector({ etiqueta, valor, onChange, opciones, todas }: { etiqueta: string; valor: string; onChange: (v: string) => void; opciones: (readonly [string, string])[]; todas?: string }) {
  return (
    <label className={`inline-flex h-10 shrink-0 items-center rounded-xl border bg-white px-3 text-sm ${valor && todas ? "border-[#0a2f5c] font-semibold" : "border-border text-foreground/80"}`}>
      <span className="sr-only">{etiqueta}</span>
      <select value={valor} onChange={(e) => onChange(e.target.value)} className="h-full max-w-[10rem] cursor-pointer truncate bg-transparent outline-none">
        {todas && <option value="">{todas}</option>}
        {opciones.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
}

/** Tarjeta de la vitrina. La primera va en grande con lo que está buscando. */
function Vitrina({ f, grande }: { f: FilaDirectorio; grande: boolean }) {
  return (
    <li className={grande ? "col-span-2 md:row-span-2" : ""}>
      <Link to="/empleos/$slug" params={{ slug: f.slug }} className="group flex h-full flex-col rounded-3xl border border-border bg-white p-4 shadow-[0_18px_40px_-30px_rgba(10,47,92,.55)] transition hover:-translate-y-1 hover:border-[#1d6ff2]/40 md:p-5">
        <span className="flex items-start justify-between gap-2">
          <EmpresaAvatar nombre={f.nombre} className={grande ? "size-16 text-2xl md:size-20 md:text-3xl" : "size-11 text-lg"} />
          {f.sello ? <SelloEmpresa s={f.sello} /> : <span className="rounded-full bg-[#0a2f5c] px-2.5 py-1 text-xs font-extrabold text-white">{f.vacantes} {f.vacantes === 1 ? "vacante" : "vacantes"}</span>}
        </span>
        {grande && <span className="mt-4 w-fit rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-[#0a2f5c]">Destacada de la semana</span>}
        <span className={`mt-3 font-extrabold leading-snug text-[#0a2f5c] group-hover:text-[#1557c4] ${grande ? "text-2xl md:text-3xl md:leading-tight" : "line-clamp-2"}`}>{f.nombre}</span>
        {f.provincias[0] && <span className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3.5 shrink-0" aria-hidden="true" /><span className="truncate">{f.provincias[0]}</span></span>}
        {grande && f.puestos.length > 0 && (
          <span className="mt-4 hidden flex-col gap-2 md:flex">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#0f7a43]">Está buscando</span>
            {f.puestos.slice(0, 3).map((t) => <span key={t} className="flex items-center gap-2 rounded-2xl bg-[#f3f6fb] px-3.5 py-2.5 text-[15px] font-semibold"><Check className="size-4 shrink-0 text-[#0f7a43]" aria-hidden="true" />{t}</span>)}
          </span>
        )}
        <span className="mt-auto flex flex-wrap gap-1.5 pt-3">
          {f.nuevas > 0 && <Insignia ico={Flame} t={`${f.nuevas} ${f.nuevas === 1 ? "nueva" : "nuevas"}`} c="#c2410c" />}
          {f.conSueldo >= 50 && <Insignia ico={Banknote} t="Dice el sueldo" c="#0f7a43" />}
          {grande && f.aliada && <Insignia ico={BadgeCheck} t="Trato directo" c="#1557c4" />}
        </span>
        <span className="mt-3 flex items-center justify-between gap-2 text-sm font-extrabold text-[#1557c4]">
          {grande || f.sello ? `Ver ${f.vacantes} ${f.vacantes === 1 ? "vacante" : "vacantes"}` : "Ver vacantes"}
          <span className="grid size-8 place-items-center rounded-full bg-[#eef5ff] transition-colors group-hover:bg-[#1557c4] group-hover:text-white"><ArrowRight className="size-4" aria-hidden="true" /></span>
        </span>
      </Link>
    </li>
  );
}

function Insignia({ ico: Ico, t, c }: { ico: typeof Flame; t: string; c: string }) {
  return <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ color: c, background: `color-mix(in srgb, ${c} 10%, white)` }}><Ico className="size-3.5" aria-hidden="true" />{t}</span>;
}

/** Tarjeta del directorio: plana, sin franja de color ni brillos. */
function Tarjeta({ f }: { f: FilaDirectorio }) {
  const ahora = useAhora();
  if (!f.abierta) return <TarjetaSinVacantes f={f} i={0} />;
  const lugar = [f.provincias[0], f.areas[0]].filter(Boolean).join(" · ");
  return (
    <li className="min-w-0">
      <div className="group relative flex h-full flex-col rounded-2xl bg-white p-4 ring-1 ring-border transition hover:-translate-y-0.5 hover:ring-[#1d6ff2]/40">
        <div className="flex items-start gap-3">
          <EmpresaAvatar nombre={f.nombre} className="size-12 text-xl" />
          <div className="min-w-0 flex-1">
            <h3 className="flex items-center gap-1.5 font-bold leading-tight text-[#0a2f5c]">
              <Link {...(f.recluta ? { to: "/empresa/$id" as const, params: { id: f.slug } } : { to: "/empleos/$slug" as const, params: { slug: f.slug } })} className="truncate after:absolute after:inset-0 after:content-[''] group-hover:text-[#1557c4]">{f.nombre}</Link>
              {f.aliada && <BadgeCheck className="size-4 shrink-0 text-[#1d6ff2]" aria-label="Trato directo con Enlace" />}
            </h3>
            {lugar && <p className="mt-0.5 truncate text-sm text-muted-foreground">{lugar}</p>}
            {f.sector === "publico" && <ChipEstado texto="Institución del Estado" className="mt-1.5" />}
          </div>
          <p className="shrink-0 text-right leading-none"><span className="block text-2xl font-extrabold text-[#1557c4]">{f.vacantes}</span><span className="text-[11px] text-muted-foreground">{f.vacantes === 1 ? "vacante" : "vacantes"}</span></p>
        </div>
        {f.puestos.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {f.puestos.slice(0, 2).map((p) => <span key={p} className="max-w-full truncate rounded-lg bg-[#f3f6fb] px-2 py-1 text-xs text-foreground/80">{p}</span>)}
            {f.vacantes > 2 && <span className="rounded-lg bg-[#f3f6fb] px-2 py-1 text-xs font-semibold text-muted-foreground">+{f.vacantes - 2}</span>}
          </div>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-3 text-xs">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {f.sello && <span className="inline-flex items-center gap-1 font-semibold" style={{ color: f.sello.color }}><Star className="size-3.5" aria-hidden="true" />Sello {f.sello.t}</span>}
            {f.nuevas > 0
              ? <span className="inline-flex items-center gap-1.5 font-semibold text-[#15803d]"><span className="size-1.5 rounded-full bg-[#22c55e]" />{f.nuevas === 1 ? "1 nueva" : `${f.nuevas} nuevas`}</span>
              : <span className="text-muted-foreground">Última {hace(f.ultima, ahora)}</span>}
            {f.conSueldo > 0 && <span className="inline-flex items-center gap-1 text-muted-foreground"><Banknote className="size-3.5" aria-hidden="true" />{f.conSueldo}% con sueldo</span>}
          </span>
          <Link to="/empresa/$id" params={{ id: f.slug }} className="relative z-10 font-semibold text-muted-foreground hover:text-[#0a2f5c] hover:underline">Perfil</Link>
        </div>
      </div>
    </li>
  );
}

/** Empresa que ya publicó en Enlace, pero hoy no tiene vacantes abiertas. No muestra vacantes viejas. */
function TarjetaSinVacantes({ f, i }: { f: FilaDirectorio; i: number }) {
  const { esAliada } = useAliadas();
  const activa = f.recluta && esAliada(f.nombre);
  const lugar = [f.provincias[0], f.areas[0]].filter(Boolean).join(" · ");
  const area = f.areas.map((a) => landingsArea.find((l) => l.nombre === a)).find(Boolean);
  return (
    <li className="dir-entra min-w-0" style={{ "--d": `${Math.min(i, 12) * 40}ms` } as CSSProperties}>
      <div className="flex h-full flex-col rounded-3xl bg-white/70 p-5 ring-1 ring-border">
        <div className="flex items-center gap-3">
          <EmpresaAvatar nombre={f.nombre} className="size-12 text-lg opacity-70" />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold leading-tight text-foreground/80">{f.nombre}</h3>
            {lugar && <p className="mt-0.5 truncate text-sm text-muted-foreground">{lugar}</p>}
            {f.sector === "publico" && <ChipEstado texto="Institución del Estado" className="mt-1.5" />}
          </div>
        </div>
        {f.puestos.length > 0 && <p className="mt-4 line-clamp-2 text-sm text-muted-foreground">Ha buscado: {f.puestos.slice(0, 2).join(", ")}</p>}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-xs">
          {f.portal
            ? <span className="inline-flex items-center gap-1.5 text-muted-foreground"><span className="size-1.5 rounded-full bg-[#22c55e]" />{f.portal.startsWith("mailto:") ? "Recibe CV por correo" : "Recibe CV en su portal"}</span>
            : <span className="inline-flex items-center gap-1.5 text-muted-foreground"><span className={`size-1.5 rounded-full ${activa ? "bg-[#22c55e]" : "bg-muted-foreground/40"}`} />{activa ? "Consultora activa" : "Sin vacantes abiertas ahora"}</span>}
          <span className="flex items-center gap-3">
            <Link to="/empresa/$id" params={{ id: f.slug }} className="font-semibold text-muted-foreground hover:underline">Perfil</Link>
            {f.portal
              ? <a href={f.portal} target={f.portal.startsWith("mailto:") ? undefined : "_blank"} rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 font-semibold text-[#1557c4] hover:underline">{f.portal.startsWith("mailto:") ? "Enviar CV" : "Ir a su portal"} <ArrowRight className="size-3.5" /></a>
              : area
              ? <Link to="/empleos/$slug" params={{ slug: area.slug }} className="inline-flex items-center gap-1 font-semibold text-[#1557c4] hover:underline">Empleos parecidos <ArrowRight className="size-3.5" /></Link>
              : <Link to="/vacantes" className="inline-flex items-center gap-1 font-semibold text-[#1557c4] hover:underline">Ver empleos <ArrowRight className="size-3.5" /></Link>}
          </span>
        </div>
      </div>
    </li>
  );
}
