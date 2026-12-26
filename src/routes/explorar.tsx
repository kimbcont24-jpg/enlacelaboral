import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { useEffect, useState, type CSSProperties } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { colecciones } from "@/lib/colecciones";
import { areas, modalidades, nivelesExperiencia, tiposEmpleo } from "@/lib/data";
import { NIVELES_INFO, nivelDe } from "@/lib/clasificacion";
import { filtrarLanding, landingsProvincia, nombreCorto, slug } from "@/lib/empleos";
import { publicadasCompartidas, SITIO, type Vacante } from "@/lib/vacantes";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/explorar")({
  // /explorar?ver=area baja directo a esa clasificación. Sin nada, se queda en las provincias.
  validateSearch: (s: Record<string, unknown>): { ver?: Lente } => { const l = LENTES.find((x) => x.id === s["ver"]); return l ? { ver: l.id } : {}; },
  // 24 dic 2026: viajan las cuentas ya hechas, no la lista completa (la página pesaba 3 MB para mostrar solo números).
  loader: async ({ context }) => contar(await publicadasCompartidas(context.queryClient).catch(() => [] as Vacante[]), Date.now()),
  head: () => ({
    meta: [
      { title: "Vacantes por provincia en RD: mapa del empleo | Enlace Laboral" },
      ...metaImagen(imagenPagina("explorar"), "¿Dónde está el empleo en RD?"), { name: "description", content: "Vacantes en las 32 provincias de República Dominicana. Míralas también por área, nivel del puesto, modalidad, jornada, experiencia y sector público." },
      { property: "og:title", content: "Mapa del empleo en República Dominicana · Enlace Laboral" },
      { property: "og:description", content: "Las vacantes activas clasificadas por área, tipo de oportunidad, provincia y nivel." },
    ],
    links: [{ rel: "canonical", href: `${SITIO}/explorar` }],
  }),
  component: Explorar,
});

/* ───────── Datos ───────── */

type Lente = "provincia" | "area" | "puesto" | "oportunidad" | "modalidad" | "jornada" | "nivel";
/** Filtro del listado, para los grupos que no tienen página propia. */
type Filtro = { modalidad?: string; tipo?: string; experiencia?: string };
/** `dibujo`: archivo de public/dibujos (los mismos de las imágenes para compartir; salen con scripts/dibujos-svg.ts). */
type Grupo = { nombre: string; slug: string | null; filtro?: Filtro; dibujo: string; total: number; nuevas: number };

const LENTES: { id: Lente; label: string }[] = [
  { id: "provincia", label: "Provincia" },
  { id: "area", label: "Área" },
  { id: "puesto", label: "Nivel del puesto" },
  { id: "oportunidad", label: "Tipo de oportunidad" },
  { id: "modalidad", label: "Modalidad" },
  { id: "jornada", label: "Jornada" },
  { id: "nivel", label: "Experiencia" },
];
const OTRAS = LENTES.slice(1);

const REGIONES: { id: string; nombre: string; slugs: string[] }[] = [
  { id: "ozama", nombre: "Gran Santo Domingo", slugs: ["distrito-nacional", "santo-domingo"] },
  { id: "cibao", nombre: "Cibao", slugs: ["santiago", "la-vega", "puerto-plata", "duarte", "monsenor-nouel", "samana", "dajabon", "hermanas-mirabal", "valverde", "espaillat", "santiago-rodriguez", "monte-cristi", "sanchez-ramirez", "maria-trinidad-sanchez"] },
  { id: "este", nombre: "Este", slugs: ["la-altagracia", "la-romana", "san-pedro-de-macoris", "el-seibo", "monte-plata", "hato-mayor"] },
  { id: "sur", nombre: "Sur", slugs: ["san-cristobal", "azua", "peravia", "barahona", "san-jose-de-ocoa", "san-juan", "elias-pina", "bahoruco", "pedernales", "independencia"] },
];

