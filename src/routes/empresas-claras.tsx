import { createFileRoute, Link } from "@tanstack/react-router";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Award, BadgeCheck, Check, Crown, Info, Search, Share2, Sparkles, Trophy } from "lucide-react";
import { toast } from "sonner";

import { SelloEmpresa } from "@/components/empresa/Sello";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { NIVELES_SELLO, NOMBRE_SELLO, rankingEmpresas, type FilaRanking } from "@/lib/motivar-empresas";
import { iniciarFx } from "@/lib/fx-pagina";
import { publicadasCompartidas, SITIO } from "@/lib/vacantes";

type Css = CSSProperties & Record<`--${string}`, string | number>;
const MEDALLA = ["#f5a700", "#9aa6b8", "#c9763a"] as const;
const CRITERIOS = ["Dice el salario (un rango también cuenta)", "Dice el nombre de la empresa", "Tiene requisitos claros", "Explica funciones u horario", "Dice cómo aplicar", "Tiene una fuente que se puede verificar"];
const FRASE = "Saber lo que te espera quita la ansiedad de aplicar a ciegas.";

const MES = new Intl.DateTimeFormat("es-DO", { month: "long", year: "numeric", timeZone: "America/Santo_Domingo" });

export const Route = createFileRoute("/empresas-claras")({
  loader: async ({ context }) => {
    const todas = await publicadasCompartidas(context.queryClient).catch(() => []);
    const filas = rankingEmpresas(todas);
    const conSueldo = todas.length ? Math.round((todas.filter((j) => j.salarioMin > 0).length / todas.length) * 100) : 0;
    return { filas, vacantes: todas.length, conSueldo, mes: MES.format(new Date()) };
  },
  head: ({ loaderData }) => {
    const n = loaderData?.filas.filter((f) => f.sello).length ?? 0;
    const title = `Empresas con vacantes claras en RD · ${loaderData?.mes ?? ""} | Enlace Laboral`;
    const desc = `Ranking de las empresas dominicanas con vacantes que dicen sueldo, requisitos, funciones y cómo aplicar. ${n ? `${n} empresas tienen el sello este mes.` : ""}`;
    return { meta: [{ title }, { name: "description", content: desc }, { property: "og:title", content: title }, { property: "og:description", content: desc }], links: [{ rel: "canonical", href: `${SITIO}/empresas-claras` }] };
  },
  component: EmpresasClaras,
});

