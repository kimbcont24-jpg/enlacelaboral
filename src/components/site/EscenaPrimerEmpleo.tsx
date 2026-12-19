import { useEffect, useRef } from "react";

/**
 * Enlace Primer Empleo · 19 dic 2026. Estilo juvenil: atardecer de rayas, ciudad con ventanas que se prenden,
 * cuadrícula de neón en el piso y un camino con paradas (Brújula, CV, Entrevista, ¡Contratado!) por donde
 * vuela un avioncito de papel. Colores: morado y lila (los de Kim), rosado, lima y cian.
 */

export const PE = { noche: "#1b0b3a", morado: "#7c3aed", lila: "#c4b5fd", rosado: "#ff4fa3", lima: "#c6ff3d", cian: "#3de0ff", sol: "#ffb347" };

const CAMINO = "M120 560 C 300 470, 420 520, 560 450 S 800 330, 930 360 S 1150 360, 1250 300";
const PARADAS = [
  { x: 560, y: 450, t: "Brújula", c: PE.cian },
  { x: 760, y: 372, t: "Mi CV", c: PE.lima },
  { x: 930, y: 360, t: "Entrevista", c: PE.rosado },
  { x: 1250, y: 300, t: "¡Contratado!", c: "#ffd84d" },
];

/** Escena grande de la portada (se ancla abajo a la derecha). */
export function EscenaPrimerEmpleo({ className }: { className?: string }) {
  const camino = useRef<SVGPathElement>(null);
  const avion = useRef<SVGGElement>(null);
  // El avioncito recorre el camino (10 s, con calma al salir y al llegar). Con «menos movimiento» se queda quieto a mitad.
  useEffect(() => {
    const c = camino.current, a = avion.current;
    if (!c || !a) return;
    const largo = c.getTotalLength();
    const poner = (k: number) => {
      const p = c.getPointAtLength(k * largo), q = c.getPointAtLength(Math.min(largo, k * largo + 2));
      a.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${(Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI})`);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { poner(.62); return; }
    let raf = 0;
    const paso = (t: number) => { const x = (t % 10000) / 10000; poner(x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2); raf = requestAnimationFrame(paso); };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 560" preserveAspectRatio="xMaxYMax meet" className={className}>
      <defs>
        <linearGradient id="pe-sol" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd84d" /><stop offset=".55" stopColor={PE.rosado} /><stop offset="1" stopColor={PE.morado} /></linearGradient>
        <linearGradient id="pe-piso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a0f55" /><stop offset="1" stopColor={PE.noche} /></linearGradient>
        <clipPath id="pe-sol-rayas"><rect x="900" y="40" width="460" height="400" /></clipPath>
      </defs>

      {/* Estrellas */}
      {[[220, 60], [380, 120], [520, 40], [700, 90], [860, 30], [1380, 70], [640, 170], [300, 200], [1010, 120]].map(([x, y], i) => (
        <circle key={i} className="pe-estrella" cx={x} cy={y} r={i % 3 ? 2 : 3} fill="#fff" style={{ animationDelay: `${i * .45}s` }} />
      ))}

      {/* Sol de rayas (atardecer retro) */}
      <g className="pe-sol" clipPath="url(#pe-sol-rayas)">
        <circle cx="1130" cy="300" r="170" fill="url(#pe-sol)" />
        {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x="940" y={318 + k * 20} width="380" height={4 + k * 1.6} fill={PE.noche} />)}
      </g>

      {/* Ciudad */}
      <g fill="#2a1157">
        <path d="M640 420 V300 h50 v-30 h16 v30 h34 V420Z" />
        <path d="M740 420 V250 h60 V420Z" />
        <path d="M800 420 V330 h44 v-20 h40 v110Z" />
        <path d="M884 420 V280 l36 -40 l36 40 V420Z" />
        <path d="M1290 420 V260 h56 V420Z" /><path d="M1346 420 V330 h60 V420Z" />
      </g>
      <g fill="#ffd84d">
        {[[656, 318], [672, 350], [756, 270], [776, 300], [756, 340], [816, 350], [900, 300], [928, 330], [1304, 284], [1326, 320], [1362, 350]].map(([x, y], i) => (
          <rect key={i} className="pe-ventana" x={x} y={y} width="10" height="12" rx="1.5" style={{ animationDelay: `${(i * .7) % 5}s` }} />
        ))}
      </g>

      {/* Piso con cuadrícula de neón */}
      <rect y="420" width="1440" height="140" fill="url(#pe-piso)" />
      <g stroke={PE.rosado} strokeOpacity=".45" strokeWidth="1.5">
        {[430, 448, 472, 504, 546].map((y) => <line key={y} x1="0" y1={y} x2="1440" y2={y} />)}
        {Array.from({ length: 17 }, (_, i) => { const x = i * 90; return <line key={i} x1={720 + (x - 720) * .35} y1="420" x2={x} y2="560" />; })}
      </g>

      {/* Camino con paradas */}
      <path ref={camino} d={CAMINO} fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="4" strokeDasharray="2 14" strokeLinecap="round" className="pe-camino" />
      {PARADAS.map((p, i) => (
        <g key={p.t} className="pe-parada" style={{ animationDelay: `${.8 + i * .35}s` }}>
          <circle cx={p.x} cy={p.y} r="14" fill={p.c} stroke={PE.noche} strokeWidth="4" />
          <circle cx={p.x} cy={p.y} r="24" fill="none" stroke={p.c} strokeOpacity=".5" strokeWidth="2" className="pe-pulso" style={{ animationDelay: `${i * .6}s` }} />
          <g transform={`translate(${p.x} ${p.y - 48})`}>
            <rect x={-(p.t.length * 6.4 + 22) / 2} y="-16" width={p.t.length * 6.4 + 22} height="30" rx="15" fill="#fff" stroke={PE.noche} strokeWidth="3" />
            <text textAnchor="middle" y="5" fontSize="14" fontWeight="800" fill={PE.noche}>{p.t}</text>
          </g>
        </g>
      ))}

      {/* Avioncito de papel que recorre el camino */}
      <g ref={avion} transform="translate(-100 -100)">
        <g transform="scale(1.8) translate(-22 -14)">
          <path d="M0 14 L44 0 L22 28 L18 18Z" fill="#fff" stroke={PE.noche} strokeWidth="3" strokeLinejoin="round" />
          <path d="M18 18 L44 0" stroke={PE.noche} strokeWidth="2.5" />
        </g>
      </g>

      {/* Birrete que flota */}
      <g className="pe-birrete" transform="translate(360 250)">
        <path d="M0 0 L60 -22 L120 0 L60 22Z" fill={PE.lima} stroke={PE.noche} strokeWidth="4" strokeLinejoin="round" />
        <path d="M28 10 v22 c0 10 64 10 64 0 v-22" fill={PE.lima} stroke={PE.noche} strokeWidth="4" />
        <path d="M60 0 L104 8 v26" fill="none" stroke="#ffd84d" strokeWidth="4" strokeLinecap="round" /><circle cx="104" cy="38" r="6" fill="#ffd84d" />
      </g>
    </svg>
  );
}

/* ---------------------------- Marca Enlace Primer Empleo ---------------------------- */

/** Símbolo: avioncito de papel lima despegando dentro de un círculo morado. */
export function SimboloPrimerEmpleo({ className, x, y, size }: { className?: string; x?: number; y?: number; size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 120" className={className} x={x} y={y} width={size} height={size}>
      <circle cx="60" cy="60" r="58" fill={PE.morado} />
      <circle cx="60" cy="60" r="56" fill="none" stroke={PE.lima} strokeWidth="3" />
      <path d="M22 88 C 40 84, 44 70, 58 70" fill="none" stroke="#fff" strokeWidth="4" strokeDasharray="2 8" strokeLinecap="round" />
      <g transform="translate(48 30) rotate(-12)">
        <path d="M0 30 L58 6 L34 50 L28 36Z" fill={PE.lima} stroke={PE.noche} strokeWidth="4" strokeLinejoin="round" />
        <path d="M28 36 L58 6" stroke={PE.noche} strokeWidth="3.5" />
      </g>
      <circle cx="30" cy="34" r="4" fill="#ffd84d" /><circle cx="92" cy="86" r="3" fill={PE.cian} />
    </svg>
  );
}

export function LogoPrimerEmpleo({ claro = false, className = "" }: { claro?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <SimboloPrimerEmpleo className="size-12 shrink-0 drop-shadow-[0_8px_18px_rgba(198,255,61,.35)] md:size-14" />
      <span className="flex flex-col leading-none">
        <span className={`text-[11px] font-extrabold uppercase tracking-[.3em] ${claro ? "text-white/70" : "text-[#3b4a63]"}`}>Enlace</span>
        <span className="mt-1 text-2xl font-extrabold tracking-tight md:text-[1.75rem]"><span className={claro ? "text-white" : "text-[#1b0b3a]"}>Primer </span><span className={claro ? "text-[#c6ff3d]" : "text-[#7c3aed]"}>Empleo</span></span>
      </span>
    </span>
  );
}

/** Sello circular para las empresas que publican pasantías y vacantes sin experiencia. Lima «Empresa aliada» solo si está registrada. */
export function SelloPrimerEmpleo({ className, gira = false, aliado = false }: { className?: string; gira?: boolean; aliado?: boolean }) {
  const texto = aliado ? "ENLACE PRIMER EMPLEO · EMPRESA ALIADA · " : "ENLACE PRIMER EMPLEO · ABRE PUERTAS · ";
  const fs = Math.min(17, 560 / texto.length);
  return (
    <svg aria-hidden="true" viewBox="0 0 200 200" className={className}>
      <defs><path id="pe-sello-curva" d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0" /></defs>
      <circle cx="100" cy="100" r="98" fill={aliado ? PE.lima : "#ffffff"} />
      <circle cx="100" cy="100" r="90" fill="none" stroke={PE.noche} strokeWidth="2" strokeDasharray={aliado ? "3 6" : "1 0"} />
      <g className={gira ? "fx-orbit" : undefined}>
        <text fill={PE.noche} fontSize={fs} fontWeight="800" letterSpacing={fs * .15}><textPath href="#pe-sello-curva">{texto}</textPath></text>
      </g>
      <SimboloPrimerEmpleo x={40} y={40} size={120} />
    </svg>
  );
}
