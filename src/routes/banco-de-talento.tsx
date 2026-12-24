import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute } from "@tanstack/react-router";
import { AvisosBanco } from "@/components/site/AvisosBanco";
import type { CSSProperties } from "react";
import { ArrowRight, BadgeCheck, Ban, Building2, Check, Eye, Gauge, Handshake, Loader2, MapPin, MessageCircle, Pause, Play, RefreshCw, ShieldCheck, Sparkles, ThumbsUp, Trash2, UserPlus, Users, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { FormBanco, VacantesParaTi } from "@/components/site/FormBanco";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { miFicha, misOportunidades, responderOportunidad, resumenBanco, salirBanco, type MiFicha, type Oportunidad, type ResumenBanco } from "@/lib/banco";
import { iniciarFx } from "@/lib/fx-pagina";
import { useVacantes } from "@/lib/vacantes";
import { TALENTO_LISTO_ACTIVO, misOportunidadesTL, seguirBuscando, vigente, type MiOportunidadTL } from "@/lib/talento-listo";

type Css = CSSProperties & Record<`--${string}`, string | number>;

export const Route = createFileRoute("/banco-de-talento")({
  validateSearch: (s: Record<string, unknown>): { t?: string; o?: string; a?: string } => ({
    t: typeof s["t"] === "string" ? (s["t"] as string) : undefined,
    o: typeof s["o"] === "string" ? (s["o"] as string).slice(0, 40) : undefined,
    a: typeof s["a"] === "string" ? (s["a"] as string).slice(0, 60) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Banco de Talento: que las empresas te busquen a ti | Enlace Laboral" },
      ...metaImagen(imagenPagina("banco-de-talento"), "Que las empresas te busquen a ti"), { name: "description", content: "Inscríbete gratis en 1 minuto. Las empresas verificadas de República Dominicana buscan en el Banco de Talento de Enlace Laboral y piden los perfiles que encajan. Tú decides: tu contacto solo se comparte si dices que sí." },
      { property: "og:title", content: "Banco de Talento de Enlace Laboral" },
      { property: "og:description", content: "Gratis. Las empresas verificadas te encuentran y tú decides. Inscríbete en 1 minuto." },
    ],
    links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/banco-de-talento" }],
  }),
  component: Pagina,
});