const DIBUJO: Record<string, string> = {
  // Áreas
  Ventas: "etiqueta", "Logística": "camion", "Contabilidad y Finanzas": "area-contabilidad", "Gastronomía y Restaurantes": "sarten", "Mantenimiento y Técnicos": "llave", "Producción": "engranajes", "Hotelería y Turismo": "campana", Operaciones: "montacargas", "Administración": "carpeta", "Servicio al Cliente": "audifonos", "Tecnología": "area-tecnologia", "Recursos Humanos": "area-rrhh", Salud: "area-salud", "Mercadeo y Comunicación": "megafono", Seguridad: "radio", "Limpieza y Servicios Generales": "spray", "Ingeniería y Construcción": "casco", "Educación": "libros", Legal: "mazo", "Belleza y Cuidado Personal": "tijera", "Agropecuaria y Medio Ambiente": "planta",
  // Niveles del puesto
  directivos: "barras", gerenciales: "silla", "supervision-y-coordinacion": "radio", profesionales: "matraz", "tecnicos-y-oficios": "martillo", asistenciales: "calendario", operativos: "cajas", pasantia: "libros",
  // Tipos de oportunidad
  "sector-publico": "mazo", "zonas-francas": "hilo", remoto: "casa", "sin-experiencia": "cafe", "con-salario": "monedas", bilingues: "audifonos",
  // Modalidad, jornada y experiencia
  Presencial: "silla", "Híbrido": "laptop", Remoto: "casa", Campo: "volante", "Tiempo completo": "reloj", "Medio tiempo": "cafe", "Pasantía": "libros", "Por proyecto": "plano", "Sin experiencia": "planta", "1-3 años": "maleta", "3+ años": "barras",
};

function contar(jobs: Vacante[], ahora: number) {
  const s = ahora - 7 * 864e5;
  const g = (clave: string, nombre: string, slugG: string | null, lista: Vacante[], filtro?: Filtro): Grupo => ({ nombre, slug: slugG, ...(filtro ? { filtro } : {}), dibujo: DIBUJO[clave] ?? "carpeta", total: lista.length, nuevas: lista.filter((j) => new Date(j.creado).getTime() >= s).length });
  const orden = (l: Grupo[]) => l.filter((x) => x.total > 0).sort((a, b) => b.total - a.total);
  // Todas las provincias, aunque hoy no tengan vacantes. Mismo conteo que su página /empleos/<provincia>.
  const provincias = landingsProvincia.filter((l) => l.slug !== "remoto").map((l) => ({ ...g("", nombreCorto(l.nombre), l.slug, filtrarLanding(l, jobs)), dibujo: l.slug })).sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre));
  const remoto = landingsProvincia.find((l) => l.slug === "remoto")!;
  return {
    provincias,
    desdeCasa: filtrarLanding(remoto, jobs).length,
    total: jobs.length,
    otras: {
      area: orden(areas.map((a) => g(a, a, slug(a), jobs.filter((j) => j.area === a)))),
      puesto: orden(NIVELES_INFO.map((n) => g(n.slug, n.seccion, n.slug, jobs.filter((j) => nivelDe(j) === n.nivel)))),
      oportunidad: orden(colecciones.map((c) => g(c.id, c.nombre, c.slug, jobs.filter(c.enColeccion)))),
      modalidad: orden(modalidades.map((m) => g(m, m === "Campo" ? "En la calle o en campo" : m, null, jobs.filter((j) => j.modalidad === m), { modalidad: m }))),
      jornada: orden(tiposEmpleo.map((t) => g(t, t, null, jobs.filter((j) => j.tipo === t), { tipo: t }))),
      nivel: orden(nivelesExperiencia.map((n) => g(n, n, n === "Sin experiencia" ? "sin-experiencia" : null, jobs.filter((j) => j.experiencia === n), { experiencia: n }))),
    } as Record<Exclude<Lente, "provincia">, Grupo[]>,
  };
}

/* ───────── Página ───────── */

const num = (n: number) => n.toLocaleString("es-DO");
const vacantes = (n: number) => (n === 0 ? "Sin vacantes hoy" : `${num(n)} ${n === 1 ? "vacante" : "vacantes"}`);

/** Una provincia como postal: su dibujo, su nombre y cuántas vacantes tiene. */
function Postal({ g, i }: { g: Grupo; i: number }) {
  return (
    <li className="postal" style={{ "--i": Math.min(i, 14) } as CSSProperties}>
      <Link to="/empleos/$slug" params={{ slug: g.slug! }} preload={false}>
        <span className="postal-img">
          <img src={`/dibujos/${g.dibujo}.svg`} alt="" width={640} height={630} loading={i < 8 ? "eager" : "lazy"} decoding="async" />
          {g.nuevas >= 5 && <span className="postal-n">{num(g.nuevas)} nuevas</span>}
        </span>
        <b>{g.nombre}</b>
        <small>{vacantes(g.total)}</small>
      </Link>
    </li>
  );
}

