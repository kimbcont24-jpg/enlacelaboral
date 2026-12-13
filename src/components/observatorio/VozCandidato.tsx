import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Crown, FileSpreadsheet, Gauge, Grid3x3, Megaphone, TrendingUp, Vote } from "lucide-react";

import { Candado, Encabezado } from "@/components/observatorio/Piezas";
import { cargarResumenPublico, pct, pesos, type ResumenPublico } from "@/lib/encuestas";

/**
 * «La voz del candidato» (Observatorio): lo que responden los candidatos en la Pregunta de la semana.
 * Gratis: el resultado general de cada pregunta que ya llegó a su mínimo y el podio del ranking.
 * Pro (con candado, sin datos reales): cruces por área y puesto, el ranking completo, tendencia y descarga.
 * Es un acumulado (no depende del mes que se mira).
 */
export function VozCandidato() {
  const [lista, setLista] = useState<ResumenPublico[] | null>(null);
  useEffect(() => { void cargarResumenPublico().then(setLista); }, []);
  if (!lista || !lista.length) return null;

  const listas = lista.filter((x) => x.listo && x.resultado);
  const armando = lista.filter((x) => !x.listo).slice(0, 4);

  return (
    <section aria-labelledby="h-voz" className="scroll-mt-28">
      <div id="h-voz"><Encabezado Icono={Megaphone} chip="La voz del candidato" titulo="Lo que dicen quienes buscan empleo"
        texto="Los números de arriba vienen de las vacantes. Estos vienen de las personas: respuestas anónimas a la Pregunta de la semana de Enlace Laboral. Es un acumulado y refleja a quienes usan Enlace." /></div>

      {listas.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {listas.map((x) => <Tarjeta key={x.slug} x={x} />)}
        </div>
      )}

      {armando.length > 0 && (
        <div className="mt-4 rounded-3xl border-2 border-dashed border-[#bcd3f7] bg-[#f6f9ff] p-5">
          <p className="font-extrabold text-[#0a2f5c]">{listas.length ? "Preguntas que se están armando" : "Las primeras respuestas están llegando"}</p>
          <p className="mt-1 text-sm text-muted-foreground">Cada resultado se publica cuando llega a su mínimo de respuestas, para que sea justo.</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {armando.map((x) => (
              <li key={x.slug} className="rounded-2xl bg-white p-3 ring-1 ring-[#d6e4fa]">
                <p className="text-sm font-bold leading-snug text-[#0a2f5c]">{x.pregunta}</p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#dbe6f7]"><div className="h-full rounded-full bg-[#ffd84d]" style={{ width: `${Math.min(100, (x.total / x.minimo) * 100)}%` }} /></div>
                <p className="mt-1 text-xs text-muted-foreground">Van {x.total} de {x.minimo} respuestas</p>
              </li>
            ))}
          </ul>
          <Link to="/encuestas" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0a2f5c] px-4 py-2.5 text-sm font-extrabold text-white transition hover:-translate-y-0.5"><Vote className="size-4" aria-hidden="true" /> Responder en 10 segundos</Link>
        </div>
      )}

      <div className="mt-6 rounded-[2rem] bg-[#0a2f5c] p-5 text-white sm:p-8">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#0a2f5c]">Observatorio Pro · muy pronto</p>
        <h3 className="mt-3 font-display text-xl font-bold md:text-2xl">Para quien contrata: lo que espera el talento, al detalle</h3>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Candado Icono={Grid3x3} forma="matriz" titulo="Sueldo esperado por puesto" texto="Cuánto esperan ganar los candidatos en cada puesto, frente a lo que ofrecen las vacantes." />
          <Candado Icono={Gauge} forma="medidor" titulo="Tu oferta frente a lo que esperan" texto="Escribe el puesto y lo que pagas: mira si atraes o te quedas corto." />
          <Candado Icono={Crown} forma="barras" compacto titulo="Ranking completo y por sector" texto="Todas las empresas mencionadas, por sector, y dónde está la tuya." />
          <Candado Icono={TrendingUp} forma="lineas" compacto titulo="Tendencia y descarga" texto="Cómo cambian las respuestas mes a mes, en Excel y PDF." />
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link to="/contacto" search={{ tipo: "empresa" }} className="inline-flex items-center gap-2 rounded-xl bg-[#ffd84d] px-5 py-3 text-sm font-extrabold text-[#0a2f5c] transition hover:-translate-y-0.5">Quiero acceso anticipado <ArrowRight className="size-4" aria-hidden="true" /></Link>
          <span className="inline-flex items-center gap-1.5 text-xs text-white/60"><FileSpreadsheet className="size-3.5" aria-hidden="true" /> Los recuadros son dibujos de ejemplo, sin datos reales.</span>
        </div>
      </div>
    </section>
  );
}

