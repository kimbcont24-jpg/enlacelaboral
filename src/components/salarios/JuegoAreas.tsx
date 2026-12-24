import { ArrowRight, Check, RotateCcw, Share2, X } from "lucide-react";
import { useMemo, useState } from "react";

import { Contador } from "@/components/salarios/Piezas";
import { filtrar, pesos, por, type FilaPor, type Observacion } from "@/lib/radar-salarial";
import { medirSalarios } from "@/lib/salario-aportes";

const RONDAS = 5;
const DIFERENCIA = 2_000;

/** Cinco pares de áreas distintos, con una diferencia que se note. Solo áreas con datos suficientes y de varias empresas. */
function armar(filas: FilaPor[]): [FilaPor, FilaPor][] {
  const pares: [FilaPor, FilaPor][] = [];
  filas.forEach((a, i) => filas.slice(i + 1).forEach((b) => { if (Math.abs(a.resumen.mediana - b.resumen.mediana) >= DIFERENCIA) pares.push(Math.random() < 0.5 ? [a, b] : [b, a]); }));
  for (let i = pares.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pares[i], pares[j]] = [pares[j]!, pares[i]!]; }
  return pares.slice(0, RONDAS);
}

/** «¿Qué área ofrece más?»: aprender el mercado jugando. Sin empresas y sin pedir datos. */
export function JuegoAreas({ obs }: { obs: Observacion[] }) {
  const filas = useMemo(() => por("area", filtrar(obs, {})).filter((f) => f.confiable && f.nombre !== "Otros"), [obs]);
  const [pares, setPares] = useState<[FilaPor, FilaPor][]>([]);
  const [i, setI] = useState(0);
  const [elegida, setElegida] = useState<string | null>(null);
  const [bien, setBien] = useState(0);
  const posibles = useMemo(() => armar(filas).length, [filas]);
  if (posibles < RONDAS) return null;

  const empezar = () => { setPares(armar(filas)); setI(0); setElegida(null); setBien(0); medirSalarios("sueldo_juego"); };
  const par = pares[i];
  const fin = pares.length > 0 && i >= pares.length;
  const gana = par ? (par[0].resumen.mediana > par[1].resumen.mediana ? par[0] : par[1]) : null;
  const elegir = (n: string) => { if (elegida) return; setElegida(n); if (n === gana?.nombre) setBien((b) => b + 1); };
  const compartir = () => {
    medirSalarios("sueldo_compartir");
    const t = `Acerté ${bien} de ${RONDAS} en «¿Qué área ofrece más?», con sueldos de vacantes dominicanas. ¿Me ganas? https://enlacelaboralrd.com/salarios#juego`;
    if (navigator.share) { void navigator.share({ text: t }).catch(() => undefined); return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(t)}`, "_blank", "noopener");
  };

  return (
    <section id="juego" aria-labelledby="juego-t" className="scroll-mt-24 rounded-3xl bg-[#0a2f5c] p-6 text-white md:p-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="juego-t" className="text-3xl font-extrabold tracking-tight md:text-4xl">¿Qué área ofrece más?</h2>
        {par && <span className="flex gap-1.5" role="img" aria-label={`Ronda ${i + 1} de ${RONDAS}`}>{pares.map((_, k) => <span key={k} className={`h-2.5 w-7 rounded-full ${k < i ? "bg-[#ffd84d]" : k === i ? "bg-white" : "bg-white/25"}`} />)}</span>}
      </div>

      {!pares.length && (
        <div className="mt-3 md:flex md:items-end md:justify-between md:gap-8">
          <p className="max-w-xl text-lg text-white/85">Cinco rondas para probar cuánto sabes de sueldos en República Dominicana. Las respuestas salen de vacantes reales.</p>
          <button type="button" onClick={empezar} className="mt-5 inline-flex min-h-14 shrink-0 items-center gap-2 rounded-xl bg-[#ffd84d] px-7 text-lg font-extrabold text-[#0a2f5c] hover:bg-[#ffcb1f] md:mt-0">Jugar <ArrowRight className="size-5" aria-hidden="true" /></button>
        </div>
      )}

      {par && (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {par.map((f) => {
              const es = f === gana, mia = elegida === f.nombre;
              return (
                <button key={f.nombre} type="button" onClick={() => elegir(f.nombre)} aria-disabled={!!elegida} className={`flex min-h-32 flex-col items-start justify-between gap-3 rounded-2xl p-5 text-left transition-colors md:min-h-44 md:p-6 ${!elegida ? "bg-white text-[#0a2f5c] hover:bg-[#ffd84d]" : es ? "bg-[#ffd84d] text-[#0a2f5c]" : "bg-white/10 text-white"}`}>
                  <span className="text-xl font-extrabold leading-tight md:text-2xl">{f.nombre}</span>
                  {elegida ? <span className="flex w-full items-end justify-between gap-2"><span><span className="block text-2xl font-extrabold md:text-3xl"><Contador valor={f.resumen.mediana} formato={pesos} ms={700} /></span><span className="text-sm">sueldo típico, {f.resumen.n} vacantes</span></span>{mia && (es ? <Check className="size-8" aria-label="Acertaste" /> : <X className="size-8" aria-label="Fallaste" />)}</span> : <span className="text-sm font-bold">Ofrece más</span>}
                </button>
              );
            })}
          </div>
          <div className="mt-5 flex min-h-14 items-center justify-between gap-4" aria-live="polite">
            <p className="text-lg font-bold">{elegida ? (elegida === gana?.nombre ? "¡Acertaste!" : `Era ${gana?.nombre}.`) : ""}</p>
            {elegida && <button type="button" onClick={() => { setElegida(null); setI(i + 1); }} className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-white px-5 font-extrabold text-[#0a2f5c] hover:bg-[#ffd84d]">{i + 1 < pares.length ? "Siguiente" : "Ver resultado"} <ArrowRight className="size-4" aria-hidden="true" /></button>}
          </div>
        </>
      )}

      {fin && (
        <div className="mt-6" aria-live="polite">
          <p className="text-6xl font-extrabold text-[#ffd84d] md:text-7xl">{bien} de {RONDAS}</p>
          <p className="mt-2 text-lg text-white/85">{bien === RONDAS ? "Conoces muy bien el mercado." : bien >= 3 ? "Tienes buen ojo para los sueldos." : "El mercado sorprende. Por eso conviene mirar los datos antes de negociar."}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={compartir} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-5 font-extrabold text-[#0a2f5c] hover:bg-[#ffcb1f]"><Share2 className="size-4" aria-hidden="true" /> Retar a alguien</button>
            <button type="button" onClick={empezar} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-extrabold ring-1 ring-white/30 hover:bg-white/20"><RotateCcw className="size-4" aria-hidden="true" /> Jugar otra vez</button>
          </div>
        </div>
      )}
    </section>
  );
}
