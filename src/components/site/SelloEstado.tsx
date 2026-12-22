/**
 * Distintivo de las instituciones del Estado (21 dic 2026, pedido de Kim).
 * Es un dibujo propio (un edificio público), NO el Escudo ni la Bandera: la Ley 210-19 reserva el Escudo a las entidades
 * públicas (art. 26) y prohíbe usar los símbolos patrios con fines comerciales (arts. 24 y 28). No cambiarlo por ellos.
 */
export function SimboloEstado({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 1.8 2.2 7.1c-.5.3-.3 1.1.3 1.1h19c.6 0 .8-.8.3-1.1L12 1.8Z" />
      <path d="M4.2 9.8h2.6v7.4H4.2zM8.6 9.8h2.4v7.4H8.6zM13 9.8h2.4v7.4H13zM17.2 9.8h2.6v7.4h-2.6z" />
      <rect x="2.8" y="18.2" width="18.4" height="1.7" rx=".5" />
      <rect x="1.6" y="20.6" width="20.8" height="1.8" rx=".6" />
    </svg>
  );
}

const TITULO = "Institución del Estado dominicano: es un empleo público. Distintivo de Enlace Laboral, no es un sello oficial.";

/** Chip para tarjetas («Vacante pública») y, con `texto`, para perfiles y directorios. */
export function ChipEstado({ texto = "Vacante pública", oscuro = false, className = "" }: { texto?: string; oscuro?: boolean; className?: string }) {
  return (
    <span title={TITULO} className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-extrabold ${oscuro ? "bg-white text-[#0a2f5c]" : "bg-[#0a2f5c] text-white"} ${className}`}>
      <SimboloEstado className={`size-3.5 ${oscuro ? "text-[#b07a00]" : "text-[#ffd84d]"}`} /> {texto}
    </span>
  );
}
