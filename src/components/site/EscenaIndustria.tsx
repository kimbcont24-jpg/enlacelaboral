/**
 * Enlace Industria (/industria, 19 dic 2026): escena de un parque industrial al amanecer, dibujada en SVG (sin fotos):
 * naves con techo de sierra y ventanas encendidas, chimeneas con vapor, engranajes que giran, contenedores con grúa,
 * correa transportadora con cajas y un montacargas. También la marca: símbolo, logo, sello «Empresa aliada» y postales por parque.
 * Las animaciones (ind-*) están en styles.css y se detienen con «reducir movimiento».
 */

/** Contorno de un engranaje centrado en (0,0). */
function engranaje(r: number, dientes: number, alto = r * .18): string {
  const pts: string[] = [];
  const paso = (Math.PI * 2) / dientes;
  for (let i = 0; i < dientes; i++) {
    const a = i * paso;
    const angs = [a, a + paso * .18, a + paso * .32, a + paso * .5, a + paso * .68, a + paso * .82];
    const radios = [r - alto, r - alto, r, r, r - alto, r - alto];
    angs.forEach((t, k) => pts.push(`${(Math.cos(t) * radios[k]!).toFixed(1)} ${(Math.sin(t) * radios[k]!).toFixed(1)}`));
  }
  return `M${pts.join(" L")}Z`;
}

export function Engranaje({ x, y, r, dientes, color, hueco = "#041a33", reverso = false, lento = false }: { x: number; y: number; r: number; dientes: number; color: string; hueco?: string; reverso?: boolean; lento?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={`ind-gira${reverso ? " ind-reverso" : ""}${lento ? " ind-lento" : ""}`}>
        <path d={engranaje(r, dientes)} fill={color} />
        <circle r={r * .42} fill={hueco} />
        <circle r={r * .16} fill={color} />
        {[0, 60, 120].map((g) => <rect key={g} x={-r * .05} y={-r * .62} width={r * .1} height={r * 1.24} fill={color} transform={`rotate(${g})`} />)}
      </g>
    </g>
  );
}

const TECHO = (x: number, y: number, n: number, w = 60, h = 40) => `M${x} ${y} ` + Array.from({ length: n }, () => `l${w} ${-h} v${h}`).join(" ") + ` V${y + 400} H${x}Z`;
const CAJAS = Array.from({ length: 7 }, (_, i) => -160 + i * 160);

