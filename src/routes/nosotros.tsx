import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, BookOpen, Briefcase, Building2, Calculator, Check, FileText, HeartHandshake, Lightbulb, Mail, MessagesSquare, Scale, Search, ShieldCheck, Sprout, Wallet, X, type LucideIcon } from "lucide-react";
import { Fragment, useEffect, useRef, type CSSProperties, type ReactNode } from "react";

import nosotrosCss from "@/components/nosotros/nosotros.css?url";
import { U } from "@/components/para-todos/foto";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { iniciarFx } from "@/lib/fx-pagina";
import { CORREO_INFO } from "@/lib/vacantes";

const DESC = "Somos reclutadores y conocemos el mercado laboral dominicano. Conoce cómo revisamos las vacantes, por qué aquí no se discrimina y qué herramientas gratis tienes para encontrar trabajo.";

export const Route = createFileRoute("/nosotros")({
  // Solo en el servidor: lo que usa un `loader` viaja en el arranque de todas las páginas.
  loader: async () => ({ total: import.meta.env.SSR ? ((await (await import("@/lib/paquete-portada")).resumenParaTodos().catch(() => null))?.total ?? 0) : 0 }),
  head: () => ({
    meta: [{ title: "Quiénes somos: reclutadores al servicio de la gente | Enlace Laboral" }, ...metaImagen(imagenPagina("nosotros"), "Reclutadores al servicio de la gente"), { name: "description", content: DESC }, { property: "og:title", content: "Quiénes somos · Enlace Laboral" }, { property: "og:description", content: DESC }],
    links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/nosotros" }, { rel: "preconnect", href: "https://images.unsplash.com" }, { rel: "stylesheet", href: nosotrosCss }],
  }),
  component: Nosotros,
});

type Css = CSSProperties & Record<`--${string}`, string | number>;

/** Fotos libres de Unsplash, ilustrativas: no son del equipo. Kim no quiere salir como persona en Enlace (28 nov 2026). */
const FOTO = {
  portada: "photo-1573496782432-8690d8148c46", entrevista: "photo-1573496130407-57329f01f769", empieza: "photo-1662850886700-4ec19bd30d11",
  una: "photo-1583123810408-23e7b5d1af9f", dos: "photo-1616905796284-be6fe7d90b1e", tres: "photo-1758691737646-79dbce8e25fb",
};

const POR_QUE = "Hicimos Enlace para que quien busca trabajo encuentre el lugar correcto, y quien contrata, a la persona correcta. Todo en un solo sitio.";
const CINETICO: { w: string; foto?: string; aro?: string }[] = POR_QUE.split(" ").map((w, i) => ({
  w, ...({ 6: { foto: FOTO.una, aro: "#1d6ff2" }, 13: { foto: FOTO.dos, aro: "#ff5c8a" }, 22: { foto: FOTO.tres, aro: "#e0a800" } } as Record<number, { foto: string; aro: string }>)[i],
}));

/** Cómo se segmenta una búsqueda en reclutamiento y dónde está eso en Enlace. */
const PREGUNTAS = [
  { p: "¿En qué sector es?", d: "Trabajar en un hotel y en una clínica pide cosas distintas.", c: "#1557c4", chips: [["/turismo", "Turismo"], ["/salud", "Salud"], ["/industria", "Industria"], ["/tech", "Tecnología"], ["/gestion-humana", "Gestión Humana"]] },
  { p: "¿Qué nivel tiene el puesto?", d: "A quien empieza no se le evalúa igual que a quien dirige.", c: "#c2185b", chips: [["/primer-empleo", "Primer empleo"], ["/mandos-medios", "Mandos medios"], ["/directivos", "Directivos"]] },
  { p: "¿Cómo y dónde se trabaja?", d: "La distancia, el horario y el idioma deciden mucho.", c: "#0f7a43", chips: [["/remoto", "Desde casa"], ["/bilingue", "Bilingüe"], ["/explorar", "Mapa por provincia"]] },
  { p: "¿Qué necesita la persona?", d: "Hay quien estudia, quien cuida a su familia y quien necesita un ajuste.", c: "#8a4b00", chips: [["/empleo-para-todos", "Empleo para todas las personas"], ["/banco-de-talento", "Banco de Talento"]] },
] as const;

