/**
 * Enlace Remoto · 20 dic 2026. Misma línea de calcomanías que Primer Empleo, Bilingüe y Tech, en tono «casa de noche»:
 * café oscuro, luz de lámpara ámbar, rosado y crema. El símbolo es una casa con la señal de wifi dentro.
 */

export const RE = { cafe: "#1f120a", panel: "#2d1b10", ambar: "#ffb547", rosa: "#ff6b8b", crema: "#fff3e0", menta: "#7ee2b8", cielo: "#8fd3ff" };

/** Símbolo: casa con la señal de wifi adentro. */
export function SimboloRemoto({ className, x, y, size }: { className?: string; x?: number; y?: number; size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 120" className={className} x={x} y={y} width={size} height={size}>
      <rect x="4" y="4" width="112" height="112" rx="30" fill={RE.ambar} stroke={RE.cafe} strokeWidth="4" />
      <path d="M22 58 L60 26 L98 58" fill="none" stroke={RE.cafe} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M32 52 V94 H88 V52" fill={RE.crema} stroke={RE.cafe} strokeWidth="6" strokeLinejoin="round" />
      <path d="M44 70 a23 23 0 0 1 32 0" fill="none" stroke={RE.rosa} strokeWidth="6" strokeLinecap="round" />
      <path d="M51 78 a12 12 0 0 1 18 0" fill="none" stroke={RE.rosa} strokeWidth="6" strokeLinecap="round" />
      <circle cx="60" cy="86" r="4.5" fill={RE.cafe} />
    </svg>
  );
}

export function LogoRemoto({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <SimboloRemoto className="size-12 shrink-0 drop-shadow-[0_8px_22px_rgba(255,181,71,.4)] md:size-14" />
      <span className="flex flex-col leading-none">
        <span className="text-[11px] font-extrabold uppercase tracking-[.3em] text-white/60">Enlace</span>
        <span className="mt-1 text-2xl font-extrabold tracking-tight text-[#ffb547] md:text-[1.75rem]">Remoto</span>
      </span>
    </span>
  );
}

/** Sello circular. Ámbar «Empresa aliada» solo para empresas registradas; crema para cualquiera que contrate remoto. */
export function SelloRemoto({ className, gira = false, aliado = false }: { className?: string; gira?: boolean; aliado?: boolean }) {
  const texto = aliado ? "ENLACE REMOTO · EMPRESA ALIADA · " : "ENLACE REMOTO · TRABAJO DESDE CASA · ";
  const fs = Math.min(17, 560 / texto.length);
  const id = aliado ? "re-sello-a" : "re-sello-b";
  return (
    <svg aria-hidden="true" viewBox="0 0 200 200" className={className}>
      <defs><path id={id} d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0" /></defs>
      <circle cx="100" cy="100" r="98" fill={aliado ? RE.ambar : RE.crema} />
      <circle cx="100" cy="100" r="90" fill="none" stroke={RE.cafe} strokeWidth="2" strokeDasharray={aliado ? "3 6" : "1 0"} />
      <g className={gira ? "fx-orbit" : undefined}>
        <text fill={RE.cafe} fontSize={fs} fontWeight="800" letterSpacing={fs * .15}><textPath href={`#${id}`}>{texto}</textPath></text>
      </g>
      <SimboloRemoto x={40} y={40} size={120} />
    </svg>
  );
}
