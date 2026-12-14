import { useState } from "react";
import { ArrowRight, CheckCircle2, RotateCcw, XCircle, Zap } from "lucide-react";

import { Medalla } from "@/components/insignias/Sello";
import { PRUEBAS, infoPrueba, type InfoPrueba, type PruebaInsignia } from "@/lib/insignias-datos";

/**
 * «Pruébate en 20 segundos»: una pregunta de muestra por insignia (escrita aparte, NO sale del banco real).
 * Baja los nervios antes de la prueba: la persona ve cómo son las preguntas y recibe la explicación al momento.
 */
const MUESTRAS: Record<PruebaInsignia, { pregunta: string; opciones: string[]; correcta: number; porque: string }> = {
  servicio_cliente: {
    pregunta: "Un cliente escribe por WhatsApp, molesto porque su pedido llegó tarde. ¿Qué le respondes primero?",
    opciones: [
      "Le explico que el retraso fue culpa del transporte.",
      "Lamento el retraso y entiendo su molestia. Déjeme revisar su pedido ahora mismo.",
      "Le pido que llame al número de servicio al cliente.",
      "Le ofrezco un descuento sin revisar qué pasó.",
    ],
    correcta: 1,
    porque: "Primero se valida la emoción y luego se pasa a una acción concreta. Culpar a otro o mandarlo a otro canal enciende más el reclamo.",
  },
  excel_word: {
    pregunta: "Tienes una tabla de ventas y necesitas sumar solo las de la sucursal Santiago. ¿Qué función usas?",
    opciones: ["SUMA", "CONTAR.SI", "SUMAR.SI", "PROMEDIO"],
    correcta: 2,
    porque: "SUMAR.SI suma solo las filas que cumplen una condición (sucursal = Santiago). CONTAR.SI las cuenta, pero no las suma.",
  },
  ortografia_redaccion: {
    pregunta: "¿Cuál de estas frases está bien escrita?",
    opciones: [
      "Le envio el informe para que lo revice.",
      "Le envío el informe para que lo revise.",
      "Le envío el imforme para que lo revise.",
      "Le envió el informe para que lo revise.",
    ],
    correcta: 1,
    porque: "«Envío» (yo envío) lleva tilde, «revise» va con s e «informe» con n. «Envió» con tilde al final es pasado: «él envió».",
  },
  calculo_caja: {
    pregunta: "Un producto cuesta RD$500 sin ITBIS. ¿Cuánto paga el cliente con el ITBIS de 18 %?",
    opciones: ["RD$518", "RD$590", "RD$600", "RD$582"],
    correcta: 1,
    porque: "500 × 0.18 = 90 de ITBIS. 500 + 90 = RD$590. Atajo de caja: precio × 1.18.",
  },
};

export function PruebaRelampago({ onEmpezar }: { onEmpezar: (p: InfoPrueba) => void }) {
  const [actual, setActual] = useState<PruebaInsignia>("servicio_cliente");
  const [elegida, setElegida] = useState<number | null>(null);
  const m = MUESTRAS[actual];
  const info = infoPrueba(actual)!;
  const acerto = elegida === m.correcta;
  const cambiar = (p: PruebaInsignia) => { setActual(p); setElegida(null); };

  return (
    <section aria-labelledby="t-relampago" className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <div className="ins-relampago grid overflow-hidden rounded-[2rem] bg-[#06004b] text-white lg:grid-cols-[0.9fr_1.1fr]">
        <div className="fx-reveal relative p-8 sm:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute -left-20 -top-20 size-72 rounded-full opacity-50 blur-3xl transition-colors duration-700" style={{ background: info.color }} />
          <p className="relative inline-flex items-center gap-1.5 text-sm font-extrabold uppercase tracking-[0.16em] text-[#f9c400]"><Zap className="size-4" /> Pruébate en 20 segundos</p>
          <h2 id="t-relampago" className="relative mt-2 text-[30px] font-extrabold leading-[1.08] tracking-[-0.03em] sm:text-[38px]">¿Nervios? Mira cómo son las preguntas.</h2>
          <p className="relative mt-3 text-white/75">Una pregunta de muestra por insignia. No cuenta para nada: es para que llegues a la prueba con confianza.</p>
          <div role="tablist" aria-label="Elige una insignia" className="relative mt-6 flex flex-wrap gap-2">
            {PRUEBAS.map((p) => (
              <button key={p.id} type="button" role="tab" aria-selected={actual === p.id} onClick={() => cambiar(p.id)}
                className={`inline-flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm font-bold transition ${actual === p.id ? "bg-white text-[#06004b]" : "bg-white/10 text-white hover:bg-white/15"}`}>
                <Medalla prueba={p.id} nivel={actual === p.id ? "destacado" : null} size={30} /> {p.corto}
              </button>
            ))}
          </div>
        </div>
        <div key={actual} className="ins-relampago-cuerpo bg-white p-6 text-[#06004b] sm:p-10">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em]" style={{ color: info.color === "#d99a00" ? "#a86f00" : info.color }}>{info.sello} · pregunta de muestra</p>
          <p className="mt-2 text-xl font-extrabold leading-snug">{m.pregunta}</p>
          <ul className="mt-5 grid gap-2.5">
            {m.opciones.map((o, k) => {
              const marcada = elegida === k;
              const esLa = k === m.correcta;
              const estado = elegida === null ? "" : esLa ? "ins-op-bien" : marcada ? "ins-op-mal" : "opacity-50";
              return (
                <li key={o} style={{ animationDelay: `${k * 70}ms` }} className="ins-op-entra">
                  <button type="button" disabled={elegida !== null} onClick={() => setElegida(k)}
                    className={`flex w-full items-center gap-3 rounded-2xl border-2 border-[#ece9f7] bg-[#fbfaff] px-4 py-3 text-left text-[15px] font-semibold transition enabled:hover:border-[#5B39F9] enabled:hover:bg-white ${estado}`}>
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#06004b]/[0.07] text-xs font-extrabold">{String.fromCharCode(65 + k)}</span>
                    <span className="flex-1">{o}</span>
                    {elegida !== null && esLa && <CheckCircle2 className="size-5 shrink-0 text-[#1f9d5c]" />}
                    {marcada && !esLa && <XCircle className="size-5 shrink-0 text-[#e0365f]" />}
                  </button>
                </li>
              );
            })}
          </ul>
          <div aria-live="polite">
            {elegida !== null && (
              <div className="ins-op-respuesta mt-5 rounded-2xl p-4" style={{ background: acerto ? "#e9f8ef" : "#fff1f4" }}>
                <p className="font-extrabold">{acerto ? "¡Bien! Así se piensa en el trabajo." : "Casi. Ahora ya sabes por qué."}</p>
                <p className="mt-1 text-[15px] text-[#2b2660]">{m.porque}</p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button type="button" onClick={() => onEmpezar(info)} className="fx-btn inline-flex h-11 items-center gap-2 rounded-full bg-[#f9c400] px-5 text-sm font-extrabold text-[#06004b]">Hacer la prueba completa <ArrowRight className="size-4" /></button>
                  <button type="button" onClick={() => cambiar(PRUEBAS[(PRUEBAS.findIndex((p) => p.id === actual) + 1) % PRUEBAS.length]!.id)} className="inline-flex items-center gap-1.5 text-sm font-bold text-[#5B39F9] hover:underline"><RotateCcw className="size-4" /> Otra pregunta</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
