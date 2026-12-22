import { ESCALA, nota1 } from "@/lib/entrevista-guias";
import { autorDe, evaluacionDe, type Candidato, type RespuestaGuia } from "@/lib/panel";

/** Resultado por competencia. La barra y el número dicen lo mismo, para que se entienda sin colores. */
export function Barras({ respuestas, compacta = false }: { respuestas: RespuestaGuia[]; compacta?: boolean }) {
  return (
    <ul className={compacta ? "space-y-2" : "space-y-3.5"}>
      {respuestas.filter((r) => r.n > 0).map((r) => (
        <li key={r.c} className="text-[15px]">
          <div className="flex items-baseline justify-between gap-3"><span className="font-semibold">{r.c}</span><span className="shrink-0 text-sm tabular-nums text-muted-foreground">{compacta ? `${r.n} de 5` : ESCALA[r.n - 1]}</span></div>
          <div className="mt-1 flex gap-1" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <span key={n} className={`h-2 flex-1 rounded-full ${n <= r.n ? "bg-[#7c3aed]" : "bg-[#14213a]/10"}`} />)}</div>
          {!compacta && r.nota && <p className="mt-1.5 text-muted-foreground">{r.nota}</p>}
        </li>
      ))}
    </ul>
  );
}

/** En la ficha: qué salió de la entrevista. */
export function ResultadoEntrevista({ c, onAbrir }: { c: Candidato; onAbrir: () => void }) {
  const e = evaluacionDe(c);
  if (!e) return null;
  return (
    <section aria-label="Resultado de la entrevista" className="rounded-2xl border border-[#7c3aed]/25 p-5">
      <div className="flex items-start justify-between gap-4">
        <div><h3 className="text-[15px] font-extrabold">Resultado de la entrevista</h3><p className="text-sm text-muted-foreground">{e.guia}, {new Date(e.t).toLocaleDateString("es-DO", { day: "numeric", month: "long" })}{e.por ? `, por ${autorDe(e.por)}` : ""}</p></div>
        <p className="shrink-0 text-[2.1rem] font-extrabold leading-none tracking-tight text-[#5b21b6]">{nota1(e.media)}<span className="ml-1 text-sm font-semibold tracking-normal text-muted-foreground">de 5</span></p>
      </div>
      <div className="mt-4"><Barras respuestas={e.respuestas} /></div>
      {e.opinion && <p className="mt-4 border-t border-border pt-3 text-[15px]">{e.opinion}</p>}
      <button type="button" onClick={onAbrir} className="mt-2 min-h-11 text-[15px] font-bold text-[#5b21b6] underline-offset-4 hover:underline">Cambiar los puntajes</button>
    </section>
  );
}
