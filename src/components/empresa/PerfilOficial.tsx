import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, BadgeCheck, Bell, BellRing, Building2, Check, Globe, Handshake, Mail, MessageCircleHeart, PartyPopper, Search, Share2, Sprout, UserSearch, X, type LucideIcon } from "lucide-react";
import { EmpresaAvatar, LogoCirculo } from "@/components/site/EmpresaAvatar";
import { LogoMarca } from "@/components/site/Logo";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { VacanteTarjeta } from "@/components/site/VacanteTarjeta";
import type { CifrasPulso } from "@/components/site/PulsoHoy";
import { Calificaciones } from "@/components/empresa/Calificaciones";
import { Opinar } from "@/components/empresa/Opinar";
import { U } from "@/components/para-todos/foto";
import { iniciarFx } from "@/lib/fx-pagina";
import { SECCIONES_ENLACE, type Ruta } from "@/lib/menu-sitio";
import type { Marca } from "@/lib/motivar-empresas";
import type { OpinionesEmpresa, TipoOpinion } from "@/lib/opiniones";
import type { DatosCasa } from "@/lib/perfil-casa";
import { CORREO_INFO, type Vacante } from "@/lib/vacantes";

/**
 * Perfil oficial de Enlace (/empresa/enlace-rd) · rehecho el 24 dic 2026.
 * Toma las ideas de «Quiénes somos» en corto y enlaza allá; no repite sus textos.
 * Reglas: Kim no sale como persona; no se dice que una empresa publicó lo que cargó Enlace;
 * nada de beneficios, testimonios ni cifras sin respaldo.
 */
type Css = CSSProperties & Record<`--${string}`, string | number>;
const H2 = "font-display text-[2rem] font-extrabold leading-[1.08] tracking-tight md:text-[3rem]";

/** Foto libre de Unsplash, ilustrativa: no es del equipo. */
const FOTO = "photo-1616905796284-be6fe7d90b1e";

const VE = ["Cuadra dinero todos los días", "Trata con público sin perder la calma", "Responde cuando hay presión"];

const PUERTAS: { id: "busco" | "contrato"; I: LucideIcon; t: string; d: string; fondo: string; boton: [Ruta, string]; pasos: [Ruta, string, string][] }[] = [
  { id: "busco", I: Search, t: "Busco trabajo", d: "Todo gratis, de principio a fin.", fondo: "#1557c4", boton: ["/vacantes", "Ver las vacantes"], pasos: [
    ["/cv", "Haz tu CV", "15 diseños, y lo bajas en PDF sin crear cuenta."],
    ["/banco-de-talento", "Déjate encontrar", "Inscríbete en el Banco de Talento. Tu contacto se comparte solo si dices que sí."],
    ["/entrevista", "Practica la entrevista", "Las preguntas que más se hacen y cómo responderlas."],
  ] },
  { id: "contrato", I: UserSearch, t: "Busco personal", d: "Publicar una vacante es gratis.", fondo: "#0b5c33", boton: ["/empresas", "Publicar una vacante"], pasos: [
    ["/empresas", "Publica claro", "Si el anuncio excluye a alguien, el formulario te avisa y te explica por qué."],
    ["/empresas", "Ordena a tus candidatos", "Los recibes en un panel para compararlos y responderles."],
    ["/salarios", "Mira cuánto se ofrece", "El radar de salarios te dice cómo está el mercado para ese puesto."],
  ] },
];

const REVISION: { t: string; nota: string; v: "bien" | "mal" | "falta" }[] = [
  { t: "Recibir, despachar y llevar inventario", nota: "Funciones claras.", v: "bien" },
  { t: "De 18 a 25 años", nota: "La edad no se pide.", v: "mal" },
  { t: "Buena presencia", nota: "No dice nada del trabajo.", v: "mal" },
  { t: "Enviar CV con foto", nota: "La foto no hace falta.", v: "mal" },
  { t: "Salario: a convenir", nota: "No dice cuánto. Te lo avisamos.", v: "falta" },
  { t: "Aplicar por el correo de la empresa", nota: "Sabes a dónde va tu CV.", v: "bien" },
];

