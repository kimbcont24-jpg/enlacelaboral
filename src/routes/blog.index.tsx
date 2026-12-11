import { createFileRoute, Link } from "@tanstack/react-router";
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Brain, Clock, Feather, FileText, Linkedin, Mail, Search, Sparkles, X } from "lucide-react";

import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { CanalWhatsApp } from "@/components/site/CanalWhatsApp";
import { SigueInstagram } from "@/components/site/SigueInstagram";
import { Etiqueta, Tapa } from "@/components/blog/Tapa";
import { BLOG, CATEGORIAS, linkedinDe, fotoDe, articulosPublicados, categoria, fechaLarga, fraseDe, minutosLectura, textoPlano, type Articulo, type Categoria } from "@/lib/blog";
import { SITIO } from "@/lib/vacantes";

export const Route = createFileRoute("/blog/")({
  loader: async () => ({ articulos: await articulosPublicados() }),
  head: () => ({
    meta: [
      { title: `${BLOG.nombre} · Blog de empleabilidad y Gestión Humana en RD | Enlace Laboral` },
      { name: "description", content: BLOG.descripcion },
      { property: "og:title", content: `${BLOG.nombre} · ${BLOG.lema}` },
      { property: "og:description", content: BLOG.descripcion },
      { property: "og:url", content: `${SITIO}/blog` },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: `${SITIO}/blog` }],
  }),
  component: BlogInicio,
});

const AUTORA = "Kimberly Contreras";
const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const dosCifras = (n: number) => String(n).padStart(2, "0");

/* Manifiesto: cada palabra se enciende al bajar. Las marcadas con * salen en celeste. */
const MANIFIESTO = "Buscar empleo no debería sentirse como *adivinar. Detrás de cada vacante hay un proceso con reglas que casi nadie explica. Aquí te lo cuento *desde *adentro: con *psicología, con *datos y sin promesas vacías.";

const PILARES = [
  { Icono: BookOpen, t: "Desde adentro", d: "Diez años del otro lado de la mesa, leyendo CV, entrevistando y decidiendo. Te cuento lo que pasa cuando tú no estás en la sala." },
  { Icono: Brain, t: "Con mirada psicológica", d: "La espera, el rechazo y la ansiedad también son parte de la búsqueda. Entenderlos te ayuda a seguir con la cabeza clara." },
  { Icono: FileText, t: "Con fuentes", d: "Cada dato lleva su investigación citada. Nada de estadísticas inventadas ni frases motivacionales vacías." },
];

/* ─────────────── Efectos (sin librerías) ─────────────── */
function useEfectos(raiz: React.RefObject<HTMLDivElement | null>, hero: React.RefObject<HTMLElement | null>, monta: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = raiz.current;
    if (!root) return;
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const limpiar: (() => void)[] = [];

    // Números que cuentan
    root.querySelectorAll<HTMLElement>("[data-cuenta]").forEach((el) => {
      const meta = Number(el.dataset.cuenta);
      if (quieto || !meta) { el.textContent = String(meta); return; }
      el.textContent = "0";
      const io = new IntersectionObserver(([e]) => {
        if (!e?.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const paso = (t: number) => { const k = Math.min(1, (t - t0) / 1500); el.textContent = String(Math.round(meta * (1 - (1 - k) ** 3))); if (k < 1) requestAnimationFrame(paso); };
        setTimeout(() => requestAnimationFrame(paso), 700);
      });
      io.observe(el);
      limpiar.push(() => io.disconnect());
    });

    if (quieto) {
      root.querySelectorAll<HTMLElement>("[data-scrub]").forEach((el) => el.style.setProperty("--p", "1"));
      return () => limpiar.forEach((f) => f());
    }

    // Aparecer al bajar
    root.classList.add("eb-anim");
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    root.querySelectorAll("[data-eb]:not(.is-in), .eb-rejilla:not(.is-in)").forEach((el) => io.observe(el));
    limpiar.push(() => io.disconnect());

    // Motor de scroll (--p de 0 a 1) + portada pegada
    const scrubs = [...root.querySelectorAll<HTMLElement>("[data-scrub]")];
    const h = hero.current;
    const m = monta.current;
    let raf = 0;
    const dibujar = () => {
      raf = 0;
      const vh = innerHeight;
      for (const el of scrubs) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) continue;
        const p = el.dataset.scrub === "pasos" ? (vh * 0.85 - r.top) / (r.height * 0.9 + vh * 0.15) : (vh - r.top) / (vh * 0.7);
        el.style.setProperty("--p", Math.max(0, Math.min(1, p)).toFixed(3));
      }
      if (h && m) {
        const k = Math.max(0, Math.min(1, (vh - m.getBoundingClientRect().top) / vh));
        h.style.setProperty("--eb-tapa", k.toFixed(3));
        h.style.transform = k ? `scale(${(1 - k * 0.07).toFixed(4)})` : "";
      }
    };
    const pedir = () => { if (!raf) raf = requestAnimationFrame(dibujar); };
    const colocar = () => {
      if (h) { h.style.position = "sticky"; h.style.top = `${Math.min(0, innerHeight - h.offsetHeight)}px`; }
      dibujar();
    };
    colocar();
    const ro = h ? new ResizeObserver(colocar) : null;
    if (h && ro) ro.observe(h);
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", colocar);
    limpiar.push(() => { removeEventListener("scroll", pedir); removeEventListener("resize", colocar); ro?.disconnect(); cancelAnimationFrame(raf); if (h) { h.style.position = ""; h.style.top = ""; h.style.transform = ""; } });

    return () => limpiar.forEach((f) => f());
  }, [raiz, hero, monta]);
}

