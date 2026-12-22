import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, BadgeCheck, Building2, MapPin, Send, UserRound, UserSearch, X } from "lucide-react";

import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { SelloReclutador } from "@/components/site/JobCard";
import { supabase } from "@/integrations/supabase/client";
import { directorioEmpresas } from "@/lib/directorio-empresas";
import { slug } from "@/lib/empleos";
import { imagenLanding, metaImagen } from "@/lib/og-meta";
import { nombreEmpresa } from "@/lib/presentar";
import { useAhora } from "@/lib/reloj";
import { hace, publicadasCompartidas, SITIO, type Vacante } from "@/lib/vacantes";

/**
 * Enlace Consultoras (21 dic 2026): las consultoras de reclutamiento que publican en Enlace, para clientes o para sí.
 * Dos públicos: quien busca empleo (qué es una consultora y qué vacantes tiene) y la empresa que necesita que recluten por ella.
 * Orden: Neuro STEM Talent va primero y lo dice («Proyecto aliado de Enlace»); las demás, por vacantes abiertas.
 */
const NST = "neuro-stem-talent";
const NST_URL = "https://www.neurostemtalent.com/soluciones/talent-acquisition?utm_source=enlacelaboral&utm_medium=consultoras&utm_campaign=neuro-stem-talent";
const POR_PAGINA = 24;

type Firma = { slug: string; nombre: string; vacantes: number; nuevas: number; areas: string[]; provincia: string; conSueldo: number; sello: string | null; cuenta: boolean };
type Fila = Pick<Vacante, "id" | "titulo" | "area" | "provincia" | "salario" | "creado"> & { empresa: string; de: string; deNombre: string };
type Datos = { firmas: Firma[]; sinAbiertas: { slug: string; nombre: string }[]; filas: Fila[]; reclutadores: number };
type Busqueda = { area?: string; firma?: string };

const str = (v: unknown, max = 80) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
const TITULO = "Consultoras de reclutamiento en República Dominicana y sus vacantes | Enlace Consultoras";
const DESC = "Conoce las consultoras que reclutan en República Dominicana, mira todas sus vacantes abiertas en un solo lugar y aplica gratis. Si tu empresa necesita contratar, encuentra quién recluta en tu área.";

