import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { ArrowRight, Check, Copy, Download, Loader2, MessageCircle, RotateCcw, Trophy } from "lucide-react";

import { DueloNombre } from "@/components/site/DueloNombre";
import { Confeti } from "@/components/site/EncuestaJuego";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { NUEVOS, PERSONAS_MINIMO, RONDAS, ayudaRonda, cargarPool, cargarRankingDuelo, marcador, parEntreElegidas, parNuevo, podio, votar, type EmpresaDuelo, type Marcador, type Par, type RankingDuelo, type Voto } from "@/lib/duelo";
import { monograma } from "@/lib/monograma";
import { metaImagen } from "@/lib/og-meta";
import { SITIO } from "@/lib/vacantes";

/**
 * Duelo de empresas: la pantalla se parte en dos, tocas en la que prefieres trabajar y la línea que las separa
 * se corre hasta donde van los votos. 10 rondas, tu top 3 para compartir y el ranking de RD.
 *
 * Lo psicológico detrás:
 * - Elegir entre dos es más fácil y más divertido que llenar una lista (elección forzada).
 * - La recompensa llega al instante y se ve sin leer: la línea se mueve a tu favor o en tu contra (comparación social).
 * - Las últimas rondas son entre tus elegidas y cierran con una final: se recuerda el punto más alto y el final.
 * - El top 3 es identidad: la gente comparte lo que dice algo de ella. Y el enlace compartido reta al amigo («¿coinciden?»).
 */

type Busqueda = { t?: string };

export const Route = createFileRoute("/duelo")({
  validateSearch: (s: Record<string, unknown>): Busqueda => ({ t: typeof s["t"] === "string" && /^\d{1,4}(-\d{1,4}){0,2}$/.test(s["t"]) ? s["t"] : undefined }),
  head: ({ match }) => {
    const t = (match.search as Busqueda).t;
    const title = t ? "Mira mi top 3 para trabajar en RD · ¿Coincides? | Duelo de empresas" : "Duelo de empresas: ¿dónde prefieres trabajar en RD? | Enlace Laboral";
    const desc = "Dos empresas dominicanas, un toque. Elige dónde prefieres trabajar y mira al momento si el país piensa igual que tú. 10 rondas, anónimo y gratis.";
    return {
      meta: [{ title }, { name: "description", content: desc }, { property: "og:title", content: t ? "Mi top 3 para trabajar en RD ⚡ ¿Y el tuyo?" : "¿Dónde prefieres trabajar en RD? ⚡ Duelo de empresas" }, { property: "og:description", content: desc },
        ...metaImagen(`${SITIO}/og/duelo.png${t ? `?t=${t}` : ""}`, t ? "Top 3 de empresas para trabajar en RD" : "Duelo de empresas de Enlace Laboral")],
      links: [{ rel: "canonical", href: `${SITIO}/duelo` }],
    };
  },
  component: Pagina,
});

type Fase = "reto" | "jugando" | "fin" | "vacio";

function Pagina() {
  const { t } = Route.useSearch();
  const [pool, setPool] = useState<EmpresaDuelo[]>([]);
  const [fase, setFase] = useState<Fase>(t ? "reto" : "jugando");
  const [partida, setPartida] = useState(0);
  const [top, setTop] = useState<EmpresaDuelo[]>([]);
  // El top 3 de quien retó cuenta en la primera partida; «Otros 10 duelos» ya es un juego nuevo.
  const reto = useMemo(() => (t && partida === 0 ? t.split("-").map(Number).map((id) => pool.find((e) => e.id === id)).filter((e): e is EmpresaDuelo => !!e) : []), [t, pool, partida]);

  useEffect(() => {
    void cargarPool().then((p) => {
      if (p.length < NUEVOS * 2 + 3) return setFase("vacio");
      setPool(p);
      // Enlace de un reto cuyas empresas ya no están en juego: se juega normal.
      if (t && !t.split("-").some((id) => p.some((e) => e.id === Number(id)))) setFase("jugando");
    });
  }, [t]);

  const otra = () => { setPartida((n) => n + 1); setFase("jugando"); window.scrollTo({ top: 0, behavior: "smooth" }); };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="bg-[#061a36] text-white">
        {fase === "vacio" && <p className="px-4 py-32 text-center text-lg font-semibold">El duelo está en pausa. Vuelve pronto.</p>}
        {fase === "reto" && <Reto top={reto} listo={pool.length > 0} onJugar={() => setFase("jugando")} />}
        {fase === "jugando" && <Juego key={partida} pool={pool} reto={reto} onFin={(x) => { setTop(x); setFase("fin"); }} />}
        {fase === "fin" && <Final top={top} reto={reto} onOtra={otra} />}
      </main>
      <Footer />
    </div>
  );
}

