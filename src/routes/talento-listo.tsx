import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FotoAgente } from "@/components/site/FotoAgente";
import {
  ArrowRight, BadgeCheck, Banknote, Brain, Building2, Check, CheckCircle2, ChevronDown, Clock3, Copy, FileCheck2,
  Headphones, Loader2, Lock, MessageCircle, PhoneCall, RefreshCcw, Search, ShieldCheck, Sparkles, UserCheck, Users, X,
} from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { toast } from "sonner";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { NIVELES_INFO } from "@/lib/clasificacion";
import { areas, provincias } from "@/lib/data";
import {
  DESCUENTO_MENSUAL, GRATIS_HASTA, HORAS_PROMESA, RANGO, TALENTO_LISTO_ACTIVO, configInicial, cotizar, enlaceTerna, miEmpresaTL, pedidoVacio, VOLVER_TL, type EmpresaTL, precioDe, rd, solicitarTerna,
  type Configuracion, type PedidoTerna,
} from "@/lib/talento-listo";
import { AGENTES } from "@/lib/agentes";
import { iniciarFx } from "@/lib/fx-pagina";
import { CalculadoraTalento, fondoRango } from "@/components/site/CalculadoraTalento";
import { AsiDeFacil, CostoVacante, PorSector, type Sector } from "@/components/site/TalentoListoSecciones";

export const Route = createFileRoute("/talento-listo")({
  validateSearch: (s: Record<string, unknown>): { o?: string; puesto?: string; vista?: string } => ({
    vista: s["vista"] != null ? String(s["vista"]) : undefined,
    o: typeof s["o"] === "string" ? (s["o"] as string).slice(0, 40) : undefined,
    puesto: typeof s["puesto"] === "string" ? (s["puesto"] as string).slice(0, 120) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Talento Listo: 10 candidatos listos en 72 horas, seleccionados por reclutadores | Enlace Laboral" },
      ...metaImagen(imagenPagina("talento-listo"), "Candidatos listos en 72 horas"), { name: "description", content: "Un equipo de reclutadores busca, llama y confirma a cada persona. En 72 horas recibes hasta 10 candidatos operativos que ya dijeron que sí a tu oportunidad, con su expectativa salarial, disponibilidad y el porqué encajan. Tu primer pedido viene con 5 candidatos gratis." },
      { property: "og:title", content: "Talento Listo · Enlace Laboral" },
      { property: "og:description", content: "10 candidatos listos en 72 horas, seleccionados por un equipo de reclutadores." },
    ],
    links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/talento-listo" }],
    ...(TALENTO_LISTO_ACTIVO ? {} : { meta: [{ title: "Talento Listo · Muy pronto | Enlace Laboral" }, { name: "robots", content: "noindex, nofollow" }] }),
  }),
  component: TalentoListo,
});

// Ejemplo ilustrativo (personas inventadas) para que la empresa vea lo que recibe.
const EJEMPLO = [
  { n: "Yarisa M.", p: "Cajera", l: "Santo Domingo Este", e: "3 a 5 años", d: "Inmediata", s: "RD$25,000", por: "Cuadre de caja y servicio al cliente en supermercado.", c: "from-[#1d6ff2] to-[#0a2f5c]" },
  { n: "Luis A.", p: "Cajero", l: "Distrito Nacional", e: "1 a 3 años", d: "En 15 días", s: "RD$24,000", por: "Experiencia en farmacia, disponible para turnos rotativos.", c: "from-[#7c5cff] to-[#3b2a8f]" },
  { n: "Carolina P.", p: "Cajera", l: "Santo Domingo Oeste", e: "1 a 3 años", d: "Inmediata", s: "RD$23,000", por: "Manejo de punto de venta y tarjetas; vive a 15 minutos.", c: "from-[#14b8a6] to-[#0f5f57]" },
];

// Lo que hace el equipo de reclutadores (el corazón del servicio: personas, no un robot que reenvía CV).
const EQUIPO = [
  { I: Headphones, t: "Entiende tu puesto", d: "Te escribimos para afinar lo que no puede faltar: horario, zona, salario y el perfil que de verdad funciona en tu empresa." },
  { I: Search, t: "Busca a la gente", d: "En el Banco de Talento y en la comunidad de Enlace Laboral: miles de personas que buscan empleo en República Dominicana cada semana." },
  { I: PhoneCall, t: "Conversa con cada persona", d: "Le presenta tu oportunidad y confirma lo que te importa: que le interesa, cuándo puede empezar, cuánto aspira a ganar y cómo llega." },
  { I: Brain, t: "Filtra con criterio", d: "Selección con criterio de psicología organizacional: no solo experiencia, también ajuste al puesto, a los horarios y al equipo." },
];

// El proceso, hora por hora: lo que más tranquiliza a quien necesita cubrir un puesto es saber qué pasa y cuándo.
const LINEA = [
  { h: "Hora 0", t: "Haces tu pedido", d: "Puesto, lugar, salario y cuántas personas quieres. Te toma 2 minutos.", I: FileCheck2 },
  { h: "Primeras 24 h", t: "Tu reclutador te contacta", d: "Confirma los detalles, verifica tu empresa y empieza la búsqueda.", I: Headphones },
  { h: "24 a 60 h", t: "Búsqueda y conversaciones", d: "El equipo contacta a cada persona por WhatsApp o llamada. Solo sigue quien dice «me interesa».", I: PhoneCall },
  { h: "Hora 72", t: "Recibes tu lista", d: "Tus candidatos listos, con contacto directo, en un enlace privado que se actualiza solo.", I: UserCheck },
  { h: "15 días", t: "Seguimiento y reemplazos", d: "Si alguien ya no está disponible cuando lo llamas, lo reemplazamos sin costo.", I: RefreshCcw },
];

const CINTA = ["Cajeras", "Camareras de piso", "Agentes de call center", "Operarios de producción", "Vigilantes", "Meseros", "Ayudantes de almacén", "Choferes", "Recepcionistas", "Vendedores", "Cocineros", "Mensajeros", "Supervisores", "Auxiliares contables", "Técnicos de mantenimiento"];

const FICHA = [
  "Dijo que sí a tu oportunidad", "Habló con un reclutador", "Expectativa salarial", "Cuándo puede empezar",
  "Dónde vive y si puede moverse", "Experiencia y estudios", "Por qué encaja en tu puesto", "WhatsApp y correo directos",
];

