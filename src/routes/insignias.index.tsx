import { createFileRoute, Link } from "@tanstack/react-router";
import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, BadgeCheck, CalendarCheck, CheckCircle2, Clock, Eye, Linkedin, ListChecks, Loader2, MessageCircle, Repeat, RotateCcw, ShieldCheck, Sparkles, Target, Trophy, X } from "lucide-react";
import { toast } from "sonner";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { MarcaEnlace, Medalla } from "@/components/insignias/Sello";
import { RutaTalento, SiguienteEscalon } from "@/components/insignias/Ruta";
import { BotonImagenInsignia } from "@/components/insignias/Compartir";
import { PruebaRelampago } from "@/components/insignias/Muestra";
import { leerCV } from "@/lib/cv";
import {
  NIVEL_SENTIDO, NIVEL_TXT, PERFILA, PRUEBAS, agregarPendiente, estaVigente, linkedinUrl, serieInsignia, vigenteHasta, guardarInsignia, infoPrueba, leerPendientes, ordenarPorPuesto,
  leerVacanteOrigen, olvidarVacanteOrigen, quitarPendiente, useInsignias, verificarUrl, type InfoPrueba, type Insignia, type Nivel, type PruebaInsignia,
} from "@/lib/insignias";
import { consultarInsignias, insigniasActivas, pedirInsignia } from "@/lib/insignias.functions";
import { SITIO } from "@/lib/vacantes";
import { iniciarFx } from "@/lib/fx-pagina";

type Css = React.CSSProperties & Record<`--${string}`, string | number>;

/** Lo que la gente suele poner en el CV sin poder demostrarlo (se tacha y se cambia por la insignia). */
const DICE_EL_CV: Record<PruebaInsignia, string> = {
  servicio_cliente: "Excelente trato al cliente",
  excel_word: "Dominio de Office",
  ortografia_redaccion: "Buena redacción",
  calculo_caja: "Manejo de caja",
};

const PASOS = [
  ["Eliges y empiezas", "Pones tu nombre y tu correo. La prueba se abre aquí mismo, en tu celular, con letra grande y sin descargar nada.", ListChecks, "#5B39F9"],
  ["Respondes con calma", "Situaciones reales del trabajo, con reloj. Tu avance se guarda solo: si se te va el internet, sigues donde ibas.", Clock, "#12a5a0"],
  ["Ganas tu sello", "Si logras el nivel, tu insignia sale en tu CV, viaja con cada aplicación y la puedes llevar a LinkedIn.", Trophy, "#d99a00"],
] as const;

const REGLAS = [
  ["Suma, nunca resta", "Si no llegas al nivel, no se muestra en ningún lado y te decimos qué practicar.", ShieldCheck],
  ["Plata y oro", "Sólido (70 % o más): lo haces bien sin supervisión. Destacado (85 % o más): lo dominas.", Sparkles],
  ["Vale 12 meses", "Las habilidades se renuevan, y tu insignia también. Repite para mantenerla vigente.", Repeat],
  ["Tu privacidad primero", "La empresa ve tu nivel y lo verifica con el número de serie; nunca tus respuestas.", Eye],
] as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/insignias/")({
  validateSearch: (s: Record<string, unknown>): { insignia?: string; prueba?: PruebaInsignia } => ({
    ...(typeof s["insignia"] === "string" && UUID.test(s["insignia"]) ? { insignia: s["insignia"] } : {}),
    ...(typeof s["prueba"] === "string" && infoPrueba(s["prueba"]) ? { prueba: s["prueba"] as PruebaInsignia } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Insignias de habilidades verificadas | Enlace Laboral" },
      { name: "description", content: "Demuestra lo que sabes hacer con una prueba corta y gratis: servicio al cliente, Excel y Word, ortografía o caja. Si logras el nivel, tu insignia verificada sale en tu CV." },
      { property: "og:title", content: "Demuestra lo que sabes hacer · Insignias verificadas por Enlace Laboral" },
      { property: "og:description", content: "Pruebas cortas y gratis desde el celular. Tu insignia sale en tu CV y la empresa la puede verificar." },
      ...metaImagen(imagenPagina("insignias"), "Insignias de habilidades. Haz la prueba gratis y súmala a tu CV."),
    ],
    links: [
      { rel: "canonical", href: `${SITIO}/insignias` },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400..800&display=swap" },
    ],
  }),
  component: PaginaInsignias,
});

const FUENTE = { fontFamily: "Manrope, Figtree, ui-sans-serif, system-ui, sans-serif" };

type Resultado = { tipo: "ganada"; insignia: Insignia } | { tipo: "sin_nivel"; prueba: PruebaInsignia } | null;

