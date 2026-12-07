import { createFileRoute, Link } from "@tanstack/react-router";
import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Accessibility, ArrowRight, Brain, ChevronDown, ChevronRight, BellRing, Clock, BookOpen, Building2, Compass, CheckCircle2, ExternalLink, Flag, GraduationCap, HeartHandshake, Landmark, MessageCircle, Scale, Search, ShieldCheck, Sparkles, Sprout, X } from "lucide-react";

import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { AlertaForm } from "@/components/site/AlertaForm";
import { LogoMarca } from "@/components/site/Logo";
import { EnlaceAnimado } from "@/components/site/EnlaceAnimado";
import { iniciarFx } from "@/lib/fx-pagina";
import { provincias } from "@/lib/data";
import { enCamino, revisarDiscriminacion } from "@/lib/inclusion";
import { SITIO, useVacantes, type Vacante } from "@/lib/vacantes";

export const Route = createFileRoute("/empleo-para-todos")({
  head: () => ({
    meta: [
      { title: "Empleo para todas las personas | Enlace Laboral" },
      { name: "description", content: "En Enlace Laboral está prohibido pedir edad, sexo o foto. Primer empleo, pasantías, horario flexible e inclusión: vacantes reales, un plan claro y apoyo en República Dominicana." },
      { property: "og:title", content: "Empleo para todas las personas · Enlace Laboral" },
      { property: "og:description", content: "Vacantes reales para tu situación, un plan en 3 pasos y a quién acudir. Gratis y sin discriminación." },
    ],
    links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/empleo-para-todos" }],
  }),
  component: EmpleoParaTodos,
});

type Recurso = { n: string; d: string; url?: string };
type Paso = { t: string; d: string; link?: { to: string; search?: Record<string, string>; t: string } };
type Camino = {
  id: "primer-empleo" | "estudiantes" | "horario-flexible" | "discapacidad" | "neurodivergencia";
  I: typeof Sprout;
  color: string; // acento del camino
  suave: string; // fondo suave del camino
  t: string; // en el selector
  d: string;
  titulo: string;
  frase: string;
  nota: string; // qué cuenta como vacante para este camino
  plan: Paso[];
  derechos: string[];
  recursos: Recurso[];
  vacio: { texto: string; link?: { to: string; search?: Record<string, string>; t: string } };
};

const INFOTEP: Recurso = { n: "INFOTEP", d: "Cursos técnicos gratuitos en todo el país y Formación Dual (estudias y practicas en una empresa).", url: "https://www.infotep.gob.do" };
const SENAE: Recurso = { n: "Servicio Nacional de Empleo (Ministerio de Trabajo)", d: "Bolsa electrónica de empleo, ferias de empleo y oficinas territoriales que te orientan sin costo.", url: "https://mt.gob.do" };
const CONADIS: Recurso = { n: "CONADIS", d: "Consejo Nacional de Discapacidad: orientación, programas y ferias de empleo inclusivas junto al Ministerio de Trabajo.", url: "https://conadis.gob.do" };
const OPORTUNIDAD: Recurso = { n: "Oportunidad 14-24", d: "Programa del Gabinete de Política Social para jóvenes de 14 a 24 años que no estudian ni trabajan: formación técnica y apoyo para conseguir empleo." };

