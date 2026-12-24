import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import type React from "react";
import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, Bot, Brain, Clock, Feather, FileText, Linkedin, Mail, Search, X } from "lucide-react";

import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { CanalWhatsApp } from "@/components/site/CanalWhatsApp";
import { SigueInstagram } from "@/components/site/SigueInstagram";
import { Etiqueta, Tapa } from "@/components/blog/Tapa";
import { LOGO_BROCHE, LOGO_CABEZA, LOGO_CUERPO, LOGO_MALETIN, LOGO_VIEWBOX } from "@/components/site/logo-paths";
import { BLOG, CATEGORIAS, linkedinDe, fotoDe, articulosPublicados, categoria, fechaLarga, resumir, textoPlano, type Categoria, type Resumen } from "@/lib/blog";
import { SITIO } from "@/lib/vacantes";
import { Anuncio } from "@/components/site/Anuncio";

export const Route = createFileRoute("/blog/")({
  loader: async () => ({ articulos: (await articulosPublicados()).map(resumir) }),
  head: () => ({
    meta: [
      { title: `${BLOG.nombre} · Blog de empleabilidad y Gestión Humana en RD | Enlace Laboral` },
      ...metaImagen(imagenPagina("blog"), "Entre líneas, el blog de Enlace Laboral"), { name: "description", content: BLOG.descripcion },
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
/* Fichas de «Quiénes escriben» */
const FICHA = "flex flex-col items-start rounded-[1.75rem] bg-white p-7 ring-1 ring-[#1b0b33]/10";
const NOMBRE = "mt-5 font-display text-xl font-extrabold text-[#1b0b33]";
const PAPEL = "mt-1 text-sm font-bold text-[#6d1fc4]";

const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const dosCifras = (n: number) => String(n).padStart(2, "0");

const PARA_QUE = "Aquí explicamos cómo funciona un proceso de selección en República Dominicana. Qué se revisa en tu CV, qué se evalúa en la entrevista, cuánto se paga en cada puesto y cuáles son tus derechos según el Código de Trabajo.";

const PILARES = [
  { Icono: BookOpen, t: "Reclutamiento", d: "Cómo se revisa un CV, a quién se llama a entrevista y qué pasa después." },
  { Icono: Brain, t: "Psicología", d: "La espera, el rechazo y la ansiedad de buscar empleo, explicados desde la psicología." },
  { Icono: FileText, t: "Datos con fuente", d: "Cada dato lleva la investigación de donde sale, citada al final del artículo." },
];

/* ─────────────── Piezas ─────────────── */
function Meta({ a, claro = false }: { a: Resumen; claro?: boolean }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] ${claro ? "text-white/70" : "text-muted-foreground"}`}>
      <span className="font-semibold">{a.autor}</span>
      <span aria-hidden="true">·</span>
      <span>{fechaLarga(a.publicado_at)}</span>
      <span aria-hidden="true">·</span>
      <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden="true" />{a.minutos} min</span>
    </p>
  );
}

function Tarjeta({ a, n, ancha = false }: { a: Resumen; n: number; ancha?: boolean }) {
  return (
    <Link
      to="/blog/$slug"
      params={{ slug: a.slug }}
      className={`group relative flex overflow-hidden rounded-[1.75rem] bg-white ring-1 ring-[#1b0b33]/10 transition-transform duration-200 hover:-translate-y-1 ${ancha ? "flex-col md:col-span-2 md:flex-row" : "flex-col"}`}
    >
      <Tapa titulo={a.titulo} cat={a.categoria} portada={a.portada} etiquetas={a.etiquetas} className={ancha ? "aspect-[16/10] md:aspect-auto md:w-[55%]" : "aspect-[16/10]"} />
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
  // El texto completo de los artículos no viaja con la página: se pide una sola vez, cuando alguien va a buscar.
  const [textos, setTextos] = useState<Record<string, string>>({});
  const pedidos = useRef(false);
  const prepararBusqueda = () => {
    if (pedidos.current) return;
    pedidos.current = true;
    articulosPublicados()
      .then((t) => setTextos(Object.fromEntries(t.map((a) => [a.id, a.contenido]))))
      .catch(() => { pedidos.current = false; });
  };

  const portada = useMemo(() => articulos.find((a) => a.destacado) ?? articulos[0], [articulos]);
  const lista = useMemo(() => {
    const b = sinTildes(q.trim());
    return articulos.filter((a) => (tema === "todos" || a.categoria === tema) && (!b || sinTildes(`${a.titulo} ${a.bajada} ${textos[a.id] ?? ""} ${a.etiquetas.join(" ")}`).includes(b)));
  }, [articulos, tema, q, textos]);
  const filtrando = tema !== "todos" || !!q.trim();
  const resto = filtrando ? lista : lista.filter((a) => a.id !== portada?.id);
  const conteo = (c: Categoria) => articulos.filter((a) => a.categoria === c).length;
  const foto = fotoDe(AUTORA);
  const linkedin = linkedinDe(AUTORA);

  const irALista = () => document.getElementById("articulos")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="min-h-screen bg-[#faf9ff] text-foreground">
      <Header />

      {/* 1 · PORTADA: sencilla y sin animaciones, para que se lea al instante */}
      <header className="bg-[#efe6ff] px-4 py-10 sm:px-6 md:py-14">
        <div className="mx-auto grid max-w-7xl gap-7 lg:grid-cols-[1fr_1fr] lg:items-end lg:gap-16">
          <div>
            <p className="text-sm font-bold text-[#6d1fc4]">{BLOG.lema}</p>
            <h1 className="mt-2 font-display text-[2.4rem] font-extrabold leading-none tracking-[-0.03em] text-[#1b0b33] sm:text-[3.2rem] md:text-[4rem]">
              Entre <span className="eb-serif text-[1.22em] font-normal italic text-[#8a35e0]">líneas</span>
            </h1>
          </div>
          <div>
            <p className="max-w-xl text-lg leading-relaxed text-[#3d2c5c]">Consejos para buscar empleo en República Dominicana: CV, entrevistas, salario y derechos laborales.</p>
            <label className="mt-5 flex max-w-xl items-center gap-3 rounded-2xl bg-white px-4 py-3.5 text-[#1b0b33] ring-1 ring-[#1b0b33]/15 focus-within:ring-2 focus-within:ring-[#8a35e0]">
              <Search className="size-5 shrink-0 text-[#6b6280]" aria-hidden="true" />
              <span className="sr-only">Buscar en el blog</span>
              <input value={q} onFocus={prepararBusqueda} onChange={(e) => { prepararBusqueda(); setQ(e.target.value); if (e.target.value.length === 1) irALista(); }} placeholder="Busca: entrevista, rechazo, salario, IA…" className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[#6b6280]" />
              {q && <button type="button" onClick={() => setQ("")} aria-label="Borrar búsqueda"><X className="size-4" /></button>}
            </label>
          </div>
        </div>
      </header>

      {/* 2 · DESTACADO */}
      <section className="eb-papel px-4 py-12 sm:px-6 md:py-20">
        <div className="mx-auto max-w-7xl">
          {portada && !filtrando ? (
            <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
              <div>
                <Link to="/blog/$slug" params={{ slug: portada.slug }} className="group relative block overflow-hidden rounded-[2rem] shadow-[0_50px_100px_-45px_rgb(27_11_51/0.8)] ring-1 ring-[#1b0b33]/10">
                  <Tapa titulo={portada.titulo} cat={portada.categoria} portada={portada.portada} etiquetas={portada.etiquetas} prioridad className="aspect-[5/4]" />
                  <span className="eb-sticker absolute left-5 top-5 bg-[#e4f35b] text-[#1b0b33]" style={{ "--r": "-4deg" } as React.CSSProperties}>Para leer hoy</span>
                </Link>
              </div>
              <div>
                <p className="text-sm font-bold text-[#6d1fc4]">Recomendado</p>
                <div className="mt-6 flex flex-wrap items-center gap-2.5">
                  <Etiqueta cat={portada.categoria} />
                  {portada.publicado_at && Date.now() - new Date(portada.publicado_at).getTime() < 15 * 864e5 && <span className="eb-sticker bg-[#e4f35b] text-[#1b0b33]" style={{ "--r": "-6deg" } as React.CSSProperties}>Nueva</span>}
                  {portada.conFuentes && <span className="eb-sticker bg-[#cc9cff] text-[#1b0b33]" style={{ "--r": "3deg" } as React.CSSProperties}>Con fuentes</span>}
                  {portada.minutos >= 8 && <span className="eb-sticker bg-[#22c7db] text-[#1b0b33]" style={{ "--r": "-2deg" } as React.CSSProperties}>Lectura larga</span>}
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
            <div className="text-center">
              <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-[#8a35e0]">Buscando en {BLOG.nombre}</p>
              <p className="eb-serif mt-3 text-[2rem] italic text-[#1b0b33]">Los resultados están abajo.</p>
            </div>
          )}
        </div>
      </section>

      {/* 3 · PARA QUÉ ES ESTE BLOG */}
      <section aria-labelledby="para-que" className="bg-[#1b0b33] px-4 py-16 text-white sm:px-6 md:py-24">
        <div className="mx-auto max-w-6xl">
          <h2 id="para-que" className="font-display text-xl font-extrabold text-[#cc9cff] md:text-2xl">Para qué es este blog</h2>
          <p className="eb-serif mt-5 max-w-4xl text-[1.75rem] leading-[1.25] md:text-[2.6rem] md:leading-[1.18]">{PARA_QUE}</p>
          <div className="mt-10 grid gap-5 md:mt-14 md:grid-cols-3">
            {PILARES.map(({ Icono, t, d }) => (
              <article key={t} className="rounded-[1.75rem] bg-white/[0.06] p-7 ring-1 ring-white/10">
                <span className="grid size-12 place-items-center rounded-2xl bg-[#8a35e0]"><Icono className="size-6" aria-hidden="true" /></span>
                <h3 className="mt-6 font-display text-xl font-extrabold">{t}</h3>
                <p className="mt-3 leading-relaxed text-white/75">{d}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4 · TEMAS: filtros fijos */}
      <div id="articulos" className="scroll-mt-16">
      <nav aria-label="Filtrar por tema" className="eb-papel sticky top-16 z-20 border-b border-[#1b0b33]/10">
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

      {/* 5 · ARTÍCULOS */}
      <main className="eb-papel px-4 pb-24 pt-12 sm:px-6 md:pt-16">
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
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-[#8a35e0]">{filtrando ? "Resultados" : "Lo más reciente"}</p>
                  <h2 className="mt-2 font-display text-[2rem] font-extrabold tracking-tight text-[#1b0b33] md:text-[2.8rem]">
                    {tema !== "todos" ? categoria(tema).t : q.trim() ? `«${q.trim()}»` : "Artículos"}
                  </h2>
                  {tema !== "todos" && <p className="mt-1 text-muted-foreground">{categoria(tema).d}</p>}
                </div>
                <p className="text-sm text-muted-foreground">{lista.length} {lista.length === 1 ? "artículo" : "artículos"}</p>
              </div>
              {resto.length === 0 ? (
                <p className="mt-10 rounded-2xl bg-white p-8 text-center text-muted-foreground ring-1 ring-border">{filtrando ? "No hay artículos con esa búsqueda todavía." : "Por ahora solo está el artículo de portada. Pronto habrá más."}</p>
              ) : (
                <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {resto.map((a, i) => (
                    <div key={a.id} className={i === 0 && resto.length > 2 ? "md:col-span-2 flex" : "flex"}>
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

      {/* 6 · QUIÉNES ESCRIBEN: el equipo y su asistente virtual (retrato hecho con IA; siempre se dice que es virtual) */}
      <section aria-labelledby="quienes" className="eb-papel px-4 py-16 sm:px-6 md:py-20">
        <div className="mx-auto max-w-6xl">
          <h2 id="quienes" className="font-display text-[2rem] font-extrabold tracking-tight text-[#1b0b33] md:text-[2.8rem]">Quiénes escriben</h2>
          <p className="mt-3 max-w-2xl text-lg text-muted-foreground">Detrás de cada artículo hay un equipo de personas y una asistente virtual. Los datos se buscan, se revisan y se aprueban antes de publicar.</p>
          <ul className="mt-9 grid gap-5 md:grid-cols-3">
            <li className={FICHA}>
              {foto
                ? <img src={foto} alt="" width={96} height={96} loading="lazy" className="size-24 rounded-full object-cover ring-4 ring-[#e9deff]" />
                : <span className="grid size-24 place-items-center rounded-full bg-[#1b0b33] font-display text-2xl font-extrabold text-white">KC</span>}
              <h3 className={NOMBRE}>{AUTORA}</h3>
              <p className={PAPEL}>Psicóloga organizacional</p>
              <p className="mt-3 text-muted-foreground">Trabaja en reclutamiento y selección. Escribe desde lo que ve en los procesos.</p>
              {linkedin && (
                <a href={linkedin} target="_blank" rel="noopener noreferrer me" className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-bold text-[#6d1fc4] hover:underline">
                  <Linkedin className="size-4" aria-hidden="true" /> Síguela en LinkedIn
                </a>
              )}
            </li>
            <li className={FICHA}>
              <span className="grid size-24 place-items-center rounded-full bg-[#e8f1ff]">
                <svg viewBox={LOGO_VIEWBOX} className="w-14" aria-hidden="true"><path fill="#0a2f5c" d={LOGO_CABEZA} /><path fill="#0a2f5c" d={LOGO_CUERPO} /><path fill="#1d6ff2" d={LOGO_MALETIN} /><path fill="#1d6ff2" d={LOGO_BROCHE} /></svg>
              </span>
              <h3 className={NOMBRE}>Equipo Enlace Laboral</h3>
              <p className={PAPEL}>Vacantes y Gestión Humana</p>
              <p className="mt-3 text-muted-foreground">Trabaja con las vacantes que se publican aquí. De ahí salen muchos de los temas.</p>
              <Link to="/nosotros" className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-bold text-[#6d1fc4] hover:underline">Quiénes somos <ArrowRight className="size-4" aria-hidden="true" /></Link>
            </li>
            <li className={FICHA}>
              <span className="relative">
                <img src="/agentes/lia.webp" alt="" width={96} height={96} loading="lazy" className="size-24 rounded-full object-cover ring-4 ring-[#e9deff]" />
                <span className="absolute -bottom-1 -right-1 grid size-9 place-items-center rounded-full bg-[#1b0b33] ring-4 ring-white" aria-hidden="true"><Bot className="size-5 text-[#cc9cff]" /></span>
              </span>
              <h3 className={NOMBRE}>Lía</h3>
              <p className={PAPEL}>Asistente virtual con inteligencia artificial</p>
              <p className="mt-3 text-muted-foreground">Busca investigaciones, ordena las fuentes y ayuda con los borradores. No toma café ni pide vacaciones, pero tampoco publica sola: el equipo revisa.</p>
            </li>
          </ul>
          <p className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3 text-[#1b0b33]">
            <span>¿Tienes una pregunta sobre empleo? La podemos responder en un artículo.</span>
            <a href="mailto:info@enlacelaboralrd.com?subject=Pregunta%20para%20Entre%20l%C3%ADneas" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#1b0b33] px-5 text-sm font-bold text-white hover:bg-[#6d1fc4]">
              <Mail className="size-4" aria-hidden="true" /> Envía tu pregunta
            </a>
          </p>
        </div>
      </section>

      {/* 7 · CIERRE */}
      <section className="eb-papel px-4 pb-16 sm:px-6 md:pb-20">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#1b0b33] via-[#4c1d95] to-[#8a35e0] px-6 py-14 text-white shadow-[0_50px_100px_-50px_rgb(46_6_80/0.9)] md:px-14 md:py-20">
          <span aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-72 w-[28rem] rounded-[999px] border-[44px] border-white/[0.07]" />
          <div className="relative grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-[#cc9cff]">Vacantes</p>
              <h2 className="mt-4 text-balance font-display text-[2rem] font-extrabold leading-[1.08] md:text-[3rem]">¿Estás buscando empleo?</h2>
              <p className="mt-5 max-w-xl text-lg text-white/80">Mira las vacantes publicadas en Enlace Laboral. Aplicar es gratis y puedes crear tu CV aquí.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/vacantes" className="fx-btn inline-flex h-12 items-center gap-2 rounded-2xl bg-white px-6 text-sm font-bold text-[#1b0b33]">Ver vacantes <ArrowRight className="size-4" /></Link>
                <Link to="/cv" className="inline-flex h-12 items-center gap-2 rounded-2xl px-6 text-sm font-bold text-white ring-1 ring-white/30 hover:bg-white/10">Crear mi CV gratis</Link>
              </div>
            </div>
            <div className="rounded-[1.75rem] bg-white/10 p-7 ring-1 ring-white/15">
              <p className="font-display text-lg font-extrabold">Recibe vacantes por WhatsApp</p>
              <p className="mb-5 mt-2 text-white/75">Te avisamos cuando salen vacantes y artículos nuevos.</p>
              <CanalWhatsApp variante="boton" />
              <SigueInstagram variante="boton" className="mt-2" />
            </div>
          </div>
        </div>
        <p className="mx-auto mt-10 flex max-w-6xl items-center justify-center gap-2 text-sm text-muted-foreground"><ArrowDown className="size-4 rotate-180" aria-hidden="true" /><button type="button" onClick={() => scrollTo({ top: 0, behavior: "smooth" })} className="font-semibold hover:text-[#1b0b33]">Volver arriba</button></p>
      </section>

      <div className="bg-background"><Anuncio className="px-4 pb-10" /></div>
      <div className="bg-background"><Footer /></div>
    </div>
  );
}
