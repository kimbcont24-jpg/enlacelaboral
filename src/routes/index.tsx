import { SigueInstagram } from "@/components/site/SigueInstagram";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import type React from "react";
import { ArrowRight, BadgeCheck, Bell, Briefcase, Building2, Camera, FileText, HandCoins, MessagesSquare, Send, Sprout, ShieldCheck, Sparkles, UserRound, Wallet } from "lucide-react";

import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { VacanteTarjeta } from "@/components/site/VacanteTarjeta";
import { RecibeVacantes } from "@/components/site/RecibeVacantes";
import { ExploraEmpleos } from "@/components/site/ExploraEmpleos";
import { Hero } from "@/components/site/Hero";
import { FeriasConectadas } from "@/components/site/FeriasConectadas";
import { consejosPortada } from "@/lib/guias";
import { EmpleoParaTodosBanda } from "@/components/site/EmpleoParaTodosBanda";
import { EmpresasClarasBanda, useHayRanking } from "@/components/site/EmpresasClarasBanda";
import { EnlaceAnimado } from "@/components/site/EnlaceAnimado";
import { RegaliaBanda } from "@/components/site/RegaliaBanda";
import { filtrarJobs, filtrosVacios, type Filtros } from "@/components/site/Filtros";
import { useContenido } from "@/lib/contenido";
import { esDeLinkedIn, rowToVacante, SELECT, useVacantes, type Vacante, type VacanteRow } from "@/lib/vacantes";
import { supabase } from "@/integrations/supabase/client";
import { PulsoHoy } from "@/components/site/PulsoHoy";
import { Capitulo, Ola } from "@/components/site/Capitulo";
import { useAfinidades } from "@/lib/afinidad";

/**
 * Las 6 vacantes más recientes ya vienen en el HTML que entrega el servidor (así Google y quien abre con
 * internet lento las ven de una). Solo en el servidor y con espera máxima de 1.5 s: si la base tarda,
 * la portada sale igual con las tarjetas de carga de siempre. Al navegar dentro del sitio no se espera nada.
 */
// Copia en memoria por 5 minutos: así no se le pregunta a la base en cada visita (gasta créditos).
let memo: { t: number; l: Vacante[] } | null = null;
async function recientesServidor(): Promise<Vacante[]> {
  if (typeof window !== "undefined") return [];
  if (memo && Date.now() - memo.t < 5 * 60_000) return memo.l;
  const consulta = supabase.from("vacantes").select(SELECT).eq("estado", "publicada").order("created_at", { ascending: false }).limit(15);
  const limite = new Promise<null>((ok) => setTimeout(() => ok(null), 1500));
  try {
    const r = await Promise.race([consulta, limite]);
    if (!r || r.error || !r.data) return [];
    const l = (r.data as unknown as VacanteRow[]).map(rowToVacante).filter((j) => !esDeLinkedIn(j)).slice(0, 6);
    if (l.length) memo = { t: Date.now(), l };
    return l;
  } catch { return []; }
}

export const Route = createFileRoute("/")({
  loader: async () => ({ iniciales: await recientesServidor() }),
  head: () => ({
    meta: [
      { title: "Empleos en República Dominicana | Enlace Laboral RD" },
      { name: "description", content: "Busca empleo en República Dominicana: vacantes reales en Santo Domingo, Santiago y todo el país, con salario visible cuando la empresa lo publica. Aplicar es gratis." },
      { property: "og:title", content: "Enlace Laboral RD · Empleos en República Dominicana" },
      { property: "og:url", content: "https://enlacelaboralrd.com/" },
    ],
    links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/" }],
  }),
  component: Home,
});

const TODAS = "Toda República Dominicana";

// Cada tema de guía con su ícono y su color: las tarjetas se escanean de un vistazo.
const TEMA_GUIA: Record<string, { I: typeof FileText; c: string }> = {
  CV: { I: FileText, c: "#1d6ff2" },
  Aplicar: { I: Send, c: "#0ea5b7" },
  Entrevista: { I: MessagesSquare, c: "#7c5cf0" },
  Oferta: { I: HandCoins, c: "#0f7a43" },
  "Primer empleo": { I: Sprout, c: "#e08a00" },
  Salida: { I: Briefcase, c: "#64748b" },
};