const CAMINOS: Camino[] = [
  {
    id: "primer-empleo", I: Sprout, color: "#0f7a43", suave: "#e6f5ec", t: "Busco mi primer empleo", d: "Nunca has trabajado o estás empezando.",
    titulo: "Mi primer empleo", frase: "Todo el mundo empezó sin experiencia. Lo que cuenta es lo que ya sabes hacer.",
    nota: "Vacantes que no piden experiencia.",
    plan: [
      { t: "Descubre para qué eres bueno", d: "La Brújula del primer empleo: 12 preguntas, 3 minutos. Te dice qué áreas van contigo y qué puestos buscar sin experiencia.", link: { to: "/herramientas/brujula", t: "Hacer la Brújula" } },
      { t: "Haz tu CV en 5 minutos", d: "Cuenta lo que hiciste en la escuela, la iglesia, el deporte, el voluntariado o ayudando en el negocio familiar. Tiene ejemplos para quienes empiezan.", link: { to: "/cv", t: "Hacer mi CV gratis" } },
      { t: "Practica la entrevista", d: "Te mostramos las preguntas que más hacen y cómo responderlas con tus propias palabras.", link: { to: "/entrevista", t: "Practicar ahora" } },
      { t: "Aplica a varias esta semana", d: "Mientras más apliques, más rápido llega la primera llamada. Activa una alerta y te avisamos cuando salgan nuevas." },
    ],
    derechos: [
      "Desde el primer día te corresponde al menos el salario mínimo de tu sector y estar inscrito en la TSS (salud y pensión).",
      "Ninguna empresa seria te cobra por entrevistarte, capacitarte o contratarte.",
    ],
    recursos: [INFOTEP, SENAE],
    vacio: { texto: "En este momento no hay vacantes sin experiencia en esa provincia. Prueba con todo el país." },
  },
  {
    id: "estudiantes", I: GraduationCap, color: "#1d6ff2", suave: "#e8f0fe", t: "Estoy estudiando", d: "Pasantías y medio tiempo que respetan tus clases.",
    titulo: "Estudiantes y jóvenes", frase: "Estudiar y trabajar a la vez es posible si el horario te acompaña.",
    nota: "Pasantías y trabajos de medio tiempo.",
    plan: [
      { t: "Busca pasantías y medio tiempo", d: "Son las vacantes que mejor se acomodan a tu horario de clases. Aquí abajo tienes las de ahora." },
      { t: "Pregunta en tu universidad o centro", d: "Casi todos tienen bolsa de empleo y acuerdos de pasantía con empresas. Es un camino directo." },
      { t: "Arma tu CV de estudiante", d: "Pon tu carrera, el año que cursas, proyectos de clase y cursos cortos. Eso vale.", link: { to: "/cv", t: "Hacer mi CV" } },
    ],
    derechos: [
      "Si trabajas, aunque sea medio tiempo, tienes derecho a salario y a estar inscrito en la TSS.",
      "Si tienes entre 14 y 24 años y ahora mismo no estudias ni trabajas, el programa Oportunidad 14-24 te forma gratis en un oficio.",
    ],
    recursos: [INFOTEP, OPORTUNIDAD],
    vacio: { texto: "En este momento no hay pasantías ni medio tiempo en esa provincia. Prueba con todo el país." },
  },
  {
    id: "horario-flexible", I: Clock, color: "#be185d", suave: "#fce7f1", t: "Necesito horario flexible", d: "Medio tiempo y trabajos desde casa.",
    titulo: "Horario flexible", frase: "Si estudias, cuidas a alguien o tienes otro trabajo, el horario importa. Aquí lo encuentras.",
    nota: "Medio tiempo, desde casa o con horario flexible.",
    plan: [
      { t: "Busca medio tiempo o desde casa", d: "Son las vacantes que mejor se acomodan a otros compromisos. Aquí abajo están las de ahora." },
      { t: "Habla de horarios con naturalidad", d: "En la entrevista puedes preguntar por turnos y flexibilidad. Es una pregunta normal." },
      { t: "Activa una alerta", d: "Te avisamos por correo cuando salgan vacantes nuevas, para que no tengas que estar buscando cada día." },
    ],
    derechos: [
      "Ninguna empresa puede decidir por si tienes hijos o por tu estado civil. En Enlace Laboral está prohibido preguntarlo en el aviso.",
      "Si trabajas medio tiempo o desde casa, también te corresponden salario y TSS.",
    ],
    recursos: [SENAE, INFOTEP],
    vacio: { texto: "No hay vacantes de medio tiempo ni desde casa en esa provincia ahora mismo. Prueba con todo el país." },
  },
  {
    id: "discapacidad", I: Accessibility, color: "#6d28d9", suave: "#f0e9fd", t: "Tengo una discapacidad", d: "Empresas que adaptan la entrevista y el puesto.",
    titulo: "Personas con discapacidad", frase: "El talento no tiene una sola forma. Tú decides qué contar y cuándo.",
    nota: "Vacantes que la empresa marcó como inclusivas.",
    plan: [
      { t: "Decide qué contar y cuándo", d: "No estás obligado a decirlo en el CV. Puedes contarlo cuando te sientas cómodo." },
      { t: "Pide los ajustes que necesitas", d: "Intérprete de señas, lugar accesible o más tiempo. Escríbelo en el mensaje al aplicar: es tu derecho pedirlo." },
      { t: "Busca las ferias inclusivas", d: "El Ministerio de Trabajo y CONADIS organizan ferias de empleo para personas con discapacidad." },
    ],
    derechos: [
      "La Ley 5-13 establece igualdad de oportunidades y cuotas de empleo: 5% de la nómina en el sector público y 2% en el privado.",
      "Ningún aviso en Enlace Laboral puede pedir «sin discapacidad» o «perfecto estado de salud».",
    ],
    recursos: [CONADIS, SENAE],
    vacio: { texto: "Todavía ninguna empresa ha marcado sus vacantes como inclusivas. Las estamos invitando a hacerlo. Mientras tanto, mira las vacantes desde casa.", link: { to: "/vacantes", search: { modalidad: "Remoto" }, t: "Ver vacantes desde casa" } },
  },
  {
    id: "neurodivergencia", I: Brain, color: "#0e7490", suave: "#e0f4f8", t: "Soy neurodivergente", d: "Autismo, TDAH, dislexia: empresas que se adaptan a tu forma de pensar.",
    titulo: "Personas neurodivergentes", frase: "Tu cerebro funciona distinto, y eso también es talento. Busca empresas que lo valoren.",
    nota: "Vacantes que la empresa marcó como inclusivas para personas neurodivergentes.",
    plan: [
      { t: "Tú decides qué contar y cuándo", d: "No tienes que poner tu diagnóstico en el CV. Si lo cuentas, que sea porque te ayuda a pedir lo que necesitas." },
      { t: "Pide lo que te ayuda a rendir", d: "Las preguntas por escrito antes de la entrevista, un lugar tranquilo, instrucciones paso a paso o más tiempo para una prueba. Escríbelo en el mensaje al aplicar." },
      { t: "Muestra lo que haces bien", d: "Atención al detalle, ideas distintas, memoria, enfoque profundo en lo que te apasiona: dilo con ejemplos concretos.", link: { to: "/cv", t: "Hacer mi CV" } },
      { t: "Apóyate en tu red", d: "Fundaciones y asociaciones de autismo y TDAH orientan a familias y personas adultas, y a veces conocen empresas que contratan." },
    ],
    derechos: [
      "Ningún aviso en Enlace Laboral puede pedir «sin autismo», «sin TDAH» o «sin trastornos mentales».",
      "La Ley 34-23 protege los derechos de las personas autistas a la atención y la inclusión. Si tu condición está reconocida como discapacidad, la Ley 5-13 también te protege y puedes acudir a CONADIS.",
    ],
    recursos: [CONADIS, SENAE],
    vacio: { texto: "Todavía ninguna empresa ha marcado sus vacantes como inclusivas para personas neurodivergentes. Las estamos invitando. Mientras tanto, mira las vacantes desde casa.", link: { to: "/vacantes", search: { modalidad: "Remoto" }, t: "Ver vacantes desde casa" } },
  },
];

const textoAviso = (j: Vacante) => `${j.titulo}\n${j.descripcion}\n${j.requisitos.join("\n")}`;
const compartir = (c: Camino) => `https://wa.me/?text=${encodeURIComponent(`${c.titulo}: vacantes reales, un plan en 3 pasos y a quién acudir, gratis. Míralo en Enlace Laboral 👉 ${SITIO}/empleo-para-todos#${c.id}`)}`;
const acento = (c: Camino) => ({ "--acento": c.color, "--suave": c.suave }) as CSSProperties;
type Css = CSSProperties & Record<`--${string}`, string | number>;
const PROHIBIDO = ["Edad", "Sexo", "Foto o CV con foto", "Estado civil o hijos", "Rasgos físicos", "«Buena presencia»", "Religión"];
const CINTA = ["Sin pedir edad", "Sin pedir sexo", "Sin pedir foto", "Primer empleo", "Para estudiantes", "Horario flexible", "Empleo inclusivo", "Neurodivergencia", "Sin cobros por contratarte", "Vacantes reales"];
const BRUJULA = "¿No sabes por dónde empezar? Usa la Brújula";