/* Tarjeta que se inclina con el cursor */
const inclinar = (e: React.PointerEvent<HTMLElement>) => {
  if (e.pointerType !== "mouse") return;
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  const y = (e.clientY - r.top) / r.height;
  el.style.setProperty("--ry", `${(x - 0.5) * 8}deg`);
  el.style.setProperty("--rx", `${(0.5 - y) * 8}deg`);
  el.style.setProperty("--gx", `${x * 100}%`);
  el.style.setProperty("--gy", `${y * 100}%`);
};
const soltar = (e: React.PointerEvent<HTMLElement>) => { e.currentTarget.style.setProperty("--rx", "0deg"); e.currentTarget.style.setProperty("--ry", "0deg"); };

/* ─────────────── Piezas ─────────────── */
/* `degrade`: cada letra toma un tono, de blanco a celeste (el texto con background-clip no se pinta en letras animadas). */
function Letras({ texto, desde = 0, degrade = false }: { texto: string; desde?: number; degrade?: boolean }) {
  const letras = [...texto];
  return (
    <span aria-hidden="true" className="eb-palabra">
      {letras.map((l, i) => {
        const k = letras.length > 1 ? i / (letras.length - 1) : 0;
        const color = degrade ? `color-mix(in srgb, #cc9cff ${Math.round(k * 100)}%, #ffffff)` : undefined;
        return <span key={i} className="eb-letra" style={{ "--i": desde + i, color } as React.CSSProperties}>{l}</span>;
      })}
    </span>
  );
}

function Meta({ a, claro = false }: { a: Articulo; claro?: boolean }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] ${claro ? "text-white/70" : "text-muted-foreground"}`}>
      <span className="font-semibold">{a.autor}</span>
      <span aria-hidden="true">·</span>
      <span>{fechaLarga(a.publicado_at)}</span>
      <span aria-hidden="true">·</span>
      <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden="true" />{minutosLectura(a.contenido)} min</span>
    </p>
  );
}

function Tarjeta({ a, n, ancha = false }: { a: Articulo; n: number; ancha?: boolean }) {
  return (
    <Link
      to="/blog/$slug"
      params={{ slug: a.slug }}
      onPointerMove={inclinar}
      onPointerLeave={soltar}
      className={`eb-inclina group relative flex overflow-hidden rounded-[1.75rem] bg-white ring-1 ring-[#1b0b33]/10 ${ancha ? "flex-col md:col-span-2 md:flex-row" : "flex-col"}`}
    >
      <Tapa titulo={a.titulo} cat={a.categoria} portada={a.portada} frase={fraseDe(a.contenido)} variante={n} grande={ancha} className={ancha ? "aspect-[16/10] md:aspect-auto md:w-[55%]" : "aspect-[16/10]"} />
      <div className={`relative flex flex-1 flex-col ${ancha ? "p-6 md:p-9" : "p-5 md:p-6"}`}>
        <span aria-hidden="true" className="eb-serif absolute right-5 top-2 text-[3.4rem] italic leading-none text-[#1b0b33]/[0.08] md:right-6">{dosCifras(n)}</span>
        <Etiqueta cat={a.categoria} className="self-start" />
        <h3 className={`mt-4 text-balance font-extrabold leading-snug tracking-tight text-[#1b0b33] group-hover:text-[#6d1fc4] ${ancha ? "font-display text-[1.55rem] md:text-[2rem] md:leading-[1.12]" : "text-[1.28rem]"}`}>{a.titulo}</h3>
        {a.bajada && <p className={`mt-3 text-muted-foreground ${ancha ? "eb-serif text-[1.3rem] italic leading-snug text-[#4a3a66]" : "line-clamp-3 text-[15px] leading-relaxed"}`}>{textoPlano(a.bajada)}</p>}
        <div className="mt-auto flex items-end justify-between gap-3 pt-6">
          <Meta a={a} />
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#1b0b33] text-white transition duration-300 group-hover:rotate-45 group-hover:bg-[#8a35e0]"><ArrowUpRight className="size-4" /></span>
        </div>
      </div>
    </Link>
  );
}

