import { useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";

import { MOTIVOS } from "@/lib/panel";

type Datos = { /** «Descartaste a Yokasta» */ titulo: string; /** Qué va a recibir y cuándo. */ detalle?: string; motivo?: string; deshacer: () => void; anotar: (motivo: string) => void };

const ID = "descarte";
/**
 * Descartar le llega a una persona de verdad: el aviso dice qué va a pasar, deja apuntar el porqué y se puede deshacer.
 * Siempre hay uno solo a la vista (no se amontonan) y espera más que los demás.
 */
export const avisarDescarte = (d: Datos) => { const clave = Date.now(); toast.custom(() => <AvisoDescarte key={clave} {...d} cerrar={() => toast.dismiss(ID)} />, { id: ID, duration: 11_000 }); };

function AvisoDescarte({ titulo, detalle, motivo, deshacer, anotar, cerrar }: Datos & { cerrar: () => void }) {
  const [dicho, setDicho] = useState(motivo);
  return (
    <div role="status" className="w-full rounded-2xl sm:w-[26rem] border border-border bg-surface p-4 font-sans text-foreground shadow-[0_24px_50px_-18px_rgb(7_26_51/0.45)]">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-[15px]"><span className="block font-extrabold">{titulo}</span>{detalle && <span className="text-sm text-muted-foreground">{detalle}</span>}</p>
        <button type="button" onClick={() => { cerrar(); deshacer(); }} className="-my-1 min-h-11 shrink-0 rounded-xl bg-[#14213a]/[0.07] px-4 text-[15px] font-bold hover:bg-[#14213a]/[0.12]">Deshacer</button>
      </div>
      {dicho ? <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-success"><Check className="size-4" strokeWidth={3} aria-hidden="true" /> Anotado: {dicho.toLowerCase()}</p> : (
        <div className="mt-2.5 max-sm:hidden">
          <p className="text-sm font-bold">¿Por qué? <span className="font-normal text-muted-foreground">Sale en tu informe. La persona no lo ve.</span></p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">{MOTIVOS.map((m) => <button key={m} type="button" onClick={() => { setDicho(m); anotar(m); }} className="min-h-9 rounded-full border border-[#14213a]/20 px-3 text-sm font-semibold hover:border-[#1d6ff2] hover:text-[#1557c4]">{m}</button>)}</div>
        </div>
      )}
    </div>
  );
}