const CLARO: { t: string; d: string }[] = [
  { t: "De dónde salió", d: "Unas las envía la empresa. Otras las reunimos de anuncios que ya eran públicos. La fuente siempre está." },
  { t: "Si dice el sueldo o no", d: "Cuando el anuncio trae el salario, lo ves. Cuando no, también te lo decimos." },
  { t: "Qué tan completa está", d: "Contamos los datos que trae, para que sepas qué preguntar antes de aplicar." },
  { t: "Que no te cobren", d: "Buscamos señales de estafa. Si ves algo raro, lo reportas ahí mismo." },
];

const FUERA = ["«De 18 a 25 años»", "«Buena presencia»", "«Soltera y sin hijos»", "«CV con foto»", "«Sin autismo ni TDAH»"];

const HERRAMIENTAS: { to: string; I: LucideIcon; t: string; d: string; c: string }[] = [
  { to: "/cv", I: FileText, t: "Tu CV, bien hecho", d: "15 diseños y ejemplos para tu puesto. Lo bajas en PDF sin crear cuenta.", c: "#1557c4" },
  { to: "/entrevista", I: MessagesSquare, t: "Practica la entrevista", d: "Las preguntas que más se hacen y cómo responder con tus palabras.", c: "#c2185b" },
  { to: "/recursos", I: Lightbulb, t: "Consejos", d: "Cómo se selecciona de verdad y cómo usarlo a tu favor.", c: "#8a4b00" },
  { to: "/blog", I: BookOpen, t: "Blog Entre líneas", d: "Reclutamiento, psicología y derechos laborales.", c: "#6d28d9" },
  { to: "/herramientas", I: Calculator, t: "Calculadoras", d: "Salario neto, regalía y liquidación.", c: "#0f7a43" },
  { to: "/seguridad", I: ShieldCheck, t: "Empleo seguro", d: "Cómo reconocer una oferta falsa.", c: "#0e7490" },
];

