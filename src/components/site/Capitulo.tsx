import { cn } from "@/lib/utils";

/**
 * Hilo de la portada: cada sección se presenta igual (número + línea + nombre)
 * para que se lea como un recorrido y no como bloques sueltos.
 */
export function Capitulo({ n, children, oscuro, className }: { n?: number; children: React.ReactNode; oscuro?: boolean; className?: string }) {
  return (
    <p className={cn("capitulo", oscuro && "capitulo-oscuro", className)}>
      {n !== undefined && <><span aria-hidden="true" className="capitulo-n">{String(n).padStart(2, "0")}</span>
      <span aria-hidden="true" className="capitulo-linea" /></>}
      {children}
    </p>
  );
}

/** Borde orgánico (ola) entre una sección clara y el bloque azul. */
export function Ola({ lado, className }: { lado: "arriba" | "abajo"; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 80" preserveAspectRatio="none"
      className={cn("pointer-events-none absolute left-0 block h-10 w-full text-[var(--capitulo-azul)] sm:h-16", lado === "arriba" ? "top-0 -translate-y-[calc(100%-1px)]" : "bottom-0 translate-y-[calc(100%-1px)] rotate-180", className)}>
      <path fill="currentColor" d="M0 80V44C160 14 330 0 520 10s360 46 560 44 270-34 360-48v74Z" />
    </svg>
  );
}
