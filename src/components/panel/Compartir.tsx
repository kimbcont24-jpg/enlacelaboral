import { useEffect, useState } from "react";
import { ChevronRight, Copy, Megaphone, MessageCircle, QrCode, Share2 } from "lucide-react";
import { toast } from "sonner";

import { btnLinea, btnWhats, Dialogo } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { abrirCartel, useFlyer } from "@/components/panel/accionesVacante";
import { conCanal, enlaceWhatsApp, SITIO, type Vacante } from "@/lib/vacantes";

const Facebook = () => <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true"><path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.6 1.6-1.6h1.7V4.4c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.2H7.4V14h2.7v8h3.4z" /></svg>;
const LinkedIn = () => <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true"><path d="M6.9 8.6H3.6V20h3.3V8.6zM5.3 3.5a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM20.4 13.5c0-3.1-1.6-5.1-4.2-5.1-1.6 0-2.6.8-3.1 1.7V8.6H9.8V20h3.3v-5.9c0-1.6.6-2.6 1.9-2.6 1.4 0 2 1 2 2.6V20h3.4v-6.5z" /></svg>;

/** Todas las formas de mover una vacante, sin costo: el grupo de WhatsApp, las redes, el local y el enlace suelto. */
export function OpcionesCompartir({ v }: { v: Vacante }) {
  const p = usePanel();
  const flyer = useFlyer();
  const url = `${SITIO}/vacantes/${v.id}`;
  const [nativo, setNativo] = useState(false);
  useEffect(() => { setNativo(typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches); }, []);
  const demo = (que: string) => (e: React.MouseEvent) => { if (p.demo) { e.preventDefault(); toast(`Con tu cuenta, aquí se abre ${que} con tu vacante lista para compartir.`); } };
  const copiar = async () => { try { await navigator.clipboard.writeText(conCanal(url, "empresa", "enlace")); toast.success("Enlace copiado"); } catch { toast.error("No se pudo copiar"); } };
  const fila = "flex min-h-16 w-full items-center gap-4 py-2.5 text-left";
  return (
    <div>
      <a href={enlaceWhatsApp(v)} target="_blank" rel="noopener noreferrer" onClick={demo("WhatsApp")} className={`${btnWhats} min-h-12 w-full`}><MessageCircle className="size-5" aria-hidden="true" /> Enviar por WhatsApp</a>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(conCanal(url, "facebook", "compartir"))}`} target="_blank" rel="noopener noreferrer" onClick={demo("Facebook")} className={btnLinea}><Facebook /> Facebook</a>
        <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(conCanal(url, "linkedin", "compartir"))}`} target="_blank" rel="noopener noreferrer" onClick={demo("LinkedIn")} className={btnLinea}><LinkedIn /> LinkedIn</a>
        <button type="button" onClick={() => void copiar()} className={`${btnLinea} ${nativo ? "" : "col-span-2"}`}><Copy className="size-5" aria-hidden="true" /> Copiar enlace</button>
        {nativo && <button type="button" onClick={() => void navigator.share({ title: v.titulo, text: `${v.titulo}, ${v.provincia}`, url: conCanal(url, "empresa", "compartir") }).catch(() => undefined)} className={btnLinea}><Share2 className="size-5" aria-hidden="true" /> Otra app</button>}
      </div>
      <ul className="mt-4 divide-y divide-border border-t border-border">
        <li><button type="button" onClick={() => abrirCartel(v, p.empresa.nombre)} className={fila}><QrCode className="size-6 shrink-0 text-[#1d6ff2]" aria-hidden="true" /><span className="min-w-0 flex-1"><span className="block font-bold">Cartel con QR para tu local</span><span className="block text-sm text-muted-foreground">Lo imprimes y la gente aplica con su celular.</span></span><ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" /></button></li>
        <li><button type="button" onClick={() => flyer(v)} className={fila}><Megaphone className="size-6 shrink-0 text-[#1d6ff2]" aria-hidden="true" /><span className="min-w-0 flex-1"><span className="block font-bold">Flyer para tu Instagram</span><span className="block text-sm text-muted-foreground">Con tu logo y los datos de la vacante ya puestos.</span></span><ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" /></button></li>
      </ul>
    </div>
  );
}

export const VentanaCompartir = ({ v, onCerrar }: { v: Vacante; onCerrar: () => void }) => (
  <Dialogo titulo="Compartir la vacante" sub={v.titulo} onCerrar={onCerrar} ancho="max-w-md"><OpcionesCompartir v={v} /></Dialogo>
);
