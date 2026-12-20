/**
 * Enlace Tech · 20 dic 2026. Misma línea de calcomanías que Primer Empleo y Bilingüe, en modo «terminal»:
 * fondo casi negro, verde neón, cian, violeta y rosado, letra monoespaciada y el símbolo «</>».
 */

export const TE = { negro: "#070b14", panel: "#0f1626", verde: "#39ff88", cian: "#22d3ee", violeta: "#a78bfa", rosa: "#ff4fd8", amarillo: "#ffd23f" };

/** Símbolo: «</>» verde neón en una ventana de terminal con su cursor. */
export function SimboloTech({ className, x, y, size }: { className?: string; x?: number; y?: number; size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 120" className={className} x={x} y={y} width={size} height={size}>
      <rect x="4" y="4" width="112" height="112" rx="30" fill={TE.panel} stroke={TE.verde} strokeWidth="4" />
      <circle cx="26" cy="26" r="5" fill={TE.rosa} /><circle cx="42" cy="26" r="5" fill={TE.amarillo} /><circle cx="58" cy="26" r="5" fill={TE.verde} />
      <path d="M44 50 L28 66 L44 82" fill="none" stroke={TE.verde} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M76 50 L92 66 L76 82" fill="none" stroke={TE.verde} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M66 46 L54 86" stroke={TE.cian} strokeWidth="8" strokeLinecap="round" />
      <rect x="84" y="92" width="16" height="6" rx="2" fill={TE.verde} className="te-cursor" />
    </svg>
  );
}

export function LogoTech({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <SimboloTech className="size-12 shrink-0 drop-shadow-[0_0_18px_rgba(57,255,136,.35)] md:size-14" />
      <span className="flex flex-col leading-none">
        <span className="font-mono text-[11px] font-bold uppercase tracking-[.3em] text-white/60">Enlace</span>
        <span className="mt-1 font-mono text-2xl font-extrabold tracking-tight text-white md:text-[1.75rem]">Tech<span className="te-cursor ml-0.5 text-[#39ff88]">_</span></span>
      </span>
    </span>
  );
}

/** Sello circular. Verde «Empresa aliada» solo para empresas registradas; blanco para cualquiera que contrate tech. */
export function SelloTech({ className, gira = false, aliado = false }: { className?: string; gira?: boolean; aliado?: boolean }) {
  const texto = aliado ? "ENLACE TECH · EMPRESA ALIADA · " : "ENLACE TECH · HIRING TECH TALENT · ";
  const fs = Math.min(17, 560 / texto.length);
  const id = aliado ? "te-sello-a" : "te-sello-b";
  return (
    <svg aria-hidden="true" viewBox="0 0 200 200" className={className}>
      <defs><path id={id} d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0" /></defs>
      <circle cx="100" cy="100" r="98" fill={aliado ? TE.verde : "#ffffff"} />
      <circle cx="100" cy="100" r="90" fill="none" stroke={TE.negro} strokeWidth="2" strokeDasharray={aliado ? "3 6" : "1 0"} />
      <g className={gira ? "fx-orbit" : undefined}>
        <text fill={TE.negro} fontSize={fs} fontWeight="800" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" letterSpacing={fs * .1}><textPath href={`#${id}`}>{texto}</textPath></text>
      </g>
      <SimboloTech x={40} y={40} size={120} />
    </svg>
  );
}