export function EscenaIndustria({ className, compacta = false }: { className?: string; compacta?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox={compacta ? "0 360 1440 540" : "0 0 1440 900"} preserveAspectRatio={compacta ? "xMaxYMid slice" : "xMaxYMax meet"} className={className}>
      <defs>
        <linearGradient id="ind-cielo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#06142a" /><stop offset=".42" stopColor="#0a2f5c" /><stop offset=".6" stopColor="#3b4f8f" /><stop offset=".72" stopColor="#ff9f43" />
        </linearGradient>
        <radialGradient id="ind-brillo" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffd84d" stopOpacity=".6" /><stop offset="1" stopColor="#ff9f43" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="1440" height="900" fill="url(#ind-cielo)" />
      {[[120, 70], [340, 140], [560, 60], [760, 120], [930, 50], [1180, 90], [1360, 160], [250, 260], [680, 230], [1290, 40]].map(([cx, cy], i) => (
        <circle key={i} className="tur-estrella" cx={cx} cy={cy} r={i % 3 ? 1.6 : 2.4} fill="#fff" style={{ animationDelay: `${(i * .7) % 4}s` }} />
      ))}
      {/* Sol que sale y montañas */}
      <circle cx="380" cy="640" r="380" fill="url(#ind-brillo)" />
      <circle className="tur-sol" cx="380" cy="640" r="105" fill="#ffd84d" />
      <path d="M0 640 L120 560 L230 610 L360 520 L500 600 L640 540 L780 610 L900 560 L1040 620 L1200 570 L1440 630 V680 H0Z" fill="#0b2a52" />

      {/* Suelo y vía */}
      <rect y="660" width="1440" height="240" fill="#0a1f3d" />
      <path className="ind-via" d="M0 842 H1440" stroke="#ffd84d" strokeOpacity=".7" strokeWidth="5" strokeDasharray="44 30" />

      {/* Contenedores con grúa */}
      <g>
        {[[600, 612, "#1d6ff2"], [690, 612, "#c2410c"], [600, 566, "#0f7a43"], [690, 566, "#ffd84d"], [645, 520, "#8fc1ff"]].map(([x, y, c], i) => (
          <g key={i}><rect x={x as number} y={y as number} width="86" height="44" fill={c as string} />{[14, 28, 42, 56, 70].map((d) => <rect key={d} x={(x as number) + d} y={(y as number) + 5} width="3" height="34" fill="#06142a" fillOpacity=".25" />)}</g>
        ))}
        <path d="M566 660 V400 H800 V660 M582 660 V416 M784 660 V416" fill="none" stroke="#041a33" strokeWidth="10" />
        <g className="ind-grua"><path d="M612 404 h44 v10 h-44z" fill="#ffd84d" /><path d="M634 414 V478" stroke="#041a33" strokeWidth="3" /><path d="M624 478 h20 l-10 14z" fill="#041a33" /></g>
      </g>

      {/* Naves con techo de sierra y ventanas */}
      <path d={TECHO(900, 470, 7)} fill="#041a33" />
      <rect x="780" y="540" width="130" height="130" fill="#06203f" /><rect x="808" y="586" width="74" height="84" fill="#0a2f5c" />
      {[0, 1, 2, 3].map((f) => [0, 1, 2, 3, 4, 5, 6, 7, 8].map((c) => (
        <rect key={`${f}-${c}`} className="ind-ventana" x={928 + c * 44} y={490 + f * 34} width="22" height="16" rx="2" fill="#ffd84d" style={{ animationDelay: `${((f * 9 + c) * .37) % 5}s` }} />
      )))}
      {/* Chimeneas con vapor */}
      {[[1340, 330, 34], [1390, 380, 28]].map(([x, y, w], i) => (
        <g key={i}>
          <rect x={x} y={y} width={w} height={670 - y} fill="#041a33" />
          <rect x={x} y={y + 18} width={w} height="10" fill="#ffd84d" /><rect x={x} y={y + 40} width={w} height="6" fill="#ffd84d" fillOpacity=".6" />
          {[0, 1, 2].map((k) => <circle key={k} className="ind-vapor" cx={x + w / 2} cy={y - 10} r={16 + k * 4} fill="#dbe7f7" style={{ animationDelay: `${i * .8 + k * 1.3}s` }} />)}
        </g>
      ))}
      {/* Engranajes en la fachada */}
      <Engranaje x={1080} y={600} r={58} dientes={12} color="#ffd84d" />
      <Engranaje x={1157} y={636} r={34} dientes={8} color="#8fc1ff" reverso />
      <Engranaje x={1222} y={598} r={26} dientes={7} color="#ffd84d" lento />

      {/* Correa transportadora con cajas */}
      <g>
        <rect x="0" y="770" width="760" height="18" rx="9" fill="#06142a" />
        {Array.from({ length: 13 }, (_, i) => <Engranaje key={i} x={20 + i * 60} y={779} r={8} dientes={6} color="#3b4f8f" hueco="#06142a" />)}
        <g className="ind-cajas">
          {CAJAS.map((x) => <g key={x}><rect x={x + 30} y="724" width="62" height="46" rx="3" fill="#e0ad55" /><rect x={x + 58} y="724" width="6" height="46" fill="#b9853a" /><rect x={x + 30} y="736" width="62" height="4" fill="#b9853a" fillOpacity=".6" /></g>)}
        </g>
        <path d="M40 788 V860 M720 788 V860" stroke="#06142a" strokeWidth="10" />
      </g>

      {/* Montacargas */}
      <g className="ind-montacargas">
        <rect x="0" y="790" width="70" height="34" rx="6" fill="#ffd84d" /><path d="M14 790 V758 H52 L58 790" fill="none" stroke="#041a33" strokeWidth="6" />
        <path d="M74 760 V826 M74 822 H112" stroke="#041a33" strokeWidth="6" /><rect x="80" y="784" width="36" height="34" fill="#e0ad55" />
        <circle cx="16" cy="828" r="11" fill="#041a33" /><circle cx="56" cy="828" r="11" fill="#041a33" />
      </g>
    </svg>
  );
}

/* ---------------------------- Marca Enlace Industria ---------------------------- */

/** Símbolo: engranaje amarillo con una nave industrial dentro. */
export function SimboloIndustria({ className, x, y, size }: { className?: string; x?: number; y?: number; size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 120" className={className} x={x} y={y} width={size} height={size}>
      <circle cx="60" cy="60" r="58" fill="#0a2f5c" />
      <g transform="translate(60 60)"><g className="ind-gira ind-lento"><path d={engranaje(44, 12, 8)} fill="#ffd84d" /></g></g>
      <circle cx="60" cy="60" r="28" fill="#0a2f5c" />
      <path d="M40 76 V60 l8 -6 v6 l8 -6 v6 l8 -6 v6 h8 V44 h6 v32Z" fill="#fff" />
      <circle cx="60" cy="60" r="56" fill="none" stroke="#ffd84d" strokeWidth="3" />
    </svg>
  );
}

