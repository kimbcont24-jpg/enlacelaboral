import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Activity, Ambulance, ArrowRight, BadgeCheck, BellRing, Calculator, Check, ClipboardList, FileText, HandHeart, HeartPulse, Hospital, Inbox, Mail, MapPin, Mic, Microscope, PersonStanding, Pill, Plus, ScanLine, Send, ShieldCheck, Smile, Stethoscope, Syringe, UserPlus, Users, Wrench, X, type LucideIcon } from "lucide-react";

import { AlertaSector } from "@/components/site/AlertaSector";
import { DirectorioSector } from "@/components/site/DirectorioSector";
import { EscenaSalud, LogoSalud, PostalSalud, SelloSalud, SimboloSalud, ecg } from "@/components/site/EscenaSalud";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { slug } from "@/lib/empleos";
import { iniciarFx } from "@/lib/fx-pagina";
import { imagenLanding, metaImagen } from "@/lib/og-meta";
import { AREAS_SALUD, CENSO_SALUD, OFICIOS_SALUD, TIPOS_SALUD, areaSaludDe, esSalud, tipoSaludDe } from "@/lib/salud";
import { CORREO_EMPRESAS, CORREO_INFO, fetchPublicadas, hace, SITIO, type Vacante } from "@/lib/vacantes";

