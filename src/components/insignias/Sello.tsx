import { useId } from "react";
import { LogoMarca } from "@/components/site/Logo";
import { GLIFOS } from "@/components/insignias/glifos";
import { NIVEL_SENTIDO, NIVEL_TXT, PERFILA, SITUACIONES, emisorTxt, infoPrueba, type Insignia, type Nivel, type PruebaInsignia } from "@/lib/insignias-datos";

/** Marca de Perfila: cuadro amarillo con la P y el punto violeta (igual que en Perfila). */
export function MarcaPerfila({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`relative inline-grid shrink-0 place-items-center rounded-[28%] font-extrabold ${className}`}
      style={{ width: size, height: size, backgroundColor: PERFILA.amarillo, color: PERFILA.azul, fontSize: size * 0.5 }}>
      P
      <span className="absolute -bottom-0.5 -right-0.5 rounded-full border-2" style={{ width: size * 0.32, height: size * 0.32, backgroundColor: PERFILA.violeta, borderColor: PERFILA.azul }} />
    </span>
  );
}

/** Símbolo de Enlace Laboral en un cuadro blanco. */
export function MarcaEnlace({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-grid shrink-0 place-items-center rounded-[28%] bg-white ${className}`} style={{ width: size, height: size }}>
      <LogoMarca className="h-[72%] w-auto" />
    </span>
  );
}

/* ───────── La insignia ─────────
 * El borde tiene 16 marcas, en 4 grupos de 4: una por cada situación de la prueba, agrupadas por área.
 * Por eso el mismo dibujo sirve para el avance de la prueba, para el resultado por área y para la insignia ganada.
 * El signo del centro sale del trabajo mismo: fx, á, ≠, RD$… */
const C = 60;
const punto = (r: number, grados: number) => { const t = (grados * Math.PI) / 180; return [C + r * Math.cos(t), C + r * Math.sin(t)] as const; };
const arco = (r: number, a0: number, a1: number) => { const [x0, y0] = punto(r, a0), [x1, y1] = punto(r, a1); return `M${x0.toFixed(2)},${y0.toFixed(2)}A${r},${r} 0 0 1 ${x1.toFixed(2)},${y1.toFixed(2)}`; };
const MARGEN = 4.6, HUECO = 3.4, PASO = (90 - 2 * MARGEN - 3 * HUECO) / 4;
/** Ángulos de las 16 marcas, empezando arriba y en el sentido del reloj. */
export const MARCAS = Array.from({ length: SITUACIONES }, (_, i) => { const a0 = -90 + Math.floor(i / 4) * 90 + MARGEN + (i % 4) * (PASO + HUECO); return { a0, a1: a0 + PASO }; });

const METAL = { destacado: ["#fff4b8", "#f9c400", "#b57800"], solido: ["#eef1f7", "#b9c2d3", "#76849d"] } as const;
/** Sin nivel (vista previa o avance de la prueba) el borde lleva el color de la habilidad: el oro y la plata se ganan. */
const deColor = (c: string) => [`color-mix(in srgb, ${c} 60%, white)`, c, `color-mix(in srgb, ${c} 78%, #06004b)`] as const;

/** Trama fina de seguridad (como la de los billetes), distinta para cada habilidad. */
const TRAMA = new Map<string, string>();
function trama(prueba: PruebaInsignia, r: number): string {
  const clave = `${prueba}${r}`;
  const ya = TRAMA.get(clave);
  if (ya) return ya;
  const n = { servicio_cliente: 6, excel_word: 8, atencion_detalle: 11, organizacion: 5, ingles_trabajo: 9, almacen_inventario: 4, calculo_caja: 12, ortografia_redaccion: 7 }[prueba];
  let d = "";
  for (const fase of [0, 0.5]) {
    for (let k = 0; k <= 180; k++) {
      const t = (k / 180) * Math.PI * 2;
      const rr = r * (0.66 + 0.32 * Math.cos(n * t + fase * Math.PI * 2));
      d += `${k ? "L" : "M"}${(C + rr * Math.cos(t)).toFixed(1)},${(C + rr * Math.sin(t)).toFixed(1)}`;
    }
    d += "Z";
  }
  TRAMA.set(clave, d);
  return d;
}

type Props = {
  prueba: PruebaInsignia;
  nivel?: Nivel | null;
  size?: number;
  /** Todavía no se tiene. */
  apagada?: boolean;
  /** Marcas encendidas: un total (avance de la prueba) o cuántas en cada una de las 4 áreas (resultado). */
  marcas?: number | number[];
  /** Va sobre fondo oscuro. */
  oscuro?: boolean;
};

export function Medalla({ prueba, nivel, size = 72, apagada = false, marcas, oscuro = false }: Props) {
  const info = infoPrueba(prueba);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const grande = size >= 104;
  const chica = size < 60;
  const color = info?.color ?? PERFILA.violeta;
  const metal = nivel ? METAL[nivel] : deColor(color);
  const [rM, wM, rD] = grande ? [55.4, 6.6, 36.5] : chica ? [53.5, 10, 43] : [55, 8, 45];
  const base = oscuro ? "rgb(255 255 255 / .2)" : apagada || marcas !== undefined ? "#d8d3ee" : "transparent";
  const luz = (i: number): number => {
    if (apagada && marcas === undefined) return 0;
    if (marcas === undefined) return 1;
    const v = Array.isArray(marcas) ? (marcas[Math.floor(i / 4)] ?? 0) - (i % 4) : marcas - i;
    return Math.max(0, Math.min(1, v));
  };
  const abajo = nivel ? NIVEL_TXT[nivel].toUpperCase() : "INSIGNIA";
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }} role="img"
      aria-label={`Insignia de ${info?.nombre ?? "habilidad"}${nivel && !apagada ? `, nivel ${NIVEL_TXT[nivel]}` : ""}`}>
      <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true" className="overflow-visible">
        <defs>
          <linearGradient id={`m${uid}`} gradientUnits="userSpaceOnUse" x1="18" y1="6" x2="102" y2="114">
            <stop offset="0" stopColor={metal[0]} /><stop offset=".42" stopColor={metal[1]} /><stop offset="1" stopColor={metal[2]} />
          </linearGradient>
          <radialGradient id={`d${uid}`} cx=".34" cy=".26" r=".92">
            <stop offset="0" stopColor={apagada ? "#c9c3e6" : `color-mix(in srgb, ${color} 82%, white)`} />
            <stop offset=".5" stopColor={apagada ? "#bcb5de" : color} />
            <stop offset="1" stopColor={apagada ? "#a8a0d0" : `color-mix(in srgb, ${color} 58%, #06004b)`} />
          </radialGradient>
          <clipPath id={`c${uid}`}><circle cx={C} cy={C} r={rD - 1.5} /></clipPath>
          {grande && <><path id={`a${uid}`} d={`M${punto(42, 180).join()}A42,42 0 0 1 ${punto(42, 0).join()}`} /><path id={`b${uid}`} d={`M${punto(46.8, 180).join()}A46.8,46.8 0 0 0 ${punto(46.8, 0).join()}`} /></>}
        </defs>
        {grande && !apagada && <ellipse cx={C} cy="117.5" rx="34" ry="3" fill="#06004b" opacity=".16" />}
        <g fill="none" strokeWidth={wM}>
          {MARCAS.map(({ a0, a1 }, i) => { const l = luz(i); return (
            <g key={i}>
              {l < 1 && base !== "transparent" && <path d={arco(rM, a0, a1)} stroke={base} />}
              {l > 0 && <path className="ins-marca" style={{ "--k": i } as React.CSSProperties} d={arco(rM, a0, l < 1 ? a0 + (a1 - a0) * l : a1)} stroke={`url(#m${uid})`} />}
            </g>
          ); })}
        </g>
        {nivel === "destacado" && !apagada && marcas === undefined && [0, 90, 180, 270].map((g) => { const [x, y] = punto(rM, g - 90); const t = chica ? 5.4 : 4.2; return <rect key={g} x={x - t / 2} y={y - t / 2} width={t} height={t} transform={`rotate(45 ${x} ${y})`} fill={`url(#m${uid})`} />; })}
        {grande && (
          <>
            <circle cx={C} cy={C} r="50" fill={apagada ? "#ebe7f7" : PERFILA.azul} />
            <circle cx={C} cy={C} r="50" fill="none" stroke={apagada ? "#d8d3ee" : metal[1]} strokeOpacity=".55" strokeWidth=".7" />
            <g fontWeight="800" textAnchor="middle" style={{ fontFamily: "'Bricolage Grotesque', 'FC Bricolage', Figtree, system-ui, sans-serif" }}>
              <text fontSize="6.1" letterSpacing="1.3" fill={apagada ? "#8d86b5" : "#fff"}><textPath href={`#a${uid}`} startOffset="50%">ENLACE LABORAL</textPath></text>
              <text fontSize="6.9" letterSpacing="1.7" fill={apagada ? "#8d86b5" : nivel ? metal[1] : "#fff"}><textPath href={`#b${uid}`} startOffset="50%">{abajo}</textPath></text>
            </g>
          </>
        )}
        <circle cx={C} cy={C} r={rD} fill={`url(#d${uid})`} />
        {!chica && <g clipPath={`url(#c${uid})`}><path d={trama(prueba, rD)} fill="none" stroke="#fff" strokeOpacity={apagada ? 0.2 : 0.2} strokeWidth=".55" /></g>}
        <circle cx={C} cy={C} r={rD - 0.6} fill="none" stroke="#fff" strokeOpacity=".32" strokeWidth="1.2" />
        <path d={GLIFOS[prueba]} fill="#fff" transform={`translate(${C} ${C}) scale(${grande ? 1.24 : chica ? 1.62 : 1.56})`} />
      </svg>
    </span>
  );
}

