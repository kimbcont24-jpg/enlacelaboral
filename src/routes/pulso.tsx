import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, BarChart3, BellRing, Building2, Crown, MapPin, MessageCircle, Sparkles, Star } from "lucide-react";

import { SelloEmpresa } from "@/components/empresa/Sello";
import { AlertaForm } from "@/components/site/AlertaForm";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { iniciarFx } from "@/lib/fx-pagina";
import { nombreCorto } from "@/lib/empleos";
import { armarPulso, TIPOS_PULSO, type AvisoPulso, type TipoPulso } from "@/lib/pulso";
import { publicadasCompartidas, hace, SITIO } from "@/lib/vacantes";
import { useAhora } from "@/lib/reloj";

type Css = CSSProperties & Record<`--${string}`, string | number>;
const ICONO: Record<TipoPulso, typeof MapPin> = { zona: MapPin, contratando: Building2, clara: Sparkles, dato: BarChart3 };
const DIA = new Intl.DateTimeFormat("es-DO", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Santo_Domingo" });
const CLAVE = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santo_Domingo" });

export const Route = createFileRoute("/pulso")({
  loader: async ({ context }) => armarPulso(await publicadasCompartidas(context.queryClient).catch(() => [])),
  head: ({ loaderData }) => {
    const title = "El Pulso del empleo RD: lo que se mueve hoy | Enlace Laboral";
    const desc = `Qué zonas y empresas están contratando, vacantes con sueldo y datos de la semana en República Dominicana.${loaderData?.nuevas7 ? ` ${loaderData.nuevas7.toLocaleString("es-DO")} vacantes nuevas en 7 días.` : ""}`;
    return { meta: [{ title }, ...metaImagen(imagenPagina("pulso"), "Lo que se mueve hoy en el empleo"), { name: "description", content: desc }, { property: "og:title", content: title }, { property: "og:description", content: desc }], links: [{ rel: "canonical", href: `${SITIO}/pulso` }] };
  },
  component: PulsoPagina,
});

function PulsoPagina() {
  const d = Route.useLoaderData();
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  const [tipo, setTipo] = useState<TipoPulso | "">("");
  const [provincia, setProvincia] = useState("");
  const [area, setArea] = useState("");
  const [alerta, setAlerta] = useState<{ area?: string; provincia?: string; n: number }>({ n: 0 });

  const provincias = useMemo(() => [...new Set(d.avisos.map((a) => a.provincia).filter(Boolean) as string[])].sort(), [d.avisos]);
  const areas = useMemo(() => [...new Set(d.avisos.map((a) => a.area).filter(Boolean) as string[])].sort(), [d.avisos]);
  const lista = d.avisos.filter((a) => (!tipo || a.tipo === tipo) && (!provincia || a.provincia === provincia) && (!area || a.area === area));
  const porDia = useMemo(() => {
    const m = new Map<string, AvisoPulso[]>();
    for (const a of lista) { const k = CLAVE.format(new Date(a.fecha)); m.set(k, [...(m.get(k) ?? []), a]); }
    return [...m.entries()];
  }, [lista]);
  // «Hoy» y «Ayer» se calculan con la hora de la página al conectarla (ver lib/reloj); después, con la real.
  const ahora = useAhora();
  const hoy = CLAVE.format(new Date(ahora));
  const ayer = CLAVE.format(new Date(ahora - 86_400_000));
  const nombreDia = (k: string, a: AvisoPulso) => (k === hoy ? "Hoy" : k === ayer ? "Ayer" : DIA.format(new Date(a.fecha)));

  const pedirAlerta = (a: AvisoPulso) => {
    setAlerta((p) => ({ area: a.alerta?.area, provincia: a.alerta?.provincia, n: p.n + 1 }));
    requestAnimationFrame(() => document.getElementById("alerta")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const cifras: [number, string, string][] = [
    [d.nuevas7, "", "vacantes nuevas en 7 días"],
    [d.empresas7, "", "empresas con vacantes nuevas"],
    [d.provincias7, "", "provincias con movimiento"],
    [d.conSueldo7, "%", "dice el sueldo"],
  ];

  return (
    <div ref={raiz} className="min-h-screen bg-[#f3f6fb]">
      <Header />

      {/* 1 · PORTADA: línea de latido que se dibuja + números que cuentan */}
      <section data-fx-depth className="relative overflow-hidden bg-[#0a2f5c] text-white">
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -left-24 -top-24 size-[26rem] rounded-full bg-[#1d6ff2] opacity-50 blur-[110px]" />
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -bottom-40 right-0 size-[28rem] rounded-full bg-[#2fbf71] opacity-25 blur-[110px] [animation-delay:-8s]" />
        <svg aria-hidden="true" viewBox="0 0 1200 160" preserveAspectRatio="none" className="pl-latido pointer-events-none absolute inset-x-0 -bottom-2 h-24 w-full opacity-60">
          <path d="M0 90 H380 L410 90 L430 40 L455 140 L480 20 L505 120 L525 90 H760 L780 90 L795 60 L815 115 L835 90 H1200" fill="none" stroke="#8ec1ff" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
        <div className="relative z-10 mx-auto max-w-6xl px-4 pb-28 pt-12 sm:px-6 md:pt-16">
          <p className="fx-up inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-extrabold uppercase tracking-wider ring-1 ring-white/15">
            <span className="pl-punto relative inline-block size-2 rounded-full bg-[#2fbf71]" aria-hidden="true" /> En vivo · se actualiza con cada vacante
          </p>
          <h1 className="fx-up mt-4 max-w-3xl text-balance font-display text-[2.2rem] font-bold leading-[1.05] tracking-tight [animation-delay:.1s] md:text-6xl">
            El Pulso del empleo <span className="text-[#8ec1ff]">RD</span>
          </h1>
          <p className="fx-up mt-4 max-w-2xl text-lg text-white/80 [animation-delay:.2s]">Dónde se está contratando, qué empresas abren puestos y cuánto se está pagando. Datos de las vacantes publicadas, no opiniones: así decides con calma y no a ciegas.</p>
          <dl className="fx-up mt-7 grid max-w-3xl grid-cols-2 gap-3 [animation-delay:.3s] sm:grid-cols-4">
            {cifras.map(([n, suf, t]) => (
              <div key={t} className="rounded-2xl bg-[#123b6e]/80 px-4 py-3 ring-1 ring-white/10 backdrop-blur">
                <dd className="font-display text-3xl font-bold tabular-nums"><span data-count={n} data-fmt="miles">{n.toLocaleString("en-US")}</span>{suf}</dd>
                <dt className="text-xs font-semibold text-white/70">{t}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 2 · RECONOCIDAS AHORA: cinta infinita de Empresas estrella y sellos Oro/Plata */}
      {d.reconocidas.length > 2 && (
        <div className="relative z-10 -mt-8 mx-auto max-w-6xl px-4 sm:px-6">
          <div className="rounded-3xl bg-white p-4 shadow-[0_24px_50px_-30px_rgb(10_47_92/0.55)] ring-1 ring-border">
            <p className="px-1 text-xs font-extrabold uppercase tracking-[.18em] text-[#e08a00]">Reconocidas ahora</p>
            <div className="fx-marquee mt-3" aria-label="Empresas reconocidas ahora">
              <ul>
                {[...d.reconocidas, ...d.reconocidas].map((r, i) => (
                  <li key={`${r.slug}-${r.tipo}-${i}`} aria-hidden={i >= d.reconocidas.length || undefined} className="shrink-0 pr-3">
                    <Link to="/empresa/$id" params={{ id: r.slug }} tabIndex={i >= d.reconocidas.length ? -1 : 0} className="flex items-center gap-2.5 rounded-2xl bg-[#f3f6fb] py-2 pl-2 pr-4 ring-1 ring-border transition hover:ring-[#1d6ff2]/40">
                      <EmpresaAvatar nombre={r.nombre} className="size-9 text-sm" />
                      <span className="min-w-0">
                        <span className="block max-w-[14rem] truncate text-sm font-extrabold text-[#0a2f5c]">{r.nombre}</span>
                        <span className="flex items-center gap-1 text-[11px] font-bold text-muted-foreground">
                          {r.tipo === "estrella" ? <><Crown className="size-3.5 text-[#e0a200]" aria-hidden="true" /> Empresa estrella · {r.detalle}</> : r.detalle}
                        </span>
                      </span>
                      {r.sello && <SelloEmpresa s={r.sello} />}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        {/* 3 · FILTROS */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#1d6ff2]">Lo que se movió</p>
            <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#0a2f5c] md:text-4xl">Los últimos 7 días</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <select value={provincia} onChange={(e) => setProvincia(e.target.value)} aria-label="Filtrar por provincia" className="h-10 rounded-full border border-border bg-white px-4 text-sm font-bold">
              <option value="">Todas las provincias</option>
              {provincias.map((p) => <option key={p} value={p}>{nombreCorto(p)}</option>)}
            </select>
            <select value={area} onChange={(e) => setArea(e.target.value)} aria-label="Filtrar por área" className="h-10 rounded-full border border-border bg-white px-4 text-sm font-bold">
              <option value="">Todas las áreas</option>
              {areas.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filtrar por tipo de aviso">
          {[{ tipo: "" as const, t: "Todo" }, ...TIPOS_PULSO].map((x) => (
            <button key={x.tipo || "todo"} type="button" onClick={() => setTipo(x.tipo)} aria-pressed={tipo === x.tipo}
              className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${tipo === x.tipo ? "bg-[#0a2f5c] text-white shadow-[0_10px_24px_-12px_rgb(10_47_92/0.7)]" : "border border-border bg-white hover:bg-secondary"}`}>{x.t}</button>
          ))}
        </div>

        {/* 4 · LÍNEA DE TIEMPO: un bloque por día; las tarjetas entran desde la derecha una tras otra */}
        {porDia.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-dashed border-border bg-white p-8 text-center">
            <p className="font-extrabold">No hay movimiento con ese filtro esta semana.</p>
            <p className="mt-1 text-muted-foreground">Prueba con otra provincia o área, o activa una alerta y te avisamos.</p>
          </div>
        ) : (
          <div className="pl-linea relative mt-10">
            {porDia.map(([k, avs]) => (
              <section key={k} className="relative pb-6 pl-8 md:pl-12">
                <span aria-hidden="true" className={`absolute left-0 top-1.5 size-4 rounded-full ring-4 ring-[#f3f6fb] md:left-[.35rem] ${k === hoy ? "pl-punto bg-[#2fbf71]" : "bg-[#1d6ff2]"}`} />
                <h3 className="font-display text-lg font-bold capitalize text-[#0a2f5c]">{nombreDia(k, avs[0]!)} <span className="text-sm font-semibold normal-case text-muted-foreground">· {avs.length} {avs.length === 1 ? "aviso" : "avisos"}</span></h3>
                <ul className="mt-3 grid gap-3 md:grid-cols-2">
                  {avs.map((a, i) => <Tarjeta key={a.id} a={a} i={i} onAlerta={pedirAlerta} />)}
                </ul>
              </section>
            ))}
          </div>
        )}

        {/* 5 · ALERTA: con el área y la provincia del aviso ya puestas */}
        <section id="alerta" className="mt-14 scroll-mt-28 rounded-[2rem] bg-[#0a2f5c] p-6 text-white md:p-10">
          <div className="grid gap-6 md:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] md:items-center">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.2em] text-[#ffd84d]"><BellRing className="size-4" aria-hidden="true" /> No tienes que estar pendiente</p>
              <h2 className="mt-2 font-display text-3xl font-bold leading-tight">Que el pulso te llegue al correo</h2>
              <p className="mt-2 text-white/75">Elige tu área y tu provincia. Cuando salga algo nuevo, te avisamos. Gratis y lo puedes quitar cuando quieras.</p>
            </div>
            <div className="rounded-2xl bg-white p-4 text-foreground">
              <AlertaForm key={alerta.n} areaInicial={alerta.area ?? ""} provinciaInicial={alerta.provincia ?? ""} compacta />
            </div>
          </div>
        </section>

        <p className="mx-auto mt-8 max-w-3xl text-center text-xs text-muted-foreground">
          Cómo se arma: todo sale de las vacantes publicadas en Enlace Laboral en los últimos 7 días. Nada se escribe a mano. «Vacante clara» = dice sueldo, empresa, requisitos, funciones, cómo aplicar y tiene fuente verificable. Las vacantes confidenciales no muestran la empresa.
        </p>
      </main>
      <Footer />
    </div>
  );
}

function Tarjeta({ a, i, onAlerta }: { a: AvisoPulso; i: number; onAlerta: (a: AvisoPulso) => void }) {
  // La hora con que se calculan los tiempos («hace 3 h», «Nueva»…): la de la página al conectarla; después, la real (ver lib/reloj).
  const ahora = useAhora();
  const t = TIPOS_PULSO.find((x) => x.tipo === a.tipo)!;
  const Icono = ICONO[a.tipo];
  const url = a.enlace.vacante ? `${SITIO}/vacantes/${a.enlace.vacante}` : a.enlace.empleos ? `${SITIO}/empleos/${a.enlace.empleos}` : a.empresa ? `${SITIO}/empresa/${a.empresa.slug}` : `${SITIO}/pulso`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${a.titulo}. ${url}`)}`;
  return (
    <li className="fx-reveal fx-right" style={{ "--fx-d": `${Math.min(i, 6) * 70}ms` } as Css}>
      <article className="flex h-full flex-col rounded-3xl bg-white p-5 shadow-[0_18px_40px_-32px_rgb(10_47_92/0.6)] ring-1 ring-border transition hover:-translate-y-0.5 hover:ring-[#1d6ff2]/30">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide" style={{ color: t.color, backgroundColor: t.fondo }}>
            <Icono className="size-3.5" aria-hidden="true" /> {t.t}
          </span>
          <time dateTime={a.fecha} className="text-xs font-semibold text-muted-foreground">{hace(a.fecha, ahora)}</time>
        </div>
        <div className="mt-3 flex items-start gap-3">
          {a.empresa ? <EmpresaAvatar nombre={a.empresa.nombre} className="size-11 shrink-0 text-base" /> : a.cifra ? <span className="grid min-w-11 shrink-0 place-items-center rounded-2xl px-2 py-2 font-display text-lg font-bold tabular-nums" style={{ color: t.color, backgroundColor: t.fondo }}>{a.cifra}</span> : null}
          <div className="min-w-0">
            <h4 className="text-balance font-extrabold leading-snug text-[#0a2f5c]">{a.titulo}</h4>
            <p className="mt-1 text-sm text-muted-foreground">{a.texto}</p>
          </div>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
          {a.enlace.vacante ? (
            <Link to="/vacantes/$id" params={{ id: a.enlace.vacante }} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1d6ff2] px-4 text-sm font-bold text-white hover:bg-[#1557c4]">{a.enlace.t} <ArrowRight className="size-4" aria-hidden="true" /></Link>
          ) : a.enlace.empleos ? (
            <Link to="/empleos/$slug" params={{ slug: a.enlace.empleos }} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1d6ff2] px-4 text-sm font-bold text-white hover:bg-[#1557c4]">{a.enlace.t} <ArrowRight className="size-4" aria-hidden="true" /></Link>
          ) : a.empresa ? (
            <Link to="/empresa/$id" params={{ id: a.empresa.slug }} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1d6ff2] px-4 text-sm font-bold text-white hover:bg-[#1557c4]">{a.enlace.t} <ArrowRight className="size-4" aria-hidden="true" /></Link>
          ) : null}
          {a.empresa && a.enlace.vacante && (
            <Link to="/empresa/$id" params={{ id: a.empresa.slug }} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3 text-sm font-bold hover:bg-secondary"><Star className="size-4" aria-hidden="true" /> Empresa</Link>
          )}
          {a.alerta && (
            <button type="button" onClick={() => onAlerta(a)} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3 text-sm font-bold hover:bg-secondary"><BellRing className="size-4" aria-hidden="true" /> Avísame</button>
          )}
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" aria-label="Compartir por WhatsApp" className="ml-auto grid size-9 place-items-center rounded-full text-[#0f7a43] hover:bg-[#e2f5ea]"><MessageCircle className="size-4" aria-hidden="true" /></a>
        </div>
      </article>
    </li>
  );
}

