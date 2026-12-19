/**
 * Marcas y escenas de Enlace Mandos Medios y Enlace Directivos · 19 dic 2026.
 *
 * - Mandos Medios: un organigrama vivo sobre morado. Arriba la dirección, abajo el equipo y en el medio
 *   el puente que se enciende («Tú»): el mando medio conecta la estrategia con la operación.
 *   Colores: morado y lila (los de Kim) con amarillo.
 * - Directivos: ciudad de noche en azul profundo, con el último piso encendido en dorado. Sobria y elegante.
 */

export const MM = { noche: "#1e0b4b", morado: "#7c3aed", lila: "#c4b5fd", amarillo: "#ffd84d", ambar: "#d97706" };
export const DI = { noche: "#0b1530", azul: "#13254d", oro: "#d4a64a", oroClaro: "#f3d98b", hueso: "#f6f1e7" };

// ── Mandos medios ───────────────────────────────────────────────────────────────────────────────

const ARRIBA = { x: 900, y: 292 };
const MEDIO = [{ x: 640, y: 400 }, { x: 900, y: 400, tu: true }, { x: 1160, y: 400 }];
const ABAJO = [470, 560, 650, 740, 830, 920, 1010, 1100, 1190, 1280].map((x, i) => ({ x, y: 528, de: MEDIO[Math.min(2, Math.floor(i / 3.4))]! }));

/** Escena grande de la portada de Mandos Medios (se ancla abajo a la derecha). */
export function EscenaMandos({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1400 600" className={className} role="presentation" aria-hidden="true" preserveAspectRatio="xMaxYMax meet">
      <defs>
        <radialGradient id="mm-halo" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor={MM.amarillo} stopOpacity=".55" /><stop offset="1" stopColor={MM.amarillo} stopOpacity="0" /></radialGradient>
        <linearGradient id="mm-piso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={MM.morado} stopOpacity=".0" /><stop offset="1" stopColor={MM.morado} stopOpacity=".35" /></linearGradient>
      </defs>
      <rect x="0" y="460" width="1400" height="180" fill="url(#mm-piso)" />
      {/* Líneas del organigrama: se dibujan al cargar */}
      <g fill="none" strokeLinecap="round" strokeWidth="3">
        {MEDIO.map((m, i) => <path key={`a${i}`} className="mm-linea" style={{ animationDelay: `${.2 + i * .12}s` }} d={`M${ARRIBA.x} ${ARRIBA.y + 26} V 340 H ${m.x} V ${m.y - 30}`} stroke={m.tu ? MM.amarillo : MM.lila} strokeOpacity={m.tu ? 1 : .55} />)}
        {ABAJO.map((b, i) => <path key={`b${i}`} className="mm-linea" style={{ animationDelay: `${.7 + i * .06}s` }} d={`M${b.de.x} ${b.de.y + 30} V 478 H ${b.x} V ${b.y - 20}`} stroke={b.de.tu ? MM.amarillo : MM.lila} strokeOpacity={b.de.tu ? .9 : .4} />)}
      </g>
      {/* Pulsos que viajan por el puente: de arriba hacia el equipo y de vuelta */}
      <circle r="6" fill={MM.amarillo} className="mm-viaje"><animateMotion dur="4.5s" repeatCount="indefinite" path={`M${ARRIBA.x} ${ARRIBA.y + 26} V ${MEDIO[1]!.y + 30} V 478 H 1010 V 508`} /></circle>
      <circle r="5" fill="#fff" className="mm-viaje"><animateMotion dur="5.5s" begin="2s" repeatCount="indefinite" path={`M 740 508 V 478 H ${MEDIO[1]!.x} V ${ARRIBA.y + 26}`} /></circle>
      {/* Dirección */}
      <g transform={`translate(${ARRIBA.x} ${ARRIBA.y})`}>
        <rect x="-66" y="-26" width="132" height="52" rx="16" fill="#2a1266" stroke={MM.lila} strokeOpacity=".6" strokeWidth="2" />
        <text y="7" textAnchor="middle" fontSize="19" fontWeight="800" fill={MM.lila}>Dirección</text>
      </g>
      {/* Mandos medios */}
      {MEDIO.map((m, i) => (
        <g key={i} transform={`translate(${m.x} ${m.y})`}>
          {m.tu && <circle r="120" fill="url(#mm-halo)" className="mm-halo" />}
          {m.tu && <circle r="58" fill="none" stroke={MM.amarillo} strokeWidth="2" className="mm-onda" />}
          <rect x={m.tu ? -82 : -66} y={m.tu ? -38 : -30} width={m.tu ? 164 : 132} height={m.tu ? 76 : 60} rx="20" fill={m.tu ? MM.amarillo : "#2a1266"} stroke={m.tu ? "#fff" : MM.lila} strokeOpacity={m.tu ? 1 : .45} strokeWidth="2" />
          <text y={m.tu ? 9 : 6} textAnchor="middle" fontSize={m.tu ? 26 : 17} fontWeight="800" fill={m.tu ? MM.noche : MM.lila}>{m.tu ? "Tú" : "Mando medio"}</text>
        </g>
      ))}
      {/* Equipo */}
      {ABAJO.map((b, i) => (
        <g key={i} transform={`translate(${b.x} ${b.y})`} className="mm-persona" style={{ animationDelay: `${1.1 + i * .07}s` }}>
          <circle cy="-6" r="9" fill={b.de.tu ? "#fff" : MM.lila} fillOpacity={b.de.tu ? 1 : .6} />
          <path d="M-16 24 a16 16 0 0 1 32 0 Z" fill={b.de.tu ? "#fff" : MM.lila} fillOpacity={b.de.tu ? 1 : .6} />
        </g>
      ))}
      <text x={MEDIO[1]!.x} y="590" textAnchor="middle" fontSize="17" fontWeight="700" fill={MM.lila} fillOpacity=".8">El puente entre la estrategia y la operación</text>
    </svg>
  );
}

