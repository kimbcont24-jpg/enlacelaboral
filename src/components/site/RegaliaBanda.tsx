import { Link } from "@tanstack/react-router";
import { ArrowRight, Gift } from "lucide-react";

import { useAhora } from "@/lib/reloj";

/** Franja de temporada: del 1 de noviembre al 20 de diciembre invita a calcular la regalía pascual. */
export function RegaliaBanda() {
  // La fecha es la de República Dominicana (UTC−4) y con la hora de la página al conectarla (ver lib/reloj): así el
  // servidor y el navegador cuentan los mismos días. Antes cada uno usaba su propia zona horaria (el servidor va 4 horas adelante).
  const hoy = new Date(useAhora() - 4 * 3600e3);
  const m = hoy.getUTCMonth();
  if (!(m === 10 || (m === 11 && hoy.getUTCDate() <= 20))) return null;
  const faltan = Math.ceil((Date.UTC(hoy.getUTCFullYear(), 11, 20) - Date.UTC(hoy.getUTCFullYear(), m, hoy.getUTCDate())) / 864e5);
  return (
    <section className="px-4 pb-10 sm:px-6" aria-label="Regalía pascual">
      {/* Mismo lenguaje que el aviso amarillo de arriba (pedido de Kim, 29 nov): fondo que se mueve, luz que cruza, chispas, ícono que se sacude y botón con flecha viva. */}
      <Link to="/herramientas/regalia-pascual" className="aviso-barra aviso-amarillo aviso-regalia group mx-auto flex max-w-6xl flex-wrap items-center gap-4 rounded-3xl p-5 shadow-[0_22px_44px_-24px_rgba(0,0,0,.65)] ring-1 ring-[#fff3b0]/60 transition-transform duration-300 hover:-translate-y-1 sm:flex-nowrap sm:p-6">
        <span className="aviso-brillo" aria-hidden="true" />
        <span className="aviso-chispa aviso-chispa-1" aria-hidden="true" />
        <span className="aviso-chispa aviso-chispa-2" aria-hidden="true" />
        <span className="aviso-chispa aviso-chispa-3" aria-hidden="true" />
        <span className="aviso-icono !size-12 !rounded-2xl" aria-hidden="true"><Gift className="size-6" strokeWidth={2.2} /></span>
        <span className="relative min-w-0 flex-1 basis-[calc(100%-4rem)] sm:basis-auto">
          <span className="aviso-etiqueta mb-1.5">{faltan > 0 ? `Faltan ${faltan} ${faltan === 1 ? "día" : "días"}` : "Último día"}</span>
          <span className="block font-display text-xl font-extrabold leading-tight text-[#0a2f5c] sm:text-[1.4rem]">¿Cuánto te toca de regalía pascual?</span>
          <span className="block text-[15px] font-medium">{faltan > 0 ? "Se paga a más tardar el 20 de diciembre." : "Hoy es el último día para pagarla."} Calcula tu doble sueldo en segundos, gratis.</span>
        </span>
        <span className="aviso-boton relative w-full justify-center !gap-1.5 !px-5 !py-2.5 !text-sm sm:w-auto">Calcular <ArrowRight className="aviso-flecha size-4" strokeWidth={2.75} aria-hidden="true" /></span>
      </Link>
    </section>
  );
}
