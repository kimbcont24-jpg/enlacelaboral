import { useEffect, useState } from "react";
import { FileText, Link2, Mail, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { enlaceAplicar, type Vacante } from "@/lib/vacantes";

/** Dice con claridad qué pasa al tocar "Aplicar", según cómo recibe candidatos la empresa. */
export function comoAplicar(job: Vacante): { Icono: typeof Mail; texto: string } {
  const e = enlaceAplicar(job.aplicar);
  if (!e) return { Icono: FileText, texto: "Dejas tu nombre y tu contacto en un formulario corto. Puedes incluir tu CV. No necesitas crear cuenta." };
  if (e.href.startsWith("mailto:")) return { Icono: Mail, texto: "Envías tu CV al correo de la empresa." };
  if (e.href.includes("wa.me")) return { Icono: MessageCircle, texto: "Le escribes a la empresa por WhatsApp. Te abrimos el chat." };
  return { Icono: Link2, texto: "Sigues el enlace de la empresa para aplicar en su propio sitio." };
}

/** Aviso de que ya la cubrieron, con confirmación en dos pasos para evitar toques sin querer. */
export function YaCubierta({ id }: { id: string }) {
  const clave = `enlace-cubierta-${id}`;
  const [hecho, setHecho] = useState(false);
  useEffect(() => { try { setHecho(!!localStorage.getItem(clave)); } catch { /* sin almacenamiento */ } }, [clave]);
  const [enviando, setEnviando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  if (hecho) return <p className="mt-3 text-center text-xs font-semibold text-success">Gracias por avisar. Lo revisamos.</p>;
  const avisar = async () => {
    setEnviando(true);
    const { error } = await supabase.rpc("reportar_vacante", { p_id: id, p_motivo: "Ya no está disponible", p_detalle: "Aviso rápido desde la vacante" });
    setEnviando(false);
    if (error) return void toast.error("No se pudo enviar. Intenta otra vez.");
    try { localStorage.setItem(clave, "1"); } catch { /* sin almacenamiento */ }
    setHecho(true);
  };
  if (confirmando) return (
    <div role="dialog" aria-label="Confirmar aviso" className="mt-3 rounded-xl border bg-muted/40 p-3 text-center">
      <p className="text-sm font-semibold text-foreground">¿Te dijeron que ya la cubrieron?</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <button type="button" disabled={enviando} onClick={() => void avisar()} className="rounded-full bg-[#0b2d5c] px-4 py-1.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-60">{enviando ? "Enviando…" : "Sí, ya la cubrieron"}</button>
        <button type="button" disabled={enviando} onClick={() => setConfirmando(false)} className="rounded-full border bg-background px-4 py-1.5 text-xs font-semibold text-foreground hover:bg-muted">No, me equivoqué</button>
      </div>
    </div>
  );
  return <button type="button" onClick={() => setConfirmando(true)} className="mt-3 w-full text-center text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-60">¿Llamaste y ya la cubrieron? Avísanos</button>;
}