export function LogoIndustria({ claro = false, className = "" }: { claro?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <SimboloIndustria className="size-12 shrink-0 drop-shadow-[0_8px_18px_rgba(255,216,77,.35)] md:size-14" />
      <span className="flex flex-col leading-none">
        <span className={`text-[11px] font-extrabold uppercase tracking-[.3em] ${claro ? "text-white/70" : "text-[#3b4a63]"}`}>Enlace</span>
        <span className="mt-1 text-2xl font-extrabold tracking-tight md:text-[1.75rem]"><span className={claro ? "text-white" : "text-[#0a2f5c]"}>Indus</span><span className="text-[#ffd84d] [text-shadow:0_2px_0_rgba(10,47,92,.25)]">tria</span></span>
      </span>
    </span>
  );
}

/** Sello circular. Dorado «Empresa aliada» solo para empresas registradas; blanco «Enlace Industria» para cualquier empresa del sector. */
export function SelloIndustria({ className, gira = false, aliado = true }: { className?: string; gira?: boolean; aliado?: boolean }) {
  const texto = aliado ? "ENLACE INDUSTRIA · EMPRESA ALIADA · " : "ENLACE INDUSTRIA · EMPLEOS INDUSTRIALES · ";
  const fs = Math.min(17, 560 / texto.length);
  return (
    <svg aria-hidden="true" viewBox="0 0 200 200" className={className}>
      <defs><path id="ind-sello-curva" d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0" /></defs>
      <circle cx="100" cy="100" r="98" fill={aliado ? "#ffd84d" : "#ffffff"} />
      <circle cx="100" cy="100" r="90" fill="none" stroke={aliado ? "#0a2f5c" : "#1d6ff2"} strokeWidth="2" strokeDasharray={aliado ? "3 6" : "1 0"} />
      <g className={gira ? "fx-orbit" : undefined}>
        <text fill="#0a2f5c" fontSize={fs} fontWeight="800" letterSpacing={fs * .15}><textPath href="#ind-sello-curva">{texto}</textPath></text>
      </g>
      <SimboloIndustria x={40} y={40} size={120} />
    </svg>
  );
}

/** Colores de cada parque para las postales de las empresas. */
const POSTALES: Record<string, { cielo: [string, string]; sol: string; nave: string }> = {
  haina: { cielo: ["#0a2f5c", "#ff9f43"], sol: "#ffd84d", nave: "#041a33" },
  santiago: { cielo: ["#5b2a86", "#ff8fa3"], sol: "#ffd84d", nave: "#1a0f2e" },
  "las-americas": { cielo: ["#1d6ff2", "#8fc1ff"], sol: "#ffd84d", nave: "#0a2f5c" },
  "santo-domingo": { cielo: ["#a1274a", "#ffb36b"], sol: "#ffe08a", nave: "#2a0d18" },
  "san-pedro": { cielo: ["#0b6e7a", "#7fd6c9"], sol: "#ffd84d", nave: "#06303a" },
  "la-romana": { cielo: ["#0f7a43", "#9be3b4"], sol: "#ffd84d", nave: "#06301b" },
  cibao: { cielo: ["#b45309", "#ffd38a"], sol: "#fff3c4", nave: "#3a1d04" },
  otros: { cielo: ["#0a2f5c", "#5aa0ff"], sol: "#ffd84d", nave: "#041a33" },
};

/** Postal pequeña de una planta con los colores del parque (cabecera de la tarjeta de cada empresa). */
export function PostalIndustria({ parque, className }: { parque: string; className?: string }) {
  const p = POSTALES[parque] ?? POSTALES.otros!;
  const id = `ind-postal-${parque}`;
  return (
    <svg aria-hidden="true" viewBox="0 0 300 120" preserveAspectRatio="xMaxYMax slice" className={className}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={p.cielo[0]} /><stop offset="1" stopColor={p.cielo[1]} /></linearGradient></defs>
      <rect width="300" height="120" fill={`url(#${id})`} />
      <circle className="tur-sol" cx="90" cy="96" r="28" fill={p.sol} />
      <path d="M150 120 V84 l16 -12 v12 l16 -12 v12 l16 -12 v12 l16 -12 v12 h20 V120Z" fill={p.nave} />
      <rect x="252" y="48" width="12" height="72" fill={p.nave} /><rect x="252" y="56" width="12" height="4" fill={p.sol} />
      {[0, 1].map((k) => <circle key={k} className="ind-vapor" cx="258" cy="44" r={7 + k * 2} fill="#fff" style={{ animationDelay: `${k * 1.4}s` }} />)}
      <Engranaje x={206} y={100} r={13} dientes={8} color={p.sol} hueco={p.nave} />
      <rect y="112" width="300" height="8" fill={p.nave} />
    </svg>
  );
}
