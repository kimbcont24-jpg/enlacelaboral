import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute, Link, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Building2, Check, Flag, HeartHandshake, MessageCircle, Plus, ShieldCheck, Users } from "lucide-react";
import { Fragment, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { CAMBIOS, CASOS, esCaso, PREGUNTAS, PROMESAS, type CasoId } from "@/components/para-todos/casos";
import { U } from "@/components/para-todos/foto";
import paraTodosCss from "@/components/para-todos/para-todos.css?url";
import { TuCaso } from "@/components/para-todos/TuCaso";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { iniciarFx } from "@/lib/fx-pagina";
import type { ResumenParaTodos } from "@/lib/para-todos";
import { SITIO } from "@/lib/vacantes";

export const Route = createFileRoute("/empleo-para-todos")({
  // Los números y las primeras vacantes de cada caso vienen dentro de la página. Se importa aquí adentro a propósito: lo que usa un
  // `loader` viaja en el arranque de TODAS las páginas; en el navegador esta rama ni existe.
  loader: async () => ({ inicial: import.meta.env.SSR ? await (await import("@/lib/paquete-portada")).resumenParaTodos() : null }),
  head: () => ({
    meta: [
      { title: "Empleo para todas las personas | Enlace Laboral" },
      ...metaImagen(imagenPagina("empleo-para-todos"), "Empleo para todas las personas"), { name: "description", content: "Aquí ninguna vacante puede pedirte edad, sexo ni foto. Primer empleo, estudiantes, horario flexible, discapacidad y neurodivergencia: qué vacantes te sirven, qué decir y quién te ayuda gratis." },
      { property: "og:title", content: "Empleo para todas las personas · Enlace Laboral" },
      { property: "og:description", content: "Elige tu caso: qué vacantes hay hoy, qué hacer, qué decir y quién te ayuda gratis. Sin pedirte edad, sexo ni foto." },
    ],
    links: [
      { rel: "canonical", href: "https://enlacelaboralrd.com/empleo-para-todos" },
      { rel: "preconnect", href: "https://images.unsplash.com" },
      { rel: "stylesheet", href: paraTodosCss },
    ],
  }),
  component: EmpleoParaTodos,
});

type Css = CSSProperties & Record<`--${string}`, string | number>;
const miles = (n: number) => n.toLocaleString("es-DO");

/** Fotos libres de Unsplash; las de cada caso están en components/para-todos/casos. */
const FOTO = {
  portada: "photo-1616905796284-be6fe7d90b1e",
  una: "photo-1733231291455-3c4de1c24e20", dos: "photo-1663699898229-cf13edbd3117", tres: "photo-1667785225959-9f2d0f2bcf42",
  empresa: "photo-1573496130407-57329f01f769",
};
const COMPARTIR = `https://wa.me/?text=${encodeURIComponent(`Empleo para todas las personas: elige tu caso y mira qué vacantes hay hoy, qué decir y quién ayuda gratis. ${SITIO}/empleo-para-todos`)}`;

/** Título grande con fotos redondas entre las palabras (como en el Banco de Talento). */
const COMO = "Quitamos lo que excluye, juntamos las vacantes que te sirven y te decimos qué hacer.";
/** La foto va pegada a la palabra de antes: así nunca queda sola en una línea. */
const CINETICO: { w: string; foto?: string; aro?: string }[] = COMO.split(" ").map((w) => ({
  w, ...({ "excluye,": { foto: FOTO.una, aro: "#1d6ff2" }, sirven: { foto: FOTO.dos, aro: "#ff5c8a" }, "hacer.": { foto: FOTO.tres, aro: "#e0a800" } } as Record<string, { foto: string; aro: string }>)[w],
}));
const PASOS = [
  { t: "Revisamos cada aviso", d: "Si pide edad, sexo o foto, no sale así: se cambia o se quita.", c: "#1d6ff2" },
  { t: "Las juntamos por caso", d: "Primer empleo, estudiantes, horario flexible, discapacidad y neurodivergencia.", c: "#a05a00" },
  { t: "Te decimos qué hacer", d: "Qué preparar, qué escribirle a la empresa y qué te toca por ley.", c: "#c2185b" },
  { t: "Aplicas gratis", d: "Entras a la vacante que te guste y aplicas, sin crear cuenta.", c: "#0f7a43" },
];

/** Los números que vinieron en la página. Si llegaron viejos de la CDN o la persona viene de otra página del sitio, se piden al día (3 KB). */
const FRESCO_MS = 25 * 60_000;
function useResumen(inicial: ResumenParaTodos | null) {
  const [pedir, setPedir] = useState(false);
  useEffect(() => { if (!inicial || Date.now() - inicial.hora > FRESCO_MS) setPedir(true); }, [inicial]);
  const q = useQuery({
    queryKey: ["para-todos"], enabled: pedir, staleTime: 5 * 60_000, gcTime: 30 * 60_000, retry: 1,
    queryFn: async (): Promise<ResumenParaTodos> => { const r = await fetch("/api/para-todos"); if (!r.ok) throw new Error(`para-todos ${r.status}`); return (await r.json()) as ResumenParaTodos; },
  });
  const resumen = q.data ?? inicial;
  return { resumen, sinResumen: q.isError && !resumen };
}

function EmpleoParaTodos() {
  const { inicial } = Route.useLoaderData();
  const { resumen, sinResumen } = useResumen(inicial);
  const [caso, setCaso] = useState<CasoId>("primer-empleo");
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  // Los enlaces con #caso (del inicio, del menú, de WhatsApp o de esta misma página) abren su caso.
  const hash = useLocation({ select: (l) => l.hash });
  useEffect(() => { const h = hash || window.location.hash.slice(1); if (esCaso(h)) setCaso(h); }, [hash]);

  const n = (id: CasoId) => resumen?.casos[id]?.n ?? 0;
  const pct = resumen?.total ? Math.floor((resumen.limpias / resumen.total) * 100) : 0;
  const porCorregir = resumen ? resumen.total - resumen.limpias : 0;
  const sinMarcar = !!resumen && (n("discapacidad") === 0 || n("neurodivergencia") === 0);

  return (
    <div ref={raiz} className="min-h-screen bg-[#071a3d] text-foreground">
      <Header />

      {/* 1 · Portada con el formato del Banco de Talento: qué es la página, en dos líneas, y un ejemplo que se entiende solo */}
      <header data-fx-stack-first data-fx-depth className="relative overflow-x-clip bg-[#071a3d] px-4 pb-24 pt-10 text-white sm:px-6 md:pb-28 md:pt-12">
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -left-24 top-24 size-80 rounded-full bg-[#1d6ff2]/35 blur-[100px]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="fx-up inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-white/90 ring-1 ring-white/15"><ShieldCheck className="size-4 text-[#ffd84d]" aria-hidden="true" /> Cero discriminación · Gratis</p>
            <h1 className="fx-up mt-4 max-w-3xl font-display text-[2.4rem] font-extrabold leading-[1.04] tracking-tight [animation-delay:.1s] md:text-[3.8rem]">
              {/* Las líneas van partidas a mano: con la letra de respaldo o con la de la marca ocupa lo mismo y nada se mueve */}
              <span className="block">Empleo para </span>
              <span className="block"><span className="bt-subraya relative whitespace-nowrap text-[#ffd84d]">todas<svg aria-hidden="true" viewBox="0 0 300 24" preserveAspectRatio="none" className="bt-trazo absolute -bottom-2 left-0 h-4 w-full"><path d="M4 16 C 60 6, 120 22, 180 10 S 270 8, 296 14" fill="none" stroke="#ff5c8a" strokeWidth="6" strokeLinecap="round" pathLength={1} /></svg></span> las </span>
              <span className="block">personas</span>
            </h1>
            <p className="fx-up mt-5 max-w-xl text-lg text-white/85 [animation-delay:.2s]">Aquí ninguna vacante puede pedirte edad, sexo ni foto. Y si conseguir trabajo se te hace más difícil por tu situación, te decimos qué vacantes te sirven, qué decir y quién te ayuda gratis.</p>
            <div className="fx-up mt-7 flex flex-wrap gap-3 [animation-delay:.3s]">
              <a href="#tu-caso" className="fx-btn inline-flex items-center gap-2 rounded-2xl bg-[#ffd84d] px-5 py-3.5 text-base font-extrabold text-[#071a3d] shadow-[0_14px_30px_-12px_rgb(255_216_77/.7)] sm:px-7"><Users className="size-5" aria-hidden="true" /> Buscar mi caso</a>
              <a href="#como-funciona" className="fx-btn inline-flex items-center gap-2 rounded-2xl px-4 py-3.5 text-base font-bold text-white ring-2 ring-white/30 hover:bg-white/10 sm:px-5"><HeartHandshake className="size-5" aria-hidden="true" /> Cómo funciona</a>
            </div>
            <div className="fx-up mt-8 flex flex-wrap gap-3 [animation-delay:.4s]">
              {!!resumen && <Insignia valor={miles(resumen.total)} t="vacantes abiertas hoy" c="#1d6ff2" />}
              {pct > 0 && <Insignia valor={`${pct}%`} t="sin pedir edad, sexo ni foto" c="#ff5c8a" />}
              <Insignia valor="RD$0" t="para ti, siempre" c="#0f9d58" />
            </div>
          </div>
          <Escena />
        </div>
      </header>

      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-background">
        {/* 2 · Los cinco casos, con foto y etiqueta de color */}
        <nav aria-labelledby="t-casos" className="rounded-t-[40px] bg-[#071a3d] px-4 pb-10 pt-7 sm:px-6">
          <h2 id="t-casos" className="mb-4 text-center text-sm font-extrabold uppercase tracking-widest text-[#ffd84d]">¿Cuál es tu caso?</h2>
          <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-3 md:grid-cols-5 md:gap-4">
            {CASOS.map((c, i) => (
              <li key={c.id} className="last:col-span-2 md:last:col-span-1">
                <a href={`#${c.id}`} onClick={() => setCaso(c.id)} className="ept-caso flex h-full flex-col overflow-hidden rounded-2xl shadow-[0_18px_40px_-22px_rgb(0_0_0/.8)]" style={{ background: c.color }}>
                  {/* En el celular la última va a todo el ancho: ahí se pide más ancha para que no salga borrosa */}
                  <picture className="block overflow-hidden">
                    {i === CASOS.length - 1 && <source media="(max-width: 767px)" srcSet={U(c.foto, 720, 260, c.recorte?.[0])} />}
                    <img src={U(c.foto, 432, 260, c.recorte?.[0])} alt="" loading="lazy" width={432} height={260} className="h-[6.5rem] w-full object-cover sm:h-[8rem]" />
                  </picture>
                  <span className="flex flex-1 items-center justify-between gap-2 px-3.5 py-3 text-white">
                    <span className="min-w-0"><b className="block font-extrabold leading-tight">{c.titulo}</b><span className="mt-0.5 block text-[0.8rem] font-semibold">{n(c.id) > 0 ? `${miles(n(c.id))} ${n(c.id) === 1 ? "vacante" : "vacantes"} hoy` : "Qué hacer y quién te ayuda"}</span></span>
                    <ArrowRight className="ept-ir size-5 shrink-0" aria-hidden="true" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="sticky z-40 h-[3px]" style={{ top: "var(--hdr, 64px)" }}><div data-fx-progreso className="h-full origin-left bg-gradient-to-r from-[#ffd84d] via-[#ff5c8a] to-[#1d6ff2]" style={{ transform: "scaleX(0)" }} /></div>

        <main>
          {/* 3 · Cómo funciona */}
          <section id="como-funciona" aria-labelledby="t-como" className="scroll-mt-16 px-4 pb-10 pt-20 sm:px-6">
            <div className="mx-auto max-w-6xl">
              <p className="fx-reveal text-center text-sm font-extrabold uppercase tracking-widest text-[#c2185b]">Cómo funciona</p>
              <h2 id="t-como" data-scrub="steps" aria-label={COMO} className="fx-words ept-cinetico mx-auto mt-4 max-w-4xl text-balance text-center font-display font-extrabold leading-[1.2] tracking-tight" style={{ "--n": CINETICO.length } as Css}>
                {CINETICO.map((x, i) => (
                  <Fragment key={i}>
                    <span aria-hidden="true" className={x.foto ? "whitespace-nowrap" : undefined} style={{ "--i": i } as Css}>
                      {x.w}
                      {x.foto && <span className="bt-foto-linea ept-foto" style={{ "--aro": x.aro } as Css}><img src={U(x.foto, 200, 200)} alt="" loading="lazy" width={100} height={100} /><svg viewBox="0 0 100 100" className="fx-orbit"><ellipse cx="50" cy="50" rx="47" ry="45" fill="none" stroke="var(--aro)" strokeWidth="3" strokeDasharray="6 9" strokeLinecap="round" /></svg></span>}
                    </span>{" "}
                  </Fragment>
                ))}
              </h2>
              <svg data-scrub aria-hidden="true" viewBox="0 0 600 120" className="bt-zigzag mx-auto mt-6 h-20 w-full max-w-2xl md:h-24"><path d="M10 95 L 70 40 L 110 80 L 170 25 L 230 90 L 290 50 L 330 80 L 400 30 L 450 70 L 520 18 M 520 18 l -26 4 M 520 18 l -6 25" fill="none" stroke="#ff5c8a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 14" pathLength={1000} /></svg>
              <ol className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
                {PASOS.map((p, i) => (
                  <li key={p.t} className="fx-reveal flex gap-3.5" style={{ "--fx-d": `${i * 90}ms` } as Css}>
                    <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full text-lg font-extrabold text-white" style={{ background: p.c }}>{i + 1}</span>
                    <span><b className="block text-lg font-extrabold leading-snug">{p.t}</b><span className="mt-0.5 block text-[0.95rem] leading-relaxed text-muted-foreground">{p.d}</span></span>
                  </li>
                ))}
              </ol>
              <p className="fx-reveal mx-auto mt-12 max-w-3xl text-balance text-center text-lg font-semibold">Es una parte de Enlace Laboral. No tienes que inscribirte ni esperar turno: eliges tu caso y aplicas hoy.</p>
            </div>
          </section>

          {/* 4 · Tu caso */}
          <div className="px-4 pb-24 pt-16 sm:px-6"><div className="mx-auto max-w-6xl"><TuCaso caso={caso} elegir={setCaso} resumen={resumen} sinResumen={sinResumen} /></div></div>

          {/* 5 · Lo que una vacante no puede pedirte: una hoja donde se corrige el aviso */}
          <section id="compromiso" aria-labelledby="t-compromiso" className="scroll-mt-16 bg-[#071a3d] px-4 py-20 text-white sm:px-6">
            <div className="mx-auto max-w-5xl">
              <h2 id="t-compromiso" className="fx-reveal max-w-3xl font-display text-[2rem] font-extrabold leading-tight md:text-[2.7rem]">Lo que una vacante <span className="text-[#ffd84d]">no puede pedirte</span></h2>
              <p className="fx-reveal mt-3 max-w-3xl text-lg text-white/85">El Código de Trabajo prohíbe dejar fuera a alguien por su sexo, edad, raza, color, origen, opinión política, sindicato o religión. En Enlace Laboral tampoco se puede pedir foto, estado civil ni datos de tu cuerpo.</p>
              <div className="relative isolate mt-10">
                <div className="ept-hoja rounded-[1.6rem] bg-white px-5 py-3 text-[#071a3d] sm:px-9 sm:py-5">
                  <p aria-hidden="true" className="hidden grid-cols-[1fr_1.5rem_1fr_1.35fr] gap-x-5 border-b-2 border-[#071a3d] py-3 text-sm font-extrabold md:grid"><span>Si el aviso dice</span><span /><span>Aquí sale</span><span>Por qué</span></p>
                  <ul data-scrub="steps" className="fx-strike divide-y divide-[#dfe5ee]" style={{ "--n": CAMBIOS.length, "--tachado": "#e11d48" } as Css}>
                    {CAMBIOS.map(([no, si, porque], i) => (
                      <li key={no} style={{ "--i": i } as Css} className="grid gap-x-5 gap-y-1 py-4 md:grid-cols-[1fr_1.5rem_1fr_1.35fr] md:items-center">
                        <span className="text-lg font-bold"><span className="sr-only">Si el aviso dice </span><span className="ent-viejo">{no}</span></span>
                        <ArrowRight className="ent-flecha hidden size-5 text-[#5b6b85] md:block" aria-hidden="true" />
                        <span className="flex items-center gap-2 text-lg font-bold text-[#0f7a43]"><span className="sr-only">, aquí sale </span>{si ? <><Check className="size-5 shrink-0 stroke-[3] md:hidden" aria-hidden="true" /><span className="ent-nuevo">{si}</span></> : <span className="ept-quita text-base font-semibold text-[#5b6b85]">Se quita</span>}</span>
                        <span className="text-[0.95rem] text-[#4a5a75]"><span className="sr-only">. </span>{porque}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="mt-14 grid gap-8 md:grid-cols-3">
                <Dato I={ShieldCheck} t="Revisión de hoy">{resumen ? <><b className="text-white">{miles(resumen.limpias)} de {miles(resumen.total)}</b> vacantes abiertas pasaron la revisión.{porCorregir > 0 ? " Las demás las estamos corrigiendo." : ""}</> : "Revisamos el texto de todas las vacantes abiertas, no solo el de las nuevas."}</Dato>
                <Dato I={Flag} t="¿Se nos escapó una?">Toca «Reportar» dentro de la vacante. La revisamos y la corregimos.</Dato>
                <Dato I={HeartHandshake} t="¿Te pasó en una entrevista?">El <a href="https://mt.gob.do" target="_blank" rel="noopener noreferrer" className="font-bold text-white underline underline-offset-4">Ministerio de Trabajo</a> te orienta gratis, también si fue en tu trabajo.</Dato>
              </div>
            </div>
          </section>

          <div className="px-4 py-20 sm:px-6"><div className="mx-auto max-w-6xl space-y-24">
            {/* 6 · Dudas */}
            <section aria-labelledby="t-dudas" className="grid gap-8 lg:grid-cols-[1fr_1.7fr] lg:gap-14">
              <div className="fx-reveal lg:sticky lg:top-28 lg:self-start">
                <h2 id="t-dudas" className="font-display text-[2rem] font-extrabold leading-tight md:text-[2.7rem]">Aclara tus dudas</h2>
                <p className="mt-2 text-lg text-muted-foreground">Toca una pregunta para ver la respuesta.</p>
              </div>
              <ul data-fx-seen className="fx-qlist border-t border-border">
                {PREGUNTAS.map(([p, r], i) => (
                  <li key={p} style={{ "--i": i } as Css} className="border-b border-border">
                    <details className="ept-duda">
                      <summary className="flex min-h-[4rem] items-center justify-between gap-4 py-4 text-lg font-bold"><span>{p}</span><span aria-hidden="true" className="ept-mas grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-[#071a3d]"><Plus className="size-5" /></span></summary>
                      <p className="max-w-2xl pb-6 pr-12 leading-relaxed text-muted-foreground">{r}</p>
                    </details>
                  </li>
                ))}
              </ul>
            </section>

            {/* 7 · Empresas: qué significa cada marca */}
            <section aria-labelledby="t-empresas" data-scrub className="bt-empresa grid items-center gap-10 overflow-hidden rounded-[2rem] bg-[#071a3d] p-6 text-white sm:p-10 lg:grid-cols-[1.1fr_1fr]">
              <div>
                <p className="text-sm font-extrabold uppercase tracking-widest text-[#ffd84d]">¿Eres empresa?</p>
                <h2 id="t-empresas" className="mt-1 font-display text-[2rem] font-extrabold leading-tight md:text-[2.6rem]">Haz que tu vacante <span className="text-[#ffd84d]">salga aquí</span></h2>
                <p className="mt-3 text-white/85">Al publicar, marca lo que tu empresa se compromete a cumplir. La marca se ve en tu vacante y la suma a esta página.</p>
                <ul className="mt-5 space-y-2.5">
                  {CASOS.map((c) => <li key={c.id} className="flex gap-3"><Check className="mt-1 size-[1.1rem] shrink-0 stroke-[3] text-[#ffd84d]" aria-hidden="true" /><span><b>{c.corto}.</b> <span className="text-white/85">{PROMESAS[c.id]}</span></span></li>)}
                </ul>
                {sinMarcar && <p className="mt-5 font-semibold">Hoy no hay ninguna marcada {n("discapacidad") === 0 && n("neurodivergencia") === 0 ? "para personas con discapacidad ni neurodivergentes" : n("discapacidad") === 0 ? "para personas con discapacidad" : "para personas neurodivergentes"}. La tuya puede ser la primera.</p>}
                <div className="mt-6 flex flex-wrap gap-2">
                  <Link to="/empresas" className="fx-btn inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-5 py-2.5 font-bold text-[#071a3d]"><Building2 className="size-5" aria-hidden="true" /> Publicar gratis</Link>
                  <Link to="/alianzas" className="fx-btn inline-flex min-h-12 items-center gap-2 rounded-xl px-5 py-2.5 font-bold text-white ring-2 ring-white/30">Soy universidad o fundación</Link>
                </div>
              </div>
              <div className="relative mx-auto w-full max-w-md">
                <img src={U(FOTO.empresa, 760, 760)} alt="" loading="lazy" width={760} height={760} className="aspect-square w-full rounded-[1.75rem] object-cover" />
                {([[0, "-left-2 top-6", -1], [3, "-right-2 top-1/3", 1], [1, "bottom-20 left-4", -1], [2, "-bottom-3 right-5", 1]] as const).map(([i, donde, k]) => <span key={i} aria-hidden="true" className={`bt-vuela absolute ${donde} flex items-center gap-2 rounded-lg bg-white py-2 pl-2 pr-3 text-sm font-bold text-[#071a3d] shadow-xl`} style={{ "--k": k } as Css}><span className="h-6 w-7 rounded" style={{ background: CASOS[i]!.color }} />{CASOS[i]!.corto}</span>)}
              </div>
            </section>

            {/* 8 · Cierre */}
            <section data-scrub aria-labelledby="t-cierre" className="fx-zoom relative grid items-center gap-6 overflow-hidden bg-gradient-to-br from-[#071a3d] to-[#1557c4] p-8 text-white sm:p-12 md:grid-cols-[auto_1fr_auto]">
              <span className="fx-zoom-art relative grid size-20 place-items-center rounded-3xl bg-[#ffd84d] text-[#071a3d]"><HeartHandshake className="size-10" aria-hidden="true" /></span>
              <div className="fx-zoom-text relative">
                <h2 id="t-cierre" className="font-display text-[1.9rem] font-extrabold leading-tight md:text-[2.5rem]">Lo que cuenta es lo que sabes hacer</h2>
                <p className="mt-2 text-white/85">Elige tu caso, mira qué hay hoy y aplica. Es gratis.</p>
              </div>
              <div className="fx-zoom-text relative flex flex-wrap gap-2">
                <a href="#tu-caso" className="fx-btn inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 py-2.5 font-bold text-[#071a3d]">Buscar mi caso <ArrowRight className="size-5" aria-hidden="true" /></a>
                <a href={COMPARTIR} target="_blank" rel="noopener noreferrer" className="fx-btn inline-flex min-h-12 items-center gap-2 rounded-xl bg-white/15 px-5 py-2.5 font-bold text-white ring-1 ring-white/25"><MessageCircle className="size-5" aria-hidden="true" /> Compartir</a>
              </div>
            </section>

            <p className="text-xs leading-relaxed text-muted-foreground">Información general, no es asesoría legal. Los números salen de las vacantes abiertas en Enlace Laboral. Las fotos son ilustrativas. Fuentes: Código de Trabajo de la República Dominicana (Ley 16-92, Principio VII); Ley 5-13 sobre discapacidad, artículo 14; Ley 34-23 sobre autismo; Ministerio de Trabajo (Servicio Nacional de Empleo); Gabinete de Política Social (Oportunidad 14-24).</p>
          </div></div>
        </main>
      </div>
      <div className="relative z-10"><Footer /></div>
    </div>
  );
}

function Insignia({ valor, t, c }: { valor: string; t: string; c: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2.5 text-[#071a3d] shadow-[0_12px_30px_-18px_rgb(0_0_0/.8)]">
      <span className="h-8 w-1.5 rounded-full" style={{ background: c }} />
      <span><b className="block text-lg leading-none tabular-nums">{valor}</b><span className="text-[11px] font-semibold text-[#4a5a75]">{t}</span></span>
    </div>
  );
}

function Dato({ I, t, children }: { I: typeof Flag; t: string; children: ReactNode }) {
  return (
    <div className="fx-reveal">
      <p className="flex items-center gap-2 text-lg font-extrabold"><I className="size-5 text-[#ffd84d]" aria-hidden="true" /> {t}</p>
      <p className="mt-1.5 text-[0.95rem] leading-relaxed text-white/85">{children}</p>
    </div>
  );
}

/** La idea en un vistazo: un aviso común al que se le tacha lo que excluye, y un ejemplo de qué decir. */
function Escena() {
  return (
    <div className="fx-up relative mx-auto h-[25rem] w-full max-w-[30rem] [animation-delay:.25s] sm:h-[30rem]" aria-hidden="true">
      <div className="fx-depth-back absolute inset-0">
        <div className="bt-mancha absolute bottom-0 left-1/2 h-[82%] w-[86%] -translate-x-1/2 bg-[#ffd84d]" />
        <svg viewBox="0 0 120 120" className="absolute left-0 top-6 size-24 text-[#ff5c8a]"><path className="bt-dibuja" d="M60 10 A 50 46 0 1 1 20 30" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" pathLength={1} /></svg>
        <svg viewBox="0 0 80 40" className="absolute bottom-6 left-2 h-10 w-20 text-[#1d6ff2]"><path className="bt-dibuja" d="M4 30 Q 20 4 36 30 T 76 30" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" pathLength={1} /></svg>
      </div>
      <img src={U(FOTO.portada, 720, 900)} alt="" width={720} height={900} fetchPriority="high" className="bt-mancha-foto absolute bottom-2 left-1/2 h-[84%] w-[76%] -translate-x-1/2 object-cover object-top" />
      <div className="fx-depth-front absolute inset-0">
        <p className="absolute right-0 top-0 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white/80 ring-1 ring-white/20">Ejemplo</p>
        <div className="fx-pop absolute -left-2 bottom-[12%] w-[10.4rem] rounded-2xl bg-white p-3 text-[#071a3d] shadow-[0_24px_50px_-20px_rgb(0_0_0/.7)] sm:-left-8 sm:bottom-[24%] sm:w-[12.5rem] sm:p-3.5" style={{ animationDelay: ".6s, 1.4s" }}>
          <p className="text-xs font-bold text-[#5b6b85]">Un aviso común</p>
          <p className="text-[0.95rem] font-extrabold sm:text-base">Se busca cajero/a</p>
          <ul className="mt-1.5 space-y-1 text-[0.85rem] font-semibold text-[#4a5a75] sm:text-[0.9rem]">
            {["De 18 a 25 años", "Buena presencia", "CV con foto"].map((x, i) => <li key={x}><span className="ept-raya" style={{ "--d": `${1.5 + i * .45}s` } as Css}>{x}</span></li>)}
          </ul>
        </div>
        <div className="fx-pop absolute -right-1 top-[9%] w-[11rem] sm:top-[16%] sm:w-[11.5rem] rounded-2xl rounded-br-md bg-white px-3.5 py-2.5 text-[#071a3d] shadow-[0_24px_50px_-20px_rgb(0_0_0/.7)] sm:-right-6" style={{ animationDelay: ".85s, 2s" }}>
          <p className="text-xs font-bold text-[#1557c4]">Qué decir</p>
          <p className="text-[0.9rem] font-semibold leading-snug">«¿El horario me deja ir a clases?»</p>
        </div>
        <div className="fx-pop absolute bottom-1 right-0 flex items-center gap-2 rounded-2xl bg-[#071a3d] px-3 py-2 text-[0.95rem] font-extrabold text-white sm:bottom-6 sm:px-3.5 sm:py-2.5 sm:text-base shadow-[0_24px_50px_-20px_rgb(0_0_0/.7)] ring-2 ring-[#ffd84d]" style={{ animationDelay: "1.1s, 2.6s" }}>
          <span className="grid size-7 place-items-center rounded-full bg-[#ffd84d] text-[#071a3d]"><Check className="size-4 stroke-[3]" /></span> Aquí no se puede pedir
        </div>
      </div>
    </div>
  );
}