/* ─────────────── Página ─────────────── */
function BlogInicio() {
  const { articulos } = Route.useLoaderData();
  const [tema, setTema] = useState<Categoria | "todos">("todos");
  const [q, setQ] = useState("");
  const raiz = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  const montaRef = useRef<HTMLElement>(null);
  useEfectos(raiz, heroRef, montaRef);

  const portada = useMemo(() => articulos.find((a) => a.destacado) ?? articulos[0], [articulos]);
  const lista = useMemo(() => {
    const b = sinTildes(q.trim());
    return articulos.filter((a) => (tema === "todos" || a.categoria === tema) && (!b || sinTildes(`${a.titulo} ${a.bajada} ${a.contenido} ${a.etiquetas.join(" ")}`).includes(b)));
  }, [articulos, tema, q]);
  const filtrando = tema !== "todos" || !!q.trim();
  const resto = filtrando ? lista : lista.filter((a) => a.id !== portada?.id);
  const conteo = (c: Categoria) => articulos.filter((a) => a.categoria === c).length;
  const temasConArticulos = new Set(articulos.map((a) => a.categoria)).size;
  const palabras = MANIFIESTO.split(" ");
  const foto = fotoDe(AUTORA);
  const linkedin = linkedinDe(AUTORA);

  const irALista = () => document.getElementById("articulos")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div ref={raiz} className="min-h-screen bg-[#0d0520] text-foreground">
      <Header />

      {/* 1 · PORTADA: el título se escribe solo y los renglones se dibujan */}
      <header ref={heroRef} className="eb-hero relative isolate z-[1] flex min-h-[calc(100svh-64px)] flex-col justify-center overflow-hidden eb-cosmos px-4 pb-28 pt-14 text-white sm:px-6 md:pt-16">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="eb-mancha absolute -left-40 top-0 size-[40rem] rounded-full bg-[#9d50fa]/30 blur-[130px]" />
          <div className="eb-mancha absolute -right-40 bottom-[-10rem] size-[36rem] rounded-full bg-[#22c7db]/15 blur-[130px]" style={{ animationDelay: "-7s" }} />
          {Array.from({ length: 16 }, (_, i) => <span key={i} className="eb-renglon" style={{ top: `${4 + i * 6.2}%`, animationDelay: `${i * 70}ms` }} />)}
          <span className="absolute bottom-0 left-[7%] top-0 w-px bg-[#ff6b8b]/20" />
          <span className="eb-serif absolute -right-6 -top-24 select-none text-[30rem] italic leading-none text-white/[0.035] md:text-[44rem]">“</span>
        </div>

        <div className="mx-auto w-full max-w-7xl">
          <p className="eb-sube flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-white/75" style={{ animationDelay: ".05s" }}>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 font-semibold text-white ring-1 ring-white/15"><Feather className="size-4 text-[#cc9cff]" aria-hidden="true" /> {BLOG.lema}</span>
            <span className="hidden h-px w-10 bg-white/30 sm:block" aria-hidden="true" />
            <span>Escribe <strong className="font-semibold text-white">{AUTORA}</strong>, especialista en empleabilidad</span>
          </p>

          <h1 aria-label={BLOG.nombre} className="mt-8 leading-[0.86] tracking-[-0.04em] md:mt-10">
            <span className="block font-display text-[clamp(3.6rem,13vw,11.5rem)] font-extrabold"><Letras texto="Entre" /></span>
            <span className="relative mt-1 block pl-[8vw] md:pl-[14vw]">
              <span aria-hidden="true" className="eb-mano eb-sube absolute -top-2 right-0 hidden rotate-[-6deg] text-[2rem] leading-none text-[#e4f35b] lg:block" style={{ animationDelay: "1.6s" }}>escrito desde<br />Gestión Humana ✦</span>
              <span className="eb-serif text-[clamp(4.4rem,16vw,14.5rem)] italic"><Letras texto="líneas" desde={5} degrade /></span>
              <svg aria-hidden="true" viewBox="0 0 600 60" fill="none" className="eb-trazo absolute -bottom-2 left-[8vw] w-[min(78vw,640px)] md:left-[14vw]">
                <path pathLength={1} d="M6 34 C 120 14, 260 12, 420 24 S 570 40, 594 22" stroke="#8a35e0" strokeWidth="9" strokeLinecap="round" />
                <path pathLength={1} d="M40 52 C 160 38, 300 38, 430 46" stroke="#22c7db" strokeWidth="6" strokeLinecap="round" />
              </svg>
            </span>
          </h1>

          <div className="mt-12 grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-end">
            <div className="eb-sube" style={{ animationDelay: "1.1s" }}>
              <p className="eb-serif max-w-2xl text-[1.65rem] italic leading-[1.25] text-white/90 md:text-[2.1rem]">Lo que nadie te explica de buscar empleo en República Dominicana, contado por quien está del otro lado de la mesa.</p>
              <label className="mt-8 flex max-w-xl items-center gap-3 rounded-2xl bg-white/95 px-4 py-3.5 text-[#1b0b33] shadow-[0_24px_60px_-20px_rgb(0_0_0/0.7)] ring-4 ring-white/10">
                <Search className="size-5 shrink-0 text-[#6b6280]" aria-hidden="true" />
                <span className="sr-only">Buscar en el blog</span>
                <input value={q} onChange={(e) => { setQ(e.target.value); if (e.target.value.length === 1) irALista(); }} placeholder="Busca: entrevista, rechazo, salario, IA…" className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[#6b6280]" />
                {q && <button type="button" onClick={() => setQ("")} aria-label="Borrar búsqueda"><X className="size-4" /></button>}
              </label>
            </div>

            <dl className="eb-sube grid grid-cols-3 divide-x divide-white/15 rounded-3xl bg-white/[0.06] py-5 ring-1 ring-white/10 backdrop-blur-sm" style={{ animationDelay: "1.3s" }}>
              {[
                { n: 10, t: "años en Gestión Humana" },
                { n: articulos.length, t: articulos.length === 1 ? "artículo publicado" : "artículos publicados" },
                { n: temasConArticulos || CATEGORIAS.length, t: temasConArticulos ? "temas abiertos" : "temas" },
              ].map((d) => (
                <div key={d.t} className="px-3 text-center md:px-5">
                  <dd className="font-display text-[2.2rem] font-extrabold leading-none text-white md:text-[3rem]"><span data-cuenta={d.n}>{d.n}</span></dd>
                  <dt className="mt-2 text-[12px] leading-tight text-white/65 md:text-sm">{d.t}</dt>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <button type="button" onClick={irALista} className="absolute bottom-14 left-1/2 hidden xl:bottom-10 -translate-x-1/2 flex-col items-center gap-2 text-[11px] font-bold uppercase tracking-[0.25em] text-white/55 hover:text-white md:flex">
          Baja y lee
          <span className="relative h-10 w-px overflow-hidden bg-white/15"><span className="eb-pista absolute inset-0 bg-[#cc9cff]" /></span>
        </button>
      </header>

      {/* 2 · DESTACADO: se monta sobre la portada y la tapa se levanta */}
      <section ref={montaRef} className="eb-monta eb-papel relative z-[2] px-4 pb-20 pt-16 sm:px-6 md:pb-28 md:pt-24">
        <div className="mx-auto max-w-7xl">
          {portada && !filtrando ? (
            <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
              <div data-scrub className="eb-levanta">
                <Link to="/blog/$slug" params={{ slug: portada.slug }} className="group relative block overflow-hidden rounded-[2rem] shadow-[0_50px_100px_-45px_rgb(27_11_51/0.8)] ring-1 ring-[#1b0b33]/10">
                  <Tapa titulo={portada.titulo} cat={portada.categoria} portada={portada.portada} frase={fraseDe(portada.contenido)} grande variante={1} className="aspect-[4/5] transition duration-700 group-hover:scale-[1.02] sm:aspect-[5/4] lg:aspect-[4/5]" />
                  <span className="eb-sticker absolute left-5 top-5 bg-[#e4f35b] text-[#1b0b33]" style={{ "--r": "-4deg" } as React.CSSProperties}>Para leer hoy</span>
                </Link>
              </div>
              <div data-eb="der">
                <p className="eb-mano text-[2rem] leading-none text-[#8a35e0]">El artículo de portada ↓</p>
                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <Etiqueta cat={portada.categoria} />
                  {portada.publicado_at && Date.now() - new Date(portada.publicado_at).getTime() < 15 * 864e5 && <span className="eb-sticker bg-[#e4f35b] text-[#1b0b33]" style={{ "--r": "-6deg" } as React.CSSProperties}>Nueva</span>}
                  {/### Fuentes/i.test(portada.contenido) && <span className="eb-sticker bg-[#cc9cff] text-[#1b0b33]" style={{ "--r": "3deg" } as React.CSSProperties}>Con fuentes</span>}
                  {minutosLectura(portada.contenido) >= 8 && <span className="eb-sticker bg-[#22c7db] text-[#1b0b33]" style={{ "--r": "-2deg" } as React.CSSProperties}>Lectura larga</span>}
                </div>
                <h2 className="mt-4 text-balance font-display text-[2.1rem] font-extrabold leading-[1.05] tracking-[-0.02em] text-[#1b0b33] md:text-[3.3rem]">{portada.titulo}</h2>
                {portada.bajada && <p className="eb-serif mt-5 text-[1.5rem] italic leading-snug text-[#4a3a66] md:text-[1.8rem]">{textoPlano(portada.bajada)}</p>}
                <div className="mt-7 flex items-center gap-3">
                  {fotoDe(portada.autor) ? <img src={fotoDe(portada.autor)!} alt="" width={48} height={48} className="size-12 rounded-full object-cover ring-2 ring-[#8a35e0]" /> : <span className="grid size-12 place-items-center rounded-full bg-[#1b0b33] text-sm font-bold text-white">EL</span>}
                  <Meta a={portada} />
                </div>
                <Link to="/blog/$slug" params={{ slug: portada.slug }} className="fx-btn mt-8 inline-flex h-13 items-center gap-2 rounded-2xl bg-[#1b0b33] px-7 py-4 text-base font-bold text-white hover:bg-[#6d1fc4]">
                  Leer el artículo <ArrowRight className="size-5" />
                </Link>
              </div>
            </div>
          ) : (
            <div data-eb className="text-center">
              <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-[#8a35e0]">Buscando en {BLOG.nombre}</p>
              <p className="eb-serif mt-3 text-[2rem] italic text-[#1b0b33]">Tus resultados están justo abajo.</p>
            </div>
          )}
        </div>
      </section>

      {/* 3 · MANIFIESTO: las palabras se encienden al bajar; los pilares levantan su cortina */}
      <section className="relative z-[2] overflow-hidden eb-cosmos px-4 py-24 text-white sm:px-6 md:py-36">
        <span aria-hidden="true" className="pointer-events-none absolute -left-20 top-10 size-[30rem] rounded-full bg-[#8a35e0]/30 blur-[140px]" />
        <div className="relative mx-auto max-w-6xl">
          <p className="flex items-center gap-3 text-xs font-extrabold uppercase tracking-[0.25em] text-[#cc9cff]"><Sparkles className="size-4" aria-hidden="true" />Por qué existe este blog</p>
          <h2 data-scrub="pasos" aria-label={MANIFIESTO.replaceAll("*", "")} className="eb-palabras eb-serif mt-8 text-[2.3rem] leading-[1.15] md:text-[4.2rem] md:leading-[1.08]" style={{ "--n": palabras.length } as React.CSSProperties}>
            {palabras.map((w, i) => (
              <span key={i} aria-hidden="true" className={w.startsWith("*") ? "eb-clave italic" : undefined} style={{ "--i": i } as React.CSSProperties}>{w.replace("*", "")}{" "}</span>
            ))}
          </h2>
          <div className="mt-16 grid gap-5 md:mt-24 md:grid-cols-3">
            {PILARES.map(({ Icono, t, d }, i) => (
              <article key={t} data-eb className="eb-cortina rounded-[1.75rem] bg-white/[0.06] p-7 ring-1 ring-white/10 md:p-8" style={{ "--d": `${i * 140}ms` } as React.CSSProperties}>
                <span className="grid size-12 place-items-center rounded-2xl bg-[#8a35e0] shadow-lg shadow-[#8a35e0]/30"><Icono className="size-6" aria-hidden="true" /></span>
                <h3 className="mt-6 font-display text-xl font-extrabold">{t}</h3>
                <p className="mt-3 leading-relaxed text-white/75">{d}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4 · TEMAS: cinta que corre + filtros fijos */}
      <section id="articulos" aria-label="Temas del blog" className="eb-papel relative z-[2] scroll-mt-16 pt-16 md:pt-20">
        <div className="eb-cinta" aria-hidden="true">
          <ul className="py-2">
            {[...CATEGORIAS, ...CATEGORIAS].map((c, i) => (
              <li key={i} className="flex shrink-0 items-center gap-6 pr-6 font-display text-[2.6rem] font-extrabold tracking-tight md:text-[4.5rem]">
                <span className={i % 2 ? "eb-hueco" : "text-[#1b0b33]"}>{c.t}</span>
                <span className="size-3 rounded-full md:size-4" style={{ background: c.color }} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="relative z-[2]">
      <nav aria-label="Filtrar por tema" className="eb-papel sticky top-16 z-20 border-b border-[#1b0b33]/10 backdrop-blur">
        <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-3 sm:px-6 [scrollbar-width:none]">
          <button type="button" aria-pressed={tema === "todos"} onClick={() => setTema("todos")} className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition ${tema === "todos" ? "bg-[#1b0b33] text-white" : "bg-white ring-1 ring-border hover:ring-[#8a35e0]"}`}>Todo</button>
          {CATEGORIAS.map((c) => {
            const activo = tema === c.id;
            return (
              <button key={c.id} type="button" aria-pressed={activo} onClick={() => setTema(activo ? "todos" : c.id)} className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition ${activo ? "text-white" : "bg-white ring-1 ring-border hover:ring-[var(--c)]"}`} style={{ "--c": c.color, ...(activo ? { background: c.color } : {}) } as React.CSSProperties}>
                <span className="size-2 rounded-full" style={{ background: activo ? "#fff" : c.color }} />{c.t}{conteo(c.id) > 0 && <span className={`text-xs ${activo ? "text-white/80" : "text-muted-foreground"}`}>{conteo(c.id)}</span>}
              </button>
            );
          })}
        </div>
      </nav>

      {/* 5 · ARTÍCULOS: tarjetas que se voltean al entrar y se inclinan con el cursor */}
      <main className="eb-papel relative z-[2] px-4 pb-24 pt-12 sm:px-6 md:pt-16">
        <div className="mx-auto max-w-7xl">
          {articulos.length === 0 ? (
            <div className="mx-auto max-w-xl rounded-[2rem] border border-dashed border-border bg-white p-10 text-center">
              <Feather className="mx-auto size-10 text-[#8a35e0]" aria-hidden="true" />
              <h2 className="mt-4 font-display text-2xl font-extrabold text-[#1b0b33]">Los primeros artículos vienen en camino</h2>
              <p className="mt-2 text-muted-foreground">Mientras tanto, revisa las guías cortas para tu búsqueda de empleo.</p>
              <Link to="/recursos" className="btn-aplicar mt-6 inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm">Ver guías <ArrowRight className="size-4" /></Link>
            </div>
          ) : (
            <>
              <div data-eb className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-[#8a35e0]">{filtrando ? "Resultados" : "Lo más reciente"}</p>
                  <h2 className="mt-2 font-display text-[2rem] font-extrabold tracking-tight text-[#1b0b33] md:text-[2.8rem]">
                    {tema !== "todos" ? categoria(tema).t : q.trim() ? `«${q.trim()}»` : <>Para leer <span className="eb-serif font-normal italic text-[#8a35e0]">con calma</span></>}
                  </h2>
                  {tema !== "todos" && <p className="mt-1 text-muted-foreground">{categoria(tema).d}</p>}
                </div>
                <p className="text-sm text-muted-foreground">{lista.length} {lista.length === 1 ? "artículo" : "artículos"}</p>
              </div>
              {resto.length === 0 ? (
                <p className="mt-10 rounded-2xl bg-white p-8 text-center text-muted-foreground ring-1 ring-border">{filtrando ? "No hay artículos con esa búsqueda todavía." : "Por ahora solo está el artículo de portada. Pronto habrá más."}</p>
              ) : (
                <div key={`${tema}-${q}`} className="eb-rejilla mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {resto.map((a, i) => (
                    <div key={a.id} className={i === 0 && resto.length > 2 ? "md:col-span-2 flex" : "flex"} style={{ "--k": Math.min(i, 6) } as React.CSSProperties}>
                      <Tarjeta a={a} n={i + 1} ancha={i === 0 && resto.length > 2} />
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </main>
      </div>

      {/* 6 · QUIÉN ESCRIBE: la autora entra por los lados, con un aro de luz */}
      <section aria-labelledby="quien" className="relative z-[2] overflow-hidden bg-gradient-to-br from-[#2e0650] via-[#1b0b33] to-[#0d0520] px-4 py-24 text-white sm:px-6 md:py-32">
        <span aria-hidden="true" className="eb-serif pointer-events-none absolute -bottom-40 -left-10 select-none text-[26rem] italic leading-none text-white/[0.03]">K</span>
        <span aria-hidden="true" className="pointer-events-none absolute right-0 top-0 size-[34rem] rounded-full bg-[#6d28d9]/20 blur-[140px]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div data-eb="izq" className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <span className="eb-aro relative rounded-full p-[4px] shadow-[0_30px_80px_-20px_rgb(138_53_224/0.6)]">
              {foto
                ? <img src={foto} alt={AUTORA} width={320} height={320} loading="lazy" className="size-44 rounded-full object-cover ring-[6px] ring-[#0d0520] md:size-52" />
                : <span className="grid size-44 place-items-center rounded-full bg-[#1b0b33] font-display text-4xl font-extrabold ring-[6px] ring-[#0d0520]">KC</span>}
              <span aria-hidden="true" className="absolute bottom-3 right-3 grid size-10 place-items-center rounded-full bg-[#0a66c2] ring-4 ring-[#0d0520]"><Linkedin className="size-4" /></span>
            </span>
            <p className="eb-serif mt-8 text-[2.6rem] italic leading-none text-white md:text-[3.2rem]">{AUTORA}</p>
            <p className="mt-3 text-sm font-bold uppercase tracking-[0.2em] text-[#cc9cff]">Especialista en empleabilidad</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5 lg:justify-start">
              <span className="eb-sticker bg-[#ff9fd6] text-[#1b0b33]" style={{ "--r": "-4deg" } as React.CSSProperties}>Psicología org.</span>
              <span className="eb-sticker bg-white text-[#1b0b33]" style={{ "--r": "3deg" } as React.CSSProperties}>Santo Domingo</span>
              <span className="eb-sticker bg-[#e4f35b] text-[#1b0b33]" style={{ "--r": "-2deg" } as React.CSSProperties}>People Analytics</span>
            </div>
          </div>

          <div data-eb="der">
            <p id="quien" className="flex items-center gap-3 text-xs font-extrabold uppercase tracking-[0.25em] text-[#cc9cff]"><span className="h-px w-10 bg-[#cc9cff]" aria-hidden="true" />Quién escribe</p>
            <h2 className="mt-5 text-balance font-display text-[1.9rem] font-extrabold leading-[1.1] tracking-tight md:text-[2.7rem]">Psicóloga organizacional. Diez años decidiendo quién pasa a la siguiente etapa.</h2>
            <p className="mt-6 text-lg leading-relaxed text-white/75">Escribo sobre lo que veo todos los días del otro lado del proceso: cómo se lee un CV en segundos, qué se busca en una entrevista, por qué a veces nadie responde. También sobre cómo los datos y la IA pueden ayudar sin quitarle el lugar al criterio humano.</p>
            <ul className="mt-8 grid gap-3">
              {[
                "Diez años en Gestión Humana, en distintos sectores y empresas del país",
                "Reclutamiento y selección, de puestos operativos a gerenciales",
                "Maestría en Dirección de Personas y People Analytics con IA (en curso)",
              ].map((t, i) => (
                <li key={t} className="flex items-start gap-4 rounded-2xl bg-white/[0.05] px-5 py-4 ring-1 ring-white/10">
                  <span className="eb-serif text-[1.6rem] italic leading-none text-[#cc9cff]">{dosCifras(i + 1)}</span>
                  <span className="pt-0.5 text-white/85">{t}</span>
                </li>
              ))}
            </ul>
            <div className="mt-9 flex flex-wrap gap-3">
              {linkedin && (
                <a href={linkedin} target="_blank" rel="noopener noreferrer me" className="fx-btn inline-flex h-12 items-center gap-2 rounded-2xl bg-white px-6 text-sm font-bold text-[#1b0b33] hover:bg-[#f3ecff]">
                  <Linkedin className="size-4 text-[#0a66c2]" /> Sígueme en LinkedIn
                </a>
              )}
              <a href="mailto:info@enlacelaboralrd.com?subject=Pregunta%20para%20Entre%20l%C3%ADneas" className="inline-flex h-12 items-center gap-2 rounded-2xl px-6 text-sm font-bold text-white ring-1 ring-white/25 hover:bg-white/10">
                <Mail className="size-4" /> Propón un tema
              </a>
            </div>
            <p className="mt-3 text-sm text-white/55">Tu pregunta sobre la búsqueda de empleo puede ser el próximo artículo.</p>
          </div>
        </div>
      </section>

      {/* 7 · CIERRE: el bloque se abre al llegar */}
      <section className="eb-papel relative z-[2] px-4 py-20 sm:px-6 md:py-28">
        <div data-scrub className="eb-zoom relative mx-auto max-w-6xl overflow-hidden bg-gradient-to-br from-[#1b0b33] via-[#4c1d95] to-[#8a35e0] px-6 py-14 text-white shadow-[0_50px_100px_-50px_rgb(46_6_80/0.9)] md:px-14 md:py-20">
          <span aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-[28rem] rounded-[999px] border-[44px] border-white/[0.07]" />
          <div className="eb-zoom-texto relative grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-[#cc9cff]">Del artículo a la acción</p>
              <h2 className="mt-4 text-balance font-display text-[2rem] font-extrabold leading-[1.08] md:text-[3rem]">Leer te prepara. <span className="eb-serif font-normal italic text-[#e9deff]">Aplicar te mueve.</span></h2>
              <p className="mt-5 max-w-xl text-lg text-white/80">Vacantes revisadas, con salario cuando la empresa lo comparte. Aplicar es gratis, y puedes armar tu CV aquí mismo.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/vacantes" className="fx-btn inline-flex h-12 items-center gap-2 rounded-2xl bg-white px-6 text-sm font-bold text-[#1b0b33]">Ver vacantes <ArrowRight className="size-4" /></Link>
                <Link to="/cv" className="inline-flex h-12 items-center gap-2 rounded-2xl px-6 text-sm font-bold text-white ring-1 ring-white/30 hover:bg-white/10">Crear mi CV gratis</Link>
              </div>
            </div>
            <div className="rounded-[1.75rem] bg-white/10 p-7 ring-1 ring-white/15 backdrop-blur">
              <p className="font-display text-lg font-extrabold">Recibe lo nuevo sin buscarlo</p>
              <p className="mb-5 mt-2 text-white/75">Vacantes y artículos nuevos en el canal de Enlace Laboral.</p>
              <CanalWhatsApp variante="boton" />
              <SigueInstagram variante="boton" className="mt-2" />
            </div>
          </div>
        </div>
        <p className="mx-auto mt-10 flex max-w-6xl items-center justify-center gap-2 text-sm text-muted-foreground"><ArrowDown className="size-4 rotate-180" aria-hidden="true" /><button type="button" onClick={() => scrollTo({ top: 0, behavior: "smooth" })} className="font-semibold hover:text-[#1b0b33]">Volver arriba</button></p>
      </section>

      <div className="relative z-[2] bg-background"><Footer /></div>
    </div>
  );
}