const PREGUNTAS = [
  { q: "¿Quién busca a los candidatos?", a: "Un equipo de reclutadores de Enlace Laboral con experiencia en Gestión Humana en República Dominicana, apoyado por agentes virtuales especializados por sector (hospitalidad, comercial, operaciones, oficina y perfiles técnicos). Los agentes ordenan el banco y preparan mensajes; las personas hablan con cada candidato y deciden a quién presentarte." },
  { q: "¿De dónde salen los candidatos?", a: "Del Banco de Talento de Enlace Laboral (personas que se inscribieron para que las recomendemos) y de la comunidad de Enlace, que busca empleo en el sitio, en WhatsApp, Telegram e Instagram. Cada 30 días le preguntamos al banco si sigue buscando, así que no recibes gente que ya consiguió trabajo." },
  { q: "¿Cómo sé que de verdad les interesa?", a: "Antes de incluir a alguien en tu lista, el equipo le presenta tu oportunidad (puesto, lugar y salario si lo compartes) y confirma que le interesa, cuándo puede empezar y cuánto aspira a ganar. Por eso su contacto viene incluido." },
  { q: "¿Por qué 10 candidatos y no 3?", a: "En puestos operativos no todos llegan a la entrevista ni aceptan al final. Con 10 personas confirmadas puedes entrevistar en un solo día y cubrir varias plazas a la vez. Para aperturas o temporada alta puedes pedir hasta 30." },
  { q: "¿Y si alguien no responde o ya no está disponible?", a: "Durante 15 días después de la entrega, nos avisas y lo reemplazamos sin costo. Si ninguna persona te sirve, armamos una lista nueva, una vez. Y si no tenemos el perfil, te lo decimos con honestidad." },
  { q: "¿Puedo pedirla sin decir el nombre de la empresa?", a: "Sí. Marca «confidencial» y a los candidatos les decimos solo el sector, el lugar y las condiciones. Nosotros sí necesitamos saber quiénes son para verificarlos." },
  { q: "¿Qué pasa con los datos de los candidatos?", a: "Te los compartimos solo para este proceso de selección. No se pueden usar para otra cosa ni pasar a terceros (Ley 172-13 de protección de datos)." },
  { q: "¿Necesito una cuenta para pedir?", a: "Sí: Talento Listo es solo para empresas reales. Creas tu cuenta de empresa gratis (la misma con la que publicas vacantes), verificamos tu RNC y desde tu panel, en la sección Talento Listo, ves todos tus pedidos y tus candidatos. Si llenas el pedido antes de entrar, lo guardamos y vuelves con todo listo." },
  { q: "¿Puedo pedir candidatos todos los meses?", a: `Sí. Con el plan mensual recibes el mismo pedido cada mes con ${DESCUENTO_MENSUAL} % menos en las personas. Es ideal si tu personal rota (call centers, hoteles, tiendas, zonas francas). Lo pausas o cancelas cuando quieras, sin penalidad.` },
  { q: "¿Qué son los extras?", a: "Cosas opcionales que le sumas a tu pedido: lista exprés en 48 horas, que coordinemos las entrevistas por ti (agendamos el día y confirmamos que cada persona va), tu vacante destacada 15 días en Enlace Laboral y el radar salarial del puesto (cuánto se paga en tu provincia, con datos de nuestro Observatorio). Cada uno tiene su precio claro en la calculadora." },
  { q: "¿Cuánto cuesta?", a: `Depende de cuántas personas pidas: mueve la barra de la calculadora y ves el precio al momento. Mientras más personas, menos pagas por cada una (operativos desde ${rd(precioDe("operativa", 5))} por 5; 10 por ${rd(precioDe("operativa", 10))}; 20 por ${rd(precioDe("operativa", 20))}), más ITBIS. Tu primer pedido trae ${GRATIS_HASTA.operativa} operativos (o ${GRATIS_HASTA.profesional} profesionales) gratis. Nunca le cobramos nada a los candidatos.` },
];

