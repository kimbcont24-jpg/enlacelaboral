import { CheckCircle2, Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";

import type { CierreResultado } from "@/lib/contrataciones";
import type { Vacante } from "@/lib/vacantes";

const OPCIONES: { v: CierreResultado; t: string; d: string }[] = [
  { v: "enlace", t: "Sí, con alguien que llegó por Enlace Laboral", d: "Aplicó aquí o vio la vacante en esta página." },
  { v: "otra_via", t: "Sí, pero la persona llegó por otra vía", d: "Referido, otra página, redes o base propia." },
  { v: "no_cubierta", t: "No, la cierro sin cubrirla", d: "Se canceló, se pospuso o cambió el perfil." },
];

/** Al cerrar una vacante preguntamos si se cubrió el puesto. Así Enlace Laboral sabe qué vacantes terminan en contratación. */
export function CierreVacante({ vacante, yaContratados, onCerrar, onConfirmar }: { vacante: Vacante; yaContratados: number; onCerrar: () => void; onConfirmar: (r: CierreResultado, cuantos: number) => Promise<void> }) {
  const [r, setR] = useState<CierreResultado | null>(yaContratados > 0 ? "enlace" : null);
  const [cuantos, setCuantos] = useState(Math.max(1, yaContratados));
  const [guardando, setGuardando] = useState(false);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onCerrar]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={onCerrar}>
      <div role="dialog" aria-modal="true" aria-label="Cerrar vacante" className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-3xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold">Cerrar «{vacante.titulo}»</h2>
            <p className="mt-1 text-sm text-muted-foreground">Deja de verse y no recibe más aplicaciones. Tus candidatos se quedan en tu panel.</p>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cancelar" className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
        </div>

        <fieldset className="mt-5">
          <legend className="font-extrabold">¿Cubriste el puesto?</legend>
          <div className="mt-2 space-y-2">
            {OPCIONES.map((o) => (
              <button key={o.v} type="button" aria-pressed={r === o.v} onClick={() => setR(o.v)} className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left ${r === o.v ? "border-[#1d6ff2] bg-[#1d6ff2]/[0.06]" : "border-border"}`}>
                <CheckCircle2 className={`mt-0.5 size-5 shrink-0 ${r === o.v ? "text-[#1d6ff2]" : "text-muted-foreground/40"}`} aria-hidden="true" />
                <span><span className="block text-sm font-bold">{o.t}</span><span className="block text-xs text-muted-foreground">{o.d}</span></span>
              </button>
            ))}
          </div>
        </fieldset>

        {r === "enlace" && (
          <label className="mt-4 flex flex-wrap items-center gap-3 text-sm font-semibold">
            ¿A cuántas personas contrataste?
            <input type="number" min={1} max={50} value={cuantos} onChange={(e) => setCuantos(Math.min(50, Math.max(1, Number(e.target.value) || 1)))} className="w-20 rounded-xl border border-input bg-background px-3 py-2 text-center" />
            {yaContratados > 0 && <span className="w-full text-xs font-normal text-muted-foreground">Ya marcaste {yaContratados} como «Contratado» en tus candidatos.</span>}
          </label>
        )}

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onCerrar} className="rounded-xl border border-border px-5 py-3 text-sm font-bold">Cancelar</button>
          <button type="button" disabled={!r || guardando} onClick={() => { if (!r) return; setGuardando(true); void onConfirmar(r, cuantos).finally(() => setGuardando(false)); }} className="btn-aplicar inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm disabled:opacity-50">
            {guardando && <Loader2 className="size-4 animate-spin" />} Cerrar vacante
          </button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Tu respuesta solo la ve el equipo de Enlace Laboral. Nos ayuda a medir cuántas vacantes terminan en una contratación.</p>
      </div>
    </div>
  );
}
