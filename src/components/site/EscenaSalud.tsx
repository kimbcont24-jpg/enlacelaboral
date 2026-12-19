/**
 * Enlace Salud · estilo clínico premium (19 dic 2026, segunda versión: Kim pidió quitar los dibujos tipo caricatura).
 * Blanco luminoso, cristal y menta: líneas finas de latido, anillos que se expanden como un eco y una cruz de
 * cristal. Nada de hospitales, ambulancias ni cápsulas dibujadas.
 */

export const SA = { tinta: "#0b3b44", petroleo: "#0f8b8d", aqua: "#e8f7f5", menta: "#b8f0e0", acento: "#ff7a6b" };

/** Trazo de electrocardiograma: plano, latido, plano… (se repite a lo ancho). */
export function ecg(ancho: number, y: number, paso = 240, alto = 1) {
  let d = `M0 ${y}`;
  for (let x = 0; x < ancho; x += paso) {
    d += ` L${x + 70} ${y} L${x + 84} ${y - 10 * alto} L${x + 96} ${y} L${x + 112} ${y} L${x + 122} ${y + 16 * alto} L${x + 136} ${y - 70 * alto} L${x + 150} ${y + 30 * alto} L${x + 162} ${y} L${x + 186} ${y} L${x + 204} ${y - 13 * alto} L${x + 222} ${y} L${x + paso} ${y}`;
  }
  return d;
}

/** Fondo de la portada: rejilla de puntos y ecos que se expanden detrás del panel en vivo. */
export function EscenaSalud({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 620" preserveAspectRatio="xMidYMax slice" className={className}>
      <defs>
        <pattern id="sa-puntos" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill={SA.petroleo} opacity=".14" /></pattern>
        <radialGradient id="sa-desvanece" cx="50%" cy="40%" r="70%"><stop offset="0" stopColor="#fff" stopOpacity="1" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <mask id="sa-mascara"><rect width="1440" height="620" fill="url(#sa-desvanece)" /></mask>
        <linearGradient id="sa-linea" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor={SA.petroleo} stopOpacity="0" /><stop offset=".2" stopColor={SA.petroleo} stopOpacity=".55" /><stop offset=".8" stopColor={SA.petroleo} stopOpacity=".55" /><stop offset="1" stopColor={SA.petroleo} stopOpacity="0" /></linearGradient>
      </defs>
      <rect width="1440" height="620" fill="url(#sa-puntos)" mask="url(#sa-mascara)" />
      <g transform="translate(1060 300)">
        {[0, 1, 2, 3].map((k) => <circle key={k} r="120" fill="none" stroke={SA.petroleo} strokeWidth="1.2" className="sa-eco" style={{ animationDelay: `${k * 1.6}s` }} />)}
      </g>
    </svg>
  );
}

/* ---------------------------- Marca Enlace Salud ---------------------------- */