/** Símbolo: escalones con el del medio encendido. */
export function SimboloMandos({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="presentation" aria-hidden="true">
      <circle cx="32" cy="32" r="31" fill={MM.morado} />
      <circle cx="32" cy="32" r="31" fill="none" stroke={MM.lila} strokeOpacity=".6" strokeWidth="2" />
      <rect x="14" y="38" width="12" height="12" rx="3" fill={MM.lila} />
      <rect x="26" y="27" width="12" height="23" rx="3" fill={MM.amarillo} />
      <rect x="38" y="16" width="12" height="34" rx="3" fill="#fff" fillOpacity=".9" />
    </svg>
  );
}

export function LogoMandos({ claro = false, className = "" }: { claro?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <SimboloMandos className="size-11 shrink-0 drop-shadow-[0_8px_16px_rgba(124,58,237,.45)]" />
      <span className="leading-none">
        <span className={`block text-[11px] font-extrabold uppercase tracking-[.22em] ${claro ? "text-white/70" : "text-[#7c3aed]"}`}>Enlace</span>
        <span className={`block text-xl font-extrabold tracking-tight ${claro ? "text-white" : "text-[#1e0b4b]"}`}>Mandos Medios</span>
      </span>
    </span>
  );
}

/** Sello para la vitrina y el directorio: morado para cualquier empresa; amarillo («Empresa aliada») si está registrada. */
export function SelloMandos({ className, aliado = false }: { className?: string; aliado?: boolean }) {
  const f = aliado ? MM.amarillo : "#fff", t = aliado ? MM.noche : MM.morado;
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={aliado ? "Empresa aliada · Enlace Mandos Medios" : "Enlace Mandos Medios"}>
      <defs><path id="mm-arco" d="M50 50 m-36 0 a36 36 0 1 1 72 0 a36 36 0 1 1 -72 0" /></defs>
      <circle cx="50" cy="50" r="48" fill={f} stroke={t} strokeWidth="3" />
      <circle cx="50" cy="50" r="40" fill="none" stroke={t} strokeOpacity=".3" strokeWidth="1.5" strokeDasharray="2 4" />
      <text fontSize="9.5" fontWeight="800" letterSpacing="1.6" fill={t}><textPath href="#mm-arco" startOffset="2%">{aliado ? "EMPRESA ALIADA · MANDOS MEDIOS ·" : "ENLACE · MANDOS MEDIOS · LÍDERES ·"}</textPath></text>
      <rect x="32" y="54" width="10" height="10" rx="2" fill={t} fillOpacity=".45" />
      <rect x="45" y="45" width="10" height="19" rx="2" fill={aliado ? MM.morado : MM.amarillo} />
      <rect x="58" y="36" width="10" height="28" rx="2" fill={t} />
    </svg>
  );
}

// ── Directivos ──────────────────────────────────────────────────────────────────────────────────

/** Edificios: [x, ancho, alto]. El más alto (índice 5) tiene el último piso encendido en dorado. */
const EDIFICIOS: [number, number, number][] = [[380, 70, 170], [460, 90, 250], [560, 60, 190], [630, 110, 300], [750, 80, 220], [840, 130, 420], [980, 90, 280], [1080, 70, 210], [1160, 120, 330], [1290, 90, 240]];
const ALTO = 600;

