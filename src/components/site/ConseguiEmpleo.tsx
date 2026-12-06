import { Link } from "@tanstack/react-router";
import { Loader2, PartyPopper, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { reportarContratacion, type Momento, type PorEnlace } from "@/lib/contrataciones";

const campo = "mt-1 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary";
const rotulo = "text-sm font-semibold";

export type VacanteConseguida = { id: string; titulo: string; empresa: string; aplicoAt?: string };

/**
 * «Conseguí empleo»: la persona nos cuenta que la contrataron. Con vacante conocida es un solo toque;
 * sin vacante pregunta puesto, empresa y si la vio en Enlace Laboral. El nombre y el contacto son opcionales
 * y solo se piden si acepta que contemos su historia.
 */
export function FormConseguiEmpleo({ vacante, momento, onListo, compacto }: { vacante?: VacanteConseguida; momento: Momento; onListo?: () => void; compacto?: boolean }) {
  const [puesto, setPuesto] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [por, setPor] = useState<PorEnlace>("si");
  const [permiso, setPermiso] = useState(false);
  const [nombre, setNombre] = useState("");
  const [contacto, setContacto] = useState("");
  const [comentario, setComentario] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vacante && !puesto.trim() && !empresa.trim()) return void toast.error("Escribe el puesto o la empresa donde te contrataron.");
    if (permiso && !nombre.trim()) return void toast.error("Escribe tu primer nombre para contar tu historia.");
    setEnviando(true);
    const ok = await reportarContratacion({ momento, vacanteId: vacante?.id, puesto, empresa, porEnlace: vacante ? "si" : por, aplicoAt: vacante?.aplicoAt, permiso, nombre, contacto, comentario });
    setEnviando(false);
    if (!ok) return void toast.error("No se pudo guardar. Intenta otra vez en un momento.");
    setListo(true);
    onListo?.();
  };

  if (listo) {
    return (
      <div className="rounded-2xl bg-success/[0.08] p-5 text-center">
        <PartyPopper className="mx-auto size-8 text-success" aria-hidden="true" />
        <p className="mt-2 text-lg font-extrabold text-success">¡Felicidades por tu nuevo empleo!</p>
        <p className="mx-auto mt-1 max-w-md text-sm text-foreground">Gracias por contarnos. Saberlo nos ayuda a traer más vacantes de las empresas que sí contratan.</p>
        <p className="mx-auto mt-3 max-w-md text-sm text-muted-foreground">Antes de empezar, confirma tu salario, tu horario y que te inscriban en la TSS. <Link to="/herramientas/salario-neto" className="font-bold text-[#1557c4] underline">Calcula cuánto te llega</Link>.</p>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void enviar(e)} className="space-y-4">
      {vacante ? (
        <p className="rounded-xl bg-background px-3 py-2.5 text-sm"><b>{vacante.titulo}</b><span className="text-muted-foreground"> · {vacante.empresa}</span></p>
      ) : (
        <>
          <div className={compacto ? "space-y-4" : "grid gap-4 sm:grid-cols-2"}>
            <label className="block"><span className={rotulo}>¿En qué puesto?</span><input value={puesto} onChange={(e) => setPuesto(e.target.value)} maxLength={160} placeholder="Ej.: Auxiliar de almacén" className={campo} /></label>
            <label className="block"><span className={rotulo}>¿En qué empresa?</span><input value={empresa} onChange={(e) => setEmpresa(e.target.value)} maxLength={160} placeholder="Nombre de la empresa" className={campo} /></label>
          </div>
          <fieldset>
            <legend className={rotulo}>¿Viste esa vacante en Enlace Laboral?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {([["si", "Sí, aquí la vi"], ["no", "No, fue por otro lado"], ["nose", "No estoy seguro(a)"]] as const).map(([v, t]) => (
                <button key={v} type="button" aria-pressed={por === v} onClick={() => setPor(v)} className={`rounded-full border px-3.5 py-2 text-sm font-semibold ${por === v ? "border-[#0a2f5c] bg-[#0a2f5c] text-white" : "border-border bg-surface"}`}>{t}</button>
              ))}
            </div>
          </fieldset>
        </>
      )}

      <label className="block"><span className={rotulo}>¿Qué te ayudó a lograrlo? <span className="font-normal text-muted-foreground">(opcional)</span></span>
        <textarea value={comentario} onChange={(e) => setComentario(e.target.value)} rows={2} maxLength={600} placeholder="Ej.: apliqué el mismo día, llevé mi CV impreso…" className={`${campo} resize-y`} />
      </label>

      <label className="flex items-start gap-2.5 rounded-xl bg-background p-3 text-sm">
        <input type="checkbox" checked={permiso} onChange={(e) => setPermiso(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]" />
        <span><b>Pueden contar mi historia</b> para animar a otras personas. Autorizo a Enlace Laboral a guardar mi nombre y mi contacto, a escribirme y a publicar solo mi primer nombre. <Link to="/privacidad" target="_blank" className="font-semibold text-primary underline">Política de privacidad</Link>.</span>
      </label>
      {permiso && (
        <div className={compacto ? "space-y-4" : "grid gap-4 sm:grid-cols-2"}>
          <label className="block"><span className={rotulo}>Tu primer nombre</span><input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={80} autoComplete="given-name" className={campo} /></label>
          <label className="block"><span className={rotulo}>WhatsApp o correo <span className="font-normal text-muted-foreground">(opcional)</span></span><input value={contacto} onChange={(e) => setContacto(e.target.value)} maxLength={120} className={campo} /></label>
        </div>
      )}
      {!permiso && <p className="text-xs text-muted-foreground">Sin marcar la casilla, tu respuesta es anónima: no guardamos tu nombre ni tu contacto.</p>}

      <button type="submit" disabled={enviando} className="btn-aplicar inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base sm:w-auto sm:px-8">
        {enviando && <Loader2 className="size-4 animate-spin" />} Contar que conseguí empleo
      </button>
    </form>
  );
}

/** El mismo formulario dentro de una ventana, para usarlo desde «Mis aplicaciones». */
export function ConseguiEmpleoDialog({ vacante, momento, onCerrar, onListo }: { vacante?: VacanteConseguida; momento: Momento; onCerrar: () => void; onListo?: () => void }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onCerrar]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={onCerrar}>
      <div role="dialog" aria-modal="true" aria-label="Conseguí empleo" className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:rounded-3xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div><h2 className="text-xl font-extrabold">¡Qué buena noticia!</h2><p className="mt-0.5 text-sm text-muted-foreground">Cuéntanos y lo celebramos contigo. Toma 10 segundos.</p></div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
        </div>
        <FormConseguiEmpleo vacante={vacante} momento={momento} onListo={onListo} compacto />
      </div>
    </div>
  );
}
