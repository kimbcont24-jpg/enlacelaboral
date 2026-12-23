import { useEffect, useMemo, useRef } from "react";
import { Check, Download, ExternalLink, Send, Share2, Sparkles, X } from "lucide-react";
import { toast } from "sonner";

import { contarCV } from "@/lib/cv-uso";
import { PLUS_ACTIVO } from "@/lib/plus-flag";

export type PDFListo = { url: string; archivo: File; carta: boolean; paginas: number };

export function guardarArchivo(url: string, nombre: string) {
  const a = document.createElement("a");
  a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
}

/** Después de descargar: qué hacer con el PDF. */
export function Listo({ pdf, onCerrar, onEnviar, onImprimir }: { pdf: PDFListo; onCerrar: () => void; onEnviar: () => void; onImprimir: () => void }) {
  const caja = useRef<HTMLDivElement>(null);
  const puede = useMemo(() => { try { return !!navigator.canShare?.({ files: [pdf.archivo] }); } catch { return false; } }, [pdf]);
  // Instagram, Facebook y otras apps abren las páginas en un navegador propio que bloquea las descargas.
  const dentroDeApp = useMemo(() => /Instagram|FBAN|FBAV|FB_IAB|LinkedInApp|TikTok|musical_ly|; wv\)/i.test(navigator.userAgent), []);
  useEffect(() => {
    const t = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); };
    document.addEventListener("keydown", t); caja.current?.focus();
    return () => document.removeEventListener("keydown", t);
  }, [onCerrar]);
  const compartir = async () => {
    try { await navigator.share({ files: [pdf.archivo], title: pdf.archivo.name.replace(/\.pdf$/, "") }); contarCV("compartir"); }
    catch (e) { if ((e as Error).name !== "AbortError") toast.error("No se pudo compartir. Usa «Descargar otra vez»."); }
  };
  const boton = "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold";
  return (
    <div className="no-print fixed inset-0 z-[80] grid place-items-end bg-[#0a1a33]/60 sm:place-items-center" onClick={onCerrar}>
      <div ref={caja} tabIndex={-1} role="dialog" aria-modal="true" aria-label={pdf.carta ? "Tu carta está lista" : "Tu CV está listo"} onClick={(e) => e.stopPropagation()} className="vista-entra w-full max-w-md rounded-t-3xl bg-surface p-6 outline-none sm:rounded-3xl">
        <div className="flex items-start gap-4">
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-success text-white"><Check className="size-6" /></span>
          <div className="min-w-0 flex-1"><p className="font-display text-xl font-extrabold tracking-tight">{pdf.carta ? "Tu carta está lista" : "Tu CV está listo"}</p><p className="mt-0.5 break-words text-sm text-muted-foreground">{pdf.archivo.name} · {pdf.paginas === 1 ? "1 página" : `${pdf.paginas} páginas`}</p></div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="-mr-2 -mt-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
        </div>
        {dentroDeApp && <p className="mt-4 rounded-xl bg-[#fff1cc] p-3 text-sm font-semibold text-[#7a4a00]">Estás dentro de otra aplicación. Si no se descargó, toca «Compartir» o abre esta página en Chrome o Safari.</p>}
        <div className="mt-5 grid gap-2.5">
          {puede && <button type="button" onClick={() => void compartir()} className={`${boton} bg-[#0a2f5c] text-white`}><Share2 className="size-4" /> Compartir por WhatsApp o correo</button>}
          {!pdf.carta && <button type="button" onClick={onEnviar} className={`btn-aplicar ${boton}`}><Send className="size-4" /> Buscar vacantes para mi CV</button>}
          {!pdf.carta && PLUS_ACTIVO && <a href="/plus" className={`${boton} bg-[#ece5ff] text-[#3a1a8c] hover:bg-[#e0d5ff]`}><Sparkles className="size-4" /> Que me busquen vacantes con este CV</a>}
          <div className="grid grid-cols-2 gap-2.5">
            <a href={pdf.url} target="_blank" rel="noopener" className={`${boton} border border-border hover:border-[#1d6ff2]`}><ExternalLink className="size-4" /> Abrirlo</a>
            <button type="button" onClick={() => guardarArchivo(pdf.url, pdf.archivo.name)} className={`${boton} border border-border hover:border-[#1d6ff2]`}><Download className="size-4" /> Otra vez</button>
          </div>
          <button type="button" onClick={onImprimir} className="h-10 text-sm font-semibold text-muted-foreground hover:text-foreground">Imprimirlo en papel</button>
        </div>
      </div>
    </div>
  );
}