function Tarjeta({ x }: { x: ResumenPublico }) {
  const r = x.resultado!;
  if (x.tipo === "salario") {
    const areas = r.items.filter((i) => i.mediana).slice(0, 5);
    return (
      <article className="rounded-3xl border border-border bg-surface p-5">
        <p className="text-sm font-bold text-muted-foreground">{x.pregunta}</p>
        <p className="mt-2 font-display text-3xl font-extrabold text-[#0a2f5c] dark:text-white">{r.mediana ? pesos(r.mediana) : "—"}</p>
        <p className="text-sm text-muted-foreground">sueldo mensual típico que esperan los candidatos</p>
        {areas.length > 0 && <ul className="mt-3 grid gap-1 text-sm">{areas.map((i) => <li key={i.t} className="flex justify-between gap-2"><span className="truncate">{i.t}</span><span className="shrink-0 font-bold tabular-nums">{pesos(i.mediana!)}{i.ofrecido ? <span className="ml-1.5 font-normal text-muted-foreground">· ofrecen {pesos(i.ofrecido)}</span> : null}</span></li>)}</ul>}
        <p className="mt-3 text-xs text-muted-foreground">{r.total.toLocaleString("es-DO")} respuestas · <Link to="/salarios" className="font-bold text-primary underline">Comparar en el radar salarial</Link></p>
      </article>
    );
  }
  if (x.tipo === "empresa") {
    return (
      <article className="rounded-3xl border border-border bg-surface p-5">
        <p className="text-sm font-bold text-muted-foreground">{x.pregunta}</p>
        <ol className="mt-3 grid gap-2">{r.items.map((i, k) => <li key={i.t} className="flex items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full font-extrabold text-white" style={{ background: ["#f5a700", "#9aa6b8", "#c9763a"][k] }}>{k + 1}</span><span className="flex-1 truncate font-extrabold">{i.t}</span><span className="text-sm font-bold tabular-nums">{pct(i.n, r.total)} %</span></li>)}</ol>
        <Link to="/empresas-sonadas" className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-primary underline">Ver el ranking <ArrowRight className="size-3.5" aria-hidden="true" /></Link>
      </article>
    );
  }
  const orden = [...r.items].sort((a, b) => b.n - a.n);
  const top = orden[0]!;
  return (
    <article className="rounded-3xl border border-border bg-surface p-5">
      <p className="text-sm font-bold text-muted-foreground">{x.pregunta}</p>
      <p className="mt-2 font-display text-4xl font-extrabold text-[#1d6ff2]">{pct(top.n, r.total)} %</p>
      <p className="font-bold">{top.t}</p>
      <ul className="mt-3 grid gap-1.5">
        {orden.slice(1, 5).map((i) => (
          <li key={i.t} className="relative overflow-hidden rounded-lg bg-[#f2f6fc] dark:bg-white/5">
            <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-[#d4e3fb] dark:bg-white/10" style={{ width: `${pct(i.n, r.total)}%` }} />
            <span className="relative flex justify-between gap-3 px-3 py-1.5 text-sm"><span className="truncate">{i.t}</span><span className="shrink-0 font-bold tabular-nums">{pct(i.n, r.total)} %</span></span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">{r.total.toLocaleString("es-DO")} respuestas</p>
    </article>
  );
}
