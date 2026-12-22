import { useState, type ComponentType } from "react";
import { BellRing, CheckCircle2, Loader2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { provincias } from "@/lib/data";

/**
 * Llamado a activar alertas de un sector (Enlace Turismo, Enlace Industria y las que vengan).
 * Usa la misma suscripción de alertas del sitio con su «colección» (turismo, industria…): varias veces por semana
 * llega un resumen con las vacantes nuevas del sector. Gratis y sin cuenta.
 */
export function AlertaSector({ coleccion, nombre, frase, Simbolo, fondo = "#ffd84d" }: {
  coleccion: "turismo" | "industria" | "sin-experiencia" | "salud" | "mandos-medios" | "directivos" | "bilingues" | "tech" | "remoto";
  /** Color del bloque (amarillo por defecto; lima en Primer Empleo). */
  fondo?: string;
  nombre: string;
  frase: string;
  Simbolo: ComponentType<{ className?: string }>;
}) {
  const [email, setEmail] = useState("");
  const [provincia, setProvincia] = useState("");
  const [estado, setEstado] = useState<"" | "enviando" | "listo" | "error" | "limite">("");

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEstado("enviando");
    const { data, error } = await supabase.rpc("suscribir_alerta", { p_email: email.trim(), p_area: null, p_provincia: provincia || null, p_coleccion: coleccion });
    if (error) return setEstado("error");
    setEstado(data === "limite" ? "limite" : "listo");
  };

  const campo = "h-12 w-full min-w-0 rounded-xl border-0 bg-white px-4 text-base text-[#0a2f5c] shadow-sm outline-none ring-1 ring-[#0a2f5c]/15 focus-visible:ring-2 focus-visible:ring-[#0a2f5c]";

  return (
    <section id="alertas" aria-labelledby={`alerta-${coleccion}-t`} style={{ backgroundColor: fondo }} className="fx-reveal relative scroll-mt-24 overflow-hidden rounded-[40px] px-5 py-10 text-[#0a2f5c] sm:px-8 md:px-12 md:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 size-72 rounded-full bg-white/35 blur-2xl" />
      <div aria-hidden="true" className={`pointer-events-none absolute -bottom-24 left-1/3 size-72 rounded-full blur-3xl ${coleccion === "remoto" ? "bg-white/40" : "bg-[#ff9f43]/30"}`} />
      <div className="relative grid items-center gap-8 lg:grid-cols-[auto_minmax(0,1fr)]">
        <div aria-hidden="true" className="relative mx-auto grid size-32 place-items-center md:size-40">
          <Simbolo className="absolute inset-0 size-full drop-shadow-[0_18px_30px_rgba(10,47,92,.35)]" />
          <span className="alerta-campana absolute -right-1 -top-1 grid size-14 place-items-center rounded-full bg-[#0a2f5c] shadow-lg md:size-16" style={{ boxShadow: `0 0 0 4px ${fondo}`, color: fondo }}><BellRing className="size-7" /></span>
        </div>
        <div className="min-w-0">
          <p className="text-sm font-extrabold uppercase tracking-widest">Alertas de {nombre}</p>
          <h2 id={`alerta-${coleccion}-t`} className="mt-2 text-balance text-3xl font-extrabold tracking-tight md:text-4xl">Que los empleos te lleguen solos</h2>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-[#0a2f5c]/85">{frase} Varias veces por semana te llega un resumen con lo nuevo del sector. Gratis y sin cuenta.</p>

          {estado === "listo" ? (
            <div className="mt-6 flex items-start gap-3 rounded-2xl bg-white/80 p-5" role="status">
              <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-[#0f7a43]" aria-hidden="true" />
              <div>
                <p className="font-extrabold">¡Listo! Tus alertas de {nombre} están activas.</p>
                <p className="mt-1 text-sm text-[#3b4a63]">Te avisaremos por correo cuando salgan vacantes nuevas{provincia ? ` en ${provincia}` : " en todo el país"}. Puedes darte de baja desde cualquier correo.</p>
                <button type="button" onClick={() => { setEstado(""); setEmail(""); }} className="mt-2 text-sm font-bold underline underline-offset-4">Activar otra alerta</button>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void enviar(e)} className="mt-6 grid gap-3 md:grid-cols-[1.5fr_1fr_auto]">
              <label className="block">
                <span className="sr-only">Tu correo</span>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Tu correo electrónico" autoComplete="email" className={campo} />
              </label>
              <label className="block">
                <span className="sr-only">Provincia</span>
                <select value={provincia} onChange={(e) => setProvincia(e.target.value)} className={campo}>
                  <option value="">Todo el país</option>
                  {provincias.map((p) => <option key={p}>{p}</option>)}
                </select>
              </label>
              <button type="submit" disabled={estado === "enviando"} className="fx-btn inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#0a2f5c] px-6 font-extrabold text-white shadow-[0_12px_24px_-12px_rgba(10,47,92,.9)] disabled:opacity-70">
                {estado === "enviando" ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <BellRing className="size-4" aria-hidden="true" />}
                Activar alertas
              </button>
              {estado === "error" && <p className="text-sm font-bold text-[#a1274a] md:col-span-3" role="alert">No pudimos activarla. Revisa tu correo e inténtalo otra vez.</p>}
              {estado === "limite" && <p className="text-sm font-bold text-[#a1274a] md:col-span-3" role="alert">Ya tienes 5 alertas activas con ese correo. Da de baja una desde cualquier correo para crear otra.</p>}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
