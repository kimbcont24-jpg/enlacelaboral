import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Kpi, Tarjeta } from "@/components/admin/comun";
import { numerosNexa, type NumerosNexa, type UsoNexa as Uso } from "@/lib/nexa-uso";

const n = (x: number) => x.toLocaleString("es-DO");
const dia = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("es-DO", { day: "numeric", month: "short" });
const PARA_QUE: [Uso, string][] = [["busco", "Buscar vacantes"], ["guia", "Guía en 3 toques"], ["vacante", "Preguntar por una vacante"], ["cv", "Vacantes según su CV"], ["practica", "Practicar entrevista"], ["derechos", "Derechos laborales"], ["neto", "Sueldo neto"], ["oferta", "Revisar una oferta"], ["voz", "Hablarle por voz"]];

/** Panel: cuánto se usa Nexa, para qué y qué no supo responder. */
export function UsoNexa() {
  const [dias, setDias] = useState(30);
  const [d, setD] = useState<NumerosNexa | null>(null);
  const [falla, setFalla] = useState(false);
  useEffect(() => {
    let vivo = true;
    setFalla(false);
    numerosNexa(dias).then((x) => { if (vivo) setD(x); }, () => { if (vivo) setFalla(true); });
    return () => { vivo = false; };
  }, [dias]);
  if (falla) return <p className="text-muted-foreground">No se pudieron leer los números. Recarga la página.</p>;
  if (!d) return <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>;
  const v = (p: Uso) => Number(d.usos[p] ?? 0);
  const abrio = v("abrio"), tope = Math.max(1, ...PARA_QUE.map(([p]) => v(p))), topeDia = Math.max(1, ...d.serie.map((x) => Number(x.abrio)));
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">{d.desde ? `Se cuenta desde el ${dia(d.desde)}. ` : "Todavía no hay usos contados. "}Es anónimo: no se guarda quién preguntó. Los equipos donde abres este panel no cuentan.</p>
        <div className="inline-flex gap-1 rounded-xl border border-border bg-surface p-1" role="group" aria-label="Período">
          {[7, 30, 90].map((x) => <button key={x} type="button" onClick={() => setDias(x)} aria-pressed={dias === x} className={`h-9 rounded-lg px-3 text-sm font-bold ${dias === x ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"}`}>{x} días</button>)}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi titulo="Veces abierta" valor={n(abrio)} nota={`${n(Number(d.antes.abrio ?? 0))} en los ${dias} días anteriores`} />
        <Kpi titulo="Desde el celular" valor={`${abrio ? Math.round((Number(d.movil) / abrio) * 100) : 0}%`} nota="de las veces abierta" />
        <Kpi titulo="Tocaron Aplicar" valor={n(v("aplicar"))} nota={`${n(v("ver_todas"))} fueron al listado`} />
        <Kpi titulo="No supo responder" valor={n(v("no_supo"))} nota={`${n(v("sin_vacantes"))} búsquedas sin vacantes`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Tarjeta titulo="Para qué la usan">
          <ul className="space-y-2">{PARA_QUE.map(([p, t]) => <li key={p} className="grid grid-cols-[11rem_1fr_3rem] items-center gap-3 text-sm"><span className="truncate font-semibold">{t}</span><span className="h-2.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-[#1d6ff2]" style={{ width: `${(v(p) / tope) * 100}%` }} /></span><span className="text-right tabular-nums text-muted-foreground">{n(v(p))}</span></li>)}</ul>
        </Tarjeta>
        <Tarjeta titulo="Lo que no supo responder" ayuda="Lo que más se repite es lo próximo que conviene enseñarle.">
          {d.preguntas.length ? <ul className="max-h-80 space-y-1.5 overflow-y-auto text-sm">{d.preguntas.map((x) => <li key={x.frase} className="flex justify-between gap-3"><span className="min-w-0 break-words">{x.frase}</span><span className="tabular-nums text-muted-foreground">{n(Number(x.n))}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">Nada todavía.</p>}
        </Tarjeta>
        <Tarjeta titulo="Últimos 14 días">
          <ul className="space-y-1.5">{[...d.serie].reverse().map((x) => <li key={x.dia} className="grid grid-cols-[4rem_1fr_9rem] items-center gap-3 text-[13px]"><span className="text-muted-foreground">{dia(x.dia)}</span><span className="h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-[#1d6ff2]" style={{ width: `${(Number(x.abrio) / topeDia) * 100}%` }} /></span><span className="text-right tabular-nums">{n(Number(x.abrio))} abrió · {n(Number(x.busco))} buscó</span></li>)}</ul>
        </Tarjeta>
      </div>
    </div>
  );
}