/* Fotos libres de Unsplash (licencia Unsplash: uso gratis, sin atribución obligatoria). Son ilustrativas. */
const U = (id: string, w: number, h: number) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${h}&q=70&crop=faces`;
const FOTO = {
  heroina: "photo-1694057336527-fbc3e7c84890",
  sonrie1: "photo-1508002366005-75a695ee2d17",
  sonrie2: "photo-1583123810408-23e7b5d1af9f",
  sonrie3: "photo-1757744705465-ea08b0ddc38a",
  celular: "photo-1573496774252-f2b8dca99e0a",
  tablet: "photo-1543269664-56d93c1b41a6",
  resultado: "photo-1522529599102-193c0d76b5b6",
};
/** Foto por área para la cinta (si el área no está, se reparte una genérica). */
const FOTO_AREA: Record<string, string> = {
  "Hotelería y Turismo": "photo-1556741533-6e6a62bd8b49",
  "Logística": "photo-1742203100124-097602ba52cd",
  "Operaciones": "photo-1770510067230-1059f0776b3a",
  "Servicio al Cliente": "photo-1573496357865-c4c50f4b51f3",
  "Ventas": "photo-1611432579402-7037e3e2c1e4",
  "Contabilidad y Finanzas": "photo-1543269664-56d93c1b41a6",
  "Tecnología": "photo-1724654814389-0c9f67517cc3",
  "Recursos Humanos": "photo-1653669486397-b802144ae64a",
  "Administración": "photo-1573496782432-8690d8148c46",
  "Gastronomía y Restaurantes": "photo-1697898109582-40f15c65f174",
  "Producción": "photo-1742844019488-12a9356a7ace",
  "Mantenimiento y Técnicos": "photo-1742203100124-097602ba52cd",
  "Mercadeo y Comunicación": "photo-1758691737646-79dbce8e25fb",
};
const FOTO_EXTRA = ["photo-1656473031960-7401a4ae3f0e", "photo-1796849489379-c32e44c98b44", "photo-1583123810408-23e7b5d1af9f", "photo-1508002366005-75a695ee2d17"];
const COLORES = ["#1d6ff2", "#ffd84d", "#ff5c8a", "#0f9d58", "#7c5cff", "#ff8a1d"];

const PROBLEMAS = [
  { t: "Aplicar a ciegas", d: "Mandas el CV a 50 vacantes y no sabes si alguien lo abrió." },
  { t: "Silencio total", d: "Esperas una llamada que nunca llega, sin saber por qué." },
  { t: "Tu número por ahí", d: "Tus datos terminan en cualquier lado, sin tu permiso." },
];

/** Título cinético (estilo Hrider): palabras con fotos redondas metidas entre ellas. */
const CINETICO: ({ w: string } | { foto: string; aro: string })[] = [
  { w: "Te" }, { w: "inscribes," }, { foto: FOTO.sonrie1, aro: "#1d6ff2" },
  { w: "una" }, { w: "empresa" }, { w: "te" }, { w: "pide," }, { foto: FOTO.sonrie2, aro: "#ff5c8a" },
  { w: "tú" }, { w: "dices" }, { w: "que" }, { w: "sí" }, { foto: FOTO.sonrie3, aro: "#ffd84d" },
  { w: "y" }, { w: "te" }, { w: "contactan." },
];

const PASOS = [
  { n: "1", t: "Te inscribes", d: "1 minuto, con o sin cuenta." },
  { n: "2", t: "Una empresa te pide", d: "Ve tu perfil sin contacto y con su % de coincidencia." },
  { n: "3", t: "Tú decides", d: "Ves empresa, puesto y salario. Sí o no con un toque." },
  { n: "4", t: "Te contactan", d: "Si dijiste que sí, tu perfil llega a la empresa." },
];

const BENEFICIOS = [
  { I: Handshake, t: "Las empresas llegan a ti", d: "No tienes que estar pendiente de cada anuncio: las empresas verificadas piden los perfiles que encajan con su vacante.", c: "#1d6ff2" },
  { I: ShieldCheck, t: "Doble sí: nada sin tu permiso", d: "La empresa ve tu experiencia, no tu teléfono ni tu correo. Tu contacto solo sale si aceptas esa oportunidad.", c: "#0f9d58" },
  { I: BadgeCheck, t: "Solo empresas verificadas", d: "Revisamos el RNC de cada empresa antes de que pueda buscar en el banco. Nada de ofertas dudosas.", c: "#ff5c8a" },
];

const NUNCA = [
  "Cobrarte por recomendarte o por conseguirte empleo.",
  "Darle tu teléfono o tu correo a una empresa sin tu sí.",
  "Pedirte cédula, foto, edad, estado civil o religión.",
  "Dejar que una empresa sin verificar vea tu perfil.",
];

function Pagina() {
  const { t, o, a } = Route.useSearch();
  const [areaInicial] = useState(() => a ?? "");
  // El origen (?o=menu, ?o=aviso…) solo sirve para contar de dónde llega la gente: se guarda y se quita de la barra.
  // El enlace privado (?t=) también se quita de la barra en cuanto se lee (queda guardado en este teléfono).
  const [origen] = useState(() => o ?? "pagina");
  const [tok] = useState(t);
  useEffect(() => {
    if (!o && !t && !a) return;
    try { window.history.replaceState(window.history.state, "", window.location.pathname + window.location.hash); } catch { /* nada */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [ficha, setFicha] = useState<MiFicha | null | undefined>(undefined);
  const [resumen, setResumen] = useState<ResumenBanco | null>(null);
  const { jobs, cargando } = useVacantes();
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  useEffect(() => { void miFicha(tok).then(setFicha); void resumenBanco().then(setResumen); }, [tok]);

  const demanda = useMemo(() => {
    const m = new Map<string, number>();
    jobs.forEach((j) => j.area && m.set(j.area, (m.get(j.area) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  }, [jobs]);
  const cinta = useMemo(() => {
    const base = demanda.length ? demanda : Object.keys(FOTO_AREA).map((a) => [a, 0] as [string, number]);
    let extra = 0;
    return base.map(([a, n], i) => ({ a, n, foto: FOTO_AREA[a] ?? FOTO_EXTRA[extra++ % FOTO_EXTRA.length], c: COLORES[i % COLORES.length] }));
  }, [demanda]);
  const total = resumen?.total ?? 0;
  const inscrito = !!ficha;
  const nPal = CINETICO.length;

  return (
    <div ref={raiz} className="min-h-screen bg-[#071a3d] text-foreground">
      <Header />

      {/* 1 · Portada (Hrider): foto sobre una mancha amarilla, trazos a mano y tarjetas que flotan con el cursor */}
      <header data-fx-stack-first data-fx-depth className="relative overflow-x-clip bg-[#071a3d] px-4 pb-24 pt-10 text-white sm:px-6 md:pb-28 md:pt-12">
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -left-24 top-24 size-80 rounded-full bg-[#1d6ff2]/35 blur-[100px]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="fx-up inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold text-white/90 ring-1 ring-white/15"><Sparkles className="size-4 text-[#ffd84d]" aria-hidden="true" /> Banco de Talento · Gratis · 1 minuto</p>
            <h1 className="fx-up mt-4 max-w-3xl text-balance font-display text-[2.4rem] font-extrabold leading-[1.02] tracking-tight [animation-delay:.1s] md:text-[3.8rem]">
              Que las empresas <span className="bt-subraya relative whitespace-nowrap text-[#ffd84d]">te busquen<svg aria-hidden="true" viewBox="0 0 300 24" preserveAspectRatio="none" className="bt-trazo absolute -bottom-2 left-0 h-4 w-full"><path d="M4 16 C 60 6, 120 22, 180 10 S 270 8, 296 14" fill="none" stroke="#ff5c8a" strokeWidth="6" strokeLinecap="round" pathLength={1} /></svg></span> a ti
            </h1>
            <p className="fx-up mt-5 max-w-xl text-lg text-white/85 [animation-delay:.2s]">Entra al Banco de Talento de Enlace Laboral. Las empresas verificadas piden los perfiles que encajan con sus vacantes, y tú decides a cuál le dices que sí.</p>
            <div className="fx-up mt-7 flex flex-wrap gap-3 [animation-delay:.3s]">
              <a href="#inscribirme" className="fx-btn inline-flex h-13 items-center gap-2 rounded-2xl bg-[#ffd84d] px-7 py-3.5 text-base font-extrabold text-[#071a3d] shadow-[0_14px_30px_-12px_rgb(255_216_77/.7)]">{inscrito ? <><Users className="size-5" aria-hidden="true" /> Ver mi lugar en el banco</> : <><UserPlus className="size-5" aria-hidden="true" /> Quiero entrar</>}</a>
              <a href="#doble-si" className="fx-btn inline-flex items-center gap-2 rounded-2xl px-5 py-3.5 text-base font-bold text-white ring-2 ring-white/30 hover:bg-white/10"><Handshake className="size-5" aria-hidden="true" /> Cómo funciona</a>
            </div>
            <div className="fx-up mt-8 flex flex-wrap gap-3 [animation-delay:.4s]">
              <Insignia valor={cargando ? "…" : jobs.length.toLocaleString("es-DO")} t="vacantes abiertas hoy" c="#1d6ff2" />
              <Insignia valor={total >= 25 ? total.toLocaleString("es-DO") : "Nuevo"} t={total >= 25 ? "personas en el banco" : "sé de los primeros"} c="#ff5c8a" />
              <Insignia valor="RD$0" t="para ti, siempre" c="#0f9d58" />
            </div>
          </div>
          <Escena />
        </div>
      </header>

      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-background">
        {/* 2 · Cinta de fotos por área (Enlazar): tarjetas con foto y etiqueta de color que no paran */}
        <div className="rounded-t-[40px] bg-[#071a3d] pb-6 pt-7">
          <p className="mb-4 px-6 text-center text-sm font-extrabold uppercase tracking-widest text-[#ffd84d]">Empresas contratando hoy</p>
          <div className="fx-marquee bt-cinta" aria-label="Áreas con vacantes hoy">
            <ul className="gap-4 px-2">
              {[...cinta, ...cinta].map((x, i) => (
                <li key={i} aria-hidden={i >= cinta.length || undefined} className="w-[13.5rem] shrink-0">
                  <a href={`/vacantes?area=${encodeURIComponent(x.a)}`} tabIndex={i >= cinta.length ? -1 : undefined} className="group block overflow-hidden rounded-2xl bg-white shadow-[0_18px_40px_-22px_rgb(0_0_0/.8)] transition-transform hover:-translate-y-1">
                    <img src={U(x.foto, 432, 260)} alt="" loading="lazy" width={432} height={260} className="h-[7.5rem] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <p className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-extrabold" style={{ background: x.c, color: x.c === "#ffd84d" ? "#071a3d" : "#fff" }}><span className="truncate">{x.a}</span>{x.n > 0 && <span className="shrink-0 rounded-full bg-black/15 px-2 text-xs">{x.n}</span>}</p>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="sticky z-40 h-[3px]" style={{ top: "var(--hdr, 64px)" }}><div data-fx-progreso className="h-full origin-left bg-gradient-to-r from-[#ffd84d] via-[#ff5c8a] to-[#1d6ff2]" style={{ transform: "scaleX(0)" }} /></div>

        {/* 3 · El problema (Enlazar): tarjetas con una X roja que se estampa + «El resultado» */}
        <section aria-labelledby="t-problema" className="bg-[#071a3d] px-4 pb-20 pt-14 text-white sm:px-6">
          <div className="mx-auto max-w-6xl">
            <h2 id="t-problema" className="fx-reveal text-center font-display text-[2rem] font-extrabold leading-tight md:text-[2.7rem]">Buscar empleo en RD <span className="font-medium text-white/80">se quedó atrás.</span></h2>
            <ul className="mt-14 grid gap-x-5 gap-y-12 md:grid-cols-3">
              {PROBLEMAS.map((p, i) => (
                <li key={p.t} className="fx-reveal bt-x-tarjeta relative rounded-3xl bg-white px-6 pb-7 pt-12 text-center text-[#071a3d]" style={{ "--fx-d": `${i * 140}ms` } as Css}>
                  <span aria-hidden="true" className="bt-x absolute -top-9 left-1/2 grid size-[4.5rem] -translate-x-1/2 place-items-center rounded-full bg-gradient-to-b from-[#ff5c5c] to-[#c81e1e] text-white shadow-[0_12px_24px_-8px_rgb(200_30_30/.7),inset_0_-5px_0_rgb(0_0_0/.18)] ring-4 ring-white"><X className="size-9 stroke-[3.5]" /></span>
                  <h3 className="text-2xl font-extrabold">{p.t}</h3>
                  <p className="mt-2 text-[15px] leading-snug text-[#4a5a75]">{p.d}</p>
                </li>
              ))}
            </ul>
            <div className="fx-reveal mt-8 flex items-center gap-4 rounded-3xl bg-white p-4 text-[#071a3d] sm:gap-6 sm:p-5">
              <img src={U(FOTO.resultado, 160, 160)} alt="" loading="lazy" width={80} height={80} className="size-16 shrink-0 rounded-full bg-[#7c5cff] object-cover ring-4 ring-[#7c5cff]/25 sm:size-20" />
              <div className="min-w-0 flex-1">
                <p className="text-xl font-extrabold">El resultado</p>
                <p className="text-[15px] text-[#4a5a75]">Gente preparada que nadie llama. Empresas que no encuentran a quién contratar.</p>
              </div>
              <span aria-hidden="true" className="hidden text-6xl font-black text-[#7c5cff] sm:block">?</span>
            </div>
          </div>
        </section>

        <main className="px-4 py-20 sm:px-6"><div className="mx-auto max-w-6xl space-y-28">

          {/* 4 · El doble sí (Hrider): título gigante con fotos entre las palabras + flecha dibujada a mano */}
          <section id="doble-si" aria-labelledby="t-doble" className="scroll-mt-28">
            <p className="fx-reveal text-center text-sm font-extrabold uppercase tracking-widest text-[#ff5c8a]">El doble sí</p>
            <h2 id="t-doble" data-scrub="steps" aria-label="Te inscribes, una empresa te pide, tú dices que sí y te contactan." className="fx-words bt-cinetico mx-auto mt-4 max-w-5xl text-center font-display font-extrabold leading-[1.15] tracking-tight text-[#071a3d]" style={{ "--n": nPal } as Css}>
              {CINETICO.map((x, i) => "w" in x
                ? <span key={i} aria-hidden="true" style={{ "--i": i } as Css}>{x.w}{" "}</span>
                : <span key={i} aria-hidden="true" style={{ "--i": i, "--aro": x.aro } as Css} className="bt-foto-linea"><img src={U(x.foto, 200, 200)} alt="" loading="lazy" width={100} height={100} /><svg viewBox="0 0 100 100" className="fx-orbit"><ellipse cx="50" cy="50" rx="47" ry="45" fill="none" stroke="var(--aro)" strokeWidth="3" strokeDasharray="6 9" strokeLinecap="round" /></svg>{" "}</span>)}
            </h2>
            <svg data-scrub aria-hidden="true" viewBox="0 0 600 120" className="bt-zigzag mx-auto mt-6 h-20 w-full max-w-2xl md:h-24"><path d="M10 95 L 70 40 L 110 80 L 170 25 L 230 90 L 290 50 L 330 80 L 400 30 L 450 70 L 520 18 M 520 18 l -26 4 M 520 18 l -6 25" fill="none" stroke="#ff5c8a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 14" pathLength={1000} /></svg>
            <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PASOS.map((p, i) => (
                <li key={p.n} className="fx-reveal flex gap-3 rounded-2xl border border-border bg-surface p-4" style={{ "--fx-d": `${i * 90}ms` } as Css}>
                  <span className="grid size-10 shrink-0 place-items-center rounded-full font-extrabold text-white" style={{ background: COLORES[i] === "#ffd84d" ? "#e0a800" : COLORES[i] }}>{p.n}</span>
                  <span><b className="block">{p.t}</b><span className="text-sm text-muted-foreground">{p.d}</span></span>
                </li>
              ))}
            </ol>
          </section>

          {/* 5 · Inscripción (Enlazar): foto sobre recuadro amarillo con lista de chequeo + formulario con borde de luz */}
          <section id="inscribirme" aria-labelledby="t-inscribirme" className="scroll-mt-28 grid gap-10 lg:grid-cols-[0.95fr_1.1fr] lg:items-start">
            <div className="fx-reveal fx-left lg:sticky lg:top-28">
              <div className="relative mx-auto max-w-sm lg:mx-0">
                <div aria-hidden="true" className="absolute inset-x-0 bottom-0 top-14 rounded-[2rem] bg-[#ffd84d]" />
                <img src={U(FOTO.celular, 640, 720)} alt="" loading="lazy" width={640} height={720} className="bt-recorte relative mx-auto h-[22rem] w-auto rounded-b-[2rem] object-cover object-top" />
                <span className="bt-chip absolute -right-3 top-24 rounded-xl bg-white px-3 py-2 text-sm font-extrabold text-[#071a3d] shadow-xl" style={{ "--k": 0 } as Css}><span className="mr-1.5 inline-block size-3 rounded-sm bg-[#0f9d58] align-middle" />Gratis siempre</span>
                <span className="bt-chip absolute -left-3 bottom-16 rounded-xl bg-white px-3 py-2 text-sm font-extrabold text-[#071a3d] shadow-xl" style={{ "--k": 1 } as Css}><span className="mr-1.5 inline-block size-3 rounded-sm bg-[#ff5c8a] align-middle" />Contacto protegido</span>
              </div>
              <h2 id="t-inscribirme" className="mt-8 font-display text-[2rem] font-extrabold leading-tight md:text-[2.5rem]">{inscrito ? "Ya estás en el banco" : <>Hoy el empleo <span className="text-[#1557c4]">te busca a ti</span></>}</h2>
              <ul className="mt-4 space-y-2.5 text-[15px]">
                {["Te inscribes en 1 minuto, con o sin cuenta", "Las empresas ven tu experiencia, no tu teléfono", "Ves quién te pidió y respondes con un toque", "Pausas o borras tus datos cuando quieras"].map((x) => (
                  <li key={x} className="flex items-center gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-md bg-[#0f9d58] text-white"><Check className="size-4 stroke-[3]" aria-hidden="true" /></span><span className="font-semibold">{x}</span></li>
                ))}
              </ul>
            </div>
            <div className="fx-reveal fx-right">
              <div className="bt-luz rounded-[1.75rem]">
                <div className="rounded-[1.6rem] bg-surface p-5 sm:p-7">
                  {ficha === undefined ? <Loader2 className="mx-auto size-6 animate-spin text-primary" />
                    : ficha ? <MiInscripcion ficha={ficha} onCambio={setFicha} />
                    : <FormBanco origen={origen} areaInicial={areaInicial} />}
                </div>
              </div>
            </div>
          </section>
        </div></main>

        {/* 6 · Por qué funciona (Hrider): tarjetas montadas sobre una franja oscura, cortina que se levanta */}
        <section aria-labelledby="t-beneficios" className="bt-franja px-4 pb-20 pt-16 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <h2 id="t-beneficios" className="fx-reveal text-center font-display text-[2rem] font-extrabold text-white md:text-[2.5rem]">Por qué funciona</h2>
            <ul className="mt-12 grid gap-5 md:grid-cols-3">
              {BENEFICIOS.map((b, i) => (
                <li key={b.t} className="fx-reveal fx-wipe flex flex-col rounded-3xl bg-white p-7 text-[#071a3d] shadow-[0_30px_60px_-30px_rgb(7_26_61/.55)]" style={{ "--fx-d": `${i * 120}ms` } as Css}>
                  <span className="ent-ico grid size-14 place-items-center rounded-2xl ring-2" style={{ color: b.c, boxShadow: `inset 0 0 0 2px ${b.c}22`, background: `${b.c}12` }}><b.I className="size-7 stroke-[1.6]" aria-hidden="true" /></span>
                  <h3 className="mt-6 text-xl font-extrabold">{b.t}</h3>
                  <p className="mt-2 flex-1 text-[15px] leading-relaxed text-[#4a5a75]">{b.d}</p>
                  <a href="#inscribirme" aria-label={`${b.t}: quiero entrar`} className="mt-6 grid size-11 place-items-center self-end rounded-full ring-2 transition-transform hover:translate-x-1" style={{ color: b.c, boxShadow: `inset 0 0 0 2px ${b.c}` }}><ArrowRight className="size-5" aria-hidden="true" /></a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="px-4 py-20 sm:px-6"><div className="mx-auto max-w-6xl space-y-28">
          {/* 7 · ¿Eres empresa? (Enlazar): foto con etiquetas de color que llegan volando */}
          <section aria-labelledby="t-empresas" data-scrub className="bt-empresa grid items-center gap-10 overflow-hidden rounded-[2rem] bg-[#071a3d] p-6 text-white sm:p-10 lg:grid-cols-2">
            <div>
              <p className="text-sm font-extrabold uppercase tracking-widest text-[#ffd84d]">¿Eres empresa?</p>
              <h2 id="t-empresas" className="mt-1 font-display text-[2rem] font-extrabold leading-tight md:text-[2.6rem]">Talento que ya dijo <span className="text-[#ffd84d]">«me interesa»</span></h2>
              <p className="mt-3 text-white/80">{TALENTO_LISTO_ACTIVO ? "Busca en el banco desde tu panel y pide los perfiles que encajan, o pide una terna: te enviamos de 3 a 5 personas que ya dijeron que sí, en 72 horas (la primera es gratis). Solo te llegan personas que aceptaron tu oportunidad." : "Busca en el banco desde tu panel y pide los perfiles que encajan. Ves el % de coincidencia con tu vacante, y solo te llegan personas que aceptaron tu oportunidad."}</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {TALENTO_LISTO_ACTIVO && <a href="/talento-listo?o=banco" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-5 font-bold text-[#071a3d]"><Sparkles className="size-5" aria-hidden="true" /> Candidatos listos en 72 h</a>}
                <a href="/panel?s=talento" className={`fx-btn inline-flex h-12 items-center gap-2 rounded-xl px-5 font-bold ${TALENTO_LISTO_ACTIVO ? "bg-white/15 text-white ring-1 ring-white/25" : "bg-[#ffd84d] text-[#071a3d]"}`}><Building2 className="size-5" aria-hidden="true" /> Buscar talento</a>
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-md">
              <img src={U(FOTO.tablet, 760, 620)} alt="" loading="lazy" width={760} height={620} className="aspect-[38/31] w-full rounded-[1.75rem] object-cover" />
              <span className="bt-vuela absolute -left-2 top-6 flex items-center gap-2 rounded-lg bg-white py-2 pl-2 pr-3 text-sm font-bold text-[#071a3d] shadow-xl" style={{ "--k": -1 } as Css}><span className="h-6 w-7 rounded bg-[#ff5c8a]" />Hotelería</span>
              <span className="bt-vuela absolute -right-2 top-1/3 flex items-center gap-2 rounded-lg bg-white py-2 pl-2 pr-3 text-sm font-bold text-[#071a3d] shadow-xl" style={{ "--k": 1 } as Css}><span className="h-6 w-7 rounded bg-[#7c5cff]" />Servicio al Cliente</span>
              <span className="bt-vuela absolute bottom-16 left-6 flex items-center gap-2 rounded-lg bg-white py-2 pl-2 pr-3 text-sm font-bold text-[#071a3d] shadow-xl" style={{ "--k": -1 } as Css}><span className="h-6 w-7 rounded bg-[#ffd84d]" />Logística</span>
              <div className="bt-vuela absolute -bottom-4 right-4 w-40 rounded-2xl bg-white p-3 text-[#071a3d] shadow-2xl" style={{ "--k": 1 } as Css}>
                <p className="flex items-center justify-between text-xs font-bold text-[#4a5a75]"><Gauge className="size-4 text-[#0f9d58]" aria-hidden="true" /><span className="rounded-full bg-[#0f9d58]/12 px-1.5 text-[10px] text-[#0f9d58]">Ejemplo</span></p>
                <p className="mt-1 text-3xl font-extrabold">92%</p>
                <p className="text-xs text-[#4a5a75]">coincide con tu vacante</p>
              </div>
            </div>
          </section>

          {/* 8 · Lo que nunca hacemos: entran desde la derecha, una tras otra */}
          <section aria-labelledby="t-nunca" className="grid gap-6 lg:grid-cols-[1fr_1.4fr] lg:items-center">
            <div className="fx-reveal">
              <h2 id="t-nunca" className="font-display text-[2rem] font-extrabold leading-tight md:text-[2.5rem]">Lo que nunca hacemos</h2>
              <p className="mt-2 text-muted-foreground">Tus datos son tuyos. Esto es lo que te prometemos.</p>
              <a href="/privacidad#banco" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#1557c4]">Cómo cuidamos tus datos <ArrowRight className="size-4" aria-hidden="true" /></a>
            </div>
            <ul data-fx-seen className="fx-qlist space-y-3">
              {NUNCA.map((x, i) => (
                <li key={x} style={{ "--i": i } as Css} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-destructive/10 text-destructive"><Ban className="size-4" aria-hidden="true" /></span>
                  <span className="font-semibold">{x}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 9 · Cierre: zoom que se abre */}
          <section data-scrub aria-labelledby="t-cierre" className="fx-zoom relative grid items-center gap-6 overflow-hidden bg-gradient-to-br from-[#071a3d] to-[#1557c4] p-8 text-white sm:p-12 md:grid-cols-[auto_1fr_auto]">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-[#ff5c8a]/30 blur-[90px]" />
            <span className="fx-zoom-art relative grid size-20 place-items-center rounded-3xl bg-[#ffd84d] text-[#071a3d]"><Handshake className="size-10" aria-hidden="true" /></span>
            <div className="fx-zoom-text relative">
              <h2 id="t-cierre" className="font-display text-[1.9rem] font-extrabold leading-tight md:text-[2.5rem]">Tu próximo empleo puede encontrarte a ti</h2>
              <p className="mt-2 text-white/85">Un minuto hoy. Las empresas verificadas te piden, tú decides.</p>
            </div>
            <div className="fx-zoom-text relative flex flex-wrap gap-2">
              <a href="#inscribirme" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 font-bold text-[#071a3d]">{inscrito ? "Ver mi lugar" : "Quiero entrar"} <ArrowRight className="size-5" aria-hidden="true" /></a>
              <a href={`https://wa.me/?text=${encodeURIComponent("Mira esto: el Banco de Talento de Enlace Laboral. Es gratis, las empresas verificadas te piden y tú decides. https://enlacelaboralrd.com/banco-de-talento?o=amigo")}`} target="_blank" rel="noreferrer" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/15 px-5 font-bold text-white ring-1 ring-white/25"><MessageCircle className="size-5" aria-hidden="true" /> Compartir</a>
            </div>
          </section>
        </div></div>
      </div>
      <Footer />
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

