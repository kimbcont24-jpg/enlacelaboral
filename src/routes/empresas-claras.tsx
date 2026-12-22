import { createFileRoute, Link } from "@tanstack/react-router";
import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Award, Check, Search, Share2, X } from "lucide-react";
import { toast } from "sonner";

import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { iniciarFx } from "@/lib/fx-pagina";
import { NIVELES_SELLO, NOMBRE_SELLO, rankingEmpresas, type FilaRanking, type NivelSello } from "@/lib/motivar-empresas";
import { publicadasCompartidas, SITIO } from "@/lib/vacantes";

type Css = CSSProperties & Record<`--${string}`, string | number>;

/**
 * Los 6 datos que se miden (los mismos de lib/claridad), contados con una vacante de ejemplo:
 * lo que dice una vacante clara y lo que suele decir una que obliga a aplicar a ciegas.
 */
const DATOS: { t: string; clara: string; ciegas: string; ciegasLoDice?: boolean }[] = [
  { t: "Sueldo", clara: "RD$35,000 a RD$40,000 al mes", ciegas: "«A discutir en la entrevista»" },
  { t: "Empresa", clara: "Con su nombre completo", ciegas: "«Importante empresa del sector»" },
  { t: "Requisitos", clara: "Bachiller, Excel básico, 1 año en almacén", ciegas: "«Persona proactiva»" },
  { t: "Funciones y horario", clara: "Despachar pedidos, lunes a viernes 8 a 5", ciegas: "«Las propias del puesto»" },
  { t: "Cómo aplicar", clara: "Al correo de la empresa", ciegas: "Al correo de la empresa", ciegasLoDice: true },
  { t: "Fuente", clara: "Enlace o flyer original, para comprobarla", ciegas: "No se sabe de dónde salió" },
];

const BRONCE_VISIBLES = 12;
const MES = new Intl.DateTimeFormat("es-DO", { month: "long", year: "numeric", timeZone: "America/Santo_Domingo" });
const llano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** «5 vacantes, todas con sueldo», «6 de 7 vacantes con sueldo»: se entiende sin hacer cuentas. */
function conSueldoTexto(f: FilaRanking): string {
  const n = Math.round((f.conSueldo * f.vacantes) / 100);
  if (f.vacantes === 1) return n ? "1 vacante, con sueldo" : "1 vacante, sin sueldo";
  if (n === f.vacantes) return `${f.vacantes} vacantes, todas con sueldo`;
  return `${n} de ${f.vacantes} vacantes con sueldo`;
}

export const Route = createFileRoute("/empresas-claras")({
  loader: async ({ context }) => {
    const todas = await publicadasCompartidas(context.queryClient).catch(() => []);
    // Solo viajan las que tienen sello: las demás no se muestran y pesaban en la página.
    const filas = rankingEmpresas(todas).filter((f) => f.sello);
    const conSueldo = todas.length ? Math.round((todas.filter((j) => j.salarioMin > 0).length / todas.length) * 100) : 0;
    return { filas, vacantes: todas.length, conSueldo, mes: MES.format(new Date()) };
  },
  head: ({ loaderData }) => {
    const n = loaderData?.filas.length ?? 0;
    const title = `Empresas con vacantes claras en RD · ${loaderData?.mes ?? ""} | Enlace Laboral`;
    const desc = `Ranking de las empresas dominicanas con vacantes que dicen sueldo, requisitos, funciones y cómo aplicar. ${n ? `${n} empresas tienen el sello este mes.` : ""}`;
    return { meta: [{ title }, { name: "description", content: desc }, { property: "og:title", content: title }, { property: "og:description", content: desc }], links: [{ rel: "canonical", href: `${SITIO}/empresas-claras` }] };
  },
  component: EmpresasClaras,
});

