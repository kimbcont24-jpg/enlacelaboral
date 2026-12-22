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
