import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Kpi, Tarjeta } from "@/components/admin/comun";
import { colorDe, PLANTILLAS } from "@/lib/cv-disenos";
import { numerosCV, type NumerosCV, type PasoUso } from "@/lib/cv-uso";

const n = (x: number) => x.toLocaleString("es-DO");
const dia = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("es-DO", { day: "numeric", month: "short" });

/** Panel: qué pasa dentro del creador de CV y qué diseños se usan. */
export function UsoCV() {
  const [dias, setDias] = useState(30);
  const [d, setD] = useState<NumerosCV | null>(null);
  const [falla, setFalla] = useState(false);
  useEffect(() => {
    let vivo = true;
    setFalla(false);
    numerosCV(dias).then((x) => { if (vivo) setD(x); }, () => { if (vivo) setFalla(true); });
    return () => { vivo = false; };
  }, [dias]);

  if (falla) return <p className="text-muted-foreground">No se pudieron leer los números. Recarga la página.</p>;
  if (!d) return <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>;

  const v = (p: PasoUso) => Number(d.pasos[p] ?? 0);
  const bajar = (x: NumerosCV["pasos"]) => (["pdf", "word", "imagen", "imprimir"] as const).reduce((s, p) => s + Number(x[p] ?? 0), 0);
  const descargas = bajar(d.pasos), antes = bajar(d.antes), entro = v("entro");
  const pct = (x: number) => (entro ? Math.round((x / entro) * 100) : 0);
  const embudo: [string, number][] = [["Entraron", entro], ["Escribieron su nombre", v("empezo")], ["Llegaron a «Listo para enviar»", v("listo")], ["Descargaron el PDF", v("pdf")], ["Tocaron aplicar a una vacante", v("aplicar")]];
  const disenos = PLANTILLAS.map((p) => ({ ...p, n: Number(d.disenos[p.id] ?? 0) })).sort((a, b) => b.n - a.n);
  const tope = Math.max(1, ...disenos.map((x) => x.n)), topeDia = Math.max(1, ...d.serie.map((x) => Number(x.entro)));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">{d.desde ? `Se cuenta desde el ${dia(d.desde)}. ` : "Todavía no hay visitas contadas. "}Cada visita suma una vez por paso, sin guardar quién fue. Tus visitas no cuentan en los equipos donde abres este panel.</p>
        <div className="inline-flex gap-1 rounded-xl border border-border bg-surface p-1" role="group" aria-label="Período">
          {[7, 30, 90].map((x) => <button key={x} type="button" onClick={() => setDias(x)} aria-pressed={dias === x} className={`h-9 rounded-lg px-3 text-sm font-bold ${dias === x ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}>{x} días</button>)}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi titulo="Entraron" valor={n(entro)} nota={`${entro ? Math.round((Number(d.movil.entro ?? 0) / entro) * 100) : 0}% desde el celular`} />
        <Kpi titulo="Descargas" valor={n(descargas)} nota={`${n(antes)} en los ${dias} días anteriores`} />
        <Kpi titulo="De cada 100 que entran" valor={n(pct(v("pdf")))} nota="descargan su PDF" />
        <Kpi titulo="Cartas" valor={n(v("carta"))} nota="de presentación, descargadas" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Tarjeta titulo="Hasta dónde llegan" ayuda="Donde la barra cae más es donde conviene mejorar.">
          <ul className="space-y-3.5">{embudo.map(([t, x]) => <li key={t}><p className="flex justify-between gap-3 text-sm"><span className="font-semibold">{t}</span><span className="tabular-nums text-muted-foreground">{n(x)} · {pct(x)}%</span></p><div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, pct(x))}%` }} /></div></li>)}</ul>
        </Tarjeta>
        <Tarjeta titulo="Diseños más descargados" ayuda="PDF, Word, imagen e impresión.">
          <ul className="space-y-2">{disenos.map((x) => <li key={x.id} className="grid grid-cols-[8rem_1fr_2.5rem] items-center gap-3 text-sm"><span className="truncate font-semibold">{x.t}</span><span className="h-2.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full" style={{ width: `${(x.n / tope) * 100}%`, backgroundColor: colorDe(x.color).c }} /></span><span className="text-right tabular-nums text-muted-foreground">{n(x.n)}</span></li>)}</ul>
        </Tarjeta>
        <Tarjeta titulo="Últimos 14 días">
          <ul className="space-y-1.5">{[...d.serie].reverse().map((x) => <li key={x.dia} className="grid grid-cols-[4rem_1fr_9rem] items-center gap-3 text-[13px]"><span className="text-muted-foreground">{dia(x.dia)}</span><span className="h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${(Number(x.entro) / topeDia) * 100}%` }} /></span><span className="text-right tabular-nums">{n(Number(x.entro))} visitas, {n(Number(x.descargas))} desc.</span></li>)}</ul>
        </Tarjeta>
        <Tarjeta titulo="Cómo se lo llevan">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">{([["PDF", "pdf"], ["Word", "word"], ["Imagen", "imagen"], ["Impresión", "imprimir"], ["Compartido", "compartir"]] as [string, PasoUso][]).map(([t, p]) => <div key={p} className="flex justify-between border-b border-border pb-2"><dt>{t}</dt><dd className="font-bold tabular-nums">{n(v(p))}</dd></div>)}</dl>
        </Tarjeta>
      </div>
    </div>
  );
}