type Busqueda = { tipo?: string; area?: string; empresa?: string };
const str = (v: unknown, max = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
type Css = CSSProperties & Record<`--${string}`, string | number>;
type Fila = Vacante & { tipoS: string; areaS: string };

const POR_PAGINA = 24;
const TITULO = "Empleos en salud en República Dominicana: hospitales, clínicas, laboratorios y farmacias | Enlace Salud";
const DESC = "Vacantes de medicina, enfermería, bioanálisis, farmacia, imágenes y terapias en hospitales, clínicas, laboratorios y farmacias de República Dominicana. Gratis para candidatos y para instituciones.";

export const Route = createFileRoute("/salud")({
  validateSearch: (s: Record<string, unknown>): Busqueda => ({ tipo: str(s["tipo"], 30), area: str(s["area"], 30), empresa: str(s["empresa"], 100) }),
  loader: async () => {
    const todas = await fetchPublicadas().catch(() => [] as Vacante[]);
    const filas: Fila[] = todas.filter(esSalud).map((v) => ({ ...v, tipoS: tipoSaludDe(v), areaS: areaSaludDe(v) }));
    return { filas };
  },
  head: () => ({
    meta: [
      { title: TITULO }, { name: "description", content: DESC },
      { property: "og:title", content: "Enlace Salud · Empleos en hospitales, clínicas y laboratorios de RD" }, { property: "og:description", content: DESC },
      ...metaImagen(imagenLanding("salud"), "Empleos en salud en República Dominicana"),
    ],
    links: [{ rel: "canonical", href: `${SITIO}/salud` }],
  }),
  component: Salud,
});

/** Ícono del oficio (en lugar de la inicial de la empresa). */
const ICONO_AREA: Record<string, { I: LucideIcon; c: string }> = {
  medicina: { I: Stethoscope, c: "#0f8b8d" }, enfermeria: { I: Syringe, c: "#d9485f" }, bioanalisis: { I: Microscope, c: "#2563eb" },
  farmacia: { I: Pill, c: "#16a34a" }, imagenes: { I: ScanLine, c: "#7c3aed" }, odontologia: { I: Smile, c: "#0891b2" },
  terapia: { I: PersonStanding, c: "#ea7a2b" }, cuidado: { I: HandHeart, c: "#e11d74" }, administracion: { I: ClipboardList, c: "#0b3b44" },
  servicios: { I: Wrench, c: "#64748b" },
};
function IconoOficio({ area, className = "size-12" }: { area: string; className?: string }) {
  const { I, c } = ICONO_AREA[area] ?? ICONO_AREA.servicios!;
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-2xl ring-1 ring-inset ${className}`} style={{ backgroundColor: `${c}14`, color: c, ["--tw-ring-color" as string]: `${c}33` }}><I className="size-[46%]" strokeWidth={2} /></span>;
}

const PALABRAS = "Cuidar es un trabajo de verdad. Aquí está el tuyo.".split(" ");
const RUEDA = ["enfermería.", "medicina.", "bioanálisis.", "farmacia.", "terapias.", "enfermería."];
const fmt = (n: number) => n.toLocaleString("en-US");

function Salud() {
  const { filas } = Route.useLoaderData();
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/salud" });
  const raiz = useRef<HTMLDivElement>(null);
  const [visibles, setVisibles] = useState(POR_PAGINA);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  useEffect(() => setVisibles(POR_PAGINA), [s.tipo, s.area, s.empresa]);

  const filtrar = (cambio: Busqueda) => void navigate({ search: (p) => ({ ...p, ...cambio }), replace: true, resetScroll: false });

  const lista = useMemo(() => filas.filter((v) => (!s.tipo || v.tipoS === s.tipo) && (!s.area || v.areaS === s.area) && (!s.empresa || v.empresa === s.empresa)).sort((a, b) => b.creado.localeCompare(a.creado)), [filas, s.tipo, s.area, s.empresa]);
  const porTipo = useMemo(() => { const m = new Map<string, number>(); filas.forEach((v) => m.set(v.tipoS, (m.get(v.tipoS) ?? 0) + 1)); return m; }, [filas]);
  const porArea = useMemo(() => { const m = new Map<string, number>(); filas.filter((v) => !s.tipo || v.tipoS === s.tipo).forEach((v) => m.set(v.areaS, (m.get(v.areaS) ?? 0) + 1)); return m; }, [filas, s.tipo]);
  // Todas las instituciones (sin confidenciales). «aliado»: registró su cuenta y publica directo en Enlace.
  const directorio = useMemo(() => {
    const m = new Map<string, { nombre: string; n: number; polo: string; aliado: boolean; areas: Map<string, number>; puestos: string[]; provincia: string }>();
    filas.forEach((v) => {
      if (!v.empresa || v.confidencial || /no indicada|confidencial/i.test(v.empresa)) return;
      const h = m.get(v.empresa) ?? { nombre: v.empresa, n: 0, polo: v.tipoS, aliado: false, areas: new Map<string, number>(), puestos: [], provincia: v.provincia };
      h.n++; if (v.fuente === "Publicada por la empresa") h.aliado = true;
      if (h.puestos.length < 3 && !h.puestos.includes(v.titulo)) h.puestos.push(v.titulo); h.areas.set(v.areaS, (h.areas.get(v.areaS) ?? 0) + 1); m.set(v.empresa, h);
    });
    return [...m.values()].map((h) => ({ ...h, top: [...h.areas.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([a]) => a) }));
  }, [filas]);
  // Vitrina: la que más contrata en grande; luego las aliadas y después las demás, de más a menos vacantes.
  const vitrina = useMemo(() => {
    const base = [...directorio].sort((a, b) => b.n - a.n);
    const [primera, ...resto] = base;
    return primera ? [primera, ...resto.sort((a, b) => Number(b.aliado) - Number(a.aliado) || b.n - a.n)].slice(0, 13) : [];
  }, [directorio]);
  const recientes = useMemo(() => [...filas].filter((v) => !v.confidencial && !/confidencial/i.test(v.empresa)).sort((a, b) => b.creado.localeCompare(a.creado)).slice(0, 3), [filas]);
  const nEnf = filas.filter((v) => v.areaS === "enfermeria").length;
  const tipo = TIPOS_SALUD.find((t) => t.id === s.tipo);
  const hayFiltro = !!(s.tipo || s.area || s.empresa);
  const nClinicas = filas.filter((v) => ["enfermeria", "medicina", "bioanalisis", "imagenes", "farmacia", "terapia", "odontologia", "cuidado"].includes(v.areaS)).length;

  return (
    <div ref={raiz} className="min-h-screen bg-[#e6f4f1] text-foreground">
      <Header />

      {/* ---------- Portada: blanco luminoso, ecos que se expanden, latido fino y panel de cristal en vivo ---------- */}
      <section data-fx-stack-first data-fx-depth className="sa-portada relative overflow-hidden bg-[radial-gradient(85%_75%_at_80%_15%,#d3f4ea_0%,#f4fbf9_55%,#ffffff_100%)] text-[#0b3b44]">
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-[#b8f0e0]/70 blur-[110px]" />
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -left-40 bottom-0 size-[26rem] rounded-full bg-[#cfe9ff]/60 blur-[110px] [animation-delay:-8s]" />
        <div aria-hidden="true" className="fx-depth-back pointer-events-none absolute inset-0"><EscenaSalud className="block size-full" /></div>

        <div className="relative mx-auto max-w-6xl px-5 pb-20 pt-12 sm:px-6 md:pt-16 lg:pb-24">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] lg:items-center">
            <div className="min-w-0">
              <div className="fx-up flex flex-wrap items-center gap-x-4 gap-y-3">
                <LogoSalud />
                <span className="rounded-full border border-[#0f8b8d]/25 bg-white/70 px-3 py-1 text-[11px] font-bold uppercase tracking-[.2em] text-[#0f8b8d] backdrop-blur">100 % gratis</span>
              </div>
              <h1 aria-label="Somos el número 1 del Caribe en turismo de salud. Aquí está el mejor talento en enfermería, medicina, bioanálisis, farmacia y terapias." className="fx-up mt-6 text-balance text-[2.35rem] font-bold leading-[1.06] tracking-[-0.02em] [animation-delay:.1s] sm:text-[3.4rem] lg:text-[3.7rem]">
                <span aria-hidden="true">#1 del Caribe en turismo de salud. Aquí está el mejor talento en</span>
                <span aria-hidden="true" className="block h-[1.14em] overflow-hidden">
                  <span className="tur-rueda flex flex-col whitespace-nowrap bg-gradient-to-r from-[#0f8b8d] to-[#38c9a8] bg-clip-text text-transparent">{RUEDA.map((w, i) => <span key={i} className="h-[1.14em]">{w}</span>)}</span>
                </span>
              </h1>
              <p className="fx-up mt-6 max-w-xl text-lg leading-relaxed text-[#46646b] [animation-delay:.22s]">La casa del talento de la salud dominicana. Hospitales, clínicas, laboratorios y farmacias publican aquí sus vacantes, y quienes cuidan al país las encuentran primero. Gratis para instituciones y candidatos.</p>
              <div className="fx-up mt-8 flex flex-wrap gap-3 [animation-delay:.34s]">
                <a href="#vacantes" className="fx-btn inline-flex h-12 items-center gap-2 rounded-full bg-[#0b3b44] px-6 font-semibold text-white shadow-[0_18px_34px_-16px_rgba(11,59,68,.8)]">Ver vacantes de salud <ArrowRight className="size-4" aria-hidden="true" /></a>
                <a href="#alertas" className="fx-btn sa-cristal inline-flex h-12 items-center gap-2 rounded-full px-5 font-semibold text-[#0b3b44]"><BellRing className="size-4 text-[#0f8b8d]" aria-hidden="true" /> Activar alertas</a>
                <Link to="/empresas" className="fx-btn sa-cristal inline-flex h-12 items-center gap-2 rounded-full px-5 font-semibold text-[#0b3b44]"><Hospital className="size-4 text-[#0f8b8d]" aria-hidden="true" /> Publicar gratis</Link>
              </div>
            </div>

            {/* Panel de cristal: monitor de vacantes en vivo */}
            <div className="fx-depth-front relative mx-auto w-full max-w-md pt-6 lg:max-w-none">
              <div className="fx-pop sa-cristal relative rounded-[28px] p-5 md:p-6" style={{ animationDelay: ".45s, 1.6s" }}>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-[#0f8b8d]"><span className="sa-punto size-2 rounded-full bg-[#0f8b8d]" /> En vivo · Enlace Salud</span>
                </div>
                <div className="mt-4 flex items-end justify-between gap-4">
                  <p><span className="block text-5xl font-bold tabular-nums tracking-tight md:text-6xl" data-count={filas.length}>{filas.length}</span><span className="mt-1 block text-sm text-[#46646b]">vacantes de salud abiertas</span></p>
                  <svg aria-hidden="true" viewBox="0 0 220 70" className="h-14 w-44 shrink-0 md:h-16 md:w-52"><path d={ecg(220, 42, 110, .55)} fill="none" stroke="#0f8b8d" strokeOpacity=".2" strokeWidth="2" /><path d={ecg(220, 42, 110, .55)} fill="none" stroke="#0f8b8d" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" pathLength={1000} className="sa-pulso-trazo" /></svg>
                </div>
                <ul className="mt-5 space-y-2.5">
                  {recientes.map((v) => (
                    <li key={v.id}>
                      <Link to="/vacantes/$id" params={{ id: v.id }} className="group flex items-center gap-3 rounded-2xl bg-white/80 p-3 ring-1 ring-[#0b3b44]/[.06] transition hover:bg-white hover:shadow-[0_12px_30px_-18px_rgba(11,59,68,.5)]">
                        <IconoOficio area={v.areaS} className="size-10" />
                        <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{v.titulo}</span><span className="block truncate text-xs text-[#6b8a90]">{v.empresa} · {hace(v.creado)}</span></span>
                        <ArrowRight className="size-4 shrink-0 text-[#0f8b8d] transition-transform group-hover:translate-x-1" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="fx-pop sa-cristal absolute -right-4 -top-3 z-10 hidden items-center gap-2.5 rounded-2xl px-4 py-3 md:flex" style={{ animationDelay: ".75s, 2.2s" }}>
                <span className="grid size-9 place-items-center rounded-xl bg-[#d9485f]/10 text-[#d9485f]"><Syringe className="size-4" aria-hidden="true" /></span>
                <span className="leading-tight"><span className="block text-sm font-bold">Enfermería</span><span className="block text-xs text-[#6b8a90]">{nEnf} {nEnf === 1 ? "vacante hoy" : "vacantes hoy"}</span></span>
              </div>
              <div className="fx-pop sa-cristal absolute -bottom-7 -left-6 z-10 hidden items-center gap-2.5 rounded-2xl px-4 py-3 md:flex" style={{ animationDelay: ".9s, 2.6s" }}>
                <span className="grid size-9 place-items-center rounded-xl bg-[#0f8b8d]/10 text-[#0f8b8d]"><HeartPulse className="size-4" aria-hidden="true" /></span>
                <span className="leading-tight"><span className="block text-sm font-bold">#1 del Caribe</span><span className="block text-xs text-[#6b8a90]">en turismo de salud</span></span>
              </div>
            </div>
          </div>

          <dl className="mt-16 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { n: null, v: "#1 · #2", t: "en turismo de salud: primero del Caribe y segundo de América Latina", f: "Ministerio de Salud Pública, 2026" },
              { n: CENSO_SALUD.trabajadores, v: fmt(CENSO_SALUD.trabajadores), t: "trabajadores de la salud en instituciones públicas y privadas", f: "Primer Censo de RR. HH. en Salud, 2025" },
              { n: CENSO_SALUD.faltanEnfermeria, v: fmt(CENSO_SALUD.faltanEnfermeria), t: "profesionales de enfermería faltan para llegar a la meta", f: "Primer Censo de RR. HH. en Salud, 2025" },
              { n: directorio.length, v: String(directorio.length), t: "instituciones de salud publican hoy en Enlace", f: "Enlace Laboral, al momento" },
            ].map((x, i) => (
              <div key={x.t} className="fx-pop sa-cristal rounded-2xl p-4 md:p-5" style={{ animationDelay: `${.55 + i * .12}s, ${1.4 + i * .5}s` }}>
                <dt className="sr-only">{x.t}</dt>
                <dd className="text-2xl font-bold tabular-nums tracking-tight text-[#0f8b8d] md:text-3xl">{x.n === null ? x.v : <span data-count={x.n} data-fmt="miles">{x.v}</span>}</dd>
                <dd className="mt-1 text-xs font-medium leading-snug text-[#46646b] md:text-sm">{x.t}</dd>
                <dd className="mt-2 text-[11px] text-[#8aa3a8]">Fuente: {x.f}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Todo lo demás se monta sobre la portada ---------- */}
      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-background">
        <div className="fx-marquee rounded-t-[40px] border-b border-[#0f8b8d]/10 bg-white py-5 text-[#0b3b44]" aria-label="Profesiones de la salud">
          <ul>
            {[...OFICIOS_SALUD, ...OFICIOS_SALUD].map((o, i) => (
              <li key={i} aria-hidden={i >= OFICIOS_SALUD.length || undefined} className="flex shrink-0 items-center gap-3 px-5 text-base font-semibold tracking-tight md:text-lg">
                <Plus className="size-4 shrink-0 text-[#0f8b8d]" strokeWidth={2.5} aria-hidden="true" /> {o}
              </li>
            ))}
          </ul>
        </div>

        <main className="mx-auto max-w-6xl space-y-24 px-5 py-16 sm:px-6 md:space-y-28 md:py-20">
          {/* ---------- Instituciones: volteo al entrar + inclinación con brillo ---------- */}
          {vitrina.length > 0 && (
            <section aria-labelledby="ins-t">
              <p className="fx-reveal text-sm font-bold uppercase tracking-[.2em] text-[#0f8b8d]">Ya contratan con Enlace</p>
              <h2 id="ins-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-bold tracking-[-0.02em] md:text-5xl md:leading-[1.08]">Las instituciones que cuidan al país buscan su equipo aquí</h2>
              <p className="fx-reveal mt-3 max-w-2xl text-lg text-muted-foreground">Toca una para conocer la institución, lo que dicen de ella y todas sus vacantes.</p>
              <ul data-fx-seen className="fx-cards mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
                {vitrina.map((h, i) => {
                  const grande = i === 0;
                  const t = TIPOS_SALUD.find((x) => x.id === h.polo)?.nombre;
                  return (
                    <li key={h.nombre} className={`fx-flip ${grande ? "col-span-2 md:row-span-2" : ""}`} style={{ animationDelay: `${(i % 8) * 80}ms` }}>
                      <Link to="/empresa/$id" params={{ id: slug(h.nombre) }} className="fx-tilt group flex h-full w-full flex-col overflow-hidden rounded-3xl border border-border bg-surface text-left shadow-[0_18px_40px_-30px_rgba(11,59,68,.55)]">
                        <span className="relative block overflow-hidden">
                          <PostalSalud tipo={h.polo} className={`block w-full transition-transform duration-700 group-hover:scale-105 ${grande ? "h-40 md:h-64" : "h-24 md:h-28"}`} />
                          <span className={`absolute left-2.5 top-2.5 drop-shadow-[0_6px_12px_rgba(11,59,68,.45)] transition-transform duration-500 group-hover:rotate-[20deg] ${grande ? "size-16 md:size-20" : "size-12"}`} title={h.aliado ? "Institución aliada · registrada en Enlace" : "Enlace Salud"}><SelloSalud aliado={h.aliado} className="size-full" /></span>
                          <span className="absolute right-3 top-3 rounded-full bg-[#0b3b44] px-2.5 py-1 text-xs font-extrabold text-white shadow-md">{h.n} {h.n === 1 ? "vacante" : "vacantes"}</span>
                          {grande && <span className="absolute bottom-3 left-3 rounded-full bg-[#0b3b44] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-md">La que más contrata</span>}
                        </span>
                        <span className={`flex flex-1 flex-col gap-2 ${grande ? "p-5 md:p-7" : "p-4 md:p-5"}`}>
                          <span className={`font-extrabold leading-snug ${grande ? "text-xl md:text-3xl md:leading-tight" : "line-clamp-2"}`}>{h.nombre}</span>
                          <span className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3.5 shrink-0" aria-hidden="true" />{t} · {h.provincia}</span>
                          {h.aliado && <span className="w-fit rounded-full bg-gradient-to-r from-[#b8f0e0] to-[#d9fbf0] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#0b3b44] ring-1 ring-[#0f8b8d]/25">Institución aliada</span>}
                          <span className="flex flex-wrap gap-1.5" aria-label="Áreas en las que contrata">
                            {h.top.slice(0, grande ? 4 : 3).map((a) => <IconoOficio key={a} area={a} className={grande ? "size-10" : "size-7 rounded-xl"} />)}
                            {grande && <span className="ml-1 self-center text-sm text-muted-foreground">{h.top.map((a) => AREAS_SALUD.find((x) => x.id === a)?.nombre).join(" · ")}</span>}
                          </span>
                          {grande && h.puestos.length > 0 && (
                            <span className="mt-3 hidden flex-col gap-2 md:flex">
                              <span className="text-xs font-bold uppercase tracking-[.2em] text-[#0f8b8d]">Está buscando</span>
                              {h.puestos.map((p) => <span key={p} className="flex items-center gap-2 rounded-2xl bg-background px-3.5 py-2.5 text-[15px] font-semibold"><Plus className="size-4 shrink-0 text-[#0f8b8d]" strokeWidth={2.5} aria-hidden="true" />{p}</span>)}
                            </span>
                          )}
                          <span className={`mt-auto flex items-center justify-between gap-2 pt-2 text-sm font-extrabold text-[#0f8b8d] ${grande ? "" : "translate-y-1 opacity-80 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100"}`}>
                            Ver perfil y vacantes
                            <span className="grid size-8 place-items-center rounded-full bg-[#e6fbf5] transition-colors duration-300 group-hover:bg-[#0f8b8d] group-hover:text-white"><ArrowRight className="size-4" aria-hidden="true" /></span>
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <DirectorioSector empresas={directorio} nombrePolo={(id) => TIPOS_SALUD.find((t) => t.id === id)?.nombre} Sello={SelloSalud} aliadoTexto="Institución aliada" sector="salud" boton="Ver todas las instituciones de salud" />
            </section>
          )}

          {/* ---------- Signos vitales: anillos que se cierran y barra que se llena con el scroll ---------- */}
          <section aria-labelledby="vit-t" className="relative overflow-hidden rounded-[36px] bg-gradient-to-br from-white to-[#eaf8f4] px-5 py-12 ring-1 ring-[#0f8b8d]/10 sm:px-8 md:px-12 md:py-14">
            <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-[#b8f0e0]/60 blur-[90px]" />
            <div className="relative grid gap-10 lg:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)] lg:items-center">
              <div>
                <p className="fx-reveal inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.2em] text-[#0f8b8d]"><Activity className="size-4" aria-hidden="true" /> Signos vitales del talento en salud</p>
                <h2 id="vit-t" className="fx-reveal mt-3 text-balance text-3xl font-bold tracking-[-0.02em] text-[#0b3b44] md:text-[2.6rem] md:leading-[1.1]">El país necesita más gente que cuide. Sobre todo en enfermería.</h2>
                <p className="fx-reveal mt-4 text-lg leading-relaxed text-[#46646b]">El primer censo del personal de salud contó a quienes trabajan en hospitales, clínicas y centros públicos y privados: <b className="text-[#0b3b44]">{fmt(CENSO_SALUD.trabajadores)} personas</b>.</p>
                <a href="#vacantes" onClick={() => filtrar({ area: "enfermeria", tipo: undefined, empresa: undefined })} className="fx-reveal fx-btn mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-[#0b3b44] px-6 font-semibold text-white"><Syringe className="size-4" aria-hidden="true" /> Ver vacantes de enfermería</a>
                <p className="fx-reveal mt-4 text-xs text-[#8aa3a8]">Fuente: Primer Censo de Recursos Humanos en Salud, Ministerio de Salud Pública con PNUD, OPS/OMS y ONE (diciembre 2025).</p>
              </div>
              <div data-scrub className="grid gap-4 sm:grid-cols-3">
                {[
                  { t: "son personal médico", v: CENSO_SALUD.medicosPct, c: "#0f8b8d" },
                  { t: "son personal de enfermería", v: CENSO_SALUD.enfermeriaPct, c: "#d9485f" },
                  { t: "son mujeres", v: CENSO_SALUD.mujeresPct, c: "#7c3aed" },
                ].map((x) => (
                  <div key={x.t} className="fx-reveal sa-cristal flex flex-col items-center rounded-3xl p-5 text-center">
                    <svg viewBox="0 0 36 36" className="size-28 -rotate-90" aria-hidden="true">
                      <circle cx="18" cy="18" r="15.9155" fill="none" stroke={x.c} strokeOpacity=".12" strokeWidth="2.6" />
                      <circle cx="18" cy="18" r="15.9155" fill="none" stroke={x.c} strokeWidth="2.6" strokeLinecap="round" pathLength={100} className="sa-anillo" style={{ "--v": x.v } as Css} />
                    </svg>
                    <p className="-mt-[4.6rem] mb-10 text-2xl font-bold tabular-nums" style={{ color: x.c }}>{x.v}%</p>
                    <p className="text-sm font-medium text-[#46646b]">{x.t}</p>
                  </div>
                ))}
                <div className="fx-reveal sa-cristal rounded-3xl p-5 sm:col-span-3 md:p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-3xl font-bold tabular-nums text-[#d9485f]"><span data-count={CENSO_SALUD.faltanEnfermeria} data-fmt="miles">{fmt(CENSO_SALUD.faltanEnfermeria)}</span></p>
                    <p className="text-sm font-semibold text-[#0b3b44]">profesionales de enfermería faltan para la meta</p>
                  </div>
                  <div className="mt-4 space-y-2.5 text-sm">
                    <div><div className="mb-1 flex justify-between text-[#46646b]"><span>Hoy</span><span className="font-semibold text-[#0b3b44]">{CENSO_SALUD.densidadEnfermeria} por cada 10,000 habitantes</span></div><div className="sa-barra h-2.5 overflow-hidden rounded-full bg-[#d9485f]/10" style={{ "--v": CENSO_SALUD.densidadEnfermeria / CENSO_SALUD.metaEnfermeria } as Css}><span className="bg-[#d9485f]" /></div></div>
                    <div><div className="mb-1 flex justify-between text-[#46646b]"><span>Meta</span><span className="font-semibold text-[#0b3b44]">{CENSO_SALUD.metaEnfermeria} por cada 10,000 habitantes</span></div><div className="sa-barra h-2.5 overflow-hidden rounded-full bg-[#0f8b8d]/10" style={{ "--v": 1 } as Css}><span className="bg-gradient-to-r from-[#0f8b8d] to-[#38c9a8]" /></div></div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ---------- Vacantes: título que se enciende + filtros ---------- */}
          <section id="vacantes" aria-labelledby="vac-t" className="scroll-mt-24">
            <p className="fx-reveal text-sm font-bold uppercase tracking-[.2em] text-[#0f8b8d]">Vacantes de salud</p>
            <h2 id="vac-t" data-scrub="steps" aria-label={PALABRAS.join(" ")} className="fx-words mt-2 max-w-4xl text-balance text-4xl font-extrabold tracking-tight md:text-6xl md:leading-[1.04]" style={{ "--n": PALABRAS.length } as Css}>
              {PALABRAS.map((w, i) => <span key={i} aria-hidden="true" style={{ "--i": i } as Css} className={i >= 6 ? "text-[#0f8b8d]" : undefined}>{w}{" "}</span>)}
            </h2>
            <p className="fx-reveal mt-3 text-muted-foreground">{nClinicas} de estas vacantes son de puestos clínicos; las demás son de facturación, recepción, administración y servicios dentro de instituciones de salud.</p>

            <div className="mt-8 space-y-4">
              <div>
                <p className="mb-2 text-sm font-bold">Tipo de institución</p>
                <div role="group" aria-label="Tipo de institución" className="flex flex-wrap gap-2">
                  <Chip activo={!s.tipo} onClick={() => filtrar({ tipo: undefined, area: undefined, empresa: undefined })}>Todas <b className="opacity-60">{filas.length}</b></Chip>
                  {TIPOS_SALUD.filter((t) => porTipo.get(t.id)).map((t) => (
                    <Chip key={t.id} activo={s.tipo === t.id} onClick={() => filtrar({ tipo: s.tipo === t.id ? undefined : t.id, area: undefined, empresa: undefined })}>{t.nombre} <b className="opacity-60">{porTipo.get(t.id)}</b></Chip>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-sm font-bold">Área</p>
                <div role="group" aria-label="Área" className="flex flex-wrap gap-2">
                  <Chip activo={!s.area} onClick={() => filtrar({ area: undefined, empresa: undefined })}>Todas</Chip>
                  {AREAS_SALUD.filter((a) => porArea.get(a.id)).map((a) => (
                    <Chip key={a.id} activo={s.area === a.id} onClick={() => filtrar({ area: s.area === a.id ? undefined : a.id, empresa: undefined })}>{a.nombre} <b className="opacity-60">{porArea.get(a.id)}</b></Chip>
                  ))}
                </div>
              </div>
            </div>

            {tipo && <p className="mt-6 rounded-2xl bg-[#e6fbf5] p-4 text-[15px] text-[#0b3b44]"><b>{tipo.nombre}</b> · {tipo.frase}</p>}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground" aria-live="polite">{lista.length === 1 ? "1 vacante" : `${lista.length} vacantes`}{s.empresa ? ` de ${s.empresa}` : ""}</p>
              {hayFiltro && <button type="button" onClick={() => filtrar({ tipo: undefined, area: undefined, empresa: undefined })} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#0f8b8d]"><X className="size-4" aria-hidden="true" /> Quitar filtros</button>}
            </div>

            {lista.length > 0 ? (
              <ul className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {lista.slice(0, visibles).map((v, i) => (
                  <li key={v.id} className="fx-reveal" style={{ "--fx-d": `${(i % 3) * 90}ms` } as Css}>
                    <Link to="/vacantes/$id" params={{ id: v.id }} className="group flex h-full gap-4 rounded-3xl border border-border bg-surface p-5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-30px_rgba(11,59,68,.55)]">
                      <IconoOficio area={v.areaS} />
                      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <span className="font-extrabold leading-snug group-hover:text-[#0f8b8d]">{v.titulo}</span>
                        <span className="truncate text-sm text-muted-foreground">{v.confidencial ? "Institución confidencial" : v.empresa}</span>
                        <span className="mt-1 flex flex-wrap gap-1.5 text-xs">
                          <span className="rounded-full bg-[#e6fbf5] px-2.5 py-1 font-semibold text-[#0b3b44]">{v.provincia}</span>
                          {v.salario && <span className="rounded-full bg-[#e6f4ec] px-2.5 py-1 font-semibold text-[#0b5e33]">{v.salario}</span>}
                          <span className="rounded-full bg-muted px-2.5 py-1 font-semibold text-muted-foreground">{hace(v.creado)}</span>
                        </span>
                        <span className="mt-auto pt-2 text-sm font-extrabold text-[#0f8b8d]">Ver y aplicar gratis <ArrowRight className="inline size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4 rounded-3xl bg-[#0b3b44] p-7 text-white">
                <p className="text-xl font-extrabold">Aún no hay vacantes con estos filtros</p>
                <p className="mt-2 max-w-xl text-white/80">¿Tienes una clínica, un laboratorio o una farmacia? Publica gratis y sé la primera institución que el talento de la salud va a ver aquí.</p>
                <Link to="/empresas" className="fx-btn mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#0f8b8d] px-5 font-semibold text-white">Publicar gratis <ArrowRight className="size-4" aria-hidden="true" /></Link>
              </div>
            )}
            {lista.length > visibles && (
              <div className="mt-6 text-center"><button type="button" onClick={() => setVisibles((n) => n + POR_PAGINA)} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#0b3b44] px-6 font-extrabold text-white">Ver más vacantes ({lista.length - visibles})</button></div>
            )}
          </section>

          {/* ---------- Alertas: bloque menta con campana que suena ---------- */}
          <AlertaSector coleccion="salud" nombre="Enlace Salud" Simbolo={SimboloSalud} fondo="#d6f5ec" frase="Recibe en tu correo las vacantes nuevas de hospitales, clínicas, laboratorios y farmacias." />

          {/* ---------- Para quien recluta: entradas desde los lados + sello que gira + pasos que se encienden ---------- */}
          <section id="reclutadores" aria-labelledby="rec-t" className="relative scroll-mt-24 overflow-hidden rounded-[36px] bg-[linear-gradient(140deg,#0b3b44,#0f5a63)] px-5 py-12 text-white sm:px-8 md:px-12 md:py-16">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-[#38c9a8]/25 blur-[100px]" />
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -bottom-32 right-0 size-96 rounded-full bg-[#b8f0e0]/15 blur-[100px] [animation-delay:-7s]" />
            <div className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,.65fr)]">
              <div className="fx-reveal fx-left min-w-0">
                <p className="text-sm font-extrabold uppercase tracking-widest text-[#8ee8cf]">Para quien recluta en salud</p>
                <h2 id="rec-t" className="mt-3 text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">¿Reclutas para un hospital, una clínica, un laboratorio o una farmacia? Esto es contigo.</h2>
                <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/90">Sabes lo difícil que es cubrir un turno de enfermería o encontrar un bioanalista para fines de semana. Publica <b className="text-white">cada vacante</b> en Enlace Salud: llega a candidatos de todo el país y no te cuesta nada. Y si <b className="text-white">registras tu institución</b>, ganas el sello menta de <b className="text-[#8ee8cf]">Institución aliada</b> y sales primero en esta vitrina y en el directorio.</p>
                <dl className="mt-7 flex flex-wrap gap-3">
                  <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15"><dt className="sr-only">Instituciones que publican</dt><dd className="text-3xl font-extrabold tabular-nums text-[#8ee8cf]"><span data-count={directorio.length}>{directorio.length}</span></dd><dd className="text-sm text-white/80">instituciones de salud ya publican</dd></div>
                  <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15"><dt className="sr-only">Vacantes abiertas</dt><dd className="text-3xl font-extrabold tabular-nums text-[#8ee8cf]"><span data-count={filas.length}>{filas.length}</span></dd><dd className="text-sm text-white/80">vacantes de salud abiertas hoy</dd></div>
                  <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15"><dt className="sr-only">Costo</dt><dd className="text-3xl font-extrabold text-[#8ee8cf]">RD$0</dd><dd className="text-sm text-white/80">por publicar, siempre</dd></div>
                </dl>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to="/empresas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 font-semibold text-[#0b3b44]"><UserPlus className="size-4" aria-hidden="true" /> Registrar mi institución gratis</Link>
                  <a href={`mailto:${CORREO_EMPRESAS}?subject=${encodeURIComponent("Quiero publicar vacantes de mi institución en Enlace Salud")}`} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20"><Mail className="size-4" aria-hidden="true" /> Escríbenos</a>
                </div>
                <p className="mt-4 text-sm text-white/80">¿Tienes varias vacantes a la vez? Envía el listado o el flyer a <a href={`mailto:${CORREO_INFO}`} className="font-bold text-[#8ee8cf] underline underline-offset-4">{CORREO_INFO}</a> y lo publicamos por ti.</p>
              </div>
              <div className="fx-reveal fx-right flex flex-col items-center gap-4 text-center">
                <div className="relative">
                  <div aria-hidden="true" className="absolute inset-0 scale-110 rounded-full bg-[#b8f0e0]/30 blur-2xl" />
                  <SelloSalud aliado gira className="relative size-56 drop-shadow-[0_24px_50px_rgba(0,0,0,.45)] md:size-64" />
                </div>
                <p className="max-w-xs text-sm text-white/85"><b className="text-white">El sello menta de Institución aliada</b> es solo para las instituciones que registran su cuenta en Enlace.</p>
              </div>
            </div>

            <div data-scrub="steps" className="fx-steps relative mt-14" style={{ "--n": 3 } as Css}>
              <div aria-hidden="true" className="fx-track !bg-white/15"><span /></div>
              <ol className="relative grid gap-5 md:grid-cols-3">
                {[
                  { I: UserPlus, t: "Registra tu institución", sub: "Gratis, en 2 minutos", c: "#0f8b8d", items: ["Crea la cuenta de tu hospital, clínica, laboratorio o farmacia.", "Completa tu perfil: quiénes son, dónde están y por qué trabajar con ustedes."] },
                  { I: Send, t: "Publica tus vacantes", sub: "Todas las que tengas", c: "#38a3a5", items: ["Medicina, enfermería, bioanálisis, farmacia, imágenes, facturación…", "Di el turno y el salario: las vacantes claras reciben más aplicaciones."] },
                  { I: Inbox, t: "Recibe candidatos", sub: "Y vuelve por más", c: "#0f7a43", items: ["Las aplicaciones te llegan a tu panel.", "Ganas el sello de Institución aliada y tus vacantes salen en nuestras redes."] },
                ].map((p, i) => (
                  <li key={p.t} className="fx-step relative rounded-3xl bg-white p-6 pl-16 text-[#0b3b44] md:pl-6 md:pt-16" style={{ "--i": i, "--c": p.c } as Css}>
                    <span aria-hidden="true" className="fx-dot absolute left-4 top-6 size-[22px] rounded-full ring-4 ring-white md:left-1/2 md:top-4 md:-translate-x-1/2" />
                    <div className="flex items-center gap-3">
                      <span className="grid size-12 shrink-0 place-items-center rounded-2xl text-white" style={{ background: p.c }}><p.I className="size-5" aria-hidden="true" /></span>
                      <div><h3 className="text-xl font-extrabold leading-tight">{i + 1}. {p.t}</h3><p className="text-sm font-bold" style={{ color: p.c }}>{p.sub}</p></div>
                    </div>
                    <ul className="mt-4 space-y-2.5 text-[15px] leading-relaxed text-[#3b4a63]">
                      {p.items.map((it) => <li key={it} className="flex gap-2"><Check className="mt-1 size-4 shrink-0" style={{ color: p.c }} aria-hidden="true" /><span>{it}</span></li>)}
                    </ul>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* ---------- Talento: cortina que se levanta + íconos que entran girando ---------- */}
          <section aria-labelledby="tal-t">
            <p className="fx-reveal text-sm font-bold uppercase tracking-[.2em] text-[#0f8b8d]">Para quien cuida</p>
            <h2 id="tal-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-bold tracking-[-0.02em] md:text-5xl md:leading-[1.08]">Cuidas a todo el mundo. Aquí te cuidamos la búsqueda.</h2>
            <p className="fx-reveal mt-3 max-w-2xl text-lg text-muted-foreground">Herramientas gratis para que llegues mejor preparado a tu próxima entrevista en un hospital, una clínica o un laboratorio.</p>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[
                { I: Users, t: "Banco de Talento", d: "Médicos, enfermeras, bioanalistas y farmacéuticos se inscriben para que las instituciones los encuentren aunque hoy no haya una vacante abierta.", to: "/banco-de-talento" as const, b: "Inscribirme gratis" },
                { I: FileText, t: "Tu CV, claro y en PDF", d: "Pon tu exequátur, tus rotaciones y tus turnos donde se vean. Lo creas gratis y aplicas desde aquí.", to: "/cv" as const, b: "Crear mi CV" },
                { I: BadgeCheck, t: "Insignias de competencias", d: "Servicio al paciente, trabajo en equipo, manejo del estrés: demuestra lo que sabes y llévalo en tu CV.", to: "/insignias" as const, b: "Ver insignias" },
                { I: Mic, t: "Listo para la entrevista", d: "Preguntas reales, cómo hablar de turnos y de salario, y cómo calmar los nervios antes de la entrevista.", to: "/entrevista" as const, b: "Prepararme" },
                { I: Calculator, t: "Cuentas claras", d: "Calcula tu salario neto, tu regalía y tu liquidación. Con guardias y turnos, saber cuánto llega al bolsillo lo cambia todo.", to: "/herramientas" as const, b: "Calcular" },
                { I: ShieldCheck, t: "Nadie serio te cobra", d: "Si te piden dinero por una entrevista, un curso o un uniforme, es estafa. Revisa cualquier oferta antes de ir.", to: "/herramientas/verificar-oferta" as const, b: "Verificar una oferta" },
              ].map(({ I, t, d, to, b }, i) => (
                <article key={t} className="fx-reveal fx-wipe sa-wipe flex flex-col rounded-3xl border border-border bg-surface p-6" style={{ "--fx-d": `${(i % 3) * 110}ms` } as Css}>
                  <span className="ent-ico grid size-12 place-items-center rounded-2xl bg-gradient-to-br from-[#0f8b8d] to-[#38c9a8] text-white"><I className="size-6" aria-hidden="true" /></span>
                  <h3 className="mt-4 text-xl font-extrabold">{t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{d}</p>
                  <Link to={to} className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-extrabold text-[#0f8b8d]">{b} <ArrowRight className="size-4" aria-hidden="true" /></Link>
                </article>
              ))}
            </div>
          </section>

          {/* ---------- Cierre: zoom que se abre ---------- */}
          <section data-scrub className="fx-zoom relative overflow-hidden bg-[linear-gradient(135deg,#0f8b8d,#38c9a8)] px-7 py-10 text-white md:px-12 md:py-14">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-white/25 blur-[90px]" />
            <div className="relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="fx-zoom-text">
                <p className="text-sm font-extrabold uppercase tracking-widest text-[#8ee8cf]">Gratis para todos</p>
                <h2 className="mt-2 text-balance text-3xl font-extrabold tracking-tight md:text-4xl">Quien cuida merece un buen trabajo</h2>
                <p className="mt-3 max-w-xl text-lg text-white/80">Publica tu vacante de salud sin pagar un peso, o inscríbete para que los hospitales, clínicas y laboratorios del país te encuentren.</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link to="/empresas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 font-semibold text-[#0b3b44]">Publicar gratis <ArrowRight className="size-4" aria-hidden="true" /></Link>
                  <Link to="/banco-de-talento" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20"><Ambulance className="size-4" aria-hidden="true" /> Unirme al Banco de Talento</Link>
                </div>
              </div>
              <div aria-hidden="true" className="fx-zoom-art relative mx-auto hidden size-44 place-items-center md:grid">
                <svg viewBox="0 0 200 200" className="fx-orbit absolute inset-0 size-full"><circle cx="100" cy="100" r="94" fill="none" stroke="#ffffff" strokeOpacity=".6" strokeWidth="2" strokeDasharray="4 10" /></svg>
                <SimboloSalud className="relative size-36 drop-shadow-[0_20px_40px_rgba(11,59,68,.35)]" />
              </div>
            </div>
          </section>
        </main>
      </div>
      <div className="relative z-10"><Footer /></div>
    </div>
  );
}

function Chip({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={activo} onClick={onClick} className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ring-1 transition duration-300 ${activo ? "bg-[#0b3b44] text-white ring-[#0b3b44] shadow-[0_8px_20px_-10px_rgba(11,59,68,.8)]" : "bg-surface text-foreground ring-border hover:-translate-y-0.5 hover:ring-[#0f8b8d]/50"}`}>{children}</button>
  );
}