/** Escena grande de la portada de Directivos (se ancla abajo a la derecha). */
export function EscenaDirectivos({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1400 600" className={className} role="presentation" aria-hidden="true" preserveAspectRatio="xMaxYMax meet">
      <defs>
        <linearGradient id="di-edif" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1b3266" /><stop offset="1" stopColor={DI.noche} /></linearGradient>
        <radialGradient id="di-luz" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor={DI.oro} stopOpacity=".55" /><stop offset="1" stopColor={DI.oro} stopOpacity="0" /></radialGradient>
      </defs>
      {/* Estrellas */}
      {Array.from({ length: 26 }, (_, i) => <circle key={i} className="di-estrella" style={{ animationDelay: `${(i * .37) % 4}s` }} cx={360 + ((i * 397) % 1020)} cy={20 + ((i * 131) % 170)} r={i % 5 === 0 ? 1.8 : 1.1} fill={DI.hueso} fillOpacity=".7" />)}
      {/* Halo del último piso */}
      <circle cx={EDIFICIOS[5]![0] + EDIFICIOS[5]![1] / 2} cy={ALTO - EDIFICIOS[5]![2] + 20} r="150" fill="url(#di-luz)" className="di-halo" />
      {EDIFICIOS.map(([x, w, h], i) => {
        const top = ALTO - h, cols = Math.max(2, Math.floor((w - 16) / 18)), filas = Math.floor((h - 30) / 26);
        return (
          <g key={i}>
            <rect x={x} y={top} width={w} height={h} fill="url(#di-edif)" stroke="#2b4680" strokeOpacity=".6" />
            {i === 5 && <><rect x={x + 10} y={top + 8} width={w - 20} height="26" rx="2" fill={DI.oro} className="di-piso" /><path d={`M${x + w / 2} ${top} V ${top - 46}`} stroke={DI.oro} strokeWidth="3" /><circle cx={x + w / 2} cy={top - 50} r="5" fill={DI.oroClaro} className="di-faro" /></>}
            {Array.from({ length: filas }, (_, f) => Array.from({ length: cols }, (_, c) => {
              const on = (i * 7 + f * 3 + c * 5) % 9 === 0;
              if (i === 5 && f === 0) return null;
              return <rect key={`${f}-${c}`} x={x + 10 + c * ((w - 20) / cols)} y={top + 14 + f * 26} width={Math.max(6, (w - 20) / cols - 6)} height="12" rx="1.5" fill={on ? DI.oroClaro : "#24407a"} fillOpacity={on ? .85 : .5} className={on ? "di-ventana" : undefined} style={on ? { animationDelay: `${(f + c + i) % 6}s` } : undefined} />;
            }))}
          </g>
        );
      })}
      <path d="M340 598 H1400" stroke={DI.oro} strokeWidth="2" strokeOpacity=".7" className="di-horizonte" />
    </svg>
  );
}

/** Símbolo: cumbre dorada con estrella. */
export function SimboloDirectivos({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="presentation" aria-hidden="true">
      <circle cx="32" cy="32" r="31" fill={DI.noche} />
      <circle cx="32" cy="32" r="31" fill="none" stroke={DI.oro} strokeWidth="2" />
      <path d="M12 46 L26 26 L33 35 L40 22 L52 46 Z" fill={DI.oro} />
      <path d="M40 22 L44 30 L36 30 Z" fill={DI.oroClaro} />
      <path d="M40 9 l1.6 3.6 3.9 .4 -2.9 2.6 .8 3.8 -3.4 -2 -3.4 2 .8 -3.8 -2.9 -2.6 3.9 -.4 Z" fill={DI.oroClaro} />
    </svg>
  );
}

export function LogoDirectivos({ claro = false, className = "" }: { claro?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <SimboloDirectivos className="size-11 shrink-0 drop-shadow-[0_8px_16px_rgba(212,166,74,.35)]" />
      <span className="leading-none">
        <span className={`block text-[11px] font-extrabold uppercase tracking-[.22em] ${claro ? "text-[#f3d98b]" : "text-[#a17a2a]"}`}>Enlace</span>
        <span className={`block text-xl font-extrabold tracking-tight ${claro ? "text-white" : "text-[#0b1530]"}`}>Directivos</span>
      </span>
    </span>
  );
}

export function SelloDirectivos({ className, aliado = false }: { className?: string; aliado?: boolean }) {
  const f = aliado ? DI.oro : DI.hueso, t = DI.noche;
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={aliado ? "Empresa aliada · Enlace Directivos" : "Enlace Directivos"}>
      <defs><path id="di-arco" d="M50 50 m-36 0 a36 36 0 1 1 72 0 a36 36 0 1 1 -72 0" /></defs>
      <circle cx="50" cy="50" r="48" fill={f} stroke={t} strokeWidth="3" />
      <circle cx="50" cy="50" r="40" fill="none" stroke={t} strokeOpacity=".3" strokeWidth="1.5" strokeDasharray="2 4" />
      <text fontSize="9.5" fontWeight="800" letterSpacing="1.8" fill={t}><textPath href="#di-arco" startOffset="2%">{aliado ? "EMPRESA ALIADA · DIRECTIVOS ·" : "ENLACE · DIRECTIVOS · ALTA DIRECCIÓN ·"}</textPath></text>
      <path d="M30 64 L42 46 L48 54 L55 40 L70 64 Z" fill={t} />
      <path d="M55 40 L58.5 47 L51.5 47 Z" fill={aliado ? DI.hueso : DI.oro} />
    </svg>
  );
}