function EmpresasClaras() {
  const d = Route.useLoaderData();
  const [area, setArea] = useState("");
  const [busca, setBusca] = useState("");
  const [todoBronce, setTodoBronce] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);

  const areas = useMemo(() => {
    const m = new Map<string, number>();
    for (const f of d.filas) for (const a of f.areas) m.set(a, (m.get(a) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [d.filas]);
  const q = llano(busca.trim());
  const lista = d.filas.filter((f) => (!area || f.areas.includes(area)) && (!q || llano(f.nombre).includes(q)));
  const filtrando = !!area || !!q;
  const de = (n: NivelSello) => lista.filter((f) => f.sello?.nivel === n);
  const mesSolo = d.mes.split(" ")[0];

  const compartir = async () => {
    const url = `${SITIO}/empresas-claras`;
    const texto = `Estas son las empresas dominicanas con vacantes que dicen claro el sueldo y los requisitos (${d.mes}).`;
    try {
      if (navigator.share) await navigator.share({ title: NOMBRE_SELLO, text: texto, url });
      else { await navigator.clipboard.writeText(`${texto} ${url}`); toast.success("Enlace copiado"); }
    } catch { /* cancelado */ }
  };

  return (
    <div ref={raiz} className="min-h-screen bg-[#f3f6fb]">
      <Header />

      {/* 1 · PORTADA: qué es una vacante clara, con un ejemplo que se puede comparar */}
      <section className="bg-[#0a2f5c] text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14">
          <div>
            <h1 className="text-balance font-display text-[2.1rem] font-bold leading-[1.08] tracking-tight sm:text-5xl">Empresas con vacantes claras</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85">Aquí están las que te dicen cuánto pagan, qué piden y cómo aplicar antes de que mandes tu CV.</p>
            {d.vacantes > 0 && d.filas.length > 0 && (
              <p className="mt-5 max-w-xl border-l-4 border-[#ffd84d] pl-4 leading-relaxed text-white/85">
                En {mesSolo}, <b className="text-white">{d.filas.length} {d.filas.length === 1 ? "empresa tiene" : "empresas tienen"} el sello</b>. Todavía es raro: de {d.vacantes.toLocaleString("es-DO")} vacantes revisadas, solo el <b className="text-[#ffd84d]">{d.conSueldo}% dice el sueldo</b>.
              </p>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#ranking" className="inline-flex h-12 items-center rounded-full bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c] transition-colors hover:bg-[#ffe27a]">Ver las empresas</a>
              <button type="button" onClick={() => void compartir()} className="inline-flex h-12 items-center gap-2 rounded-full px-5 font-bold text-white ring-1 ring-white/35 transition-colors hover:bg-white/10"><Share2 className="size-4" aria-hidden="true" /> Compartir</button>
            </div>
          </div>
          <VacanteEjemplo />
        </div>
      </section>

      <main id="ranking" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 md:py-16">
        {d.filas.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border bg-surface p-8 text-center">
            <p className="font-extrabold">Este mes todavía ninguna empresa llega al sello.</p>
            <p className="mt-1 text-muted-foreground">Basta con publicar vacantes con sueldo, requisitos y funciones.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <h2 className="titulo-seccion text-[#0a2f5c]">Las más claras de {mesSolo}</h2>
              <label className="relative block w-full md:w-72">
                <span className="sr-only">Buscar una empresa en el ranking</span>
                <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Busca una empresa" className="h-11 w-full rounded-full border border-border bg-surface pl-11 pr-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-[#1d6ff2]" />
              </label>
            </div>

            {areas.length > 1 && (
              <div className="ec-chips -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 py-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Filtrar por área">
                {[["", d.filas.length] as [string, number], ...areas].map(([a, n]) => (
                  <button key={a || "todas"} type="button" onClick={() => setArea(a)} aria-pressed={area === a} className={`h-10 shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-bold transition-colors ${area === a ? "bg-[#0a2f5c] text-white" : "border border-border bg-surface hover:bg-secondary"}`}>
                    {a || "Todas"} <span className={area === a ? "text-white/70" : "text-muted-foreground"}>{n}</span>
                  </button>
                ))}
              </div>
            )}

            <div aria-live="polite">
              {lista.length === 0 && (
                <div className="mt-8 rounded-3xl bg-surface p-8 ring-1 ring-border">
                  <p className="font-display text-lg font-bold">{q ? `«${busca.trim()}» no tiene el sello este mes${area ? ` en ${area}` : ""}` : "No hay empresas con sello en esta área"}</p>
                  <p className="mt-2 max-w-xl text-muted-foreground">Casi siempre lo que falta es el sueldo. ¿Es tu empresa? Publica una vacante con los 6 datos y entra al ranking.</p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link to="/empresas" className="inline-flex h-11 items-center rounded-full bg-[#0a2f5c] px-5 font-bold text-white">Publicar gratis</Link>
                    <button type="button" onClick={() => { setArea(""); setBusca(""); }} className="inline-flex h-11 items-center rounded-full border border-border px-5 font-bold hover:bg-secondary">Ver todas</button>
                  </div>
                </div>
              )}

              {/* 2 · ORO: pocas y grandes */}
              <Nivel nivel="oro" filas={de("oro")}>
                <ul className="grid gap-4 md:grid-cols-2">
                  {de("oro").map((f) => (
                    <li key={f.slug}>
                      <Link to="/empresa/$id" params={{ id: f.slug }} className="fx-tilt group flex h-full flex-col rounded-3xl bg-[#0a2f5c] p-6 text-white">
                        <span className="flex items-center gap-4">
                          <EmpresaAvatar nombre={f.nombre} className="size-16 text-2xl" claro />
                          <span className="min-w-0 font-display text-xl font-bold leading-tight [overflow-wrap:anywhere] group-hover:underline">{f.nombre}</span>
                        </span>
                        <span className="mt-6 flex flex-1 items-end justify-between gap-4">
                          <span className="leading-snug text-white/85">{conSueldoTexto(f)}{f.areas[0] && <span className="block text-sm text-white/65">{f.areas.slice(0, 2).join(", ")}</span>}</span>
                          <span className="shrink-0 text-right leading-none"><span className="font-display text-4xl font-bold text-[#ffd84d]">{f.puntaje}</span><span className="mt-1 block text-xs text-white/65">de 100 puntos</span></span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Nivel>

              {/* 3 · PLATA: tarjetas medianas */}
              <Nivel nivel="plata" filas={de("plata")}>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {de("plata").map((f) => (
                    <li key={f.slug}>
                      <Link to="/empresa/$id" params={{ id: f.slug }} className="group flex h-full items-center gap-3 rounded-2xl bg-surface p-4 ring-1 ring-[#c5cedb] transition-shadow hover:ring-2 hover:ring-[#0a2f5c] sm:flex-col sm:items-start">
                        <span className="flex shrink-0 items-center justify-between sm:w-full"><EmpresaAvatar nombre={f.nombre} className="size-12 text-lg" /><Puntos n={f.puntaje} className="hidden sm:block" /></span>
                        <span className="min-w-0 flex-1"><span className="block font-bold leading-snug group-hover:underline">{f.nombre}</span><span className="mt-1 block text-sm text-muted-foreground">{conSueldoTexto(f)}</span></span>
                        <Puntos n={f.puntaje} className="sm:hidden" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Nivel>

              {/* 4 · BRONCE: muchas, en lista compacta. Las que no caben siguen en el HTML (Google y lectores las encuentran). */}
              <Nivel nivel="bronce" filas={de("bronce")}>
                <ul className="grid gap-x-8 rounded-3xl bg-surface px-4 py-2 ring-1 ring-border sm:px-6 md:grid-cols-2 lg:grid-cols-3">
                  {de("bronce").map((f, i) => (
                    <li key={f.slug} className={`border-b border-border/70 ${!todoBronce && !filtrando && i >= BRONCE_VISIBLES ? "hidden" : ""}`}>
                      <Link to="/empresa/$id" params={{ id: f.slug }} className="group flex h-full items-center gap-3 py-3">
                        <EmpresaAvatar nombre={f.nombre} className="size-10 text-base" />
                        <span className="min-w-0 flex-1"><span className="block text-[15px] font-bold leading-snug group-hover:underline">{f.nombre}</span><span className="block text-xs text-muted-foreground">{conSueldoTexto(f)}</span></span>
                        <Puntos n={f.puntaje} />
                      </Link>
                    </li>
                  ))}
                </ul>
                {!todoBronce && !filtrando && de("bronce").length > BRONCE_VISIBLES && (
                  <button type="button" onClick={() => setTodoBronce(true)} className="mt-4 inline-flex h-11 items-center rounded-full border border-[#0a2f5c]/25 bg-surface px-5 font-bold text-[#0a2f5c] transition-colors hover:bg-secondary">Ver las {de("bronce").length} con Bronce</button>
                )}
              </Nivel>
            </div>
          </>
        )}

        {/* 5 · CÓMO LO MEDIMOS: tres respuestas cortas */}
        <section className="mt-16 md:mt-20">
          <h2 className="titulo-seccion text-[#0a2f5c]">Cómo se gana el sello</h2>
          <dl className="mt-6 grid gap-8 md:grid-cols-3">
            <div><dt className="font-bold text-[#0a2f5c]">Contamos 6 datos</dt><dd className="mt-2 leading-relaxed text-muted-foreground">Sueldo (un rango también cuenta), empresa, requisitos, funciones u horario, cómo aplicar y fuente. El puntaje es el promedio de sus vacantes de los últimos 30 días.</dd></div>
            <div><dt className="font-bold text-[#0a2f5c]">El sueldo es lo que decide</dt><dd className="mt-2 leading-relaxed text-muted-foreground">Una vacante con todo menos el sueldo saca 83 puntos, y el Bronce empieza en 85. Si ninguna de sus vacantes dice cuánto paga, no hay sello.</dd></div>
            <div><dt className="font-bold text-[#0a2f5c]">No califica a la empresa</dt><dd className="mt-2 leading-relaxed text-muted-foreground">Mide la información de sus vacantes, no si es buena para trabajar: para eso están las opiniones de su perfil. No entran empresas confidenciales ni consultoras de reclutamiento.</dd></div>
          </dl>
        </section>

        {/* 6 · CIERRE para empresas */}
        <section className="mt-16 rounded-3xl bg-[#ffd84d] p-7 text-[#0a2f5c] md:mt-20 md:p-10">
          <div className="grid items-center gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:gap-10">
            <div>
              <h2 className="titulo-seccion">¿Tu empresa no aparece?</h2>
              <p className="mt-3 max-w-2xl leading-relaxed">Publica gratis una vacante con los 6 datos. Tu empresa entra al ranking y recibe una insignia para compartir en sus redes.</p>
            </div>
            <Link to="/empresas" className="inline-flex h-12 items-center justify-center rounded-full bg-[#0a2f5c] px-7 font-extrabold text-white transition-colors hover:bg-[#12427c]">Publicar gratis</Link>
          </div>
        </section>
        <p className="mt-6 text-center text-muted-foreground">¿Buscas empleo? En <Link to="/vacantes" className="font-bold text-[#1557c4] underline underline-offset-4">vacantes</Link>, usa el filtro «Vacantes claras 6/6» para ver solo las que dicen todo.</p>
      </main>
      <Footer />
    </div>
  );
}

function Puntos({ n, className = "" }: { n: number; className?: string }) {
  return <span className={`shrink-0 font-display text-lg font-bold tabular-nums text-[#0a2f5c] ${className}`}>{n}<span className="sr-only"> puntos de 100</span></span>;
}

/** Un nivel del sello con su medalla, lo que pide y sus empresas. Si no hay ninguna, no sale. */
function Nivel({ nivel, filas, children }: { nivel: NivelSello; filas: FilaRanking[]; children: ReactNode }) {
  const n = NIVELES_SELLO.find((x) => x.nivel === nivel)!;
  if (!filas.length) return null;
  return (
    <section className="mt-10 md:mt-12" aria-labelledby={`ec-${nivel}`}>
      <div className="mb-4 flex items-center gap-3">
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full" style={{ background: n.fondo, color: n.color, boxShadow: `inset 0 0 0 2px ${n.borde}` }}><Award className="size-6" strokeWidth={2.3} /></span>
        <div>
          <h3 id={`ec-${nivel}`} className="font-display text-xl font-bold leading-tight text-[#0a2f5c]">Sello {n.t}</h3>
          <p className="text-sm text-muted-foreground">{filas.length} {filas.length === 1 ? "empresa" : "empresas"} con {n.puntaje} puntos o más y al menos {n.vacantes} {n.vacantes === 1 ? "vacante" : "vacantes"}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

/** La misma vacante contada de dos formas. Es un ejemplo, no una vacante real (y lo dice). */
function VacanteEjemplo() {
  const [clara, setClara] = useState(true);
  const dichos = clara ? DATOS.length : DATOS.filter((x) => x.ciegasLoDice).length;
  const puntaje = Math.round((dichos / DATOS.length) * 100);
  return (
    <div className="w-full rounded-3xl bg-white p-5 text-foreground sm:p-6">
      <div className="grid grid-cols-2 gap-1 rounded-full bg-[#e8eef7] p-1" role="group" aria-label="Comparar la misma vacante">
        {([[true, "Vacante clara"], [false, "Vacante a ciegas"]] as const).map(([v, t]) => (
          <button key={t} type="button" aria-pressed={clara === v} onClick={() => setClara(v)} className={`h-10 rounded-full text-sm font-bold transition-colors ${clara === v ? "bg-[#0a2f5c] text-white" : "text-[#0a2f5c] hover:bg-white/60"}`}>{t}</button>
        ))}
      </div>
      <div className="mt-5 flex items-end justify-between gap-4">
        <div><p className="text-sm text-muted-foreground">Ejemplo</p><p className="font-display text-lg font-bold leading-tight text-[#0a2f5c] sm:text-xl">Auxiliar de almacén</p></div>
        <p className="shrink-0 text-right text-sm text-muted-foreground" aria-live="polite"><b className={`font-display text-2xl ${clara ? "text-[#0f7a43]" : "text-[#b3372b]"}`}>{puntaje}</b> puntos</p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e8eef7]" aria-hidden="true"><div className="ec-puntos h-full rounded-full" style={{ width: `${puntaje}%`, backgroundColor: clara ? "#0f7a43" : "#d6574a" }} /></div>
      <ul key={String(clara)} className="mt-3 divide-y divide-border">
        {DATOS.map((x, i) => {
          const ok = clara || !!x.ciegasLoDice;
          return (
            <li key={x.t} className="ec-dato flex items-start gap-3 py-2.5 sm:items-center" style={{ "--i": i } as Css}>
              <span className={`mt-0.5 sm:mt-0 grid size-6 shrink-0 place-items-center rounded-full ${ok ? "bg-[#0f7a43] text-white" : "bg-[#fbe4e1] text-[#b3372b]"}`}>
                {ok ? <Check className="size-3.5" strokeWidth={3} aria-hidden="true" /> : <X className="size-3.5" strokeWidth={3} aria-hidden="true" />}
                <span className="sr-only">{ok ? "Lo dice:" : "No lo dice:"}</span>
              </span>
              <span className="min-w-0 leading-snug sm:grid sm:flex-1 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:gap-3"><span className="block text-sm font-bold text-[#0a2f5c]">{x.t}</span><span className={`block text-sm ${ok ? "text-foreground" : "text-muted-foreground"}`}>{clara ? x.clara : x.ciegas}</span></span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
