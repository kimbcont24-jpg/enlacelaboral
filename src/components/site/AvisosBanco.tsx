import { BellRing, Loader2, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { activarPushBanco, bancoTienePush } from "@/lib/push";

/**
 * «Avísame al celular» para quien está en el Banco de Talento (13 dic 2026).
 * Con esto, cuando una empresa pide su perfil, la oportunidad le llega al instante y responde con un toque.
 */
export function AvisosBanco({ token, compacto }: { token: string; compacto?: boolean }) {
  const [activo, setActivo] = useState<boolean | null>(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { void bancoTienePush(token).then(setActivo); }, [token]);
  const activar = async () => {
    setOcupado(true);
    const r = await activarPushBanco(token);
    setOcupado(false);
    if (r === "activo") { setActivo(true); toast.success("Listo: te avisaremos en este teléfono cuando una empresa te quiera."); }
    else if (r === "iphone_instalar") toast.info("En iPhone: abre esta página en Safari, toca Compartir › «Agregar a inicio» y activa los avisos desde ahí.");
    else if (r === "bloqueado") toast.error("Los avisos están bloqueados en este navegador. Actívalos en la configuración del sitio.");
    else if (r === "no_soporta") toast.error("Este navegador no recibe avisos. Prueba con Chrome.");
    else toast.error("No se pudo activar. Intenta de nuevo.");
  };
  if (activo === null) return null;
  if (activo) return <p className="flex items-center gap-2 rounded-2xl bg-success/10 p-3 text-sm font-semibold text-success"><BellRing className="size-4" /> Te avisamos en este teléfono cuando una empresa te quiera.</p>;
  return (
    <div className={`rounded-2xl border-2 border-[#1d6ff2] bg-[#f0f6ff] p-4 text-left dark:bg-[#0c2347] ${compacto ? "" : "mt-4"}`}>
      <p className="flex items-center gap-2 font-extrabold text-[#1557c4]"><Smartphone className="size-5" /> Entérate primero</p>
      <p className="mt-1 text-sm text-muted-foreground">Activa los avisos y, cuando una empresa pida un perfil como el tuyo, te llega al instante. Quien responde primero tiene más chance.</p>
      <button type="button" disabled={ocupado} onClick={() => void activar()} className="btn-aplicar mt-3 inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm">
        {ocupado ? <Loader2 className="size-4 animate-spin" /> : <BellRing className="size-4" />} Avísame en este teléfono
      </button>
    </div>
  );
}
