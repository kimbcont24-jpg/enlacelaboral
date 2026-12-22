import { useEffect, useState, type ReactNode } from "react";
import { AlertTriangle, Check, Eye, RotateCcw, X } from "lucide-react";

import { lineasLogros, type CV } from "@/lib/cv";

const SEGUNDOS = 7;

/** Lo que debería quedar claro en un primer vistazo, sacado del propio CV. */
export function loQueSeVe(cv: CV): { p: string; r: string | null; paso: string; falta: string }[] {
  const e = cv.experiencia.find((x) => x.puesto.trim());
  const logros = e ? lineasLogros(e.logros) : [];
  const conNumero = logros.find((l) => /\d/.test(l) && !/\[/.test(l));
  const contacto = [cv.telefono.trim(), cv.correo.trim()].filter(Boolean)[0];
  return [
    { p: "¿Qué trabajo busca?", r: cv.puesto.trim() || null, paso: "datos", falta: "No dice qué puesto buscas." },
    { p: "¿Qué ha hecho últimamente?", r: e ? [e.puesto.trim(), e.empresa.trim()].filter(Boolean).join(" en ") : null, paso: "experiencia", falta: "No aparece ningún trabajo, pasantía ni voluntariado." },
    { p: "¿Desde cuándo?", r: e?.desde.trim() ? `${e.desde.trim()} – ${e.hasta.trim() || "actualidad"}` : null, paso: "experiencia", falta: "Tu experiencia más reciente no tiene fechas." },
    { p: "¿Qué logró ahí?", r: conNumero ?? null, paso: "experiencia", falta: logros.length ? "En tu trabajo más reciente no hay un logro con número." : "No cuentas qué lograste en tu trabajo más reciente." },
    { p: "¿Cómo se le llama?", r: contacto ?? null, paso: "datos", falta: "No hay teléfono ni correo." },
  ];
}

/** Ejercicio: el CV se ve unos segundos y se esconde; luego se muestra qué alcanzó a quedar claro. */
export function PrimeraMirada({ cv, errores, onIr, onCerrar, children }: { cv: CV; /** Lo que el revisor marca en rojo. */ errores: string[]; onIr: (paso: string) => void; onCerrar: () => void; children: ReactNode }) {
  const [fase, setFase] = useState<"inicio" | "mirando" | "resultado">("inicio");
  const [quedan, setQuedan] = useState(SEGUNDOS);
  useEffect(() => { const t = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); }; document.addEventListener("keydown", t); return () => document.removeEventListener("keydown", t); }, [onCerrar]);
  useEffect(() => {
    if (fase !== "mirando") return;
    if (quedan <= 0) { setFase("resultado"); return; }
    const t = window.setTimeout(() => setQuedan((q) => q - 1), 1000);
    return () => window.clearTimeout(t);
  }, [fase, quedan]);
  const empezar = () => { setQuedan(SEGUNDOS); setFase("mirando"); };
  const datos = loQueSeVe(cv), claros = datos.filter((d) => d.r).length;
  return (
    <div className="no-print fixed inset-0 z-[75] overflow-y-auto bg-[#0a1a33]/90 p-4 sm:p-8" role="dialog" aria-modal="true" aria-label="Prueba de la primera mirada">
      <div className={`mx-auto ${fase === "mirando" ? "max-w-[760px]" : "grid min-h-full max-w-lg place-items-center"}`}>
        {fase === "mirando" ? (
          <>
            <div className="sticky top-0 z-10 mb-3 flex items-center gap-3 rounded-2xl bg-[#0a2f5c] p-3 text-white">
              <span className="font-display text-2xl font-extrabold tabular-nums text-[#ffd84d]" role="timer">{quedan}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15" aria-hidden="true"><div className="h-full rounded-full bg-[#ffd84d] transition-[width] duration-1000 ease-linear" style={{ width: `${((quedan - 1) / SEGUNDOS) * 100}%` }} /></div>
              <button type="button" onClick={() => setFase("resultado")} className="h-9 rounded-lg bg-white/10 px-3 text-sm font-bold hover:bg-white/20">Ya lo vi</button>
            </div>
            {children}
          </>
        ) : (
          <div className="vista-entra relative w-full rounded-3xl bg-surface p-6 sm:p-8">
            <button type="button" onClick={onCerrar} aria-label="Cerrar" className="absolute right-3 top-3 grid size-11 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
            {fase === "inicio" ? (
              <>
                <span className="grid size-14 place-items-center rounded-2xl bg-[#0a2f5c] text-[#ffd84d]"><Eye className="size-7" /></span>
                <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight">Mira tu CV como si no te conocieras</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">Te lo mostramos {SEGUNDOS} segundos y lo escondemos. Fíjate en qué recuerdas: eso es lo que le queda a quien revisa muchos seguidos.</p>
                <button type="button" onClick={empezar} className="mt-6 h-12 w-full rounded-xl bg-[#0a2f5c] text-[15px] font-extrabold text-white">Empezar</button>
              </>
            ) : (
              <>
                <h2 className="pr-10 font-display text-2xl font-extrabold tracking-tight">{claros === datos.length ? (errores.length ? "Se entiende, pero algo daña la impresión" : "Tu CV se entiende a la primera") : `Quedan claras ${claros} de ${datos.length} preguntas`}</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">Compara con lo que recuerdas. Si algo está escrito y no lo recordaste, súbelo o acórtalo.</p>
                <ul className="mt-5 divide-y divide-border border-y border-border">
                  {datos.map((d) => (
                    <li key={d.p} className="flex items-start gap-3 py-3">
                      <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-white ${d.r ? "bg-success" : "bg-[#b45309]"}`}>{d.r ? <Check className="size-3" /> : <X className="size-3" />}</span>
                      <span className="min-w-0 flex-1"><span className="block text-sm text-muted-foreground">{d.p}</span><span className="block break-words text-[15px] font-bold leading-snug">{d.r ?? d.falta}</span></span>
                      {!d.r && <button type="button" onClick={() => onIr(d.paso)} className="h-9 shrink-0 rounded-lg bg-secondary px-3 text-sm font-bold text-primary">Arreglar</button>}
                    </li>
                  ))}
                </ul>
                {errores.map((t) => <p key={t} className="mt-3 flex items-start gap-2 text-sm font-semibold text-destructive"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{t}</p>)}
                <div className="mt-5 grid grid-cols-2 gap-2.5"><button type="button" onClick={empezar} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border text-sm font-bold"><RotateCcw className="size-4" /> Otra vez</button><button type="button" onClick={onCerrar} className="h-12 rounded-xl bg-[#0a2f5c] text-sm font-extrabold text-white">Volver a mi CV</button></div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