const SI: { t: string; d: string; to: Ruta; hash?: string; ir: string; fondo: string }[] = [
  { t: "hablamos de neurodivergencias", d: "Autismo, TDAH, dislexia. Si necesitas las preguntas por escrito o más tiempo, puedes pedirlo. Te decimos cómo, y también orientamos a quien entrevista.", to: "/empleo-para-todos", hash: "neurodivergencia", ir: "Ver qué pedir y cómo decirlo", fondo: "#083f4f" },
  { t: "creemos en la primera oportunidad", d: "Todo el mundo empezó sin experiencia. Lo que hiciste en la escuela, en la iglesia o ayudando en un negocio también cuenta.", to: "/primer-empleo", ir: "Buscar mi primer empleo", fondo: "#0b5c33" },
  { t: "te decimos lo que falta", d: "Si una vacante no trae el sueldo o está incompleta, lo ves antes de aplicar. Así sabes qué preguntar.", to: "/vacantes", ir: "Ver cómo se ve en una vacante", fondo: "#8c1747" },
];

/** Fechas reales de publicación (docs del proyecto). Al agregar algo grande, se suma aquí. */
const HITOS: { f: string; t: string; d: string; to: Ruta }[] = [
  { f: "13 nov", t: "Casa propia", d: "Estrenamos enlacelaboralrd.com.", to: "/" },
  { f: "14 nov", t: "Insignias", d: "Para demostrar lo que sabes hacer. Hoy son 16 situaciones de trabajo.", to: "/insignias" },
  { f: "5 dic", t: "Observatorio Laboral", d: "Lo que vemos del mercado, publicado para todos.", to: "/observatorio" },
  { f: "12 dic", t: "Banco de Talento", d: "Te inscribes en un minuto y las empresas pueden buscarte.", to: "/banco-de-talento" },
  { f: "18 dic", t: "Secciones Enlace", d: `Abrimos con Turismo. Ya son ${SECCIONES_ENLACE.opciones.length}, por sector y por nivel del puesto.`, to: "/turismo" },
  { f: "21 dic", t: "Un CV con más estilo", d: "15 diseños para elegir, gratis.", to: "/cv" },
];

const CUENTA: { I: LucideIcon; t: string; d: string; to: Ruta; ir: string; fondo: string; c: string }[] = [
  { I: PartyPopper, t: "¡Conseguí trabajo!", d: "Cuéntanos dónde. Tu nombre solo sale si nos das permiso.", to: "/consegui-empleo", ir: "Contar mi historia", fondo: "#ffd84d", c: "#071a3d" },
  { I: Sprout, t: "Sigo buscando", d: "Deja tu perfil en el Banco de Talento para que también te busquen a ti.", to: "/banco-de-talento", ir: "Inscribirme gratis", fondo: "#dcebff", c: "#0a2f5c" },
  { I: Mail, t: "Algo no salió bien", d: "Un error, una vacante rara o una idea. Lo leemos.", to: "/contacto", ir: "Escribir a Enlace", fondo: "#ffe3ec", c: "#7a1240" },
];

/** Personas (círculos) y empresas (cuadros) enlazadas a través del símbolo de Enlace. */
function EscenaEnlace() {
  const personas = [[90, 60], [190, 175], [60, 230], [300, 80], [410, 200]] as const;
  const empresas = [[1110, 70], [1010, 175], [1140, 230], [900, 80], [790, 200]] as const;
  return (
    <svg aria-hidden="true" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
      {[...personas, ...empresas].map(([x, y], i) => (
        <path key={i} className="fx-marcha" d={`M${x} ${y} Q ${(x + 600) / 2} ${y} 600 292`} fill="none" stroke={x < 600 ? "#5aa0ff" : "#ffd84d"} strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="4 10" strokeLinecap="round" />
      ))}
      {personas.map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}><circle r="19" fill="#0d3a70" stroke="#5aa0ff" strokeWidth="2" /><circle cy="-5" r="5.5" fill="#cfe2ff" /><path d="M-10 11a10 9 0 0 1 20 0z" fill="#cfe2ff" /></g>
      ))}
      {empresas.map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}><rect x="-19" y="-19" width="38" height="38" rx="10" fill="#0d3a70" stroke="#ffd84d" strokeWidth="2" /><path d="M-9 10V-9H5V10M5 -1H10V10M-4 -3H0M-4 3H0" fill="none" stroke="#ffe9a3" strokeWidth="2.4" /></g>
      ))}
    </svg>
  );
}