/** Portada estilo Hrider: foto sobre mancha amarilla, garabatos a mano y tarjetas del doble sí (marcadas «Ejemplo»). */
function Escena() {
  return (
    <div className="fx-up relative mx-auto h-[25rem] w-full max-w-[30rem] [animation-delay:.25s] sm:h-[30rem]" aria-hidden="true">
      <div className="fx-depth-back absolute inset-0">
        <div className="bt-mancha absolute bottom-0 left-1/2 h-[82%] w-[86%] -translate-x-1/2 bg-[#ffd84d]" />
        <svg viewBox="0 0 120 120" className="absolute left-0 top-6 size-24 text-[#ff5c8a]"><path className="bt-dibuja" d="M60 10 A 50 46 0 1 1 20 30" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" pathLength={1} /></svg>
        <svg viewBox="0 0 60 60" className="absolute right-4 top-2 size-12 text-white"><path className="bt-dibuja" d="M8 8 L52 52 M52 8 L8 52" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" pathLength={1} /></svg>
        <svg viewBox="0 0 80 40" className="absolute bottom-10 right-0 h-10 w-20 text-[#1d6ff2]"><path className="bt-dibuja" d="M4 30 Q 20 4 36 30 T 76 30" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" pathLength={1} /></svg>
      </div>
      <img src={U(FOTO.heroina, 720, 900)} alt="" width={720} height={900} fetchPriority="high" className="bt-mancha-foto absolute bottom-2 left-1/2 h-[84%] w-[76%] -translate-x-1/2 object-cover object-top" />
      <div className="fx-depth-front absolute inset-0">
        <p className="absolute right-0 top-0 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white/80 ring-1 ring-white/20">Ejemplo</p>
        <div className="fx-pop absolute -left-2 top-1/3 rounded-2xl bg-white p-3 pr-4 text-[#071a3d] shadow-[0_24px_50px_-20px_rgb(0_0_0/.7)] sm:-left-8" style={{ animationDelay: ".6s, 1.4s" }}>
          <p className="flex items-center gap-1.5 text-xs font-bold text-[#1d6ff2]"><Sparkles className="size-3.5" /> Una empresa te pidió</p>
          <p className="mt-0.5 font-extrabold">Ejecutiva de ventas</p>
          <div className="mt-2 flex gap-1.5"><span className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#0f9d58] px-2.5 text-xs font-bold text-white"><Check className="size-3.5" /> Sí</span><span className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#eef1f6] px-2.5 text-xs font-bold text-[#4a5a75]"><X className="size-3.5" /> No</span></div>
        </div>
        <div className="fx-pop absolute -right-2 top-[18%] flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-[#071a3d] shadow-[0_24px_50px_-20px_rgb(0_0_0/.7)] sm:-right-6" style={{ animationDelay: ".85s, 2s" }}>
          <svg viewBox="0 0 44 44" className="size-10 -rotate-90"><circle cx="22" cy="22" r="18" fill="none" stroke="#e8eef8" strokeWidth="5" /><circle cx="22" cy="22" r="18" fill="none" stroke="#0f9d58" strokeWidth="5" strokeLinecap="round" strokeDasharray="113" strokeDashoffset="9" className="fx-ring" style={{ "--fx-c": 113 } as Css} /></svg>
          <span><b className="block leading-none">92%</b><span className="text-[11px] font-semibold text-[#4a5a75]">coincide</span></span>
        </div>
        <div className="fx-pop absolute bottom-8 right-2 flex items-center gap-2 rounded-2xl bg-[#071a3d] px-3.5 py-2.5 font-extrabold text-white shadow-[0_24px_50px_-20px_rgb(0_0_0/.7)] ring-2 ring-[#ffd84d]" style={{ animationDelay: "1.1s, 2.6s" }}>
          <span className="grid size-7 place-items-center rounded-full bg-[#ffd84d] text-[#071a3d]"><Check className="size-4" /></span> ¡Conectados!
        </div>
      </div>
    </div>
  );
}