/** Cuenta desde 0 hasta el número real (solo la primera vez). */
function Cuenta({ n, sufijo = "" }: { n: number; sufijo?: string }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!n) { setV(0); return; }
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setV(n); return; }
    let raf = 0; const t0 = performance.now(); const dur = 1100;
    const paso = () => { const p = Math.min(1, Math.max(0, (performance.now() - t0) / dur)); setV(Math.round(n * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(paso); };
    raf = requestAnimationFrame(paso);
    const fin = setTimeout(() => { cancelAnimationFrame(raf); setV(n); }, dur + 200);
    return () => { cancelAnimationFrame(raf); clearTimeout(fin); };
  }, [n]);
  return <>{v.toLocaleString("es-DO")}{sufijo}</>;
}

/** La idea de Enlace en un dibujo: los caminos que se conectan en el centro. */
function Constelacion({ porCamino, cargando }: { porCamino: Record<Camino["id"], Vacante[]>; cargando: boolean }) {
  const pos = [[50, 8], [91, 37], [75, 88], [25, 88], [9, 37]] as const;
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[26rem]" aria-hidden="true">
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible">
        <g className="ept-orbita"><circle cx="50" cy="50" r="44" fill="none" stroke="rgb(255 255 255 / .12)" strokeWidth=".3" strokeDasharray="1 2.4" /></g>
        <circle cx="50" cy="50" r="30" fill="none" stroke="rgb(255 255 255 / .08)" strokeWidth=".3" />
        {pos.map(([x, y], i) => <line key={i} x1="50" y1="50" x2={x} y2={y} stroke={CAMINOS[i]!.color === "#1d6ff2" ? "#8ec1ff" : "rgb(255 255 255 / .55)"} strokeWidth=".45" className="ept-linea" style={{ animationDelay: `${i * -0.3}s` }} />)}
      </svg>
      <div className="ept-nodo left-1/2 top-1/2 grid size-24 place-items-center rounded-full bg-white shadow-[0_20px_50px_-10px_rgb(0_0_0/.45)] sm:size-28" style={{ animationDuration: "7s" }}>
        <LogoMarca className="h-12 w-auto sm:h-14" />
      </div>
      {CAMINOS.map((c, i) => {
        const [x, y] = pos[i]!;
        return (
          <div key={c.id} className="ept-nodo" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * -1.1}s` }}>
            <div className="relative grid size-14 place-items-center rounded-2xl bg-white shadow-[0_14px_30px_-12px_rgb(0_0_0/.5)] sm:size-16" style={{ color: c.color }}>
              <span className="ept-latido absolute inset-0 -z-10 rounded-2xl" style={{ color: c.color, animationDelay: `${i * 0.45}s` }} />
              <c.I className="size-7" />
              <span className="absolute -right-2 -top-2 min-w-6 rounded-full px-1.5 py-0.5 text-center text-[11px] font-extrabold text-white shadow" style={{ background: c.color }}>{cargando ? "·" : porCamino[c.id].length}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const CORTO: Record<Camino["id"], string> = { "primer-empleo": "Primer empleo", estudiantes: "Estudiantes", "horario-flexible": "Horario flexible", discapacidad: "Discapacidad", neurodivergencia: "Neurodivergencia" };
const SECCIONES = [
  { id: "buscador", t: "Buscador", c: "#1d6ff2", I: Search },
  { id: "compromiso", t: "Compromiso", c: "#0a2f5c", I: ShieldCheck },
  ...CAMINOS.map((c) => ({ id: c.id as string, t: CORTO[c.id], c: c.color, I: c.I })),
  { id: "apoyo", t: "A quién acudir", c: "#b45309", I: Landmark },
];

function EmpleoParaTodos() {
  const { jobs, cargando } = useVacantes();

  const porCamino = useMemo(() => Object.fromEntries(CAMINOS.map((c) => [c.id, jobs.filter((j) => enCamino(j, c.id))])) as Record<Camino["id"], Vacante[]>, [jobs]);
  const limpias = useMemo(() => jobs.filter((j) => revisarDiscriminacion(textoAviso(j)).length === 0).length, [jobs]);
  const nProvincias = useMemo(() => new Set(jobs.map((j) => j.provincia)).size, [jobs]);
  const pct = jobs.length ? Math.floor((limpias / jobs.length) * 100) : 0;
  const raiz = useRef<HTMLDivElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const [activo, setActivo] = useState<string>(SECCIONES[0].id);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  useEffect(() => {
    const ver = () => {
      let actual: string = SECCIONES[0].id;
      for (const x of SECCIONES) { const el = document.getElementById(x.id); if (el && el.getBoundingClientRect().top < window.innerHeight * .42) actual = x.id; }
      setActivo(actual);
    };
    ver();
    window.addEventListener("scroll", ver, { passive: true });
    return () => window.removeEventListener("scroll", ver);
  }, []);
  useEffect(() => {
    const caja = barra.current; const el = caja?.querySelector<HTMLElement>('[aria-current="location"]');
    if (caja && el && caja.scrollWidth > caja.clientWidth) caja.scrollTo({ left: el.offsetLeft - (caja.clientWidth - el.clientWidth) / 2, behavior: "smooth" });
  }, [activo]);

  return (
    <div ref={raiz} className="min-h-screen bg-[#06142a] text-foreground">
      <Header />
      <header data-fx-stack-first data-fx-depth className="hero-dark px-4 pb-24 pt-10 sm:px-6 md:pb-28 md:pt-14">
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -left-24 top-24 size-80 rounded-full bg-[#7ee2a8]/20 blur-[100px]" />
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-20 bottom-0 size-96 rounded-full bg-[#ff9ccf]/15 blur-[110px] [animation-delay:-7s]" />
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute left-1/2 top-0 size-72 rounded-full bg-[#8ec1ff]/15 blur-[100px] [animation-delay:-12s]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="fx-up inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-white/90 ring-1 ring-white/15"><HeartHandshake className="size-4 text-[#7ee2a8]" aria-hidden="true" /> Cero discriminación</p>
            <h1 className="fx-up mt-4 max-w-3xl [animation-delay:.1s] text-balance font-display text-[2.1rem] font-extrabold leading-[1.08] tracking-tight md:text-[3.4rem]">
              Empleo para <span className="bg-gradient-to-r from-[#7ee2a8] via-[#8ec1ff] to-[#ffb3d9] bg-clip-text text-transparent">todas las personas</span>
            </h1>
            <p className="fx-up mt-4 max-w-xl text-lg text-white/85 [animation-delay:.2s]">Aquí nadie se queda fuera por su edad, su sexo, su apariencia o su historia. Te conectamos con vacantes reales y te acompañamos a dar el paso, sea tu primer empleo o el próximo.</p>
            <div className="fx-up mt-6 flex flex-wrap gap-3 [animation-delay:.3s]">
              <a href="#buscador" className="fx-btn btn-aplicar inline-flex h-12 items-center gap-2 rounded-xl px-6 text-base"><Search className="size-5" aria-hidden="true" /> Encontrar mi vacante</a>
              <a href="#compromiso" className="fx-btn vidrio inline-flex h-12 items-center gap-2 rounded-xl px-5 text-base font-bold text-white hover:bg-white/15"><ShieldCheck className="size-5" aria-hidden="true" /> Nuestro compromiso</a>
            </div>
            <dl className="fx-up mt-8 grid max-w-xl [animation-delay:.4s] grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                [jobs.length, "", "vacantes abiertas"],
                [porCamino["primer-empleo"].length, "", "sin pedir experiencia"],
                [nProvincias, "", "provincias"],
                [pct, "%", "sin pedir edad, sexo ni foto"],
              ].map(([n, suf, t]) => (
                <div key={t as string} className="vidrio rounded-2xl px-3.5 py-3">
                  <dd className="text-2xl font-extrabold tabular-nums">{cargando ? "…" : <Cuenta n={n as number} sufijo={suf as string} />}</dd>
                  <dt className="text-[11px] font-semibold leading-tight text-white/75">{t as string}</dt>
                </div>
              ))}
            </dl>
          </div>
          <div className="fx-up hidden [animation-delay:.3s] lg:block"><div className="fx-depth-front"><Constelacion porCamino={porCamino} cargando={cargando} /></div></div>
        </div>

        <nav aria-label="Elige tu camino" data-fx-seen className="fx-cards relative mx-auto mt-10 grid max-w-6xl grid-cols-2 gap-3 lg:grid-cols-5">
          {CAMINOS.map((c, i) => (
            <a key={c.id} href={`#${c.id}`} style={{ ...acento(c), animationDelay: `${500 + i * 110}ms` }} className="fx-flip fx-tilt group relative overflow-hidden rounded-2xl bg-white/[0.07] p-4 ring-1 ring-white/15 backdrop-blur-sm last:col-span-2 hover:bg-white/[0.13] hover:ring-white/30 lg:last:col-span-1">
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1" style={{ background: c.color }} />
              <span className="grid size-10 place-items-center rounded-xl bg-white text-[var(--acento)] shadow-sm"><c.I className="size-5" aria-hidden="true" /></span>
              <p className="mt-3 text-[15px] font-extrabold leading-snug sm:text-base">{c.t}</p>
              <p className="mt-0.5 hidden text-sm text-white/75 sm:block">{c.d}</p>
              <p className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-white">{cargando ? "Contando…" : `${porCamino[c.id].length} ${porCamino[c.id].length === 1 ? "vacante" : "vacantes"}`} <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden="true" /></p>
            </a>
          ))}
        </nav>
      </header>

      {/* Todo lo demás se monta sobre la portada */}
      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-background">
        <div className="fx-marquee rounded-t-[40px] bg-gradient-to-r from-[#7ee2a8] via-[#8ec1ff] to-[#ffb3d9] py-4 text-[#0a2f5c]" aria-label="Lo que defendemos">
          <ul>
            {[...CINTA, ...CINTA].map((t, i) => (
              <li key={i} aria-hidden={i >= CINTA.length || undefined} className="flex shrink-0 items-center gap-3 px-4 text-[15px] font-extrabold md:text-base"><HeartHandshake className="size-4 shrink-0 opacity-60" aria-hidden="true" /> {t}</li>
            ))}
          </ul>
        </div>

        <div className="sticky z-40 border-b border-border/70 bg-background/85 backdrop-blur-md" style={{ top: "var(--hdr, 64px)" }}>
          <nav aria-label="Secciones de la página" className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-6">
            <div ref={barra} className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {SECCIONES.map((x) => {
                const on = activo === x.id;
                return (
                  <a key={x.id} href={`#${x.id}`} aria-current={on ? "location" : undefined} style={on ? { background: x.c } : undefined} className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold transition duration-300 ${on ? "text-white shadow-[0_8px_20px_-10px_rgba(10,47,92,.8)]" : "text-muted-foreground hover:bg-surface hover:text-foreground"}`}>
                    <x.I className="size-4" style={on ? undefined : { color: x.c }} aria-hidden="true" /> {x.t}
                  </a>
                );
              })}
            </div>
          </nav>
          <div className="h-[3px]"><div data-fx-progreso className="h-full origin-left bg-gradient-to-r from-[#7ee2a8] via-[#8ec1ff] to-[#ffb3d9]" style={{ transform: "scaleX(0)" }} /></div>
        </div>

      <main className="ept-grano px-4 py-16 sm:px-6"><div className="mx-auto max-w-6xl space-y-24">
        <div data-scrub className="fx-tilt3d"><Buscador porCamino={porCamino} cargando={cargando} /></div>

        <BannerBrujula />

        <div>
          <section id="compromiso" aria-labelledby="t-compromiso" className="fx-reveal scroll-mt-36 grid gap-6 rounded-[2rem] border border-border bg-surface p-6 shadow-[0_24px_48px_-36px_rgb(10_47_92/0.5)] sm:p-10 lg:grid-cols-[1fr_1.2fr]">
            <div>
              <span className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground"><Scale className="size-6" aria-hidden="true" /></span>
              <h2 id="t-compromiso" className="mt-4 font-display text-[1.7rem] font-extrabold leading-tight">Nuestro compromiso</h2>
              <p className="mt-3 text-muted-foreground">El Código de Trabajo dominicano (Principio VII) prohíbe excluir a una persona por su sexo, edad, raza, color, origen nacional o social, opinión política, militancia sindical o religión. Una empresa solo puede pedir lo que el puesto necesita de verdad.</p>
              <p className="mt-5 text-sm font-extrabold">En Enlace Laboral está prohibido pedir:</p>
              <ul data-scrub className="fx-strike mt-3 flex flex-wrap gap-2" style={{ "--n": PROHIBIDO.length, "--tachado": "#c8102e" } as Css}>
                {PROHIBIDO.map((t, i) => (
                  <li key={t} style={{ "--i": i } as Css} className="inline-flex items-center gap-1.5 rounded-full border border-destructive/25 bg-destructive/[0.06] px-3 py-1.5 text-sm font-semibold text-destructive"><X className="ept-x size-3.5" aria-hidden="true" /> <span className="ent-viejo">{t}</span></li>
                ))}
              </ul>
              {!cargando && jobs.length > 0 && (
                <div className="mt-6 flex items-center gap-4 rounded-2xl bg-success/10 p-4">
                  <Anillo pct={pct} />
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-bold text-success"><ShieldCheck className="size-4" aria-hidden="true" /> Revisión de hoy</p>
                    <p className="mt-0.5 text-sm"><span className="font-extrabold">{limpias.toLocaleString("es-DO")} de {jobs.length.toLocaleString("es-DO")}</span> vacantes no piden edad, sexo, foto, estado civil ni rasgos físicos.{jobs.length - limpias > 0 ? " Las demás las estamos corrigiendo." : ""}</p>
                  </div>
                </div>
              )}
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {([
                [ShieldCheck, "Revisamos cada aviso", "Quitamos pedidos de edad, sexo, foto o estado civil de las vacantes que publicamos."],
                [Flag, "Si un aviso lo pide, se frena", "El formulario detecta esas frases y no deja publicar hasta que se cambien. Si alguna se escapa, nos llega una alerta y la corregimos."],
                [Sparkles, "Compromisos visibles", "Las empresas marcan «Primer empleo», «Inclusiva», «Para estudiantes» y «Horario flexible». Los ves en cada vacante."],
                [Accessibility, "Página para todos", "Toca el botón de accesibilidad (abajo a la izquierda) para agrandar la letra o subir el contraste."],
              ] as const).map(([I, t, d], i) => {
                const Icono = I as typeof Flag;
                return (
                  <li key={t as string} className="fx-reveal fx-wipe rounded-2xl border border-border bg-background p-4 transition-shadow hover:shadow-[0_20px_40px_-28px_rgba(10,47,92,.5)]" style={{ "--fx-d": `${i * 110}ms` } as Css}>
                    <span className="ent-ico grid size-10 place-items-center rounded-xl bg-[#0a2f5c] text-[#ffd84d]"><Icono className="size-5" aria-hidden="true" /></span>
                    <p className="mt-2 font-bold">{t as string}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{d as string}</p>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {CAMINOS.map((c, i) => <Seccion key={c.id} c={c} vacantes={porCamino[c.id]} cargando={cargando} invertido={i % 2 === 1} />)}

        <div>
          <EnlaceAnimado className="rounded-[2rem]">
            <p className="mx-auto max-w-2xl text-balance font-display text-xl font-extrabold leading-snug sm:text-[1.6rem]">«Un empleo cambia una casa entera. Por eso aquí nadie se queda fuera por su edad, su sexo, su apariencia o su historia.»</p>
            <p className="mt-3 text-sm font-semibold text-white/80">Equipo Enlace Laboral</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {CAMINOS.map((c) => <a key={c.id} href={`#${c.id}`} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold ring-1 ring-white/25 backdrop-blur transition-colors hover:bg-white/25"><c.I className="size-4" aria-hidden="true" /> {c.titulo}</a>)}
            </div>
          </EnlaceAnimado>
        </div>

        <div>
          <section id="apoyo" aria-labelledby="t-apoyo" className="scroll-mt-36">
            <div className="fx-reveal flex items-end justify-between gap-4">
              <div>
                <h2 id="t-apoyo" className="flex items-center gap-2 font-display text-[1.7rem] font-extrabold"><Landmark className="size-7 text-primary" aria-hidden="true" /> A quién acudir</h2>
                <p className="mt-1 text-muted-foreground">Instituciones públicas que te apoyan gratis, además de Enlace Laboral.</p>
              </div>
            </div>
            <div data-scrub className="fx-deal mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[INFOTEP, SENAE, CONADIS, OPORTUNIDAD].map((r, i) => <div key={r.n} style={{ "--k": [1.5, .5, -.5, -1.5][i]!, zIndex: [1, 2, 2, 1][i] } as Css}><RecursoTarjeta r={r} color={["#0f7a43", "#1d6ff2", "#6d28d9", "#b45309"][i]!} /></div>)}
            </div>
          </section>
        </div>

        <div>
          <section data-scrub aria-labelledby="t-derechos" className="fx-zoom relative grid items-center gap-6 overflow-hidden bg-[#0a2f5c] p-6 text-white sm:p-10 md:grid-cols-[auto_1fr]">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-[#1d6ff2]/40 blur-[90px]" />
            <span className="fx-zoom-art relative grid size-16 place-items-center rounded-2xl bg-[#ffd84d] text-[#3d2f00]"><Flag className="size-8" aria-hidden="true" /></span>
            <div className="fx-zoom-text relative">
              <h2 id="t-derechos" className="font-display text-[1.7rem] font-extrabold">¿Viste un aviso que excluye?</h2>
              <p className="mt-2 max-w-2xl text-white/85">Si una vacante en Enlace Laboral pide edad, sexo, foto, estado civil o algo que no tiene que ver con el trabajo, toca «Reportar» en la vacante y la revisamos. Para casos en tu trabajo, puedes orientarte en el <a href="https://mt.gob.do" target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-4">Ministerio de Trabajo</a>.</p>
              <p className="mt-3 text-sm text-white/70">Recuerda: ninguna empresa seria te cobra por entrevistarte o contratarte.</p>
            </div>
          </section>
        </div>

        <div>
          <section aria-labelledby="t-aliados" className="grid gap-4 md:grid-cols-2">
            <div className="fx-reveal fx-left fx-tilt relative overflow-hidden rounded-[2rem] border border-border bg-surface p-7">
              <span aria-hidden="true" className="absolute -right-8 -top-8 size-32 rounded-full bg-[#1d6ff2]/10" />
              <span className="relative grid size-12 place-items-center rounded-2xl bg-[#e8f0fe] text-[#1d6ff2]"><Building2 className="size-6" aria-hidden="true" /></span>
              <h2 id="t-aliados" className="relative mt-4 font-display text-xl font-extrabold">¿Eres empresa?</h2>
              <p className="relative mt-2 text-muted-foreground">Marca tus compromisos de inclusión al publicar: primer empleo, inclusiva, horario flexible o para estudiantes. Recuerda: aquí no se puede pedir edad, sexo ni foto. Las personas los ven en tu vacante y te encuentran aquí. Publicar es gratis.</p>
              <Link to="/empresas" className="relative mt-5 inline-flex items-center gap-1.5 font-bold text-primary">Publicar una vacante inclusiva <ArrowRight className="size-4" aria-hidden="true" /></Link>
            </div>
            <div className="fx-reveal fx-right fx-tilt relative overflow-hidden rounded-[2rem] border border-border bg-surface p-7">
              <span aria-hidden="true" className="absolute -right-8 -top-8 size-32 rounded-full bg-[#0f7a43]/10" />
              <span className="relative grid size-12 place-items-center rounded-2xl bg-[#e6f5ec] text-[#0f7a43]"><GraduationCap className="size-6" aria-hidden="true" /></span>
              <h2 className="relative mt-4 font-display text-xl font-extrabold">¿Universidad, centro de formación o fundación?</h2>
              <p className="relative mt-2 text-muted-foreground">Conecta a tus estudiantes, egresados o participantes con empresas que contratan. Sin costo.</p>
              <Link to="/alianzas" className="relative mt-5 inline-flex items-center gap-1.5 font-bold text-primary">Unirme como aliado <ArrowRight className="size-4" aria-hidden="true" /></Link>
            </div>
          </section>
        </div>
        <p className="text-xs text-muted-foreground">Información general, no asesoría legal. Las cifras se calculan en vivo con las vacantes publicadas en Enlace Laboral. Fuentes: Código de Trabajo de la República Dominicana (Principio VII); Ley 5-13 sobre discapacidad (cuotas reportadas por elDinero, enero 2026); Ministerio de Trabajo (Servicio Nacional de Empleo); Gabinete de Política Social (Oportunidad 14-24).</p>
      </div></main>
      </div>
      <div className="relative z-10"><Footer /></div>
    </div>
  );
}

/** Anillo de porcentaje (revisión anti-discriminación). */
function Anillo({ pct }: { pct: number }) {
  const r = 22, l = 2 * Math.PI * r;
  return (
    <div className="relative grid size-16 shrink-0 place-items-center">
      <svg viewBox="0 0 52 52" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="26" cy="26" r={r} fill="none" stroke="currentColor" strokeWidth="5" className="text-success/20" />
        <circle cx="26" cy="26" r={r} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" className="text-success transition-[stroke-dashoffset] duration-1000" strokeDasharray={l} strokeDashoffset={l * (1 - pct / 100)} />
      </svg>
      <span className="text-sm font-extrabold text-success">{pct}%</span>
    </div>
  );
}

/** «Encuentra en 1 minuto»: eliges tu situación y tu provincia, y ves vacantes reales al instante. */
function Buscador({ porCamino, cargando }: { porCamino: Record<Camino["id"], Vacante[]>; cargando: boolean }) {
  const [camino, setCamino] = useState<Camino["id"]>("primer-empleo");
  const [provincia, setProvincia] = useState("");
  const c = CAMINOS.find((x) => x.id === camino)!;
  const lista = porCamino[camino].filter((j) => !provincia || j.provincia === provincia);
  return (
    <section id="buscador" aria-labelledby="t-buscador" style={acento(c)} className="relative scroll-mt-36 overflow-hidden rounded-[2rem] border border-border bg-surface p-6 shadow-[0_30px_60px_-40px_rgb(10_47_92/0.55)] sm:p-10">
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 transition-colors duration-500" style={{ background: c.color }} />
      <span aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full opacity-60 blur-2xl transition-colors duration-500" style={{ background: c.suave }} />
      <div className="relative">
        <p className="eyebrow">Buscador rápido</p>
        <h2 id="t-buscador" className="mt-1 font-display text-[1.7rem] font-extrabold leading-tight sm:text-[2rem]">Encuentra tu vacante en 1 minuto</h2>
        <p className="mt-1 text-muted-foreground">Dinos qué te describe y dónde vives. Te mostramos vacantes reales, abiertas hoy.</p>
        <div className="mt-6 flex flex-wrap gap-2" role="radiogroup" aria-label="¿Qué te describe?">
          {CAMINOS.map((x) => {
            const activo = camino === x.id;
            return (
              <button key={x.id} type="button" role="radio" aria-checked={activo} onClick={() => setCamino(x.id)}
                style={activo ? { background: x.color, borderColor: x.color } : undefined}
                className={`inline-flex items-center gap-2 rounded-full border-2 px-4 py-2 text-sm font-bold transition-all duration-300 ${activo ? "scale-[1.03] text-white shadow-md" : "border-border bg-background hover:-translate-y-0.5 hover:shadow-sm"}`}>
                <x.I className="size-4" style={activo ? undefined : { color: x.color }} aria-hidden="true" /> {x.t}
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex flex-wrap items-end gap-4">
          <label className="block min-w-[15rem]">
            <span className="text-xs font-semibold text-muted-foreground">Provincia</span>
            <select value={provincia} onChange={(e) => setProvincia(e.target.value)} className="mt-1 h-12 w-full rounded-xl border-2 border-input bg-background px-3 text-sm font-semibold outline-none transition-colors focus:border-[var(--acento)]">
              <option value="">Todo el país</option>
              {provincias.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>
          <p className="pb-3 text-sm" aria-live="polite">
            <span className="text-2xl font-extrabold tabular-nums" style={{ color: c.color }}>{cargando ? "…" : lista.length}</span>{" "}
            <span className="font-semibold">{lista.length === 1 ? "vacante" : "vacantes"} para ti</span>
            <span className="text-muted-foreground"> · {c.nota}</span>
          </p>
        </div>
        {!cargando && (lista.length > 0 ? (
          <div key={`${camino}-${provincia}`} className="vista-entra">
            <ul className="mt-6 grid gap-2 lg:grid-cols-2">{lista.slice(0, 4).map((j, i) => <li key={j.id} className={i >= 3 ? "hidden lg:block" : ""}><VacanteFila job={j} color={c.color} /></li>)}</ul>
            {lista.length > 3 && <Link to="/vacantes" search={{ incl: camino, provincia: provincia || undefined } as never} className="btn-aplicar mt-6 inline-flex h-12 items-center gap-2 rounded-xl px-6">Ver las {lista.length} vacantes <ArrowRight className="size-4" aria-hidden="true" /></Link>}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl p-5 text-sm" style={{ background: c.suave }}>
            <p>{provincia && porCamino[camino].length > 0 ? c.vacio.texto.replace(/Prueba con todo el país\.?/, "") : c.vacio.texto}</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {provincia && porCamino[camino].length > 0 && <button type="button" onClick={() => setProvincia("")} className="font-bold hover:underline" style={{ color: c.color }}>Ver en todo el país ({porCamino[camino].length})</button>}
              {c.vacio.link && <Link to={c.vacio.link.to} search={c.vacio.link.search as never} className="font-bold hover:underline" style={{ color: c.color }}>{c.vacio.link.t}</Link>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function Seccion({ c, vacantes, cargando, invertido }: { c: Camino; vacantes: Vacante[]; cargando: boolean; invertido: boolean }) {
  const [alerta, setAlerta] = useState(false);
  const [verVac, setVerVac] = useState(false);
  const n = vacantes.length;
  return (
    <section id={c.id} aria-labelledby={`t-${c.id}`} style={acento(c)} className="scroll-mt-36">
      <div className={`fx-reveal ${invertido ? "fx-right" : "fx-left"}`}>
        <div data-scrub className="relative overflow-hidden rounded-[2rem] p-6 sm:p-10" style={{ background: `linear-gradient(${invertido ? "225deg" : "135deg"}, ${c.suave} 0%, var(--surface) 70%)` }}>
          <c.I aria-hidden="true" className={`ept-marca pointer-events-none absolute -bottom-10 size-64 opacity-[0.08] ${invertido ? "-left-6" : "-right-6"}`} style={{ color: c.color }} />
          <div className="relative grid gap-8 lg:grid-cols-[19rem_1fr]">
            <div>
              <span className="grid size-14 place-items-center rounded-2xl text-white shadow-lg" style={{ background: c.color, boxShadow: `0 14px 28px -12px ${c.color}` }}><c.I className="size-7" aria-hidden="true" /></span>
              <h2 id={`t-${c.id}`} className="mt-4 font-display text-[1.7rem] font-extrabold leading-tight">{c.titulo}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{c.frase}</p>
              <div className="mt-5 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold tabular-nums" style={{ color: c.color }}>{cargando ? "…" : n}</span>
                <span className="text-sm font-bold">{n === 1 ? "vacante abierta" : "vacantes abiertas"}</span>
              </div>
              <p className="text-xs text-muted-foreground">{c.nota}</p>
              {n > 0 ? (
                <Link to="/vacantes" search={{ incl: c.id } as never} className="mt-5 inline-flex h-12 items-center gap-2 rounded-xl px-5 text-sm font-bold text-white shadow-md transition-transform hover:-translate-y-0.5" style={{ background: c.color }}>Ver las {n} vacantes <ArrowRight className="size-4" aria-hidden="true" /></Link>
              ) : c.vacio.link ? (
                <Link to={c.vacio.link.to} search={c.vacio.link.search as never} className="mt-5 inline-flex h-12 items-center gap-2 rounded-xl px-5 text-sm font-bold text-white shadow-md transition-transform hover:-translate-y-0.5" style={{ background: c.color }}>{c.vacio.link.t} <ArrowRight className="size-4" aria-hidden="true" /></Link>
              ) : null}
              <div className="mt-4 flex flex-col items-start gap-2">
                <button type="button" onClick={() => setAlerta((v) => !v)} aria-expanded={alerta} className="inline-flex items-center gap-1.5 text-sm font-bold hover:underline" style={{ color: c.color }}><BellRing className="size-4" aria-hidden="true" /> Avísame de vacantes nuevas</button>
                <a href={compartir(c)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#178a45] hover:underline"><MessageCircle className="size-4" aria-hidden="true" /> Enviarle esto a alguien</a>
              </div>
            </div>

            <div className="min-w-0 space-y-6">
              {alerta && <div className="vista-entra rounded-2xl border border-border bg-surface p-4"><AlertaForm compacta /></div>}

              <div>
                <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.14em]" style={{ color: c.color }}>Tu plan en {c.plan.length} pasos</p>
                <ol data-scrub="steps" className={`relative grid gap-3 ${c.plan.length === 4 ? "sm:grid-cols-2" : "md:grid-cols-3"}`} style={{ "--n": c.plan.length, "--c": c.color } as Css}>
                  <span aria-hidden="true" className={`absolute left-4 right-4 top-[1.6rem] hidden h-0.5 ${c.plan.length === 4 ? "" : "md:block"}`} style={{ background: `repeating-linear-gradient(90deg, ${c.color}55 0 8px, transparent 8px 14px)` }} />
                  {c.plan.map((p, i) => (
                    <li key={p.t} className="fx-step relative flex flex-col rounded-2xl border border-border bg-surface p-4" style={{ "--i": i } as Css}>
                      <span className="ept-num relative grid size-9 place-items-center rounded-full text-sm font-extrabold text-white ring-4 ring-surface" aria-hidden="true">{i + 1}</span>
                      <p className="mt-3 font-extrabold leading-snug">{p.t}</p>
                      <p className="mt-1 flex-1 text-sm leading-relaxed text-muted-foreground">{p.d}</p>
                      {p.link && <Link to={p.link.to} search={p.link.search as never} className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold hover:underline" style={{ color: c.color }}><BookOpen className="size-4" aria-hidden="true" /> {p.link.t}</Link>}
                    </li>
                  ))}
                </ol>
              </div>

              {!cargando && n > 0 && (
                <div className="rounded-2xl border border-border bg-surface">
                  <button type="button" aria-expanded={verVac} onClick={() => setVerVac(!verVac)} className="flex w-full items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-left">
                    <span className="flex items-center gap-2.5 text-sm font-extrabold"><span className="grid size-8 place-items-center rounded-full text-xs text-white" style={{ background: c.color }}>{n}</span> Ver vacantes de hoy para ti</span>
                    <ChevronDown className={`size-5 shrink-0 text-muted-foreground transition-transform ${verVac ? "rotate-180" : ""}`} aria-hidden="true" />
                  </button>
                  {verVac && (
                    <div className="vista-entra border-t border-border p-3">
                      <ul className="space-y-2">{vacantes.slice(0, 3).map((j) => <li key={j.id}><VacanteFila job={j} color={c.color} /></li>)}</ul>
                      {n > 3 && <Link to="/vacantes" search={{ incl: c.id } as never} className="mt-3 inline-flex items-center gap-1.5 px-1 text-sm font-bold hover:underline" style={{ color: c.color }}>Ver las {n} <ArrowRight className="size-4" aria-hidden="true" /></Link>}
                    </div>
                  )}
                </div>
              )}
              {!cargando && n === 0 && <p className="rounded-2xl border border-dashed p-4 text-sm" style={{ borderColor: `${c.color}66`, background: c.suave }}>{c.vacio.texto}</p>}

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-2xl border border-success/20 bg-surface p-5">
                  <p className="flex items-center gap-2 text-sm font-extrabold text-success"><ShieldCheck className="size-5" aria-hidden="true" /> Tus derechos</p>
                  <ul className="mt-3 space-y-2.5">{c.derechos.map((d) => <li key={d} className="flex gap-2 text-sm leading-relaxed"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />{d}</li>)}</ul>
                </div>
                <div className="rounded-2xl border border-border bg-surface p-5">
                  <p className="flex items-center gap-2 text-sm font-extrabold"><HeartHandshake className="size-5" style={{ color: c.color }} aria-hidden="true" /> Apoyo gratis</p>
                  <ul className="mt-3 space-y-2.5">{c.recursos.map((r) => (
                    <li key={r.n} className="text-sm leading-relaxed">
                      {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-bold hover:underline" style={{ color: c.color }}>{r.n}</a> : <span className="font-bold">{r.n}</span>}: <span className="text-muted-foreground">{r.d}</span>
                    </li>
                  ))}</ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function RecursoTarjeta({ r, color }: { r: Recurso; color: string }) {
  const contenido = (
    <>
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1" style={{ background: color }} />
      <span className="grid size-10 place-items-center rounded-xl text-white" style={{ background: color }}><Landmark className="size-5" aria-hidden="true" /></span>
      <p className="mt-3 flex items-center gap-1.5 font-extrabold">{r.n} {r.url && <ExternalLink className="size-3.5 text-muted-foreground" aria-hidden="true" />}</p>
      <p className="mt-1 text-sm text-muted-foreground">{r.d}</p>
      {r.url && <p className="mt-3 text-xs font-bold" style={{ color }}>{new URL(r.url).hostname.replace(/^www\./, "")}</p>}
    </>
  );
  const clase = "lift relative block overflow-hidden rounded-2xl border border-border bg-surface p-5";
  return r.url
    ? <a href={r.url} target="_blank" rel="noopener noreferrer" className={clase}>{contenido}</a>
    : <div className={clase}>{contenido}</div>;
}

/** Invitación a la Brújula del primer empleo (test de intereses y fortalezas). */
function BannerBrujula() {
  return (
    <section aria-labelledby="t-brujula" className="relative overflow-hidden rounded-[2rem] bg-[linear-gradient(135deg,#0a2f5c_0%,#0f7a43_130%)] p-7 text-white shadow-[0_30px_70px_-30px_rgb(10_47_92/0.7)] sm:p-10">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full border-[18px] border-white/5" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-4 -top-4 size-48 rounded-full border-[10px] border-white/5" />
      <div className="relative grid items-center gap-6 md:grid-cols-[auto_1fr_auto]">
        <span className="brj-rosa grid size-20 place-items-center rounded-full bg-white/10 ring-1 ring-white/20"><Compass className="brj-aguja size-11 text-[#ffd84d]" aria-hidden="true" /></span>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#7ee2a8]">Nuevo · Para tu primer empleo</p>
          <h2 id="t-brujula" data-scrub="steps" aria-label={BRUJULA} className="fx-words mt-1 font-display text-[1.6rem] font-extrabold leading-tight sm:text-[1.9rem]" style={{ "--n": BRUJULA.split(" ").length } as Css}>
            {BRUJULA.split(" ").map((w, i, a) => <span key={i} aria-hidden="true" style={{ "--i": i } as Css} className={i >= a.length - 3 ? "text-[#ffd84d]" : undefined}>{w}{" "}</span>)}
          </h2>
          <p className="mt-2 max-w-2xl text-white/85">12 preguntas sobre lo que te gusta y lo que haces bien. En 3 minutos te decimos qué áreas van contigo, qué puestos buscar sin experiencia, frases para tu CV y vacantes reales para ti.</p>
        </div>
        <Link to="/herramientas/brujula" className="fx-btn inline-flex h-13 items-center justify-center gap-2 rounded-xl bg-[#ffd84d] px-6 py-3.5 font-extrabold text-[#0a2f5c] shadow-[0_12px_24px_-12px_rgba(255,216,77,.9)] transition hover:-translate-y-0.5">Hacer la Brújula <ArrowRight className="size-4" aria-hidden="true" /></Link>
      </div>
    </section>
  );
}

/** Vacante en una sola línea, sin etiquetas: para listas cortas y livianas en el celular. */
function VacanteFila({ job, color }: { job: Vacante; color: string }) {
  return (
    <Link to="/vacantes/$id" params={{ id: job.id }} className="group flex items-center gap-3 rounded-xl border border-border bg-background px-4 py-3 transition hover:border-[var(--acento)] hover:shadow-sm">
      <span aria-hidden="true" className="h-9 w-1 shrink-0 rounded-full" style={{ background: color }} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold leading-snug">{job.titulo}</span>
        <span className="block truncate text-xs text-muted-foreground">{job.empresa} · {job.provincia}{job.salario ? ` · ${job.salario}` : ""}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}