function Nosotros() {
  const { total } = Route.useLoaderData();
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);

  return (
    <div ref={raiz} className="min-h-screen bg-[#071a3d] text-foreground">
      <Header />

      {/* 1 · Portada: la persona primero */}
      <header data-fx-stack-first data-fx-depth className="relative overflow-x-clip bg-[#071a3d] px-4 pb-24 pt-10 text-white sm:px-6 md:pb-28 md:pt-12">
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="fx-up inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-white/90 ring-1 ring-white/15"><HeartHandshake className="size-4 text-[#ffd84d]" aria-hidden="true" /> Quiénes somos</p>
            <h1 className="fx-up mt-4 font-display text-[2.4rem] font-extrabold leading-[1.05] tracking-tight [animation-delay:.1s] md:text-[3.7rem]">
              <span className="block">Detrás de </span><span className="block">cada CV hay </span>
              <span className="block">una <span className="relative whitespace-nowrap text-[#ffd84d]">persona<svg aria-hidden="true" viewBox="0 0 300 24" preserveAspectRatio="none" className="bt-trazo absolute -bottom-2 left-0 h-4 w-full"><path d="M4 16 C 60 6, 120 22, 180 10 S 270 8, 296 14" fill="none" stroke="#ff5c8a" strokeWidth="6" strokeLinecap="round" pathLength={1} /></svg></span></span>
            </h1>
            <p className="fx-up mt-6 max-w-xl text-lg leading-relaxed text-white/85 [animation-delay:.2s]">Somos reclutadores. Conocemos el mercado laboral dominicano porque trabajamos en él: hemos leído los CV, hecho las llamadas y cubierto las vacantes. Con esa experiencia hicimos Enlace Laboral.</p>
            <div className="fx-up mt-7 flex flex-wrap gap-3 [animation-delay:.3s]">
              <Link to="/vacantes" className="fx-btn inline-flex items-center gap-2 rounded-2xl bg-[#ffd84d] px-5 py-3.5 font-extrabold text-[#071a3d] sm:px-7"><Search className="size-5" aria-hidden="true" /> Busco trabajo</Link>
              <Link to="/empresas" className="fx-btn inline-flex items-center gap-2 rounded-2xl px-5 py-3.5 font-bold text-white ring-2 ring-white/30 hover:bg-white/10"><Building2 className="size-5" aria-hidden="true" /> Busco personal</Link>
            </div>
          </div>
          <Escena />
        </div>
      </header>

      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-background">
        <main>
          {/* 2 · Por qué existe */}
          <section aria-labelledby="t-porque" className="px-4 pb-16 pt-20 sm:px-6 md:pb-24 md:pt-28">
            <div className="mx-auto max-w-5xl text-center">
              <Rotulo c="#c2185b">Por qué existe</Rotulo>
              <h2 id="t-porque" data-scrub="steps" aria-label={POR_QUE} className="fx-words qs-cinetico mx-auto mt-5 text-balance font-display font-extrabold leading-[1.22] tracking-tight" style={{ "--n": CINETICO.length } as Css}>
                {CINETICO.map((x, i) => (
                  <Fragment key={i}>
                    <span aria-hidden="true" className={x.foto ? "whitespace-nowrap" : undefined} style={{ "--i": i } as Css}>{x.w}
                      {x.foto && <span className="bt-foto-linea qs-foto" style={{ "--aro": x.aro } as Css}><img src={U(x.foto, 200, 200)} alt="" loading="lazy" width={100} height={100} /><svg viewBox="0 0 100 100" className="fx-orbit"><ellipse cx="50" cy="50" rx="47" ry="45" fill="none" stroke="var(--aro)" strokeWidth="3" strokeDasharray="6 9" strokeLinecap="round" /></svg></span>}
                    </span>{" "}
                  </Fragment>
                ))}
              </h2>
            </div>
          </section>

          {/* 3 · Segmentar como se hace en reclutamiento */}
          <section aria-labelledby="t-segmenta" className="bg-[#eef3fb] px-4 py-16 sm:px-6 md:py-24">
            <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[.9fr_1.1fr] lg:gap-16">
              <div className="lg:sticky lg:top-28 lg:self-start">
                <h2 id="t-segmenta" className="fx-reveal font-display text-[2rem] font-extrabold leading-[1.1] tracking-tight md:text-[2.9rem]">Ordenamos las vacantes como lo hace un reclutador</h2>
                <p className="fx-reveal mt-4 text-lg leading-relaxed text-muted-foreground">Antes de buscar candidatos, un reclutador se hace estas preguntas. Nosotros ordenamos el sitio con ellas, para que llegues directo a lo que va contigo.</p>
                <img src={U(FOTO.entrevista, 900, 600, "entropy")} alt="" loading="lazy" width={900} height={600} className="fx-reveal mt-7 aspect-[3/2] w-full rounded-[28px] object-cover" />
              </div>
              <ol data-scrub="steps" className="relative space-y-4" style={{ "--n": PREGUNTAS.length } as Css}>
                <span aria-hidden="true" className="qs-linea absolute bottom-10 left-[1.45rem] top-10 w-[3px] overflow-hidden rounded-full bg-[#d3deef]"><span /></span>
                {PREGUNTAS.map((x, i) => (
                  <li key={x.p} className="qs-fila relative flex gap-4" style={{ "--i": i, "--c": x.c } as Css}>
                    <span className="qs-num relative grid size-12 shrink-0 place-items-center rounded-full font-display text-lg font-extrabold ring-[6px] ring-[#eef3fb]">{i + 1}</span>
                    <div className="qs-cuerpo flex-1 rounded-3xl bg-white p-5 sm:p-6">
                      <h3 className="text-xl font-extrabold leading-tight">{x.p}</h3>
                      <p className="mt-1.5 text-muted-foreground">{x.d}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {x.chips.map(([to, t]) => <Link key={to} to={to} className="qs-chip inline-flex min-h-10 items-center rounded-full bg-[#eef3fb] px-4 text-sm font-bold text-[#0a2f5c]">{t}</Link>)}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* 4 · Claridad */}
          <section aria-labelledby="t-claro" className="overflow-x-clip px-4 py-16 sm:px-6 md:py-24">
            <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
              <div data-scrub className="qs-mesa mx-auto w-full max-w-md px-2" aria-hidden="true">
                <div className="qs-hoja rounded-3xl border border-border bg-white p-6 text-[#071a3d] sm:p-7">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5b6b85]">Ejemplo</p>
                  <p className="mt-2 font-display text-2xl font-extrabold">Auxiliar de almacén</p>
                  <p className="mt-1 font-semibold text-[#4a5a75]">Santo Domingo · Tiempo completo</p>
                  <dl className="mt-5 divide-y divide-[#e4eaf4] text-[0.95rem]">
                    {[["Fuente", "Flyer de la empresa"], ["Sueldo", "No lo indica"], ["Requisitos", "Claros"], ["Cómo aplicar", "Correo de la empresa"], ["Pide edad, sexo o foto", "No"]].map(([a, b]) => (
                      <div key={a} className="flex justify-between gap-4 py-2.5"><dt className="text-[#4a5a75]">{a}</dt><dd className="text-right font-bold">{b}</dd></div>
                    ))}
                  </dl>
                  <div className="mt-4 flex gap-1.5">{[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className={`h-2.5 flex-1 rounded-full ${i < 5 ? "bg-[#0f9d58]" : "bg-[#dbe3f0]"}`} />)}</div>
                  <p className="mt-2 text-sm font-bold">5 de 6 datos</p>
                </div>
              </div>
              <div>
                <h2 id="t-claro" className="fx-reveal font-display text-[2rem] font-extrabold leading-[1.1] tracking-tight md:text-[2.9rem]">Que sepas a qué estás aplicando</h2>
                <p className="fx-reveal mt-4 text-lg leading-relaxed text-muted-foreground">Nadie debería enterarse del horario en la tercera entrevista. Por eso en cada vacante te decimos esto.</p>
                <ul className="mt-7 space-y-5">
                  {CLARO.map((x, i) => (
                    <li key={x.t} className="fx-reveal flex gap-3.5" style={{ "--fx-d": `${i * 90}ms` } as Css}>
                      <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-[#ffd84d] text-[#071a3d]"><Check className="size-4 stroke-[3]" aria-hidden="true" /></span>
                      <div><h3 className="text-lg font-extrabold leading-snug">{x.t}</h3><p className="mt-0.5 leading-relaxed text-muted-foreground">{x.d}</p></div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* 5 · Cero discriminación */}
          <section aria-labelledby="t-todos" className="bg-[#ffd84d] px-4 py-16 text-[#071a3d] sm:px-6 md:py-24">
            <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[1.15fr_.85fr] lg:gap-16">
              <div>
                <h2 id="t-todos" className="fx-reveal font-display text-[2.3rem] font-extrabold leading-[1.05] tracking-tight md:text-[3.6rem]">Hay un trabajo adecuado para cada persona</h2>
                <p className="fx-reveal mt-5 max-w-xl text-lg font-medium leading-relaxed">Lo creemos de verdad, y por eso aquí no se permite discriminar. Si un anuncio pide algo de esta lista, se corrige o no sale.</p>
                <p className="fx-reveal mt-5 flex max-w-xl gap-3 leading-relaxed"><Scale className="mt-1 size-5 shrink-0" aria-hidden="true" /><span>El Código de Trabajo dominicano prohíbe discriminar por sexo, edad, raza, origen, opinión política o religión, entre otros motivos (Principio VII). Lo cumplimos y se lo explicamos a quien publica.</span></p>
              </div>
              <ul data-scrub="steps" aria-label="Lo que no se puede pedir en Enlace" className="fx-strike space-y-1" style={{ "--n": FUERA.length, "--tachado": "#d81b60" } as Css}>
                {FUERA.map((x, i) => <li key={x} className="flex items-center gap-3 border-b-2 border-[#071a3d]/15 py-3.5 text-xl font-extrabold md:text-2xl" style={{ "--i": i } as Css}><X className="ept-x size-6 shrink-0 stroke-[3] text-[#b3134f]" aria-hidden="true" /><span className="ent-viejo">{x}</span></li>)}
              </ul>
            </div>
          </section>

          {/* 6 · De lo que poco se habla */}
          <section aria-labelledby="t-neuro" className="px-4 pt-16 sm:px-6 md:pt-24">
            <div className="mx-auto max-w-6xl overflow-hidden rounded-[36px] bg-[#083f4f] text-white">
              <div className="grid items-center gap-10 p-6 sm:p-10 lg:grid-cols-2 lg:gap-16 lg:p-14">
                <div>
                  <h2 id="t-neuro" className="fx-reveal font-display text-[clamp(1.35rem,6.6vw,2.3rem)] font-extrabold leading-[1.12] tracking-tight">Aquí sí se habla de neurodivergencias</h2>
                  <p className="fx-reveal mt-5 text-lg leading-relaxed text-white/90">Autismo, TDAH, dislexia. En muchos procesos nadie toca el tema, y la persona llega a la entrevista sin saber si puede pedir lo que necesita.</p>
                  <p className="fx-reveal mt-4 text-lg leading-relaxed text-white/90">Puede. A veces basta con enviarle las preguntas por escrito. Orientamos a quien aplica y también a quien entrevista.</p>
                  <Link to="/empleo-para-todos" hash="neurodivergencia" className="fx-btn mt-7 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-white px-6 font-extrabold text-[#083f4f]">Ver qué pedir y cómo decirlo <ArrowRight className="size-5" aria-hidden="true" /></Link>
                </div>
                <figure data-fx-seen className="qs-chat space-y-3 rounded-[28px] bg-white/10 p-4 text-[#071a3d] sm:p-6">
                  <figcaption className="text-xs font-bold uppercase tracking-wider text-white/80">Ejemplo de conversación</figcaption>
                  <Msj i={0} de="Candidato">Hola. Tengo TDAH y me ayuda leer con calma. ¿Me pueden enviar los temas de la entrevista por escrito?</Msj>
                  <Msj i={1} de="Reclutadora" mio>Claro que sí. Te los envío hoy en la tarde.</Msj>
                  <Msj i={2} de="Reclutadora" mio>Y si quieres más tiempo para la prueba, me avisas.</Msj>
                  <Msj i={3} de="Candidato">Muchas gracias. Nos vemos el jueves.</Msj>
                </figure>
              </div>
            </div>
          </section>

          {/* 7 · Primeras oportunidades y quienes reclutan */}
          <section aria-label="Primeras oportunidades y orientación a quienes reclutan" className="px-4 pt-6 sm:px-6">
            <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2">
              <article className="fx-reveal flex flex-col overflow-hidden rounded-[36px] bg-[#0b5c33] text-white">
                <img src={U(FOTO.empieza, 800, 440)} alt="" loading="lazy" width={800} height={440} className="aspect-[20/11] w-full object-cover" />
                <div className="flex flex-1 flex-col p-6 sm:p-9">
                  <h2 className="flex items-start gap-3 font-display text-2xl font-extrabold leading-tight md:text-[1.9rem]"><Sprout className="mt-1 size-7 shrink-0 text-[#ffd84d]" aria-hidden="true" /> Creemos en la primera oportunidad</h2>
                  <p className="mt-3 text-lg leading-relaxed text-white/90">Todo el mundo empezó sin experiencia. Lo que hiciste en la escuela, en la iglesia o en el negocio de tu familia también cuenta, y te enseñamos a ponerlo en el CV.</p>
                  <Link to="/primer-empleo" className="mt-auto inline-flex min-h-12 items-center gap-2 pt-5 font-extrabold text-[#ffd84d] underline underline-offset-4">Buscar mi primer empleo <ArrowRight className="size-5" aria-hidden="true" /></Link>
                </div>
              </article>
              <article className="fx-reveal flex flex-col rounded-[36px] bg-[#0a2f5c] p-6 text-white sm:p-9" style={{ "--fx-d": "120ms" } as Css}>
                <h2 className="flex items-start gap-3 font-display text-2xl font-extrabold leading-tight md:text-[1.9rem]"><Briefcase className="mt-1 size-7 shrink-0 text-[#ffd84d]" aria-hidden="true" /> También orientamos a quienes reclutan</h2>
                <p className="mt-3 text-lg leading-relaxed text-white/90">Sabemos lo que es tener una vacante urgente. Por eso ayudamos a que salga bien desde el principio.</p>
                <ul className="mb-6 mt-6 space-y-4">
                  {["Si el anuncio excluye a alguien, el formulario avisa y explica por qué.", "Pueden marcar que aceptan primer empleo, estudiantes o que hacen ajustes para personas con discapacidad o neurodivergentes.", "Reciben a sus candidatos en un panel para ordenarlos y responderles."].map((x) => <li key={x} className="flex gap-3 leading-relaxed text-white/90"><Check className="mt-1 size-5 shrink-0 stroke-[3] text-[#ffd84d]" aria-hidden="true" />{x}</li>)}
                </ul>
                <Link to="/empresas" className="mt-auto inline-flex min-h-12 items-center gap-2 font-extrabold text-[#ffd84d] underline underline-offset-4">Publicar una vacante gratis <ArrowRight className="size-5" aria-hidden="true" /></Link>
              </article>
            </div>
          </section>

          {/* 8 · Confianza */}
          <section aria-labelledby="t-confianza" className="px-4 py-16 sm:px-6 md:py-24">
            <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <div className="order-2 lg:order-1">
                <h2 id="t-confianza" className="fx-reveal font-display text-[2rem] font-extrabold leading-[1.1] tracking-tight md:text-[2.9rem]">Mucha gente sabe más de lo que cree</h2>
                <p className="fx-reveal mt-5 text-lg leading-relaxed text-muted-foreground">Y por eso no aplica. Las insignias son 16 situaciones de trabajo que resuelves desde el celular. Sirven para que descubras lo que ya sabes hacer y llegues a la entrevista con más seguridad.</p>
                <p className="fx-reveal mt-4 text-lg leading-relaxed text-muted-foreground">Si te va bien, la insignia sale en tu CV y la empresa puede comprobarla.</p>
                <Link to="/insignias" className="fx-btn mt-7 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-[#0a2f5c] px-6 font-extrabold text-white">Probar una insignia <ArrowRight className="size-5" aria-hidden="true" /></Link>
              </div>
              <div data-scrub className="order-1 mx-auto w-full max-w-[22rem] lg:order-2" aria-hidden="true">
                <svg viewBox="0 0 320 320" className="w-full">
                  {Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2 - Math.PI / 2; return <circle key={i} className="qs-punto" style={{ "--i": i } as Css} cx={(160 + Math.cos(a) * 138).toFixed(1)} cy={(160 + Math.sin(a) * 138).toFixed(1)} r="13" fill={["#1d6ff2", "#ff5c8a", "#0f9d58", "#e0a800"][i % 4]} />; })}
                  <g className="qs-sello" style={{ transformOrigin: "160px 160px" }}>
                    <circle cx="160" cy="160" r="98" fill="#ffd84d" /><circle cx="160" cy="160" r="82" fill="none" stroke="#071a3d" strokeWidth="3" strokeDasharray="4 8" strokeLinecap="round" />
                    <path d="M118 162 l29 29 l58 -62" fill="none" stroke="#071a3d" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                </svg>
              </div>
            </div>
          </section>

          {/* 9 · Herramientas gratis */}
          <section aria-labelledby="t-gratis" className="bg-[#eef3fb] px-4 py-16 sm:px-6 md:py-24">
            <div className="mx-auto max-w-6xl">
              <h2 id="t-gratis" className="fx-reveal max-w-3xl font-display text-[2rem] font-extrabold leading-[1.1] tracking-tight md:text-[2.9rem]">Lo que te ayudaría a conseguir trabajo, gratis</h2>
              <ul data-fx-seen className="fx-cards mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {HERRAMIENTAS.map((x, i) => (
                  <li key={x.to} className="fx-flip" style={{ animationDelay: `${i * 90}ms` }}>
                    <Link to={x.to} className="qs-caja flex h-full flex-col rounded-[28px] bg-white p-6">
                      <x.I className="size-8" style={{ color: x.c }} aria-hidden="true" />
                      <span className="mt-4 text-xl font-extrabold leading-tight">{x.t}</span>
                      <span className="mt-1.5 flex-1 leading-relaxed text-muted-foreground">{x.d}</span>
                      <ArrowRight className="qs-ir mt-4 size-5" style={{ color: x.c }} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>

              {/* 10 · Datos abiertos */}
              <div className="fx-reveal mt-6 grid items-center gap-8 rounded-[36px] bg-[#071a3d] p-6 text-white sm:p-10 lg:grid-cols-[1fr_auto]">
                <div>
                  <h2 className="font-display text-[1.8rem] font-extrabold leading-tight md:text-[2.4rem]">Lo que vemos del mercado, lo publicamos</h2>
                  <p className="mt-3 max-w-2xl text-lg leading-relaxed text-white/85">Cuánto ofrecen por cada puesto, qué áreas están contratando y en qué provincias. Datos abiertos, sacados de las vacantes publicadas en Enlace, para que decidas con información.</p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link to="/observatorio" className="fx-btn inline-flex min-h-12 items-center gap-2 rounded-2xl bg-[#ffd84d] px-5 font-extrabold text-[#071a3d]"><BarChart3 className="size-5" aria-hidden="true" /> Observatorio Laboral</Link>
                    <Link to="/salarios" className="fx-btn inline-flex min-h-12 items-center gap-2 rounded-2xl px-5 font-bold ring-2 ring-white/30 hover:bg-white/10"><Wallet className="size-5" aria-hidden="true" /> Radar de salarios</Link>
                  </div>
                </div>
                {total > 0 && <p className="lg:text-right"><b className="block font-display text-[3.4rem] font-extrabold leading-none tabular-nums text-[#ffd84d] md:text-[4.6rem]" data-count={total} data-fmt="miles">{total.toLocaleString("en-US")}</b><span className="mt-1 block font-semibold text-white/85">vacantes abiertas hoy</span></p>}
              </div>
            </div>
          </section>

          {/* 11 · Compromiso y contacto */}
          <section aria-labelledby="t-compromiso" className="px-4 py-16 sm:px-6 md:py-24">
            <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[.8fr_1.2fr] lg:gap-16">
              <h2 id="t-compromiso" className="fx-reveal font-display text-[2rem] font-extrabold leading-[1.1] tracking-tight md:text-[2.9rem]">Nuestro compromiso contigo</h2>
              <div className="space-y-5 text-lg leading-relaxed">
                <Compromiso t="Nunca te vamos a cobrar por aplicar.">Para cubrir los gastos, algunas páginas pueden mostrar publicidad, siempre identificada. No sale en la ficha de una vacante ni al aplicar.</Compromiso>
                <Compromiso t="Tus datos se cuidan.">No los vendemos. Puedes verlos, corregirlos o borrarlos cuando quieras. Está explicado en <Enlace to="/privacidad">Privacidad</Enlace>.</Compromiso>
                <Compromiso t="Si nos equivocamos, lo arreglamos.">Se nos puede escapar algo. <Link to="/contacto" search={{ tipo: "denuncia" }} className={ENLACE}>Reporta una oferta sospechosa</Link> o <Link to="/contacto" search={{ tipo: "retiro" }} className={ENLACE}>pide corregir una vacante tuya</Link>. Esto último lo hacemos en menos de 48 horas.</Compromiso>
                <Compromiso t="Nos puedes escribir.">A <a href={`mailto:${CORREO_INFO}`} className={`${ENLACE} inline-flex items-center gap-1.5 break-all`}><Mail className="size-5 shrink-0" aria-hidden="true" />{CORREO_INFO}</a> o desde la página de <Enlace to="/contacto">contacto</Enlace>. Si eres universidad, fundación o institución, mira cómo <Enlace to="/alianzas">trabajar juntos</Enlace>.</Compromiso>
              </div>
            </div>
          </section>

          {/* 12 · Cierre */}
          <section aria-labelledby="t-cierre" className="px-4 pb-16 sm:px-6 md:pb-24">
            <div data-scrub className="fx-zoom mx-auto max-w-6xl overflow-hidden bg-[#1557c4] px-6 py-14 text-center text-white sm:px-10 md:py-20">
              <div className="fx-zoom-text">
                <h2 id="t-cierre" className="mx-auto max-w-3xl text-balance font-display text-[2.1rem] font-extrabold leading-[1.1] tracking-tight md:text-[3.3rem]">Tu próxima oportunidad puede estar aquí</h2>
                <p className="mx-auto mt-4 max-w-xl text-lg text-white/90">Y si todavía no está, te ayudamos a prepararte para cuando llegue.</p>
                <div className="mt-8 flex flex-wrap justify-center gap-3">
                  <Link to="/vacantes" className="fx-btn inline-flex min-h-13 items-center gap-2 rounded-2xl bg-[#ffd84d] px-7 py-3.5 font-extrabold text-[#071a3d]">Ver vacantes <ArrowRight className="size-5" aria-hidden="true" /></Link>
                  <Link to="/cv" className="fx-btn inline-flex min-h-13 items-center gap-2 rounded-2xl px-6 py-3.5 font-bold ring-2 ring-white/50 hover:bg-white/10"><FileText className="size-5" aria-hidden="true" /> Hacer mi CV</Link>
                </div>
              </div>
            </div>
            <p className="mx-auto mt-6 max-w-6xl text-xs text-muted-foreground">Las fotos son ilustrativas. Fuente legal: Código de Trabajo de la República Dominicana (Ley 16-92), Principio VII.</p>
          </section>
        </main>
        <Footer />
      </div>
    </div>
  );
}

const ENLACE = "font-bold text-[#1557c4] underline underline-offset-4";
const Enlace = ({ to, children }: { to: string; children: ReactNode }) => <Link to={to} className={ENLACE}>{children}</Link>;
const Rotulo = ({ c, children }: { c: string; children: ReactNode }) => <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest" style={{ color: c }}>{children}</p>;

function Compromiso({ t, children }: { t: string; children: ReactNode }) {
  return <div className="fx-reveal border-b border-border pb-5 last:border-0"><h3 className="text-xl font-extrabold">{t}</h3><p className="mt-1.5 text-muted-foreground">{children}</p></div>;
}

function Msj({ i, de, mio, children }: { i: number; de: string; mio?: boolean; children: ReactNode }) {
  return (
    <div className={`qs-msj flex ${mio ? "justify-end" : ""}`} style={{ "--i": i } as Css}>
      <p className={`max-w-[85%] rounded-3xl px-4 py-3 leading-snug ${mio ? "rounded-br-md bg-[#ffd84d]" : "rounded-bl-md bg-white"}`}><b className="mb-0.5 block text-xs text-[#3d4c66]">{de}</b>{children}</p>
    </div>
  );
}

/** La idea en un vistazo: lo que dice un CV y lo que ve quien recluta. */
function Escena() {
  return (
    <div className="fx-up relative mx-auto h-[26rem] w-full max-w-[30rem] [animation-delay:.25s] sm:h-[31rem]" aria-hidden="true">
      <div className="fx-depth-back absolute inset-0">
        <div className="bt-mancha absolute bottom-0 left-1/2 h-[82%] w-[86%] -translate-x-1/2 bg-[#ffd84d]" />
        <svg viewBox="0 0 120 120" className="absolute left-0 top-4 size-24 text-[#ff5c8a]"><path className="bt-dibuja" d="M60 10 A 50 46 0 1 1 20 30" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" pathLength={1} /></svg>
      </div>
      <img src={U(FOTO.portada, 720, 900)} alt="" width={720} height={900} fetchPriority="high" className="bt-mancha-foto absolute bottom-2 left-1/2 h-[86%] w-[76%] -translate-x-1/2 object-cover object-top" />
      <div className="fx-depth-front absolute inset-0">
        <div className="fx-pop absolute -left-1 top-[9%] w-[10.5rem] rounded-2xl bg-white p-3.5 text-[#071a3d] shadow-[0_24px_50px_-20px_rgb(0_0_0/.7)] sm:-left-6 sm:w-[12rem]" style={{ animationDelay: ".6s, 1.4s" }}>
          <p className="text-xs font-bold text-[#5b6b85]">El CV dice</p>
          <p className="mt-0.5 font-extrabold leading-tight">Cajera, 2 años</p>
        </div>
        <div className="fx-pop absolute -right-1 bottom-[7%] w-[13.5rem] rounded-2xl rounded-br-md bg-white p-3.5 text-[#071a3d] shadow-[0_24px_50px_-20px_rgb(0_0_0/.7)] sm:-right-5 sm:bottom-[11%] sm:w-[15.5rem] sm:p-4" style={{ animationDelay: ".95s, 2s" }}>
          <p className="text-xs font-bold text-[#1557c4]">Un reclutador ve</p>
          <p className="mt-1 text-[0.95rem] font-semibold leading-relaxed sm:text-base">Alguien que <span className="qs-marca">cuadra dinero</span>, <span className="qs-marca" style={{ "--d": "1.9s" } as Css}>trata con público</span> y <span className="qs-marca" style={{ "--d": "2.4s" } as Css}>resuelve bajo presión</span>.</p>
        </div>
      </div>
    </div>
  );
}
