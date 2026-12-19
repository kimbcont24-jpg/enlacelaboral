/**
 * Escena de playa al atardecer para Enlace Turismo (/turismo), dibujada en SVG (sin fotos):
 * cielo con estrellas, sol que respira, mar con tres capas de olas, velero, aves, arena y palmeras que se mecen.
 * Las animaciones están en styles.css (tur-*) y se detienen con «reducir movimiento».
 */
const HOJAS = [-200, -165, -128, -95, -52, -15, 20, 55];
const HOJA = "M0 0 C 50 -46 140 -52 214 4 C 196 -4 182 6 166 2 C 150 12 128 4 112 12 C 92 6 70 14 52 8 C 34 12 16 6 0 0Z";

/** Palmera en silueta. Su base queda en (0,0); se mece desde la base. */
export function Palma({ x, y, s = 1, inclina = 0, retraso = 0, color = "#041a33" }: { x: number; y: number; s?: number; inclina?: number; retraso?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="tur-palma" style={{ animationDelay: `${retraso}s` }}>
        <g transform={`rotate(${inclina})`}>
          <path d="M0 0 C -6 -120 -46 -250 -26 -380" fill="none" stroke={color} strokeWidth="26" strokeLinecap="round" />
          <path d="M0 0 C -6 -120 -46 -250 -26 -380" fill="none" stroke="#0d3f7a" strokeOpacity=".55" strokeWidth="26" strokeDasharray="3 20" />
          <g transform="translate(-26 -380)">
            <g className="tur-hojas" style={{ animationDelay: `${retraso + .6}s` }}>
              {HOJAS.map((r) => <path key={r} d={HOJA} fill={color} transform={`rotate(${r})`} />)}
              <circle cx="-10" cy="12" r="11" fill="#5a3a12" /><circle cx="10" cy="14" r="11" fill="#6b4716" /><circle cx="0" cy="28" r="10" fill="#4a300e" />
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

const ola = (y: number, alto: number) => `M0 ${y} ${Array.from({ length: 8 }, (_, i) => (i === 0 ? `q180 ${-alto} 360 0` : "t360 0")).join(" ")} V900 H0Z`;

/** compacta: franja baja (portada del perfil de un hotel): se recorta al horizonte y las palmeras son más pequeñas. */
export function EscenaPlaya({ className, compacta = false }: { className?: string; compacta?: boolean }) {
  const k = compacta ? .55 : 1;
  return (
    <svg aria-hidden="true" viewBox={compacta ? "0 420 1440 480" : "0 0 1440 900"} preserveAspectRatio={compacta ? "xMaxYMid slice" : "xMaxYMax meet"} className={className}>
      <defs>
        <linearGradient id="tur-cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#06142a" /><stop offset=".45" stopColor="#0a2f5c" /><stop offset=".68" stopColor="#24548f" />
        </linearGradient>
        <radialGradient id="tur-brillo" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#ffd84d" stopOpacity=".55" /><stop offset=".45" stopColor="#ff9f43" stopOpacity=".18" /><stop offset="1" stopColor="#ff9f43" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="tur-arena" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6d58e" /><stop offset="1" stopColor="#e0ad55" /></linearGradient>
      </defs>

      <rect width="1440" height="900" fill="url(#tur-cielo)" />
      {/* Estrellas */}
      {[[120, 70], [340, 140], [560, 60], [760, 120], [930, 50], [1180, 90], [1360, 160], [250, 260], [680, 230], [1290, 40]].map(([cx, cy], i) => (
        <circle key={i} className="tur-estrella" cx={cx} cy={cy} r={i % 3 ? 1.6 : 2.4} fill="#fff" style={{ animationDelay: `${(i * .7) % 4}s` }} />
      ))}
      {/* Sol y su brillo */}
      <circle cx="1040" cy="600" r="420" fill="url(#tur-brillo)" />
      <g className="tur-sol"><circle cx="1040" cy="590" r="118" fill="#ffd84d" /><circle cx="1040" cy="590" r="150" fill="none" stroke="#ffd84d" strokeOpacity=".35" strokeWidth="2" strokeDasharray="4 12" /></g>
      {/* Aves */}
      <g className="tur-aves" fill="none" stroke="#06142a" strokeWidth="3" strokeLinecap="round">
        <path className="tur-ala" d="M560 250 q9 -9 18 0 q9 -9 18 0" />
        <path className="tur-ala" d="M610 222 q7 -7 14 0 q7 -7 14 0" style={{ animationDelay: ".3s" }} />
        <path className="tur-ala" d="M640 262 q6 -6 12 0 q6 -6 12 0" style={{ animationDelay: ".6s" }} />
      </g>
      {/* Mar */}
      <rect y="600" width="1440" height="300" fill="#0b3a72" />
      <g className="tur-barco">
        <path d="M300 596 h46 l-8 10 h-30 z" fill="#06142a" /><path d="M322 594 V540 l24 50 z" fill="#06142a" /><path d="M318 594 V552 l-16 40 z" fill="#06142a" />
      </g>
      <g className="tur-mar tur-mar-1"><path d={ola(618, 10)} fill="#0f4585" /></g>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} className="tur-destello" x={990 - i * 8 + (i % 2) * 30} y={622 + i * 14} width={70 + i * 14} height="3" rx="1.5" fill="#ffd84d" style={{ animationDelay: `${i * .45}s` }} />
      ))}
      <g className="tur-mar tur-mar-2"><path d={ola(690, 16)} fill="#1557c4" fillOpacity=".92" /></g>
      <g className="tur-mar tur-mar-3"><path d={ola(772, 20)} fill="#1d6ff2" fillOpacity=".95" /></g>
      {/* Arena con espuma */}
      <path d="M640 900 C 820 820 1080 760 1440 768 V900Z" fill="url(#tur-arena)" />
      <path className="tur-espuma" d="M640 900 C 820 820 1080 760 1440 768" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="5" strokeLinecap="round" strokeDasharray="30 16" />
      {/* Palmeras */}
      <Palma x={1300} y={806} s={.8 * k} inclina={-8} />
      <Palma x={1395} y={798} s={.62 * k} inclina={10} retraso={1.2} />
      <Palma x={1205} y={830} s={.42 * k} inclina={-16} retraso={2.1} />
    </svg>
  );
}