export const Route = createFileRoute("/consultoras")({
  validateSearch: (s: Record<string, unknown>): Busqueda => ({ area: str(s["area"], 60), firma: str(s["firma"], 120) }),
  loader: async ({ context }): Promise<Datos> => {
    const [todas, reg] = await Promise.all([
      publicadasCompartidas(context.queryClient).catch(() => [] as Vacante[]),
      supabase.rpc("consultoras_publicas" as never).then((r) => (r.data ?? []) as unknown as { slug: string; nombre: string; total: number; con_cuenta: boolean }[], () => []),
    ]);
    const propias = todas.filter((v) => v.recluta);
    const cuentas = new Set(reg.filter((r) => r.con_cuenta).map((r) => r.slug));
    const abiertas = new Set(propias.map((v) => slug(v.recluta!)));
    const firmas: Firma[] = directorioEmpresas(propias).filter((f) => abiertas.has(f.slug)).map((f) => ({
      slug: f.slug, nombre: f.nombre, vacantes: f.vacantes, nuevas: f.nuevas, areas: f.areas, provincia: f.provincias[0] ?? "",
      conSueldo: f.conSueldo, sello: f.sello?.t ?? null, cuenta: cuentas.has(f.slug),
    }));
    if (!abiertas.has(NST)) firmas.push({ slug: NST, nombre: "Neuro STEM Talent", vacantes: 0, nuevas: 0, areas: [], provincia: "Distrito Nacional", conSueldo: 0, sello: null, cuenta: true });
    firmas.sort((a, b) => Number(b.slug === NST) - Number(a.slug === NST) || b.vacantes - a.vacantes || a.nombre.localeCompare(b.nombre, "es"));
    return {
      firmas,
      sinAbiertas: reg.filter((r) => r.slug !== NST && !abiertas.has(r.slug)).map(({ slug: s, nombre }) => ({ slug: s, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
      filas: propias.map((v) => ({ id: v.id, titulo: v.titulo, area: v.area, provincia: v.provincia, salario: v.salario, creado: v.creado, empresa: v.empresa, de: slug(v.recluta!), deNombre: v.recluta! })).sort((a, b) => b.creado.localeCompare(a.creado)),
      reclutadores: todas.filter((v) => v.reclutador).length,
    };
  },
  head: () => ({
    meta: [
      { title: TITULO }, { name: "description", content: DESC },
      { property: "og:title", content: "Enlace Consultoras · Quienes reclutan para las empresas en RD" }, { property: "og:description", content: DESC },
      ...metaImagen(imagenLanding("consultoras", "Consultoras"), "Consultoras de reclutamiento en República Dominicana"),
    ],
    links: [{ rel: "canonical", href: `${SITIO}/consultoras` }],
  }),
  component: Consultoras,
});

function Consultoras() {
  const { firmas, sinAbiertas, filas, reclutadores } = Route.useLoaderData();
  const s = Route.useSearch();
  const navigate = useNavigate({ from: "/consultoras" });
  const ahora = useAhora();
  const [visibles, setVisibles] = useState(POR_PAGINA);
  const [todasFirmas, setTodasFirmas] = useState(false);
  useEffect(() => setVisibles(POR_PAGINA), [s.area, s.firma]);
  const filtrar = (c: Busqueda) => void navigate({ search: (p) => ({ ...p, ...c }), replace: true, resetScroll: false });

  const areas = useMemo(() => {
    const m = new Map<string, number>();
    for (const f of filas) if (f.area) m.set(f.area, (m.get(f.area) ?? 0) + 1);
    return [...m].sort((a, b) => b[1] - a[1]);
  }, [filas]);
  // Con un área elegida, las consultoras se ordenan por cuántas vacantes tienen en esa área.
  const porFirma = useMemo(() => {
    const m = new Map<string, number>();
    for (const f of filas) if (!s.area || f.area === s.area) m.set(f.de, (m.get(f.de) ?? 0) + 1);
    return m;
  }, [filas, s.area]);
  const nst = firmas.find((f) => f.slug === NST);
  const lista = useMemo(() => firmas.filter((f) => f.slug !== NST && (porFirma.get(f.slug) ?? 0) > 0)
    .sort((a, b) => (porFirma.get(b.slug) ?? 0) - (porFirma.get(a.slug) ?? 0) || a.nombre.localeCompare(b.nombre, "es")), [firmas, porFirma]);
  const vac = useMemo(() => filas.filter((f) => (!s.area || f.area === s.area) && (!s.firma || f.de === s.firma)), [filas, s.area, s.firma]);
  const nombreFirma = firmas.find((f) => f.slug === s.firma)?.nombre;
  const ejemplo = filas.find((f) => f.salario) ?? filas[0];
  const conVacantes = firmas.filter((f) => f.vacantes > 0).length;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      <section className="relative overflow-hidden bg-[#2a1a4f] text-white">
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 sm:px-6 md:pb-20 md:pt-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)]">
          <div className="min-w-0">
            <p className="flex items-center gap-2.5 font-display text-lg font-bold"><span className="grid size-10 place-items-center rounded-xl bg-[#d9c8ff] text-[#2a1a4f]"><UserSearch className="size-5" aria-hidden="true" /></span> Enlace Consultoras</p>
            <h1 className="mt-6 text-balance text-[2.4rem] font-extrabold leading-[1.06] tracking-tight sm:text-5xl lg:text-[3.5rem]">Las que buscan a la persona que la empresa necesita</h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/85">Hoy {conVacantes} consultoras tienen {filas.length} vacantes abiertas en Enlace. Mira quiénes son, qué áreas reclutan y aplica gratis.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#vacantes" className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#d9c8ff] px-6 font-extrabold text-[#2a1a4f] hover:brightness-95">Ver vacantes <ArrowRight className="size-4" aria-hidden="true" /></a>
              <a href="#consultoras" className="inline-flex h-12 items-center rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20">Necesito contratar</a>
            </div>
          </div>
          {ejemplo && (
            /* La cadena de una vacante real: quién la pide, quién la busca y quién aplica. */
            <ol className="relative space-y-3" aria-label="Cómo llega una vacante de consultora hasta ti">
              <li className="flex items-center gap-4 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                <Building2 className="size-6 shrink-0 text-[#d9c8ff]" aria-hidden="true" />
                <span className="min-w-0"><span className="block text-sm text-white/70">Una empresa necesita</span><span className="block font-bold leading-snug">{ejemplo.titulo}</span></span>
              </li>
              <li className="flex items-center gap-4 rounded-2xl bg-[#d9c8ff] p-4 text-[#2a1a4f] sm:ml-8">
                <UserSearch className="size-6 shrink-0" aria-hidden="true" />
                <span className="min-w-0"><span className="block text-sm">La consultora busca y evalúa</span><Link to="/empresa/$id" params={{ id: ejemplo.de }} className="block font-extrabold leading-snug underline-offset-4 hover:underline">{ejemplo.deNombre}</Link></span>
              </li>
              <li className="flex items-center gap-4 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 sm:ml-16">
                <UserRound className="size-6 shrink-0 text-[#d9c8ff]" aria-hidden="true" />
                <span className="min-w-0"><span className="block text-sm text-white/70">Tú aplicas, sin pagar nada</span><Link to="/vacantes/$id" params={{ id: ejemplo.id }} className="inline-flex items-center gap-1 font-bold underline underline-offset-4">Ver esta vacante <ArrowRight className="size-4" aria-hidden="true" /></Link></span>
              </li>
            </ol>
          )}
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-20 px-5 py-14 sm:px-6 md:space-y-24 md:py-20">
        <section id="consultoras" aria-labelledby="con-t" className="scroll-mt-24">
          <h2 id="con-t" className="max-w-3xl text-balance text-3xl font-extrabold tracking-tight md:text-4xl">¿Tu empresa necesita contratar? Mira quién ya recluta en tu área</h2>
          <p className="mt-3 max-w-2xl text-lg text-muted-foreground">Elige el área. Las ordenamos por las vacantes que tienen abiertas hoy en Enlace.</p>
          <div role="group" aria-label="Área" className="mt-6 flex flex-wrap gap-2">
            <Chip activo={!s.area} onClick={() => filtrar({ area: undefined, firma: undefined })}>Todas</Chip>
            {areas.slice(0, 12).map(([a, n]) => <Chip key={a} activo={s.area === a} onClick={() => filtrar({ area: s.area === a ? undefined : a, firma: undefined })}>{a} <span className="tabular-nums opacity-60">{n}</span></Chip>)}
          </div>

          {nst && (
            <article className="mt-8 grid gap-6 rounded-3xl bg-[#2a1a4f] p-6 text-white md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-center md:p-8">
              <EmpresaAvatar nombre={nst.nombre} className="size-20 text-3xl" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#d9c8ff]">Proyecto aliado de Enlace</p>
                <h3 className="mt-0.5 text-2xl font-extrabold">{nst.nombre}</h3>
                <p className="mt-2 max-w-xl leading-relaxed text-white/85">Reclutamiento y selección por competencias: recibes finalistas ya evaluados, con criterios claros para decidir. También capacita y desarrolla equipos.</p>
              </div>
              <div className="flex flex-wrap gap-3 md:flex-col">
                <a href={NST_URL} target="_blank" rel="noopener" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#d9c8ff] px-5 font-extrabold text-[#2a1a4f] hover:brightness-95">Pedir reclutamiento <ArrowUpRight className="size-4" aria-hidden="true" /></a>
                <Link to="/empresa/$id" params={{ id: NST }} className="inline-flex h-12 items-center justify-center rounded-xl bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/20">Ver perfil{nst.vacantes > 0 ? ` y ${nst.vacantes} ${nst.vacantes === 1 ? "vacante" : "vacantes"}` : ""}</Link>
              </div>
            </article>
          )}

          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(todasFirmas ? lista : lista.slice(0, 12)).map((f) => {
              const n = porFirma.get(f.slug) ?? 0;
              return (
                <li key={f.slug} className="group relative flex flex-col rounded-3xl border border-border bg-surface p-5 transition hover:border-[#6d3fd1]/50">
                  <div className="flex items-start gap-3.5">
                    <EmpresaAvatar nombre={f.nombre} className="size-12 text-xl" />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-extrabold leading-snug"><Link to="/empresa/$id" params={{ id: f.slug }} className="after:absolute after:inset-0 after:rounded-3xl group-hover:text-[#5a31b8]">{f.nombre}</Link></h3>
                      {f.provincia && <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="size-3.5 shrink-0" aria-hidden="true" /><span className="truncate">{f.provincia}</span></p>}
                    </div>
                    <p className="shrink-0 text-right leading-none"><span className="block text-2xl font-extrabold tabular-nums text-[#5a31b8]">{n}</span><span className="text-xs text-muted-foreground">{n === 1 ? "vacante" : "vacantes"}</span></p>
                  </div>
                  <p className="mt-4 line-clamp-2 text-sm text-foreground/80">{f.areas.slice(0, 3).join(", ")}</p>
                  <p className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-3 text-xs font-semibold text-muted-foreground">
                    {f.cuenta && <span className="inline-flex items-center gap-1 text-[#0b5a32]"><BadgeCheck className="size-3.5" aria-hidden="true" /> Cuenta verificada</span>}
                    {f.sello && <span>Sello {f.sello}</span>}
                    {f.conSueldo > 0 && <span>{f.conSueldo}% dice el sueldo</span>}
                    {f.nuevas > 0 && <span>{f.nuevas} {f.nuevas === 1 ? "nueva" : "nuevas"} esta semana</span>}
                  </p>
                </li>
              );
            })}
          </ul>
          {lista.length > 12 && <button type="button" onClick={() => setTodasFirmas(!todasFirmas)} className="mt-6 inline-flex h-12 items-center rounded-xl border border-border bg-surface px-6 font-bold hover:bg-secondary">{todasFirmas ? "Ver menos" : `Ver las ${lista.length} consultoras`}</button>}
          {!s.area && sinAbiertas.length > 0 && (
            <details className="mt-6 text-sm">
              <summary className="cursor-pointer font-bold text-[#5a31b8]">Otras {sinAbiertas.length} consultoras han publicado aquí y hoy no tienen vacantes abiertas</summary>
              <p className="mt-3 flex flex-wrap gap-x-4 gap-y-2">{sinAbiertas.map((f) => <Link key={f.slug} to="/empresa/$id" params={{ id: f.slug }} className="py-1 text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">{f.nombre}</Link>)}</p>
            </details>
          )}
        </section>

        <section id="vacantes" aria-labelledby="vac-t" className="scroll-mt-24">
          <h2 id="vac-t" className="text-3xl font-extrabold tracking-tight md:text-4xl">{s.area ? `Vacantes de ${s.area} con consultoras` : "Vacantes que publican las consultoras"}</h2>
          <div className="mt-5 flex flex-wrap items-end gap-3">
            <label className="block w-full max-w-xs"><span className="mb-1.5 block text-sm font-bold">Área</span>
              <select value={s.area ?? ""} onChange={(e) => filtrar({ area: e.target.value || undefined, firma: undefined })} className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-[15px]"><option value="">Todas las áreas</option>{areas.map(([a, n]) => <option key={a} value={a}>{a} ({n})</option>)}</select>
            </label>
            <label className="block w-full max-w-xs"><span className="mb-1.5 block text-sm font-bold">Consultora</span>
              <select value={s.firma ?? ""} onChange={(e) => filtrar({ firma: e.target.value || undefined })} className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-[15px]"><option value="">Todas las consultoras</option>{firmas.filter((f) => (porFirma.get(f.slug) ?? 0) > 0).map((f) => <option key={f.slug} value={f.slug}>{f.nombre} ({porFirma.get(f.slug)})</option>)}</select>
            </label>
            {(s.area || s.firma) && <button type="button" onClick={() => filtrar({ area: undefined, firma: undefined })} className="inline-flex h-11 items-center gap-1.5 text-sm font-bold text-[#5a31b8]"><X className="size-4" aria-hidden="true" /> Quitar filtros</button>}
          </div>
          <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">{vac.length === 1 ? "1 vacante" : `${vac.length} vacantes`}{nombreFirma ? ` de ${nombreFirma}` : ""}</p>
          {vac.length ? (
            <ul className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {vac.slice(0, visibles).map((v) => (
                <li key={v.id}>
                  <Link to="/vacantes/$id" params={{ id: v.id }} className="group flex h-full flex-col rounded-2xl border border-border bg-surface p-5 transition hover:border-[#6d3fd1]/50">
                    <span className="text-sm font-bold text-[#5a31b8]">{v.deNombre}</span>
                    <span className="mt-1 text-[1.05rem] font-extrabold leading-snug">{v.titulo}</span>
                    {cliente(v) && <span className="mt-1 text-sm text-muted-foreground">Para: {cliente(v)}</span>}
                    <span className="mt-auto flex flex-wrap items-baseline justify-between gap-2 pt-4 text-sm"><span className={v.salario ? "font-bold tabular-nums text-success" : "text-muted-foreground"}>{v.salario || "Sueldo no indicado"}</span><span className="text-muted-foreground">{hace(v.creado, ahora)}</span></span>
                    <span className="mt-1 text-sm text-muted-foreground">{v.provincia}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="mt-6 rounded-2xl bg-[#f4efff] p-6">No hay vacantes con esos filtros. Prueba con otra área o quita los filtros.</p>}
          {vac.length > visibles && <button type="button" onClick={() => setVisibles(visibles + POR_PAGINA)} className="mt-6 inline-flex h-12 items-center rounded-xl border border-border bg-surface px-6 font-bold hover:bg-secondary">Ver más vacantes</button>}
        </section>

        <section aria-labelledby="como-t" className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 id="como-t" className="text-2xl font-extrabold tracking-tight md:text-3xl">Si vas a aplicar con una consultora</h2>
            <dl className="mt-6 space-y-5">
              {[
                ["¿Por qué no dice la empresa?", "El cliente suele pedir discreción, por ejemplo cuando va a reemplazar a alguien. Pregunta qué empresa es antes de la entrevista."],
                ["¿Me pueden cobrar?", "No. El reclutamiento lo paga la empresa que contrata. Si te piden dinero, no sigas y repórtalo en la vacante."],
                ["¿Con quién firmo?", "Pregúntalo desde el principio: a veces te contrata la empresa cliente y a veces la misma consultora."],
              ].map(([q, a]) => <div key={q}><dt className="font-extrabold">{q}</dt><dd className="mt-1 leading-relaxed text-muted-foreground">{a}</dd></div>)}
            </dl>
          </div>
          <div className="rounded-3xl bg-[#f4efff] p-6 md:p-8">
            <h2 className="text-2xl font-extrabold tracking-tight md:text-3xl">También hay reclutadores independientes</h2>
            <p className="mt-4"><SelloReclutador /></p>
            <p className="mt-3 leading-relaxed text-foreground/85">Son personas que reclutan por su cuenta. Este sello dice que comprobamos que la vacante sale de su perfil profesional de LinkedIn. No mostramos su nombre: en Fuente tienes el enlace para ver quién es antes de enviar tus datos.</p>
            {reclutadores > 0 && <p className="mt-3 text-sm font-semibold">Hoy hay {reclutadores} {reclutadores === 1 ? "vacante abierta" : "vacantes abiertas"} con este sello.</p>}
          </div>
        </section>

        <section aria-labelledby="tuya-t" className="flex flex-col gap-6 rounded-3xl border border-border bg-surface p-6 md:flex-row md:items-center md:justify-between md:p-10">
          <div className="max-w-2xl">
            <h2 id="tuya-t" className="text-balance text-2xl font-extrabold tracking-tight md:text-3xl">¿Tienes una consultora? Tu perfil puede estar listo</h2>
            <p className="mt-2 leading-relaxed text-muted-foreground">Búscalo arriba, entra y toca «Reclamar mi empresa»: pones tu logo, publicas directo y ves cuántas personas miran tus vacantes. Si todavía no apareces, crea tu cuenta y publica gratis.</p>
          </div>
          <Link to="/empresas" className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#2a1a4f] px-6 font-extrabold text-white hover:bg-[#3a2670]"><Send className="size-4" aria-hidden="true" /> Publicar gratis</Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}

/** «Hospital privado (vía X)» → «Hospital privado». Si no se dice nada del cliente, no se muestra. */
function cliente(v: Fila): string {
  const n = nombreEmpresa(v.empresa).replace(/\s*\(\s*v[ií]a[^)]*\)/i, "");
  return !n || /confidencial/i.test(n) || slug(n) === v.de ? "" : n;
}

function Chip({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={activo} onClick={onClick} className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-semibold ring-1 transition-colors ${activo ? "bg-[#2a1a4f] text-white ring-transparent" : "bg-surface ring-border hover:bg-[#f4efff]"}`}>{children}</button>;
}
