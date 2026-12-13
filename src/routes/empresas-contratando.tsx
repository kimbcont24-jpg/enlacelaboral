import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { BadgeCheck, Banknote, Building2, ChevronLeft, ChevronRight, Eye, Flame, GraduationCap, Home, Megaphone, Sparkles, Star, Users } from "lucide-react";
import { ArrowRight, Search, X } from "lucide-react";
import { EmpresasClarasBanda } from "@/components/site/EmpresasClarasBanda";

import { SelloEmpresa } from "@/components/empresa/Sello";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { provincias } from "@/lib/data";
import { directorioEmpresas, filasHistorial, letraDe, ORDENES, ordenar, pasaFiltro, sinAcentos, type FilaDirectorio, type FilaHistorial } from "@/lib/directorio-empresas";
import { iniciarFx } from "@/lib/fx-pagina";
import { landingsArea } from "@/lib/empleos";
import { supabase } from "@/integrations/supabase/client";
import { fetchPublicadas, hace, SITIO } from "@/lib/vacantes";

type Busqueda = { q?: string; area?: string; provincia?: string; f?: string; orden?: string; letra?: string };
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 80) : undefined);
const PROVINCIAS = provincias.slice(1).map((p) => p.replace(/\s*\(.*?\)\s*/g, "").trim()).filter((p) => !/^remoto/i.test(p));
const LETRAS = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ", "#"];
const POR_PAGINA = 36;
/** Solo los filtros que más usa quien busca empleo. */
const FILTROS_RAPIDOS = [
  { id: "nuevas", t: "Nuevas esta semana", Ico: Flame },
  { id: "sueldo", t: "Dicen el sueldo", Ico: Banknote },
  { id: "aliadas", t: "Publican directo", Ico: BadgeCheck },
  { id: "sin-experiencia", t: "Primer empleo", Ico: GraduationCap },
  { id: "remoto", t: "Desde casa", Ico: Home },
] as const;
type Css = CSSProperties & Record<`--${string}`, string | number>;
const COLORES = ["#0a2f5c", "#0f7a43", "#7a3b0f", "#5b2a86", "#0b6e7a", "#a1274a"];
/** El mismo color que usa EmpresaAvatar para cada empresa. */
function colorDe(nombre: string) { let h = 0; for (const ch of nombre.trim()) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return COLORES[h % COLORES.length]!; }

export const Route = createFileRoute("/empresas-contratando")({
  validateSearch: (s: Record<string, unknown>): Busqueda => ({
    q: str(s["q"]), area: str(s["area"]), provincia: str(s["provincia"]), f: str(s["f"]), orden: str(s["orden"]),
    letra: (() => { const l = str(s["letra"])?.toUpperCase(); return l && LETRAS.includes(l) ? l : undefined; })(),
  }),
  loader: async () => {
    const [jobs, historial] = await Promise.all([
      fetchPublicadas().catch(() => []),
      // Empresas que ya publicaron pero hoy no tienen vacantes en las listas. Si falla, el directorio sigue con las activas.
      Promise.resolve(supabase.rpc("directorio_historial" as never)).then((r) => ((r as { data: FilaHistorial[] | null }).data ?? []), () => [] as FilaHistorial[]),
    ]);
    const activas = directorioEmpresas(jobs);
    const filas = [...activas, ...filasHistorial(historial, activas)];
    return { filas, abiertas: activas.length, vacantes: activas.reduce((s, f) => s + f.vacantes, 0) };
  },
  head: ({ loaderData }) => {
    const n = loaderData?.abiertas ?? 0;
    const title = `${n ? `${n} empresas` : "Empresas"} contratando en República Dominicana | Enlace Laboral`;
    const desc = "Directorio de las empresas dominicanas con vacantes abiertas hoy en Enlace Laboral. Búscalas por nombre, letra, área o provincia.";
    return {
      meta: [{ title }, { name: "description", content: desc }, { property: "og:title", content: title }, { property: "og:description", content: desc }],
      links: [{ rel: "canonical", href: `${SITIO}/empresas-contratando` }],
    };
  },
  component: Directorio,
});

