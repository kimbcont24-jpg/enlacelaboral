import { useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";

/** La empresa que ya trabajó con el proveedor cuenta cómo le fue. Enlace la revisa antes de publicarla. */
export function FormOpinion({ token, proveedor }: { token: string; proveedor: { slug: string; nombre: string } }) {
  const [rec, setRec] = useState<boolean | null>(null);
  const [texto, setTexto] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [estado, setEstado] = useState<"" | "enviando" | "listo">("");
  async function enviar() {
    setEstado("enviando");
    const { data, error } = await supabase.rpc("emprende_opinar" as never, { p_token: token, p_slug: proveedor.slug, p_recomienda: rec, p_comentario: texto, p_mostrar: mostrar } as never);
    if (error || data !== true) { setEstado(""); toast.error("No se guardó. Intenta otra vez."); return; }
    setEstado("listo");
  }
  if (estado === "listo") return <p role="status" className="mt-6 rounded-2xl bg-[#f4f5fb] p-4 font-bold">Gracias. Tu opinión ayuda a otras empresas a decidir.</p>;
  const b = (on: boolean) => `min-h-12 rounded-2xl border px-5 font-bold ${on ? "border-[#2f6bff] bg-[#2f6bff] text-white" : "border-[#e3e6f3]"}`;
  return (
    <div className="mt-6 rounded-3xl border border-[#e3e6f3] p-5">
      <p className="font-display text-xl font-extrabold">¿Recomendarías a {proveedor.nombre}?</p>
      <div className="mt-3 grid grid-cols-2 gap-2"><button type="button" aria-pressed={rec === true} onClick={() => setRec(true)} className={b(rec === true)}>Sí</button><button type="button" aria-pressed={rec === false} onClick={() => setRec(false)} className={b(rec === false)}>No</button></div>
      <label className="mt-4 block text-sm font-bold">Cuéntalo en una frase <span className="font-normal text-[#5b6283]">(opcional)</span><textarea value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={300} className="mt-1 min-h-20 w-full rounded-xl border border-[#e3e6f3] p-3 font-normal outline-none focus:border-[#2f6bff]" /></label>
      <label className="mt-3 flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={mostrar} onChange={(e) => setMostrar(e.target.checked)} /> Pueden mostrar el nombre de mi empresa</label>
      <button type="button" disabled={rec === null || estado === "enviando"} onClick={() => void enviar()} className="mt-4 min-h-12 rounded-2xl bg-[#ffb72b] px-6 font-extrabold disabled:opacity-40">Enviar mi opinión</button>
    </div>
  );
}
