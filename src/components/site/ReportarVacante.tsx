import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Flag, ShieldAlert } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";

const MOTIVOS = [
  "Piden dinero para entrar",
  "Parece una estafa o una empresa falsa",
  "Piden datos o documentos que no hacen falta",
  "Información falsa o engañosa",
  "Discriminación",
  "Ya no está disponible",
  "Otro",
] as const;

const AYUDA: Partial<Record<(typeof MOTIVOS)[number], string>> = {
  "Piden dinero para entrar": "Por ejemplo: cobran por la entrevista, el uniforme, un curso, el carnet o los exámenes.",
  "Parece una estafa o una empresa falsa": "Por ejemplo: no dicen el nombre real, solo escriben por WhatsApp o la empresa no existe.",
  "Piden datos o documentos que no hacen falta": "Por ejemplo: foto, copia de la cédula o datos del banco antes de la entrevista.",
  Discriminación: "Por ejemplo: piden edad, sexo, foto, estado civil o «buena presencia».",
};

/** Abre el formulario de reporte desde cualquier botón de la página (enlace a #reportar). */
export function BotonReportar({ className = "" }: { className?: string }) {
  return (
    <a href="#reportar" onClick={() => window.dispatchEvent(new Event("abrir-reporte"))} className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-destructive/40 px-3 py-2 text-sm font-bold text-destructive hover:bg-destructive/5 ${className}`}>
      <Flag className="size-4" aria-hidden="true" /> Reportar o denunciar esta vacante
    </a>
  );
}

/** Formulario para que cualquier persona denuncie una vacante sospechosa o avise que está vencida. Anónimo. */
export function ReportarVacante({ id }: { id: string }) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState<(typeof MOTIVOS)[number]>(MOTIVOS[0]);
  const [detalle, setDetalle] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [hecho, setHecho] = useState(false);
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const abrir = () => { setAbierto(true); setTimeout(() => caja.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 50); };
    if (window.location.hash === "#reportar") abrir();
    window.addEventListener("abrir-reporte", abrir);
    return () => window.removeEventListener("abrir-reporte", abrir);
  }, []);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    const { error } = await supabase.rpc("reportar_vacante", { p_id: id, p_motivo: motivo, p_detalle: detalle || null });
    setEnviando(false);
    if (error) return void toast.error(error.message.includes("demasiados") ? "Ya recibimos muchos reportes de esta vacante. La estamos revisando." : "No pudimos enviar el reporte. Intenta otra vez en un momento.");
    setHecho(true);
  };

  if (hecho)
    return (
      <div id="reportar" className="mt-6 scroll-mt-24 rounded-xl border border-success/40 bg-success/5 p-4 text-sm text-success" role="status">
        <p className="font-bold">Gracias. Revisamos tu reporte.</p>
        <p className="mt-1 text-foreground/80">Si la vacante es engañosa, la quitamos. Si ya te pidieron dinero o te estafaron, mira <Link to="/seguridad" className="font-semibold text-primary underline">qué hacer</Link>.</p>
      </div>
    );

  return (
    <div id="reportar" ref={caja} className="mt-6 scroll-mt-24 border-t border-border pt-4">
      {!abierto ? (
        <button type="button" onClick={() => setAbierto(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-destructive/40 px-3 py-2 text-sm font-bold text-destructive hover:bg-destructive/5"><Flag className="size-4" aria-hidden="true" /> Reportar o denunciar esta vacante</button>
      ) : (
        <form onSubmit={(e) => void enviar(e)} className="space-y-3 rounded-2xl border-2 border-destructive/30 bg-surface p-4">
          <p className="flex items-center gap-2 text-sm font-extrabold"><ShieldAlert className="size-5 text-destructive" aria-hidden="true" /> ¿Qué pasa con esta vacante?</p>
          <select value={motivo} onChange={(e) => setMotivo(e.target.value as (typeof MOTIVOS)[number])} aria-label="Motivo" className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm">
            {MOTIVOS.map((m) => (<option key={m}>{m}</option>))}
          </select>
          {AYUDA[motivo] && <p className="text-xs text-muted-foreground">{AYUDA[motivo]}</p>}
          <textarea value={detalle} onChange={(e) => setDetalle(e.target.value)} maxLength={1000} rows={3} placeholder="Cuéntanos qué pasó (opcional). No escribas tu cédula ni datos del banco." className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm" />
          <p className="text-xs text-muted-foreground">El reporte es anónimo: la empresa no sabe quién lo envió. Lo revisa una persona del equipo de Enlace Laboral.</p>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={enviando} className="rounded-xl bg-destructive px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{enviando ? "Enviando…" : "Enviar reporte"}</button>
            <button type="button" onClick={() => setAbierto(false)} className="rounded-xl border border-border px-4 py-2 text-sm font-semibold">Cancelar</button>
          </div>
        </form>
      )}
    </div>
  );
}
