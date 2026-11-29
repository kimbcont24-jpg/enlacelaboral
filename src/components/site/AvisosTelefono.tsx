import { useEffect, useState } from "react";
import { BellRing, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { activarPush, desactivarPush, estadoPush, type EstadoPush } from "@/lib/push";

/** «Avísame en este teléfono»: notificación cuando la empresa decide. Sin correo, sin costo. */
export function AvisosTelefono({ className = "", texto, compacto = false }: { className?: string; texto?: string; compacto?: boolean }) {
  const [estado, setEstado] = useState<EstadoPush | null>(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { void estadoPush().then(setEstado); }, []);
  if (!estado || estado === "no_soporta") return null;

  const activar = async () => {
    setOcupado(true);
    const r = await activarPush();
    setOcupado(false);
    if (r === "activo") { setEstado("activo"); toast.success("Listo: te avisamos en este teléfono cuando haya novedades."); }
    else if (r === "bloqueado") { setEstado("bloqueado"); toast.error("Los avisos están bloqueados. Actívalos en la configuración del navegador para este sitio."); }
    else if (r === "error") toast.error("No se pudo activar. Intenta otra vez.");
  };
  const apagar = async () => { setOcupado(true); await desactivarPush(); setOcupado(false); setEstado("inactivo"); toast.success("Avisos desactivados en este teléfono."); };

  const caja = `rounded-2xl border border-[#1d6ff2]/25 bg-[#1d6ff2]/[0.05] ${compacto ? "px-4 py-3" : "p-4"} text-left ${className}`;
  if (estado === "iphone_instalar") {
    return <div className={caja}><p className="flex items-center gap-2 text-sm font-extrabold"><BellRing className="size-4 text-[#1557c4]" /> Avisos en tu iPhone</p><p className="mt-1 text-sm text-muted-foreground">Toca <b>Compartir</b> → <b>Agregar a pantalla de inicio</b>, abre Enlace desde ahí y activa los avisos.</p></div>;
  }
  if (estado === "activo") {
    return <div className={`${caja} flex flex-wrap items-center gap-3`}><BellRing className="size-5 shrink-0 text-success" /><p className="min-w-0 flex-1 text-sm"><b>Avisos activos en este teléfono.</b> <span className="text-muted-foreground">Te llega una notificación cuando la empresa decida.</span></p><button type="button" disabled={ocupado} onClick={() => void apagar()} className="text-sm font-semibold text-muted-foreground hover:text-foreground">Desactivar</button></div>;
  }
  if (estado === "bloqueado") return <div className={caja}><p className="text-sm text-muted-foreground"><b className="text-foreground">Los avisos están bloqueados</b> en este navegador. Puedes permitirlos en la configuración del sitio (el candado junto a la dirección).</p></div>;
  return (
    <div className={`${caja} flex flex-wrap items-center gap-3`}>
      <BellRing className="size-5 shrink-0 text-[#1557c4]" />
      <p className="min-w-0 flex-1 text-sm"><b>¿Te avisamos en este teléfono?</b> <span className="text-muted-foreground">{texto ?? "Una notificación si la empresa te llama a entrevista o decide. Gratis, sin dar tu correo."}</span></p>
      <button type="button" disabled={ocupado} onClick={() => void activar()} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#1d6ff2] px-4 text-sm font-bold text-white hover:bg-[#155fd4] disabled:opacity-60">{ocupado && <Loader2 className="size-4 animate-spin" />} Activar avisos</button>
    </div>
  );
}
