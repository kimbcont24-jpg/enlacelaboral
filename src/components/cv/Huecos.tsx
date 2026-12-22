import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, PencilLine, X } from "lucide-react";

import type { CV } from "@/lib/cv";
import { cambiarTexto, contarHuecos, ejemploDe, huecosDe, llenar, sinHueco } from "@/lib/cv-huecos";

/** Resalta lo que va entre [corchetes]; `dato` muestra cómo queda mientras se escribe. */
function Frase({ texto, dato }: { texto: string; dato: string }) {
  let puesto = false;
  return <>{texto.split(/(\[[^\]]+\])/).map((p, i) => {
    if (!p.startsWith("[")) return <span key={i}>{p}</span>;
    const primero = !puesto; puesto = true;
    return <mark key={i} className={`rounded-md px-1.5 py-0.5 font-bold ${primero ? "bg-[#ffd84d] text-[#0a2f5c]" : "bg-[#ffd84d]/40 text-inherit"}`}>{primero && dato.trim() ? dato : p.slice(1, -1)}</mark>;
  })}</>;
}

/** Completa los datos que faltan, uno a la vez. Si la persona no lo sabe, se quita esa parte: nunca se inventa. */
export function Huecos({ cv, setCV, onCerrar }: { cv: CV; setCV: (cv: CV) => void; onCerrar: () => void }) {
  const [total] = useState(() => Math.max(1, contarHuecos(cv)));
  const [dato, setDato] = useState("");
  const caja = useRef<HTMLInputElement>(null);
  const quedan = contarHuecos(cv), h = huecosDe(cv)[0], hechos = Math.min(total, Math.max(0, total - quedan));
  useEffect(() => { const t = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); }; document.addEventListener("keydown", t); return () => document.removeEventListener("keydown", t); }, [onCerrar]);
  useEffect(() => { setDato(""); caja.current?.focus({ preventScroll: true }); }, [h?.clave]);
  const sin = h ? sinHueco(h.texto) : "";
  return (
    <div className="no-print fixed inset-0 z-[75] grid place-items-end sm:place-items-center" role="dialog" aria-modal="true" aria-label="Completa los datos que faltan">
      <button type="button" tabIndex={-1} aria-label="Cerrar" onClick={onCerrar} className="absolute inset-0 bg-[#0a1a33]/60" />
      <div className="vista-entra relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface p-6 shadow-2xl sm:rounded-3xl sm:p-7">
        <button type="button" onClick={onCerrar} aria-label="Cerrar" className="absolute right-3 top-3 grid size-11 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
        {h ? (
          <form onSubmit={(e) => { e.preventDefault(); if (dato.trim()) setCV(cambiarTexto(cv, h, llenar(h.texto, dato))); }}>
            <h2 className="pr-10 font-display text-xl font-extrabold tracking-tight">Ponle tus datos reales</h2>
            <div className="mt-3 flex items-center gap-3"><div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className="h-full rounded-full bg-[#1d6ff2] transition-[width] duration-500" style={{ width: `${(hechos / total) * 100}%` }} /></div><span className="text-sm font-bold tabular-nums text-muted-foreground" aria-live="polite">{quedan === 1 ? "Queda 1" : `Quedan ${quedan}`}</span></div>
            <p className="mt-5 text-sm font-bold text-[#1557c4]">{h.donde}</p>
            <p className="mt-1.5 text-[17px] leading-relaxed"><Frase texto={h.texto} dato={dato} /></p>
            <label className="mt-5 block"><span className="mb-1.5 block text-sm font-bold first-letter:uppercase">{h.etiqueta.toLowerCase() === "x" ? "número" : h.etiqueta}</span>
              <input ref={caja} value={dato} onChange={(e) => setDato(e.target.value)} placeholder={ejemploDe(h.etiqueta)} className="h-12 w-full rounded-xl border border-border bg-background px-4 text-base outline-none focus:border-[#1d6ff2] focus:ring-2 focus:ring-[#1d6ff2]/15" /></label>
            <p className="mt-2 text-[13px] text-muted-foreground">Un aproximado que puedas explicar en la entrevista está bien.</p>
            <button type="submit" disabled={!dato.trim()} className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#0a2f5c] text-[15px] font-extrabold text-white disabled:opacity-40">Poner este dato <ArrowRight className="size-4" /></button>
            <button type="button" onClick={() => setCV(cambiarTexto(cv, h, sin))} className="mt-3 w-full rounded-xl border border-border p-3 text-left hover:border-[#1d6ff2]"><span className="block text-sm font-bold">No tengo ese dato</span><span className="mt-0.5 block text-[13px] text-muted-foreground">{sin ? <>Quedaría así: «{sin.length > 150 ? `${sin.slice(0, 150)}…` : sin}»</> : h.exp === undefined ? "Se vacía el perfil para que lo escribas de nuevo." : "Se quita este logro del CV."}</span></button>
          </form>
        ) : (
          <div className="py-3 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-success text-white"><Check className="size-7" /></span>
            <h2 className="mt-4 font-display text-xl font-extrabold tracking-tight">Tu CV ya no tiene datos pendientes</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">Todo lo que dice es tuyo y lo puedes explicar en una entrevista.</p>
            <button type="button" onClick={onCerrar} className="mt-5 h-12 w-full rounded-xl bg-[#0a2f5c] text-[15px] font-extrabold text-white">Ver cómo quedó</button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Aviso amarillo del estudio: se ve mientras quede algún corchete. */
export function AvisoHuecos({ n, onAbrir, className = "" }: { n: number; onAbrir: () => void; className?: string }) {
  if (!n) return null;
  return (
    <button type="button" onClick={onAbrir} className={`no-print group flex w-full items-center gap-3 rounded-2xl bg-[#ffd84d] p-3.5 text-left text-[#0a2f5c] sm:px-5 ${className}`}>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#0a2f5c] text-[#ffd84d]"><PencilLine className="size-5" /></span>
      <span className="min-w-0 flex-1"><span className="block font-extrabold leading-tight">{n === 1 ? "Falta 1 dato tuyo en el CV" : `Faltan ${n} datos tuyos en el CV`}</span><span className="block text-[13px] font-medium">Todavía sale el ejemplo entre [corchetes]. Complétalo antes de enviarlo.</span></span>
      <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-extrabold">Completar <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
    </button>
  );
}