/** Palmera con sol para tarjetas y cierres. */
export function PalmeraSol({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 220 220" className={className}>
      <circle cx="118" cy="120" r="78" fill="#ffd84d" />
      <path d="M10 178 q35 -10 70 0 t70 0 t70 0 V220 H10Z" fill="#1d6ff2" />
      <path d="M40 220 C 90 186 150 176 220 182 V220Z" fill="#f6d58e" />
      <Palma x={128} y={200} s={.42} inclina={-10} color="#0a2f5c" />
    </svg>
  );
}

/** Colores de cada polo para las postales de los hoteles. */
const POSTALES: Record<string, { cielo: [string, string]; sol: string; mar: string; mar2: string }> = {
  "punta-cana": { cielo: ["#ff9f43", "#ffd84d"], sol: "#fff3c4", mar: "#1d6ff2", mar2: "#5aa0ff" },
  "cap-cana": { cielo: ["#0b6e7a", "#7fd6c9"], sol: "#ffd84d", mar: "#0a4f8f", mar2: "#1d9fbf" },
  miches: { cielo: ["#5b2a86", "#ff8fa3"], sol: "#ffd84d", mar: "#1d4fa8", mar2: "#6a8ff2" },
  "la-romana": { cielo: ["#1d6ff2", "#8fc1ff"], sol: "#ffd84d", mar: "#0b3a72", mar2: "#1d9fbf" },
  "santo-domingo": { cielo: ["#a1274a", "#ffb36b"], sol: "#ffe08a", mar: "#0a2f5c", mar2: "#1d6ff2" },
  samana: { cielo: ["#0f7a43", "#9be3b4"], sol: "#ffd84d", mar: "#0b5e7a", mar2: "#2bb3c0" },
  "puerto-plata": { cielo: ["#e0a800", "#ffe7a3"], sol: "#fff", mar: "#0b3a72", mar2: "#1d6ff2" },
  otros: { cielo: ["#0a2f5c", "#5aa0ff"], sol: "#ffd84d", mar: "#0b3a72", mar2: "#1d6ff2" },
};

/** Postal pequeña de playa con los colores del polo (cabecera de la tarjeta de cada hotel). */
export function Postal({ polo, className }: { polo: string; className?: string }) {
  const p = POSTALES[polo] ?? POSTALES.otros!;
  const id = `tur-postal-${polo}`;
  return (
    <svg aria-hidden="true" viewBox="0 0 300 120" preserveAspectRatio="xMaxYMax slice" className={className}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={p.cielo[0]} /><stop offset="1" stopColor={p.cielo[1]} /></linearGradient></defs>
      <rect width="300" height="120" fill={`url(#${id})`} />
      <circle className="tur-sol" cx="190" cy="78" r="30" fill={p.sol} />
      <path className="tur-ala" d="M70 34 q6 -6 12 0 q6 -6 12 0" fill="none" stroke="#06142a" strokeOpacity=".5" strokeWidth="2" strokeLinecap="round" />
      <rect y="80" width="300" height="40" fill={p.mar} />
      <path d="M0 92 q25 -6 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V120 H0Z" fill={p.mar2} fillOpacity=".85" />
      <path d="M120 120 C 170 100 230 96 300 98 V120Z" fill="#f6d58e" />
      <Palma x={276} y={112} s={.13} inclina={-8} color="#06142a" />
      <Palma x={252} y={116} s={.09} inclina={12} retraso={1} color="#06142a" />
    </svg>
  );
}
