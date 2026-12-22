import { useEffect, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";

import type { Aviso } from "@/lib/cv-ayuda";

/** Última revisión antes de descargar: solo sale si hay algo que dañaría el CV. La persona decide. */
export function AntesDeBajar({ avisos, onArreglar, onSeguir, onCerrar }: { avisos: Aviso[]; onArreglar: (a: Aviso) => void; onSeguir: () => void; onCerrar: () => void }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => { const t = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); }; document.addEventListener("keydown", t); caja.current?.focus(); return () => document.removeEventListener("keydown", t); }, [onCerrar]);
  return (
    <div className="no-print fixed inset-0 z-[75] grid place-items-end bg-[#0a1a33]/60 sm:place-items-center" onClick={onCerrar}>
      <div ref={caja} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Antes de descargar" onClick={(e) => e.stopPropagation()} className="vista-entra relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-surface p-6 outline-none sm:rounded-3xl">
        <button type="button" onClick={onCerrar} aria-label="Cerrar" className="absolute right-3 top-3 grid size-11 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
        <h2 className="pr-10 font-display text-xl font-extrabold tracking-tight">Arregla esto antes de enviarlo</h2>
        <ul className="mt-4 divide-y divide-border border-y border-border">
          {avisos.map((a) => <li key={a.texto} className="flex items-start gap-3 py-3"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" /><span className="min-w-0 flex-1 text-sm leading-snug">{a.texto}</span><button type="button" onClick={() => onArreglar(a)} className="h-9 shrink-0 rounded-lg bg-[#0a2f5c] px-3 text-sm font-bold text-white">Arreglar</button></li>)}
        </ul>
        <button type="button" onClick={onSeguir} className="mt-4 h-12 w-full rounded-xl border border-border text-sm font-bold hover:border-[#1d6ff2]">Descargar así</button>
      </div>
    </div>
  );
}
