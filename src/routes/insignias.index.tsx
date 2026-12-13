import { createFileRoute, Link } from "@tanstack/react-router";
import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, BadgeCheck, CalendarCheck, CheckCircle2, Clock, Linkedin, Loader2, MessageCircle, RotateCcw, ShieldCheck, Smartphone, Sparkles, Target, X } from "lucide-react";
import { toast } from "sonner";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { MarcaEnlace, Medalla } from "@/components/insignias/Sello";
import { leerCV } from "@/lib/cv";
import {
  NIVEL_SENTIDO, NIVEL_TXT, PERFILA, agregarPendiente, estaVigente, linkedinUrl, serieInsignia, vigenteHasta, guardarInsignia, infoPrueba, leerPendientes, ordenarPorPuesto,
  leerVacanteOrigen, olvidarVacanteOrigen, quitarPendiente, useInsignias, verificarUrl, type InfoPrueba, type Insignia, type Nivel, type PruebaInsignia,
} from "@/lib/insignias";
import { consultarInsignias, insigniasActivas, pedirInsignia } from "@/lib/insignias.functions";
import { SITIO } from "@/lib/vacantes";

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

  return (
    <div className="min-h-screen bg-white text-[#06004b]" style={FUENTE}>
      <Header />
      <main>
        {/* Portada */}
        <section className="relative overflow-hidden text-white" style={{ backgroundColor: PERFILA.azul }}>
          <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 size-[28rem] rounded-full opacity-50 blur-3xl" style={{ background: "radial-gradient(circle, #5B39F9, transparent 70%)" }} />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 right-0 size-[26rem] rounded-full opacity-35 blur-3xl" style={{ background: "radial-gradient(circle, #12a5a0, transparent 70%)" }} />
          <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-12 sm:px-6 md:grid-cols-[1.15fr_1fr] md:pb-20 md:pt-16">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 py-1.5 pl-1.5 pr-4 text-sm font-bold ring-1 ring-white/15">
                <MarcaEnlace size={24} /> Insignias de Enlace Laboral
              </p>
              <h1 className="mt-5 text-[40px] font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-[58px]">
                Demuestra lo que <span className="bg-gradient-to-r from-[#ffc24b] via-[#ff8a5b] to-[#ff6f91] bg-clip-text text-transparent">sabes hacer.</span>
              </h1>
              <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-white/80">
                Un título dice lo que estudiaste. Una insignia dice lo que <b className="text-white">sabes hacer hoy</b>. Haz una prueba corta y, si logras el nivel, tu insignia verificada sale en tu CV y en cada aplicación.
              </p>
              <div className="mt-6 flex flex-wrap gap-2 text-sm font-semibold">
                {[
                  [Sparkles, "Gratis"],
                  [Clock, "10 a 15 minutos"],
                  [Smartphone, "Desde el celular"],
                  [ShieldCheck, "Suma, nunca resta"],
                ].map(([I, t]) => {
                  const Icono = I as typeof Clock;
                  return <span key={t as string} className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5"><Icono className="size-4 text-[#f9c400]" />{t as string}</span>;
                })}
              </div>
              <a href="#pruebas" className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-[#f9c400] px-6 text-[15px] font-extrabold text-[#06004b] transition hover:bg-[#ffd21f]">
                Elegir mi prueba <ArrowRight className="size-5" />
              </a>
            </div>
            <div className="relative mx-auto grid w-full max-w-sm grid-cols-2 gap-4" aria-hidden="true">
              {orden.map((p, i) => (
                <div key={p.id} className="rounded-[1.6rem] bg-white/[0.07] p-5 text-center ring-1 ring-white/10 backdrop-blur" style={{ transform: `translateY(${i % 2 ? 22 : 0}px) rotate(${i % 2 ? 2 : -2}deg)` }}>
                  <Medalla prueba={p.id} nivel={i === 0 ? "destacado" : "solido"} size={78} />
                  <p className="mt-3 text-sm font-extrabold leading-tight">{p.sello}</p>
                  <p className="mt-1 text-[11px] font-semibold text-white/60">{p.corto} · verificada</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Mis insignias y pruebas en curso */}
        {(ganadas.length > 0 || pendientes.length > 0) && (
          <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
            <div className="rounded-[1.75rem] bg-[#f4f2ff] p-6 sm:p-8">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#5B39F9]">Tu vitrina</p>
                  <h2 className="text-2xl font-extrabold tracking-tight">{ganadas.length ? `Tienes ${ganadas.length} ${ganadas.length === 1 ? "insignia" : "insignias"}` : "Tus pruebas en curso"}</h2>
                </div>
                {pendientes.length > 0 && (
                  <button type="button" onClick={() => revisar(true)} disabled={revisando} className="inline-flex h-10 items-center gap-2 rounded-full border-[1.5px] border-[#06004b] bg-white px-4 text-sm font-bold disabled:opacity-60">
                    {revisando ? <Loader2 className="size-4 animate-spin" /> : <RotateCcw className="size-4" />} Ya terminé, revisar
                  </button>
                )}
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {ganadas.map((g) => (
                  <div key={g.ref} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-[0_10px_30px_-18px_rgb(6_0_75/0.35)]">
                    <Medalla prueba={g.prueba} nivel={g.nivel} size={52} />
                    <div className="min-w-0">
                      <p className="font-extrabold leading-tight">{infoPrueba(g.prueba)?.sello}</p>
                      <p className="text-xs text-[#4b4680]">{infoPrueba(g.prueba)?.corto} · {NIVEL_TXT[g.nivel]} · {serieInsignia(g.ref)}</p>
                      {!estaVigente(g.fecha) && <p className="text-xs font-bold text-[#b45309]">Venció: repítela para renovarla</p>}
                      <span className="mt-0.5 flex flex-wrap gap-x-3">
                        <a href={verificarUrl(g.ref)} className="inline-flex items-center gap-1 text-xs font-bold text-[#5B39F9] hover:underline"><BadgeCheck className="size-3.5" /> Verificación</a>
                        {estaVigente(g.fecha) && <a href={linkedinUrl(g)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-[#0a66c2] hover:underline"><Linkedin className="size-3.5" /> LinkedIn</a>}
                      </span>
                    </div>
                  </div>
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

        {/* Catálogo */}
        <section id="pruebas" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-[34px] font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[44px]">Elige qué quieres demostrar</h2>
            <p className="mt-3 text-[17px] leading-relaxed text-[#4b4680]">{puesto ? <>Ordenadas según lo que buscas: <b className="text-[#06004b]">{puesto}</b>.</> : "Empieza por la que más se parezca al trabajo que buscas."}</p>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {orden.map((p) => {
              const g = ganada(p.id);
              const pen = pendiente(p.id);
              return (
                <article key={p.id} className="flex flex-col rounded-[1.75rem] bg-[#f6f5fb] p-6 transition hover:-translate-y-0.5 hover:shadow-[0_24px_50px_-28px_rgb(6_0_75/0.45)] sm:p-7">
                  <div className="flex items-start gap-4">
                    <Medalla prueba={p.id} nivel={g?.nivel} size={g ? 96 : 76} apagada={!g} />
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-[0.12em]" style={{ color: p.color === "#d99a00" ? "#a86f00" : p.color }}>{p.nombre}</p>
                      <h3 className="text-[22px] font-extrabold leading-tight tracking-[-0.02em]">{p.sello}</h3>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[#4b4680]"><Clock className="size-4" /> {p.minutos} minutos</p>
                      {g && <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#5cc28a]/15 px-2.5 py-0.5 text-xs font-extrabold text-[#1f7a4a]"><CheckCircle2 className="size-3.5" /> La tienes · {NIVEL_TXT[g.nivel]}</p>}
                    </div>
                  </div>
                  <p className="mt-4 text-[17px] font-semibold italic leading-snug">«{p.lema}»</p>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#2b2660]">{p.queMide}</p>
                  <div className="mt-4 rounded-2xl bg-white p-4">
                    <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.1em] text-[#5B39F9]"><Target className="size-4" /> Si la ganas en Destacado, la empresa sabe que:</p>
                    <ul className="mt-2 space-y-1.5 text-sm">
                      {p.conductas.destacado.map((c) => <li key={c} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#5cc28a]" />{c}</li>)}
                    </ul>
                  </div>
                  <p className="mt-3 text-sm text-[#4b4680]"><b className="text-[#06004b]">Mide:</b> {p.competencia}. <b className="text-[#06004b]">Sirve para:</b> {p.paraQuien}</p>
                  <div className="mt-auto pt-6">
                    {pen ? (
                      <a href={pen.url} className="inline-flex h-12 items-center gap-2 rounded-full bg-[#06004b] px-6 text-[15px] font-bold text-white hover:bg-[#15106a]">Continuar mi prueba <ArrowRight className="size-5" /></a>
                    ) : activas === false ? (
                      <p className="rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-[#4b4680]">Muy pronto.</p>
                    ) : (
                      <button type="button" onClick={() => setElegida(p)} disabled={activas === null} className="inline-flex h-12 items-center gap-2 rounded-full bg-[#f9c400] px-6 text-[15px] font-extrabold text-[#06004b] transition hover:bg-[#ffd21f] disabled:opacity-60">
                        {g ? "Repetir para subir de nivel" : "Hacer la prueba"} <ArrowRight className="size-5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Cómo funciona */}
        <section className="bg-[#f4f2ff]">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <h2 className="text-[34px] font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-[44px]">Así de simple</h2>
            <ol className="mt-8 grid gap-5 md:grid-cols-3">
              {[
                ["Eliges y empiezas", "Pones tu nombre y tu correo. La prueba se abre aquí mismo, en tu celular, con letra grande y sin descargar nada."],
                ["Respondes con calma", "Situaciones reales del trabajo, con reloj. Guarda tu avance solo: si se te va el internet, sigues donde ibas."],
                ["Vuelves con tu insignia", "Al terminar ves cuántas acertaste. Si lograste el nivel, tu insignia aparece en tu CV; la empresa ve tu nivel, nunca tus respuestas."],
              ].map(([t, d], i) => (
                <li key={t} className="rounded-[1.6rem] bg-white p-6">
                  <span className="grid size-10 place-items-center rounded-full bg-[#5B39F9] text-lg font-extrabold text-white">{i + 1}</span>
                  <h3 className="mt-4 text-lg font-extrabold">{t}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-[#4b4680]">{d}</p>
                </li>
              ))}
            </ol>
            <div className="mt-8 grid gap-4 rounded-[1.6rem] bg-[#06004b] p-6 text-white sm:grid-cols-2 sm:p-8">
              <div>
                <h3 className="text-xl font-extrabold">Reglas claras</h3>
                <p className="mt-2 text-white/75">Una insignia es para abrirte puertas, no para cerrártelas.</p>
              </div>
              <ul className="space-y-2 text-[15px] text-white/90">
                {[
                  "Suma, nunca resta: si no llegas al nivel, no se muestra nada.",
                  `Plata · Sólido (70 % o más): ${NIVEL_SENTIDO.solido.toLowerCase()}.`,
                  `Oro · Destacado (85 % o más): ${NIVEL_SENTIDO.destacado.toLowerCase()}.`,
                  "Vale 12 meses: las habilidades se renuevan, y tu insignia también.",
                  "Puedes repetir cada prueba hasta 2 veces cada 15 días.",
                  "La empresa ve tu nivel y lo puede verificar; nunca tus respuestas.",
                ].map((x) => <li key={x} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#f9c400]" />{x}</li>)}
              </ul>
            </div>
          </div>
        </section>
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