function PaginaInsignias() {
  const { insignia: refRegreso, prueba: pruebaPedida } = Route.useSearch();
  const { ganadas, pendientes, listo } = useInsignias();
  const [activas, setActivas] = useState<boolean | null>(null);
  const [elegida, setElegida] = useState<InfoPrueba | null>(null);
  const [resultado, setResultado] = useState<Resultado>(null);
  const [revisando, setRevisando] = useState(false);
  const [puesto, setPuesto] = useState("");
  const revisado = useRef(false);

  useEffect(() => {
    setPuesto(leerCV()?.puesto ?? "");
    insigniasActivas().then((r) => setActivas(r.activas)).catch(() => setActivas(false));
  }, []);

  // Al volver de la prueba (o al abrir la página con pruebas pendientes), se consulta el resultado.
  async function revisar(mostrar: boolean) {
    const refs = [...new Set([...(refRegreso ? [refRegreso] : []), ...leerPendientes().map((p) => p.ref)])].slice(0, 20);
    if (!refs.length) return;
    setRevisando(true);
    try {
      const estados = await consultarInsignias({ data: { refs } });
      let mostrado: Resultado = null;
      for (const e of estados) {
        if (e.estado === "terminada") {
          quitarPendiente(e.ref);
          if (e.nivel) {
            const ins: Insignia = { ref: e.ref, prueba: e.prueba, nivel: e.nivel, fecha: e.fecha ?? new Date().toISOString(), emisor: "enlace" };
            guardarInsignia(ins);
            if (!mostrado || e.ref === refRegreso) mostrado = { tipo: "ganada", insignia: ins };
          } else if (!mostrado || e.ref === refRegreso) {
            mostrado = { tipo: "sin_nivel", prueba: e.prueba };
          }
        } else if (e.estado === "vencida" || e.estado === "cancelada") {
          quitarPendiente(e.ref);
        }
      }
      if (mostrado) setResultado(mostrado);
      else if (mostrar) toast("Todavía no vemos la prueba terminada. Si ya la hiciste, espera un minuto y vuelve a revisar.");
    } catch (err) {
      if (mostrar) toast.error(err instanceof Error ? err.message : "No se pudo revisar ahora.");
    } finally {
      setRevisando(false);
    }
  }

  useEffect(() => {
    if (!listo || revisado.current) return;
    revisado.current = true;
    void revisar(false);
    if (refRegreso) window.history.replaceState(null, "", "/insignias");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo]);

  // Viene desde una vacante («Este puesto pide…»): se abre esa prueba directo.
  const abierta = useRef(false);
  useEffect(() => {
    if (!pruebaPedida || !listo || abierta.current || refRegreso) return;
    abierta.current = true;
    if (!pendientes.some((p) => p.prueba === pruebaPedida)) setElegida(infoPrueba(pruebaPedida));
    document.getElementById("pruebas")?.scrollIntoView();
  }, [pruebaPedida, listo, pendientes, refRegreso]);

  const orden = useMemo(() => ordenarPorPuesto(puesto), [puesto]);
  const ganada = (id: PruebaInsignia) => ganadas.find((g) => g.prueba === id);
  const pendiente = (id: PruebaInsignia) => pendientes.find((p) => p.prueba === id);
  const faltantes = orden.filter((p) => !ganada(p.id));
  const recomendada = puesto ? faltantes[0]?.id : undefined;

  const raiz = useRef<HTMLDivElement>(null);
  useEffect(() => (raiz.current ? iniciarFx(raiz.current) : undefined), []);
  const frase = "Un título dice lo que estudiaste. Una insignia dice lo que sabes hacer hoy.".split(" ");
  const satelites: { p: PruebaInsignia; n: Nivel; pos: string; d: string; t: number }[] = [
    { p: orden[1]?.id ?? "excel_word", n: "solido", pos: "left-[2%] top-[6%]", d: "0.9s, 1.6s", t: 0 },
    { p: orden[2]?.id ?? "ortografia_redaccion", n: "destacado", pos: "right-[0%] top-[14%]", d: "1.05s, 1.9s", t: 1 },
    { p: orden[3]?.id ?? "calculo_caja", n: "solido", pos: "bottom-[4%] left-[10%]", d: "1.2s, 2.2s", t: 2 },
  ];

  return (
    <div ref={raiz} className="ins-pagina min-h-screen bg-white text-[#06004b]" style={FUENTE}>
      <Header />
      <main>
        {/* 1 · PORTADA — entra en cascada, la medalla grande cae como un sello y las otras flotan con el cursor */}
        <section data-fx-stack-first data-fx-depth className="relative overflow-x-clip text-white" style={{ backgroundColor: PERFILA.azul }}>
          <div aria-hidden="true" className="fx-blob pointer-events-none absolute -left-24 -top-24 size-[30rem] rounded-full opacity-50 blur-[110px]" style={{ background: "#5B39F9" }} />
          <div aria-hidden="true" className="fx-blob pointer-events-none absolute -bottom-40 right-0 size-[28rem] rounded-full opacity-35 blur-[110px] [animation-delay:-6s]" style={{ background: "#12a5a0" }} />
          <div aria-hidden="true" className="ins-puntos pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-6 px-4 pb-24 pt-12 sm:px-6 md:grid-cols-[1.1fr_1fr] md:pb-28 md:pt-16">
            <div>
              <p className="fx-up inline-flex items-center gap-2 rounded-full bg-white/10 py-1.5 pl-1.5 pr-4 text-sm font-bold ring-1 ring-white/15">
                <MarcaEnlace size={24} /> Insignias de Enlace Laboral
              </p>
              <h1 className="fx-up mt-5 text-[42px] font-extrabold leading-[1.02] tracking-[-0.04em] [animation-delay:.1s] sm:text-[62px]">
                Demuestra lo que <span className="ins-degradado bg-gradient-to-r from-[#ffc24b] via-[#ff8a5b] to-[#ff6f91] bg-clip-text text-transparent">sabes hacer.</span>
              </h1>
              <p className="fx-up mt-4 max-w-xl text-[17px] leading-relaxed text-white/80 [animation-delay:.2s]">
                Una prueba corta, gratis y desde el celular. Si logras el nivel, ganas un <b className="text-white">sello verificado</b> que va en tu CV, en cada aplicación y en tu LinkedIn.
              </p>
              <dl className="fx-up mt-7 grid max-w-md grid-cols-4 gap-2 [animation-delay:.3s]">
                {[[PRUEBAS.length, "insignias"], [12, "preguntas"], [15, "minutos máx."], [12, "meses vigente"]].map(([n, t]) => (
                  <div key={t as string} className="rounded-2xl bg-white/[0.07] px-2 py-3 text-center ring-1 ring-white/10">
                    <dt className="sr-only">{t as string}</dt>
                    <dd className="text-[26px] font-extrabold leading-none text-[#f9c400]" data-count={n as number}>{n as number}</dd>
                    <dd className="mt-1 text-[11px] font-semibold leading-tight text-white/65">{t as string}</dd>
                  </div>
                ))}
              </dl>
              <div className="fx-up mt-8 flex flex-wrap items-center gap-3 [animation-delay:.4s]">
                <a href="#pruebas" className="fx-btn inline-flex h-12 items-center gap-2 rounded-full bg-[#f9c400] px-6 text-[15px] font-extrabold text-[#06004b]">Elegir mi prueba <ArrowRight className="size-5" /></a>
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-white/70"><ShieldCheck className="size-4 text-[#f9c400]" /> Suma, nunca resta</span>
              </div>
            </div>

            <div className="relative mx-auto aspect-square w-full max-w-[25rem]" aria-hidden="true">
              <svg viewBox="0 0 100 100" className="fx-depth-back absolute inset-[4%]"><g className="fx-orbit"><circle cx="50" cy="50" r="47" fill="none" stroke="white" strokeOpacity=".22" strokeWidth=".5" strokeDasharray="1.5 3" /></g></svg>
              <svg viewBox="0 0 100 100" className="fx-depth-back absolute inset-[18%]"><g className="fx-orbit ins-orbita-inversa"><circle cx="50" cy="50" r="47" fill="none" stroke="#f9c400" strokeOpacity=".35" strokeWidth=".7" strokeDasharray="10 6" /></g></svg>
              <div className="fx-depth-back absolute inset-0 grid place-items-center">
                <div className="relative">
                  <span className="ins-onda absolute inset-0 rounded-full border-2 border-[#f9c400]" />
                  <span className="ins-onda absolute inset-0 rounded-full border-2 border-white/60 [animation-delay:.95s]" />
                  <div className="ins-sellar ins-flota [animation-delay:.45s,1.4s]">
                    <span className="ins-brillo block rounded-full"><Medalla prueba={orden[0]?.id ?? "servicio_cliente"} nivel="destacado" size={200} /></span>
                  </div>
                </div>
              </div>
              <div className="fx-depth-front absolute inset-0">
                {satelites.map((x) => (
                  <div key={x.p} className={`fx-pop absolute ${x.pos}`} style={{ animationDelay: x.d }}>
                    <div className="rounded-[1.4rem] bg-white/[0.08] p-2.5 ring-1 ring-white/15 backdrop-blur" style={{ rotate: `${x.t === 1 ? 6 : -6}deg` }}>
                      <Medalla prueba={x.p} nivel={x.n} size={72} />
                    </div>
                    <p className="mt-1.5 text-center text-[11px] font-extrabold text-white/80">{infoPrueba(x.p)?.sello}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Todo lo que sigue se monta sobre la portada */}
        <div data-fx-stack className="relative z-10 rounded-t-[40px] bg-white">
          <div className="sticky z-40 h-[3px]" style={{ top: "var(--hdr, 64px)" }}><div data-fx-progreso className="h-full origin-left bg-gradient-to-r from-[#f9c400] via-[#ff6f91] to-[#5B39F9]" style={{ transform: "scaleX(0)" }} /></div>

          {/* 2 · CINTA — los lemas pasan sin parar */}
          <div className="fx-marquee ins-cinta pt-7" aria-label="Las insignias y lo que dicen de ti">
            <ul>
              {[...PRUEBAS, ...PRUEBAS].map((p, i) => (
                <li key={`${p.id}${i}`} aria-hidden={i >= PRUEBAS.length || undefined} className="mx-3 flex shrink-0 items-center gap-3 rounded-full bg-[#f4f2ff] py-2 pl-2 pr-5">
                  <Medalla prueba={p.id} nivel={i % 2 ? "solido" : "destacado"} size={34} />
                  <span className="text-sm font-extrabold">{p.sello}</span>
                  <span className="text-sm italic text-[#4b4680]">«{p.lema}»</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Mis insignias y pruebas en curso */}
          {(ganadas.length > 0 || pendientes.length > 0) && (
            <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
              <div className="fx-reveal rounded-[1.75rem] bg-[#f4f2ff] p-6 sm:p-8">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="min-w-[14rem] flex-1">
                    <p className="text-sm font-bold text-[#5B39F9]">Tu vitrina</p>
                    <h2 className="text-2xl font-extrabold tracking-tight">{ganadas.length ? (faltantes.length ? `Llevas ${PRUEBAS.length - faltantes.length} de ${PRUEBAS.length} insignias` : "Colección completa: eres talento verificado") : "Tus pruebas en curso"}</h2>
                    {ganadas.length > 0 && (
                      <div className="mt-3 h-2 max-w-sm overflow-hidden rounded-full bg-[#06004b]/10" role="progressbar" aria-valuemin={0} aria-valuemax={PRUEBAS.length} aria-valuenow={PRUEBAS.length - faltantes.length} aria-label="Insignias ganadas">
                        <div className="fx-bar h-full rounded-full bg-gradient-to-r from-[#5B39F9] via-[#ff6f91] to-[#f9c400]" style={{ width: `${((PRUEBAS.length - faltantes.length) / PRUEBAS.length) * 100}%` }} />
                      </div>
                    )}
                  </div>
                  {pendientes.length > 0 && (
                    <button type="button" onClick={() => revisar(true)} disabled={revisando} className="inline-flex h-10 items-center gap-2 rounded-full border-[1.5px] border-[#06004b] bg-white px-4 text-sm font-bold disabled:opacity-60">
                      {revisando ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />} Ya terminé, revisar
                    </button>
                  )}
                </div>
                <div data-fx-seen className="fx-cards mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {ganadas.map((g, i) => (
                    <div key={g.ref} className="fx-flip fx-tilt flex items-center gap-3 rounded-2xl bg-white p-4 shadow-[0_10px_30px_-18px_rgb(6_0_75/0.35)]" style={{ animationDelay: `${i * 110}ms` }}>
                      <Medalla prueba={g.prueba} nivel={g.nivel} size={52} />
                      <div className="min-w-0">
                        <p className="font-extrabold leading-tight">{infoPrueba(g.prueba)?.sello}</p>
                        <p className="text-xs text-[#4b4680]">{infoPrueba(g.prueba)?.corto} · {NIVEL_TXT[g.nivel]} · {serieInsignia(g.ref)}</p>
                        {!estaVigente(g.fecha) && <p className="text-xs font-bold text-[#b45309]">Venció: repítela para renovarla</p>}
                        <span className="mt-0.5 flex flex-wrap gap-x-3">
                          <a href={verificarUrl(g.ref)} className="inline-flex items-center gap-1 text-xs font-bold text-[#5B39F9] hover:underline"><BadgeCheck className="size-3.5" /> Verificación</a>
                          {estaVigente(g.fecha) && <a href={linkedinUrl(g)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-[#0a66c2] hover:underline"><Linkedin className="size-3.5" /> LinkedIn</a>}
                          {estaVigente(g.fecha) && <BotonImagenInsignia i={g} />}
                        </span>
                      </div>
                    </div>
                  ))}
                  {ganadas.length > 0 && faltantes.filter((f) => !pendiente(f.id)).map((f, i) => (
                    <button key={f.id} type="button" onClick={() => (activas === false ? undefined : setElegida(f))} className="group flex items-center gap-3 rounded-2xl border-2 border-dashed border-[#c9c5e3] bg-white/60 p-4 text-left transition hover:border-[#5B39F9] hover:bg-white">
                      <Medalla prueba={f.id} size={52} apagada />
                      <span className="min-w-0">
                        <span className="block text-[11px] font-extrabold uppercase tracking-[0.1em] text-[#5B39F9]">{i === 0 ? "Tu siguiente sello" : "Te falta"}</span>
                        <span className="block font-extrabold leading-tight">{f.sello}</span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#4b4680] group-hover:text-[#5B39F9]">{f.minutos} min · Ganarla <ArrowRight className="size-3.5" /></span>
                      </span>
                    </button>
                  ))}
                  {pendientes.map((p) => (
                    <div key={p.ref} className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-[#c9c5e3] bg-white/60 p-4">
                      <Medalla prueba={p.prueba} size={52} apagada />
                      <div className="min-w-0">
                        <p className="font-extrabold leading-tight">{infoPrueba(p.prueba)?.nombre}</p>
                        <p className="text-xs text-[#4b4680]">En curso</p>
                        <a href={p.url} className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-[#5B39F9] hover:underline">Continuar prueba <ArrowRight className="size-3.5" /></a>
                      </div>
                    </div>
                  ))}
                </div>
                {ganadas.length > 0 && (
                  <p className="mt-4 text-sm text-[#4b4680]">Tus insignias ya salen en <Link to="/cv" className="font-bold text-[#5B39F9] hover:underline">tu CV</Link> y viajan con cada aplicación que haces desde Enlace, incluyas o no tu CV.</p>
                )}
              </div>
            </section>
          )}

          {/* 3 · LA IDEA — las palabras se encienden al bajar y «lo que dice el CV» se tacha */}
          <section aria-labelledby="t-idea" className="mx-auto max-w-5xl px-4 pb-6 pt-16 sm:px-6">
            <h2 id="t-idea" data-scrub="steps" aria-label={frase.join(" ")} className="fx-words text-center text-[32px] font-extrabold leading-[1.12] tracking-[-0.03em] sm:text-[50px]" style={{ "--n": frase.length } as Css}>
              {frase.map((w, i) => <span key={i} aria-hidden="true" style={{ "--i": i } as Css} className={i >= 6 ? "text-[#5B39F9]" : ""}>{w} </span>)}
            </h2>
            <ul data-scrub="steps" className="fx-strike mx-auto mt-10 grid max-w-3xl gap-3" style={{ "--n": PRUEBAS.length, "--tachado": "#f2557a" } as Css}>
              {PRUEBAS.map((p, i) => (
                <li key={p.id} style={{ "--i": i } as Css} className="grid items-center gap-2 rounded-2xl bg-[#f6f5fb] p-3 sm:grid-cols-[1fr_auto_1.2fr] sm:gap-4 sm:p-4">
                  <span className="ent-viejo-caja text-[15px] text-[#4b4680]">El CV dice: <span className="ent-viejo font-semibold text-[#06004b]">«{DICE_EL_CV[p.id]}»</span></span>
                  <ArrowRight className="ent-flecha hidden size-5 text-[#5B39F9] sm:block" aria-hidden="true" />
                  <span className="ent-nuevo flex items-center gap-2.5"><Medalla prueba={p.id} nivel="destacado" size={40} /><span className="leading-tight"><b className="block">{p.sello}</b><span className="text-xs text-[#4b4680]">Demostrado y verificable</span></span></span>
                </li>
              ))}
            </ul>
          </section>

          {/* PRUÉBATE — una pregunta de muestra: la opción buena brilla, la mala tiembla y llega la explicación */}
          <PruebaRelampago onEmpezar={(p) => { if (activas === false) document.getElementById("pruebas")?.scrollIntoView({ behavior: "smooth" }); else setElegida(p); }} />

          {/* 4 · CATÁLOGO — las tarjetas se voltean, se inclinan con el cursor y cada medalla cae como un sello */}
          <section id="pruebas" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-14 sm:px-6">
            <div className="fx-reveal max-w-2xl">
              <h2 className="text-[34px] font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[44px]">Elige qué quieres demostrar</h2>
              <p className="mt-3 text-[17px] leading-relaxed text-[#4b4680]">{puesto ? <>Ordenadas según lo que buscas: <b className="text-[#06004b]">{puesto}</b>.</> : "Empieza por la que más se parezca al trabajo que buscas."}</p>
            </div>
            <div data-fx-seen className="fx-cards mt-8 grid gap-5 md:grid-cols-2">
              {orden.map((p, k) => {
                const g = ganada(p.id);
                const pen = pendiente(p.id);
                return (
                  <article key={p.id} className="fx-flip fx-tilt ins-tarjeta flex flex-col overflow-hidden rounded-[1.75rem] bg-[#f6f5fb] p-6 sm:p-7" style={{ animationDelay: `${k * 120}ms`, "--c": p.color, "--k": k } as Css}>
                    <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full opacity-[0.13] blur-2xl" style={{ background: p.color }} />
                    <div className="relative flex items-start gap-4">
                      <span className="ins-sellar-tarjeta relative shrink-0">
                        <Medalla prueba={p.id} nivel={g?.nivel} size={g ? 96 : 80} apagada={!g} />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold uppercase tracking-[0.12em]" style={{ color: p.color === "#d99a00" ? "#a86f00" : p.color }}>{p.nombre}</p>
                        <h3 className="text-[22px] font-extrabold leading-tight tracking-[-0.02em]">{p.sello}</h3>
                        <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#4b4680]"><Clock className="size-4" /> {p.minutos} minutos</p>
                        {recomendada === p.id && !pen && <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#5B39F9] px-2.5 py-0.5 text-xs font-extrabold text-white"><Sparkles className="size-3.5" /> Recomendada para ti</p>}
                        {g && <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#5cc28a]/15 px-2.5 py-0.5 text-xs font-extrabold text-[#1f7a4a]"><CheckCircle2 className="size-3.5" /> La tienes · {NIVEL_TXT[g.nivel]}</p>}
                      </div>
                    </div>
                    <p className="relative mt-4 text-[17px] font-semibold italic leading-snug">«{p.lema}»</p>
                    <p className="relative mt-2 text-[15px] leading-relaxed text-[#2b2660]">{p.queMide}</p>
                    <div className="relative mt-4 rounded-2xl bg-white p-4">
                      <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.1em] text-[#5B39F9]"><Target className="size-4" /> Si la ganas en Destacado, la empresa sabe que:</p>
                      <ul className="mt-2 space-y-1.5 text-sm">
                        {p.conductas.destacado.map((c) => <li key={c} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#5cc28a]" />{c}</li>)}
                      </ul>
                    </div>
                    <p className="relative mt-3 text-sm text-[#4b4680]"><b className="text-[#06004b]">Mide:</b> {p.competencia}. <b className="text-[#06004b]">Sirve para:</b> {p.paraQuien}</p>
                    <div className="relative mt-auto pt-6">
                      {pen ? (
                        <a href={pen.url} className="fx-btn inline-flex h-12 items-center gap-2 rounded-full bg-[#06004b] px-6 text-[15px] font-bold text-white">Continuar mi prueba <ArrowRight className="size-5" /></a>
                      ) : activas === false ? (
                        <p className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-[#4b4680]">Muy pronto.</p>
                      ) : (
                        <button type="button" onClick={() => setElegida(p)} disabled={activas === null} className="fx-btn inline-flex h-12 items-center gap-2 rounded-full bg-[#f9c400] px-6 text-[15px] font-extrabold text-[#06004b] disabled:opacity-60">
                          {g ? "Repetir para subir de nivel" : "Hacer la prueba"} <ArrowRight className="size-5" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 5 · RUTA — el camino se dibuja al bajar y cada escalón se enciende: insignia → capacitación → evaluación completa */}
          <RutaTalento />

          {/* 6 · ASÍ LA VE LA EMPRESA — el certificado se levanta en 3D; los niveles entran desde los lados */}
          <section aria-labelledby="t-empresa" className="relative overflow-x-clip bg-[#06004b] text-white">
            <div aria-hidden="true" className="fx-blob pointer-events-none absolute -right-24 top-10 size-96 rounded-full bg-[#5B39F9]/40 blur-[110px]" />
            <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.05fr]">
              <div className="fx-reveal fx-left">
                <p className="text-sm font-extrabold uppercase tracking-[0.16em] text-[#f9c400]">Plata u oro</p>
                <h2 id="t-empresa" className="mt-2 text-[34px] font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[44px]">Así la ve la empresa</h2>
                <p className="mt-3 text-[17px] leading-relaxed text-white/75">No ve un porcentaje suelto: ve lo que puede esperar de ti en el trabajo, la fecha, la vigencia y un número de serie para confirmarlo.</p>
                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  {(["solido", "destacado"] as const).map((n) => (
                    <div key={n} className="fx-tilt rounded-3xl bg-white/[0.07] p-5 ring-1 ring-white/10">
                      <Medalla prueba="calculo_caja" nivel={n} size={64} />
                      <p className="mt-3 text-lg font-extrabold">{n === "destacado" ? "Oro" : "Plata"} · {NIVEL_TXT[n]}</p>
                      <p className="text-sm text-white/70">{NIVEL_SENTIDO[n]}. {n === "destacado" ? "85 %" : "70 %"} o más de aciertos.</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="fx-reveal fx-right [perspective:1400px]">
                <div data-scrub className="fx-tilt3d ins-certificado mx-auto max-w-sm overflow-hidden rounded-[1.75rem] bg-white text-[#06004b] shadow-[0_50px_90px_-40px_rgb(0_0_0/0.8)]">
                  <div className="relative px-6 pb-6 pt-6 text-center text-white" style={{ backgroundColor: "#110a5c" }}>
                    <p className="inline-flex items-center gap-1.5 rounded-full bg-[#5cc28a] px-3 py-1 text-[11px] font-extrabold"><BadgeCheck className="size-3.5" /> Insignia auténtica y vigente</p>
                    <div className="mt-4 flex justify-center"><Medalla prueba="servicio_cliente" nivel="destacado" size={120} /></div>
                    <p className="mt-3 text-[11px] font-extrabold uppercase tracking-[0.18em] text-white/60">Servicio al cliente</p>
                    <p className="text-2xl font-extrabold">{infoPrueba("servicio_cliente")?.sello}</p>
                  </div>
                  <ul className="space-y-1.5 px-6 pt-5 text-sm">
                    {infoPrueba("servicio_cliente")?.conductas.destacado.map((c) => <li key={c} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#5cc28a]" />{c}</li>)}
                  </ul>
                  <dl className="grid grid-cols-3 gap-2 p-6 text-center text-xs">
                    <div className="rounded-xl bg-[#f4f2ff] p-2"><dt className="text-[#4b4680]">Obtenida por</dt><dd className="font-bold">María R.</dd></div>
                    <div className="rounded-xl bg-[#f4f2ff] p-2"><dt className="text-[#4b4680]">Vigente hasta</dt><dd className="font-bold">dic. 2027</dd></div>
                    <div className="rounded-xl bg-[#f4f2ff] p-2"><dt className="text-[#4b4680]">Serie</dt><dd className="font-mono font-bold">EL-3F9C2A</dd></div>
                  </dl>
                  <p className="border-t border-[#ece9f7] px-6 py-3 text-center text-[11px] font-semibold text-[#4b4680]">Ejemplo de verificación · la empresa ve el nivel, nunca las respuestas</p>
                </div>
              </div>
            </div>
          </section>

          {/* 6 · ASÍ DE SIMPLE — una línea recorre y enciende cada paso */}
          <section aria-labelledby="t-pasos" className="bg-[#f4f2ff]">
            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
              <h2 id="t-pasos" className="fx-reveal text-[34px] font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[44px]">Así de simple</h2>
              <ol data-scrub="steps" className="fx-steps ins-pasos relative mt-10 grid gap-5 md:grid-cols-3" style={{ "--n": 3 } as Css}>
                <span aria-hidden="true" className="fx-track"><span /></span>
                {PASOS.map(([t, d, I, c], i) => {
                  const Icono = I as typeof Clock;
                  return (
                    <li key={t as string} className="fx-step relative rounded-[1.6rem] bg-white p-6 pl-20 md:pl-6 md:pt-20" style={{ "--i": i, "--c": c } as Css}>
                      <span className="fx-dot absolute left-3 top-6 grid size-11 place-items-center rounded-full text-white md:left-1/2 md:top-1 md:-translate-x-1/2"><Icono className="size-5" /></span>
                      <p className="text-xs font-extrabold uppercase tracking-[0.14em]" style={{ color: c as string }}>Paso {i + 1}</p>
                      <h3 className="mt-1 text-lg font-extrabold">{t as string}</h3>
                      <p className="mt-1.5 text-[15px] leading-relaxed text-[#4b4680]">{d as string}</p>
                    </li>
                  );
                })}
              </ol>
            </div>
          </section>

          {/* 7 · REGLAS CLARAS — una cortina de color se levanta y el ícono entra girando */}
          <section aria-labelledby="t-reglas" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="fx-reveal max-w-2xl">
              <h2 id="t-reglas" className="text-[34px] font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[44px]">Reglas claras</h2>
              <p className="mt-3 text-[17px] text-[#4b4680]">Una insignia es para abrirte puertas, no para cerrártelas.</p>
            </div>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {REGLAS.map(([t, d, I], i) => {
                const Icono = I as typeof Clock;
                return (
                  <li key={t as string} className="fx-reveal fx-wipe ins-regla rounded-3xl bg-[#f6f5fb] p-6" style={{ "--fx-d": `${i * 120}ms` } as Css}>
                    <span className="ent-ico grid size-12 place-items-center rounded-2xl bg-[#5B39F9] text-white"><Icono className="size-6" /></span>
                    <h3 className="mt-4 text-lg font-extrabold leading-tight">{t as string}</h3>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-[#4b4680]">{d as string}</p>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* 8 · CIERRE — el bloque se abre con zoom y la medalla se endereza */}
          <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
            <section data-scrub aria-labelledby="t-cierre" className="fx-zoom relative grid items-center gap-8 overflow-hidden bg-gradient-to-br from-[#06004b] via-[#1b1170] to-[#5B39F9] p-8 text-white sm:p-12 md:grid-cols-[1fr_auto]">
              <div aria-hidden="true" className="ins-puntos pointer-events-none absolute inset-0 opacity-30" />
              <div className="fx-zoom-text relative">
                <h2 id="t-cierre" className="text-[32px] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-[44px]">Tu próximo sello te está esperando.</h2>
                <p className="mt-3 max-w-lg text-[17px] text-white/80">Quince minutos hoy pueden ser la razón por la que una empresa te llame mañana.</p>
                <a href="#pruebas" className="fx-btn mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-[#f9c400] px-6 text-[15px] font-extrabold text-[#06004b]">Elegir mi prueba <ArrowRight className="size-5" /></a>
              </div>
              <div aria-hidden="true" className="fx-zoom-art relative mx-auto"><Medalla prueba={orden[0]?.id ?? "servicio_cliente"} nivel="destacado" size={190} /></div>
            </section>
          </div>
        </div>
      </main>
      <Footer />

      {elegida && <Pedir prueba={elegida} onCerrar={() => setElegida(null)} />}
      {resultado && <Resultado r={resultado} onCerrar={() => setResultado(null)} onOtra={() => { setResultado(null); document.getElementById("pruebas")?.scrollIntoView({ behavior: "smooth" }); }} />}
    </div>
  );
}

function Pedir({ prueba, onCerrar }: { prueba: InfoPrueba; onCerrar: () => void }) {
  const cv = typeof window !== "undefined" ? leerCV() : null;
  const [nombre, setNombre] = useState(cv?.nombre ?? "");
  const [correo, setCorreo] = useState(cv?.correo ?? "");
  const [acepto, setAcepto] = useState(false);
  const [enviando, setEnviando] = useState(false);

  async function empezar(e: React.FormEvent) {
    e.preventDefault();
    if (!acepto) { toast.error("Marca la casilla para seguir."); return; }
    setEnviando(true);
    try {
      const r = await pedirInsignia({ data: { prueba: prueba.id, nombre, correo, regreso: `${window.location.origin}/insignias` } });
      agregarPendiente({ ref: r.ref, prueba: prueba.id, url: r.url, pedida: new Date().toISOString() });
      window.location.href = r.url;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo abrir la prueba.");
      setEnviando(false);
    }
  }

  const campo = "mt-1 h-12 w-full rounded-2xl border border-[#d9d5ee] bg-white px-4 text-[16px] outline-none focus:border-[#5B39F9] focus:ring-2 focus:ring-[#5B39F9]/25";
  return (
    <div className="fixed inset-0 z-[80] grid place-items-end bg-[#06004b]/60 p-0 backdrop-blur-sm sm:place-items-center sm:p-4" role="dialog" aria-modal="true" aria-label={`Prueba de ${prueba.nombre}`} onClick={onCerrar}>
      <form onSubmit={empezar} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-t-[1.75rem] bg-white p-6 text-[#06004b] shadow-2xl sm:rounded-[1.75rem] sm:p-7" style={FUENTE}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Medalla prueba={prueba.id} size={52} />
            <div>
              <p className="text-xs font-bold text-[#5B39F9]">Prueba de Enlace Laboral · {prueba.minutos} min</p>
              <h2 className="text-xl font-extrabold leading-tight">{prueba.nombre}</h2>
            </div>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid size-9 place-items-center rounded-full hover:bg-[#f4f2ff]"><X className="size-5" /></button>
        </div>
        <label className="mt-5 block text-sm font-bold">Tu nombre<input required value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" className={campo} placeholder="Nombre y apellido" /></label>
        <label className="mt-3 block text-sm font-bold">Tu correo<input required type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} autoComplete="email" inputMode="email" className={campo} placeholder="tucorreo@ejemplo.com" /></label>
        <p className="mt-1.5 text-xs text-[#4b4680]">Con tu correo guardamos tu prueba por si la retomas después.</p>
        <label className="mt-4 flex items-start gap-2.5 text-sm">
          <input type="checkbox" checked={acepto} onChange={(e) => setAcepto(e.target.checked)} className="mt-0.5 size-5 accent-[#5B39F9]" />
          <span>Acepto que Enlace Laboral guarde mis respuestas para calificar la prueba y que las empresas vean solo mi nivel. <a href="/privacidad" target="_blank" rel="noopener noreferrer" className="font-bold text-[#5B39F9] underline">Privacidad</a></span>
        </label>
        <button type="submit" disabled={enviando} className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#f9c400] text-[15px] font-extrabold text-[#06004b] transition hover:bg-[#ffd21f] disabled:opacity-60">
          {enviando ? <><Loader2 className="size-5 animate-spin" /> Abriendo la prueba…</> : <>Empezar la prueba <ArrowRight className="size-5" /></>}
        </button>
        <p className="mt-3 text-center text-xs text-[#4b4680]">Tienes {prueba.minutos} minutos más 10 de reserva. Mantente en la pantalla de la prueba hasta terminar.</p>
      </form>
    </div>
  );
}

function Resultado({ r, onCerrar, onOtra }: { r: NonNullable<Resultado>; onCerrar: () => void; onOtra: () => void }) {
  const prueba = r.tipo === "ganada" ? r.insignia.prueba : r.prueba;
  const info = infoPrueba(prueba);
  const nivel: Nivel | undefined = r.tipo === "ganada" ? r.insignia.nivel : undefined;
  const [origen] = useState(() => (typeof window !== "undefined" ? leerVacanteOrigen() : null));
  const compartir = r.tipo === "ganada"
    ? `https://wa.me/?text=${encodeURIComponent(`Gané mi insignia «${info?.sello}» (${info?.nombre}, nivel ${NIVEL_TXT[r.insignia.nivel]}), verificada en Enlace Laboral: ${verificarUrl(r.insignia.ref)}`)}`
    : "";
  const finVigencia = r.tipo === "ganada" ? vigenteHasta(r.insignia.fecha) : null;
  const vence = finVigencia ? finVigencia.toLocaleDateString("es-DO", { month: "long", year: "numeric" }) : null;
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-[#06004b]/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" onClick={onCerrar}>
      <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-md overflow-hidden rounded-[1.75rem] bg-[#06004b] p-7 text-center text-white shadow-2xl" style={FUENTE}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-24 mx-auto size-72 rounded-full opacity-60 blur-3xl" style={{ background: `radial-gradient(circle, ${info?.color ?? PERFILA.violeta}, transparent 70%)` }} />
        <button type="button" onClick={onCerrar} aria-label="Cerrar" className="absolute right-3 top-3 grid size-9 place-items-center rounded-full hover:bg-white/10"><X className="size-5" /></button>
        <div className="relative">
          <div className={r.tipo === "ganada" ? "motion-safe:animate-[insignia-pop_0.9s_cubic-bezier(0.22,1,0.36,1)]" : ""}>
            <Medalla prueba={prueba} nivel={nivel} size={120} apagada={r.tipo !== "ganada"} />
          </div>
          {r.tipo === "ganada" ? (
            <>
              <p className="mt-5 text-xs font-extrabold uppercase tracking-[0.18em] text-white/60">¡Ganaste tu insignia!</p>
              <h2 className="mt-1 text-3xl font-extrabold leading-tight">{info?.sello}</h2>
              <p className="mt-1 italic text-white/85">«{info?.lema}»</p>
              <p className="mt-3 text-sm text-white/80">{info?.nombre} · nivel <b className="text-[#f9c400]">{NIVEL_TXT[r.insignia.nivel]}</b>: {NIVEL_SENTIDO[r.insignia.nivel].toLowerCase()}. Ya está en tu CV.</p>
              {info && (
                <ul className="mt-4 space-y-1.5 rounded-2xl bg-white/10 p-4 text-left text-sm text-white/90">
                  <li className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#f9c400]">Lo que ahora puedes demostrar</li>
                  {info.conductas[r.insignia.nivel].map((c) => <li key={c} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#5cc28a]" />{c}</li>)}
                </ul>
              )}
              <SiguienteEscalon prueba={r.insignia.prueba} nivel={r.insignia.nivel} />
              {vence && <p className="mt-2 inline-flex items-center gap-1 text-xs text-white/60"><CalendarCheck className="size-3.5" /> Vigente hasta {vence} · Serie {serieInsignia(r.insignia.ref)}</p>}
              <div className="mt-6 grid gap-2">
                {origen ? (
                  <>
                    <Link to="/vacantes/$id" params={{ id: origen.id }} onClick={olvidarVacanteOrigen} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#f9c400] px-5 py-2 font-extrabold leading-tight text-[#06004b] hover:bg-[#ffd21f]">Aplicar con mi insignia <ArrowRight className="size-5 shrink-0" /></Link>
                    <p className="-mt-1 truncate text-xs text-white/70">{origen.titulo}</p>
                    <Link to="/cv" className="inline-flex h-11 items-center justify-center gap-2 rounded-full border-[1.5px] border-white/60 font-bold hover:bg-white/10">Ver mi CV</Link>
                  </>
                ) : (
                  <Link to="/cv" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#f9c400] font-extrabold text-[#06004b] hover:bg-[#ffd21f]">Ver mi CV <ArrowRight className="size-5" /></Link>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <a href={linkedinUrl(r.insignia)} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#0a66c2] text-sm font-bold hover:bg-[#0b5cad]"><Linkedin className="size-5" /> A LinkedIn</a>
                  <a href={compartir} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-full border-[1.5px] border-white/60 text-sm font-bold hover:bg-white/10"><MessageCircle className="size-5" /> WhatsApp</a>
                </div>
                <BotonImagenInsignia i={r.insignia} oscuro />
                <button type="button" onClick={onOtra} className="h-11 text-sm font-bold text-white/80 hover:text-white">Ganar otra insignia</button>
              </div>
            </>
          ) : (
            <>
              <h2 className="mt-5 text-2xl font-extrabold leading-tight">Esta vez no llegó la insignia</h2>
              <p className="mt-2 text-white/80">No pasa nada: no se muestra en ningún lado y no afecta tus aplicaciones. Ahora sabes qué esperar y puedes repetir {info ? `«${info.nombre}»` : "la prueba"} más adelante.</p>
              <div className="mt-3 rounded-2xl bg-white/10 p-4 text-left text-sm text-white/90">
                <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#f9c400]">Para la próxima, practica esto</p>
                <ul className="mt-2 space-y-1.5">
                  {(info?.reforzar ?? ["Lee cada situación hasta el final antes de responder."]).map((c) => <li key={c} className="flex gap-2"><Target className="mt-0.5 size-4 shrink-0 text-[#f9c400]" />{c}</li>)}
                </ul>
              </div>
              <SiguienteEscalon prueba={prueba} nivel={null} />
              <div className="mt-6 grid gap-2">
                <button type="button" onClick={onOtra} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#f9c400] font-extrabold text-[#06004b] hover:bg-[#ffd21f]">Probar otra insignia <ArrowRight className="size-5" /></button>
                {origen
                  ? <Link to="/vacantes/$id" params={{ id: origen.id }} onClick={olvidarVacanteOrigen} className="h-11 pt-3 text-sm font-bold text-white/80 hover:text-white">Volver a la vacante: puedes aplicar igual</Link>
                  : <Link to="/vacantes" className="h-11 pt-3 text-sm font-bold text-white/80 hover:text-white">Seguir buscando empleo</Link>}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
