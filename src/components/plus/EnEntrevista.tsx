import { ArrowRight, Check } from "lucide-react";

import { contarEntrevista } from "@/lib/entrevista-uso";
import { PAQUETES, pesosRD, precioActual } from "@/lib/impulso";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { irAPlus, rd, useInfoPlus } from "@/lib/plus";
import { PLUS_ACTIVO } from "@/lib/plus-flag";

/**
 * Ayuda opcional de pago dentro de /entrevista (24 dic 2026). APAGADA: solo se ve con /entrevista?vista=1.
 * Se enciende sola con los interruptores que ya existen: PLUS_ACTIVO (kit) y PAGOS_ACTIVOS (sesión en vivo).
 * Toda la guía, la práctica y las calculadoras siguen gratis: esto se suma, no las cierra.
 */
export default function EnEntrevista({ rol, vista }: { rol: string; vista: boolean }) {
  const info = useInfoPlus(), kit = info.planes.find((p) => p.id === "kit"), sesion = PAQUETES.find((p) => p.id === "entrevista");
  const conKit = (PLUS_ACTIVO || vista) && kit, conSesion = (PAGOS_ACTIVOS || vista) && sesion;
  if (!conKit && !conSesion) return null;
  const opciones = [
    ...(conKit ? [{ id: "kit", t: "Vacantes con la entrevista ya preparada", precio: rd(kit.precio), d: "Un solo pago. No se renueva.", incluye: [`${info.por_entrega} vacantes que encajan con tu CV`, "Para cada una, las preguntas que pueden hacerte y qué contar de tu experiencia", "Los mensajes para aplicar, dar seguimiento y agradecer"], ir: irAPlus("plan=kit"), boton: "Ver el kit", listo: true }] : []),
    ...(conSesion ? [{ id: "sesion", t: "Simulacro en vivo", precio: pesosRD(precioActual(sesion)), d: "Por videollamada, de 45 a 60 minutos.", incluye: ["Entrevista de práctica para tu puesto", "Qué hiciste bien y qué cambiar, en el momento", "Un resumen escrito con tus próximos pasos"], ir: "/impulso", boton: "Agendar", listo: PAGOS_ACTIVOS }] : []),
  ];
  return (
    <section aria-labelledby="ayuda-t" className="rounded-[2rem] bg-[#0a2f5c] p-6 text-white md:p-10">
      {!PLUS_ACTIVO && !PAGOS_ACTIVOS && <p className="mb-4 inline-block rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold text-[#0a2f5c]">Vista previa: el público no ve esta parte</p>}
      <h2 id="ayuda-t" className="max-w-2xl text-balance text-3xl font-extrabold tracking-tight">¿Quieres más ayuda?</h2>
      <p className="mt-2 max-w-2xl text-white/80">Es opcional. Todo lo que viste arriba sigue siendo gratis, y pagar no cambia lo que ve la empresa.</p>
      <div className={`mt-7 grid gap-4 ${opciones.length > 1 ? "md:grid-cols-2" : "max-w-xl"}`}>
        {opciones.map((o) => (
          <article key={o.id} className="flex flex-col rounded-3xl bg-white p-6 text-[#0a2f5c]">
            <h3 className="text-xl font-extrabold">{o.t}</h3>
            <p className="mt-2 text-3xl font-extrabold tabular-nums">{o.precio}</p>
            <p className="text-sm text-[#3b4a63]">{o.d}</p>
            <ul className="mb-6 mt-4 space-y-2 text-[15px]">{o.incluye.map((x) => <li key={x} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-[#0f7a43]" aria-hidden="true" />{x}</li>)}</ul>
            {o.listo
              ? <a href={o.ir} onClick={() => contarEntrevista("ayuda", rol)} className="mt-auto inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#ffd84d] px-5 font-extrabold">{o.boton} <ArrowRight className="size-4" aria-hidden="true" /></a>
              : <span className="mt-auto grid min-h-12 place-items-center rounded-xl bg-[#e8edf5] px-5 font-bold text-[#3b4a63]">{o.boton} (se abre al activar los pagos)</span>}
          </article>
        ))}
      </div>
      <p className="mt-5 text-sm text-white/70">Nadie serio puede prometerte un empleo. Te ayudamos a llegar mejor preparado.</p>
    </section>
  );
}