function Directorio() {
  const d = Route.useLoaderData();
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/empresas-contratando" });
  const raiz = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLElement>(null);
  const portadaBusca = useRef<HTMLLabelElement>(null);
  const [texto, setTexto] = useState(s.q ?? "");
  const [visibles, setVisibles] = useState(POR_PAGINA);
  const [buscaArriba, setBuscaArriba] = useState(false);
  const [ejemplo, setEjemplo] = useState(0);

  const orden = s.orden ?? (s.letra ? "az" : "vacantes");
  const filtro = s.f ?? "";

  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  // Cuando el buscador grande sale de la pantalla, aparece uno pequeño en la barra fija.
  useEffect(() => {
    const el = portadaBusca.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setBuscaArriba(!e!.isIntersecting && e!.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const poner = (cambios: Partial<Busqueda>, subir = false) => {
    setVisibles(POR_PAGINA);
    void navigate({ search: (prev: Busqueda) => { const n = { ...prev, ...cambios }; for (const k of Object.keys(n) as (keyof Busqueda)[]) if (!n[k]) delete n[k]; return n; }, replace: true, resetScroll: false });
    if (subir && lista.current && lista.current.getBoundingClientRect().top < 220) requestAnimationFrame(() => lista.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  useEffect(() => {
    const t = setTimeout(() => { if ((s.q ?? "") !== texto.trim()) poner({ q: texto.trim() || undefined }); }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto]);

  const abiertas = useMemo(() => d.filas.filter((f) => f.abierta), [d.filas]);
  const areas = useMemo(() => { const m = new Map<string, number>(); for (const f of d.filas) for (const a of f.areas) m.set(a, (m.get(a) ?? 0) + 1); return [...m.entries()].filter(([a]) => a && a !== "Otros").sort((a, b) => b[1] - a[1]); }, [d.filas]);
  const conteoProv = useMemo(() => { const m = new Map<string, number>(); for (const f of d.filas) for (const p of f.provincias) m.set(p, (m.get(p) ?? 0) + 1); return m; }, [d.filas]);
  const conteoFiltro = useMemo(() => Object.fromEntries(FILTROS_RAPIDOS.map((x) => [x.id, d.filas.filter((f) => pasaFiltro(f, x.id)).length])), [d.filas]);
  const nuevasSemana = useMemo(() => abiertas.reduce((t, f) => t + f.nuevas, 0), [abiertas]);
  const conSello = useMemo(() => abiertas.filter((f) => f.sello).length, [abiertas]);

  // Destacadas: las que publican claro, publican directo y tienen vacantes nuevas.
  const destacadas = useMemo(() => [...abiertas].filter((f) => !f.recluta)
    .map((f) => ({ f, p: (f.sello ? 4 : 0) + (f.aliada ? 3 : 0) + Math.min(f.nuevas, 6) + Math.min(f.vacantes, 10) / 4 + (f.conSueldo >= 50 ? 1 : 0) }))
    .sort((a, b) => b.p - a.p).slice(0, 10).map((x) => x.f), [abiertas]);
  // Nombres para la cinta y el ejemplo del buscador.
  const nombres = useMemo(() => [...abiertas].sort((a, b) => b.vacantes - a.vacantes).slice(0, 28).map((f) => f.nombre), [abiertas]);
  const filaA = nombres.filter((_, i) => i % 2 === 0);
  const filaB = nombres.filter((_, i) => i % 2 === 1);

  useEffect(() => {
    if (nombres.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setEjemplo((n) => (n + 1) % Math.min(nombres.length, 8)), 2600);
    return () => clearInterval(t);
  }, [nombres.length]);

  // Todo menos la letra: así el índice A–Z sabe qué letras tienen empresas con los demás filtros puestos.
  const sinLetra = useMemo(() => {
    const q = sinAcentos(texto.trim());
    return d.filas.filter((f) =>
      pasaFiltro(f, filtro)
      && (!s.area || f.areas.includes(s.area))
      && (!s.provincia || f.provincias.includes(s.provincia))
      && (!q || sinAcentos(`${f.nombre} ${f.puestos.join(" ")} ${f.areas.join(" ")}`).includes(q)),
    );
  }, [d.filas, texto, filtro, s.area, s.provincia]);
  const porLetra = useMemo(() => { const m = new Map<string, number>(); for (const f of sinLetra) { const l = letraDe(f.nombre); m.set(l, (m.get(l) ?? 0) + 1); } return m; }, [sinLetra]);
  const resultado = useMemo(() => ordenar(s.letra ? sinLetra.filter((f) => letraDe(f.nombre) === s.letra) : sinLetra, orden), [sinLetra, s.letra, orden]);

  const hayFiltros = Boolean(texto.trim() || filtro || s.area || s.provincia || s.letra);
  const limpiar = () => { setTexto(""); setVisibles(POR_PAGINA); void navigate({ search: {}, replace: true, resetScroll: false }); };
  const mostradas = resultado.slice(0, visibles);
  const clave = `${s.letra ?? ""}|${filtro}|${s.area ?? ""}|${s.provincia ?? ""}|${orden}|${s.q ?? ""}`;
  const buscar = (v: string) => { setTexto(v); setVisibles(POR_PAGINA); };
  const ejemploNombre = nombres[ejemplo] ?? "";

  const datos: [number, string][] = [
    [d.abiertas, "empresas contratando ahora"],
    [d.vacantes, "vacantes abiertas"],
    [nuevasSemana, "vacantes nuevas esta semana"],
    [d.filas.length, "empresas en el directorio"],
  ];

  return (
    <div ref={raiz} className="min-h-screen overflow-x-clip bg-[#f6f8fb] text-foreground">
      <Header />
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-[60] h-[3px]"><div data-fx-progreso className="h-full origin-left bg-gradient-to-r from-[#1d6ff2] via-[#7c5cf0] to-[#ffd84d]" style={{ transform: "scaleX(0)" }} /></div>

      {/* 1 · PORTADA: entrada en cascada + buscador protagonista + dos cintas de empresas en sentido contrario */}
      <section data-fx-depth className="relative overflow-hidden bg-[#0a2f5c] text-white">
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -left-28 -top-28 size-[30rem] rounded-full bg-[#1d6ff2] opacity-50 blur-[110px]" />
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-24 top-10 size-[26rem] rounded-full bg-[#7c5cf0] opacity-35 blur-[110px] [animation-delay:-7s]" />
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute bottom-0 left-1/3 size-80 rounded-full bg-[#ffd84d] opacity-15 blur-[100px] [animation-delay:-12s]" />
        <div aria-hidden="true" className="dir-rejilla pointer-events-none absolute inset-0" />

        <div className="relative mx-auto max-w-4xl px-4 pb-10 pt-12 text-center sm:px-6 md:pt-20">
          <p className="fx-up inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider ring-1 ring-white/15">
            <span className="relative flex size-2"><span className="dir-latido absolute inset-0 rounded-full bg-[#4ade80]" /><span className="relative size-2 rounded-full bg-[#4ade80]" /></span>
            Directorio de empresas · actualizado hoy
          </p>
          <h1 className="fx-up mt-4 text-balance font-display text-[2.3rem] font-bold leading-[1.05] tracking-tight [animation-delay:.1s] md:text-6xl">
            Encuentra la empresa <span className="dir-subraya relative inline-block text-[#ffd84d] sm:whitespace-nowrap">donde quieres trabajar<svg aria-hidden="true" viewBox="0 0 300 12" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full"><path d="M2 9 C 80 2, 200 2, 298 7" fill="none" stroke="#ffd84d" strokeWidth="4" strokeLinecap="round" /></svg></span>
          </h1>
          <p className="fx-up mx-auto mt-5 max-w-xl text-lg text-white/80 [animation-delay:.2s]">Mira quién está contratando hoy en República Dominicana, qué puestos busca y si dice el sueldo. Sin vueltas.</p>

          <label ref={portadaBusca} className="fx-up dir-busca mx-auto mt-8 flex h-16 max-w-2xl items-center gap-3 rounded-2xl bg-white pl-5 pr-2 text-foreground [animation-delay:.3s]">
            <Search className="size-6 shrink-0 text-[#1d6ff2]" aria-hidden="true" />
            <span className="sr-only">Buscar empresa</span>
            <span className="relative h-full min-w-0 flex-1">
              <input value={texto} onChange={(e) => buscar(e.target.value)} className="peer h-full w-full bg-transparent text-lg outline-none" type="search" autoComplete="off" enterKeyHint="search" aria-describedby="dir-ayuda" />
              {!texto && (
                <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 flex items-center gap-1.5 truncate text-lg text-muted-foreground">
                  Busca <span key={ejemploNombre} className="dir-ejemplo truncate font-semibold text-[#0a2f5c]/70">{ejemploNombre ? `«${ejemploNombre}»` : "una empresa o un puesto"}</span>
                </span>
              )}
            </span>
            {texto
              ? <button type="button" onClick={() => setTexto("")} aria-label="Borrar búsqueda" className="grid size-10 place-items-center rounded-xl hover:bg-secondary"><X className="size-5" /></button>
              : <button type="button" onClick={() => lista.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className="fx-btn hidden h-12 items-center gap-2 rounded-xl bg-[#1d6ff2] px-5 font-bold text-white sm:inline-flex">Ver empresas <ArrowRight className="size-4" aria-hidden="true" /></button>}
          </label>
          <p id="dir-ayuda" className="sr-only">Escribe el nombre de la empresa o el puesto que buscas.</p>

          {areas.length > 0 && (
            <div className="fx-up mt-4 flex flex-wrap justify-center gap-2 [animation-delay:.4s]">
              <span className="py-1.5 text-sm text-white/60">Populares:</span>
              {areas.slice(0, 5).map(([a]) => (
                <button key={a} type="button" onClick={() => poner({ area: s.area === a ? undefined : a }, true)} aria-pressed={s.area === a}
                  className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition-colors ${s.area === a ? "bg-[#ffd84d] text-[#0a2f5c] ring-[#ffd84d]" : "bg-white/5 ring-white/20 hover:bg-white/15"}`}>{a}</button>
              ))}
            </div>
          )}

          <dl className="fx-up mx-auto mt-9 grid max-w-3xl grid-cols-2 gap-3 [animation-delay:.5s] md:grid-cols-4">
            {datos.map(([n, t]) => (
              <div key={t} className="rounded-2xl bg-white/[0.07] px-3 py-3 ring-1 ring-white/10 backdrop-blur">
                <dd className="font-display text-3xl font-bold tabular-nums"><span data-count={n}>{n.toLocaleString("es-DO")}</span></dd>
                <dt className="text-xs font-semibold text-white/65">{t}</dt>
              </div>
            ))}
          </dl>
        </div>

        {filaA.length > 3 && (
          <div aria-hidden="true" className="relative space-y-3 pb-10">
            {[filaA, filaB].map((fila, k) => (
              <div key={k} className="fx-marquee">
                <ul className={k ? "dir-reversa" : ""}>
                  {[...fila, ...fila].map((n, i) => (
                    <li key={`${n}-${i}`} className="mx-1.5 flex shrink-0 items-center gap-2 rounded-full bg-white/[0.07] py-1.5 pl-1.5 pr-4 text-sm font-semibold text-white/85 ring-1 ring-white/10">
                      <EmpresaAvatar nombre={n} className="size-7 rounded-full text-xs" /> {n}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2 · DESTACADAS: tarjetas que se voltean al entrar y se inclinan con el cursor */}
      {!hayFiltros && destacadas.length >= 3 && <Destacadas filas={destacadas} />}

      {/* 3 · Barra fija: letras, filtros y orden */}
      <div className="sticky top-16 z-20 border-b border-border bg-white/90 shadow-[0_10px_30px_-24px_rgb(10_47_92/0.6)] backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
          <div className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ${buscaArriba ? "mb-2 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
            <div className="overflow-hidden">
              <label className="flex h-11 items-center gap-2 rounded-xl bg-[#f3f6fb] px-3 ring-1 ring-border focus-within:ring-2 focus-within:ring-[#1d6ff2]">
                <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="sr-only">Buscar empresa</span>
                <input value={texto} onChange={(e) => buscar(e.target.value)} tabIndex={buscaArriba ? 0 : -1} placeholder="Buscar empresa o puesto" className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" type="search" autoComplete="off" />
                {texto && <button type="button" onClick={() => setTexto("")} aria-label="Borrar búsqueda" tabIndex={buscaArriba ? 0 : -1} className="grid size-7 place-items-center rounded-full hover:bg-white"><X className="size-4" /></button>}
              </label>
            </div>
          </div>
          <nav aria-label="Filtrar por letra" className="-mx-4 flex gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 lg:justify-between">
            <button type="button" onClick={() => poner({ letra: undefined }, true)} aria-pressed={!s.letra} className={`h-9 shrink-0 rounded-full px-3.5 text-sm font-semibold ${!s.letra ? "bg-[#0a2f5c] text-white" : "text-[#0a2f5c] hover:bg-secondary"}`}>Todas</button>
            {LETRAS.map((l) => {
              const n = porLetra.get(l) ?? 0;
              const activa = s.letra === l;
              return (
                <button key={l} type="button" disabled={!n && !activa} onClick={() => poner({ letra: activa ? undefined : l }, true)} aria-pressed={activa} title={n ? `${n} ${n === 1 ? "empresa" : "empresas"}` : undefined}
                  className={`dir-letra grid size-9 shrink-0 place-items-center rounded-full text-sm font-semibold transition-colors ${activa ? "bg-[#1d6ff2] text-white shadow-[0_6px_16px_-6px_rgb(29_111_242/0.8)]" : n ? "text-[#0a2f5c] hover:bg-secondary" : "text-muted-foreground/30"}`}>
                  {l}
                </button>
              );
            })}
          </nav>
          <div className="-mx-4 mt-2 flex items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {FILTROS_RAPIDOS.map(({ id, t, Ico }) => (
              <button key={id} type="button" aria-pressed={filtro === id} onClick={() => poner({ f: filtro === id ? undefined : id }, true)}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-all ${filtro === id ? "border-[#0a2f5c] bg-[#0a2f5c] font-semibold text-white" : "border-border bg-white text-foreground/80 hover:-translate-y-px hover:border-[#0a2f5c]"}`}>
                <Ico className="size-4" aria-hidden="true" /> {t}
                <span className={`rounded-full px-1.5 text-[11px] font-bold tabular-nums ${filtro === id ? "bg-white/20" : "bg-[#f3f6fb] text-muted-foreground"}`}>{conteoFiltro[id]}</span>
              </button>
            ))}
            <span className="mx-1 hidden h-5 w-px bg-border sm:block" aria-hidden="true" />
            <Selector valor={s.area ?? ""} onChange={(v) => poner({ area: v || undefined }, true)} opciones={areas.map(([a]) => [a, a])} todas="Todas las áreas" etiqueta="Área" />
            <Selector valor={s.provincia ?? ""} onChange={(v) => poner({ provincia: v || undefined }, true)} opciones={PROVINCIAS.filter((p) => conteoProv.get(p)).map((p) => [p, p])} todas="Todo el país" etiqueta="Provincia" />
            <Selector valor={orden} onChange={(v) => poner({ orden: v === (s.letra ? "az" : "vacantes") ? undefined : v })} opciones={ORDENES.map((o) => [o.id, `Orden: ${o.t}`])} etiqueta="Ordenar" />
          </div>
        </div>
      </div>

      {/* 4 · RESULTADOS: tarjetas que entran en cascada, con foco de luz que sigue al cursor */}
      <main ref={lista} className="mx-auto max-w-6xl scroll-mt-56 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3" aria-live="polite">
          <h2 className="font-display text-xl font-bold">
            {s.letra ? <>Empresas con <span className="text-[#1d6ff2]">{s.letra === "#" ? "número o símbolo" : s.letra}</span></> : texto.trim() ? <>Resultados para <span className="text-[#1d6ff2]">«{texto.trim()}»</span></> : "Todas las empresas"}
            <span className="ml-2 text-base font-normal text-muted-foreground">{resultado.length.toLocaleString("es-DO")}</span>
          </h2>
          {hayFiltros && <button type="button" onClick={limpiar} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-muted-foreground ring-1 ring-border hover:text-foreground"><X className="size-4" /> Quitar filtros</button>}
        </div>

        {resultado.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-border bg-white p-10 text-center">
            <Building2 className="mx-auto size-10 text-muted-foreground/50" aria-hidden="true" />
            <p className="mt-3 font-semibold">No encontramos empresas con esa búsqueda.</p>
            <p className="mt-1 text-sm text-muted-foreground">Prueba con otra palabra o <button type="button" onClick={limpiar} className="font-semibold text-[#1557c4] underline">mira todas las empresas</button>.</p>
          </div>
        ) : (
          <ul key={clave} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mostradas.map((f, i) => <Tarjeta key={f.slug} f={f} i={i % POR_PAGINA} />)}
          </ul>
        )}

        {resultado.length > visibles && (
          <div className="mt-8 text-center">
            <button type="button" onClick={() => setVisibles((v) => v + POR_PAGINA)} className="fx-btn h-12 rounded-full border border-border bg-white px-7 text-sm font-bold hover:border-[#0a2f5c]">Ver más empresas ({(resultado.length - visibles).toLocaleString("es-DO")})</button>
          </div>
        )}

        {/* 5 · PARA EMPRESAS: las razones se reparten como cartas desde el centro */}
        <section aria-labelledby="t-aparecer" className="mt-20">
          <div className="fx-reveal text-center">
            <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#7c5cf0]">Para empresas</p>
            <h2 id="t-aparecer" className="mx-auto mt-2 max-w-2xl text-balance font-display text-3xl font-bold tracking-tight text-[#0a2f5c] md:text-4xl">Que el talento te encuentre a ti</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">Cada día, personas de todo el país entran aquí a buscar dónde trabajar. Aparecer es gratis.</p>
          </div>
          <div data-scrub className="fx-deal mt-10 grid gap-4 lg:grid-cols-3">
            {[
              { k: -1, Ico: Eye, t: "Te ven primero", d: "Tu empresa sale en el directorio, en tu perfil público y en las búsquedas de Google con tus vacantes abiertas.", c: "#1d6ff2" },
              { k: 0, Ico: Star, t: "Ganas confianza", d: `Con sueldo y requisitos claros ganas el sello «Empresa que publica claro». ${conSello ? `Ya ${conSello} ${conSello === 1 ? "empresa lo tiene" : "empresas lo tienen"}.` : ""}`, c: "#e0a200" },
              { k: 1, Ico: Users, t: "Recibes mejores candidatos", d: "Quien sabe lo que ofreces aplica con ganas y sabiendo a lo que va. Menos sorpresas en la entrevista.", c: "#0f7a43" },
            ].map(({ k, Ico, t, d: txt, c }) => (
              <div key={t} style={{ "--k": k, "--c": c } as Css} className={`dir-razon relative overflow-hidden rounded-3xl bg-white p-6 ring-1 ring-border ${k === 0 ? "z-10 lg:-translate-y-0" : ""}`}>
                <span className="grid size-12 place-items-center rounded-2xl text-white" style={{ background: c }}><Ico className="size-6" aria-hidden="true" /></span>
                <p className="mt-4 font-display text-xl font-bold text-[#0a2f5c]">{t}</p>
                <p className="mt-2 text-sm text-muted-foreground">{txt}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-10"><EmpresasClarasBanda variante="compacta" /></div>

        {/* 6 · CIERRE: zoom que se abre */}
        <section data-scrub className="fx-zoom relative mt-10 overflow-hidden bg-[#0a2f5c] p-8 text-white md:p-12">
          <div aria-hidden="true" className="pointer-events-none absolute -left-16 -top-16 size-72 rounded-full bg-[#7c5cf0]/35 blur-[90px]" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 right-0 size-72 rounded-full bg-[#ffd84d]/20 blur-[90px]" />
          <div className="relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
            <div className="fx-zoom-text">
              <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.2em] text-[#ffd84d]"><Sparkles className="size-4" aria-hidden="true" /> ¿Tu empresa no aparece?</p>
              <p className="mt-2 max-w-xl font-display text-3xl font-bold leading-tight md:text-4xl">Publica tu vacante gratis y aparece hoy</p>
              <p className="mt-3 max-w-xl text-white/80">¿Ya apareces? Reclama tu perfil, sube tu logo y cuenta por qué vale la pena trabajar contigo.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/empresas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-full bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c]">Publica tu vacante <ArrowRight className="size-4" aria-hidden="true" /></Link>
                <Link to="/vacantes" className="fx-btn inline-flex h-12 items-center gap-2 rounded-full bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/15"><Search className="size-4" aria-hidden="true" /> Busco empleo</Link>
              </div>
            </div>
            <div aria-hidden="true" className="fx-zoom-art relative mx-auto hidden size-44 md:block">
              {nombres.slice(0, 6).map((n, i) => (
                <span key={n} className="absolute" style={{ left: `${50 + 40 * Math.cos((i / 6) * Math.PI * 2)}%`, top: `${50 + 40 * Math.sin((i / 6) * Math.PI * 2)}%`, transform: "translate(-50%,-50%)" }}>
                  <EmpresaAvatar nombre={n} className="size-11 rounded-2xl text-lg ring-2 ring-white/20" />
                </span>
              ))}
              <span className="absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#ffd84d] text-[#0a2f5c] shadow-[0_0_40px_rgb(255_216_77/0.6)]"><Megaphone className="size-7" /></span>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function Selector({ etiqueta, valor, onChange, opciones, todas }: { etiqueta: string; valor: string; onChange: (v: string) => void; opciones: (readonly [string, string])[]; todas?: string }) {
  return (
    <label className={`inline-flex h-9 shrink-0 items-center rounded-full border bg-white px-3 text-sm ${valor && todas ? "border-[#0a2f5c] font-semibold" : "border-border text-foreground/80"}`}>
      <span className="sr-only">{etiqueta}</span>
      <select value={valor} onChange={(e) => onChange(e.target.value)} className="h-full max-w-[11rem] cursor-pointer truncate bg-transparent outline-none">
        {todas && <option value="">{todas}</option>}
        {opciones.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
}

/** Carrusel «Destacadas esta semana»: publican claro, publican directo o tienen vacantes nuevas. */
function Destacadas({ filas }: { filas: FilaDirectorio[] }) {
  const carril = useRef<HTMLUListElement>(null);
  const mover = (dir: number) => { const c = carril.current; if (c) c.scrollBy({ left: dir * Math.min(c.clientWidth * .85, 640), behavior: "smooth" }); };
  return (
    <section aria-labelledby="t-destacadas" className="bg-gradient-to-b from-[#0a2f5c] to-[#f6f8fb] pb-10 pt-2">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[.2em] text-[#ffd84d]"><Flame className="size-4" aria-hidden="true" /> Destacadas esta semana</p>
            <h2 id="t-destacadas" className="mt-1 font-display text-2xl font-bold text-white md:text-3xl">Las que más están contratando</h2>
          </div>
          <div className="hidden gap-2 sm:flex">
            <button type="button" onClick={() => mover(-1)} aria-label="Anteriores" className="grid size-10 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/20"><ChevronLeft className="size-5" /></button>
            <button type="button" onClick={() => mover(1)} aria-label="Siguientes" className="grid size-10 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/20"><ChevronRight className="size-5" /></button>
          </div>
        </div>
        <ul ref={carril} data-fx-seen className="fx-cards -mx-4 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 pt-2 [scrollbar-width:none] sm:mx-0 sm:px-0">
          {filas.map((f, i) => {
            const color = colorDe(f.nombre);
            return (
              <li key={f.slug} className="fx-flip w-[17rem] shrink-0 snap-start sm:w-[19rem]" style={{ animationDelay: `${Math.min(i, 5) * 110}ms` }}>
                <Link to="/empleos/$slug" params={{ slug: f.slug }} className="fx-tilt group relative flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-[0_24px_50px_-30px_rgb(10_47_92/0.7)] ring-1 ring-border">
                  <div className="dir-banda relative h-20" style={{ "--c": color } as Css}>
                    {f.sello && <span className="absolute right-3 top-3"><SelloEmpresa s={f.sello} /></span>}
                  </div>
                  <div className="relative -mt-8 flex flex-1 flex-col px-5 pb-5">
                    <EmpresaAvatar nombre={f.nombre} className="size-16 rounded-2xl text-2xl ring-4 ring-white" />
                    <h3 className="mt-3 line-clamp-1 font-display text-lg font-bold leading-tight group-hover:text-[#1557c4]">{f.nombre}</h3>
                    <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{[f.provincias[0], f.areas[0]].filter(Boolean).join(" · ")}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {f.aliada && <Insignia ico={BadgeCheck} t="Publica directo" c="#1557c4" />}
                      {f.nuevas > 0 && <Insignia ico={Flame} t={`${f.nuevas} ${f.nuevas === 1 ? "nueva" : "nuevas"}`} c="#c2410c" />}
                      {f.conSueldo >= 50 && <Insignia ico={Banknote} t="Dice el sueldo" c="#0f7a43" />}
                    </div>
                    <div className="mt-auto flex items-end justify-between pt-4">
                      <p><span className="font-display text-3xl font-bold text-[#0a2f5c]">{f.vacantes}</span> <span className="text-sm text-muted-foreground">{f.vacantes === 1 ? "vacante" : "vacantes"}</span></p>
                      <span className="grid size-10 place-items-center rounded-full bg-[#1d6ff2] text-white transition-transform group-hover:translate-x-1"><ArrowRight className="size-5" aria-hidden="true" /></span>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Insignia({ ico: Ico, t, c }: { ico: typeof Flame; t: string; c: string }) {
  return <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold" style={{ color: c, background: `color-mix(in srgb, ${c} 10%, white)` }}><Ico className="size-3.5" aria-hidden="true" />{t}</span>;
}

function Tarjeta({ f, i }: { f: FilaDirectorio; i: number }) {
  if (!f.abierta) return <TarjetaSinVacantes f={f} i={i} />;
  const color = colorDe(f.nombre);
  const lugar = [f.provincias[0], f.areas[0]].filter(Boolean).join(" · ");
  return (
    <li className="dir-entra min-w-0" style={{ "--d": `${Math.min(i, 12) * 40}ms` } as CSSProperties}>
      <div className="dir-tarjeta group relative flex h-full flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-border" style={{ "--c": color } as Css}>
        <div className="dir-banda relative h-14">
          <span className="absolute right-3 top-3 flex items-center gap-1.5">
            {f.sello && <SelloEmpresa s={f.sello} />}
            {!f.sello && f.nuevas > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-bold text-[#c2410c]"><Flame className="size-3.5" aria-hidden="true" /> Nuevas</span>}
          </span>
        </div>
        <div className="relative -mt-7 flex flex-1 flex-col px-5 pb-5">
          <div className="flex items-end justify-between gap-3">
            <EmpresaAvatar nombre={f.nombre} className="size-14 rounded-2xl text-2xl ring-4 ring-white" />
            <p className="pb-0.5 text-right"><span className="font-display text-2xl font-bold leading-none text-[#1557c4]">{f.vacantes}</span> <span className="text-xs text-muted-foreground">{f.vacantes === 1 ? "vacante" : "vacantes"}</span></p>
          </div>
          <h3 className="mt-3 flex items-center gap-1.5 font-semibold leading-tight">
            <Link to="/empleos/$slug" params={{ slug: f.slug }} className="truncate after:absolute after:inset-0 after:content-[''] group-hover:text-[#1557c4]">{f.nombre}</Link>
            {f.aliada && <BadgeCheck className="size-4 shrink-0 text-[#1d6ff2]" aria-label="Publica directo con Enlace" />}
          </h3>
          {lugar && <p className="mt-0.5 truncate text-sm text-muted-foreground">{lugar}</p>}
          {f.puestos.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {f.puestos.slice(0, 2).map((p) => <span key={p} className="max-w-full truncate rounded-lg bg-[#f3f6fb] px-2 py-1 text-xs text-foreground/80">{p}</span>)}
              {f.vacantes > 2 && <span className="rounded-lg bg-[#f3f6fb] px-2 py-1 text-xs font-semibold text-muted-foreground">+{f.vacantes - 2}</span>}
            </div>
          )}
          <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-xs">
            {f.nuevas > 0
              ? <span className="inline-flex items-center gap-1.5 font-semibold text-[#15803d]"><span className="size-1.5 rounded-full bg-[#22c55e]" />{f.nuevas === 1 ? "1 nueva" : `${f.nuevas} nuevas`} esta semana</span>
              : <span className="text-muted-foreground">Última {hace(f.ultima)}</span>}
            {f.conSueldo > 0 && <span className="inline-flex items-center gap-1 text-muted-foreground"><Banknote className="size-3.5" aria-hidden="true" />{f.conSueldo}% dice el sueldo</span>}
          </div>
          <div className="relative z-10 mt-4 flex items-center justify-between gap-2 border-t border-border pt-3 text-sm">
            <Link to="/empresa/$id" params={{ id: f.slug }} className="font-semibold text-muted-foreground hover:text-[#0a2f5c] hover:underline">Perfil y opiniones</Link>
            <span className="pointer-events-none inline-flex items-center gap-1 font-bold text-[#1557c4]">Ver vacantes <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
          </div>
        </div>
      </div>
    </li>
  );
}

/** Empresa que ya publicó en Enlace, pero hoy no tiene vacantes abiertas. No muestra vacantes viejas. */
function TarjetaSinVacantes({ f, i }: { f: FilaDirectorio; i: number }) {
  const lugar = [f.provincias[0], f.areas[0]].filter(Boolean).join(" · ");
  const area = f.areas.map((a) => landingsArea.find((l) => l.nombre === a)).find(Boolean);
  return (
    <li className="dir-entra min-w-0" style={{ "--d": `${Math.min(i, 12) * 40}ms` } as CSSProperties}>
      <div className="flex h-full flex-col rounded-3xl bg-white/70 p-5 ring-1 ring-border">
        <div className="flex items-center gap-3">
          <EmpresaAvatar nombre={f.nombre} className="size-12 rounded-2xl text-lg opacity-70" />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold leading-tight text-foreground/80">{f.nombre}</h3>
            {lugar && <p className="mt-0.5 truncate text-sm text-muted-foreground">{lugar}</p>}
          </div>
        </div>
        {f.puestos.length > 0 && <p className="mt-4 line-clamp-2 text-sm text-muted-foreground">Ha buscado: {f.puestos.slice(0, 2).join(", ")}</p>}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-xs">
          {f.portal
            ? <span className="inline-flex items-center gap-1.5 text-muted-foreground"><span className="size-1.5 rounded-full bg-[#22c55e]" />{f.portal.startsWith("mailto:") ? "Recibe CV por correo" : "Recibe CV en su portal"}</span>
            : <span className="inline-flex items-center gap-1.5 text-muted-foreground"><span className="size-1.5 rounded-full bg-muted-foreground/40" />Sin vacantes abiertas ahora</span>}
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
