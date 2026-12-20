import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Activity, Ambulance, ArrowRight, BadgeCheck, BellRing, Calculator, Check, ClipboardList, FileText, HandHeart, HeartPulse, Hospital, Inbox, Mail, MapPin, Mic, Microscope, PersonStanding, Pill, Plus, ScanLine, Send, ShieldCheck, Smile, Stethoscope, Syringe, UserPlus, Users, Wrench, X, type LucideIcon } from "lucide-react";

import { AlertaSector } from "@/components/site/AlertaSector";
import { DirectorioSector } from "@/components/site/DirectorioSector";
import { LatidoPortada, PostalSalud, SelloSalud, SimboloSalud } from "@/components/site/EscenaSalud";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { slug } from "@/lib/empleos";
import { useAliadas } from "@/lib/aliadas";
import { claveEmpresa, historialEmpresas, NOMBRE_GENERICO } from "@/lib/historial";
import { CONSULTORA } from "@/lib/motivar-empresas";
import { iniciarFx } from "@/lib/fx-pagina";
import { imagenLanding, metaImagen } from "@/lib/og-meta";
import { AREAS_SALUD, CENSO_SALUD, OFICIOS_SALUD, TIPOS_SALUD, areaSaludDe, esSalud, tipoSaludDe } from "@/lib/salud";
import { CORREO_EMPRESAS, CORREO_INFO, publicadasCompartidas, hace, SITIO, type Vacante } from "@/lib/vacantes";
import { useAhora } from "@/lib/reloj";

