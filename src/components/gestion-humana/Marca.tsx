/**
 * Enlace Gestión Humana · 22 dic 2026. La marca sale del escritorio de Gestión Humana: el expediente y el sello de goma.
 * Un solo color, la tinta del sello (orquídea), sobre papel blanco. El amarillo es solo del resaltador.
 */

/** Símbolo: el expediente, con la persona al frente. */
export function SimboloGH({ className, x, y, size }: { className?: string; x?: number; y?: number; size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 120" className={className} x={x} y={y} width={size} height={size}>
      <path d="M6 28a11 11 0 0 1 11-11h27a11 11 0 0 1 8 3.4L60 29h43a11 11 0 0 1 11 11v20H6z" fill="#dfb3ec" />
      <path d="M6 41h108v52a11 11 0 0 1-11 11H17A11 11 0 0 1 6 93z" fill="#7b1c8c" />
      <circle cx="60" cy="62" r="13" fill="#fff" />
      <path d="M34 104a26 23 0 0 1 52 0z" fill="#fff" />
    </svg>
  );
}

export function LogoGH({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <SimboloGH className="size-11 shrink-0 md:size-12" />
      <span className="leading-none">
        <span className="block text-[13px] font-bold text-[#7b1c8c]">Enlace</span>
        <span className="gh-letra mt-0.5 block text-[1.32rem] md:text-[1.45rem]">Gestión Humana</span>
      </span>
    </span>
  );
}

/**
 * Tinta de sello de goma: le quita puntos y zonas a la tinta, como un sello de verdad. Va una sola vez por página;
 * los sellos la usan con filter="url(#gh-tinta)".
 */
export function TintaGH() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <filter id="gh-tinta" x="-4%" y="-4%" width="108%" height="108%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="11" result="grano" />
        <feColorMatrix in="grano" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -9 6.15" result="puntos" />
        <feTurbulence type="fractalNoise" baseFrequency=".018 .03" numOctaves="2" seed="4" result="mancha" />
        <feColorMatrix in="mancha" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 2.05" result="presion" />
        <feComposite in="SourceGraphic" in2="puntos" operator="in" result="a" />
        <feComposite in="a" in2="presion" operator="in" />
      </filter>
    </svg>
  );
}

const LETRA = { fontFamily: "Anton, Impact, 'Arial Narrow', sans-serif", fill: "currentColor", stroke: "none", textAnchor: "middle" } as const;

/** «RECIBIDO», con la fecha de hoy y cuántas vacantes entraron. El ancho de cada renglón es fijo aunque la letra no haya cargado. */
export function SelloRecibido({ fecha, detalle, className }: { fecha: string; detalle: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 300 190" className={className}>
      <g filter="url(#gh-tinta)" fill="none" stroke="currentColor">
        <rect x="6" y="6" width="288" height="178" rx="14" strokeWidth="7" />
        <rect x="16.5" y="16.5" width="267" height="157" rx="7" strokeWidth="2.5" />
        <text x="150" y="82" fontSize="64" textLength="238" lengthAdjust="spacingAndGlyphs" style={LETRA}>RECIBIDO</text>
        <path d="M31 95h238" strokeWidth="2.5" />
        <text x="150" y="129" fontSize="31" textLength="176" lengthAdjust="spacingAndGlyphs" style={LETRA}>{fecha}</text>
        <text x="150" y="161" fontSize="25" textLength={Math.min(196, detalle.length * 12.4)} lengthAdjust="spacingAndGlyphs" style={LETRA}>{detalle}</text>
      </g>
    </svg>
  );
}

/** El sello del bingo. */
export function SelloMePaso({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 92" className={className}>
      <g filter="url(#gh-tinta)" fill="none" stroke="currentColor">
        <rect x="5" y="5" width="190" height="82" rx="11" strokeWidth="6" />
        <text x="100" y="66" fontSize="54" textLength="160" lengthAdjust="spacingAndGlyphs" style={LETRA}>ME PASÓ</text>
      </g>
    </svg>
  );
}
