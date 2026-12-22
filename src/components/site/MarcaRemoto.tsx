/**
 * Enlace Remoto · 20 dic 2026. Misma línea de calcomanías que Primer Empleo, Bilingüe y Tech, en «celeste cielo» (elegido por Kim el 21 dic):
 * azul marino, azul, celeste y blanco. El símbolo es una casa con la señal de wifi dentro.
 */

export const RE = { marino: "#0a2f5c", celeste: "#8ec1ff", azul: "#1d64d8", claro: "#edf6ff" };

/** Símbolo: casa con la señal de wifi adentro. */
export function SimboloRemoto({ className, x, y, size }: { className?: string; x?: number; y?: number; size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 120" className={className} x={x} y={y} width={size} height={size}>
      <rect x="4" y="4" width="112" height="112" rx="30" fill={RE.celeste} stroke={RE.marino} strokeWidth="4" />
      <path d="M22 58 L60 26 L98 58" fill="none" stroke={RE.marino} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M32 52 V94 H88 V52" fill={RE.claro} stroke={RE.marino} strokeWidth="6" strokeLinejoin="round" />
      <path d="M44 70 a23 23 0 0 1 32 0" fill="none" stroke={RE.azul} strokeWidth="6" strokeLinecap="round" />
      <path d="M51 78 a12 12 0 0 1 18 0" fill="none" stroke={RE.azul} strokeWidth="6" strokeLinecap="round" />
      <circle cx="60" cy="86" r="4.5" fill={RE.marino} />
    </svg>
  );
}

export function LogoRemoto({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <SimboloRemoto className="size-12 shrink-0 drop-shadow-[0_8px_22px_rgba(29,100,216,.25)] md:size-14" />
      <span className="flex flex-col leading-none">
        <span className="text-[11px] font-extrabold uppercase tracking-[.3em] text-[#3f5877]">Enlace</span>
        <span className="mt-1 text-2xl font-extrabold tracking-tight text-[#1d64d8] md:text-[1.75rem]">Remoto</span>
      </span>
    </span>
  );
}

/** Sello circular. Celeste «Empresa aliada» solo para empresas registradas; azul muy claro para cualquiera que contrate remoto. */
export function SelloRemoto({ className, gira = false, aliado = false }: { className?: string; gira?: boolean; aliado?: boolean }) {
  const texto = aliado ? "ENLACE REMOTO · EMPRESA ALIADA · " : "ENLACE REMOTO · TRABAJO DESDE CASA · ";
  const fs = Math.min(17, 560 / texto.length);
  const id = aliado ? "re-sello-a" : "re-sello-b";
  return (
    <svg aria-hidden="true" viewBox="0 0 200 200" className={className}>
      <defs><path id={id} d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0" /></defs>
      <circle cx="100" cy="100" r="98" fill={aliado ? RE.celeste : RE.claro} />
      <circle cx="100" cy="100" r="90" fill="none" stroke={RE.marino} strokeWidth="2" strokeDasharray={aliado ? "3 6" : "1 0"} />
      <g className={gira ? "fx-orbit" : undefined}>
        <text fill={RE.marino} fontSize={fs} fontWeight="800" letterSpacing={fs * .15}><textPath href={`#${id}`}>{texto}</textPath></text>
      </g>
      <SimboloRemoto x={40} y={40} size={120} />
    </svg>
  );
}