type Busqueda = { tipo?: string; area?: string; empresa?: string };
const str = (v: unknown, max = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
type Css = CSSProperties & Record<`--${string}`, string | number>;
type Fila = Vacante & { tipoS: string; areaS: string };

const POR_PAGINA = 24;
const TITULO = "Empleos en salud en República Dominicana: hospitales, clínicas, laboratorios y farmacias | Enlace Salud";
const DESC = "Vacantes de medicina, enfermería, bioanálisis, farmacia, imágenes y terapias en hospitales, clínicas, laboratorios y farmacias de República Dominicana. Gratis para candidatos y para instituciones.";

export const Route = createFileRoute("/salud")({
  validateSearch: (s: Record<string, unknown>): Busqueda => ({ tipo: str(s["tipo"], 30), area: str(s["area"], 30), empresa: str(s["empresa"], 100) }),
  loader: async ({ context }) => {
    const [todas, hist] = await Promise.all([publicadasCompartidas(context.queryClient).catch(() => [] as Vacante[]), historialEmpresas(context.queryClient)]);
    const filas: Fila[] = todas.filter(esSalud).map((v) => ({ ...v, tipoS: tipoSaludDe(v), areaS: areaSaludDe(v) }));
    // Instituciones de salud que publicaron en el último año: salen aunque hoy no tengan vacantes abiertas (20 dic, pedido de Kim).
    const historial = hist.filter((h) => !NOMBRE_GENERICO.test(h.empresa) && !CONSULTORA.test(h.empresa) && esSalud({ empresa: h.empresa, area: "", titulo: "" }));
    return { filas, historial };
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
  medicina: { I: Stethoscope, c: "#0f8b8d" }, enfermeria: { I: Syringe, c: "#be185d" }, bioanalisis: { I: Microscope, c: "#1d4ed8" },
  farmacia: { I: Pill, c: "#0f7a43" }, imagenes: { I: ScanLine, c: "#6d28d9" }, odontologia: { I: Smile, c: "#0e7490" },
  terapia: { I: PersonStanding, c: "#c2410c" }, cuidado: { I: HandHeart, c: "#e11d48" }, administracion: { I: ClipboardList, c: "#061826" },
  servicios: { I: Wrench, c: "#475569" },
};
function IconoOficio({ area, className = "size-12" }: { area: string; className?: string }) {
  const { I, c } = ICONO_AREA[area] ?? ICONO_AREA.servicios!;
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-2xl text-white shadow-[0_10px_20px_-10px_rgba(6,24,38,.6)] ${className}`} style={{ backgroundColor: c }}><I className="size-[48%]" strokeWidth={2.2} /></span>;
}

const PALABRAS = "Cuidar es un trabajo de verdad. Aquí está el tuyo.".split(" ");
const RUEDA = ["enfermería.", "medicina.", "bioanálisis.", "farmacia.", "terapias.", "enfermería."];
const fmt = (n: number) => n.toLocaleString("en-US");

/** Credenciales de la portada: las tres profesiones clínicas con más vacantes hoy, con su color. */
const PROFESIONES: Record<string, { t: string; s: string; I: LucideIcon; c: string; c2: string }> = {
  enfermeria: { t: "Enfermería", s: "Hospitales y clínicas", I: Syringe, c: "#d9485f", c2: "#ff8a7a" },
  medicina: { t: "Medicina", s: "General y especialistas", I: Stethoscope, c: "#0f8b8d", c2: "#2ee6c1" },
  bioanalisis: { t: "Bioanálisis", s: "Laboratorios clínicos", I: Microscope, c: "#2563eb", c2: "#7fd8ff" },
  farmacia: { t: "Farmacia", s: "Farmacias y cadenas", I: Pill, c: "#16a34a", c2: "#6ee7a8" },
  imagenes: { t: "Imágenes", s: "Radiología y sonografía", I: ScanLine, c: "#7c3aed", c2: "#c4b5fd" },
  terapia: { t: "Terapias", s: "Fisioterapia, nutrición y psicología", I: PersonStanding, c: "#ea7a2b", c2: "#fdba74" },
  odontologia: { t: "Odontología", s: "Consultorios y centros dentales", I: Smile, c: "#0891b2", c2: "#67e8f9" },
  cuidado: { t: "Cuidado", s: "Apoyo clínico y adultos mayores", I: HandHeart, c: "#e11d74", c2: "#f9a8d4" },
};
const POSICION = [{ x: "0%", y: "6%", r: -6 }, { x: "26%", y: "34%", r: 3 }, { x: "4%", y: "62%", r: -2 }];

function Salud() {
  // La hora con que se calculan los tiempos («hace 3 h», «Nueva»…): la de la página al conectarla; después, la real (ver lib/reloj).
  const ahora = useAhora();
  const { filas, historial } = Route.useLoaderData();
  const { esAliada } = useAliadas();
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
  // «n»: vacantes abiertas hoy; «total»: las que publicó en el último año (abiertas y cerradas).
  const directorio = useMemo(() => {
    const m = new Map<string, { nombre: string; n: number; total: number; polo: string; aliado: boolean; areas: Map<string, number>; puestos: string[]; provincia: string }>();
    filas.forEach((v) => {
      if (!v.empresa || v.confidencial || /no indicada|confidencial/i.test(v.empresa)) return;
      const h = m.get(v.empresa) ?? { nombre: v.empresa, n: 0, total: 0, polo: v.tipoS, aliado: false, areas: new Map<string, number>(), puestos: [], provincia: v.provincia };
      h.n++; if (esAliada(v.empresa, v.fuente)) h.aliado = true;
      if (h.puestos.length < 3 && !h.puestos.includes(v.titulo)) h.puestos.push(v.titulo); h.areas.set(v.areaS, (h.areas.get(v.areaS) ?? 0) + 1); m.set(v.empresa, h);
    });
    // Historial: suma lo publicado en el año a la misma institución («FarmaValue RD S. R. L.» = «FarmaValue»)
    // y agrega las que hoy no tienen vacantes abiertas (CEDIMAT…), para que no desaparezcan de la sección.
    const porClave = new Map([...m.values()].map((h) => [claveEmpresa(h.nombre), h]));
    historial.forEach((e) => {
      const k = claveEmpresa(e.empresa);
      let h = porClave.get(k);
      if (!h) {
        h = { nombre: e.empresa, n: 0, total: 0, polo: tipoSaludDe({ empresa: e.empresa, titulo: e.titulos[0] ?? "" }), aliado: esAliada(e.empresa), areas: new Map<string, number>(), puestos: [], provincia: e.provincia };
        e.titulos.forEach((t) => { const a = areaSaludDe({ titulo: t }); h!.areas.set(a, (h!.areas.get(a) ?? 0) + 1); });
        porClave.set(k, h); m.set(e.empresa, h);
      } else if (esAliada(e.empresa)) h.aliado = true;
      h.total += e.total;
    });
    m.forEach((h) => { h.total = Math.max(h.total, h.n); });
    return [...m.values()].map((h) => ({ ...h, top: [...h.areas.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([a]) => a) }));
  }, [filas, historial, esAliada]);
  // Vitrina: la que más contrata hoy en grande; luego las aliadas y después las demás, de más a menos vacantes
  // publicadas en el año (así una institución grande sigue en su lugar aunque hoy no tenga vacantes abiertas).
  const vitrina = useMemo(() => {
    const base = [...directorio].sort((a, b) => b.n - a.n || b.total - a.total);
    const [primera, ...resto] = base;
    return primera ? [primera, ...resto.sort((a, b) => Number(b.aliado) - Number(a.aliado) || b.total - a.total || b.n - a.n)].slice(0, 13) : [];
  }, [directorio]);
  const recientes = useMemo(() => [...filas].filter((v) => !v.confidencial && !/confidencial/i.test(v.empresa)).sort((a, b) => b.creado.localeCompare(a.creado)).slice(0, 3), [filas]);
  const porAreaTotal = useMemo(() => { const m = new Map<string, number>(); filas.forEach((v) => m.set(v.areaS, (m.get(v.areaS) ?? 0) + 1)); return m; }, [filas]);
  // Siempre enfermería primero (es la que más falta en el país); luego las dos profesiones clínicas con más vacantes hoy.
  const credenciales = useMemo(() => {
    const resto = Object.keys(PROFESIONES).filter((a) => a !== "enfermeria").sort((a, b) => (porAreaTotal.get(b) ?? 0) - (porAreaTotal.get(a) ?? 0)).slice(0, 2);
    return ["enfermeria", ...resto].map((area, i) => ({ area, ...PROFESIONES[area]!, ...POSICION[i]! }));
  }, [porAreaTotal]);
  const tipo = TIPOS_SALUD.find((t) => t.id === s.tipo);
  const hayFiltro = !!(s.tipo || s.area || s.empresa);
  const nClinicas = filas.filter((v) => ["enfermeria", "medicina", "bioanalisis", "imagenes", "farmacia", "terapia", "odontologia", "cuidado"].includes(v.areaS)).length;

  return (
    <div ref={raiz} className="min-h-screen bg-[#061826] text-foreground">
      <Header />

      {/* ---------- Portada «Credenciales»: rejilla de monitor, latido luminoso y credenciales de hospital que caen colgadas ---------- */}
      <section data-fx-stack-first data-fx-depth className="relative overflow-hidden bg-[radial-gradient(70%_80%_at_78%_30%,#0d3b4f_0%,#061826_65%)] text-white">
        <div aria-hidden="true" className="sa-rejilla pointer-events-none absolute inset-0" />
        <div aria-hidden="true" className="fx-depth-back pointer-events-none absolute inset-x-0 top-[58%] h-56 md:top-[52%] md:h-64"><LatidoPortada className="size-full" /></div>

        <div className="relative mx-auto max-w-6xl px-5 pb-12 pt-12 sm:px-6 md:pt-16">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)] lg:items-center">
            <div className="min-w-0">
              <p className="fx-up inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.22em] text-[#2ee6c1]"><span className="sa-punto size-2 rounded-full bg-[#2ee6c1]" /> Enlace Salud · Gratis</p>
              <h1 className="fx-up mt-5 text-balance text-[2.6rem] font-extrabold leading-[1.03] tracking-[-0.025em] [animation-delay:.1s] sm:text-6xl lg:text-[4.4rem]">
                Aquí trabaja la gente que <span className="bg-gradient-to-r from-[#2ee6c1] to-[#7fd8ff] bg-clip-text text-transparent">cuida al país.</span>
              </h1>
              <p className="fx-up mt-6 max-w-xl text-lg leading-relaxed text-[#b9cfd8] [animation-delay:.22s]">Hospitales, clínicas, laboratorios y farmacias de toda la República Dominicana publican sus vacantes aquí. Médicos, enfermeras y bioanalistas las encuentran primero.</p>
              <div className="fx-up mt-8 flex flex-wrap gap-3 [animation-delay:.34s]">
                <a href="#vacantes" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#2ee6c1] px-6 font-bold text-[#061826] shadow-[0_14px_30px_-14px_rgba(46,230,193,.9)]">Ver {filas.length} vacantes de salud <ArrowRight className="size-4" aria-hidden="true" /></a>
                <a href="#alertas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl px-5 font-bold text-white ring-1 ring-white/25 hover:bg-white/10"><BellRing className="size-4" aria-hidden="true" /> Activar alertas</a>
                <Link to="/empresas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl px-5 font-bold text-white ring-1 ring-white/25 hover:bg-white/10"><Hospital className="size-4" aria-hidden="true" /> Publicar gratis</Link>
              </div>
            </div>

            {/* Credenciales por profesión (con las vacantes reales de hoy) */}
            <div className="fx-depth-front relative mx-auto h-[25rem] w-full max-w-[26rem] sm:h-[34rem]" aria-label="Vacantes de hoy por profesión">
              {credenciales.map((c, i) => (
                <a key={c.area} href="#vacantes" onClick={() => filtrar({ area: c.area, tipo: undefined, empresa: undefined })}
                  className="sa-credencial absolute block w-[16.5rem] overflow-hidden rounded-[22px] bg-white text-[#0b2535] shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)] transition-shadow hover:shadow-[0_40px_80px_-24px_rgba(46,230,193,.6)] sm:w-[19rem]"
                  style={{ left: c.x, top: c.y, zIndex: i + 1, "--r": `${c.r}deg`, animationDelay: `${.4 + i * .22}s, ${1.6 + i * .7}s` } as Css}>
                  <span aria-hidden="true" className="absolute -top-28 left-1/2 h-28 w-1 -translate-x-1/2 bg-gradient-to-b from-transparent to-[#2ee6c1]" />
                  <span className="flex h-11 items-center justify-between px-4 text-[11px] font-bold uppercase tracking-[.2em] text-white" style={{ background: `linear-gradient(90deg, ${c.c}, ${c.c2})` }}>Credencial<span aria-hidden="true" className="h-2 w-11 rounded-full bg-white/40" /></span>
                  <span className="flex items-center gap-4 px-4 pb-3 pt-4">
                    <span className="grid size-14 shrink-0 place-items-center rounded-2xl" style={{ background: `${c.c}18`, color: c.c }}><c.I className="size-7" aria-hidden="true" /></span>
                    <span><span className="block text-xl font-extrabold tracking-tight">{c.t}</span><span className="block text-[13px] text-[#5b7482]">{c.s}</span></span>
                  </span>
                  <span className="mx-4 mb-4 flex items-center justify-between rounded-xl bg-[#f2f7f8] px-3.5 py-2.5 text-sm font-semibold">Vacantes hoy <b className="text-xl font-extrabold tabular-nums" style={{ color: c.c }}>{porAreaTotal.get(c.area) ?? 0}</b></span>
                </a>
              ))}
            </div>
          </div>

          <dl className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { n: null, v: "#1", t: "del Caribe en turismo de salud (y #2 de América Latina)", f: "Ministerio de Salud Pública, 2026" },
              { n: CENSO_SALUD.trabajadores, v: fmt(CENSO_SALUD.trabajadores), t: "trabajadores de la salud en el país", f: "Primer Censo de RR. HH. en Salud, 2025" },
              { n: CENSO_SALUD.faltanEnfermeria, v: fmt(CENSO_SALUD.faltanEnfermeria), t: "profesionales de enfermería faltan para la meta", f: "Primer Censo de RR. HH. en Salud, 2025" },
              { n: filas.length, v: String(filas.length), t: "vacantes de salud abiertas hoy en Enlace", f: "Enlace Laboral, al momento" },
            ].map((x, i) => (
              <div key={x.t} className="fx-pop rounded-2xl bg-white/[.04] p-4 ring-1 ring-white/15 backdrop-blur-md md:p-5" style={{ animationDelay: `${.55 + i * .12}s, ${1.4 + i * .5}s` }}>
                <dt className="sr-only">{x.t}</dt>
                <dd className="text-2xl font-extrabold tabular-nums tracking-tight text-[#2ee6c1] md:text-3xl">{x.n === null ? x.v : <span data-count={x.n} data-fmt="miles">{x.v}</span>}</dd>
                <dd className="mt-1 text-xs font-medium leading-snug text-[#b9cfd8] md:text-sm">{x.t}</dd>
                <dd className="mt-2 text-[11px] text-white/45">Fuente: {x.f}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Todo lo demás se monta sobre la portada ---------- */}
      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-background">
        <div className="fx-marquee rounded-t-[40px] bg-[#2ee6c1] py-4 text-[#061826]" aria-label="Profesiones de la salud">
          <ul>
            {[...OFICIOS_SALUD, ...OFICIOS_SALUD].map((o, i) => (
              <li key={i} aria-hidden={i >= OFICIOS_SALUD.length || undefined} className="flex shrink-0 items-center gap-3 px-4 text-base font-extrabold md:text-lg">
                <Plus className="size-4 shrink-0 text-[#ff6b6b]" strokeWidth={3.5} aria-hidden="true" /> {o}
              </li>
            ))}
          </ul>
        </div>

        <main className="mx-auto max-w-6xl space-y-24 px-5 py-16 sm:px-6 md:space-y-28 md:py-20">
          {/* ---------- Instituciones: volteo al entrar + inclinación con brillo ---------- */}
          {vitrina.length > 0 && (
            <section aria-labelledby="ins-t">
              <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#0f8b8d]">Ya contratan con Enlace</p>
              <h2 id="ins-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Las instituciones que cuidan al país buscan su equipo aquí</h2>
              <p className="fx-reveal mt-3 max-w-2xl text-lg text-muted-foreground">Toca una para conocer la institución, lo que dicen de ella y todas sus vacantes.</p>
              <ul data-fx-seen className="fx-cards mt-8 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
                {vitrina.map((h, i) => {
                  const grande = i === 0;
                  const t = TIPOS_SALUD.find((x) => x.id === h.polo)?.nombre;
                  return (
                    <li key={h.nombre} className={`fx-flip ${grande ? "col-span-2 md:row-span-2" : ""}`} style={{ animationDelay: `${(i % 8) * 80}ms` }}>
                      <Link to="/empresa/$id" params={{ id: slug(h.nombre) }} className="fx-tilt group flex h-full w-full flex-col overflow-hidden rounded-3xl border border-border bg-surface text-left shadow-[0_18px_40px_-30px_rgba(6,24,38,.55)]">
                        <span className="relative block overflow-hidden">
                          <PostalSalud tipo={h.polo} className={`block w-full transition-transform duration-700 group-hover:scale-105 ${grande ? "h-40 md:h-64" : "h-24 md:h-28"}`} />
                          <span className={`absolute left-2.5 top-2.5 drop-shadow-[0_6px_12px_rgba(6,24,38,.45)] transition-transform duration-500 group-hover:rotate-[20deg] ${grande ? "size-16 md:size-20" : "size-12"}`} title={h.aliado ? "Institución aliada · registrada en Enlace" : "Enlace Salud"}><SelloSalud aliado={h.aliado} className="size-full" /></span>
                          <span className="absolute right-3 top-3 rounded-full bg-[#061826] px-2.5 py-1 text-xs font-extrabold text-white shadow-md">{h.n === 0 ? "Sin vacantes hoy" : `${h.n} ${h.n === 1 ? "vacante" : "vacantes"}`}</span>
                          {grande && <span className="absolute bottom-3 left-3 rounded-full bg-[#ff6b6b] px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-white shadow-md">La que más contrata</span>}
                        </span>
                        <span className={`flex flex-1 flex-col gap-2 ${grande ? "p-5 md:p-7" : "p-4 md:p-5"}`}>
                          <span className={`font-extrabold leading-snug ${grande ? "text-xl md:text-3xl md:leading-tight" : "line-clamp-2"}`}>{h.nombre}</span>
                          <span className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3.5 shrink-0" aria-hidden="true" />{t} · {h.provincia}</span>
                          {h.aliado && <span className="w-fit rounded-full bg-[#2ee6c1] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-[#061826]">Institución aliada</span>}
                          <span className="flex flex-wrap gap-1.5" aria-label="Áreas en las que contrata">
                            {h.top.slice(0, grande ? 4 : 3).map((a) => <IconoOficio key={a} area={a} className={grande ? "size-10" : "size-7 rounded-xl"} />)}
                            {grande && <span className="ml-1 self-center text-sm text-muted-foreground">{h.top.map((a) => AREAS_SALUD.find((x) => x.id === a)?.nombre).join(" · ")}</span>}
                          </span>
                          {grande && h.puestos.length > 0 && (
                            <span className="mt-3 hidden flex-col gap-2 md:flex">
                              <span className="text-xs font-extrabold uppercase tracking-widest text-[#0f8b8d]">Está buscando</span>
                              {h.puestos.map((p) => <span key={p} className="flex items-center gap-2 rounded-2xl bg-background px-3.5 py-2.5 text-[15px] font-semibold"><Plus className="size-4 shrink-0 text-[#ff6b6b]" strokeWidth={3} aria-hidden="true" />{p}</span>)}
                            </span>
                          )}
                          <span className={`mt-auto flex items-center justify-between gap-2 pt-2 text-sm font-extrabold text-[#0f8b8d] ${grande ? "" : "translate-y-1 opacity-80 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100"}`}>
                            {h.n === 0 ? "Conocer la institución" : "Ver perfil y vacantes"}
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

          {/* ---------- Signos vitales: monitor con barras que se llenan con el scroll ---------- */}
          <section aria-labelledby="vit-t" className="relative overflow-hidden rounded-[40px] bg-[#061826] px-5 py-12 text-white sm:px-8 md:px-12 md:py-14">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[.07]" style={{ backgroundImage: "linear-gradient(#2ee6c1 1px, transparent 1px), linear-gradient(90deg, #2ee6c1 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
            <div className="relative">
              <p className="fx-reveal inline-flex items-center gap-2 text-sm font-extrabold uppercase tracking-widest text-[#2ee6c1]"><Activity className="size-4" aria-hidden="true" /> Signos vitales del talento en salud</p>
              <h2 id="vit-t" className="fx-reveal mt-3 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">El país necesita más gente que cuide. Sobre todo en enfermería.</h2>
              <p className="fx-reveal mt-4 max-w-2xl text-lg text-white/80">El primer censo del personal de salud contó a todo el que trabaja en hospitales, clínicas y centros públicos y privados. Esto es lo que encontró.</p>
              <div data-scrub className="mt-10 grid gap-4 md:grid-cols-2">
                {[
                  { t: "son personal médico", v: CENSO_SALUD.medicosPct, c: "#2ee6c1", I: Stethoscope },
                  { t: "son personal de enfermería", v: CENSO_SALUD.enfermeriaPct, c: "#ff6b6b", I: Syringe },
                  { t: "del personal de salud son mujeres", v: CENSO_SALUD.mujeresPct, c: "#c4b5fd", I: Users },
                ].map((x) => (
                  <div key={x.t} className="fx-reveal rounded-3xl bg-white/[.06] p-5 ring-1 ring-white/10 md:p-6">
                    <div className="flex items-center gap-3"><x.I className="size-5" style={{ color: x.c }} aria-hidden="true" /><p className="text-3xl font-extrabold tabular-nums md:text-4xl" style={{ color: x.c }}>{x.v} %</p></div>
                    <p className="mt-1 text-white/80">{x.t}</p>
                    <div className="sa-barra mt-4 h-3 overflow-hidden rounded-full bg-white/10" style={{ "--v": x.v / 100 } as Css}><span style={{ background: x.c }} /></div>
                  </div>
                ))}
                <div className="fx-reveal rounded-3xl bg-[#ff6b6b] p-5 text-[#061826] md:p-6">
                  <div className="flex items-center gap-3"><HeartPulse className="sa-late size-6" aria-hidden="true" /><p className="text-3xl font-extrabold tabular-nums md:text-4xl"><span data-count={CENSO_SALUD.faltanEnfermeria} data-fmt="miles">{fmt(CENSO_SALUD.faltanEnfermeria)}</span></p></div>
                  <p className="mt-1 font-semibold">profesionales de enfermería faltan para la meta: hoy hay {CENSO_SALUD.densidadEnfermeria} por cada 10,000 habitantes y la meta es {CENSO_SALUD.metaEnfermeria}.</p>
                  <div className="sa-barra mt-4 h-3 overflow-hidden rounded-full bg-[#061826]/15" style={{ "--v": CENSO_SALUD.densidadEnfermeria / CENSO_SALUD.metaEnfermeria } as Css}><span className="bg-[#061826]" /></div>
                  <p className="mt-2 text-xs font-bold">Cada barra llena es la meta; lo oscuro es lo que hay hoy.</p>
                </div>
              </div>
              <div className="fx-reveal mt-8 flex flex-wrap items-center gap-3">
                <a href="#vacantes" onClick={() => filtrar({ area: "enfermeria", tipo: undefined, empresa: undefined })} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#2ee6c1] px-6 font-extrabold text-[#061826]"><Syringe className="size-4" aria-hidden="true" /> Ver vacantes de enfermería</a>
                <p className="text-sm text-white/60">Fuente: Primer Censo de Recursos Humanos en Salud, Ministerio de Salud Pública con PNUD, OPS/OMS y ONE (diciembre 2025).</p>
              </div>
            </div>
          </section>

          {/* ---------- Vacantes: título que se enciende + filtros ---------- */}
          <section id="vacantes" aria-labelledby="vac-t" className="scroll-mt-24">
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#0f8b8d]">Vacantes de salud</p>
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

            {tipo && <p className="mt-6 rounded-2xl bg-[#e6fbf5] p-4 text-[15px] text-[#061826]"><b>{tipo.nombre}</b> · {tipo.frase}</p>}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground" aria-live="polite">{lista.length === 1 ? "1 vacante" : `${lista.length} vacantes`}{s.empresa ? ` de ${s.empresa}` : ""}</p>
              {hayFiltro && <button type="button" onClick={() => filtrar({ tipo: undefined, area: undefined, empresa: undefined })} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#0f8b8d]"><X className="size-4" aria-hidden="true" /> Quitar filtros</button>}
            </div>

            {lista.length > 0 ? (
              <ul className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {lista.slice(0, visibles).map((v, i) => (
                  <li key={v.id} className="fx-reveal" style={{ "--fx-d": `${(i % 3) * 90}ms` } as Css}>
                    <Link to="/vacantes/$id" params={{ id: v.id }} className="group flex h-full gap-4 rounded-3xl border border-border bg-surface p-5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-30px_rgba(6,24,38,.55)]">
                      <IconoOficio area={v.areaS} />
                      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                        <span className="font-extrabold leading-snug group-hover:text-[#0f8b8d]">{v.titulo}</span>
                        <span className="truncate text-sm text-muted-foreground">{v.confidencial ? "Institución confidencial" : v.empresa}</span>
                        <span className="mt-1 flex flex-wrap gap-1.5 text-xs">
                          <span className="rounded-full bg-[#e6fbf5] px-2.5 py-1 font-semibold text-[#061826]">{v.provincia}</span>
                          {v.salario && <span className="rounded-full bg-[#e6f4ec] px-2.5 py-1 font-semibold text-[#0b5e33]">{v.salario}</span>}
                          <span className="rounded-full bg-muted px-2.5 py-1 font-semibold text-muted-foreground">{hace(v.creado, ahora)}</span>
                        </span>
                        <span className="mt-auto pt-2 text-sm font-extrabold text-[#0f8b8d]">Ver y aplicar gratis <ArrowRight className="inline size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4 rounded-3xl bg-[#061826] p-7 text-white">
                <p className="text-xl font-extrabold">Aún no hay vacantes con estos filtros</p>
                <p className="mt-2 max-w-xl text-white/80">¿Tienes una clínica, un laboratorio o una farmacia? Publica gratis y sé la primera institución que el talento de la salud va a ver aquí.</p>
                <Link to="/empresas" className="fx-btn mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#2ee6c1] px-5 font-extrabold text-[#061826]">Publicar gratis <ArrowRight className="size-4" aria-hidden="true" /></Link>
              </div>
            )}
            {lista.length > visibles && (
              <div className="mt-6 text-center"><button type="button" onClick={() => setVisibles((n) => n + POR_PAGINA)} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#061826] px-6 font-extrabold text-white">Ver más vacantes ({lista.length - visibles})</button></div>
            )}
          </section>

          {/* ---------- Alertas: bloque menta con campana que suena ---------- */}
          <AlertaSector coleccion="salud" nombre="Enlace Salud" Simbolo={SimboloSalud} fondo="#c9f7ec" frase="Recibe en tu correo las vacantes nuevas de hospitales, clínicas, laboratorios y farmacias." />

          {/* ---------- Para quien recluta: entradas desde los lados + sello que gira + pasos que se encienden ---------- */}
          <section id="reclutadores" aria-labelledby="rec-t" className="relative scroll-mt-24 overflow-hidden rounded-[40px] bg-[#0f8b8d] px-5 py-12 text-white sm:px-8 md:px-12 md:py-16">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-[#2ee6c1]/25 blur-[100px]" />
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -bottom-32 right-0 size-96 rounded-full bg-[#ff6b6b]/25 blur-[100px] [animation-delay:-7s]" />
            <div className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,.65fr)]">
              <div className="fx-reveal fx-left min-w-0">
                <p className="text-sm font-extrabold uppercase tracking-widest text-[#2ee6c1]">Para quien recluta en salud</p>
                <h2 id="rec-t" className="mt-3 text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.06]">¿Reclutas para un hospital, una clínica, un laboratorio o una farmacia? Esto es contigo.</h2>
                <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/90">Sabes lo difícil que es cubrir un turno de enfermería o encontrar un bioanalista para fines de semana. Publica <b className="text-white">cada vacante</b> en Enlace Salud: llega a candidatos de todo el país y no te cuesta nada. Y si <b className="text-white">registras tu institución</b>, ganas el sello menta de <b className="text-[#2ee6c1]">Institución aliada</b> y sales primero en esta vitrina y en el directorio.</p>
                <dl className="mt-7 flex flex-wrap gap-3">
                  <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15"><dt className="sr-only">Instituciones que publican</dt><dd className="text-3xl font-extrabold tabular-nums text-[#2ee6c1]"><span data-count={directorio.length}>{directorio.length}</span></dd><dd className="text-sm text-white/80">instituciones de salud ya publican</dd></div>
                  <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15"><dt className="sr-only">Vacantes abiertas</dt><dd className="text-3xl font-extrabold tabular-nums text-[#2ee6c1]"><span data-count={filas.length}>{filas.length}</span></dd><dd className="text-sm text-white/80">vacantes de salud abiertas hoy</dd></div>
                  <div className="rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15"><dt className="sr-only">Costo</dt><dd className="text-3xl font-extrabold text-[#2ee6c1]">RD$0</dd><dd className="text-sm text-white/80">por publicar, siempre</dd></div>
                </dl>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link to="/empresas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#2ee6c1] px-6 font-extrabold text-[#061826]"><UserPlus className="size-4" aria-hidden="true" /> Registrar mi institución gratis</Link>
                  <a href={`mailto:${CORREO_EMPRESAS}?subject=${encodeURIComponent("Quiero publicar vacantes de mi institución en Enlace Salud")}`} className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20"><Mail className="size-4" aria-hidden="true" /> Escríbenos</a>
                </div>
                <p className="mt-4 text-sm text-white/80">¿Tienes varias vacantes a la vez? Envía el listado o el flyer a <a href={`mailto:${CORREO_INFO}`} className="font-bold text-[#2ee6c1] underline underline-offset-4">{CORREO_INFO}</a> y lo publicamos por ti.</p>
              </div>
              <div className="fx-reveal fx-right flex flex-col items-center gap-4 text-center">
                <div className="relative">
                  <div aria-hidden="true" className="absolute inset-0 scale-110 rounded-full bg-[#2ee6c1]/30 blur-2xl" />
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
                  { I: Send, t: "Publica tus vacantes", sub: "Todas las que tengas", c: "#e11d48", items: ["Medicina, enfermería, bioanálisis, farmacia, imágenes, facturación…", "Di el turno y el salario: las vacantes claras reciben más aplicaciones."] },
                  { I: Inbox, t: "Recibe candidatos", sub: "Y vuelve por más", c: "#0f7a43", items: ["Las aplicaciones te llegan a tu panel.", "Ganas el sello de Institución aliada y tus vacantes salen en nuestras redes."] },
                ].map((p, i) => (
                  <li key={p.t} className="fx-step relative rounded-3xl bg-white p-6 pl-16 text-[#061826] md:pl-6 md:pt-16" style={{ "--i": i, "--c": p.c } as Css}>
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
            <p className="fx-reveal text-sm font-extrabold uppercase tracking-widest text-[#0f8b8d]">Para quien cuida</p>
            <h2 id="tal-t" className="fx-reveal mt-2 max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-5xl md:leading-[1.08]">Cuidas a todo el mundo. Aquí te cuidamos la búsqueda.</h2>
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
                  <span className="ent-ico grid size-12 place-items-center rounded-2xl bg-[#061826] text-[#2ee6c1]"><I className="size-6" aria-hidden="true" /></span>
                  <h3 className="mt-4 text-xl font-extrabold">{t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{d}</p>
                  <Link to={to} className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-extrabold text-[#0f8b8d]">{b} <ArrowRight className="size-4" aria-hidden="true" /></Link>
                </article>
              ))}
            </div>
          </section>

          {/* ---------- Cierre: zoom que se abre ---------- */}
          <section data-scrub className="fx-zoom relative overflow-hidden bg-[#061826] px-7 py-10 text-white md:px-12 md:py-14">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-[#0f8b8d]/60 blur-[90px]" />
            <div className="relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="fx-zoom-text">
                <p className="text-sm font-extrabold uppercase tracking-widest text-[#2ee6c1]">Gratis para todos</p>
                <h2 className="mt-2 text-balance text-3xl font-extrabold tracking-tight md:text-4xl">Quien cuida merece un buen trabajo</h2>
                <p className="mt-3 max-w-xl text-lg text-white/80">Publica tu vacante de salud sin pagar un peso, o inscríbete para que los hospitales, clínicas y laboratorios del país te encuentren.</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link to="/empresas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-[#2ee6c1] px-6 font-extrabold text-[#061826]">Publicar gratis <ArrowRight className="size-4" aria-hidden="true" /></Link>
                  <Link to="/banco-de-talento" className="fx-btn inline-flex h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20"><Ambulance className="size-4" aria-hidden="true" /> Unirme al Banco de Talento</Link>
                </div>
              </div>
              <div aria-hidden="true" className="fx-zoom-art relative mx-auto hidden size-44 place-items-center md:grid">
                <svg viewBox="0 0 200 200" className="fx-orbit absolute inset-0 size-full"><circle cx="100" cy="100" r="94" fill="none" stroke="#2ee6c1" strokeOpacity=".5" strokeWidth="2" strokeDasharray="4 10" /></svg>
                <SimboloSalud className="relative size-36 drop-shadow-[0_20px_40px_rgba(46,230,193,.3)]" />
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
    <button type="button" aria-pressed={activo} onClick={onClick} className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ring-1 transition duration-300 ${activo ? "bg-[#061826] text-white ring-[#061826] shadow-[0_8px_20px_-10px_rgba(6,24,38,.8)]" : "bg-surface text-foreground ring-border hover:-translate-y-0.5 hover:ring-[#0f8b8d]/50"}`}>{children}</button>
  );
}
