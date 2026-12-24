import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Copy, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { campo, rotulo } from "@/components/admin/comun";
import { fraseDeHoy, type Frase } from "@/lib/frases-compartir";
import type { Canal } from "@/lib/grupos-enlace";

const boton = "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold";

/** Las frases listas de una pieza: se elige una, se copia con su enlace o se abre en WhatsApp. Lo escrito a mano se respeta. */
export function Mensaje({ id, frases, canal, enlace, children }: { id: string; frases: ((c: Canal, enlace: string) => Frase[]) | null; canal: Canal; enlace: string; children?: ReactNode }) {
  const lista = frases?.(canal, enlace) ?? [];
  const [elegida, setElegida] = useState("");
  const [escrito, setEscrito] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<"" | "todo" | "enlace">("");
  // Si cambia el canal o el modelo, el mensaje escrito a mano se queda, con el enlace nuevo.
  const previo = useRef(enlace);
  useEffect(() => { const viejo = previo.current; previo.current = enlace; if (viejo !== enlace) setEscrito((t) => t?.replace(viejo, enlace) ?? null); }, [enlace]);
  const actual = lista.find((f) => f.id === elegida) ?? (lista.length ? fraseDeHoy(lista, id) : null);
  const texto = escrito ?? actual?.texto ?? "";
  const copiar = async (que: "todo" | "enlace") => {
    try { await navigator.clipboard.writeText(que === "todo" ? texto : enlace); setCopiado(que); setTimeout(() => setCopiado(""), 2500); } catch { toast.error("No se pudo copiar. Selecciona el texto y cópialo a mano."); }
  };
  return (
    <>
      {actual && (
        <>
          <p className={`${rotulo} mt-5`}>Elige la frase</p>
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Elige la frase">
            {lista.map((f) => { const on = f.id === actual.id; return <button key={f.id} type="button" aria-pressed={on} onClick={() => { setElegida(f.id); setEscrito(null); }} className={`min-h-9 rounded-full border px-3 text-sm font-semibold ${on ? "border-primary bg-primary text-white" : "border-border hover:border-primary"}`}>{f.nombre}</button>; })}
          </div>
          <label className="mt-4 block"><span className={rotulo}>Mensaje listo (puedes cambiarlo)</span><textarea rows={Math.min(16, texto.split("\n").length + 3)} value={texto} onChange={(e) => setEscrito(e.target.value)} className={campo} /></label>
        </>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {actual && <>
          <button type="button" onClick={() => void copiar("todo")} className={`${boton} bg-primary text-white`}>{copiado === "todo" ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}{copiado === "todo" ? "Copiado" : "Copiar mensaje"}</button>
          {(canal === "wa" || canal === "es" || canal === "gr") && <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer" className={`${boton} border border-border hover:border-primary`}><MessageCircle className="size-4" aria-hidden="true" /> Enviar por WhatsApp</a>}
          <button type="button" onClick={() => void copiar("enlace")} className={`${boton} border border-border hover:border-primary`}>{copiado === "enlace" ? "Copiado" : "Solo el enlace"}</button>
        </>}
        {children}
      </div>
    </>
  );
}
