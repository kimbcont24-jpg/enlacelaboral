/**
 * Enlace Bilingüe · 20 dic 2026. Estilo calcomanía (como Enlace Primer Empleo), con colores que recuerdan las dos
 * banderas: azul eléctrico, rojo coral, amarillo y tinta. El símbolo son dos globos de chat: «Hi» y «Hola».
 */

export const BI = { tinta: "#0d1440", azul: "#2b59ff", rojo: "#ff3b5c", amarillo: "#ffd23f", cielo: "#8fd3ff" };

/** Símbolo: dos globos de conversación que se cruzan, «Hi» (azul) y «Hola» (rojo). */
export function SimboloBilingue({ className, x, y, size }: { className?: string; x?: number; y?: number; size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 120" className={className} x={x} y={y} width={size} height={size}>
      <circle cx="60" cy="60" r="58" fill={BI.amarillo} stroke={BI.tinta} strokeWidth="4" />
      <g stroke={BI.tinta} strokeWidth="4" strokeLinejoin="round">
        <path d="M16 30 h54 a8 8 0 0 1 8 8 v22 a8 8 0 0 1 -8 8 h-30 l-14 12 v-12 h-10 a8 8 0 0 1 -8 -8 v-22 a8 8 0 0 1 8 -8z" fill={BI.azul} />
        <path d="M50 54 h54 a8 8 0 0 1 8 8 v22 a8 8 0 0 1 -8 8 h-10 v12 l-14 -12 h-30 a8 8 0 0 1 -8 -8 v-22 a8 8 0 0 1 8 -8z" fill={BI.rojo} />
      </g>
      <text x="40" y="56" textAnchor="middle" fontSize="20" fontWeight="900" fill="#fff">Hi</text>
      <text x="78" y="80" textAnchor="middle" fontSize="17" fontWeight="900" fill="#fff">Hola</text>
    </svg>
  );
}

export function LogoBilingue({ claro = false, className = "" }: { claro?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <SimboloBilingue className="size-12 shrink-0 drop-shadow-[0_8px_18px_rgba(255,210,63,.35)] md:size-14" />
      <span className="flex flex-col leading-none">
        <span className={`text-[11px] font-extrabold uppercase tracking-[.3em] ${claro ? "text-white/70" : "text-[#3b4a63]"}`}>Enlace</span>
        <span className="mt-1 text-2xl font-extrabold tracking-tight md:text-[1.75rem]"><span className={claro ? "text-[#8fd3ff]" : "text-[#2b59ff]"}>Bi</span><span className={claro ? "text-white" : "text-[#0d1440]"}>lingüe</span></span>
      </span>
    </span>
  );
}

/** Sello circular. Amarillo «Empresa aliada» solo para empresas registradas; blanco para cualquiera que contrate bilingües. */
export function SelloBilingue({ className, gira = false, aliado = false }: { className?: string; gira?: boolean; aliado?: boolean }) {
  const texto = aliado ? "ENLACE BILINGÜE · EMPRESA ALIADA · " : "ENLACE BILINGÜE · HIRING BILINGUAL · ";
  const fs = Math.min(17, 560 / texto.length);
  const id = aliado ? "bi-sello-a" : "bi-sello-b";
  return (
    <svg aria-hidden="true" viewBox="0 0 200 200" className={className}>
      <defs><path id={id} d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0" /></defs>
      <circle cx="100" cy="100" r="98" fill={aliado ? BI.amarillo : "#ffffff"} />
      <circle cx="100" cy="100" r="90" fill="none" stroke={BI.tinta} strokeWidth="2" strokeDasharray={aliado ? "3 6" : "1 0"} />
      <g className={gira ? "fx-orbit" : undefined}>
        <text fill={BI.tinta} fontSize={fs} fontWeight="800" letterSpacing={fs * .15}><textPath href={`#${id}`}>{texto}</textPath></text>
      </g>
      <SimboloBilingue x={40} y={40} size={120} />
    </svg>
  );
}