const BOTON = "fx-btn inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-6 text-[15px] font-bold";
const ESPERA = 1900;

/* ───────── El duelo ───────── */
function Juego({ pool, reto, onFin }: { pool: EmpresaDuelo[]; reto: EmpresaDuelo[]; onFin: (top: EmpresaDuelo[]) => void }) {
  const [votos, setVotos] = useState<Voto[]>([]);
  const [par, setPar] = useState<Par | null>(null);
  const [lado, setLado] = useState<0 | 1 | null>(null);
  const [res, setRes] = useState<Marcador | null>(null);
  const [anuncio, setAnuncio] = useState("");
  const vistas = useRef(new Set<number>());
  const ocupado = useRef(false);
  const desde = useRef(0);
  const seguir = useRef<(() => void) | null>(null);
  const reloj = useRef(0);
  useEffect(() => () => window.clearTimeout(reloj.current), []);

  const n = votos.length - (lado === null ? 0 : 1);
  const final = n === RONDAS - 1;

  const sacar = useCallback((v: Voto[]): Par => {
    if (v.length >= NUEVOS) return parEntreElegidas(v);
    const apartadas = new Set([...reto, ...v.map((x) => x.gana)].map((e) => e.id));
    let libres = pool.filter((e) => !vistas.current.has(e.id) && !apartadas.has(e.id));
    if (libres.length < 2) { vistas.current.clear(); libres = pool.filter((e) => !apartadas.has(e.id)); }
    const suya = reto[v.length];
    const p = parNuevo(libres, suya && !vistas.current.has(suya.id) ? suya : undefined);
    p.forEach((e) => vistas.current.add(e.id));
    return p;
  }, [pool, reto]);

  useEffect(() => { if (pool.length && !par) { vistas.current.clear(); setPar(sacar([])); } }, [pool, par, sacar]);
  useEffect(() => { desde.current = performance.now(); }, [par]);

  const elegir = useCallback(async (l: 0 | 1) => {
    if (!par) return;
    // Ya votó y está viendo el marcador: otro toque pasa a la siguiente sin esperar.
    if (ocupado.current) return void seguir.current?.();
    // Ese mismo toque puede caer cuando la ronda nueva acaba de salir: no cuenta como voto.
    if (performance.now() - desde.current < 350) return;
    ocupado.current = true;
    const voto: Voto = { gana: par[l], pierde: par[l === 0 ? 1 : 0], lado: l };
    const v = [...votos, voto];
    setLado(l); setVotos(v);
    const [r] = await Promise.all([votar(voto.gana.id, voto.pierde.id), new Promise((ok) => setTimeout(ok, 420))]);
    const m = r.ok ? marcador(r.igual, r.par) : null;
    setRes(m);
    setAnuncio(v.length === RONDAS ? `Tu número 1: ${voto.gana.nombre}.` : m ? `${voto.gana.nombre}: ${m.enVotos ? `${m.mio} de ${m.mio + m.otro} votos.` : `${m.mio} %`} ${m.frase}` : "");
    let paso = false;
    const avanzar = () => {
      if (paso) return;
      paso = true; seguir.current = null; window.clearTimeout(reloj.current);
      if (v.length >= RONDAS) return onFin(podio(v));
      const p = sacar(v);
      setPar(p); setLado(null); setRes(null); ocupado.current = false;
      setAnuncio(`Ronda ${v.length + 1} de ${RONDAS}: ${p[0].nombre} o ${p[1].nombre}.`);
    };
    reloj.current = window.setTimeout(avanzar, r.ok || v.length === RONDAS ? ESPERA : 500);
    seguir.current = avanzar;
  }, [par, votos, sacar, onFin]);

  useEffect(() => {
    const tecla = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat || (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight")) return;
      if (ev.target instanceof HTMLElement && ev.target.closest("input, textarea, select, [contenteditable], [role=dialog]")) return;
      const l = ev.key === "ArrowLeft" ? 0 : 1;
      // Si el foco ya estaba en uno de los lados, se pasa al que se eligió.
      if (document.activeElement?.classList.contains("due-lado")) document.querySelector<HTMLElement>(l === 0 ? ".due-a" : ".due-b")?.focus({ preventScroll: true });
      void elegir(l);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [elegir]);

  // Hasta dónde se corre la línea: primero cede hacia la elegida, luego va al marcador. En la final, la elegida se queda con toda la pantalla.
  const mio = final ? 106 : res ? res.parte : 60;
  const empuje = lado === 0 ? mio : 100 - mio;

  return (
    <section aria-labelledby="t-duelo">
      <div className="px-4 pb-3.5 pt-4 text-center sm:px-6 md:pb-5 md:pt-7">
        <h1 id="t-duelo" className="font-display text-[clamp(1rem,5.2vw,2.6rem)] font-extrabold leading-tight tracking-[-.03em]">¿Dónde prefieres trabajar?</h1>
        <p className="mt-1 text-[15px] font-semibold text-white/85 md:mt-1.5 md:text-lg">{par ? ayudaRonda(n) : "Preparando el duelo…"}</p>
      </div>
      {/* Cada ronda deja el color del lado que tocaste. */}
      <div role="img" aria-label={`Ronda ${n + 1} de ${RONDAS}`} className="flex gap-1 pb-1 md:gap-1.5 md:pb-1.5">
        {Array.from({ length: RONDAS }, (_, i) => (
          <span key={i} className="h-1.5 flex-1 overflow-hidden bg-white/20 md:h-2">
            <span className={`block h-full origin-left transition-transform duration-500 ${votos[i] ? "" : i === n ? "bg-white" : "scale-x-0"}`} style={votos[i] ? { background: votos[i].lado === 0 ? "#1d6ff2" : "#ffd84d" } : undefined} />
          </span>
        ))}
      </div>

      <div className="due-arena" data-voto={lado ?? undefined} data-listo={res && !final ? "" : undefined} data-campeona={final && lado !== null ? "" : undefined} style={{ "--v": empuje } as CSSProperties}>
        <Lado l={0} e={par?.[0]} ronda={n} elegido={lado} res={final ? null : res} final={final} onElegir={elegir} />
        <Lado l={1} e={par?.[1]} ronda={n} elegido={lado} res={final ? null : res} final={final} onElegir={elegir} />
        {final && lado !== null && <Confeti />}
        <span key={n} aria-hidden="true" className="due-vs font-display">{final ? <Trophy className="size-9 text-[#ffd84d] md:size-12" strokeWidth={2.2} /> : "VS"}</span>
      </div>

      <div className="flex min-h-[4.5rem] flex-col items-center justify-center gap-1 px-20 py-3 text-center md:min-h-[5.75rem]">
        {n < NUEVOS && <button type="button" disabled={!par || lado !== null} onClick={() => setPar(sacar(votos))} className="min-h-9 text-[15px] font-bold underline decoration-2 underline-offset-4 transition-opacity disabled:opacity-40">No conozco ninguna</button>}
        <p className="text-sm text-white/75"><span className="max-md:hidden">Duelo de empresas. </span>Ronda {n + 1} de {RONDAS}. Es anónimo<span className="max-md:hidden">: no pedimos tu nombre ni tu correo</span>.</p>
      </div>
      <p role="status" className="sr-only">{anuncio}</p>
    </section>
  );
}

function Lado({ l, e, ronda, elegido, res, final, onElegir }: { l: 0 | 1; e?: EmpresaDuelo; ronda: number; elegido: 0 | 1 | null; res: Marcador | null; final: boolean; onElegir: (l: 0 | 1) => void }) {
  const mio = elegido === l;
  const num = res ? (mio ? res.mio : res.otro) : null;
  return (
    <button type="button" onClick={() => onElegir(l)} disabled={!e} aria-label={e ? `Prefiero trabajar en ${e.nombre}` : "Cargando empresa"} aria-disabled={elegido !== null || undefined} className={`due-lado ${l === 0 ? "due-a" : "due-b"}`}>
      {e && <span key={`s${e.id}-${ronda}`} aria-hidden="true" className="due-siglas due-entra font-display">{monograma(e.nombre)}</span>}
      <span className="due-cont">
        {e && (
          <span key={`${e.id}-${ronda}`} className="due-entra">
            <DueloNombre nombre={e.nombre} />
            <span className="due-sector">{e.sector}</span>
            <span className="due-res">
              <span>
                {num !== null && <span className="due-num font-display">{num}<small>{res!.enVotos ? (num === 1 ? "voto" : "votos") : "%"}</small></span>}
                {mio && (res || final) && <span className="due-frase">{res ? res.frase : "Tu número 1"}</span>}
              </span>
            </span>
          </span>
        )}
      </span>
    </button>
  );
}

/* ───────── Un top 3: el tuyo al terminar o el de quien te retó ───────── */
function Top3({ top, titulo, frase, children }: { top: EmpresaDuelo[]; titulo: string; frase: string; children: ReactNode }) {
  return (
    <section aria-labelledby="t-top" className="relative overflow-hidden pb-10 pt-7 md:pb-14 md:pt-10">
      <div className="px-4 min-[900px]:px-[max(1.5rem,calc((100vw-72rem)/2))]">
        <h1 id="t-top" tabIndex={-1} className="text-balance font-display text-[1.75rem] font-extrabold leading-[1.08] tracking-[-.03em] outline-none md:text-5xl">{titulo}</h1>
        <p className="mt-2 min-h-6 text-base font-semibold text-white/85 md:text-lg">{frase}</p>
      </div>
      <div className="relative mt-5 md:mt-7">
        <ol className="due-top">
          {/* Mientras cargan los nombres se ven las tres franjas vacías, para que nada salte. */}
          {(top.length ? top : [null, null, null]).map((e, i) => {
            return (
              <li key={i} className="due-franja" style={{ "--i": i } as CSSProperties}>
                {i === 0 && e && <span aria-hidden="true" className="due-siglas font-display">{monograma(e.nombre)}</span>}
                <span className="due-puesto relative font-display">{i + 1}</span>
                <span className="due-caja">{e && <span><DueloNombre nombre={e.nombre} razon={i === 0 ? 5 : 9} /><span className="due-sector">{e.sector}</span></span>}</span>
              </li>
            );
          })}
        </ol>
        <div className="mt-7 px-4 min-[900px]:absolute min-[900px]:inset-y-0 min-[900px]:right-[max(1.5rem,calc((100vw-72rem)/2))] min-[900px]:mt-0 min-[900px]:flex min-[900px]:w-72 min-[900px]:flex-col min-[900px]:justify-center min-[900px]:px-0">{children}</div>
      </div>
    </section>
  );
}

function Reto({ top, listo, onJugar }: { top: EmpresaDuelo[]; listo: boolean; onJugar: () => void }) {
  return (
    <Top3 top={top} titulo={`Te retaron: este es su top${listo && top.length < 3 ? "" : " 3"}`} frase="Las empresas donde prefiere trabajar en RD.">
      <p className="text-xl font-bold leading-snug">¿Coinciden? Juega 10 duelos y descúbrelo.</p>
      <button type="button" disabled={!listo} onClick={onJugar} className={`${BOTON} mt-4 w-full bg-[#ffd84d] text-[#061a36]`}>Aceptar el reto <ArrowRight className="size-5" aria-hidden="true" /></button>
    </Top3>
  );
}

const lista = (x: string[]) => (x.length < 2 ? x.join("") : `${x.slice(0, -1).join(", ")} y ${x[x.length - 1]}`);

/* ───────── Final: tu top 3, compartir y el ranking del país ───────── */
function Final({ top, reto, onOtra }: { top: EmpresaDuelo[]; reto: EmpresaDuelo[]; onOtra: () => void }) {
  const [copiado, setCopiado] = useState(false);
  useEffect(() => {
    document.getElementById("t-top")?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  const ids = top.map((e) => e.id).join("-");
  const enlace = `${SITIO}/duelo?t=${ids}`;
  const texto = `Mi top 3 para trabajar en RD:\n${top.map((e, i) => `${i + 1}. ${e.nombre}`).join("\n")}\n\n⚡ ¿Coincides? Juega el Duelo de empresas: ${enlace}`;
  const copiar = () => void navigator.clipboard.writeText(texto).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 2000); });
  // En el celular abre el menú de compartir (de ahí va directo al estado); en la computadora se descarga.
  const imagen = `/og/duelo.png?t=${ids}&estado=1`;
  const compartirImagen = async (ev: MouseEvent) => {
    if (!navigator.canShare || !window.matchMedia("(pointer: coarse)").matches) return;
    ev.preventDefault();
    try {
      const archivo = new File([await (await fetch(imagen)).blob()], "mi-top-empresas-rd.png", { type: "image/png" });
      if (navigator.canShare({ files: [archivo] })) await navigator.share({ files: [archivo] });
      else window.location.href = imagen;
    } catch (e) { if ((e as Error).name !== "AbortError") window.location.href = imagen; }
  };

  const iguales = top.filter((e) => reto.some((r) => r.id === e.id)).map((e) => e.nombre);
  const frase = !reto.length ? `${top[0]?.nombre} le ganó la final a ${top[1]?.nombre}.`
    : iguales.length ? `Coinciden en ${lista(iguales)}.`
    : `No coinciden en ninguna. Su top 3 es ${lista(reto.map((e) => e.nombre))}.`;

  return (
    <>
      <Top3 top={top} titulo="Tu top 3 para trabajar en RD" frase={frase}>
        <p className="text-xl font-bold leading-snug">Reta a alguien a ver si coinciden.</p>
        <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer" className={`${BOTON} mt-4 w-full bg-[#ffd84d] text-[#061a36]`}><MessageCircle className="size-5" aria-hidden="true" /> Retar por WhatsApp</a>
        <button type="button" onClick={onOtra} className={`${BOTON} mt-3 w-full ring-2 ring-inset ring-white/50`}><RotateCcw className="size-5" aria-hidden="true" /> Otros 10 duelos</button>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 text-[15px] font-bold max-[899px]:justify-center">
          <a href={imagen} download="mi-top-empresas-rd.png" onClick={(ev) => void compartirImagen(ev)} className="inline-flex min-h-11 items-center gap-1.5 hover:underline"><Download className="size-4" aria-hidden="true" /> Imagen para tu estado</a>
          <button type="button" onClick={copiar} className="inline-flex min-h-11 items-center gap-1.5 hover:underline">{copiado ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />} {copiado ? "¡Copiado!" : "Copiar"}</button>
        </div>
      </Top3>
      <Ranking top={top} />
    </>
  );
}

function Ranking({ top }: { top: EmpresaDuelo[] }) {
  const [r, setR] = useState<RankingDuelo | null>(null);
  useEffect(() => { void cargarRankingDuelo().then(setR); }, []);
  const mias = new Set(top.map((e) => e.nombre));
  // Para publicarse necesita duelos y también personas: se muestra lo que esté más lejos.
  const faltan = r ? Math.max(0, PERSONAS_MINIMO - r.personas) : 0;
  const avance = r ? Math.min(1, r.votos / r.minimo, r.personas / PERSONAS_MINIMO) : 0;

  return (
    <div className="bg-background px-4 py-12 text-[#0a2f5c] sm:px-6 md:py-16">
      <div className="mx-auto grid max-w-6xl items-start gap-7 lg:grid-cols-[1fr_1.35fr] lg:gap-14">
        <div>
          <h2 className="text-balance font-display text-3xl font-extrabold leading-tight tracking-tight md:text-4xl">{r?.listo ? "Así va el ranking de RD" : "El ranking de RD"}</h2>
          <p className="mt-3 max-w-md text-muted-foreground">{r?.listo ? `Salió de ${r.votos.toLocaleString("es-DO")} duelos de ${r.personas.toLocaleString("es-DO")} personas. Ganarle a una empresa fuerte suma más puntos.` : `Lo publicamos con ${r?.minimo ?? 100} duelos de ${PERSONAS_MINIMO} personas, para que sea justo.`}</p>
          <div className="mt-5 grid justify-items-start text-[15px] font-bold text-[#1557c4]">
            {top[0] && <Link to="/vacantes" search={{ q: top[0].nombre }} className="inline-flex min-h-10 items-center gap-1.5 hover:underline">Ver vacantes de {top[0].nombre} <ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>}
            <Link to="/empresas-sonadas" className="inline-flex min-h-10 items-center hover:underline">Empresas donde RD sueña trabajar</Link>
            <Link to="/encuestas" className="inline-flex min-h-10 items-center hover:underline">Pregunta de la semana</Link>
          </div>
        </div>
        {!r ? <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Cargando…</p>
          : r.listo ? (
            <ol className="grid gap-2">
              {r.items.slice(0, 10).map((x, i) => (
                <li key={x.nombre} className={`relative flex items-center gap-3 overflow-hidden rounded-2xl bg-white py-2 pl-2 pr-4 ${mias.has(x.nombre) ? "ring-2 ring-[#ffd84d]" : ""}`}>
                  <span aria-hidden="true" className={`absolute inset-y-0 left-0 ${mias.has(x.nombre) ? "bg-[#fff1b8]" : "bg-[#dbe8fd]"}`} style={{ width: `${x.pct}%` }} />
                  <span className="relative w-8 text-right font-display text-sm font-extrabold tabular-nums">{i + 1}</span>
                  <EmpresaAvatar nombre={x.nombre} className="relative size-10" />
                  <span className="relative min-w-0 flex-1 font-bold leading-tight">{x.nombre}{mias.has(x.nombre) && <span className="block text-xs font-semibold">En tu top 3</span>}</span>
                  <span className="relative shrink-0 text-right text-sm font-bold tabular-nums">gana el {x.pct} %</span>
                </li>
              ))}
            </ol>
          ) : (
            <div className="rounded-[1.75rem] bg-white p-6 md:p-8">
              <p className="font-display text-xl font-extrabold leading-snug md:text-2xl">{r.votos < r.minimo ? `Van ${r.votos} de ${r.minimo} duelos` : `Ya hay ${r.votos} duelos. ${faltan === 1 ? "Falta 1 persona" : `Faltan ${faltan} personas`} por jugar.`}</p>
              <div className="mt-4 h-4 overflow-hidden rounded-full bg-[#dbe6f7]"><div className="h-full rounded-full bg-[#ffd84d] transition-[width] duration-700" style={{ width: `${avance * 100}%` }} /></div>
              <p className="mt-4 text-muted-foreground">Cada persona que retes acerca el ranking.</p>
            </div>
          )}
      </div>
    </div>
  );
}
