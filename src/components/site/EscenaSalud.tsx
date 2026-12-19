import type { CSSProperties } from "react";

/**
 * Enlace Salud · 19 dic 2026. Escena de noche en verde azulado: el trazo de un monitor cardíaco que cruza toda la
 * portada, un hospital con ventanas encendidas y helipuerto, una ambulancia con luces y cápsulas, cruces y una
 * hélice de ADN que flotan. Colores: azul petróleo, menta, coral y blanco.
 */

export const SA = { noche: "#04212b", petroleo: "#0b6e7a", menta: "#7ff2d1", coral: "#ff6b6b", cielo: "#0a3d4a" };

/** Trazo de electrocardiograma: plano, latido, plano… (se repite a lo ancho). */
function ecg(ancho: number, y: number, paso = 240) {
  let d = `M0 ${y}`;
  for (let x = 0; x < ancho; x += paso) {
    d += ` L${x + 70} ${y} L${x + 84} ${y - 14} L${x + 96} ${y} L${x + 112} ${y} L${x + 122} ${y + 22} L${x + 136} ${y - 92} L${x + 150} ${y + 40} L${x + 162} ${y} L${x + 186} ${y} L${x + 204} ${y - 18} L${x + 222} ${y} L${x + paso} ${y}`;
  }
  return d;
}
const TRAZO = ecg(1440, 200);

function Cruz({ x, y, s = 1, color = SA.menta, className, style }: { x: number; y: number; s?: number; color?: string; className?: string; style?: CSSProperties }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}><path className={className} style={style} d="M-6 -18h12v12h12v12h-12v12h-12v-12h-12v-12h12z" fill={color} /></g>;
}

