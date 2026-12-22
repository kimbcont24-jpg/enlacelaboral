import { useState } from "react";
import { BellRing, CheckCircle2, Loader2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { provincias } from "@/lib/data";

/**
 * Última hoja del expediente: «que la próxima te llegue al correo». Usa la alerta por área que ya existe
 * («Recursos Humanos»), así que no hace falta una colección nueva en la base.
 */
export function AlertaGH() {
  const [email, setEmail] = useState("");
  const [provincia, setProvincia] = useState("");
  const [estado, setEstado] = useState<"" | "enviando" | "listo" | "error" | "limite">("");

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEstado("enviando");
    const { data, error } = await supabase.rpc("suscribir_alerta", { p_email: email.trim(), p_area: "Recursos Humanos", p_provincia: provincia || null });
    if (error) return setEstado("error");
    setEstado(data === "limite" ? "limite" : "listo");
  };

  return (
    <div id="alertas" className="gh-alerta scroll-mt-24">
      <div className="min-w-0">
        <h2 className="gh-letra text-[1.35rem] leading-tight">Que la próxima te llegue al correo</h2>
        <p className="mt-1 text-[15px] text-[var(--gh-gris)]">Varias veces por semana te mandamos lo nuevo de Gestión Humana. Gratis y sin cuenta.</p>
      </div>
      {estado === "listo" ? (
        <p role="status" className="flex items-start gap-2.5 font-semibold"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#0f7a43]" aria-hidden="true" /> <span>Listo. Te escribimos cuando salgan vacantes nuevas {provincia ? `en ${provincia}` : "en cualquier parte del país"}. Te das de baja desde el mismo correo.</span></p>
      ) : (
        <form onSubmit={(e) => void enviar(e)} className="gh-alerta-campos">
          <label className="block"><span className="sr-only">Tu correo</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Tu correo" autoComplete="email" className="gh-campo" /></label>
          <label className="block"><span className="sr-only">Provincia</span>
            <select value={provincia} onChange={(e) => setProvincia(e.target.value)} className="gh-campo"><option value="">Todo el país</option>{provincias.map((p) => <option key={p}>{p}</option>)}</select></label>
          <button type="submit" disabled={estado === "enviando"} className="gh-btn gh-btn-tinta">{estado === "enviando" ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <BellRing className="size-4" aria-hidden="true" />} Avísame</button>
          {estado === "error" && <p role="alert" className="col-span-full text-sm font-bold text-[#a1274a]">No pudimos guardar tu alerta. Revisa el correo e inténtalo otra vez.</p>}
          {estado === "limite" && <p role="alert" className="col-span-full text-sm font-bold text-[#a1274a]">Ya tienes 5 alertas con ese correo. Da de baja una desde cualquier correo para crear otra.</p>}
        </form>
      )}
    </div>
  );
}
