import { useEffect, useRef, useState } from "react";
import { ArrowRight, X } from "lucide-react";

import type { CV } from "@/lib/cv";
import { cvAlcanza, irAPlus, VOLVER_PLUS } from "@/lib/plus";

/** En Mi CV: para quien vino desde un pedido de Enlace Plus a completar su CV. */
export function VolverAPlus({ cv }: { cv: CV }) {
  const [plan, setPlan] = useState("");
  useEffect(() => { try { setPlan(sessionStorage.getItem(VOLVER_PLUS) ?? ""); } catch { /* sin almacenamiento */ } }, []);
  if (!plan) return null;
  const listo = cvAlcanza(cv), quitar = () => { try { sessionStorage.removeItem(VOLVER_PLUS); } catch { /* nada */ } setPlan(""); };
  return (
    <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#1c1140] px-5 py-3.5 text-white">
      <p className="min-w-0 flex-1 basis-60 text-[15px] leading-snug">{listo ? "Tu CV ya alcanza para elegir tus vacantes. Mientras más completo, mejor quedan los mensajes." : "Pon al menos tu nombre, el puesto que buscas y una experiencia o un estudio. Después seguimos con tu pedido."}</p>
      <div className="flex items-center gap-1.5">{listo && <a href={irAPlus(new URLSearchParams(Object.fromEntries([["plan", plan.split("~")[0]!], ["codigo", plan.split("~")[1] ?? ""]].filter(([, v]) => v))).toString())} onClick={quitar} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#ffd84d] px-4 font-extrabold text-[#1c1140]">Seguir con mi pedido <ArrowRight className="size-4" aria-hidden="true" /></a>}<button type="button" onClick={quitar} aria-label="Quitar este aviso" className="grid size-11 place-items-center rounded-xl hover:bg-white/10"><X className="size-5" /></button></div>
    </div>
  );
}

/** El diseño elegido es de Plus y la persona no tiene plan: se le dice antes de descargar, con una salida gratis a un toque. */
export function DisenoPlus({ diseno, onGratis, onCerrar }: { diseno: string; onGratis: () => void; onCerrar: () => void }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => { const t = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); }; document.addEventListener("keydown", t); caja.current?.focus(); return () => document.removeEventListener("keydown", t); }, [onCerrar]);
  return (
    <div className="no-print fixed inset-0 z-[80] grid place-items-end bg-[#160c36]/60 sm:place-items-center" onClick={onCerrar}>
      <div ref={caja} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`El diseño ${diseno} es de Enlace Plus`} onClick={(e) => e.stopPropagation()} className="vista-entra w-full max-w-md rounded-t-3xl bg-white p-6 text-[#1c1140] outline-none sm:rounded-3xl">
        <p className="text-2xl font-extrabold leading-tight">El diseño {diseno} es de Enlace Plus</p>
        <p className="mt-2 leading-relaxed text-[#443a66]">Tu CV está guardado. Descárgalo gratis con otro diseño o activa un plan, que además te trae vacantes elegidas para ti.</p>
        <div className="mt-5 grid gap-2.5"><button type="button" onClick={onGratis} className="min-h-12 rounded-xl bg-[#1c1140] px-4 font-extrabold text-white">Usar uno gratis</button><a href="/plus" className="grid min-h-12 place-items-center rounded-xl bg-[#ece5ff] px-4 font-extrabold text-[#3a1a8c]">Ver los planes</a></div>
      </div>
    </div>
  );
}