const pesos = (n: number) => `RD$${n.toLocaleString("es-DO")}`;

function MiInscripcion({ ficha, onCambio }: { ficha: MiFicha; onCambio: (f: MiFicha | null) => void }) {
  const [ocupado, setOcupado] = useState("");
  const [ops, setOps] = useState<Oportunidad[] | null>(null);
  const cargar = () => void misOportunidades(ficha.token).then(setOps);
  useEffect(cargar, [ficha.token]); // eslint-disable-line react-hooks/exhaustive-deps

  const accion = async (a: "ocultar" | "activar" | "borrar") => {
    if (a === "borrar" && !window.confirm("¿Borrar tu inscripción? Se eliminan todos tus datos del Banco de Talento. No se puede deshacer.")) return;
    setOcupado(a);
    const ok = await salirBanco(ficha.token, a);
    setOcupado("");
    if (!ok) return void toast.error("No se pudo. Intenta otra vez.");
    if (a === "borrar") { toast.success("Listo. Borramos tus datos del Banco de Talento."); return onCambio(null); }
    onCambio({ ...ficha, estado: a === "ocultar" ? "oculto" : "activo" });
    toast.success(a === "ocultar" ? "Pausamos tu inscripción. Ninguna empresa te verá hasta que la actives." : "¡Activa otra vez! Las empresas pueden encontrarte.");
  };

  const responder = async (o: Oportunidad, si: boolean) => {
    setOcupado(o.id);
    const r = await responderOportunidad(ficha.token, o.id, si);
    setOcupado("");
    if (r === "aceptada") toast.success(`¡Listo! ${o.empresa} ya tiene tu perfil y tu contacto. Mucho éxito.`);
    else if (r === "rechazada") toast.success("Entendido. No compartimos nada con esa empresa.");
    else if (r === "vencida") toast.error("Esa vacante ya se cerró. Seguiremos tomándote en cuenta.");
    else toast.error("No se pudo responder. Intenta otra vez.");
    cargar();
  };

  const activo = ficha.estado === "activo";
  const pendientes = ops?.filter((o) => o.estado === "pendiente") ?? [];
  const pasadas = ops?.filter((o) => o.estado !== "pendiente") ?? [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-[#1557c4]">Tu lugar en el Banco de Talento</p>
        <h3 className="mt-1 text-2xl font-extrabold">{ficha.nombre.split(" ")[0]}, {activo ? "las empresas pueden encontrarte" : "tu inscripción está en pausa"}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground"><span className="font-semibold text-foreground">{ficha.puesto}</span> · {ficha.area} · <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{ficha.provincia}</span></p>
      </div>

      {activo && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-secondary/60 p-3"><p className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><Eye className="size-3.5" /> Te consideramos</p><p className="mt-1 text-2xl font-extrabold">{ficha.considerado ?? 0} <span className="text-sm font-semibold text-muted-foreground">{(ficha.considerado ?? 0) === 1 ? "vez" : "veces"}</span></p></div>
          <div className="rounded-2xl bg-secondary/60 p-3"><p className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><ThumbsUp className="size-3.5" /> Dijiste que sí</p><p className="mt-1 text-2xl font-extrabold">{ficha.interesado ?? 0}</p></div>
        </div>
      )}
      {activo && ficha.ultimo_si && !vigente(ficha.ultimo_si) && (
        <div className="rounded-2xl border border-[#ffd84d] bg-[#fff8db] p-4 text-sm text-[#5c4300]">
          <p className="font-bold">¿Sigues buscando? Confírmalo para que te sigamos recomendando.</p>
          <button type="button" disabled={!!ocupado} onClick={async () => { setOcupado("sigo"); const r = await seguirBuscando(ficha.token, "sigo"); setOcupado(""); if (r === "error" || r === "no_existe") return void toast.error("No se pudo. Intenta otra vez."); onCambio({ ...ficha, ultimo_si: new Date().toISOString() }); toast.success("¡Listo! Te seguimos tomando en cuenta."); }} className="btn-aplicar mt-3 inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm">{ocupado === "sigo" ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Sí, sigo buscando</button>
        </div>
      )}

      {ops === null ? <Loader2 className="size-5 animate-spin text-primary" /> : pendientes.length > 0 ? (
        <div className="space-y-3">
          {pendientes.map((o) => (
            <div key={o.id} className="fx-sobre overflow-hidden rounded-2xl border-2 border-[#1d6ff2]">
              <p className="flex items-center gap-2 bg-[#1d6ff2] px-4 py-2 text-sm font-bold text-white"><Sparkles className="size-4" /> Una empresa quiere tu perfil</p>
              <div className="p-4">
                <p className="text-lg font-extrabold leading-tight">{o.titulo}</p>
                <p className="inline-flex items-center gap-1 text-sm font-semibold"><Building2 className="size-4 text-[#1557c4]" />{o.empresa}{o.verificada && <BadgeCheck className="size-4 text-success" aria-label="Empresa verificada" />}</p>
                <p className="text-sm text-muted-foreground">{o.provincia}{o.modalidad ? ` · ${o.modalidad}` : ""}{o.salario_min ? ` · ${pesos(o.salario_min)}${o.salario_max ? ` – ${pesos(o.salario_max)}` : ""}` : ""}</p>
                {o.mensaje && <p className="mt-2 rounded-xl bg-secondary/70 p-3 text-sm">«{o.mensaje}»</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" disabled={!!ocupado} onClick={() => void responder(o, true)} className="fx-btn btn-aplicar inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm">{ocupado === o.id ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Sí, me interesa</button>
                  <a href={`/vacantes/${o.vacante_id}`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold hover:border-primary">Ver la vacante</a>
                  <button type="button" disabled={!!ocupado} onClick={() => void responder(o, false)} className="inline-flex h-11 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:text-foreground"><X className="size-4" /> No, gracias</button>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Si dices que sí, le enviamos tu perfil con tu WhatsApp o correo. Nunca pagues por un empleo.</p>
              </div>
            </div>
          ))}
        </div>
      ) : activo ? (
        <p className="flex items-start gap-2 rounded-2xl bg-success/10 p-4 text-sm"><Users className="mt-0.5 size-4 shrink-0 text-success" /> Tu perfil está activo. Cuando una empresa verificada te pida, la oportunidad aparece aquí. Guarda tu enlace privado o vuelve desde este mismo teléfono.</p>
      ) : null}

      {pasadas.length > 0 && (
        <ul className="space-y-1 text-sm">
          {pasadas.slice(0, 5).map((o) => <li key={o.id} className="flex justify-between gap-2"><span className="truncate">{o.titulo} · {o.empresa}</span><span className={o.estado === "aceptada" ? "font-semibold text-success" : "text-muted-foreground"}>{o.estado === "aceptada" ? "Dijiste que sí" : o.estado === "rechazada" ? "No te interesó" : "Cerró"}</span></li>)}
        </ul>
      )}

      <AvisosBanco token={ficha.token} compacto />

      <OportunidadesTL token={ficha.token} />

      <VacantesParaTi ficha={ficha} />

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        {activo
          ? <button type="button" disabled={!!ocupado} onClick={() => void accion("ocultar")} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold hover:border-primary">{ocupado === "ocultar" ? <Loader2 className="size-4 animate-spin" /> : <Pause className="size-4" />} Pausar</button>
          : <button type="button" disabled={!!ocupado} onClick={() => void accion("activar")} className="btn-aplicar inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm">{ocupado === "activar" ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} Activar otra vez</button>}
        <button type="button" disabled={!!ocupado} onClick={() => void accion("borrar")} className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:text-destructive">{ocupado === "borrar" ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />} Borrar mis datos</button>
        <a href="/insignias" className="inline-flex h-10 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-[#1557c4]">Destaca con una insignia <ArrowRight className="size-4" /></a>
      </div>
    </div>
  );
}

/** Oportunidades de Talento Listo: las que el equipo de reclutadores le presentó a esta persona. Responde con un toque. */
function OportunidadesTL({ token }: { token: string }) {
  const [ops, setOps] = useState<MiOportunidadTL[]>([]);
  useEffect(() => { void misOportunidadesTL(token).then(setOps); }, [token]);
  if (!ops.length) return null;
  const abiertas = ops.filter((o) => o.estado === "pendiente" && (o.terna_estado === "nueva" || o.terna_estado === "armando"));
  const resto = ops.filter((o) => !abiertas.includes(o));
  return (
    <div className="space-y-3">
      {abiertas.map((o) => (
        <a key={o.token} href={`/oportunidad/${o.token}`} className="lift block overflow-hidden rounded-2xl border-2 border-[#7c5cff]">
          <p className="flex items-center gap-2 bg-[#7c5cff] px-4 py-2 text-sm font-bold text-white"><Sparkles className="size-4" /> El equipo de reclutadores te presentó una oportunidad</p>
          <div className="p-4">
            <p className="text-lg font-extrabold leading-tight">{o.puesto}</p>
            <p className="text-sm text-muted-foreground">{o.empresa ?? "Empresa confidencial"} · {o.provincia}{o.salario ? ` · ${o.salario}` : ""}</p>
            <p className="mt-2 text-sm font-bold text-[#5b21b6]">Toca para ver y responder «me interesa» →</p>
          </div>
        </a>
      ))}
      {resto.length > 0 && (
        <ul className="space-y-1 text-sm">
          {resto.slice(0, 5).map((o) => <li key={o.token} className="flex justify-between gap-2"><span className="truncate">{o.puesto} · {o.empresa ?? "Confidencial"}</span><span className={o.estado === "si" ? "font-semibold text-success" : "text-muted-foreground"}>{o.estado === "si" ? "Dijiste que sí" : o.estado === "no" ? "No te interesó" : "Cerró"}</span></li>)}
        </ul>
      )}
    </div>
  );
}