/** Solo el centro de la insignia: para pestañas y botones pequeños. */
export function Disco({ prueba, size = 44 }: { prueba: PruebaInsignia; size?: number }) {
  return (
    <svg viewBox="15 15 90 90" width={size} height={size} aria-hidden="true">
      <circle cx={C} cy={C} r="45" fill={infoPrueba(prueba)?.color} />
      <path d={GLIFOS[prueba]} fill="#fff" transform={`translate(${C} ${C}) scale(1.6)`} />
    </svg>
  );
}

/** Insignia compacta para listas: el dibujo, el nombre, el nivel y dónde se hizo la prueba. */
export function InsigniaFila({ i, impresa = false }: { i: Insignia; impresa?: boolean }) {
  const info = infoPrueba(i.prueba);
  return (
    <span className="inline-flex items-center gap-2.5">
      <Medalla prueba={i.prueba} nivel={i.nivel} size={impresa ? 30 : 38} />
      <span className="leading-tight">
        <span className="block font-bold">{info?.nombre}</span>
        <span className={`block ${impresa ? "text-[11px]" : "text-xs"} text-[#5b6678]`} title={NIVEL_SENTIDO[i.nivel]}>Nivel {NIVEL_TXT[i.nivel]}. {emisorTxt(i)}</span>
      </span>
    </span>
  );
}