export function PerfilOficial({ nombre, marca, pulso, casa, vacantes, opiniones, sigue, onSeguir, onCompartir }: {
  nombre: string; marca: Marca | null | undefined; pulso: CifrasPulso | null; casa: DatosCasa | null; vacantes: Vacante[];
  opiniones: OpinionesEmpresa | undefined; sigue: boolean; onSeguir: () => void; onCompartir: () => void;
}) {
  const [opinar, setOpinar] = useState<TipoOpinion | null>(null);
  const [puerta, setPuerta] = useState<"busco" | "contrato">("busco");
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  const conOpiniones = !!opiniones && opiniones.resumen.trabajo.total + opiniones.resumen.proceso.total > 0;
  const cifras = pulso ? [
    { t: "Vacantes activas", n: pulso.total, to: "/vacantes" },
    { t: "Empresas e instituciones contratando", n: pulso.empresas, to: "/empresas-contratando" },
    { t: pulso.deHoy ? "Vacantes nuevas hoy" : "Vacantes nuevas ayer", n: pulso.nuevas, to: "/vacantes" },
    { t: "Provincias con oportunidades", n: pulso.provincias, to: "/explorar" },
  ] as const : [];
  const boton = "inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 font-bold transition";
  return (
    <div ref={raiz} className="min-h-screen bg-[#f3f6fb] text-foreground">
      <Header />
      <div className="relative h-56 overflow-hidden bg-gradient-to-br from-[#06142a] via-[#0a2f5c] to-[#1557c4] sm:h-80">
        {marca?.portada ? <img src={marca.portada} alt={`Portada de ${nombre}`} className="absolute inset-0 size-full object-cover" /> : <EscenaEnlace />}
      </div>

      <main>
        <section className="relative mx-4 -mt-12 max-w-5xl sm:mx-6 sm:-mt-16 lg:mx-auto rounded-3xl border-2 border-[#ffd84d] bg-surface p-5 text-center shadow-[0_30px_60px_-35px_rgb(10_47_92/0.55)] sm:p-8">
          <div className="relative mx-auto -mt-16 w-fit sm:-mt-24">
            <svg aria-hidden="true" viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[7px] size-[calc(100%+14px)]"><circle className="fx-marcha" cx="50" cy="50" r="49" fill="none" stroke="#ffd84d" strokeOpacity="0.75" strokeWidth="1.5" strokeDasharray="3 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
            {marca?.logo ? <LogoCirculo src={marca.logo} className="size-24 sm:size-32" /> : <span className="grid size-24 place-items-center rounded-full bg-white shadow-lg sm:size-32"><LogoMarca className="size-16" /></span>}
          </div>
          <p className="mx-auto mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#ffd84d] px-3.5 py-1.5 text-[13px] font-extrabold text-[#0a2f5c]"><BadgeCheck className="size-4" /> Perfil oficial de Enlace</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-5xl">{nombre}</h1>
          <p className="mx-auto mt-2 max-w-xl text-base text-muted-foreground sm:text-lg">La casa donde el talento dominicano y las empresas se encuentran.</p>

          <div className="mx-auto mt-5 grid max-w-2xl gap-2 sm:grid-cols-3">
            <Link to="/vacantes" className={`${boton} bg-[#1d6ff2] text-white hover:bg-[#1557c4]`}><Search className="size-4" /> Busco empleo</Link>
            <Link to="/empresas" className={`${boton} bg-[#0a2f5c] text-white hover:bg-[#0d3a70]`}><Building2 className="size-4" /> Quiero publicar</Link>
            <Link to="/alianzas" className={`${boton} border-2 border-[#0a2f5c] text-[#0a2f5c] hover:bg-secondary`}><Handshake className="size-4" /> Quiero ser aliado</Link>
          </div>

          {cifras.length > 0 && (
            <ul className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-4">
              {cifras.map((c) => (
                <li key={c.t} className="bg-surface">
                  <Link to={c.to} className="block h-full p-4 transition-colors hover:bg-[#f7f9fd]">
                    <span className="block font-display text-2xl font-bold leading-none text-[#1557c4] md:text-[2rem]">{c.n.toLocaleString("es-DO")}</span>
                    <span className="mt-1.5 block text-xs font-semibold text-muted-foreground">{c.t}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-bold text-[#1557c4]">
            <button type="button" onClick={onSeguir} aria-pressed={sigue} className="inline-flex items-center gap-1.5 hover:underline">{sigue ? <BellRing className="size-4" /> : <Bell className="size-4" />} {sigue ? "Siguiendo" : "Seguir"}</button>
            <button type="button" onClick={onCompartir} className="inline-flex items-center gap-1.5 hover:underline"><Share2 className="size-4" /> Compartir</button>
            <a href="#como-te-fue" className="inline-flex items-center gap-1.5 hover:underline"><MessageCircleHeart className="size-4" /> Cuéntanos cómo te fue</a>
            <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Globe className="size-4" /> enlacelaboralrd.com</span>
          </div>
        </section>


        {/* 1 · Detrás de cada CV hay una persona */}
        <section data-scrub="steps" aria-labelledby="po-persona" className="po-cv relative mt-14 bg-[#071a3d] text-white md:mt-20">
          <div className="po-cv-fijo flex items-center overflow-hidden px-4 py-8 sm:px-6">
            <div className="mx-auto grid w-full max-w-6xl items-center gap-6 lg:grid-cols-2 lg:gap-14">
              <div>
                <h2 id="po-persona" className="font-display text-[2.1rem] font-extrabold leading-[1.05] tracking-tight sm:text-[2.8rem] lg:text-[4rem]">Detrás de cada CV hay una <span className="po-luz text-[#ffd84d]">persona</span></h2>
                <p className="mt-4 max-w-lg text-base leading-relaxed text-white/85 sm:text-lg">Somos reclutadores. Sabemos lo que cabe en una hoja y lo que se queda fuera. Enlace existe para que se vea lo segundo.</p>
              </div>
              <div className="relative mx-auto mb-6 h-[min(21rem,44svh)] w-full max-w-[25rem] sm:h-[27rem] lg:h-[31rem] lg:max-w-[29rem]" aria-hidden="true">
                <img src={U(FOTO, 720, 860)} alt="" width={720} height={860} loading="lazy" className="po-foto absolute inset-y-0 left-[16%] h-full w-[74%] rounded-[36px] object-cover" />
                <div className="po-hoja absolute left-[14%] top-[3%] w-[76%] rounded-2xl bg-white p-5 text-[#071a3d] sm:p-7">
                  <p className="font-display text-lg font-extrabold sm:text-xl">Hoja de vida</p>
                  <div className="mt-3 space-y-2"><span className="block h-2 w-2/3 rounded bg-[#dbe3f0]" /><span className="block h-2 w-1/2 rounded bg-[#dbe3f0]" /></div>
                  <div className="po-dice mt-5 space-y-3.5 text-[0.95rem] sm:mt-7 sm:space-y-5 sm:text-base">
                    {[["Experiencia", "Cajera, 2 años"], ["Antes", "Auxiliar de tienda, 1 año"], ["Estudios", "Bachiller"]].map(([a, b]) => <div key={a}><p className="text-xs font-bold text-[#5b6b85]">{a}</p><p className="font-extrabold">{b}</p></div>)}
                  </div>
                  <div className="mt-5 hidden space-y-2 sm:block"><span className="block h-2 w-full rounded bg-[#eef2f8]" /><span className="block h-2 w-5/6 rounded bg-[#eef2f8]" /><span className="block h-2 w-3/4 rounded bg-[#eef2f8]" /></div>
                </div>
                <ul className="absolute -right-1 bottom-[-8%] w-[15.5rem] space-y-2 sm:bottom-[-3%] sm:right-0 sm:w-[17rem] lg:-right-4">
                  {VE.map((x, i) => <li key={x} className="po-ve flex items-center gap-2.5 rounded-2xl bg-[#ffd84d] px-3.5 py-2.5 text-[0.92rem] font-extrabold leading-tight text-[#071a3d] shadow-[0_18px_36px_-18px_rgb(0_0_0/.8)] sm:text-base" style={{ "--i": i } as Css}><Check className="size-4 shrink-0 stroke-[3.5]" />{x}</li>)}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 2 · Dos puertas */}
        <section aria-labelledby="po-puertas" className="px-4 py-16 sm:px-6 md:py-24">
          <div className="mx-auto max-w-6xl">
            <h2 id="po-puertas" className={`fx-reveal ${H2}`}>¿Por cuál puerta entras?</h2>
            <div className="mt-8 flex flex-col gap-4 lg:min-h-[29rem] lg:flex-row">
              {PUERTAS.map((x) => { const abierta = puerta === x.id; return (
                <article key={x.id} className={`po-puerta flex min-w-0 basis-0 flex-col rounded-[32px] p-5 text-white sm:p-8 ${abierta ? "is-abierta lg:grow-[1.9]" : "lg:grow"}`} style={{ backgroundColor: abierta ? x.fondo : "#0a2f5c" }}>
                  <h3>
                    <button type="button" aria-expanded={abierta} aria-controls={`po-${x.id}`} onClick={() => setPuerta(x.id)} className="po-foco-claro flex w-full items-center gap-4 rounded-2xl text-left">
                      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-[#ffd84d] text-[#071a3d]"><x.I className="size-6" aria-hidden="true" /></span>
                      <span><span className="block font-display text-2xl font-extrabold leading-tight md:text-[2rem]">{x.t}</span><span className="mt-0.5 block text-base font-medium text-white/85">{x.d}</span></span>
                    </button>
                  </h3>
                  <div id={`po-${x.id}`} className="po-dentro flex-1">
                    <div>
                      <ol className="mt-6 divide-y divide-white/20 border-y border-white/20">
                        {x.pasos.map(([to, t, d]) => <li key={t}><Link to={to} className="po-paso po-foco-claro flex items-center gap-4 py-4"><span className="flex-1"><b className="block text-lg leading-snug">{t}</b><span className="mt-0.5 block leading-snug text-white/85">{d}</span></span><ArrowRight className="size-5 shrink-0" aria-hidden="true" /></Link></li>)}
                      </ol>
                      <Link to={x.boton[0]} className="fx-btn po-foco-claro mb-1 mt-6 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-white px-6 font-extrabold text-[#071a3d]">{x.boton[1]} <ArrowRight className="size-5" aria-hidden="true" /></Link>
                    </div>
                  </div>
                  {!abierta && <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => setPuerta(x.id)} className="mt-4 inline-flex min-h-11 items-center gap-2 self-start font-extrabold text-[#ffd84d] underline underline-offset-4">Abrir esta puerta <ArrowRight className="size-5" /></button>}
                </article>
              ); })}
            </div>
          </div>
        </section>

        {/* 3 · Así miramos una vacante */}
        <section aria-labelledby="po-revision" className="overflow-x-clip bg-white px-4 py-16 sm:px-6 md:py-24">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[.8fr_1.2fr] lg:gap-16">
            <div className="lg:sticky lg:top-32 lg:self-start">
              <h2 id="po-revision" className={`fx-reveal ${H2}`}>Así miramos una vacante</h2>
              <p className="fx-reveal mt-4 text-lg leading-relaxed text-muted-foreground">Leemos lo que pide y lo que no dice. Si excluye a alguien, se corrige o no sale.</p>
              <p className="fx-reveal mt-4 leading-relaxed text-muted-foreground">Lo respalda el Principio VII del Código de Trabajo, que prohíbe discriminar.</p>
            </div>
            <div className="rounded-[32px] border-2 border-[#071a3d] bg-[#fffdf5] p-5 text-[#071a3d] sm:p-9">
              <p className="text-sm font-bold text-[#5b6b85]">Anuncio de ejemplo</p>
              <p className="mt-1 font-display text-2xl font-extrabold md:text-3xl">Auxiliar de almacén</p>
              <ul data-scrub="steps" className="mt-5" style={{ "--n": REVISION.length } as Css}>
                {REVISION.map((x, i) => { const I = x.v === "bien" ? Check : x.v === "mal" ? X : AlertTriangle; return (
                  <li key={x.t} className="po-linea grid gap-x-6 gap-y-1.5 border-t-2 border-[#071a3d]/10 py-4 sm:grid-cols-[1.1fr_1fr] sm:items-center" style={{ "--i": i } as Css}>
                    <span className="text-lg font-bold leading-snug"><span className={x.v === "mal" ? "po-mal" : undefined}>{x.t}</span></span>
                    <span className={`po-nota inline-flex items-center gap-2 font-bold leading-snug ${x.v === "bien" ? "text-[#0b6b3a]" : x.v === "mal" ? "text-[#b3134f]" : "text-[#7a5200]"}`}><I className="size-5 shrink-0 stroke-[3]" aria-hidden="true" />{x.nota}</span>
                  </li>
                ); })}
              </ul>
            </div>
          </div>
        </section>

        {/* 4 · Aquí sí */}
        <section aria-labelledby="po-si" className="bg-[#ffd84d] px-4 pb-16 pt-16 sm:px-6 md:pb-24 md:pt-24">
          <div className="mx-auto max-w-6xl">
            <h2 id="po-si" className="fx-reveal font-display text-[4.2rem] font-extrabold leading-none tracking-tight text-[#071a3d] sm:text-[6rem] md:text-[8.5rem]">Aquí sí</h2>
            <ul className="po-pila mt-8 space-y-5">
              {SI.map((x, i) => (
                <li key={x.t} style={{ "--i": i } as Css}>
                  <article className="grid gap-5 rounded-[32px] p-6 text-white shadow-[0_-14px_40px_-22px_rgb(7_26_61/.6)] sm:p-10 md:min-h-[17rem] md:grid-cols-2 md:items-center md:gap-12" style={{ backgroundColor: x.fondo }}>
                    <h3 className="font-display text-[clamp(1.2rem,6.1vw,1.9rem)] font-extrabold leading-[1.1] tracking-tight md:text-[clamp(1.9rem,3.2vw,2.6rem)]">{x.t}</h3>
                    <div><p className="text-lg leading-relaxed text-white/90">{x.d}</p><Link to={x.to} hash={x.hash} className="po-foco-claro mt-4 inline-flex min-h-12 items-center gap-2 font-extrabold text-[#ffd84d] underline underline-offset-4">{x.ir} <ArrowRight className="size-5" aria-hidden="true" /></Link></div>
                  </article>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 5 · En vivo */}
        {casa && casa.nuevas.length >= 3 && (
          <section aria-labelledby="po-vivo" className="px-4 py-16 sm:px-6 md:py-24">
            <div className="mx-auto max-w-6xl">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <h2 id="po-vivo" className={`fx-reveal flex items-center gap-4 ${H2}`}><span className="po-late size-4 shrink-0 rounded-full bg-[#0f9d58]" aria-hidden="true" />{casa.deHoy ? "Entró hoy a Enlace" : "Lo último en Enlace"}</h2>
                <Link to="/vacantes" className="po-foco inline-flex min-h-11 items-center gap-2 font-extrabold text-[#1557c4] underline underline-offset-4">Ver todas <ArrowRight className="size-5" aria-hidden="true" /></Link>
              </div>
              <ul className="mt-7 overflow-hidden rounded-[28px] border border-border bg-white">
                {casa.nuevas.map((v) => (
                  <li key={v.id} className="border-t border-border first:border-0">
                    <Link to="/vacantes/$id" params={{ id: v.id }} className="po-foco flex items-center gap-3.5 px-4 py-4 transition-colors hover:bg-[#f3f7ff] sm:gap-5 sm:px-6">
                      <EmpresaAvatar nombre={v.empresa} className="size-12" />
                      <span className="min-w-0 flex-1"><b className="line-clamp-2 text-[1.05rem] leading-snug sm:text-lg">{v.titulo}</b><span className="mt-0.5 block truncate text-sm text-muted-foreground sm:text-base">{v.empresa} · {v.provincia}</span></span>
                      <span className="shrink-0 text-right text-sm font-bold tabular-nums text-[#0b6b3a]">{v.hora}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* 6 · Lo que ya construimos */}
        <section aria-labelledby="po-hitos" className="bg-[#071a3d] px-4 py-16 text-white sm:px-6 md:py-24">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[.85fr_1.15fr] lg:gap-16">
            <div className="lg:sticky lg:top-32 lg:self-start">
              <h2 id="po-hitos" className={`fx-reveal ${H2}`}>Lo que ya construimos</h2>
              <p className="fx-reveal mt-4 text-lg leading-relaxed text-white/85">Enlace nació en 2026 y crece cada semana con lo que nos pide la gente.</p>
            </div>
            <ol data-scrub="steps" className="relative space-y-3" style={{ "--n": HITOS.length } as Css}>
              <li aria-hidden="true" className="po-via absolute bottom-8 left-[9px] top-8 w-[3px] overflow-hidden rounded-full bg-[#1c3a66]"><span /></li>
              {HITOS.map((x, i) => (
                <li key={x.t} className="po-hito relative flex items-start gap-5 sm:gap-7" style={{ "--i": i } as Css}>
                  <span className="po-punto relative mt-7 size-[21px] shrink-0 rounded-full ring-[6px] ring-[#071a3d]" aria-hidden="true" />
                  <div className="flex-1"><Link to={x.to} className="po-foco-claro block rounded-2xl px-3 py-4 transition-colors hover:bg-white/[.07]"><span className="text-sm font-bold text-[#ffd84d]">{x.f}</span><b className="mt-0.5 block font-display text-xl font-extrabold leading-tight md:text-2xl">{x.t}</b><span className="mt-1 block text-lg leading-snug text-white/85">{x.d}</span></Link></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 7 · Empresas aliadas: con cuenta verificada y logo que subieron ellas */}
        {casa && casa.aliadas.length >= 4 && (
          <section aria-labelledby="po-aliadas" className="bg-white px-4 py-16 sm:px-6 md:py-24">
            <div className="mx-auto max-w-6xl">
              <h2 id="po-aliadas" className={`fx-reveal max-w-3xl ${H2}`}>Empresas aliadas</h2>
              <p className="fx-reveal mt-3 max-w-2xl text-lg leading-relaxed text-muted-foreground">Algunas de las que tienen su cuenta verificada en Enlace.</p>
              <ul data-fx-seen className="fx-cards mt-9 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
                {casa.aliadas.map((x, i) => (
                  <li key={x.slug} className="fx-flip" style={{ animationDelay: `${i * 80}ms` }}>
                    <Link to="/empresa/$id" params={{ id: x.slug }} className="po-foco group flex flex-col items-center gap-3 rounded-2xl text-center"><EmpresaAvatar nombre={x.nombre} className="size-24 transition-transform duration-300 group-hover:scale-105 sm:size-28" /><span className="font-bold leading-tight">{x.nombre}</span></Link>
                  </li>
                ))}
              </ul>
              <Link to="/alianzas" className="fx-btn po-foco mt-10 inline-flex min-h-12 items-center gap-2 rounded-2xl bg-[#0a2f5c] px-6 font-extrabold text-white"><Handshake className="size-5" aria-hidden="true" /> Quiero ser aliado</Link>
            </div>
          </section>
        )}

        {/* 8 · ¿Cómo te fue con Enlace? */}
        <section id="como-te-fue" aria-labelledby="po-fue" className="scroll-mt-20 px-4 py-16 sm:px-6 md:py-24">
          <div className="mx-auto max-w-6xl">
            <h2 id="po-fue" className={`fx-reveal ${H2}`}>¿Cómo te fue con Enlace?</h2>
            <p className="fx-reveal mt-3 max-w-2xl text-lg leading-relaxed text-muted-foreground">Buscar trabajo cansa. Lo que nos cuentes nos ayuda a hacerlo mejor para la próxima persona.</p>
            <ul className="mt-8 grid gap-4 md:grid-cols-3">
              {CUENTA.map((x, i) => (
                <li key={x.to} className="fx-reveal" style={{ "--fx-d": `${i * 90}ms` } as Css}>
                  <Link to={x.to} className="po-foco group flex h-full flex-col rounded-[28px] p-6 sm:p-7" style={{ backgroundColor: x.fondo, color: x.c }}>
                    <x.I className="size-9" aria-hidden="true" /><b className="mt-5 font-display text-2xl font-extrabold leading-tight">{x.t}</b><span className="mb-6 mt-2 flex-1 text-lg leading-snug">{x.d}</span>
                    <span className="inline-flex items-center gap-2 font-extrabold underline underline-offset-4">{x.ir} <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
                  </Link>
                </li>
              ))}
            </ul>
            {conOpiniones && <div className="mt-6 rounded-3xl border border-border bg-surface p-6 md:p-7"><Calificaciones datos={opiniones} nombre={nombre} onOpinar={setOpinar} /></div>}

            {vacantes.length > 0 && <div className="mt-14"><h2 className="font-display text-2xl font-extrabold tracking-tight">Únete a nuestro equipo</h2><div className="mt-4 grid gap-4 sm:grid-cols-2">{vacantes.map((v) => <VacanteTarjeta key={v.id} job={v} />)}</div></div>}

            {/* Compromiso y cierre */}
            <div className="mt-16 rounded-[36px] bg-[#1557c4] px-6 py-12 text-white sm:px-12 md:py-16">
              <h2 className="max-w-3xl font-display text-[2rem] font-extrabold leading-[1.1] tracking-tight md:text-[3rem]">Nunca te vamos a cobrar por aplicar</h2>
              <p className="mt-4 max-w-2xl text-lg leading-relaxed text-white/90">Tampoco vendemos tus datos. Y si una vacante tuya tiene un error, la corregimos en menos de 48 horas.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/nosotros" className="fx-btn po-foco-claro inline-flex min-h-12 items-center gap-2 rounded-2xl bg-[#ffd84d] px-6 font-extrabold text-[#071a3d]">Conocer más de Enlace <ArrowRight className="size-5" aria-hidden="true" /></Link>
                <button type="button" onClick={onSeguir} aria-pressed={sigue} className="fx-btn po-foco-claro inline-flex min-h-12 items-center gap-2 rounded-2xl px-6 font-bold ring-2 ring-white/50 hover:bg-white/10">{sigue ? <BellRing className="size-5" aria-hidden="true" /> : <Bell className="size-5" aria-hidden="true" />} {sigue ? "Ya nos sigues" : "Seguir a Enlace"}</button>
              </div>
            </div>
            <p className="mt-6 text-sm text-muted-foreground">{vacantes.length === 0 && "Ahora mismo no buscamos personal para nuestro equipo: las vacantes que ves son de otras empresas, instituciones y consultoras. "}La foto es ilustrativa. Escríbenos a <a href={`mailto:${CORREO_INFO}`} className="font-bold text-[#1557c4] underline underline-offset-4">{CORREO_INFO}</a>.</p>
          </div>
        </section>
      </main>
      <Footer />
      {opinar && <Opinar slug="enlace-rd" nombre={nombre} tipoInicial={opinar} onCerrar={() => setOpinar(null)} />}
    </div>
  );
}
