import { useState } from "react";
import { Check, Loader2 } from "lucide-react";

import { btnLinea, btnPrimario, campoPanel, Dialogo } from "@/components/panel/comun";
import type { CierreResultado } from "@/lib/contrataciones";
import type { Vacante } from "@/lib/vacantes";

const OPCIONES: { v: CierreResultado; t: string; d: string }[] = [
  { v: "enlace", t: "Sí, con alguien que llegó por Enlace Laboral", d: "Aplicó aquí o vio la vacante en esta página." },
  { v: "otra_via", t: "Sí, pero la persona llegó por otra vía", d: "Referido, otra página, redes o base propia." },
  { v: "no_cubierta", t: "No, la cierro sin cubrirla", d: "Se canceló, se pospuso o cambió el perfil." },
];

/** Al cerrar una vacante preguntamos si se cubrió el puesto. Así Enlace Laboral sabe qué vacantes terminan en contratación. */
export function CierreVacante({ vacante, yaContratados, esperan, conCorreo, onCerrar, onConfirmar }: { vacante: Vacante; yaContratados: number; /** Personas sin decisión final en esta vacante, y a cuántas se les puede avisar por correo. */ esperan: number; conCorreo: number; onCerrar: () => void; onConfirmar: (r: CierreResultado, cuantos: number, avisar: boolean) => Promise<void> }) {
  const [r, setR] = useState<CierreResultado | null>(yaContratados > 0 ? "enlace" : null);
  const [cuantos, setCuantos] = useState(Math.max(1, yaContratados));
  const [avisar, setAvisar] = useState(true);
  const [guardando, setGuardando] = useState(false);
  // El correo dice que la empresa siguió con otros perfiles: solo es verdad si el puesto se cubrió.
  const puedeAvisar = esperan > 0 && (r === "enlace" || r === "otra_via");

  return (
    <Dialogo titulo={`Cerrar «${vacante.titulo}»`} sub="Deja de verse y no recibe más aplicaciones. Tus candidatos se quedan en tu panel." onCerrar={onCerrar}>
      <fieldset className="mt-1">
        <legend className="mb-2 font-extrabold">¿Cubriste el puesto?</legend>
        <div className="space-y-2" role="radiogroup" aria-label="¿Cubriste el puesto?">
          {OPCIONES.map((o) => {
            const si = r === o.v;
            return (
              <button key={o.v} type="button" role="radio" aria-checked={si} onClick={() => setR(o.v)} className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${si ? "border-[#1d6ff2] bg-[#1d6ff2]/[0.07]" : "border-[#14213a]/20 hover:border-[#1d6ff2]"}`}>
                <span aria-hidden="true" className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${si ? "border-[#1d6ff2] bg-[#1d6ff2] text-white" : "border-[#14213a]/30"}`}>{si && <Check className="size-3.5" strokeWidth={3.5} />}</span>
                <span><span className="block text-[15px] font-bold">{o.t}</span><span className="block text-sm text-muted-foreground">{o.d}</span></span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {r === "enlace" && (
        <label className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] font-bold">
          ¿A cuántas personas contrataste?
          <input type="number" inputMode="numeric" min={1} max={50} value={cuantos} onChange={(e) => setCuantos(Math.min(50, Math.max(1, Number(e.target.value) || 1)))} className={`${campoPanel} !w-20 text-center`} />
          {yaContratados > 0 && <span className="w-full text-sm font-normal text-muted-foreground">En tus candidatos marcaste {yaContratados === 1 ? "a 1 persona" : `a ${yaContratados} personas`} como contratada{yaContratados === 1 ? "" : "s"}.</span>}
        </label>
      )}

      {puedeAvisar && (
        <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl bg-background p-4 text-[15px]">
          <input type="checkbox" checked={avisar} onChange={(e) => setAvisar(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#1d6ff2]" />
          <span><span className="block font-bold">Responderle{esperan === 1 ? " a la persona que espera" : ` a las ${esperan} personas que esperan`}</span><span className="text-sm text-muted-foreground">{esperan === 1 ? "Pasa" : "Pasan"} a «Descartados». {conCorreo === 0 ? `${esperan === 1 ? "No dejó" : "Ninguna dejó"} su correo: puedes escribirle por WhatsApp desde su ficha.` : conCorreo === esperan ? `En 4 horas ${esperan === 1 ? "le" : "les"} llega un correo amable.` : `En 4 horas le llega un correo amable a ${conCorreo === 1 ? "la que dejó" : `las ${conCorreo} que dejaron`} su correo.`}</span></span>
        </label>
      )}

      <div className="mt-6 flex gap-2">
        <button type="button" onClick={onCerrar} className={`${btnLinea} min-h-12`}>Cancelar</button>
        <button type="button" disabled={!r || guardando} onClick={() => { if (!r) return; setGuardando(true); void onConfirmar(r, cuantos, puedeAvisar && avisar).finally(() => setGuardando(false)); }} className={`${btnPrimario} min-h-12 flex-1`}>{guardando && <Loader2 className="size-5 animate-spin" />} Cerrar la vacante</button>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Tu respuesta solo la ve el equipo de Enlace Laboral. Nos ayuda a medir cuántas vacantes terminan en una contratación.</p>
    </Dialogo>
  );
}
