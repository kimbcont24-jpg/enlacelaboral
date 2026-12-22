import { useEffect, useRef, useState } from "react";
import { Trash2 } from "lucide-react";

import { btnPrimario, Estrellas } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { autorDe, comentariosDe, type Candidato, type Evento } from "@/lib/panel";
import { useAhora } from "@/lib/reloj";
import { hace } from "@/lib/vacantes";

/**
 * Lo que piensa la empresa de esta persona: calificación y notas con fecha y autor, para que el equipo converse sin pisarse.
 * La columna `nota` guarda siempre la última (es la que se busca, se descarga en Excel y sale en la terna).
 */
export function Notas({ c }: { c: Candidato }) {
  const p = usePanel();
  const ahora = useAhora();
  const [texto, setTexto] = useState("");
  const [guardando, setGuardando] = useState(false);
  const notas = comentariosDe(c);
  /** Nota escrita antes de que existieran las conversaciones. */
  const vieja = c.nota && !notas.some((n) => n.texto === c.nota) ? c.nota : null;

  /** La nota vieja pasa a ser la primera de la conversación: escribir otra no la borra. */
  const enviar = (t: string) => p.actualizar(c, { nota: t, ...(vieja ? { historial: [...c.historial, { t: c.etapa_at ?? c.created_at, tipo: "comentario" as const, texto: vieja }] } : {}) }, { tipo: "comentario", texto: t });
  const guardar = async () => {
    const t = texto.trim();
    if (!t || guardando) return;
    setGuardando(true);
    const ok = await enviar(t);
    setGuardando(false);
    if (ok) setTexto("");
  };
  const borrar = (h: Evento) => {
    const resto = c.historial.filter((x) => x !== h);
    void p.actualizar(c, { historial: resto, nota: comentariosDe({ historial: resto }).at(-1)?.texto ?? vieja });
  };

  // Si escribió algo y pasó a otra persona sin guardar, no se pierde.
  const pendiente = useRef<() => void>(() => undefined);
  pendiente.current = () => { const t = texto.trim(); if (t && !guardando) void enviar(t); };
  useEffect(() => () => pendiente.current(), []);

  const autor = (h: Evento) => h.por ? autorDe(h.por) : (p.yo.dueno ? "Tú" : p.empresa.contacto_nombre?.split(" ")[0] ?? "Cuenta principal");
  return (
    <section aria-label="Notas del equipo">
      <h3 className="text-[15px] font-extrabold">Notas del equipo</h3>
      <div className="-ml-1.5 mt-0.5"><Estrellas valor={c.puntaje} onCambio={(n) => void p.actualizar(c, { puntaje: n })} /></div>
      {(vieja || notas.length > 0) && (
        <ul className="mb-3 mt-2 space-y-2.5">
          {vieja && <li className="rounded-xl bg-[#fff7d6] px-3.5 py-2.5 text-[15px] leading-snug"><p className="whitespace-pre-line break-words">{vieja}</p></li>}
          {notas.map((h) => (
            <li key={h.t} className="group relative rounded-xl bg-[#fff7d6] px-3.5 py-2.5 text-[15px] leading-snug">
              <p className="whitespace-pre-line break-words">{h.texto}</p>
              <p className="mt-1 text-[13px] text-[#6b5a1a]">{autor(h)}, {hace(h.t, ahora)}</p>
              {(!h.por || h.por === p.yo.correo.split("@")[0]) && <button type="button" onClick={() => borrar(h)} aria-label="Borrar esta nota" className="absolute bottom-0.5 right-0.5 grid size-9 place-items-center rounded-full text-[#6b5a1a] opacity-60 hover:bg-[#14213a]/[0.07] hover:opacity-100"><Trash2 className="size-4" /></button>}
            </li>
          ))}
        </ul>
      )}
      <label htmlFor={`nota-${c.id}`} className="sr-only">Escribe una nota</label>
      <textarea id={`nota-${c.id}`} value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void guardar(); } }} rows={2} maxLength={1500} placeholder="Ej.: puede empezar el lunes, pide RD$30,000." className="block max-h-56 min-h-16 w-full resize-none rounded-xl border border-[#14213a]/20 bg-surface px-3.5 py-2.5 text-[15px] outline-none [field-sizing:content] focus:border-[#1d6ff2] focus:ring-2 focus:ring-[#1d6ff2]/20" />
      {texto.trim() ? <button type="button" disabled={guardando} onClick={() => void guardar()} className={`${btnPrimario} mt-2 w-full`}>{guardando ? "Guardando…" : "Guardar nota"}</button> : <p className="mt-1 text-sm text-muted-foreground">Solo la ve tu equipo.</p>}
    </section>
  );
}
