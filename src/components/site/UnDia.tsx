import { Eye, Heart, MessageCircle, MessageCircleQuestion, Moon, Sun, Sunrise, Sunset, Weight } from "lucide-react";

import { abrirNexa } from "@/lib/nexa-contexto";
import type { Dia } from "@/lib/dia-a-dia";

/** El día avanza de izquierda a derecha: amanece, sube el sol, baja y anochece. */
const LUZ = [
  { I: Sunrise, c: "bg-[#ffe98a] text-[#6b4a00]" },
  { I: Sun, c: "bg-[#ffd84d] text-[#4a3600]" },
  { I: Sunset, c: "bg-[#d9c8ff] text-[#3d2473]" },
  { I: Moon, c: "bg-[#0a2f5c] text-[#ffd84d]" },
];

/**
 * «Un día en este trabajo», contado por Nexa. Sale en todas las vacantes.
 * Es lo general del oficio (o del área, si la vacante no alcanza para saber el puesto), no lo que dijo la empresa: se avisa arriba, no en letra chiquita.
 * Sin imágenes, sin animaciones y sin nada que bajar: es texto y cuatro íconos.
 */
export function UnDia({ dia, detallada }: { dia: Dia; /** La vacante ya trae sus funciones. */ detallada: boolean }) {
  const cuenta = dia.deArea ? "La vacante no dice exactamente qué harías. Nexa te cuenta cómo suele ser el trabajo en esta área." : detallada ? "Arriba está lo que pide esta vacante. Aquí Nexa te cuenta cómo suele ser un día en este puesto, en general." : "Nexa te cuenta lo que se suele hacer en este puesto, en general.";
  return (
    <section aria-labelledby="sec-dia" className="scroll-mt-24 overflow-hidden rounded-3xl border border-[#1d6ff2]/15 bg-gradient-to-br from-[#eef4ff] via-[#f5f2ff] to-[#fff9e3]">
      <div className="p-5 sm:p-7">
        <div className="flex items-start gap-3.5 sm:gap-4">
          <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white shadow-[var(--shadow-soft)] sm:size-16">
            <svg viewBox="0 0 64 60" className="h-10 w-auto sm:h-11"><path d="M32 12V6" stroke="#0a2f5c" strokeWidth="3" strokeLinecap="round" /><circle cx="32" cy="5" r="4" fill="#ffd84d" /><rect x="3" y="12" width="58" height="44" rx="17" fill="#1d6ff2" /><rect x="10" y="19" width="44" height="30" rx="11" fill="#0a2f5c" /><path d="M19 34q4-7 8 0M37 34q4-7 8 0M27 40q5 5 10 0" fill="none" stroke="#8ec1ff" strokeWidth="3" strokeLinecap="round" /></svg>
          </span>
          <div className="min-w-0">
            <h2 id="sec-dia" className="text-[1.3rem] font-extrabold leading-tight tracking-[-0.01em] sm:text-[1.45rem]">Un día en este trabajo</h2>
            <p className="mt-1 text-[15px] leading-snug text-foreground/75"><b className="font-bold text-foreground">{dia.nombre}.</b> {cuenta}</p>
          </div>
        </div>

        <p className="mt-5 text-[1.125rem] font-bold leading-snug text-[#0a2f5c] sm:text-[1.25rem]">{dia.frase}</p>

        <ol className="mt-5 grid gap-x-5 sm:grid-cols-4">
          {dia.pasos.map(([momento, que], i) => {
            const { I, c } = LUZ[i]!;
            return (
              <li key={momento} className="relative flex gap-3.5 pb-5 last:pb-0 sm:block sm:pb-0">
                {i < 3 && <span aria-hidden="true" className="absolute bottom-0 left-[1.3125rem] top-11 w-0.5 bg-[#1d6ff2]/15 sm:bottom-auto sm:left-[3.25rem] sm:right-[-0.75rem] sm:top-[1.3125rem] sm:h-0.5 sm:w-auto" />}
                <span aria-hidden="true" className={`relative grid size-11 shrink-0 place-items-center rounded-full ${c}`}><I className="size-5" strokeWidth={2.2} /></span>
                <div className="min-w-0 sm:mt-3">
                  <p className="text-sm font-extrabold leading-tight text-[#1557c4]">{momento}</p>
                  <p className="mt-1 text-[1.0625rem] leading-snug sm:text-base">{que}</p>
                </div>
              </li>
            );
          })}
        </ol>

        <ul className="mt-6 space-y-2.5 border-t border-[#0a2f5c]/10 pt-5 text-[1.0625rem] leading-snug">
          <li className="flex gap-3"><Heart className="mt-0.5 size-5 shrink-0 text-[#7a4fd6]" aria-hidden="true" /><span><b className="font-bold">Te puede gustar si</b> {dia.gusta}</span></li>
          <li className="flex gap-3"><Weight className="mt-0.5 size-5 shrink-0 text-[#7a4fd6]" aria-hidden="true" /><span><b className="font-bold">Lo que más pesa:</b> {dia.pesa.charAt(0).toLowerCase() + dia.pesa.slice(1)}</span></li>
          <li className="flex gap-3"><MessageCircleQuestion className="mt-0.5 size-5 shrink-0 text-[#7a4fd6]" aria-hidden="true" /><span><b className="font-bold">Pregunta en la entrevista:</b> {dia.pregunta}</span></li>
        </ul>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 bg-white/60 px-5 py-3.5 sm:px-7">
        <p className="flex min-w-0 flex-1 basis-64 items-start gap-2 text-sm leading-snug text-foreground/70"><Eye className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> Es una guía de Enlace Laboral{dia.cno ? `, con apoyo de la Clasificación Nacional de Ocupaciones (grupo ${dia.cno})` : ""}. No la escribió la empresa y puede cambiar en cada lugar.</p>
        <button type="button" onClick={() => abrirNexa()} className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[#ffd84d] px-4 py-2 text-sm font-extrabold text-[#0a2f5c] transition hover:brightness-95"><MessageCircle className="size-4" aria-hidden="true" /> Pregúntale a Nexa</button>
      </div>
    </section>
  );
}
