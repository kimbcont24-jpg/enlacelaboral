import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Copy, Download, Loader2, MessageCircle, RotateCcw, ShieldCheck, SkipForward, Trophy, Zap } from "lucide-react";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { RONDAS, armarPartida, cargarPool, cargarRankingDuelo, colorSector, fraseVoto, siglas, votar, type EmpresaDuelo, type RankingDuelo } from "@/lib/duelo";
import { metaImagen } from "@/lib/og-meta";
import { SITIO } from "@/lib/vacantes";

/**
 * Duelo de empresas: dos empresas en pantalla, tocas en la que prefieres trabajar, y al momento ves
 * si el país piensa igual que tú. 10 rondas, tu top 3 para compartir y el ranking de RD.
 *
 * Lo psicológico detrás:
 * - Elegir entre dos es más fácil y más divertido que llenar una lista (elección forzada).
 * - La recompensa llega al instante («el 64 % eligió igual»): comparación social, la razón por la que se juega otra vez.
 * - El top 3 es identidad: la gente comparte lo que dice algo de ella. Y el enlace compartido reta al amigo («¿coincides?»).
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

type Fase = "cargando" | "reto" | "jugando" | "fin" | "vacio";

function Pagina() {
  const { t } = Route.useSearch();
  const [pool, setPool] = useState<EmpresaDuelo[]>([]);
  const [fase, setFase] = useState<Fase>("cargando");
  const [pares, setPares] = useState<[EmpresaDuelo, EmpresaDuelo][]>([]);
  const [ronda, setRonda] = useState(0);
  const [ganadas, setGanadas] = useState<number[]>([]);

  const reto = useMemo(() => (t ? t.split("-").map(Number).map((id) => pool.find((e) => e.id === id)).filter((e): e is EmpresaDuelo => !!e) : []), [t, pool]);

  useEffect(() => {
    void cargarPool().then((p) => {
      setPool(p);
      if (p.length < 2) return setFase("vacio");
      setPares(armarPartida(p));
      setFase(t ? "reto" : "jugando");
    });
  }, [t]);

  const otra = () => { setPares(armarPartida(pool)); setRonda(0); setGanadas([]); setFase("jugando"); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const elegido = (id: number | null) => {
    if (id !== null) setGanadas((g) => [...g, id]);
    if (ronda + 1 >= pares.length) setFase("fin");
    else setRonda((r) => r + 1);
  };

  return (
    <div className="min-h-screen bg-[#061a36] text-white">
      <Header />
      <main className="relative overflow-hidden px-4 pb-16 pt-6 sm:px-6 md:pt-10">
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-[#1d6ff2]/30 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-1/2 size-[26rem] rounded-full bg-[#ffd84d]/10 blur-3xl" />
        <div className="relative mx-auto max-w-4xl">
          {fase === "cargando" && <p className="flex items-center justify-center gap-2 py-24 text-white/70"><Loader2 className="size-5 animate-spin" /> Preparando el duelo…</p>}
          {fase === "vacio" && <p className="py-24 text-center text-white/70">El duelo está en pausa. Vuelve pronto.</p>}
          {fase === "reto" && <Reto top={reto} onJugar={() => setFase("jugando")} />}
          {fase === "jugando" && pares[ronda] && <Ronda key={ronda} par={pares[ronda]!} n={ronda} onFin={elegido} />}
          {fase === "fin" && <Final ganadas={ganadas} pool={pool} onOtra={otra} />}
        </div>
      </main>
      <Footer />
    </div>
  );
}

/* ───────── Llegó por un enlace compartido: el reto ───────── */
function Reto({ top, onJugar }: { top: EmpresaDuelo[]; onJugar: () => void }) {
  return (
    <section className="py-6 text-center md:py-12">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-[#ffd84d] px-4 py-1.5 text-sm font-extrabold text-[#0a2f5c]"><Zap className="size-4" aria-hidden="true" /> Te retaron</p>
      <h1 className="mt-4 font-display text-[2.1rem] font-extrabold leading-tight tracking-tight md:text-5xl">Este es su top 3 para trabajar en RD</h1>
      {top.length > 0 && (
        <ol className="mx-auto mt-8 grid max-w-xl gap-3">
          {top.map((e, i) => (
            <li key={e.id} className="flex items-center gap-4 rounded-2xl bg-white/8 p-3 text-left ring-1 ring-white/15">
              <span className="grid size-10 shrink-0 place-items-center rounded-full font-display text-lg font-extrabold text-[#0a2f5c]" style={{ background: ["#ffd84d", "#d9e1ec", "#e8a06a"][i] }}>{i + 1}</span>
              <Monograma e={e} className="size-12 text-lg" />
              <span className="flex-1 font-extrabold">{e.nombre}</span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-8 text-lg text-white/85">¿Coincides? Juega 10 duelos y descúbrelo.</p>
      <button type="button" onClick={onJugar} className="mt-5 inline-flex h-14 items-center gap-2 rounded-2xl bg-[#ffd84d] px-8 text-lg font-extrabold text-[#0a2f5c] shadow-[0_18px_40px_-14px_rgba(255,216,77,.7)] transition hover:-translate-y-0.5">Aceptar el reto <ArrowRight className="size-5" aria-hidden="true" /></button>
    </section>
  );
}

/* ───────── Una ronda ───────── */
function Ronda({ par, n, onFin }: { par: [EmpresaDuelo, EmpresaDuelo]; n: number; onFin: (ganador: number | null) => void }) {
  const [elegida, setElegida] = useState<number | null>(null);
  const [frase, setFrase] = useState<{ grande: string; texto: string } | null>(null);
  const listo = useRef(false);

  const elegir = useCallback(async (g: EmpresaDuelo, p: EmpresaDuelo) => {
    if (listo.current) return;
    listo.current = true;
    setElegida(g.id);
    const [r] = await Promise.all([votar(g.id, p.id), new Promise((res) => setTimeout(res, 450))]);
    setFrase(r.ok ? fraseVoto(r.igual, r.par) : { grande: "¡Anotado!", texto: "Seguimos." });
    setTimeout(() => onFin(g.id), 1500);
  }, [onFin]);

  const saltar = () => { if (!listo.current) { listo.current = true; onFin(null); } };

  useEffect(() => {
    const tecla = (ev: KeyboardEvent) => {
      if (ev.key === "ArrowLeft") void elegir(par[0], par[1]);
      else if (ev.key === "ArrowRight") void elegir(par[1], par[0]);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [elegir, par]);

  return (
    <section aria-labelledby="t-duelo">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-[#ffd84d] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wide text-[#0a2f5c]"><Zap className="size-3.5" aria-hidden="true" /> Duelo de empresas</p>
        <p className="text-sm font-bold text-white/70">Ronda {n + 1} de {RONDAS}</p>
      </div>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">
        {Array.from({ length: RONDAS }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i < n ? "bg-[#ffd84d]" : i === n ? "bg-white" : "bg-white/15"}`} />)}
      </div>
      <h1 id="t-duelo" className="mt-6 text-center font-display text-[1.9rem] font-extrabold leading-tight tracking-tight md:text-[2.6rem]">¿Dónde prefieres trabajar?</h1>
      <p className="mt-1 text-center text-white/70">Toca una. Sin pensarlo mucho.</p>

      <div className="relative mt-6 grid gap-3 md:mt-7 md:grid-cols-2 md:gap-6">
        <Tarjeta e={par[0]} lado={0} estado={elegida === null ? "libre" : elegida === par[0].id ? "ganó" : "perdió"} frase={elegida === par[0].id ? frase : null} onClick={() => void elegir(par[0], par[1])} />
        {/* En el celular el VS va entre las dos tarjetas; en la computadora, encima del centro. */}
        <span aria-hidden="true" className={`mx-auto grid size-12 place-items-center rounded-full bg-[#ffd84d] font-display text-lg font-black italic text-[#0a2f5c] shadow-[0_0_30px_rgba(255,216,77,.5)] transition duration-300 md:hidden ${elegida !== null ? "scale-0 opacity-0" : ""}`}>VS</span>
        <Tarjeta e={par[1]} lado={1} estado={elegida === null ? "libre" : elegida === par[1].id ? "ganó" : "perdió"} frase={elegida === par[1].id ? frase : null} onClick={() => void elegir(par[1], par[0])} />
        <span aria-hidden="true" className={`pointer-events-none absolute left-1/2 top-1/2 z-10 hidden size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#ffd84d] font-display text-2xl font-black italic text-[#0a2f5c] shadow-[0_0_0_8px_#061a36,0_0_40px_rgba(255,216,77,.55)] transition duration-300 md:grid ${elegida !== null ? "scale-0 opacity-0" : "animate-[latido_1.6s_ease-in-out_infinite]"}`}>VS</span>
      </div>

      <div className="mt-6 text-center">
        <button type="button" onClick={saltar} disabled={elegida !== null} className="inline-flex items-center gap-1.5 text-sm font-bold text-white/60 transition hover:text-white disabled:opacity-0"><SkipForward className="size-4" aria-hidden="true" /> No conozco ninguna, siguiente</button>
      </div>
      <p className="mt-8 flex items-center justify-center gap-1.5 text-xs text-white/50"><ShieldCheck className="size-3.5" aria-hidden="true" /> Anónimo. No pedimos tu nombre ni tu correo.</p>
    </section>
  );
}

function Tarjeta({ e, lado, estado, frase, onClick }: { e: EmpresaDuelo; lado: number; estado: "libre" | "ganó" | "perdió"; frase: { grande: string; texto: string } | null; onClick: () => void }) {
  const color = colorSector(e.sector);
  return (
    <button type="button" onClick={onClick} disabled={estado !== "libre"} aria-label={`Prefiero trabajar en ${e.nombre}`}
      className={`group relative flex min-h-[10.5rem] flex-col items-center justify-center overflow-hidden rounded-[2rem] p-6 text-center ring-2 transition duration-500 ease-out md:min-h-[20rem] ${
        estado === "libre" ? "bg-white/[0.07] ring-white/15 hover:-translate-y-1 hover:bg-white/[0.11] hover:ring-[#ffd84d]/70 active:scale-[0.98]"
        : estado === "ganó" ? "z-20 scale-[1.03] bg-white text-[#0a2f5c] ring-[#ffd84d] shadow-[0_30px_80px_-20px_rgba(255,216,77,.55)]"
        : "scale-95 bg-white/[0.03] opacity-35 ring-white/5"} ${lado === 0 ? "md:origin-right" : "md:origin-left"}`}>
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5" style={{ background: color }} />
      <Monograma e={e} className={`size-16 text-2xl transition md:text-4xl duration-500 md:size-28 ${estado === "ganó" ? "scale-90" : "group-hover:scale-105"}`} />
      <span className="mt-4 font-display text-2xl font-extrabold leading-tight md:text-3xl">{e.nombre}</span>
      <span className={`mt-2 rounded-full px-3 py-0.5 text-xs font-bold uppercase tracking-wide ${estado === "ganó" ? "bg-[#0a2f5c]/10 text-[#0a2f5c]" : "bg-white/10 text-white/75"}`}>{e.sector}</span>
      {estado === "ganó" && (
        <span className="mt-4 flex min-h-[4.5rem] flex-col items-center">
          {frase ? (
            <>
              <span className="animate-[entra_.4s_ease-out] font-display text-4xl font-black text-[#1d6ff2] md:text-5xl">{frase.grande}</span>
              <span className="animate-[entra_.5s_ease-out] text-sm font-bold">{frase.texto}</span>
            </>
          ) : <Check className="size-10 animate-[entra_.3s_ease-out] text-[#0f7a43]" aria-hidden="true" />}
        </span>
      )}
    </button>
  );
}

function Monograma({ e, className }: { e: EmpresaDuelo; className: string }) {
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-3xl font-display font-black tracking-tight text-white shadow-lg ${className}`} style={{ background: `linear-gradient(145deg, ${colorSector(e.sector)}, #061a36 140%)` }}>{siglas(e.nombre)}</span>;
}

/* ───────── Final: tu top 3, compartir y el ranking del país ───────── */
function Final({ ganadas, pool, onOtra }: { ganadas: number[]; pool: EmpresaDuelo[]; onOtra: () => void }) {
  const [ranking, setRanking] = useState<RankingDuelo | null>(null);
  const [copiado, setCopiado] = useState(false);
  useEffect(() => { void cargarRankingDuelo().then(setRanking); }, []);

  const top = useMemo(() => {
    const cuenta = new Map<number, number>();
    ganadas.forEach((id) => cuenta.set(id, (cuenta.get(id) ?? 0) + 1));
    return [...cuenta.entries()].sort((a, b) => b[1] - a[1] || ganadas.indexOf(a[0]) - ganadas.indexOf(b[0])).slice(0, 3)
      .map(([id]) => pool.find((e) => e.id === id)).filter((e): e is EmpresaDuelo => !!e);
  }, [ganadas, pool]);

  const enlace = `${SITIO}/duelo${top.length ? `?t=${top.map((e) => e.id).join("-")}` : ""}`;
  const texto = top.length ? `Mi top ${top.length} para trabajar en RD:\n${top.map((e, i) => `${i + 1}. ${e.nombre}`).join("\n")}\n\n⚡ ¿Coincides? Juega el Duelo de empresas: ${enlace}` : `⚡ ¿Dónde prefieres trabajar en RD? Juega el Duelo de empresas: ${enlace}`;
  const copiar = () => void navigator.clipboard.writeText(texto).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 2000); });
  const miTop = new Set(top.map((e) => e.nombre));

  return (
    <section className="py-4">
      <div className="text-center">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-[#ffd84d] px-4 py-1.5 text-sm font-extrabold text-[#0a2f5c]"><Trophy className="size-4" aria-hidden="true" /> ¡Duelo terminado!</p>
        <h1 className="mt-4 font-display text-[2.1rem] font-extrabold leading-tight tracking-tight md:text-5xl">{top.length ? "Tu top para trabajar en RD" : "No elegiste ninguna esta vez"}</h1>
      </div>

      {top.length > 0 && (
        <ol className="mx-auto mt-8 grid max-w-3xl items-end gap-3 sm:grid-cols-3">
          {top.map((e, i) => (
            <li key={e.id} className={`flex flex-col items-center rounded-[1.75rem] p-5 text-center ring-1 ring-white/15 ${i === 0 ? "bg-white text-[#0a2f5c] sm:order-2 sm:-mt-6 sm:pb-9" : i === 1 ? "bg-white/10 sm:order-1" : "bg-white/10 sm:order-3"}`}
              style={{ animation: `entra .5s ease-out ${0.15 * (3 - i)}s both` }}>
              <span className="grid size-10 place-items-center rounded-full font-display text-lg font-extrabold text-[#0a2f5c]" style={{ background: ["#ffd84d", "#d9e1ec", "#e8a06a"][i] }}>{i + 1}</span>
              <Monograma e={e} className="mt-3 size-16 text-2xl" />
              <span className="mt-3 font-display text-lg font-extrabold leading-tight">{e.nombre}</span>
              <span className={`mt-1 text-xs font-bold uppercase tracking-wide ${i === 0 ? "text-[#0a2f5c]/60" : "text-white/60"}`}>{e.sector}</span>
            </li>
          ))}
        </ol>
      )}

      <div className="mx-auto mt-8 flex max-w-3xl flex-wrap justify-center gap-3">
        <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-2xl bg-[#25d366] px-6 font-extrabold text-[#063b1d] transition hover:-translate-y-0.5"><MessageCircle className="size-5" aria-hidden="true" /> Retar por WhatsApp</a>
        <button type="button" onClick={copiar} className="inline-flex h-12 items-center gap-2 rounded-2xl bg-white/10 px-5 font-bold ring-1 ring-white/20 transition hover:bg-white/15">{copiado ? <Check className="size-5" aria-hidden="true" /> : <Copy className="size-5" aria-hidden="true" />} {copiado ? "¡Copiado!" : "Copiar"}</button>
        {top.length > 0 && <a href={`/og/duelo.png?t=${top.map((e) => e.id).join("-")}`} download="mi-top-empresas-rd.png" className="inline-flex h-12 items-center gap-2 rounded-2xl bg-white/10 px-5 font-bold ring-1 ring-white/20 transition hover:bg-white/15"><Download className="size-5" aria-hidden="true" /> Imagen para tu estado</a>}
        <button type="button" onClick={onOtra} className="inline-flex h-12 items-center gap-2 rounded-2xl bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c] transition hover:-translate-y-0.5"><RotateCcw className="size-5" aria-hidden="true" /> Otros 10 duelos</button>
      </div>

      <div className="mx-auto mt-12 max-w-3xl rounded-[2rem] bg-white p-6 text-[#0a2f5c] sm:p-8">
        <h2 className="flex items-center gap-2 font-display text-2xl font-extrabold"><Trophy className="size-6 text-[#f5a700]" aria-hidden="true" /> Así va el ranking de RD</h2>
        {!ranking ? <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>
          : ranking.listo ? (
            <>
              <ol className="mt-5 grid gap-1.5">
                {ranking.items.slice(0, 10).map((x, i) => (
                  <li key={x.nombre} className={`relative overflow-hidden rounded-xl ${miTop.has(x.nombre) ? "bg-[#fff6c7] ring-1 ring-[#f0d36a]" : "bg-[#f2f6fc]"}`}>
                    <span aria-hidden="true" className={`absolute inset-y-0 left-0 ${miTop.has(x.nombre) ? "bg-[#ffe680]" : "bg-[#d4e3fb]"}`} style={{ width: `${x.pct}%` }} />
                    <span className="relative flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                      <span className="truncate font-bold"><span className="mr-2 text-muted-foreground">{i + 1}.</span>{x.nombre}{miTop.has(x.nombre) && <span className="ml-2 text-xs font-extrabold uppercase text-[#7a5d00]">Tu top</span>}</span>
                      <span className="shrink-0 tabular-nums font-extrabold">gana el {x.pct} %</span>
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-3 text-xs text-muted-foreground">{ranking.votos.toLocaleString("es-DO")} duelos de {ranking.personas.toLocaleString("es-DO")} personas · puntuación tipo ajedrez: ganarle a una empresa fuerte suma más.</p>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted-foreground">Lo publicamos cuando haya {ranking.minimo} duelos, para que sea justo. Cada partida tuya suma 10.</p>
              <div className="mt-4 h-3 overflow-hidden rounded-full bg-[#dbe6f7]"><div className="h-full rounded-full bg-[#ffd84d] transition-[width] duration-700" style={{ width: `${Math.min(100, (ranking.votos / ranking.minimo) * 100)}%` }} /></div>
              <p className="mt-2 text-sm font-bold">Van {ranking.votos} de {ranking.minimo} duelos</p>
            </>
          )}
        <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
          {top[0] && <Link to="/vacantes" search={{ q: top[0].nombre }} className="inline-flex items-center gap-1.5 text-[#1557c4] hover:underline">Ver vacantes de {top[0].nombre} <ArrowRight className="size-4" aria-hidden="true" /></Link>}
          <Link to="/empresas-sonadas" className="inline-flex items-center gap-1.5 text-[#1557c4] hover:underline">Empresas donde RD sueña trabajar</Link>
          <Link to="/encuestas" className="inline-flex items-center gap-1.5 text-[#1557c4] hover:underline">Pregunta de la semana</Link>
        </div>
      </div>
    </section>
  );
}