function Home() {
  const navigate = useNavigate();
  const t = useContenido();
  const { jobs, cargando: cargandoLista } = useVacantes();
  const { iniciales } = Route.useLoaderData();
  // Mientras llega la lista completa, se muestran las que ya trajo el servidor (si las hay).
  const cargando = cargandoLista && iniciales.length === 0;
  const [puesto, setPuesto] = useState("");
  const [provincia, setProvincia] = useState(TODAS);
  const [filtros, setFiltros] = useState<Filtros>(filtrosVacios);
  const resultados = useMemo(() => filtrarJobs(jobs, filtros), [jobs, filtros]);
  const { perfil, mapa: afin } = useAfinidades(jobs);
  // Quien ya dijo qué busca ve primero lo suyo; los demás, lo más reciente.
  const mias = useMemo(() => [...afin.values()].sort((a, b) => b.puntos - a.puntos || b.job.creado.localeCompare(a.job.creado)).map((r) => r.job), [afin]);
  const personal = mias.length >= 3;
  // En la portada solo salen vacantes propias de Enlace; las de LinkedIn quedan en /vacantes, identificadas.
  const recientes = cargandoLista ? iniciales : (personal ? mias : resultados).filter((j) => !esDeLinkedIn(j)).slice(0, personal ? 6 : 12);
  // Quien ve «Para ti» también ve las vacantes normales de siempre (sin repetir las suyas).
  const generales = useMemo(() => {
    if (!personal || cargandoLista) return [];
    const ya = new Set(recientes.map((j) => j.id));
    return resultados.filter((j) => !esDeLinkedIn(j) && !ya.has(j.id)).slice(0, 12);
  }, [personal, cargandoLista, recientes, resultados]);
  // Numeración seguida: si el ranking (05) no sale, las secciones siguientes suben un número (antes quedaba 04 → 06).
  const r = useHayRanking() ? 1 : 0;
  const nombre = perfil?.nombre.trim().split(/\s+/)[0] ?? "";

  const buscar = () =>
    navigate({
      to: "/vacantes",
      search: {
        q: puesto || undefined,
        provincia: provincia === TODAS ? filtros.provincia || undefined : provincia,
        area: filtros.area || undefined,
        modalidad: filtros.modalidad || undefined,
        tipo: filtros.tipo || undefined,
        experiencia: filtros.experiencia || undefined,
        salarioMin: filtros.salarioMin || undefined,
      },
    });

  const provinciasConVacantes = useMemo(() => {
    const m = new Map<string, number>();
    for (const j of jobs) m.set(j.provincia, (m.get(j.provincia) ?? 0) + 1);
    return [...m.entries()].sort((x, y) => y[1] - x[1]);
  }, [jobs]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <Hero puesto={puesto} provincia={provincia} onPuesto={setPuesto} onProvincia={setProvincia} onBuscar={() => void buscar()} total={jobs.length} provincias={provinciasConVacantes.length} jobs={resultados} />

      <PulsoHoy jobs={jobs} className="pb-6" />


      <section className="mx-auto max-w-[75rem] px-4 pb-6 pt-12 sm:px-6 sm:pt-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Capitulo n={1}>{personal ? "Para ti" : "Vacantes"}</Capitulo>
            <h2 className="titulo-seccion mt-3">{personal ? `${nombre ? `${nombre}, estas` : "Estas"} encajan contigo` : "Empleos recientes"}</h2>
            <p className="mt-2 text-muted-foreground">{personal ? `${mias.length} vacantes se parecen a lo que buscas${perfil?.puesto.trim() ? ` (${perfil.puesto.trim()})` : ""}. Las más parecidas primero.` : "Las últimas vacantes publicadas en Enlace Laboral."}</p>
            {!personal && !cargando && <Link to="/guardadas" search={{ ver: "parati" }} className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"><Sparkles className="size-4" /> Dinos qué buscas y te mostramos las tuyas</Link>}
          </div>
          <Link to="/vacantes" className="inline-flex items-center gap-2 rounded-full border border-primary px-5 py-2 text-sm font-bold text-primary hover:bg-primary hover:text-white">{personal ? `Ver mis ${mias.length}` : "Ver todos los empleos"} <ArrowRight className="size-4" aria-hidden="true" /></Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Mientras carga: tarjetas con la misma forma (la espera se siente más corta que con un texto suelto). */}
          {cargando && Array.from({ length: 6 }, (_, i) => (
            <div key={i} aria-hidden="true" className="flex h-[17rem] animate-pulse flex-col rounded-3xl border border-border bg-surface p-5">
              <div className="flex gap-3"><div className="size-11 rounded-full bg-secondary" /><div className="flex-1 space-y-2 pt-1"><div className="h-3 w-1/3 rounded bg-secondary" /><div className="h-4 w-4/5 rounded bg-secondary" /></div></div>
              <div className="mt-5 h-5 w-2/5 rounded bg-secondary" /><div className="mt-3 h-3 w-1/4 rounded bg-secondary" />
              <div className="mt-auto h-11 rounded-xl bg-secondary" />
            </div>
          ))}
          {cargando && <p className="sr-only" role="status">Cargando vacantes…</p>}
          {!cargando && recientes.map((job) => (<VacanteTarjeta key={job.id} job={job} />))}
          {!cargando && recientes.length === 0 && (<div className="col-span-full rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">Estamos cargando nuevas vacantes. Vuelve pronto.</div>)}
        </div>
        {generales.length > 0 && (
          <div className="mt-12">
            <div className="flex flex-wrap items-end justify-between gap-3 border-t border-border pt-8">
              <div>
                <h3 className="text-xl font-extrabold tracking-tight text-primary sm:text-2xl">Más empleos recientes</h3>
                <p className="mt-1 text-sm text-muted-foreground">Otras vacantes nuevas en Enlace Laboral, por si te abre una puerta distinta.</p>
              </div>
              <Link to="/vacantes" className="inline-flex items-center gap-2 rounded-full border border-primary px-5 py-2 text-sm font-bold text-primary hover:bg-primary hover:text-white">Ver todos los empleos <ArrowRight className="size-4" aria-hidden="true" /></Link>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {generales.map((job) => (<VacanteTarjeta key={job.id} job={job} />))}
            </div>
          </div>
        )}
      </section>

      {/* 2 · Sentirse incluido: el sello más humano de Enlace, justo después de ver vacantes */}
      <EmpleoParaTodosBanda />

      {/* 3 · Explorar: Estado + áreas y provincias */}
      <ExploraEmpleos jobs={jobs} provincias={provinciasConVacantes} />

      {/* 4 · Decidir: ¿buscas empleo o buscas talento? */}
      <section aria-labelledby="t-caminos" className="cv-auto bg-surface px-4 pb-24 pt-14 sm:px-6 sm:pb-28 sm:pt-16">
        <div className="mx-auto mb-8 max-w-6xl">
          <Capitulo n={4}>Tu camino</Capitulo>
          <h2 id="t-caminos" className="titulo-seccion mt-3">¿Qué vienes a hacer hoy?</h2>
        </div>
        <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-2">
          {/* Candidatos: tono claro y cercano */}
          <article className="group relative flex flex-col overflow-hidden rounded-3xl border border-[#cfe0fb] bg-gradient-to-br from-[#eef5ff] via-white to-[#e2edff] p-6 shadow-[var(--shadow-soft)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_50px_-28px_rgba(10,47,92,.55)] sm:p-7">
            <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 size-56 rounded-full bg-cta/15 blur-3xl transition-transform duration-700 group-hover:scale-125" />
            <UserRound aria-hidden="true" className="pointer-events-none absolute -bottom-6 -right-4 size-36 text-primary/[.05] transition-transform duration-500 group-hover:-rotate-6" />
            <div className="relative flex items-center gap-3.5">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-white shadow-lg ring-4 ring-white transition-transform duration-300 group-hover:scale-105"><UserRound className="size-5" aria-hidden="true" /></span>
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[.14em] text-cta">Para quien busca trabajo</p>
                <h3 className="text-xl font-extrabold tracking-tight text-primary sm:text-2xl">¿Buscas empleo?</h3>
              </div>
            </div>
            <p className="relative mt-4 text-[15px] leading-relaxed text-muted-foreground">Mira los requisitos, cómo aplicar y el salario cuando la empresa lo publica, <span className="font-semibold text-foreground">antes</span> de aplicar. Sin adivinanzas y sin pagar nada.</p>
            <ul className="relative mt-4 flex flex-wrap gap-2 text-xs font-bold text-primary">
              <li className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 ring-1 ring-[#cfe0fb]"><Wallet className="size-3.5 text-[#0f7a43]" aria-hidden="true" /> Filtra las que traen salario</li>
              <li className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 ring-1 ring-[#cfe0fb]"><BadgeCheck className="size-3.5 text-cta" aria-hidden="true" /> Aplicas gratis</li>
              <li className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 ring-1 ring-[#cfe0fb]"><FileText className="size-3.5 text-cta" aria-hidden="true" /> CV en 5 minutos</li>
            </ul>
            <div className="relative mt-auto flex flex-wrap items-center gap-2.5 pt-6">
              <Link to="/vacantes" className="group/b inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white shadow-md transition hover:bg-[#0f4aa8]">Ver empleos <ArrowRight className="size-4 transition-transform group-hover/b:translate-x-1" aria-hidden="true" /></Link>
              <Link to="/cv" className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-primary ring-1 ring-[#bcd3f7] transition hover:ring-primary">Crear mi CV gratis</Link>
            </div>
            <p className="relative mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"><Bell className="size-3.5 shrink-0 text-cta" aria-hidden="true" /><span><Link to="/cuenta" className="font-bold text-primary hover:underline">Crea tu cuenta</Link> y te avisamos de vacantes para ti.</span></p>
          </article>

          {/* Empresas: tono institucional, azul de marca */}
          <article className="group relative flex flex-col overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a2f5c] via-[#0f4aa8] to-[#1d6ff2] p-6 text-white shadow-[0_24px_48px_-28px_rgba(10,47,92,.9)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_32px_60px_-28px_rgba(10,47,92,1)] sm:p-7">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[.08] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:18px_18px]" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-16 size-64 rounded-full bg-[#8fc1ff]/25 blur-3xl transition-transform duration-700 group-hover:scale-125" />
            <Building2 aria-hidden="true" className="pointer-events-none absolute -bottom-6 -right-4 size-36 text-white/[.07] transition-transform duration-500 group-hover:rotate-6" />
            <div className="relative flex items-center gap-3.5">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-[#0a2f5c] shadow-lg ring-4 ring-white/20 transition-transform duration-300 group-hover:scale-105"><Building2 className="size-5" aria-hidden="true" /></span>
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[.14em] text-[#a9d0ff]">Para empresas e instituciones</p>
                <h3 className="text-xl font-extrabold tracking-tight sm:text-2xl">¿Necesitas talento?</h3>
              </div>
            </div>
            <p className="relative mt-4 text-[15px] leading-relaxed text-white/85">Publica tus vacantes gratis y llega a candidatos de todo el país, con información clara desde el primer día.</p>
            <ul className="relative mt-4 flex flex-wrap gap-2 text-xs font-bold">
              <li className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 ring-1 ring-white/25 backdrop-blur"><BadgeCheck className="size-3.5 text-[#a9d0ff]" aria-hidden="true" /> Publicar es gratis</li>
              <li className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 ring-1 ring-white/25 backdrop-blur"><Camera className="size-3.5 text-[#a9d0ff]" aria-hidden="true" /> Sube la foto del flyer</li>
              <li className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 ring-1 ring-white/25 backdrop-blur"><ShieldCheck className="size-3.5 text-[#a9d0ff]" aria-hidden="true" /> Revisamos cada vacante</li>
            </ul>
            <div className="relative mt-auto flex flex-wrap items-center gap-2.5 pt-6">
              <Link to="/empresas" className="group/b inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#0a2f5c] shadow-md transition hover:bg-[#eef5ff]">Publicar vacante <ArrowRight className="size-4 transition-transform group-hover/b:translate-x-1" aria-hidden="true" /></Link>
              <Link to="/empresas-claras" className="inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white ring-1 ring-white/40 transition hover:bg-white/10">Ranking de empresas claras</Link>
            </div>
            {jobs.length > 0 && (
              <p className="relative mt-3 text-xs text-white/75">Tu vacante se suma a <span className="font-bold text-white">{jobs.length.toLocaleString("es-DO")} empleos</span> que la gente ya está viendo.</p>
            )}
          </article>
        </div>
      </section>

      {/* 4.5 · Empresas que publican claro: reconocimiento público que motiva a publicar completo */}
      {/* 5–6 · Un solo bloque azul con bordes de ola: confianza (ranking) y ferias */}
      <div className="bloque-azul">
        <Ola lado="arriba" />
        <EmpresasClarasBanda enBloque />
        <RegaliaBanda />
        <FeriasConectadas n={5 + r} />
        <Ola lado="abajo" />
      </div>

      {/* 7 · Quedarse conectado */}
      <div className="pt-12 sm:pt-16"><RecibeVacantes n={6 + r} /></div>
      <div className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-16"><SigueInstagram /></div>

      <section className="cv-auto bg-surface py-14 sm:py-16">
        <div className="mx-auto max-w-[75rem] px-4 sm:px-6">
          <div className="flex items-end justify-between gap-3">
            <div>
              <Capitulo n={7 + r}>Guías</Capitulo>
              <h2 className="titulo-seccion mt-3">Consejos para tu búsqueda</h2>
            </div>
            <Link to="/recursos" className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-primary">Ver todos <ArrowRight className="size-4" aria-hidden="true" /></Link>
          </div>
          <figure className="mt-4 flex items-center gap-3 rounded-2xl bg-secondary px-4 py-3">
            {/* Una cara real junto al consejo le da más credibilidad que un ícono de comillas. */}
            <img src="/img/kimberly-contreras.jpg" alt="" width={44} height={44} loading="lazy" decoding="async" className="size-11 shrink-0 rounded-full object-cover ring-2 ring-white" />
            <div>
              <blockquote className="text-sm leading-relaxed">{t.especialista_cita}</blockquote>
              <figcaption className="mt-1 text-xs text-muted-foreground">{t.especialista_firma}</figcaption>
            </div>
          </figure>
        </div>
        <div className="mx-auto mt-4 max-w-[75rem] snap-x snap-mandatory scroll-px-4 overflow-x-auto px-4 pb-2 sm:scroll-px-6 [scrollbar-width:none] sm:px-6 [&::-webkit-scrollbar]:hidden">
          <div className="grid auto-cols-[78%] grid-flow-col gap-3 sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-2 lg:grid-cols-4">
            {consejosPortada.map((c) => (
              <Link key={c.id} to="/recursos" hash={c.id} style={{ "--tema": (TEMA_GUIA[c.categoria] ?? TEMA_GUIA.CV!).c } as React.CSSProperties} className="relative flex snap-start flex-col overflow-hidden rounded-2xl border border-border bg-background p-4 pt-5 transition-colors hover:border-[var(--tema)]">
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-[var(--tema)]" />
                <span className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                  {(() => { const T = (TEMA_GUIA[c.categoria] ?? TEMA_GUIA.CV!).I; return <span className="grid size-7 place-items-center rounded-lg bg-[color-mix(in_srgb,var(--tema)_12%,transparent)] text-[var(--tema)]"><T className="size-4" aria-hidden="true" /></span>; })()}
                  {c.categoria} · {c.minutos} min
                </span>
                <h3 className="mt-1.5 text-[15px] font-bold leading-snug">{c.titulo}</h3>
                <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{c.resumen}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <EnlaceAnimado ondas video="/video/apreton-1280.mp4">
        <p className="mx-auto max-w-2xl text-balance text-lg font-semibold leading-relaxed text-white/90 sm:text-xl">Detrás de cada vacante hay una persona que necesita una oportunidad y una empresa que necesita a alguien bueno. Nosotros hacemos el enlace, gratis y sin discriminación.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link to="/vacantes" className="inline-flex h-12 items-center rounded-xl bg-white px-6 font-bold text-[#0a2f5c] shadow-lg transition-transform hover:-translate-y-0.5">Ver empleos</Link>
          <Link to="/empresas" className="inline-flex h-12 items-center rounded-xl bg-white/15 px-6 font-bold text-white ring-1 ring-white/40 backdrop-blur transition-colors hover:bg-white/25">Publicar una vacante</Link>
        </div>
      </EnlaceAnimado>
      <Footer />
    </div>
  );
}
