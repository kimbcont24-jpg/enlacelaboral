import { useState } from "react";

import { Estrellas, Persona } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { quienEs, type Aplicacion } from "@/components/panel/Hoja";
import { ChipInsignias } from "@/components/panel/InsigniasCandidato";
import { insigniaDelPuesto, type InsigniaVerificada } from "@/lib/insignias-panel";
import { nota1 } from "@/lib/evaluacion";
import { cuandoEs, ETAPAS, evaluacionDe, type Candidato, type Etapa } from "@/lib/panel";
import { useAhora } from "@/lib/reloj";
import { hace } from "@/lib/vacantes";

/** Los candidatos en columnas, para quien prefiere arrastrar. Es opcional: se elige en el menú de opciones. */
export function Tablero({ base, leidas, insignias }: { base: Candidato[]; leidas: Map<string, Aplicacion>; insignias: Map<string, InsigniaVerificada[]> }) {
  const p = usePanel();
  const ahora = useAhora();
  const [arrastra, setArrastra] = useState<string | null>(null);
  const [sobre, setSobre] = useState<Etapa | null>(null);
  const soltar = (e: Etapa) => {
    const c = p.candidatos.find((x) => x.id === arrastra);
    setArrastra(null); setSobre(null);
    if (!c || c.etapa === e) return;
    if (e === "entrevista") p.agendar(c); else void p.mover(c, e);
  };
  return (
    <div className="relative mt-3 overflow-x-auto">
      <div className="grid min-h-[calc(100dvh-16rem)] grid-cols-[repeat(5,minmax(13rem,1fr))] gap-3">
        {ETAPAS.map((e) => {
          const col = base.filter((c) => c.etapa === e.id);
          return (
            <section key={e.id} aria-label={e.label}
              onDragOver={(ev) => { if (arrastra) { ev.preventDefault(); setSobre(e.id); } }}
              onDragLeave={() => setSobre((s) => (s === e.id ? null : s))}
              onDrop={(ev) => { ev.preventDefault(); soltar(e.id); }}
              className={`flex flex-col rounded-2xl p-2 transition-colors ${sobre === e.id ? "bg-[#1d6ff2]/15" : "bg-[#14213a]/[0.05]"}`}>
              <h2 className="flex items-center justify-between px-2 pb-2 pt-1 text-[15px] font-extrabold">{e.label}<span className="font-bold tabular-nums text-muted-foreground">{col.length}</span></h2>
              <ul className="flex flex-1 flex-col gap-2">
                {col.map((c) => (
                  <li key={c.id} draggable onDragStart={(ev) => { setArrastra(c.id); ev.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => { setArrastra(null); setSobre(null); }} className={arrastra === c.id ? "opacity-40" : ""}>
                    <button type="button" onClick={() => p.abrir(c.id)} className="w-full cursor-grab rounded-xl border border-border bg-surface p-3 text-left hover:border-[#1d6ff2] active:cursor-grabbing">
                      <span className="flex items-center gap-2.5"><Persona nombre={c.nombre} className="size-9 text-sm" /><span className="min-w-0"><span className="block truncate text-[15px] font-bold">{c.nombre}</span><span className="block truncate text-sm text-muted-foreground">{p.puesto(c.vacante_id)}</span></span></span>
                      <span className="mt-2 line-clamp-2 text-sm">{quienEs(leidas.get(c.id)!)}</span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground"><ChipInsignias lista={insignias.get(c.id)} delPuesto={!!insigniaDelPuesto(insignias.get(c.id), p.vacante(c.vacante_id))} />{evaluacionDe(c) ? <span className="font-bold text-[#5b21b6]">{nota1(evaluacionDe(c)!.media)} de 5</span> : <Estrellas valor={c.puntaje} />}{c.etapa === "entrevista" && c.entrevista_at ? <span className="font-bold text-[#5b21b6]">{cuandoEs(c.entrevista_at, ahora)}</span> : hace(c.created_at, ahora)}</span>
                    </button>
                  </li>
                ))}
                {!col.length && <li className="grid flex-1 place-items-center p-6 text-center text-sm text-muted-foreground">{arrastra ? "Suelta aquí" : "Nadie"}</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