const pastilla = (activa: boolean) => cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-bold transition-colors", activa ? "border-[#0a2f5c] bg-[#0a2f5c] text-white" : "border-border bg-surface text-foreground hover:border-primary hover:text-primary");

function Explorar() {
  const { provincias, desdeCasa, otras, total } = Route.useLoaderData();
  const { ver } = Route.useSearch();
  const [region, setRegion] = useState("todas");
  const [lente, setLente] = useState<Exclude<Lente, "provincia">>(ver && ver !== "provincia" ? ver : "area");
  // Quien llega pidiendo otra clasificación (/explorar?ver=area) baja directo a ella.
  useEffect(() => { if (ver && ver !== "provincia") document.getElementById("otras")?.scrollIntoView(); }, [ver]);
  const visibles = region === "todas" ? provincias : provincias.filter((g) => REGIONES.find((r) => r.id === region)!.slugs.includes(g.slug!));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      <section className="expl-hero">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_27rem]">
          <div>
            <h1>Encuentra empleo en <em>tu provincia</em></h1>
            <p>{num(total)} vacantes abiertas en las 32 provincias. Toca la tuya y aplica gratis.</p>
          </div>
          <div className="expl-abanico" aria-hidden="true">
            {["samana", "distrito-nacional", "hermanas-mirabal"].map((d) => <img key={d} src={`/dibujos/${d}.svg`} alt="" width={640} height={630} />)}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-10" aria-labelledby="provincias">
        <h2 id="provincias" className="sr-only">Vacantes por provincia</h2>
        <div role="group" aria-label="Elegir región" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={region === "todas"} onClick={() => setRegion("todas")} className={pastilla(region === "todas")}><MapPin className="size-4" aria-hidden="true" />Todo el país</button>
          {REGIONES.map((r) => <button key={r.id} type="button" aria-pressed={region === r.id} onClick={() => setRegion(r.id)} className={pastilla(region === r.id)}>{r.nombre}</button>)}
        </div>
        <ul key={region} className="postales">{visibles.map((g, i) => <Postal key={g.slug} g={g} i={i} />)}
          {region === "todas" && (
            <li className="postal postal-casa">
              <Link to="/empleos/$slug" params={{ slug: "remoto" }} preload={false}>
                <span className="postal-img"><img src="/dibujos/casa.svg" alt="" width={640} height={630} loading="lazy" decoding="async" /></span>
                <span className="postal-t"><b>Desde casa</b><small>{vacantes(desdeCasa)}<span className="max-sm:hidden"> para trabajar desde cualquier provincia</span></small></span>
              </Link>
            </li>
          )}
        </ul>
      </section>

      <section id="otras" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-16 pt-14 sm:px-6 sm:pt-20" aria-labelledby="otras-t">
        <h2 id="otras-t" className="font-display text-[1.4rem] font-semibold leading-tight tracking-[-.025em] text-[#0a2f5c] sm:text-3xl">O busca a tu manera</h2>
        <div role="group" aria-label="Clasificar por" className="mt-5 flex flex-wrap gap-2">
          {OTRAS.map((l) => <button key={l.id} type="button" aria-pressed={lente === l.id} onClick={() => setLente(l.id as typeof lente)} className={pastilla(lente === l.id)}>{l.label}</button>)}
        </div>
        {/* Van todas en la página (Google las sigue); solo se ve la elegida. */}
        {OTRAS.map((l) => (
          <ul key={l.id} hidden={lente !== l.id} className="expl-fichas">
            {otras[l.id as typeof lente].map((g) => {
              const dentro = <><img src={`/dibujos/${g.dibujo}.svg`} alt="" width={640} height={630} loading="lazy" decoding="async" /><span><b>{g.nombre}</b><small>{vacantes(g.total)}</small></span></>;
              return <li key={g.nombre}>{g.slug ? <Link to="/empleos/$slug" params={{ slug: g.slug }} preload={false}>{dentro}</Link> : <Link to="/vacantes" search={g.filtro ?? {}} preload={false}>{dentro}</Link>}</li>;
            })}
          </ul>
        ))}
      </section>

      <Footer />
    </div>
  );
}