/** Símbolo: cruz redondeada blanca sobre degradado petróleo → menta, con un latido fino. */
export function SimboloSalud({ className, x, y, size }: { className?: string; x?: number; y?: number; size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 120" className={className} x={x} y={y} width={size} height={size}>
      <defs><linearGradient id="sa-simbolo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0f8b8d" /><stop offset="1" stopColor="#4fd1b5" /></linearGradient></defs>
      <rect x="4" y="4" width="112" height="112" rx="32" fill="url(#sa-simbolo)" />
      <path d="M48 26 h24 a4 4 0 0 1 4 4 v18 h18 a4 4 0 0 1 4 4 v16 a4 4 0 0 1 -4 4 h-18 v18 a4 4 0 0 1 -4 4 h-24 a4 4 0 0 1 -4 -4 v-18 h-18 a4 4 0 0 1 -4 -4 v-16 a4 4 0 0 1 4 -4 h18 v-18 a4 4 0 0 1 4 -4z" fill="#fff" fillOpacity=".96" />
      <path d="M30 60 H50 L55 52 L61 70 L67 46 L72 60 H90" fill="none" stroke="#0f8b8d" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function LogoSalud({ claro = false, className = "" }: { claro?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <SimboloSalud className="size-11 shrink-0 drop-shadow-[0_10px_20px_rgba(15,139,141,.3)] md:size-12" />
      <span className="flex flex-col leading-none">
        <span className={`text-[10px] font-bold uppercase tracking-[.34em] ${claro ? "text-white/70" : "text-[#0f8b8d]"}`}>Enlace</span>
        <span className={`mt-1 text-2xl font-semibold tracking-tight md:text-[1.65rem] ${claro ? "text-white" : "text-[#0b3b44]"}`}>Salud</span>
      </span>
    </span>
  );
}

/** Sello circular. Menta «Institución aliada» solo para instituciones registradas; blanco «Enlace Salud» para cualquiera del sector. */
export function SelloSalud({ className, gira = false, aliado = false }: { className?: string; gira?: boolean; aliado?: boolean }) {
  const texto = aliado ? "ENLACE SALUD · INSTITUCIÓN ALIADA · " : "ENLACE SALUD · EMPLEOS EN SALUD · ";
  const fs = Math.min(16, 540 / texto.length);
  const id = aliado ? "sa-sello-a" : "sa-sello-b";
  return (
    <svg aria-hidden="true" viewBox="0 0 200 200" className={className}>
      <defs>
        <path id={`${id}-curva`} d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0" />
        <linearGradient id={`${id}-fondo`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={aliado ? "#d9fbf0" : "#ffffff"} /><stop offset="1" stopColor={aliado ? "#9fe8d3" : "#eef8f6"} /></linearGradient>
      </defs>
      <circle cx="100" cy="100" r="98" fill={`url(#${id}-fondo)`} />
      <circle cx="100" cy="100" r="97" fill="none" stroke={SA.petroleo} strokeOpacity=".35" strokeWidth="1.5" />
      <circle cx="100" cy="100" r="88" fill="none" stroke={SA.petroleo} strokeOpacity=".5" strokeWidth="1" strokeDasharray={aliado ? "2 5" : "1 0"} />
      <g className={gira ? "fx-orbit" : undefined}>
        <text fill={SA.tinta} fontSize={fs} fontWeight="700" letterSpacing={fs * .18}><textPath href={`#${id}-curva`}>{texto}</textPath></text>
      </g>
      <SimboloSalud x={52} y={52} size={96} />
    </svg>
  );
}

const POSTALES: Record<string, [string, string]> = {
  hospitales: ["#e3f6f3", "#b8f0e0"], laboratorios: ["#e8f1fb", "#c7dcf5"], farmacias: ["#e9f7ee", "#c4ecd2"],
  odontologia: ["#e6f6fa", "#bfe7f1"], cuidado: ["#fbeef0", "#f4ced5"], ars: ["#eceff4", "#cfd8e3"], otros: ["#eef7f5", "#d3efe7"],
};

/** Postal de la tarjeta de cada institución: degradado suave, latido fino y una cruz de cristal. */
export function PostalSalud({ tipo, className }: { tipo: string; className?: string }) {
  const [a, b] = POSTALES[tipo] ?? POSTALES.otros!;
  const id = `sa-postal-${tipo}`;
  return (
    <svg aria-hidden="true" viewBox="0 0 300 120" preserveAspectRatio="xMaxYMid slice" className={className}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs>
      <rect width="300" height="120" fill={`url(#${id})`} />
      {[0, 1, 2].map((k) => <circle key={k} cx="236" cy="58" r={30 + k * 22} fill="none" stroke={SA.petroleo} strokeOpacity={.16 - k * .04} />)}
      <path d={ecg(300, 92, 150, .6)} fill="none" stroke={SA.petroleo} strokeOpacity=".45" strokeWidth="1.6" strokeLinejoin="round" />
      <g transform="translate(236 58)">
        <path d="M-9 -26 h18 a3 3 0 0 1 3 3 v14 h14 a3 3 0 0 1 3 3 v18 a3 3 0 0 1 -3 3 h-14 v14 a3 3 0 0 1 -3 3 h-18 a3 3 0 0 1 -3 -3 v-14 h-14 a3 3 0 0 1 -3 -3 v-18 a3 3 0 0 1 3 -3 h14 v-14 a3 3 0 0 1 3 -3z" fill="#fff" fillOpacity=".75" stroke="#fff" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

/** Portada del perfil de una institución: blanco luminoso con ecos y latido. */
export function EscenaSaludCompacta({ className }: { className?: string }) {
  const t = ecg(1440, 210, 360, 1);
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 320" preserveAspectRatio="xMidYMid slice" className={className}>
      <defs>
        <linearGradient id="sa-comp-fondo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f7fcfb" /><stop offset="1" stopColor="#d6f3ec" /></linearGradient>
        <pattern id="sa-comp-puntos" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.3" fill={SA.petroleo} opacity=".14" /></pattern>
      </defs>
      <rect width="1440" height="320" fill="url(#sa-comp-fondo)" />
      <rect width="1440" height="320" fill="url(#sa-comp-puntos)" />
      <g transform="translate(1200 120)">{[0, 1, 2].map((k) => <circle key={k} r="90" fill="none" stroke={SA.petroleo} strokeWidth="1.2" className="sa-eco" style={{ animationDelay: `${k * 1.6}s` }} />)}</g>
      <path d={t} fill="none" stroke={SA.petroleo} strokeOpacity=".25" strokeWidth="1.6" />
      <path d={t} fill="none" stroke={SA.petroleo} strokeWidth="2.6" strokeLinejoin="round" pathLength={1000} className="sa-pulso-trazo" />
      <SimboloSalud x={1150} y={70} size={100} />
    </svg>
  );
}
