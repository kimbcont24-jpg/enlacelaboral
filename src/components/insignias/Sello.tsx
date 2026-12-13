import { useId } from "react";
import { BadgeCheck, Calculator, FileSpreadsheet, Headset, PenLine, Star } from "lucide-react";
import { LogoMarca } from "@/components/site/Logo";
import { NIVEL_SENTIDO, NIVEL_TXT, PERFILA, emisorTxt, infoPrueba, type Insignia, type Nivel, type PruebaInsignia } from "@/lib/insignias-datos";

const ICONO: Record<PruebaInsignia, typeof Headset> = {
  servicio_cliente: Headset,
  excel_word: FileSpreadsheet,
  ortografia_redaccion: PenLine,
  calculo_caja: Calculator,
};

/** Marca de Perfila: cuadro amarillo con la P y el punto violeta (igual que en Perfila). */
export function MarcaPerfila({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`relative inline-grid shrink-0 place-items-center rounded-[28%] font-extrabold ${className}`}
      style={{ width: size, height: size, backgroundColor: PERFILA.amarillo, color: PERFILA.azul, fontSize: size * 0.5, fontFamily: "Manrope, Figtree, system-ui, sans-serif" }}>
      P
      <span className="absolute -bottom-0.5 -right-0.5 rounded-full border-2" style={{ width: size * 0.32, height: size * 0.32, backgroundColor: PERFILA.violeta, borderColor: PERFILA.azul }} />
    </span>
  );
}