/** Escena grande de la portada (se ancla abajo a la derecha). */
export function EscenaSalud({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 560" preserveAspectRatio="xMaxYMax meet" className={className}>
      <defs>
        <filter id="sa-brillo" x="-10%" y="-50%" width="120%" height="200%"><feGaussianBlur stdDeviation="6" /></filter>
        <linearGradient id="sa-torre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f5866" /><stop offset="1" stopColor="#073845" /></linearGradient>
        <linearGradient id="sa-piso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#062b36" /><stop offset="1" stopColor={SA.noche} /></linearGradient>
      </defs>

      {/* Monitor: rejilla tenue + trazo que corre con brillo */}
      <g stroke={SA.menta} strokeOpacity=".06">{Array.from({ length: 13 }, (_, i) => <line key={i} x1="0" x2="1440" y1={40 + i * 30} y2={40 + i * 30} />)}</g>
      <path d={TRAZO} fill="none" stroke={SA.menta} strokeOpacity=".18" strokeWidth="3" strokeLinejoin="round" />
      <path d={TRAZO} fill="none" stroke={SA.menta} strokeWidth="10" strokeLinejoin="round" filter="url(#sa-brillo)" pathLength={1000} className="sa-pulso-trazo" opacity=".7" />
      <path d={TRAZO} fill="none" stroke="#e9fffa" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" pathLength={1000} className="sa-pulso-trazo" />

      {/* Cápsulas, cruces y corazón que flotan */}
      <g className="sa-flota" style={{ animationDelay: "-1s" }}><g transform="translate(250 300) rotate(-30)"><rect x="-34" y="-14" width="68" height="28" rx="14" fill={SA.coral} /><rect x="0" y="-14" width="34" height="28" rx="0" fill="#fff" /><rect x="-34" y="-14" width="68" height="28" rx="14" fill="none" stroke={SA.noche} strokeWidth="3" /></g></g>
      <g className="sa-flota" style={{ animationDelay: "-3s" }}><g transform="translate(470 110) rotate(25)"><rect x="-26" y="-11" width="52" height="22" rx="11" fill={SA.menta} /><rect x="0" y="-11" width="26" height="22" fill="#fff" /><rect x="-26" y="-11" width="52" height="22" rx="11" fill="none" stroke={SA.noche} strokeWidth="3" /></g></g>
      <Cruz x={120} y={150} s={1.1} className="sa-titila" />
      <Cruz x={640} y={330} s={.8} color={SA.coral} className="sa-titila" style={{ animationDelay: "1.2s" }} />
      <Cruz x={820} y={90} s={.7} className="sa-titila" style={{ animationDelay: ".6s" }} />
      <g transform="translate(360 420)"><path className="sa-late" d="M0 18 C -30 -6, -18 -34, 0 -18 C 18 -34, 30 -6, 0 18Z" fill={SA.coral} stroke={SA.noche} strokeWidth="3" /></g>

      {/* Hélice de ADN */}
      <g transform="translate(560 410)" className="sa-adn">
        {Array.from({ length: 9 }, (_, i) => {
          const y = i * 14 - 60; const a = Math.sin(i * .8) * 26;
          return <g key={i}><line x1={-a} y1={y} x2={a} y2={y} stroke="#ffffff" strokeOpacity=".5" strokeWidth="2" /><circle cx={-a} cy={y} r="5" fill={SA.menta} /><circle cx={a} cy={y} r="5" fill={SA.coral} /></g>;
        })}
      </g>

      {/* Hospital */}
      <g>
        <rect x="930" y="170" width="270" height="290" rx="8" fill="url(#sa-torre)" />
        <rect x="1200" y="250" width="170" height="210" rx="8" fill="#0a4552" />
        <rect x="860" y="300" width="80" height="160" rx="6" fill="#0a4552" />
        {/* Helipuerto */}
        <ellipse cx="1065" cy="170" rx="70" ry="10" fill="#0d6070" /><text x="1065" y="176" textAnchor="middle" fontSize="16" fontWeight="900" fill={SA.menta}>H</text>
        {/* Cruz del techo con aura */}
        <circle cx="1285" cy="210" r="42" fill={SA.coral} opacity=".25" className="sa-aura" />
        <circle cx="1285" cy="210" r="30" fill="#fff" />
        <Cruz x={1285} y={210} s={1} color={SA.coral} />
        {/* Ventanas */}
        {Array.from({ length: 7 }, (_, f) => Array.from({ length: 6 }, (_, c) => {
          const lit = (f * 7 + c * 3) % 5 !== 0;
          return <rect key={`${f}-${c}`} x={948 + c * 42} y={192 + f * 34} width="28" height="20" rx="3" fill={lit ? "#bff7ea" : "#0d5563"} opacity={lit ? .85 : 1} className={lit && (f + c) % 4 === 0 ? "sa-ventana" : undefined} style={{ animationDelay: `${(f + c) % 5}s` }} />;
        }))}
        {Array.from({ length: 4 }, (_, f) => Array.from({ length: 3 }, (_, c) => <rect key={`b${f}-${c}`} x={1218 + c * 50} y={270 + f * 40} width="34" height="22" rx="3" fill={(f + c) % 3 ? "#bff7ea" : "#0d5563"} opacity=".8" />))}
        <rect x="1030" y="400" width="80" height="60" rx="4" fill="#bff7ea" opacity=".9" />
        <rect x="1012" y="384" width="116" height="20" rx="4" fill={SA.coral} />
        <text x="1070" y="398" textAnchor="middle" fontSize="12" fontWeight="900" fill="#fff" letterSpacing="2">EMERGENCIAS</text>
      </g>

      {/* Calle */}
      <rect y="460" width="1440" height="100" fill="url(#sa-piso)" />
      <g stroke="#ffffff" strokeOpacity=".35" strokeWidth="4" strokeDasharray="34 28"><line x1="0" y1="510" x2="1440" y2="510" /></g>

      {/* Ambulancia */}
      <g className="sa-ambulancia">
        <g transform="translate(0 452)">
          <rect x="0" y="0" width="120" height="48" rx="8" fill="#fff" stroke={SA.noche} strokeWidth="3" />
          <path d="M120 14 h28 l18 18 v16 h-46z" fill="#fff" stroke={SA.noche} strokeWidth="3" strokeLinejoin="round" />
          <path d="M126 18 h18 l12 12 h-30z" fill="#7fd3e6" />
          <rect x="0" y="26" width="166" height="7" fill={SA.coral} />
          <Cruz x={52} y={14} s={.55} color={SA.coral} />
          <rect x="40" y="-9" width="22" height="9" rx="3" fill={SA.coral} className="sa-sirena" />
          <rect x="62" y="-9" width="22" height="9" rx="3" fill="#3db8ff" className="sa-sirena" style={{ animationDelay: ".35s" }} />
          <circle cx="32" cy="50" r="12" fill={SA.noche} /><circle cx="32" cy="50" r="5" fill="#9fb3b8" />
          <circle cx="132" cy="50" r="12" fill={SA.noche} /><circle cx="132" cy="50" r="5" fill="#9fb3b8" />
        </g>
      </g>
    </svg>
  );
}