function TalentoListo() {
  const { o, puesto, vista } = Route.useSearch();
  // Un solo pedido para toda la página: lo arman los sectores, la calculadora y el formulario.
  const [conf, setConf] = useState<Configuracion>(configInicial);
  const [preset, setPreset] = useState<{ puesto: string; area: string; k: number } | null>(null);
  const elegirSector = (s: Sector) => {
    setConf({ ...conf, tipo: "operativa", cantidad: s.cantidad });
    setPreset({ puesto: s.puesto, area: s.area, k: Date.now() });
    document.getElementById("precios")?.scrollIntoView({ behavior: "smooth" });
  };
  const raiz = useRef<HTMLDivElement>(null);
  const visible = TALENTO_LISTO_ACTIVO || vista === "1";
  useEffect(() => (visible && raiz.current ? iniciarFx(raiz.current) : undefined), [visible]);
  if (!visible) return <MuyPronto />;
  const titulo = "Mientras más personas, menos pagas por cada una.".split(" ");
  return (
    <div ref={raiz} className="min-h-screen overflow-x-clip bg-background text-foreground">
      <div data-fx-progreso aria-hidden className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left scale-x-0 bg-gradient-to-r from-[#1d6ff2] via-[#7ee2a8] to-[#ffd84d]" />
      <Header />

      {/* ── Portada ─────────────────────────────────────────────────────────── */}
      <header data-fx-depth className="hero-dark relative overflow-hidden px-4 pb-16 pt-10 sm:px-6 md:pb-20 md:pt-16">
        <span aria-hidden className="fx-blob pointer-events-none absolute -left-24 top-10 size-[420px] rounded-full bg-[#1d6ff2]/35 blur-[110px]" />
        <span aria-hidden className="fx-blob pointer-events-none absolute -right-20 bottom-0 size-[380px] rounded-full bg-[#ffd84d]/20 blur-[110px]" style={{ animationDelay: "-7s" }} />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="fx-up inline-flex items-center gap-2 rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#071A33]"><Sparkles className="size-3.5" /> Talento Listo · Equipo de reclutadores</p>
            <h1 style={{ animationDelay: ".1s" }} className="fx-up mt-4 font-display text-[2.2rem] font-extrabold leading-[1.05] tracking-tight md:text-[3.3rem]">
              10 candidatos <span className="tl-subrayado">listos</span> en {HORAS_PROMESA} horas.
            </h1>
            <p style={{ animationDelay: ".25s" }} className="fx-up mt-4 max-w-xl text-lg text-white/85">Tú nos dices qué puesto necesitas. Nuestro equipo de reclutadores busca, conversa con cada persona y te entrega candidatos que <b className="text-white">ya dijeron que sí</b> a tu oportunidad, con su expectativa salarial y cuándo pueden empezar.</p>
            <div style={{ animationDelay: ".4s" }} className="fx-up mt-7 flex flex-wrap gap-3">
              <a href="#precios" className="fx-btn btn-aplicar inline-flex h-12 items-center gap-2 rounded-2xl px-6 text-base">Arma tu pedido <ArrowRight className="size-4" /></a>
              <a href="#equipo" className="fx-btn inline-flex h-12 items-center rounded-2xl border border-white/30 px-5 font-semibold text-white hover:bg-white/10">Conoce cómo trabajamos</a>
            </div>
            <ul style={{ animationDelay: ".55s" }} className="fx-up mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/80">
              <li className="inline-flex items-center gap-1.5"><Check className="size-4 text-[#ffd84d]" /> 5 candidatos gratis en tu primer pedido</li>
              <li className="inline-flex items-center gap-1.5"><Check className="size-4 text-[#ffd84d]" /> Contacto directo incluido</li>
              <li className="inline-flex items-center gap-1.5"><Check className="size-4 text-[#ffd84d]" /> Reemplazos por 15 días</li>
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md" aria-label="Ejemplo de lista de candidatos">
            <div className="fx-depth-back absolute -inset-6 rounded-[2.5rem] bg-[#1d6ff2]/25 blur-3xl" aria-hidden="true" />
            {[
              { t: "Confirmado por reclutador", I: PhoneCall, c: "-left-4 -top-4 md:-left-12", k: 0 },
              { t: "Aspira RD$22,000", I: Banknote, c: "-right-4 top-1/2 md:-right-24", k: 1 },
              { t: "Empieza el lunes", I: Clock3, c: "-left-4 bottom-10 md:-left-12", k: 2 },
            ].map((x) => (
              <span key={x.t} aria-hidden className={`fx-depth-front bt-chip absolute z-10 hidden items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-[#071A33] shadow-xl sm:inline-flex ${x.c}`} style={{ "--k": x.k } as CSSProperties}>
                <x.I className="size-3.5 text-[#1d6ff2]" /> {x.t}
              </span>
            ))}
            <div className="fx-depth-front relative rounded-[1.75rem] border border-white/15 bg-white/[0.07] p-4 backdrop-blur-md">
              <div className="flex items-center justify-between px-1 pb-3">
                <p className="text-xs font-bold uppercase tracking-widest text-[#8EC1FF]">Tu lista · Cajeros(as)</p>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#22c55e]/15 px-2 py-0.5 text-[11px] font-bold text-[#86efac]"><UserCheck className="size-3" /> 10 de 10 listos</span>
              </div>
              <div className="space-y-3">
                {EJEMPLO.map((c, i) => (
                  <div key={c.n} className="tl-ficha rounded-2xl bg-white p-3.5 text-[#0f172a] shadow-xl" style={{ animationDelay: `${0.25 + i * 0.3}s` }}>
                    <div className="flex items-start gap-3">
                      <span className={`grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${c.c} text-sm font-extrabold text-white`}>{c.n.split(" ").map((x) => x[0]).join("")}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate font-extrabold">{c.n}</p>
                          <span className="tl-si inline-flex shrink-0 items-center gap-1 rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] font-extrabold text-[#166534]" style={{ animationDelay: `${0.6 + i * 0.3}s` }}><PhoneCall className="size-3" /> Confirmado</span>
                        </div>
                        <p className="text-xs text-[#5b6b82]">{c.p} · {c.l}</p>
                        <p className="mt-1.5 text-[13px] leading-snug"><b className="text-[#1557c4]">Por qué encaja:</b> {c.por}</p>
                        <p className="mt-1 text-[11px] text-[#5b6b82]">{c.e} · Empieza: {c.d} · Aspira: {c.s}</p>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="tl-ficha flex items-center justify-center gap-2 rounded-2xl border border-dashed border-white/30 py-3 text-sm font-bold text-white/85" style={{ animationDelay: "1.2s" }}>
                  <Users className="size-4" /> + 7 candidatos más, confirmados
                </div>
              </div>
              <p className="mt-3 text-center text-[11px] text-white/60">Ejemplo ilustrativo con personas inventadas.</p>
            </div>
          </div>
        </div>
      </header>

      {/* ── Cifras de la promesa: números que cuentan + cinta de puestos ───── */}
      <section className="border-b border-border bg-surface px-4 pt-8 sm:px-6">
        <div className="mx-auto grid max-w-5xl grid-cols-2 gap-6 text-center sm:grid-cols-4">
          {[
            { pre: "Hasta ", n: RANGO.operativa.max, suf: "", t: "candidatos por pedido" },
            { pre: "", n: HORAS_PROMESA, suf: " h", t: "para recibir tu lista" },
            { pre: "", n: 100, suf: " %", t: "confirmados por un reclutador" },
            { pre: "", n: 15, suf: " días", t: "de reemplazos sin costo" },
          ].map((c) => (
            <div key={c.t}><p className="font-display text-3xl font-extrabold tracking-tight text-[#0a2f5c] md:text-4xl dark:text-white">{c.pre}<span data-count={c.n}>{c.n}</span>{c.suf}</p><p className="mt-1 text-sm text-muted-foreground">{c.t}</p></div>
          ))}
        </div>
        <div className="fx-marquee mx-auto mt-8 max-w-6xl border-t border-border py-4" aria-label="Puestos que cubrimos">
          <ul className="gap-3">
            {[...CINTA, ...CINTA].map((t, i) => (
              <li key={i} aria-hidden={i >= CINTA.length || undefined} className="inline-flex shrink-0 items-center gap-2 rounded-full bg-secondary/70 px-4 py-1.5 text-sm font-semibold"><UserCheck className="size-3.5 text-[#1d6ff2]" />{t}</li>
            ))}
          </ul>
        </div>
      </section>

      <main className="px-4 sm:px-6">
        <AsiDeFacil />

        {/* ── El equipo ───────────────────────────────────────────────────── */}
        <section id="equipo" className="mx-auto max-w-6xl scroll-mt-24 py-16">
          <div className="grid gap-10 lg:grid-cols-[.9fr_1.1fr] lg:items-center">
            <div className="fx-reveal fx-left">
              <p className="eyebrow">Un equipo trabajando para ti</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">No es un sistema que te reenvía CV. Es un equipo de reclutadores.</h2>
              <p className="mt-4 text-lg text-muted-foreground">Detrás de cada lista hay un equipo de Gestión Humana que conoce el mercado laboral dominicano, habla con cada candidato y responde por la calidad de lo que te entrega. Lo apoyan agentes virtuales especializados por sector, que hacen lo repetitivo para que las personas se dediquen a conversar y decidir.</p>
              <div className="mt-6 rounded-2xl border border-border bg-surface p-4">
                <p className="text-sm"><b>Tu reclutador asignado y el agente de tu sector</b> te acompañan desde el pedido hasta que cubres la plaza, por WhatsApp.</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {AGENTES.map((ag) => (
                    <li key={ag.id} className="inline-flex items-center gap-2 rounded-full border border-border bg-background py-1 pl-1 pr-3 text-xs">
                      <FotoAgente ag={ag} px={28} sinInsignia />
                      <span><b>{ag.nombre}</b> <span className="text-muted-foreground">· {ag.sector.split(",")[0]}</span></span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-[11px] text-muted-foreground">Agentes virtuales con supervisión humana. Las decisiones las toman personas.</p>
              </div>
            </div>
            <div className="fx-reveal fx-right grid gap-4 sm:grid-cols-2">
              {EQUIPO.map((e) => (
                <div key={e.t} className="fx-tilt rounded-3xl border border-border bg-surface p-5">
                  <span className="grid size-12 place-items-center rounded-2xl bg-[#1d6ff2]/10 text-[#1557c4]"><e.I className="size-6" /></span>
                  <p className="mt-4 text-lg font-extrabold leading-tight">{e.t}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{e.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Conoce a tus agentes: retrato, qué reclutan, qué miran y su estilo ── */}
        <section id="agentes" aria-labelledby="agentes-t" className="mx-auto max-w-6xl scroll-mt-24 pb-16">
          <p className="eyebrow fx-reveal">Conoce a tus agentes</p>
          <h2 id="agentes-t" className="fx-reveal mt-2 max-w-3xl text-3xl font-extrabold tracking-tight md:text-4xl">Un agente para cada sector. Cada uno sabe qué buscar.</h2>
          <p className="fx-reveal mt-2 max-w-2xl text-muted-foreground">Son agentes virtuales de Enlace: buscan en el Banco de Talento, escogen a quienes mejor encajan y preparan los mensajes. Tu reclutador revisa y decide.</p>
          <div data-fx-seen className="fx-cards mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {AGENTES.map((ag, i) => (
              <article key={ag.id} style={{ animationDelay: `${i * 90}ms` }} className="fx-flip fx-tilt relative flex flex-col overflow-hidden rounded-3xl border border-border bg-surface p-5">
                <span aria-hidden className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full opacity-25 blur-3xl" style={{ background: ag.de }} />
                <div className="relative flex flex-col items-center text-center">
                  <FotoAgente ag={ag} px={96} />
                  <p className="mt-3 text-xl font-extrabold">{ag.nombre}</p>
                  <p className="text-xs font-bold uppercase tracking-wide" style={{ color: ag.a }}>{ag.rol} · virtual</p>
                </div>
                <p className="relative mt-3 text-sm text-muted-foreground"><b className="text-foreground">Recluta:</b> {ag.especialidad}.</p>
                <p className="relative mt-3 text-xs font-bold uppercase tracking-wide text-muted-foreground">Lo que mira primero</p>
                <ul className="relative mt-1.5 space-y-1 text-sm">
                  {ag.mira.map((m) => <li key={m} className="flex items-start gap-1.5"><CheckCircle2 className="mt-0.5 size-4 shrink-0" style={{ color: ag.de }} />{m}</li>)}
                </ul>
                <p className="relative mt-auto pt-4 text-sm italic text-muted-foreground">«{ag.frase}»</p>
              </article>
            ))}
          </div>
        </section>

        {/* ── Cómo funciona: hora por hora ────────────────────────────────── */}
        <section id="como" className="mx-auto max-w-6xl scroll-mt-24 pb-16">
          <p className="eyebrow fx-reveal">Cómo funciona</p>
          <h2 className="fx-reveal mt-2 max-w-2xl text-3xl font-extrabold tracking-tight md:text-4xl">Sabes qué pasa con tu pedido en cada momento.</h2>
          <ol data-fx-seen className="fx-qlist relative mt-10 grid gap-5 md:grid-cols-5">
            <span className="absolute left-0 right-0 top-6 hidden h-0.5 bg-gradient-to-r from-[#1d6ff2] via-[#1d6ff2]/40 to-[#ffd84d] md:block" aria-hidden="true" />
            {LINEA.map((p, i) => (
              <li key={p.h} className="relative" style={{ "--i": i * 2 } as CSSProperties}>
                <span className="relative grid size-12 place-items-center rounded-2xl bg-[#0a2f5c] text-white shadow-lg ring-4 ring-background"><p.I className="size-5" /></span>
                <p className="mt-4 text-xs font-extrabold uppercase tracking-widest text-[#1557c4]">{p.h}</p>
                <p className="mt-1 text-lg font-extrabold leading-tight">{p.t}</p>
                <p className="mt-1.5 text-sm text-muted-foreground">{p.d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ── Qué trae cada candidato ─────────────────────────────────────── */}
        <section className="mx-auto max-w-6xl pb-16">
          <div className="grid gap-8 rounded-[2rem] border border-border bg-surface p-6 md:grid-cols-[1fr_1.2fr] md:p-10">
            <div className="fx-reveal">
              <p className="eyebrow">Qué recibes</p>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight">Cada candidato llega listo para entrevistar.</h2>
              <p className="mt-3 text-muted-foreground">Nada de llamar a gente que ya no busca o que aspira al doble de lo que pagas. Lo confirmamos antes de entregártelo.</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {FICHA.map((f, i) => <li key={f} style={{ "--fx-d": `${i * 70}ms` } as CSSProperties} className="fx-reveal fx-wipe flex items-center gap-2.5 rounded-2xl bg-secondary/60 px-4 py-3 text-sm font-semibold"><CheckCircle2 className="ent-ico size-5 shrink-0 text-success" />{f}</li>)}
            </ul>
          </div>
        </section>

        {/* ── Por qué es distinto ─────────────────────────────────────────── */}
        <section className="mx-auto max-w-6xl pb-16">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-3xl border border-border bg-surface p-6">
              <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">Publicar y esperar</p>
              <ul data-scrub="steps" className="fx-strike mt-4 space-y-3 text-[15px]" style={{ "--n": 4, "--tachado": "#ef4444" } as CSSProperties}>
                {["Te llegan decenas de CV y muchos no leyeron los requisitos.", "No sabes quién sigue disponible ni cuánto aspira a ganar.", "Pasas días llamando a gente que ya no busca.", "Nadie te dice por qué alguien encaja."].map((t, i) => (
                  <li key={t} className="flex gap-2.5" style={{ "--i": i } as CSSProperties}><X className="ept-x mt-0.5 size-5 shrink-0 text-destructive" /><span className="ent-viejo-caja"><span className="ent-viejo">{t}</span></span></li>
                ))}
              </ul>
            </div>
            <div className="fx-reveal fx-right rounded-3xl border-2 border-[#1d6ff2] bg-gradient-to-br from-[#f0f6ff] to-white p-6 shadow-[0_30px_60px_-35px_rgba(29,111,242,.6)] dark:from-[#0c2347] dark:to-surface">
              <p className="text-sm font-bold uppercase tracking-wide text-[#1557c4]">Talento Listo</p>
              <ul className="mt-4 space-y-3 text-[15px]">
                {["Recibes hasta 10 personas escogidas para tu puesto (o hasta 30 si es volumen).", "Un reclutador habló con cada una: le interesa y puede empezar.", "Ya sabes cuánto aspira a ganar antes de llamarla.", "Cada ficha trae el porqué encaja, con criterio de psicología organizacional."].map((t) => (
                  <li key={t} className="flex gap-2.5"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <PorSector onElegir={elegirSector} />

        {/* ── Precios ─────────────────────────────────────────────────────── */}
        <section id="precios" className="mx-auto max-w-6xl scroll-mt-24 pb-16">
          <p className="eyebrow">Precio claro, por candidato listo</p>
          <h2 data-scrub="steps" aria-label="Mientras más personas, menos pagas por cada una." className="fx-words mt-2 text-3xl font-extrabold tracking-tight md:text-5xl" style={{ "--n": titulo.length } as CSSProperties}>
            {titulo.map((w, i) => <span key={i} aria-hidden style={{ "--i": i } as CSSProperties}>{w} </span>)}
          </h2>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#ffd84d] px-4 py-1.5 text-sm font-extrabold text-[#071A33]"><Sparkles className="size-4" /> Tu primer pedido: {GRATIS_HASTA.operativa} candidatos operativos (o {GRATIS_HASTA.profesional} profesionales) gratis</p>
          <p className="mt-2 max-w-2xl text-muted-foreground">Mueve la barra, mira tu lista llenarse y el precio al instante. Tú decides cuántas personas necesitas, de {RANGO.operativa.min} a {RANGO.operativa.max}.</p>
          <div data-scrub className="fx-tilt3d bt-luz mt-8 rounded-[2.2rem]">
            <CalculadoraTalento conf={conf} setConf={setConf} onPedir={() => undefined} />
          </div>
          <div className="mt-5 grid gap-3 text-sm md:grid-cols-2">
            <p className="flex items-start gap-2 rounded-2xl bg-secondary/60 p-4"><RefreshCcw className="mt-0.5 size-4 shrink-0 text-primary" /> <span><b>Reemplazos por 15 días:</b> si alguien de tu lista ya no está disponible cuando lo llamas, lo reemplazamos sin costo.</span></p>
            <p className="flex items-start gap-2 rounded-2xl bg-secondary/60 p-4"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" /> <span><b>Garantía:</b> si ninguna persona te sirve, nos dices por qué y armamos una lista nueva, una vez.</span></p>
          </div>
        </section>

        <CostoVacante conf={conf} precioPedido={cotizar(conf).total} />

        {/* ── Compromisos ─────────────────────────────────────────────────── */}
        <section className="mx-auto max-w-6xl pb-16">
          <div className="relative grid gap-4 overflow-hidden rounded-3xl bg-[#071A33] p-6 text-white md:grid-cols-3 md:p-8">
            <span aria-hidden className="fx-blob pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-[#1d6ff2]/40 blur-[90px]" />
            {[
              { I: Lock, t: "Datos con permiso", d: "Cada persona aceptó estar en el banco y dijo que sí a tu oportunidad. Nada se comparte sin ese sí." },
              { I: BadgeCheck, t: "Solo empresas verificadas", d: "Revisamos el RNC antes de entregar candidatos. Así cuidamos a las personas y a tu marca." },
              { I: ShieldCheck, t: "El candidato nunca paga", d: "Ni por inscribirse, ni por ser recomendado, ni por conseguir el empleo." },
            ].map((c) => (
              <div key={c.t} className="fx-reveal relative flex gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-[#ffd84d]"><c.I className="size-5" /></span><div><p className="font-extrabold">{c.t}</p><p className="mt-1 text-sm text-white/75">{c.d}</p></div></div>
            ))}
          </div>
        </section>

        {/* ── Formulario ──────────────────────────────────────────────────── */}
        <section id="pedir" className="mx-auto max-w-3xl scroll-mt-24 pb-16">
          <div className="fx-reveal rounded-[2rem] border border-border bg-surface p-5 shadow-[0_30px_80px_-45px_rgba(7,26,51,.5)] sm:p-8">
            <FormPedido origen={o ?? "pagina"} puestoInicial={puesto ?? ""} conf={conf} setConf={setConf} preset={preset} />
          </div>
        </section>

        {/* ── Preguntas ───────────────────────────────────────────────────── */}
        <section className="mx-auto max-w-3xl pb-20">
          <h2 className="text-2xl font-extrabold tracking-tight">Preguntas frecuentes</h2>
          <ul data-fx-seen className="fx-qlist mt-5 space-y-2.5">
            {PREGUNTAS.map((p, i) => (
              <li key={p.q} style={{ "--i": i } as CSSProperties}><details className="group rounded-2xl border border-border bg-surface p-5 transition open:border-[#1d6ff2] open:shadow-[0_18px_40px_-28px_rgba(29,111,242,.7)]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">{p.q}<ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180" /></summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{p.a}</p>
              </details></li>
            ))}
          </ul>
        </section>

        {/* ── Cierre: zoom que se abre ────────────────────────────────────── */}
        <section className="mx-auto max-w-6xl pb-20">
          <div data-scrub className="fx-zoom relative grid items-center gap-6 overflow-hidden bg-gradient-to-br from-[#071a3d] via-[#0a2f5c] to-[#1557c4] p-8 text-white sm:p-12 md:grid-cols-[1fr_auto]">
            <span aria-hidden className="fx-blob pointer-events-none absolute -left-16 -top-16 size-72 rounded-full bg-[#ffd84d]/20 blur-[90px]" />
            <div className="fx-zoom-text relative">
              <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#ffd84d]">Enero 2027 · Talento Listo</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">Tu próxima contratación empieza con una lista que ya dijo que sí.</h2>
              <p className="mt-3 max-w-xl text-white/80">Pídela hoy, recíbela en {HORAS_PROMESA} horas y entrevista sin perseguir a nadie. Tu primer pedido trae {GRATIS_HASTA.operativa} candidatos gratis.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href="#precios" className="fx-btn btn-aplicar inline-flex h-12 items-center gap-2 rounded-2xl px-6 text-base">Arma tu pedido <ArrowRight className="size-4" /></a>
                <a href="#pedir" className="fx-btn inline-flex h-12 items-center rounded-2xl border border-white/30 px-5 font-semibold hover:bg-white/10">Ir al formulario</a>
              </div>
            </div>
            <div aria-hidden className="fx-zoom-art relative mx-auto grid size-40 place-items-center rounded-[2.5rem] bg-white/10 md:size-52">
              <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: 9 }, (_, i) => <span key={i} className={`grid size-10 place-items-center rounded-full md:size-12 ${i < 5 ? "bg-[#ffd84d] text-[#071A33]" : "bg-white text-[#0a2f5c]"}`}><UserCheck className="size-5" /></span>)}
              </div>
            </div>
          </div>
          <p className="mt-6 text-center text-sm text-muted-foreground">¿Buscas empleo? <Link to="/banco-de-talento" search={{ o: "talento-listo" }} className="font-bold text-primary hover:underline">Entra al Banco de Talento</Link> y deja que las empresas te encuentren.</p>
        </section>
      </main>
      <Footer />
    </div>
  );
}

const campo = "mt-1 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary";
const BORRADOR = "enlace-tl-borrador";
const rotulo = "text-sm font-semibold";
const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm font-semibold transition ${on ? "border-[#1d6ff2] bg-[#1d6ff2] text-white" : "border-border hover:border-[#1d6ff2]"}`;

function FormPedido({ origen, puestoInicial, conf, setConf, preset }: { origen: string; puestoInicial: string; conf: Configuracion; setConf: (c: Configuracion) => void; preset: { puesto: string; area: string; k: number } | null }) {
  const [f, setF] = useState<PedidoTerna>({ ...pedidoVacio, puesto: puestoInicial });
  const [acepta, setAcepta] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [token, setToken] = useState("");
  const [cuenta, setCuenta] = useState<{ sesion: boolean; admin: boolean; empresa: EmpresaTL | null } | null>(null);
  // Solo empresas reales piden: con su cuenta de empresa. Si ya entró, sus datos llegan puestos.
  useEffect(() => {
    try {
      const b = JSON.parse(localStorage.getItem(BORRADOR) ?? "null") as { f: PedidoTerna; conf: Configuracion } | null;
      if (b) { setF((x) => ({ ...x, ...b.f })); setConf(b.conf); localStorage.removeItem(BORRADOR); }
    } catch { /* nada */ }
    void miEmpresaTL().then((c) => {
      setCuenta(c);
      const e = c.empresa;
      if (!e && c.admin) setF((x) => ({ ...x, empresa: x.empresa || "Enlace Laboral (prueba del equipo)" }));
      if (e) setF((x) => ({ ...x, empresa: e.nombre, rnc: x.rnc || e.rnc || "", contacto: x.contacto || e.contacto_nombre || "", correo: x.correo || e.contacto_email || "", whatsapp: x.whatsapp || e.contacto_telefono || "", provincia: x.provincia || e.provincia || "" }));
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const puedePedir = !!cuenta && (!!cuenta.empresa || cuenta.admin);
  const irACuenta = (destino: string) => {
    try {
      localStorage.setItem(BORRADOR, JSON.stringify({ f, conf }));
      localStorage.setItem(VOLVER_TL, `${window.location.pathname}${window.location.search}#pedir`);
    } catch { /* nada */ }
    window.location.href = destino;
  };
  const set = <K extends keyof PedidoTerna>(k: K, v: PedidoTerna[K]) => setF((x) => ({ ...x, [k]: v }));
  // El sector que tocó arriba deja el puesto y el área escritos (solo si no los ha llenado).
  useEffect(() => { if (preset) setF((x) => ({ ...x, puesto: x.puesto.trim() ? x.puesto : preset.puesto, area: x.area || preset.area })); }, [preset]);
  const cambiarTipo = (t: PedidoTerna["tipo"]) => setConf({ ...conf, tipo: t, cantidad: t === "profesional" ? 5 : 10 });
  const q = cotizar(conf);
  const r = RANGO[conf.tipo];
  const pct = ((conf.cantidad - r.min) / (r.max - r.min)) * 100;

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.puesto.trim().length < 2) return void toast.error("Escribe el puesto que necesitas cubrir.");
    if (!f.area) return void toast.error("Elige el área del puesto.");
    if (!f.provincia) return void toast.error("Elige dónde es el trabajo.");
    if (f.contacto.trim().length < 2) return void toast.error("Escribe tu nombre.");
    if (!f.whatsapp.trim() && !f.correo.trim()) return void toast.error("Déjanos un WhatsApp o un correo para que tu reclutador te contacte.");
    if (f.whatsapp.trim() && f.whatsapp.replace(/\D/g, "").length < 10) return void toast.error("Revisa el WhatsApp: 10 dígitos, ej. 809 555 1234.");
    if (f.correo.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.correo.trim())) return void toast.error("Revisa el correo.");
    if (!puedePedir) return void toast.error("Para pedir candidatos entra con tu cuenta de empresa.");
    if (!acepta) return void toast.error("Marca la casilla de uso de datos para continuar.");
    setEnviando(true);
    const r = await solicitarTerna({ ...f, tipo: conf.tipo, cantidad: conf.cantidad, extras: q.extras.map((e) => e.id), frecuencia: conf.frecuencia, total: q.total }, origen);
    setEnviando(false);
    if (!r.ok) return void toast.error(r.error);
    setToken(r.token);
    try { localStorage.setItem("enlace-terna-ultima", r.token); } catch { /* nada */ }
    document.getElementById("pedir")?.scrollIntoView({ behavior: "smooth" });
  };

  if (token) {
    const enlace = enlaceTerna(token);
    return (
      <div className="text-center">
        <span className="tl-si mx-auto grid size-16 place-items-center rounded-full bg-[#dcfce7] text-[#166534]"><CheckCircle2 className="size-9" /></span>
        <h2 className="mt-4 text-2xl font-extrabold">¡Recibido! Tu reclutador ya está en eso.</h2>
        <p className="mx-auto mt-2 max-w-md text-muted-foreground">En las próximas 24 horas te escribimos para afinar los detalles de <b className="text-foreground">{f.puesto}</b>, y en {q.horas} horas tienes tus {conf.cantidad} candidatos listos. Sigue el avance en tu enlace privado:</p>
        <div className="mx-auto mt-5 flex max-w-md items-center gap-2 rounded-2xl border border-border bg-background p-2 pl-4 text-left">
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{enlace.replace("https://", "")}</span>
          <button type="button" onClick={() => { void navigator.clipboard?.writeText(enlace); toast.success("Enlace copiado."); }} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-secondary px-3 text-sm font-bold"><Copy className="size-4" /> Copiar</button>
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link to="/terna/$token" params={{ token }} className="btn-aplicar inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm">Ver el avance <ArrowRight className="size-4" /></Link>
          <a href={`https://wa.me/?text=${encodeURIComponent(`Mi pedido de Talento Listo (Enlace Laboral): ${enlace}`)}`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold hover:border-primary"><MessageCircle className="size-4" /> Guardarlo en mi WhatsApp</a>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void enviar(e)} noValidate>
      <p className="eyebrow">Pide tus candidatos</p>
      <h2 className="mt-1 text-2xl font-extrabold tracking-tight md:text-3xl">¿A quién necesitas?</h2>
      <p className="mt-1 text-sm text-muted-foreground">Mientras más claro el pedido, mejor la selección. Tu reclutador te escribe en 24 horas para afinarlo.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div><p className={rotulo}>Tipo de puesto</p><div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className={chip(conf.tipo === "operativa")} onClick={() => cambiarTipo("operativa")}>Operativo o de servicio</button>
          <button type="button" className={chip(conf.tipo === "profesional")} onClick={() => cambiarTipo("profesional")}>Técnico o profesional</button>
        </div></div>
        <div>
          <p className={`${rotulo} flex items-baseline justify-between`}>¿Cuántos candidatos listos? <span className="font-display text-2xl font-extrabold text-[#1d6ff2]">{conf.cantidad}</span></p>
          <input type="range" min={r.min} max={r.max} value={conf.cantidad} onChange={(e) => setConf({ ...conf, cantidad: Number(e.target.value) })}
            aria-label="Cantidad de candidatos" className="tl-rango mt-3 w-full" style={fondoRango(pct)} />
          <div className="mt-1 flex justify-between text-[11px] font-bold text-muted-foreground"><span>{r.min}</span><span>{r.max}</span></div>
        </div>
      </div>
      <div className="mt-3 rounded-2xl bg-secondary/60 px-4 py-3 text-sm">
        <p className="flex flex-wrap items-center gap-x-2"><Banknote className="size-4 text-primary" /> <b>Tu pedido: {rd(q.total)}{conf.frecuencia === "mensual" ? " al mes" : ""}</b> <span className="text-muted-foreground">más ITBIS · primer pedido: {rd(q.primerPedido)} · lista en {q.horas} h</span> <a href="#precios" className="ml-auto text-xs font-bold text-primary hover:underline">Cambiar</a></p>
        {(q.extras.length > 0 || conf.frecuencia === "mensual") && (
          <p className="mt-2 flex flex-wrap gap-1.5">
            {conf.frecuencia === "mensual" && <span className="rounded-full bg-[#dcfce7] px-2.5 py-0.5 text-xs font-bold text-[#166534]">Cada mes · −{DESCUENTO_MENSUAL} %</span>}
            {q.extras.map((e) => <span key={e.id} className="rounded-full bg-background px-2.5 py-0.5 text-xs font-bold">{e.nombre}</span>)}
          </p>
        )}
      </div>

      <fieldset className="mt-6 grid gap-4 sm:grid-cols-2">
        <legend className="sr-only">El puesto</legend>
        <label className="sm:col-span-2"><span className={rotulo}>Puesto *</span><input className={campo} value={f.puesto} onChange={(e) => set("puesto", e.target.value)} placeholder="Ej.: Cajera, Ayudante de almacén, Agente de call center" maxLength={120} /></label>
        <label><span className={rotulo}>Área *</span><select className={campo} value={f.area} onChange={(e) => set("area", e.target.value)}><option value="">Elige…</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
        <label><span className={rotulo}>¿Dónde es el trabajo? *</span><select className={campo} value={f.provincia} onChange={(e) => set("provincia", e.target.value)}><option value="">Elige…</option>{provincias.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label><span className={rotulo}>Nivel</span><select className={campo} value={f.nivel} onChange={(e) => set("nivel", e.target.value)}><option value="">Sin indicar</option>{NIVELES_INFO.map((n) => <option key={n.nivel}>{n.nivel}</option>)}</select></label>
        <label><span className={rotulo}>Salario</span><input className={campo} value={f.salario} onChange={(e) => set("salario", e.target.value)} placeholder="Ej.: RD$25,000 + incentivos" maxLength={80} /></label>
        <label><span className={rotulo}>Modalidad</span><select className={campo} value={f.modalidad} onChange={(e) => set("modalidad", e.target.value)}><option value="">Sin indicar</option>{["Presencial", "Híbrido", "Remoto"].map((m) => <option key={m}>{m}</option>)}</select></label>
        <label><span className={rotulo}>Horario</span><input className={campo} value={f.horario} onChange={(e) => set("horario", e.target.value)} placeholder="Ej.: Lunes a sábado, turnos rotativos" maxLength={120} /></label>
        <label className="sm:col-span-2"><span className={rotulo}>Lo que no puede faltar</span><textarea className={`${campo} min-h-24`} value={f.requisitos} onChange={(e) => set("requisitos", e.target.value)} placeholder="Ej.: bachiller, experiencia en caja, disponibilidad fines de semana" maxLength={800} /></label>
      </fieldset>

      {!cuenta ? (
        <p className="mt-7 flex items-center gap-2 border-t border-border pt-6 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Revisando tu cuenta de empresa…</p>
      ) : !puedePedir ? (
        <div className="mt-7 rounded-3xl border-2 border-[#1d6ff2] bg-gradient-to-br from-[#f0f6ff] to-white p-5 dark:from-[#0c2347] dark:to-surface">
          <p className="flex items-center gap-2 text-lg font-extrabold"><BadgeCheck className="size-5 text-[#1d6ff2]" /> Último paso: tu cuenta de empresa</p>
          <p className="mt-1 text-sm text-muted-foreground">Talento Listo es solo para empresas reales. Con tu cuenta (gratis) verificamos tu RNC, tus candidatos llegan protegidos y sigues tus pedidos desde tu panel. Guardamos lo que llenaste: al entrar, vuelves aquí con todo listo.</p>
          {cuenta.sesion && !cuenta.empresa ? (
            <button type="button" onClick={() => irACuenta("/panel")} className="fx-btn btn-aplicar mt-4 inline-flex h-12 items-center gap-2 rounded-2xl px-5">Completar los datos de mi empresa <ArrowRight className="size-4" /></button>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={() => irACuenta("/auth?modo=registro")} className="fx-btn btn-aplicar inline-flex h-12 items-center gap-2 rounded-2xl px-5">Crear cuenta de empresa gratis <ArrowRight className="size-4" /></button>
              <button type="button" onClick={() => irACuenta("/auth")} className="inline-flex h-12 items-center rounded-2xl border border-border bg-background px-5 font-semibold hover:border-[#1d6ff2]">Ya tengo cuenta</button>
            </div>
          )}
        </div>
      ) : (
      <fieldset className="mt-7 grid gap-4 border-t border-border pt-6 sm:grid-cols-2">
        <legend className="sr-only">La empresa</legend>
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-secondary/60 px-4 py-3 text-sm sm:col-span-2">
          <Building2 className="size-4 text-[#1d6ff2]" /> Pedido a nombre de <b>{cuenta.empresa?.nombre ?? "Enlace Laboral (prueba del equipo)"}</b>
          {cuenta.empresa ? (cuenta.empresa.verificada
            ? <span className="inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2 py-0.5 text-xs font-bold text-[#166534]"><BadgeCheck className="size-3.5" /> Empresa verificada</span>
            : <span className="rounded-full bg-[#fef3c7] px-2 py-0.5 text-xs font-bold text-[#92400e]">RNC en revisión: lo verificamos antes de entregarte candidatos</span>)
            : <span className="rounded-full bg-[#ede9fe] px-2 py-0.5 text-xs font-bold text-[#5b21b6]">Modo equipo</span>}
        </div>
        {cuenta.empresa && !cuenta.empresa.rnc && <label className="sm:col-span-2"><span className={rotulo}>RNC de la empresa</span><input className={campo} value={f.rnc} onChange={(e) => set("rnc", e.target.value)} inputMode="numeric" placeholder="Lo necesitamos para verificarla" maxLength={20} /></label>}
        <label><span className={rotulo}>Tu nombre *</span><input className={campo} value={f.contacto} onChange={(e) => set("contacto", e.target.value)} autoComplete="name" maxLength={120} /></label>
        <label><span className={rotulo}>WhatsApp</span><input className={campo} value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} inputMode="tel" autoComplete="tel" placeholder="809 555 1234" /></label>
        <label className="sm:col-span-2"><span className={rotulo}>Correo</span><input className={campo} type="email" value={f.correo} onChange={(e) => set("correo", e.target.value)} autoComplete="email" placeholder="seleccion@empresa.com" /></label>
        <label className="flex items-start gap-3 text-sm sm:col-span-2"><input type="checkbox" className="mt-1 size-4 accent-[#1d6ff2]" checked={f.confidencial} onChange={(e) => set("confidencial", e.target.checked)} /><span><b>Confidencial:</b> a los candidatos no les decimos el nombre de la empresa, solo el sector y las condiciones.</span></label>
      </fieldset>

      )}

      <label className="mt-5 flex items-start gap-3 rounded-2xl bg-secondary/60 p-4 text-sm">
        <input type="checkbox" className="mt-1 size-4 accent-[#1d6ff2]" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
        <span>Autorizo a Enlace Laboral a usar estos datos para preparar mi pedido y contactarme. Me comprometo a usar los datos de los candidatos solo para este proceso de selección, sin compartirlos con terceros (Ley 172-13). <Link to="/privacidad" className="font-semibold text-primary hover:underline">Privacidad</Link></span>
      </label>

      <button type="submit" disabled={enviando || !puedePedir} className="btn-aplicar mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-base disabled:opacity-70">
        {enviando ? <Loader2 className="size-5 animate-spin" /> : <UserCheck className="size-5" />} Pedir {conf.cantidad} candidatos listos
      </button>
      <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground"><Clock3 className="size-3.5" /> Tu reclutador te escribe en 24 horas · lista en {q.horas} horas · sin tarjeta</p>
    </form>
  );
}

/** Mientras Talento Listo está apagado (se lanza en enero 2027): la página no se ofrece al público. */
function MuyPronto() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="hero-dark px-4 py-24 text-center sm:px-6">
        <div className="relative mx-auto max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#071A33]"><Sparkles className="size-3.5" /> Muy pronto</p>
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight md:text-4xl">Estamos preparando algo para las empresas</h1>
          <p className="mt-3 text-white/80">Mientras tanto, publica tus vacantes gratis y recibe las aplicaciones en tu correo o en tu panel.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/empresas" className="btn-aplicar inline-flex h-12 items-center gap-2 rounded-2xl px-6">Publicar una vacante <ArrowRight className="size-4" /></Link>
            <Link to="/banco-de-talento" className="inline-flex h-12 items-center rounded-2xl border border-white/30 px-5 font-semibold text-white hover:bg-white/10">Buscas empleo</Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