/** Sello de Enlace Laboral para las insignias (pruebas hechas en Enlace). */
export function MarcaEnlace({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-grid shrink-0 place-items-center rounded-[28%] bg-white ${className}`} style={{ width: size, height: size }}>
      <LogoMarca className="h-[72%] w-auto" />
    </span>
  );
}

/** Borde festoneado (como un sello de lacre): n ondas alrededor del centro. */
function roseta(n: number, r: number, a: number): string {
  const pts: string[] = [];
  const pasos = n * 6;
  for (let k = 0; k < pasos; k++) {
    const t = (k / pasos) * Math.PI * 2;
    const rr = r + a * Math.cos(n * t);
    pts.push(`${(50 + rr * Math.sin(t)).toFixed(2)},${(50 - rr * Math.cos(t)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
}
const ROSETA_FINA = roseta(30, 47, 2.2);
const ROSETA_GRUESA = roseta(16, 46.5, 2.8);

/** Metales del nivel: oro para Destacado, plata para Sólido, azul de la marca para la vista previa. */
const METAL = {
  destacado: ["#fff1a8", "#f9c400", "#a86f00"],
  solido: ["#ffffff", "#c9cfdc", "#7a849b"],
  vista: ["#3a33a0", "#1b1466", "#06004b"],
  apagada: ["#f1effa", "#e1ddf2", "#c9c5e3"],
} as const;

/** Textura propia de cada habilidad, dentro del círculo (le da carácter aunque el ícono sea pequeño). */
function Textura({ prueba }: { prueba: PruebaInsignia }) {
  const c = { stroke: "white", strokeOpacity: 0.22, fill: "none", strokeWidth: 1.4 } as const;
  switch (prueba) {
    case "servicio_cliente": // ondas de conversación
      return <g {...c}>{[10, 16, 22, 28, 34].map((r) => <circle key={r} cx="30" cy="70" r={r} />)}</g>;
    case "excel_word": // cuadrícula de hoja de cálculo
      return <g {...c}>{[26, 36, 46, 56, 66, 76].map((v) => <g key={v}><line x1={v} y1="10" x2={v} y2="90" /><line x1="10" y1={v} x2="90" y2={v} /></g>)}</g>;
    case "ortografia_redaccion": // renglones de cuaderno con margen
      return <g {...c}>{[30, 38, 46, 54, 62, 70].map((y) => <line key={y} x1="10" y1={y} x2="90" y2={y} />)}<line x1="32" y1="10" x2="32" y2="90" strokeOpacity={0.35} /></g>;
    case "calculo_caja": // monedas apiladas
      return <g {...c}>{[[34, 34], [62, 30], [70, 62], [30, 66], [50, 50]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r="9" /><circle cx={x} cy={y} r="5.5" /></g>)}</g>;
  }
}

function Estrella({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  const p = Array.from({ length: 10 }, (_, k) => {
    const t = (k * Math.PI) / 5;
    const rr = k % 2 ? r * 0.45 : r;
    return `${(x + rr * Math.sin(t)).toFixed(2)},${(y - rr * Math.cos(t)).toFixed(2)}`;
  }).join(" ");
  return <polygon points={p} fill={fill} />;
}

/**
 * Medalla de la insignia, como un sello: roseta con el metal del nivel (oro o plata), anillo con
 * «Habilidad verificada · Enlace Laboral», círculo con el color y la textura de la habilidad, y una
 * cinta con el nivel. En tamaños pequeños se simplifica para que se lea bien.
 */
export function Medalla({ prueba, nivel, size = 72, apagada = false }: { prueba: PruebaInsignia; nivel?: Nivel | null; size?: number; apagada?: boolean }) {
  const info = infoPrueba(prueba);
  const I = ICONO[prueba];
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const grande = size >= 88;
  const metal = METAL[apagada ? "apagada" : nivel ?? "vista"];
  const color = apagada ? "#bdb8dc" : info?.color ?? PERFILA.violeta;
  const rDisco = grande ? 29 : 35;
  const conCinta = grande && !!nivel && !apagada;
  const tinta = nivel === "solido" && !apagada ? "#2a3350" : PERFILA.azul;
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }} role="img"
      aria-label={`${info?.nombre ?? "Insignia"}${nivel && !apagada ? `, nivel ${NIVEL_TXT[nivel]}` : ""}`}>
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="overflow-visible">
        <defs>
          <linearGradient id={`m${uid}`} x1="0.15" y1="0" x2="0.85" y2="1">
            <stop offset="0" stopColor={metal[0]} />
            <stop offset="0.45" stopColor={metal[1]} />
            <stop offset="1" stopColor={metal[2]} />
          </linearGradient>
          <radialGradient id={`d${uid}`} cx="0.35" cy="0.3" r="0.85">
            <stop offset="0" stopColor={color} />
            <stop offset="1" stopColor={apagada ? "#a9a4cf" : PERFILA.azul} />
          </radialGradient>
          <clipPath id={`c${uid}`}><circle cx="50" cy="50" r={rDisco} /></clipPath>
          {grande && <path id={`t${uid}`} d="M19.54,66.2 A34.5,34.5 0 1,1 80.46,66.2" />}
        </defs>
        {!apagada && <ellipse cx="50" cy="96" rx="30" ry="3.5" fill="#06004b" opacity="0.18" />}
        <path d={size < 60 ? ROSETA_GRUESA : ROSETA_FINA} fill={`url(#m${uid})`} />
        <circle cx="50" cy="50" r="40.5" fill="none" stroke={metal[2]} strokeOpacity="0.55" strokeWidth="0.8" />
        {grande && (
          <>
            <circle cx="50" cy="50" r="39.5" fill={apagada ? "#d4d0ea" : PERFILA.azul} />
            <text fontSize="5" fontWeight="800" letterSpacing="1.1" textAnchor="middle" dominantBaseline="middle" fill="white" fillOpacity={apagada ? 0.7 : 0.88} style={{ fontFamily: "Manrope, Figtree, system-ui, sans-serif" }}>
              <textPath href={`#t${uid}`} startOffset="50%">VERIFICADA • ENLACE LABORAL</textPath>
            </text>
            {!conCinta && <text x="50" y="86" textAnchor="middle" dominantBaseline="middle" fontSize="5" fontWeight="800" letterSpacing="1.1" fill="white" fillOpacity={apagada ? 0.7 : 0.88} style={{ fontFamily: "Manrope, Figtree, system-ui, sans-serif" }}>• RD •</text>}
          </>
        )}
        <circle cx="50" cy="50" r={rDisco} fill={`url(#d${uid})`} />
        <g clipPath={`url(#c${uid})`}><Textura prueba={prueba} /></g>
        <circle cx="50" cy="50" r={rDisco} fill="none" stroke="white" strokeOpacity="0.35" strokeWidth="1.2" />
        <ellipse cx="42" cy="34" rx={rDisco * 0.62} ry={rDisco * 0.3} fill="white" opacity="0.12" transform="rotate(-24 42 34)" />
        {conCinta && (
          <g>
            <path d="M12,74 L22,70 L22,86 L12,82 L16,78 Z" fill={metal[2]} />
            <path d="M88,74 L78,70 L78,86 L88,82 L84,78 Z" fill={metal[2]} />
            <rect x="20" y="70" width="60" height="14" rx="2.5" fill={`url(#m${uid})`} stroke={metal[2]} strokeWidth="0.6" />
            <text x="50" y="79.6" textAnchor="middle" fontSize="7" fontWeight="800" letterSpacing="1.4" fill={tinta} style={{ fontFamily: "Manrope, Figtree, system-ui, sans-serif" }}>
              {NIVEL_TXT[nivel!].toUpperCase()}
            </text>
          </g>
        )}
        {grande && nivel === "destacado" && !apagada && (
          <g>
            <Estrella x={40} y={26.5} r={2.6} fill={PERFILA.amarillo} />
            <Estrella x={50} y={23.5} r={3.4} fill={PERFILA.amarillo} />
            <Estrella x={60} y={26.5} r={2.6} fill={PERFILA.amarillo} />
          </g>
        )}
      </svg>
      <I className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow-[0_1px_2px_rgb(6_0_75/0.45)]"
        style={{ width: size * (grande ? 0.24 : 0.34), height: size * (grande ? 0.24 : 0.34), marginTop: conCinta ? -size * 0.035 : 0 }} strokeWidth={2.2} />
      {!grande && nivel === "destacado" && !apagada && (
        <span className="absolute -right-1 -top-1 grid place-items-center rounded-full shadow ring-2 ring-white" style={{ width: size * 0.34, height: size * 0.34, backgroundColor: PERFILA.amarillo }}>
          <Star className="fill-current" style={{ width: size * 0.2, height: size * 0.2, color: PERFILA.azul }} />
        </span>
      )}
    </span>
  );
}

/** Insignia compacta para el CV y las listas: medalla + nombre + nivel + «Verificada por Enlace Laboral». */
export function InsigniaFila({ i, impresa = false }: { i: Insignia; impresa?: boolean }) {
  const info = infoPrueba(i.prueba);
  return (
    <span className="inline-flex items-center gap-2.5">
      <Medalla prueba={i.prueba} nivel={i.nivel} size={impresa ? 30 : 38} />
      <span className="leading-tight">
        <span className="block font-bold">{info?.nombre}</span>
        {!impresa && <span className="block text-xs italic text-[#4b4680]">«{info?.lema}»</span>}
        <span className={`flex items-center gap-1 ${impresa ? "text-[11px]" : "text-xs"} text-[#5b6678]`}>
          <span title={NIVEL_SENTIDO[i.nivel]}>Nivel {NIVEL_TXT[i.nivel]}</span> · <BadgeCheck className="size-3.5" style={{ color: PERFILA.violeta }} /> {emisorTxt(i)}
        </span>
      </span>
    </span>
  );
}