/* ---------------------------- Marca Enlace Salud ---------------------------- */

/** Símbolo: corazón coral cruzado por un latido, en un círculo azul petróleo. */
export function SimboloSalud({ className, x, y, size }: { className?: string; x?: number; y?: number; size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 120" className={className} x={x} y={y} width={size} height={size}>
      <circle cx="60" cy="60" r="58" fill={SA.petroleo} />
      <circle cx="60" cy="60" r="56" fill="none" stroke={SA.menta} strokeWidth="3" />
      <path className="sa-late" d="M60 92 C 20 66, 22 30, 46 30 C 54 30, 58 36, 60 40 C 62 36, 66 30, 74 30 C 98 30, 100 66, 60 92Z" fill={SA.coral} stroke={SA.noche} strokeWidth="3.5" />
      <path d="M14 60 H40 L46 50 L54 74 L62 38 L70 66 L76 60 H106" fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export function LogoSalud({ claro = false, className = "" }: { claro?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <SimboloSalud className="size-12 shrink-0 drop-shadow-[0_8px_18px_rgba(127,242,209,.35)] md:size-14" />
      <span className="flex flex-col leading-none">
        <span className={`text-[11px] font-extrabold uppercase tracking-[.3em] ${claro ? "text-white/70" : "text-[#3b4a63]"}`}>Enlace</span>
        <span className="mt-1 text-2xl font-extrabold tracking-tight md:text-[1.75rem]"><span className={claro ? "text-white" : "text-[#04212b]"}>Sa</span><span className={claro ? "text-[#7ff2d1]" : "text-[#0b6e7a]"}>lud</span></span>
      </span>
    </span>
  );
}

/** Sello circular. Menta «Institución aliada» solo para instituciones registradas; blanco «Enlace Salud» para cualquiera del sector. */
export function SelloSalud({ className, gira = false, aliado = false }: { className?: string; gira?: boolean; aliado?: boolean }) {
  const texto = aliado ? "ENLACE SALUD · INSTITUCIÓN ALIADA · " : "ENLACE SALUD · EMPLEOS EN SALUD · ";
  const fs = Math.min(17, 560 / texto.length);
  return (
    <svg aria-hidden="true" viewBox="0 0 200 200" className={className}>
      <defs><path id="sa-sello-curva" d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0" /></defs>
      <circle cx="100" cy="100" r="98" fill={aliado ? SA.menta : "#ffffff"} />
      <circle cx="100" cy="100" r="90" fill="none" stroke={SA.noche} strokeWidth="2" strokeDasharray={aliado ? "3 6" : "1 0"} />
      <g className={gira ? "fx-orbit" : undefined}>
        <text fill={SA.noche} fontSize={fs} fontWeight="800" letterSpacing={fs * .15}><textPath href="#sa-sello-curva">{texto}</textPath></text>
      </g>
      <SimboloSalud x={40} y={40} size={120} />
    </svg>
  );
}

const POSTALES: Record<string, { cielo: [string, string]; icono: string }> = {
  hospitales: { cielo: ["#0b6e7a", "#7ff2d1"], icono: "hospital" },
  laboratorios: { cielo: ["#1d4ed8", "#93c5fd"], icono: "tubos" },
  farmacias: { cielo: ["#0f7a43", "#a7f3c5"], icono: "capsula" },
  odontologia: { cielo: ["#0e7490", "#a5f3fc"], icono: "diente" },
  cuidado: { cielo: ["#be185d", "#fbcfe8"], icono: "corazon" },
  ars: { cielo: ["#04212b", "#3a8a99"], icono: "escudo" },
  otros: { cielo: ["#0b6e7a", "#c4f5ea"], icono: "corazon" },
};

/** Postal pequeña con el tipo de institución (cabecera de la tarjeta de cada empresa). */
export function PostalSalud({ tipo, className }: { tipo: string; className?: string }) {
  const p = POSTALES[tipo] ?? POSTALES.otros!;
  const id = `sa-postal-${tipo}`;
  return (
    <svg aria-hidden="true" viewBox="0 0 300 120" preserveAspectRatio="xMaxYMid slice" className={className}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={p.cielo[0]} /><stop offset="1" stopColor={p.cielo[1]} /></linearGradient></defs>
      <rect width="300" height="120" fill={`url(#${id})`} />
      <path d={ecg(300, 92, 150)} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinejoin="round" />
      <g transform="translate(232 54)" fill="#fff" stroke={SA.noche} strokeWidth="3" strokeLinejoin="round">
        {p.icono === "hospital" && <><rect x="-30" y="-26" width="60" height="58" rx="4" /><path d="M-6 -16h12v10h10v12h-10v10h-12v-10h-10v-12h10z" fill={SA.coral} /></>}
        {p.icono === "tubos" && <><rect x="-24" y="-30" width="14" height="56" rx="7" /><rect x="-4" y="-30" width="14" height="56" rx="7" /><rect x="16" y="-30" width="14" height="56" rx="7" /><rect x="-24" y="2" width="14" height="24" rx="7" fill={SA.coral} /><rect x="16" y="-6" width="14" height="32" rx="7" fill={SA.menta} /></>}
        {p.icono === "capsula" && <g transform="rotate(-35)"><rect x="-34" y="-14" width="68" height="28" rx="14" /><path d="M0 -14 h20 a14 14 0 0 1 0 28 h-20z" fill={SA.coral} /></g>}
        {p.icono === "diente" && <path d="M-22 -24 C -10 -32, 10 -32, 22 -24 C 30 -10, 22 6, 18 26 C 14 34, 8 28, 6 12 C 4 4, -4 4, -6 12 C -8 28, -14 34, -18 26 C -22 6, -30 -10, -22 -24Z" />}
        {p.icono === "corazon" && <path d="M0 30 C -40 4, -30 -30, -10 -26 C -4 -24, 0 -18, 0 -14 C 0 -18, 4 -24, 10 -26 C 30 -30, 40 4, 0 30Z" fill={SA.coral} />}
        {p.icono === "escudo" && <><path d="M0 -32 L28 -22 V2 C 28 18, 14 28, 0 34 C -14 28, -28 18, -28 2 V-22Z" /><path d="M-5 -14h10v8h8v10h-8v8h-10v-8h-8v-10h8z" fill={SA.coral} /></>}
      </g>
    </svg>
  );
}

/** Versión compacta de la escena para la portada del perfil de empresa. */
export function EscenaSaludCompacta({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 320" preserveAspectRatio="xMidYMid slice" className={className}>
      <rect width="1440" height="320" fill={SA.noche} />
      <g stroke={SA.menta} strokeOpacity=".07">{Array.from({ length: 10 }, (_, i) => <line key={i} x1="0" x2="1440" y1={20 + i * 32} y2={20 + i * 32} />)}</g>
      <path d={ecg(1440, 190)} fill="none" stroke={SA.menta} strokeOpacity=".2" strokeWidth="3" />
      <path d={ecg(1440, 190)} fill="none" stroke={SA.menta} strokeWidth="10" style={{ filter: "blur(6px)" }} pathLength={1000} className="sa-pulso-trazo" opacity=".6" />
      <path d={ecg(1440, 190)} fill="none" stroke="#e9fffa" strokeWidth="4" strokeLinejoin="round" pathLength={1000} className="sa-pulso-trazo" />
      <circle cx="1240" cy="100" r="54" fill={SA.coral} opacity=".22" className="sa-aura" />
      <circle cx="1240" cy="100" r="38" fill="#fff" />
      <Cruz x={1240} y={100} s={1.3} color={SA.coral} />
    </svg>
  );
}
