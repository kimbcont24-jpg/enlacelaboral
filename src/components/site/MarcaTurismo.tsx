import { Palma } from "@/components/site/EscenaPlaya";

/**
 * Marca «Enlace Turismo» (18 dic 2026): logo de la sección y sello circular «Hotel aliado»
 * para los hoteles, resorts y empresas turísticas que publican sus vacantes en Enlace.
 */

/** Símbolo: sol amarillo, mar y palmera dentro de un círculo. */
export function SimboloTurismo({ className, x, y, size }: { className?: string; x?: number; y?: number; size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 120" className={className} x={x} y={y} width={size} height={size}>
      <defs><clipPath id="tur-simbolo"><circle cx="60" cy="60" r="56" /></clipPath></defs>
      <circle cx="60" cy="60" r="58" fill="#0a2f5c" />
      <g clipPath="url(#tur-simbolo)">
        <circle className="tur-sol" cx="64" cy="70" r="30" fill="#ffd84d" />
        <rect y="78" width="120" height="50" fill="#1d6ff2" />
        <path d="M0 86 q15 -6 30 0 t30 0 t30 0 t30 0 V120 H0Z" fill="#5aa0ff" />
        <path d="M24 120 C 54 100 90 96 120 98 V120Z" fill="#f6d58e" />
        <Palma x={88} y={110} s={.18} inclina={-10} color="#06142a" />
      </g>
      <circle cx="60" cy="60" r="56" fill="none" stroke="#ffd84d" strokeWidth="3" />
    </svg>
  );
}

/** Logo completo: símbolo + «Enlace Turismo». */
export function LogoTurismo({ claro = false, className = "" }: { claro?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <SimboloTurismo className="size-12 shrink-0 drop-shadow-[0_8px_18px_rgba(255,216,77,.35)] md:size-14" />
      <span className="flex flex-col leading-none">
        <span className={`text-[11px] font-extrabold uppercase tracking-[.3em] ${claro ? "text-white/70" : "text-[#3b4a63]"}`}>Enlace</span>
        <span className="mt-1 text-2xl font-extrabold tracking-tight md:text-[1.75rem]"><span className={claro ? "text-white" : "text-[#0a2f5c]"}>Turis</span><span className="text-[#ffd84d] [text-shadow:0_2px_0_rgba(10,47,92,.25)]">mo</span></span>
      </span>
    </span>
  );
}

/**
 * Sello circular. Dorado «Hotel aliado» (y girando en el perfil) solo para empresas registradas;
 * blanco «Enlace Turismo» para cualquier empresa del sector.
 */
export function SelloTurismo({ className, gira = false, aliado = true }: { className?: string; gira?: boolean; aliado?: boolean }) {
  const texto = aliado ? "ENLACE TURISMO · HOTEL ALIADO · " : "ENLACE TURISMO · EMPLEOS EN TURISMO · ";
  const fs = Math.min(19, 560 / texto.length);
  return (
    <svg aria-hidden="true" viewBox="0 0 200 200" className={className}>
      <defs><path id="tur-sello-curva" d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0" /></defs>
      <circle cx="100" cy="100" r="98" fill={aliado ? "#ffd84d" : "#ffffff"} />
      <circle cx="100" cy="100" r="90" fill="none" stroke={aliado ? "#0a2f5c" : "#1d6ff2"} strokeWidth="2" strokeDasharray={aliado ? "3 6" : "1 0"} />
      <g className={gira ? "fx-orbit" : undefined}>
        <text fill="#0a2f5c" fontSize={fs} fontWeight="800" letterSpacing={fs * .16}><textPath href="#tur-sello-curva">{texto}</textPath></text>
      </g>
      <SimboloTurismo x={40} y={40} size={120} />
    </svg>
  );
}
