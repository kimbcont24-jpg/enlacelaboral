import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, BellRing, Briefcase, Clock, Coffee, FileText, Globe2, Home, Languages, Laptop, Mail, MapPin, Mic, PhoneOff, RotateCcw, ShieldAlert, ShieldCheck, UserPlus, Video, Wifi, X } from "lucide-react";

import { AlertaSector } from "@/components/site/AlertaSector";
import { DirectorioSector } from "@/components/site/DirectorioSector";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { LogoRemoto, SelloRemoto, SimboloRemoto } from "@/components/site/MarcaRemoto";
import { esBilingue } from "@/lib/bilingue";
import { slug } from "@/lib/empleos";
import { iniciarFx } from "@/lib/fx-pagina";
import { imagenLanding, metaImagen } from "@/lib/og-meta";
import { BANDERAS, CIUDADES, esDeAfuera, esRemotoOHibrido, tipoRemoto, type TipoRemoto } from "@/lib/remoto";
import { CORREO_EMPRESAS, CORREO_INFO, fetchPublicadas, hace, SITIO, type Vacante } from "@/lib/vacantes";

type Busqueda = { tipo?: TipoRemoto; area?: string; ingles?: boolean; afuera?: boolean; empresa?: string };
const str = (v: unknown, max = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
type Css = CSSProperties & Record<`--${string}`, string | number>;
type Fila = Vacante & { tipoR: TipoRemoto; ingles: boolean; afuera: boolean };

const POR_PAGINA = 24;
const TITULO = "Empleos remotos y desde casa en República Dominicana: vacantes reales, sin estafas | Enlace Remoto";
const DESC = "Vacantes para trabajar desde casa o en modalidad híbrida en República Dominicana, de empresas locales y de afuera. Aprende a detectar estafas y aplica gratis.";
const STICKER = "border-2 border-[#1f120a] shadow-[5px_5px_0_#1f120a]";
const RUEDA = ["desde tu casa.", "desde Santiago.", "desde San Pedro.", "desde Higüey.", "desde Barahona.", "desde tu casa."];
const PALABRAS = "Tu oficina queda donde tú estás.".split(" ");
const fmt = (n: number) => n.toLocaleString("en-US");

export const Route = createFileRoute("/remoto")({
  validateSearch: (s: Record<string, unknown>): Busqueda => {
    const t = str(s["tipo"], 10);
    return { tipo: t === "remoto" || t === "hibrido" ? t : undefined, area: str(s["area"], 60), ingles: s["ingles"] === true || s["ingles"] === "true" ? true : undefined, afuera: s["afuera"] === true || s["afuera"] === "true" ? true : undefined, empresa: str(s["empresa"], 100) };
  },
  loader: async () => {
    const todas = await fetchPublicadas().catch(() => [] as Vacante[]);
    const filas: Fila[] = todas.filter(esRemotoOHibrido).map((v) => ({ ...v, tipoR: tipoRemoto(v), ingles: esBilingue(v), afuera: esDeAfuera(v) }));
    return { filas };
  },
  head: () => ({
    meta: [
      { title: TITULO }, { name: "description", content: DESC },
      { property: "og:title", content: "Enlace Remoto · Empleos desde casa en RD" }, { property: "og:description", content: DESC },
      ...metaImagen(imagenLanding("remoto"), "Empleos remotos y desde casa en República Dominicana"),
    ],
    links: [{ rel: "canonical", href: `${SITIO}/remoto` }],
  }),
  component: Remoto,
});

/** Hora de una zona, solo en el navegador (en el servidor se muestra «--:--» para que no choque al conectar). */
function useAhora() {
  const [ahora, setAhora] = useState<Date | null>(null);
  useEffect(() => { setAhora(new Date()); const t = window.setInterval(() => setAhora(new Date()), 30_000); return () => window.clearInterval(t); }, []);
  return ahora;
}
const horaEn = (d: Date | null, zona: string) => (d ? d.toLocaleTimeString("es-DO", { hour: "numeric", minute: "2-digit", timeZone: zona }) : "--:--");
/** Diferencia en horas con RD (UTC-4 fijo). */
function difConRD(d: Date | null, zona: string): number | null {
  if (!d) return null;
  const parte = (z: string) => { const p = new Intl.DateTimeFormat("en-US", { timeZone: z, hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(d); const g = (t: string) => Number(p.find((x) => x.type === t)?.value); return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute")); };
  return Math.round((parte(zona) - parte("America/Santo_Domingo")) / 3_600_000);
}

function Remoto() {
  const { filas } = Route.useLoaderData();
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/remoto" });
  const raiz = useRef<HTMLDivElement>(null);
  const [visibles, setVisibles] = useState(POR_PAGINA);
  const [volteadas, setVolteadas] = useState<Set<number>>(new Set());
  const ahora = useAhora();
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  useEffect(() => setVisibles(POR_PAGINA), [s.tipo, s.area, s.ingles, s.afuera, s.empresa]);

  const voltear = (i: number) => setVolteadas((v) => { const n = new Set(v); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  const filtrar = (cambio: Busqueda) => void navigate({ search: (p) => ({ ...p, ...cambio }), replace: true, resetScroll: false });
  const irA = (cambio: Busqueda) => { filtrar({ tipo: undefined, area: undefined, ingles: undefined, afuera: undefined, empresa: undefined, ...cambio }); document.getElementById("vacantes")?.scrollIntoView({ behavior: "smooth" }); };

  const lista = useMemo(() => filas.filter((v) => (!s.tipo || v.tipoR === s.tipo) && (!s.area || v.area === s.area) && (!s.ingles || v.ingles) && (!s.afuera || v.afuera) && (!s.empresa || v.empresa === s.empresa)).sort((a, b) => b.creado.localeCompare(a.creado)), [filas, s.tipo, s.area, s.ingles, s.afuera, s.empresa]);
  const nRemoto = filas.filter((v) => v.tipoR === "remoto").length;
  const nHibrido = filas.length - nRemoto;
  const nIngles = filas.filter((v) => v.ingles).length;
  const nAfuera = filas.filter((v) => v.afuera).length;
  const areas = useMemo(() => { const m = new Map<string, number>(); filas.forEach((v) => v.area && m.set(v.area, (m.get(v.area) ?? 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1]); }, [filas]);
  const maxArea = areas[0]?.[1] ?? 1;
  const directorio = useMemo(() => {
    const m = new Map<string, { nombre: string; n: number; polo: string; aliado: boolean }>();
    filas.forEach((v) => {
      if (!v.empresa || v.confidencial || /no indicada|confidencial/i.test(v.empresa)) return;
      const e = m.get(v.empresa) ?? { nombre: v.empresa, n: 0, polo: v.tipoR, aliado: false };
      e.n++; if (v.fuente === "Publicada por la empresa") e.aliado = true; m.set(v.empresa, e);
    });
    return [...m.values()];
  }, [filas]);
  const vitrina = useMemo(() => [...directorio].sort((a, b) => Number(b.aliado) - Number(a.aliado) || b.n - a.n).slice(0, 8), [directorio]);
  const nEmpresas = directorio.length;
  const hayFiltro = !!(s.tipo || s.area || s.ingles || s.afuera || s.empresa);

  return (
    <div ref={raiz} className="min-h-screen bg-[#1f120a] text-foreground">
      <Header />

      {/* ---------- Portada: videollamada de entrevista (calcomanía) + palabra que rueda por provincias ---------- */}
      <section data-fx-stack-first data-fx-depth className="relative overflow-hidden bg-[radial-gradient(90%_80%_at_80%_15%,#5a3214_0%,#1f120a_62%)] text-white">
        <div aria-hidden="true" className="re-luz pointer-events-none absolute -right-24 -top-24 size-[34rem] rounded-full bg-[#ffb547]/20 blur-[110px]" />
        <div aria-hidden="true" className="re-puntos pointer-events-none absolute inset-0" />

        <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-6 md:pt-14">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:items-center">
            <div className="min-w-0">
              <div className="fx-up flex flex-wrap items-center gap-x-4 gap-y-3">
                <LogoRemoto />
                <span className="-rotate-3 rounded-full border-2 border-[#1f120a] bg-[#ff6b8b] px-3 py-1 text-xs font-extrabold uppercase tracking-widest text-white shadow-[3px_3px_0_#ffb547]">Gratis · sin estafas</span>
              </div>
              <h1 aria-label="Trabaja desde tu casa, desde cualquier provincia." className="fx-up mt-5 text-balance text-[2.6rem] font-extrabold leading-[1.05] tracking-tight [animation-delay:.1s] sm:text-6xl lg:text-[4.1rem]">
                <span aria-hidden="true">Trabaja</span>
                <span aria-hidden="true" className="block h-[1.12em] overflow-hidden">
                  <span className="tur-rueda flex flex-col whitespace-nowrap text-[#ffb547] [text-shadow:0_0_30px_rgba(255,181,71,.35)]">{RUEDA.map((w, i) => <span key={i} className="flex h-[1.12em] items-center"><span className="leading-none">{w}</span></span>)}</span>
                </span>
              </h1>
              <p className="fx-up mt-6 max-w-xl text-lg leading-relaxed text-white/80 [animation-delay:.22s]">Vacantes reales para trabajar desde casa o en modalidad híbrida, de empresas de aquí y de afuera. Sin pagar nada, sin mudarte a la capital y con las señales para no caer en estafas.</p>
              <div className="fx-up mt-7 flex flex-wrap gap-3 [animation-delay:.34s]">
                <a href="#vacantes" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl border-2 border-[#1f120a] bg-[#ffb547] px-6 font-extrabold text-[#1f120a] shadow-[5px_5px_0_#ff6b8b]">Ver {filas.length} vacantes <ArrowRight className="size-4" aria-hidden="true" /></a>
                <a href="#estafas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/5 px-5 font-bold text-white ring-1 ring-white/20 hover:bg-white/10"><ShieldAlert className="size-4" aria-hidden="true" /> ¿Cómo evito estafas?</a>
                <a href="#alertas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/5 px-5 font-bold text-white ring-1 ring-white/20 hover:bg-white/10"><BellRing className="size-4" aria-hidden="true" /> Activar alertas</a>
              </div>
            </div>

            {/* Videollamada de entrevista */}
            <div className="fx-depth-front relative mx-auto w-full max-w-lg" aria-hidden="true">
              <div className={`overflow-hidden rounded-3xl bg-[#fff3e0] text-[#1f120a] ${STICKER} shadow-[8px_8px_0_#ffb547]`}>
                <div className="flex items-center gap-2 border-b-2 border-[#1f120a] px-4 py-2.5 text-xs font-bold">
                  <span className="re-vivo size-2.5 rounded-full bg-[#ff3b5c]" /> Entrevista · Enlace Remoto
                  <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-[#1f120a] px-2 py-0.5 text-[11px] text-[#ffb547]"><Wifi className="size-3" /> estable</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 p-3">
                  {[
                    { ini: "Tú", c: "#ffb547", t: "Desde Santiago", habla: true },
                    { ini: "RH", c: "#8fd3ff", t: "Reclutadora" },
                    { ini: "JL", c: "#7ee2b8", t: "Líder del equipo" },
                    { ini: "EN", c: "#ff6b8b", t: "Empresa en EE. UU." },
                  ].map((p, i) => (
                    <div key={p.ini} className={`re-tile relative grid aspect-[4/3] place-items-center rounded-2xl border-2 border-[#1f120a] bg-[#2d1b10] ${p.habla ? "re-habla" : ""}`} style={{ animationDelay: `${.5 + i * .18}s` }}>
                      <span className="grid size-14 place-items-center rounded-full border-2 border-[#1f120a] text-lg font-black" style={{ background: p.c }}>{p.ini}</span>
                      <span className="absolute bottom-1.5 left-2 rounded-md bg-black/50 px-1.5 py-0.5 text-[10px] font-semibold text-white">{p.t}</span>
                      {p.habla && <span className="absolute right-2 top-2 flex items-end gap-0.5"><i className="re-onda h-2 w-1 rounded bg-[#7ee2b8]" /><i className="re-onda h-3 w-1 rounded bg-[#7ee2b8] [animation-delay:.15s]" /><i className="re-onda h-2 w-1 rounded bg-[#7ee2b8] [animation-delay:.3s]" /></span>}
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-center gap-3 border-t-2 border-[#1f120a] px-4 py-3">
                  <span className="grid size-10 place-items-center rounded-full border-2 border-[#1f120a] bg-white"><Mic className="size-4" /></span>
                  <span className="grid size-10 place-items-center rounded-full border-2 border-[#1f120a] bg-white"><Video className="size-4" /></span>
                  <span className="grid size-10 place-items-center rounded-full border-2 border-[#1f120a] bg-[#ff3b5c] text-white"><PhoneOff className="size-4" /></span>
                </div>
              </div>
              <span className="fx-pop absolute -left-6 -top-6 -rotate-12 rounded-xl border-2 border-[#1f120a] bg-[#7ee2b8] px-3 py-1.5 text-sm font-black text-[#1f120a] shadow-[3px_3px_0_#1f120a]" style={{ animationDelay: ".9s, 2s" }}><Coffee className="mr-1 inline size-4" />Desde casa</span>
              <span className="fx-pop absolute -bottom-5 -right-3 rotate-6 rounded-xl border-2 border-[#1f120a] bg-[#ff6b8b] px-3 py-1.5 text-sm font-black text-white shadow-[3px_3px_0_#1f120a]" style={{ animationDelay: "1.1s, 2.6s" }}>0 pesos para aplicar</span>
              <span className="fx-pop absolute -right-6 top-14 rotate-3 rounded-xl border-2 border-[#1f120a] bg-[#8fd3ff] px-3 py-1.5 text-sm font-black text-[#1f120a] shadow-[3px_3px_0_#1f120a]" style={{ animationDelay: "1.3s, 3s" }}><Globe2 className="mr-1 inline size-4" />EE. UU. · RD</span>
            </div>
          </div>

          <dl className="mt-14 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { n: nRemoto, t: "vacantes 100 % desde casa abiertas hoy", f: "Enlace Laboral, al momento" },
              { n: nHibrido, t: "vacantes híbridas (unos días en casa, otros en la oficina)", f: "Enlace Laboral, al momento" },
              { n: nEmpresas, t: "empresas buscando talento remoto", f: "Enlace Laboral, al momento" },
              { n: 0, t: "pesos para aplicar. Si alguien te cobra, es estafa", f: "Siempre gratis", pre: "RD$" },
            ].map((x, i) => (
              <div key={x.t} className="fx-pop rounded-2xl border border-[#ffb547]/25 bg-[#2d1b10]/80 p-4 backdrop-blur-md md:p-5" style={{ animationDelay: `${.55 + i * .12}s, ${1.4 + i * .5}s` }}>
                <dt className="sr-only">{x.t}</dt>
                <dd className="text-2xl font-extrabold tabular-nums text-[#ffb547] md:text-3xl">{x.pre}<span data-count={x.n}>{fmt(x.n)}</span></dd>
                <dd className="mt-1 text-xs font-semibold leading-snug text-white/75 md:text-sm">{x.t}</dd>
                <dd className="mt-2 text-[11px] text-white/45">{x.f}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Todo lo demás se monta sobre la portada ---------- */}
      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-[#fff8ef]">
        <div className="fx-marquee rounded-t-[40px] bg-[#ffb547] py-4 text-[#1f120a]" aria-label="Lo que significa trabajar remoto">
          <ul>
            {[...Array(2)].flatMap((_, k) => ["Sin tapones", "Desde cualquier provincia", "Empresas de EE. UU.", "Híbrido", "Tu horario", "Con café de la casa", "Videollamadas", "Sin pasaje"].map((t, i) => (
              <li key={`${k}-${i}`} aria-hidden={k > 0 || undefined} className="flex shrink-0 items-center px-2">
                <span className={`rounded-full border-2 border-[#1f120a] px-4 py-1 text-base font-extrabold md:text-lg ${i % 3 === 0 ? "bg-[#fff3e0]" : i % 3 === 1 ? "bg-[#1f120a] text-[#ffb547]" : "bg-[#ff6b8b] text-white"} ${i % 2 ? "rotate-2" : "-rotate-2"}`}>{t}</span>
              </li>
            )))}
          </ul>
        </div>

        <main className="mx-auto max-w-6xl space-y-24 px-5 py-16 text-[#1f120a] sm:px-6 md:space-y-28 md:py-20">
          {/* ---------- Reloj de husos horarios: tarjetas que se voltean al entrar ---------- */}
          <section aria-labelledby="hora-t">
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#d9480f]">¿A qué hora trabajarías?</p>
            <h2 id="hora-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Si la empresa está afuera, su reloj manda</h2>
            <p className="fx-reveal mt-3 max-w-2xl text-lg text-[#5b4636]">RD no cambia de hora en todo el año. Mira qué hora es ahora mismo donde están muchas empresas que contratan remoto, para saber si el horario te cuadra antes de aplicar.</p>
            <ul data-fx-seen className="fx-cards mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <li className="fx-flip">
                <div className={`flex h-full flex-col rounded-3xl bg-[#1f120a] p-5 text-white ${STICKER} shadow-[5px_5px_0_#ffb547]`}>
                  <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#ffb547]"><Home className="size-4" aria-hidden="true" /> Tú, en RD</span>
                  <span className="mt-3 whitespace-nowrap text-[1.9rem] font-black tabular-nums lg:text-[1.65rem] xl:text-[1.9rem]" suppressHydrationWarning>{horaEn(ahora, "America/Santo_Domingo")}</span>
                  <span className="mt-auto pt-3 text-sm text-white/70">Hora de República Dominicana</span>
                </div>
              </li>
              {CIUDADES.map((c, i) => {
                const d = difConRD(ahora, c.zona);
                return (
                  <li key={c.zona} className="fx-flip" style={{ animationDelay: `${(i + 1) * 90}ms` }}>
                    <div className={`flex h-full flex-col rounded-3xl bg-white p-5 ${STICKER}`}>
                      <span className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#d9480f]"><Clock className="size-4" aria-hidden="true" /> {c.nombre}</span>
                      <span className="mt-3 whitespace-nowrap text-[1.9rem] font-black tabular-nums lg:text-[1.65rem] xl:text-[1.9rem]" suppressHydrationWarning>{horaEn(ahora, c.zona)}</span>
                      <span className="mt-2 inline-flex w-fit rounded-full bg-[#fff3e0] px-2.5 py-0.5 text-xs font-extrabold" suppressHydrationWarning>{d === null ? "…" : d === 0 ? "Misma hora que RD" : `${d > 0 ? "+" : "−"}${Math.abs(d)} h que RD`}</span>
                      <span className="mt-auto pt-3 text-sm text-[#5b4636]">{c.nota}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* ---------- Áreas: barras que se llenan; tocar filtra ---------- */}
          {areas.length > 0 && (
            <section aria-labelledby="area-t" className="relative overflow-hidden rounded-[40px] bg-[#1f120a] px-5 py-12 text-white sm:px-8 md:px-12 md:py-14">
              <div aria-hidden="true" className="re-puntos pointer-events-none absolute inset-0 opacity-60" />
              <div className="relative grid gap-10 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lg:items-start">
                <div>
                  <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#ffb547]">¿En qué se trabaja remoto?</p>
                  <h2 id="area-t" className="fx-reveal mt-3 text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">Las áreas que más contratan desde casa</h2>
                  <p className="fx-reveal mt-4 text-lg text-white/75">Contamos las {filas.length} vacantes remotas e híbridas abiertas. Toca un área para ver sus vacantes.</p>
                  <div className="fx-reveal mt-6 flex flex-wrap gap-2">
                    {nIngles > 0 && <button type="button" onClick={() => irA({ ingles: true })} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-[#1f120a] bg-[#8fd3ff] px-4 text-sm font-extrabold text-[#1f120a] shadow-[3px_3px_0_#ffb547]"><Languages className="size-4" aria-hidden="true" /> {nIngles} piden inglés</button>}
                    {nAfuera > 0 && <button type="button" onClick={() => irA({ afuera: true })} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-[#1f120a] bg-[#7ee2b8] px-4 text-sm font-extrabold text-[#1f120a] shadow-[3px_3px_0_#ffb547]"><Globe2 className="size-4" aria-hidden="true" /> {nAfuera} de empresas de afuera</button>}
                  </div>
                </div>
                <ol data-scrub className="space-y-3">
                  {areas.slice(0, 8).map(([a, n], i) => (
                    <li key={a} className="fx-reveal" style={{ "--fx-d": `${i * 60}ms` } as Css}>
                      <button type="button" onClick={() => irA({ area: a })} className="group block w-full text-left">
                        <span className="flex items-baseline justify-between gap-3 text-sm"><span className="font-bold text-white group-hover:text-[#ffb547]">{a}</span><span className="font-bold tabular-nums text-[#ffb547]">{n} {n === 1 ? "vacante" : "vacantes"}</span></span>
                        <span className="te-barra mt-1.5 block h-3 overflow-hidden rounded-full bg-white/10" style={{ "--v": n / maxArea } as Css}><span style={{ background: ["#ffb547", "#ff6b8b", "#7ee2b8", "#8fd3ff"][i % 4] }} /></span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          )}

          {/* ---------- Vacantes: título que se enciende + pestañas ---------- */}
          <section id="vacantes" aria-labelledby="vac-t" className="scroll-mt-24">
            <h2 id="vac-t" data-scrub="steps" aria-label={PALABRAS.join(" ")} className="fx-words max-w-4xl text-balance text-4xl font-extrabold tracking-tight md:text-6xl md:leading-[1.04]" style={{ "--n": PALABRAS.length } as Css}>
              {PALABRAS.map((w, i) => <span key={i} aria-hidden="true" style={{ "--i": i } as Css} className={i >= 3 ? "text-[#d9480f]" : undefined}>{w}{" "}</span>)}
            </h2>

            <div role="group" aria-label="Modalidad" className="mt-8 flex flex-wrap gap-2.5">
              <Tab activo={!s.tipo} color="#1f120a" onClick={() => filtrar({ tipo: undefined, empresa: undefined })}><Briefcase className="size-4" aria-hidden="true" /> Todas <b className="opacity-70">{filas.length}</b></Tab>
              <Tab activo={s.tipo === "remoto"} color="#ffb547" oscuro onClick={() => filtrar({ tipo: s.tipo === "remoto" ? undefined : "remoto", empresa: undefined })}><Home className="size-4" aria-hidden="true" /> 100 % desde casa <b className="opacity-70">{nRemoto}</b></Tab>
              <Tab activo={s.tipo === "hibrido"} color="#ff6b8b" onClick={() => filtrar({ tipo: s.tipo === "hibrido" ? undefined : "hibrido", empresa: undefined })}><Laptop className="size-4" aria-hidden="true" /> Híbrido <b className="opacity-70">{nHibrido}</b></Tab>
              <Tab activo={!!s.ingles} color="#8fd3ff" oscuro onClick={() => filtrar({ ingles: s.ingles ? undefined : true })}><Languages className="size-4" aria-hidden="true" /> Con inglés <b className="opacity-70">{nIngles}</b></Tab>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <p className="text-sm text-[#5b4636]" aria-live="polite">{lista.length} {lista.length === 1 ? "resultado" : "resultados"}{s.area ? ` en ${s.area}` : ""}{s.afuera ? " de empresas de afuera" : ""}{s.empresa ? ` de ${s.empresa}` : ""}</p>
              {hayFiltro && <button type="button" onClick={() => filtrar({ tipo: undefined, area: undefined, ingles: undefined, afuera: undefined, empresa: undefined })} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#d9480f]"><X className="size-4" aria-hidden="true" /> Quitar filtros</button>}
            </div>

            {lista.length > 0 ? (
              <ul className="mt-5 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {lista.slice(0, visibles).map((v, i) => (
                  <li key={v.id} className="fx-reveal" style={{ "--fx-d": `${(i % 3) * 90}ms` } as Css}>
                    <Link to="/vacantes/$id" params={{ id: v.id }} className="group flex h-full flex-col rounded-3xl border-2 border-[#1f120a] bg-white p-5 shadow-[5px_5px_0_#1f120a] transition duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_#1f120a]">
                      <span className="flex items-center justify-between gap-2">
                        <span className={`inline-flex items-center gap-1 rounded-full border-2 border-[#1f120a] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide ${v.tipoR === "remoto" ? "bg-[#ffb547]" : "bg-[#ff6b8b] text-white"}`}>{v.tipoR === "remoto" ? <><Home className="size-3" aria-hidden="true" /> Desde casa</> : <><Laptop className="size-3" aria-hidden="true" /> Híbrido</>}</span>
                        <span className="text-xs text-[#8a7462]">{hace(v.creado)}</span>
                      </span>
                      <span className="mt-3 font-extrabold leading-snug group-hover:text-[#d9480f]">{v.titulo}</span>
                      <span className="mt-1 truncate text-sm text-[#5b4636]">{v.confidencial ? "Empresa confidencial" : v.empresa}</span>
                      <span className="mt-3 flex flex-wrap gap-1.5 text-xs">
                        {v.provincia !== "Remoto desde RD" && <span className="rounded-full bg-[#fff3e0] px-2.5 py-1 font-semibold"><MapPin className="mr-0.5 inline size-3" aria-hidden="true" />{v.provincia}</span>}
                        {v.ingles && <span className="rounded-full bg-[#dbeefe] px-2.5 py-1 font-semibold">Inglés</span>}
                        {v.afuera && <span className="rounded-full bg-[#dcfce7] px-2.5 py-1 font-semibold">Empresa de afuera</span>}
                        {v.salario && <span className="rounded-full bg-[#dcfce7] px-2.5 py-1 font-semibold text-[#166534]">{v.salario}</span>}
                      </span>
                      <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-extrabold text-[#d9480f]">Ver y aplicar gratis <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className={`mt-6 rounded-3xl bg-[#fff3e0] p-7 ${STICKER}`}>
                <p className="text-xl font-extrabold">Ahora mismo no hay vacantes con estos filtros</p>
                <p className="mt-2 max-w-xl text-[#5b4636]">Las vacantes remotas se llenan rápido. Activa tus alertas y te avisamos apenas salga una.</p>
                <a href="#alertas" className="fx-btn mt-5 inline-flex h-11 items-center gap-2 rounded-xl border-2 border-[#1f120a] bg-[#ffb547] px-5 font-extrabold"><BellRing className="size-4" aria-hidden="true" /> Activar alertas</a>
              </div>
            )}
            {lista.length > visibles && (
              <div className="mt-8 text-center"><button type="button" onClick={() => setVisibles((n) => n + POR_PAGINA)} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl border-2 border-[#1f120a] bg-[#1f120a] px-6 font-bold text-[#ffb547] shadow-[5px_5px_0_#ff6b8b]">Ver {Math.min(POR_PAGINA, lista.length - visibles)} más</button></div>
            )}
          </section>

          {/* ---------- Alertas ---------- */}
          <AlertaSector coleccion="remoto" nombre="Enlace Remoto" Simbolo={SimboloRemoto} fondo="#ffb547" frase="Recibe en tu correo las vacantes nuevas para trabajar desde casa, apenas salgan." />

          {/* ---------- Sin estafas: tarjetas que se voltean ---------- */}
          <section id="estafas" aria-labelledby="est-t" className="scroll-mt-24">
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#d9480f]">Remoto sin estafas</p>
            <h2 id="est-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">6 señales de que esa oferta «desde casa» es mentira</h2>
            <p className="fx-reveal mt-3 max-w-2xl text-lg text-[#5b4636]">Las ofertas falsas se disfrazan de trabajo remoto porque así nadie ve la oficina. Toca cada tarjeta para ver qué hacer.</p>
            <ul data-fx-seen className="fx-cards mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {BANDERAS.map((b, i) => {
                const v = volteadas.has(i);
                return (
                  <li key={b.t} className="fx-flip" style={{ animationDelay: `${i * 90}ms` }}>
                    <button type="button" aria-pressed={v} onClick={() => voltear(i)} className="bi-carta group block h-60 w-full text-left [perspective:1200px] sm:h-56" aria-label={`${b.t}. ${v ? "Ver la señal" : "Ver qué hacer"}`}>
                      <span className={`bi-carta-in relative block size-full ${v ? "bi-volteada" : ""}`}>
                        <span className={`bi-cara absolute inset-0 flex flex-col rounded-3xl bg-white p-6 ${STICKER}`}>
                          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#ff3b5c] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-widest text-white"><ShieldAlert className="size-3.5" aria-hidden="true" /> Señal {i + 1}</span>
                          <span className="mt-3 text-2xl font-black leading-tight">{b.t}</span>
                          <span className="mt-auto inline-flex items-center gap-1 text-sm font-bold text-[#d9480f]"><RotateCcw className="size-4" aria-hidden="true" /> Voltear</span>
                        </span>
                        <span className={`bi-cara bi-atras absolute inset-0 flex flex-col rounded-3xl bg-[#ffb547] p-6 ${STICKER}`}>
                          <span className="text-[15px] font-semibold leading-relaxed">{b.por}</span>
                          <span className="mt-auto rounded-2xl bg-white/75 px-3 py-2 text-sm font-extrabold">{b.haz}</span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className={`fx-reveal mt-8 flex flex-col gap-4 rounded-3xl bg-[#1f120a] p-6 text-white sm:flex-row sm:items-center md:p-7 ${STICKER} shadow-[5px_5px_0_#ff6b8b]`}>
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#7ee2b8] text-[#1f120a]"><ShieldCheck className="size-7" aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-xl font-extrabold">¿Te llegó una oferta y tienes dudas?</p>
                <p className="mt-1 text-white/75">Pega el mensaje en nuestro verificador gratis y te decimos qué señales tiene.</p>
              </div>
              <Link to="/herramientas/verificar-oferta" className="fx-btn inline-flex h-12 shrink-0 items-center gap-2 rounded-xl border-2 border-[#1f120a] bg-[#ffb547] px-5 font-extrabold text-[#1f120a]">Verificar una oferta <ArrowRight className="size-4" aria-hidden="true" /></Link>
            </div>
          </section>

          {/* ---------- Kit para trabajar desde casa: línea que enciende cada paso ---------- */}
          <section aria-labelledby="kit-t">
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#d9480f]">Antes de aplicar</p>
            <h2 id="kit-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Tu kit para trabajar desde casa</h2>
            <div data-scrub="steps" className="fx-steps re-ruta relative mt-10" style={{ "--n": 4 } as Css}>
              <div aria-hidden="true" className="fx-track"><span /></div>
              <ol className="relative grid gap-5 md:grid-cols-4">
                {[
                  { I: Wifi, t: "Internet con plan B", d: "Una conexión estable y otra de respaldo (por ejemplo, datos del celular) por si se va la luz o el servicio.", c: "#ffb547" },
                  { I: Home, t: "Un rincón tranquilo", d: "Un espacio con poco ruido y buena luz para las videollamadas. No hace falta una oficina, solo orden.", c: "#ff6b8b" },
                  { I: FileText, t: "Un CV que diga «remoto»", d: "Destaca que trabajas solo, cumples plazos y te comunicas bien por escrito. Esas son las que buscan.", c: "#7ee2b8", to: "/cv" as const, b: "Hacer mi CV gratis" },
                  { I: Mic, t: "Practica la videollamada", d: "Prueba cámara y micrófono antes, mira a la cámara y ten tu CV a mano. La entrevista es en línea.", c: "#8fd3ff", to: "/entrevista" as const, b: "Prepararme" },
                ].map((p, i) => (
                  <li key={p.t} className="fx-step relative flex flex-col rounded-3xl border-2 border-[#1f120a] bg-white p-6 pl-16 md:pl-6 md:pt-16" style={{ "--i": i, "--c": p.c } as Css}>
                    <span aria-hidden="true" className="fx-dot absolute left-4 top-6 size-[22px] rounded-full border-2 border-[#1f120a] md:left-1/2 md:top-4 md:-translate-x-1/2" />
                    <span className="grid size-12 place-items-center rounded-2xl border-2 border-[#1f120a]" style={{ background: p.c }}><p.I className="size-6" aria-hidden="true" /></span>
                    <h3 className="mt-3 text-lg font-extrabold leading-tight"><span className="text-[#d9480f]">0{i + 1}.</span> {p.t}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-[#5b4636]">{p.d}</p>
                    {p.to && <Link to={p.to} className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-extrabold text-[#d9480f] hover:underline">{p.b} <ArrowRight className="size-4" aria-hidden="true" /></Link>}
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* ---------- Tus derechos: cortina que se levanta ---------- */}
          <section aria-labelledby="der-t">
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#d9480f]">Tus derechos</p>
            <h2 id="der-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Desde casa también eres empleado</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {[
                { t: "Hay una regla para el teletrabajo", d: "La Resolución 23/2020 del Ministerio de Trabajo regula el teletrabajo en las empresas privadas del país.", f: "Ministerio de Trabajo, Resolución 23/2020", c: "#ffb547" },
                { t: "El acuerdo va por escrito", d: "El acuerdo de teletrabajo se comunica a la Dirección General de Trabajo. Pide que tu contrato diga que la modalidad es remota o híbrida.", f: "Ministerio de Trabajo, Resolución 23/2020", c: "#ff6b8b" },
                { t: "Mismos derechos que en la oficina", d: "Si es un empleo formal, te toca Seguridad Social y los mismos derechos que a quien trabaja en la oficina. «Freelance» o «por contrato» es otra cosa: pregunta antes de aceptar.", f: "Ministerio de Trabajo, Resolución 23/2020", c: "#7ee2b8" },
              ].map((x, i) => (
                <article key={x.t} className="fx-reveal fx-wipe re-wipe flex flex-col rounded-3xl border-2 border-[#1f120a] bg-[#1f120a] p-6 text-white" style={{ "--fx-d": `${i * 110}ms` } as Css}>
                  <span className="grid size-12 place-items-center rounded-2xl text-[#1f120a]" style={{ background: x.c }}><ShieldCheck className="size-6" aria-hidden="true" /></span>
                  <h3 className="mt-4 text-lg font-extrabold">{x.t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-white/75">{x.d}</p>
                  <p className="mt-auto pt-4 text-xs text-white/45">Fuente: {x.f}</p>
                </article>
              ))}
            </div>
          </section>

          {/* ---------- Empresas: volteo + inclinación ---------- */}
          {vitrina.length > 0 && (
            <section aria-labelledby="emp-t">
              <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#d9480f]">Quién contrata</p>
              <h2 id="emp-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Empresas que contratan desde casa</h2>
              <ul data-fx-seen className="fx-cards mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
                {vitrina.map((e, i) => (
                  <li key={e.nombre} className="fx-flip" style={{ animationDelay: `${(i % 8) * 80}ms` }}>
                    <Link to="/empresa/$id" params={{ id: slug(e.nombre) }} className="fx-tilt group flex h-full flex-col items-center gap-2 rounded-3xl border-2 border-[#1f120a] bg-white p-5 text-center shadow-[5px_5px_0_#1f120a]">
                      <SelloRemoto aliado={e.aliado} className="size-20 transition-transform duration-500 group-hover:rotate-[20deg]" />
                      <span className="line-clamp-2 font-extrabold leading-snug">{e.nombre}</span>
                      <span className="text-sm text-[#5b4636]">{e.n} {e.n === 1 ? "vacante" : "vacantes"}</span>
                      {e.aliado && <span className="rounded-full border-2 border-[#1f120a] bg-[#ffb547] px-2.5 py-0.5 text-[11px] font-extrabold uppercase">Empresa aliada</span>}
                    </Link>
                  </li>
                ))}
              </ul>
              <DirectorioSector empresas={directorio} nombrePolo={(id) => (id === "remoto" ? "Desde casa" : "Híbrido")} Sello={SelloRemoto} aliadoTexto="Empresa aliada" sector="remoto" boton="Ver todas las empresas que contratan remoto" />
            </section>
          )}

          {/* ---------- Para quien recluta: entradas desde los lados + sello que gira ---------- */}
          <section id="reclutadores" aria-labelledby="rec-t" className="relative scroll-mt-24 overflow-hidden rounded-[40px] bg-[#ff6b8b] px-5 py-12 text-white sm:px-8 md:px-12 md:py-16">
            <div className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,.65fr)]">
              <div className="fx-reveal fx-left min-w-0">
                <p className="text-sm font-extrabold uppercase tracking-widest text-[#1f120a]">Para quien recluta</p>
                <h2 id="rec-t" className="mt-3 text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">¿Tu empresa contrata remoto? Publícalo gratis.</h2>
                <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/95">Al contratar remoto puedes buscar talento en las 32 provincias, no solo en la capital. Publica <b>cada vacante</b> en Enlace Remoto: di si es 100 % remota o híbrida y en qué horario. Si <b>registras tu empresa</b>, llevas el sello ámbar de <b>Empresa aliada</b> y sales primero.</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to="/empresas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl border-2 border-[#1f120a] bg-[#ffb547] px-6 font-extrabold text-[#1f120a] shadow-[5px_5px_0_#1f120a]"><UserPlus className="size-4" aria-hidden="true" /> Registrar mi empresa gratis</Link>
                  <a href={`mailto:${CORREO_EMPRESAS}?subject=${encodeURIComponent("Quiero publicar vacantes remotas en Enlace Remoto")}`} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/20 px-5 font-bold ring-1 ring-white/40 hover:bg-white/30"><Mail className="size-4" aria-hidden="true" /> Escríbenos</a>
                </div>
                <p className="mt-4 text-sm text-white/90">¿Tienes varias posiciones? Envía el listado a <a href={`mailto:${CORREO_INFO}`} className="font-bold underline underline-offset-4">{CORREO_INFO}</a> y lo publicamos por ti.</p>
              </div>
              <div className="fx-reveal fx-right flex flex-col items-center gap-4 text-center">
                <SelloRemoto aliado gira className="size-52 drop-shadow-[0_24px_50px_rgba(31,18,10,.45)] md:size-60" />
                <p className="max-w-xs text-sm text-white/95"><b>El sello ámbar de Empresa aliada</b> es solo para las empresas que registran su cuenta en Enlace o nos envían sus vacantes directo.</p>
              </div>
            </div>
          </section>

          {/* ---------- Cierre: zoom que se abre ---------- */}
          <section data-scrub className="fx-zoom relative overflow-hidden bg-[#1f120a] px-7 py-10 text-white md:px-12 md:py-14">
            <div aria-hidden="true" className="re-puntos pointer-events-none absolute inset-0" />
            <div className="relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="fx-zoom-text">
                <h2 className="text-balance text-3xl font-extrabold tracking-tight md:text-4xl">Tu próximo trabajo puede empezar sin salir de casa.</h2>
                <p className="mt-3 max-w-xl text-lg text-white/75">Aplica gratis, sin pasaje y sin tapones. Y si algo no te cuadra, verifícalo primero.</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a href="#vacantes" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl border-2 border-[#1f120a] bg-[#ffb547] px-6 font-extrabold text-[#1f120a] shadow-[5px_5px_0_#ff6b8b]">Ver vacantes desde casa <ArrowRight className="size-4" aria-hidden="true" /></a>
                  <Link to="/cv" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20"><FileText className="size-4" aria-hidden="true" /> Crear mi CV gratis</Link>
                </div>
              </div>
              <div aria-hidden="true" className="fx-zoom-art relative mx-auto hidden size-44 place-items-center md:grid">
                <svg viewBox="0 0 200 200" className="fx-orbit absolute inset-0 size-full"><circle cx="100" cy="100" r="94" fill="none" stroke="#ffb547" strokeOpacity=".6" strokeWidth="2" strokeDasharray="4 10" /></svg>
                <SimboloRemoto className="relative size-36 drop-shadow-[0_0_30px_rgba(255,181,71,.35)]" />
              </div>
            </div>
          </section>
        </main>
      </div>
      <div className="relative z-10"><Footer /></div>
    </div>
  );
}

function Tab({ activo, color, oscuro = false, onClick, children }: { activo: boolean; color: string; oscuro?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={activo} onClick={onClick} style={activo ? { background: color } : undefined}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-[#1f120a] px-4 text-sm font-extrabold transition duration-200 ${activo ? `-translate-y-0.5 shadow-[4px_4px_0_#1f120a] ${oscuro ? "text-[#1f120a]" : "text-white"}` : "bg-white text-[#1f120a] hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#1f120a]"}`}>{children}</button>
  );
}
