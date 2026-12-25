import { useEffect, useState, type ReactNode } from "react";
import { Check, CheckCircle2, Lightbulb, Mic } from "lucide-react";

import type { Pregunta } from "@/lib/entrevista";
import type { Mejora } from "@/lib/entrevista-escucha";
import { HISTORIA, MOLDES } from "@/lib/entrevista-preparar";
import { contar, guardarPrep, historiaLista, usePrep } from "@/lib/entrevista-prep";

/** «Mis historias» (25 dic 2026): la persona escribe las suyas por partes y las usa después con Nexa y en su hoja. */
const PARTES = [
  { t: "Qué pasó", d: "Dónde estabas y cuál fue el problema.", c: "bg-[#d6e5fd]" },
  { t: "Qué te tocaba", d: "Tu responsabilidad ahí.", c: "bg-[#e0d6ff]" },
  { t: "Qué hiciste tú", d: "Lo tuyo, no lo del equipo.", c: "bg-[#c9f0d8]" },
  { t: "En qué terminó", d: "Con un número si puedes.", c: "bg-[#ffe48a]" },
];
/** Lo que ya está resuelto por escribir cada parte en su casilla no se vuelve a pedir. */
const IGNORA = new Set(["contexto", "resultado", "corta", "ritmo"]);
const preguntaDe = (m: (typeof MOLDES)[number]): Pregunta => ({ ...m.q, tipo: "historia", buscan: "Una historia concreta, con tu parte clara.", como: "Di qué pasó, qué te tocaba, qué hiciste tú y en qué terminó." });

export default function MisHistorias({ onDecir, ejemplo }: { onDecir: (q: Pregunta) => void; ejemplo: ReactNode }) {
  const p = usePrep();
  const [id, setId] = useState(MOLDES[0]!.id);
  const [ver, setVer] = useState(false);
  const m = MOLDES.find((x) => x.id === id)!, l = p.historias[id] ?? [], junta = contar(l), lista = historiaLista(l), hechas = MOLDES.filter((x) => historiaLista(p.historias[x.id])).length;
  const escribir = (i: number, v: string) => guardarPrep((a) => { const n = [0, 1, 2, 3].map((k) => a.historias[id]?.[k] ?? ""); n[i] = v; return { historias: { ...a.historias, [id]: n } }; });
  const [mejora, setMejora] = useState<Mejora | null>(null);
  useEffect(() => {
    setMejora(null); if (!lista) return;
    let vale = true;
    const t = window.setTimeout(() => void import("@/lib/entrevista-escucha").then((e) => { const x = e.analizar(preguntaDe(m), junta).mejora; if (vale) setMejora(x && !IGNORA.has(x.id) ? x : null); }, () => {}), 500);
    return () => { vale = false; window.clearTimeout(t); };
  }, [junta, lista, m]);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <p className="max-w-2xl text-lg text-muted-foreground">Casi todo se responde contando algo que te pasó. Escribe dos o tres y úsalas en varias preguntas.</p>
        <button type="button" aria-expanded={ver} onClick={() => setVer((v) => !v)} className="min-h-11 font-bold text-[#5b3fc4] hover:underline">{ver ? "Ocultar el ejemplo" : "Ver un ejemplo completo"}</button>
      </div>
      {ver && <div className="ent-sale mt-4 rounded-3xl bg-background p-5 sm:p-6">{ejemplo}</div>}
      <div className="mt-6 grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <div>
          <div role="group" aria-label="Escoge una historia" className="flex gap-2 max-lg:-mx-5 max-lg:overflow-x-auto max-lg:px-5 max-lg:pb-2 lg:flex-col">
            {MOLDES.map((x) => { const on = x.id === id, ok = historiaLista(p.historias[x.id]); return (
              <button key={x.id} type="button" aria-pressed={on} onClick={() => setId(x.id)} className={`flex min-h-12 shrink-0 items-center gap-3 rounded-2xl px-4 py-2.5 text-left font-bold leading-snug transition ${on ? "bg-[#0a2f5c] text-white" : "bg-[#f3efff] text-[#0a2f5c] hover:bg-[#e9e2ff]"}`}>
                <span className="flex-1">{x.t}</span>{ok && <Check className={`size-5 shrink-0 ${on ? "text-[#7ee2a8]" : "text-[#0f7a43]"}`} aria-label="Lista" />}
              </button>
            ); })}
          </div>
          <p className="mt-3 text-sm font-semibold text-muted-foreground" aria-live="polite">{hechas ? `${hechas} de ${MOLDES.length} escritas` : "Empieza por la que te salga más fácil."}</p>
        </div>
        <div key={id} className="ent-sale min-w-0">
          <p className="text-lg font-semibold">{m.ayuda}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {PARTES.map((x, i) => (
              <label key={x.t} className={`flex flex-col rounded-2xl p-4 text-[#0a2f5c] ${x.c}`}>
                <span className="font-extrabold">{x.t}</span><span className="text-sm">{x.d}</span>
                <textarea value={l[i] ?? ""} onChange={(e) => escribir(i, e.target.value)} maxLength={500} rows={3} placeholder={id === "problema" ? `Ej.: ${HISTORIA[i]}` : undefined} className="mt-2.5 block w-full flex-1 resize-y rounded-xl bg-white/85 p-3 text-base leading-relaxed outline-none placeholder:text-[#5b6b84] focus:bg-white focus:ring-3 focus:ring-[#5b3fc4]/50" />
              </label>
            ))}
          </div>
          {lista ? <div className="ent-sale mt-4 rounded-2xl border-2 border-[#d9ccff] p-5">
            <p className="flex items-center gap-2 font-extrabold"><CheckCircle2 className="size-5 text-[#0f7a43]" aria-hidden="true" /> Así suena completa</p>
            <p className="mt-2 text-lg leading-relaxed">«{junta}»</p>
            {mejora && <p className="ent-sale mt-4 flex gap-2.5 rounded-xl bg-[#fff0b8] p-3.5 leading-snug text-[#0a2f5c]" aria-live="polite"><Lightbulb className="mt-0.5 size-5 shrink-0" aria-hidden="true" /><span><b>{mejora.t}.</b> {mejora.d}</span></p>}
            <p className="mt-4 text-[15px]"><b>También te sirve para:</b> {m.sirve.join(", ").toLowerCase()}.</p>
            <button type="button" onClick={() => onDecir(preguntaDe(m))} className="fx-btn mt-4 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-5 font-extrabold text-[#0a2f5c]"><Mic className="size-5" aria-hidden="true" /> Decírsela a Nexa</button>
          </div> : <p className="mt-4 text-[15px] text-muted-foreground">Se guarda sola en este equipo. Con qué pasó, qué hiciste y en qué terminó ya queda lista.</p>}
        </div>
      </div>
    </>
  );
}