function EmpresasClaras() {
  const d = Route.useLoaderData();
  const [area, setArea] = useState("");
  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  const conSello = useMemo(() => d.filas.filter((f) => f.sello), [d.filas]);
  const areas = useMemo(() => {
    const m = new Map<string, number>();
    for (const f of conSello) for (const a of f.areas) m.set(a, (m.get(a) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([a]) => a);
  }, [conSello]);
  const lista = area ? conSello.filter((f) => f.areas.includes(area)) : conSello;
  const podio = area ? [] : conSello.slice(0, 3);
  const resto = area ? lista : lista.slice(3);
  const cuenta = (n: string) => conSello.filter((f) => f.sello?.nivel === n).length;
  const cinta = conSello.slice(0, 18);
  const palabras = FRASE.split(" ");
  const C = 2 * Math.PI * 88;

  const compartir = async () => {
    const url = `${SITIO}/empresas-claras`;
    const texto = `Estas son las empresas dominicanas con vacantes que dicen claro el sueldo y los requisitos (${d.mes}).`;
    try {
      if (navigator.share) await navigator.share({ title: NOMBRE_SELLO, text: texto, url });
      else { await navigator.clipboard.writeText(`${texto} ${url}`); toast.success("Enlace copiado"); }
    } catch { /* cancelado */ }
  };

  const datos: [number, string, string][] = [
    [conSello.length, "", "empresas con sello"],
    [cuenta("oro"), "", "con sello Oro"],
    [d.vacantes, "", "vacantes revisadas"],
    [d.conSueldo, "%", "dicen el sueldo"],
  ];

  return (
    <div ref={raiz} className="min-h-screen bg-[#041a36]">
      <Header />
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-[60] h-[3px]"><div data-fx-progreso className="h-full origin-left bg-gradient-to-r from-[#ffd84d] via-[#f5a700] to-[#1d6ff2]" style={{ transform: "scaleX(0)" }} /></div>

      {/* 1 · PORTADA: entrada en cascada + medalla 3D + profundidad con el cursor + números que cuentan */}
      <section data-fx-stack-first data-fx-depth className="relative flex min-h-[calc(100svh-var(--hdr,72px)+40px)] flex-col justify-center overflow-hidden bg-[#0a2f5c] text-white">
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -left-24 -top-24 size-[28rem] rounded-full bg-[#1d6ff2] opacity-50 blur-[110px]" />
        <div aria-hidden="true" className="fx-blob pointer-events-none absolute -bottom-40 right-0 size-[30rem] rounded-full bg-[#f5a700] opacity-30 blur-[110px] [animation-delay:-8s]" />
        <div aria-hidden="true" className="ec-rayos pointer-events-none absolute inset-0" />
        <div aria-hidden="true" className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: "radial-gradient(white 1px, transparent 1px)", backgroundSize: "18px 18px" }} />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-20 pt-12 sm:px-6 md:pb-24 md:pt-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,.85fr)]">
          <div>
            <p className="fx-up inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-extrabold uppercase tracking-wider ring-1 ring-white/15"><Trophy className="size-4 text-[#ffd84d]" aria-hidden="true" /> Ranking de {d.mes}</p>
            <h1 className="fx-up mt-4 max-w-3xl text-balance font-display text-[2.2rem] font-bold leading-[1.05] tracking-tight [animation-delay:.1s] md:text-6xl">
              Empresas con vacantes <span className="ec-oro">claras</span>
            </h1>
            <p className="fx-up mt-4 max-w-2xl text-lg text-white/80 [animation-delay:.2s]">Las que dicen el sueldo, los requisitos, las funciones y cómo aplicar. Porque saber lo que te espera quita la ansiedad de aplicar a ciegas.</p>
            <dl className="fx-up mt-7 grid max-w-2xl grid-cols-2 gap-3 [animation-delay:.3s] sm:grid-cols-4">
              {datos.map(([n, suf, t]) => (
                <div key={t} className="ec-dato rounded-2xl bg-white/[0.08] px-4 py-3 ring-1 ring-white/10 backdrop-blur">
                  <dd className="font-display text-3xl font-bold tabular-nums"><span data-count={n}>{n.toLocaleString("es-DO")}</span>{suf}</dd>
                  <dt className="text-xs font-semibold text-white/70">{t}</dt>
                </div>
              ))}
            </dl>
            <div className="fx-up mt-7 flex flex-wrap gap-3 [animation-delay:.4s]">
              <a href="#ranking" className="fx-btn inline-flex h-12 items-center gap-2 rounded-full bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c]"><Trophy className="size-5" aria-hidden="true" /> Ver el ranking</a>
              <button type="button" onClick={() => void compartir()} className="fx-btn inline-flex h-12 items-center gap-2 rounded-full bg-white/10 px-5 font-bold text-white ring-1 ring-white/25 hover:bg-white/15"><Share2 className="size-4" aria-hidden="true" /> Compartir</button>
            </div>
          </div>

          <div className="fx-up relative mx-auto hidden w-full max-w-sm [animation-delay:.35s] sm:block">
            <div className="fx-depth-back relative mx-auto aspect-square w-72 md:w-80">
              <svg viewBox="0 0 200 200" className="absolute inset-0 size-full" aria-hidden="true">
                <circle className="fx-orbit" cx="100" cy="100" r="96" fill="none" stroke="rgb(255 216 77 / .35)" strokeWidth="1.2" strokeDasharray="2 7" />
                <circle cx="100" cy="100" r="88" fill="none" stroke="rgb(255 255 255 / .1)" strokeWidth="7" />
                <circle className="fx-ring" cx="100" cy="100" r="88" fill="none" stroke="url(#ec-g)" strokeWidth="7" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - d.conSueldo / 100)} transform="rotate(-90 100 100)" style={{ "--fx-c": C } as Css} />
                <defs><linearGradient id="ec-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd84d" /><stop offset="1" stopColor="#f5a700" /></linearGradient></defs>
              </svg>
              <div className="ec-medalla absolute inset-[17%] grid place-items-center rounded-full">
                <span aria-hidden="true" className="absolute inset-2 rounded-full border-2 border-white/60" />
                <div className="relative text-center text-[#6b4500]">
                  <Award className="mx-auto size-10" strokeWidth={2.2} aria-hidden="true" />
                  <p className="font-display text-4xl font-bold leading-none tabular-nums"><span data-count={d.conSueldo}>{d.conSueldo}</span>%</p>
                  <p className="mt-1 text-[11px] font-extrabold uppercase tracking-wider">dice el sueldo</p>
                </div>
              </div>
            </div>
            <div className="fx-depth-front pointer-events-none absolute inset-0">
              {podio.map((f, i) => (
                <div key={f.slug} className={`fx-pop absolute flex max-w-[13rem] items-center gap-2 rounded-2xl bg-white/95 p-2 pr-3 text-[#0a2f5c] shadow-[0_18px_40px_-18px_rgb(0_0_0/0.6)] ${["-left-6 top-6", "-right-4 top-1/2", "bottom-2 left-2"][i]}`}
                  style={{ animationDelay: `${0.8 + i * 0.25}s, ${1.6 + i * 0.4}s` }}>
                  <span className="grid size-7 shrink-0 place-items-center rounded-full font-display text-sm font-bold text-white" style={{ backgroundColor: MEDALLA[i] }}>{i + 1}</span>
                  <span className="min-w-0"><span className="block truncate text-sm font-extrabold">{f.nombre}</span><span className="block text-[11px] font-bold text-muted-foreground">{f.puntaje} de 100</span></span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <a href="#ranking" className="fx-up absolute bottom-14 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-xs font-extrabold uppercase tracking-[.2em] text-[#ffd84d] [animation-delay:1s] md:flex">
          Descubre el podio <span aria-hidden="true" className="ec-baja grid size-8 place-items-center rounded-full ring-1 ring-[#ffd84d]/50">↓</span>
        </a>
      </section>

      {/* Todo lo de abajo se monta sobre la portada */}
      <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-[#f3f6fb]">
        {/* 2 · CINTA INFINITA con las empresas que tienen sello */}
        {cinta.length > 2 && (
          <div className="fx-marquee rounded-t-[40px] bg-gradient-to-r from-[#ffd84d] via-[#ffe58a] to-[#f5a700] py-4 text-[#0a2f5c]" aria-label="Empresas con sello este mes">
            <ul>
              {[...cinta, ...cinta].map((f, i) => (
                <li key={`${f.slug}-${i}`} aria-hidden={i >= cinta.length || undefined} className="flex shrink-0 items-center gap-2 px-5 text-sm font-extrabold">
                  <BadgeCheck className="size-4 shrink-0" aria-hidden="true" /> {f.nombre}
                  <span className="rounded-full bg-[#0a2f5c]/10 px-2 py-0.5 text-[11px] uppercase tracking-wide">{f.sello?.t}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <main id="ranking" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-12 sm:px-6">
          {conSello.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border bg-surface p-8 text-center">
              <p className="font-extrabold">Este mes todavía ninguna empresa llega al sello.</p>
              <p className="mt-1 text-muted-foreground">Basta con publicar vacantes con sueldo, requisitos y funciones.</p>
            </div>
          ) : (
            <>
              <div className="text-center">
                <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#e08a00]">El podio del mes</p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0a2f5c] md:text-4xl">Las más claras de {d.mes.split(" ")[0]}</h2>
              </div>

              {areas.length > 1 && (
                <div className="mt-6 flex flex-wrap justify-center gap-2" role="group" aria-label="Filtrar por área">
                  {["", ...areas].map((a) => <button key={a || "todas"} type="button" onClick={() => setArea(a)} aria-pressed={area === a} className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${area === a ? "bg-[#0a2f5c] text-white shadow-[0_10px_24px_-12px_rgb(10_47_92/0.7)]" : "border border-border bg-surface hover:bg-secondary"}`}>{a || "Todas las áreas"}</button>)}
                </div>
              )}

              {/* 3 · PODIO: los pedestales suben con el scroll y el primer lugar lleva un aro de luz */}
              {podio.length > 0 && (
                <div data-scrub className="ec-podio mt-10 grid items-end gap-5 md:grid-cols-3">
                  {podio.map((f, i) => <Podio key={f.slug} f={f} puesto={i + 1} />)}
                </div>
              )}

              {/* 4 · FRASE: las palabras se encienden mientras se baja */}
              {!area && (
                <p data-scrub="steps" aria-label={FRASE} className="fx-words mx-auto mt-20 max-w-3xl text-balance text-center font-display text-3xl font-bold leading-tight tracking-tight text-[#0a2f5c] md:text-5xl" style={{ "--n": palabras.length } as Css}>
                  {palabras.map((w, i) => <span key={i} aria-hidden="true" style={{ "--i": i } as Css} className={/ansiedad|ciegas/.test(w) ? "text-[#e08a00]" : ""}>{w} </span>)}
                </p>
              )}

              {/* 5 · RANKING: las filas entran una tras otra y las barras se llenan */}
              {resto.length > 0 && (
                <ol key={area || "todas"} data-fx-seen className="ec-filas mt-14 divide-y divide-border overflow-hidden rounded-3xl border border-border bg-surface shadow-[0_24px_50px_-36px_rgb(10_47_92/0.5)]" start={podio.length + 1}>
                  {resto.map((f, i) => (
                    <li key={f.slug} style={{ "--i": Math.min(i, 14) } as Css}>
                      <Link to="/empresa/$id" params={{ id: f.slug }} className="ec-fila grid grid-cols-[2rem_auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 sm:grid-cols-[2.5rem_auto_minmax(0,1fr)_10rem_auto]">
                        <span className="text-center font-display text-lg font-bold text-muted-foreground tabular-nums">{podio.length + i + 1}</span>
                        <EmpresaAvatar nombre={f.nombre} className="size-10 text-base" />
                        <span className="min-w-0"><span className="block truncate font-bold">{f.nombre}</span><span className="block truncate text-xs text-muted-foreground">{f.vacantes} {f.vacantes === 1 ? "vacante" : "vacantes"} · {f.conSueldo}% con sueldo{f.areas[0] ? ` · ${f.areas[0]}` : ""}</span></span>
                        <span className="hidden items-center gap-2 sm:flex"><span className="h-2 flex-1 overflow-hidden rounded-full bg-[#e7ebf2]"><span className="ec-barra block h-full rounded-full bg-gradient-to-r from-[#0f7a43] to-[#2fbf71]" style={{ width: `${f.puntaje}%` }} /></span><span className="w-8 text-right text-sm font-bold tabular-nums">{f.puntaje}</span></span>
                        {f.sello && <SelloEmpresa s={f.sello} />}
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </>
          )}

          {/* 6 · CÓMO LO MEDIMOS: los 6 datos se marcan uno a uno con el scroll */}
          <section className="mt-20 grid gap-8 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:items-center">
            <div className="fx-reveal fx-left">
              <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.2em] text-[#1d6ff2]"><Info className="size-4" aria-hidden="true" /> Cómo lo medimos</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0a2f5c] md:text-4xl">6 datos que toda vacante debería decir</h2>
              <p className="mt-3 text-muted-foreground">Revisamos cada vacante publicada en Enlace en los últimos 30 días. Cada una suma por estos 6 datos, y el puntaje de la empresa es el promedio de sus vacantes (de 0 a 100). El sello mide la información que traen las vacantes, no si la empresa es buena o mala para trabajar: para eso están las opiniones de su perfil.</p>
            </div>
            <ul data-scrub="steps" className="ec-check grid gap-3 sm:grid-cols-2" style={{ "--n": CRITERIOS.length } as Css}>
              {CRITERIOS.map((t, i) => (
                <li key={t} style={{ "--i": i } as Css} className="ec-crit flex items-start gap-3 rounded-2xl bg-surface p-4 ring-1 ring-border">
                  <span className="ec-crit-ico grid size-8 shrink-0 place-items-center rounded-full text-white"><Check className="size-4" strokeWidth={3} aria-hidden="true" /></span>
                  <span className="pt-1 text-sm font-semibold">{t}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 7 · NIVELES DEL SELLO: medallas que se voltean al entrar y se inclinan con el cursor */}
          <div data-fx-seen className="fx-cards mt-10 grid gap-4 sm:grid-cols-3">
            {NIVELES_SELLO.map((n, i) => (
              <div key={n.nivel} className="fx-flip fx-tilt rounded-3xl bg-surface p-5 ring-1 ring-border" style={{ animationDelay: `${i * 120}ms` }}>
                <SelloEmpresa s={{ ...n, siguiente: null }} tam="grande" />
                <p className="mt-3 text-sm"><b>{n.puntaje} puntos o más</b> y al menos {n.vacantes} {n.vacantes === 1 ? "vacante" : "vacantes"} en el mes.</p>
                <p className="mt-2 text-xs font-bold text-muted-foreground">{cuenta(n.nivel)} {cuenta(n.nivel) === 1 ? "empresa lo tiene" : "empresas lo tienen"} este mes</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-center text-xs text-muted-foreground">No incluimos empresas confidenciales ni consultoras de reclutamiento. El ranking cambia todos los días con las vacantes nuevas.</p>

          {/* 8 · CIERRE: zoom que se abre */}
          <section data-scrub className="fx-zoom relative mt-20 overflow-hidden bg-[#0a2f5c] p-8 text-white md:p-12">
            <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 size-80 rounded-full bg-[#f5a700]/25 blur-[90px]" />
            <div className="relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="fx-zoom-text">
                <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.2em] text-[#ffd84d]"><Sparkles className="size-4" aria-hidden="true" /> ¿Tu empresa no aparece?</p>
                <p className="mt-2 max-w-xl font-display text-3xl font-bold leading-tight md:text-4xl">Publica claro y gánate el sello</p>
                <p className="mt-3 max-w-xl text-white/80">Publica gratis con sueldo y requisitos. Las vacantes claras salen primero y tu empresa gana su sello, con una insignia para presumirlo en tus redes.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link to="/empresas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-full bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c]">Publicar gratis <ArrowRight className="size-4" aria-hidden="true" /></Link>
                  <Link to="/vacantes" className="fx-btn inline-flex h-12 items-center gap-2 rounded-full bg-white/10 px-5 font-bold ring-1 ring-white/25 hover:bg-white/15"><Search className="size-4" aria-hidden="true" /> Busco empleo</Link>
                </div>
                <p className="mt-4 text-sm text-white/65">¿Buscas empleo? En vacantes, toca el filtro «Vacantes claras 6/6» y ve solo las que dicen todo.</p>
              </div>
              <div aria-hidden="true" className="fx-zoom-art mx-auto hidden size-44 place-items-center rounded-full md:grid ec-medalla">
                <Crown className="size-20 text-[#6b4500]" strokeWidth={1.8} />
              </div>
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </div>
  );
}

function Podio({ f, puesto }: { f: FilaRanking; puesto: number }) {
  const medalla = MEDALLA[puesto - 1]!;
  const orden = ["md:order-2", "md:order-1", "md:order-3"][puesto - 1];
  const alto = ["md:h-40", "md:h-28", "md:h-20"][puesto - 1];
  return (
    <div className={`ec-puesto ${orden}`} style={{ "--k": puesto } as Css}>
      <Link to="/empresa/$id" params={{ id: f.slug }} className={`ec-tarjeta fx-tilt group relative block overflow-hidden rounded-3xl bg-surface p-5 ring-1 ring-border ${puesto === 1 ? "ec-primero" : ""}`}>
        {puesto === 1 && <Crown aria-hidden="true" className="ec-corona absolute right-4 top-4 size-7 text-[#f5a700]" />}
        <span aria-hidden="true" className="absolute -right-3 -top-6 font-display text-[7rem] font-bold leading-none opacity-[0.08]" style={{ color: medalla }}>{puesto}</span>
        <div className="flex items-center gap-3">
          <EmpresaAvatar nombre={f.nombre} className={puesto === 1 ? "size-16 text-3xl" : "size-14 text-2xl"} />
          <div className="min-w-0"><p className="truncate font-display text-lg font-bold leading-tight group-hover:underline">{f.nombre}</p>{f.sello && <SelloEmpresa s={f.sello} className="mt-1" />}</div>
        </div>
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-[#f3f6fb] p-2"><dd className="font-display text-xl font-bold">{f.puntaje}</dd><dt className="text-[11px] font-semibold text-muted-foreground">puntos</dt></div>
          <div className="rounded-xl bg-[#f3f6fb] p-2"><dd className="font-display text-xl font-bold">{f.vacantes}</dd><dt className="text-[11px] font-semibold text-muted-foreground">vacantes</dt></div>
          <div className="rounded-xl bg-[#f3f6fb] p-2"><dd className="font-display text-xl font-bold">{f.conSueldo}%</dd><dt className="text-[11px] font-semibold text-muted-foreground">con sueldo</dt></div>
        </dl>
      </Link>
      <div aria-hidden="true" className={`ec-pedestal mt-3 hidden place-items-center rounded-t-2xl md:grid ${alto}`} style={{ background: `linear-gradient(180deg, ${medalla}, color-mix(in srgb, ${medalla} 55%, #0a2f5c))` }}>
        <span className="font-display text-5xl font-bold text-white/90">{puesto}</span>
      </div>
    </div>
  );
}
