/**
 * Enlace Salud · diseño «Credenciales» (19 dic 2026, opción 1 que eligió Kim entre tres maquetas).
 * Noche azul profundo con rejilla de monitor, un latido luminoso que cruza la portada y credenciales de hospital
 * por profesión. Sin dibujos tipo caricatura (Kim los rechazó: nada de hospital, ambulancia ni cápsulas).
 */

export const SA = { noche: "#061826", menta: "#2ee6c1", cielo: "#7fd8ff", coral: "#ff6b6b", tinta: "#0b2535" };

/** Trazo de electrocardiograma: plano, latido, plano… (se repite a lo ancho). */
export function ecg(ancho: number, y: number, paso = 240, alto = 1) {
  let d = `M0 ${y}`;
  for (let x = 0; x < ancho; x += paso) {
    d += ` L${x + 70} ${y} L${x + 84} ${y - 10 * alto} L${x + 96} ${y} L${x + 112} ${y} L${x + 122} ${y + 16 * alto} L${x + 136} ${y - 70 * alto} L${x + 150} ${y + 30 * alto} L${x + 162} ${y} L${x + 186} ${y} L${x + 204} ${y - 13 * alto} L${x + 222} ${y} L${x + paso} ${y}`;
  }
  return d;
}

/** Un solo latido grande en medio de una línea plana (el de la portada). */
const LATIDO = "M0 150 H1180 l18 -24 l14 24 h30 l14 40 l22 -150 l22 190 l18 -80 h40 l20 -20 l20 20 H1440";

/** Latido luminoso que cruza la portada (va detrás del contenido). */
export function LatidoPortada({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 260" preserveAspectRatio="none" className={className}>
      <defs>
        <filter id="sa-brillo" x="-5%" y="-50%" width="110%" height="200%"><feGaussianBlur stdDeviation="5" /></filter>
        <linearGradient id="sa-linea" x1="0" x2="1"><stop offset="0" stopColor={SA.menta} stopOpacity="0" /><stop offset=".3" stopColor={SA.menta} /><stop offset="1" stopColor={SA.cielo} /></linearGradient>
      </defs>
      <path d={LATIDO} fill="none" stroke="url(#sa-linea)" strokeWidth="10" filter="url(#sa-brillo)" opacity=".55" vectorEffect="non-scaling-stroke" />
      <path d={LATIDO} fill="none" stroke="url(#sa-linea)" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <path d={LATIDO} fill="none" stroke="#eafffa" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" pathLength={1000} className="sa-pulso-trazo" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ---------------------------- Marca Enlace Salud ---------------------------- */

/** Símbolo: cuadrado redondeado en degradado menta → cielo con una cruz blanca y un latido. */
/**
 * Ícono de Enlace Salud (20 dic 2026, opción A elegida por Kim): corazón de línea fina con el latido adentro.
 * `oscuro` para fondos oscuros (menta y celeste); sin él, tonos fuertes para fondos claros (sello, alertas, chips).
 */
export function SimboloSalud({ className, x, y, size, oscuro = false }: { className?: string; x?: number; y?: number; size?: number; oscuro?: boolean }) {
  const corazon = oscuro ? "#2ee6c1" : "#0f8b8d";
  const pulso = oscuro ? "#7fd8ff" : "#2563eb";
  return (
    <svg aria-hidden="true" viewBox="0 0 120 120" className={className} x={x} y={y} width={size} height={size}>
      <path d="M60 102 C20 76 10 56 10 39 C10 22 22 12 36 12 C47 12 55 18 60 27 C65 18 73 12 84 12 C98 12 110 22 110 39 C110 56 100 76 60 102Z" fill="none" stroke={corazon} strokeWidth="7" strokeLinejoin="round" />
      <path d="M22 57h22l7-12 10 24 8-16 5 4h24" fill="none" stroke={pulso} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LogoSalud({ claro = false, className = "" }: { claro?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <SimboloSalud oscuro={claro} className={`size-10 shrink-0 md:size-11 ${claro ? "drop-shadow-[0_0_14px_rgba(46,230,193,.55)]" : ""}`} />
      <span className={`text-2xl tracking-tight md:text-[1.7rem] ${claro ? "text-white" : "text-[#0b2535]"}`}><span className="font-light">Enlace </span><span className="font-extrabold">Salud</span></span>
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
      <defs><path id={`${id}-curva`} d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0" /></defs>
      <circle cx="100" cy="100" r="98" fill={aliado ? SA.menta : "#ffffff"} />
      <circle cx="100" cy="100" r="88" fill="none" stroke={SA.noche} strokeOpacity=".5" strokeWidth="1.5" strokeDasharray={aliado ? "2 5" : "1 0"} />
      <g className={gira ? "fx-orbit" : undefined}>
        <text fill={SA.noche} fontSize={fs} fontWeight="800" letterSpacing={fs * .16}><textPath href={`#${id}-curva`}>{texto}</textPath></text>
      </g>
      <SimboloSalud x={58} y={58} size={84} />
    </svg>
  );
}

/** Colores de la franja de cada tipo de institución (los mismos de las credenciales). */
export const COLOR_TIPO: Record<string, [string, string]> = {
  hospitales: ["#0f8b8d", "#2ee6c1"], laboratorios: ["#2563eb", "#7fd8ff"], farmacias: ["#16a34a", "#6ee7a8"],
  odontologia: ["#0891b2", "#67e8f9"], estetica: ["#9333ea", "#d8b4fe"], cuidado: ["#d9485f", "#ff8a7a"], ars: ["#475569", "#94a3b8"], otros: ["#0f8b8d", "#7fd8ff"],
};

/** Cabecera de la tarjeta de cada institución: petróleo (25 dic, combina con la portada de día y de noche) con rejilla, latido luminoso del color de su tipo. */
export function PostalSalud({ tipo, className }: { tipo: string; className?: string }) {
  const [a, b] = COLOR_TIPO[tipo] ?? COLOR_TIPO.otros!;
  const id = `sa-postal-${tipo}`;
  return (
    <svg aria-hidden="true" viewBox="0 0 300 120" preserveAspectRatio="xMidYMid slice" className={className}>
      <defs>
        <radialGradient id={`${id}-f`} cx="75%" cy="30%" r="90%"><stop offset="0" stopColor="#14707a" /><stop offset="1" stopColor="#07333b" /></radialGradient>
        <linearGradient id={`${id}-l`} x1="0" x2="1"><stop offset="0" stopColor={a} stopOpacity="0" /><stop offset=".35" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient>
        <pattern id={`${id}-r`} width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke={SA.menta} strokeOpacity=".09" /></pattern>
      </defs>
      <rect width="300" height="120" fill={`url(#${id}-f)`} />
      <rect width="300" height="120" fill={`url(#${id}-r)`} />
      <path d={ecg(300, 74, 150, .55)} fill="none" stroke={`url(#${id}-l)`} strokeWidth="6" opacity=".35" style={{ filter: "blur(3px)" }} />
      <path d={ecg(300, 74, 150, .55)} fill="none" stroke={`url(#${id}-l)`} strokeWidth="2.2" strokeLinejoin="round" />
      <rect y="0" width="300" height="5" fill={`url(#${id}-l)`} />
    </svg>
  );
}

/** Portada del perfil de una institución: misma noche con rejilla y latido. */
export function EscenaSaludCompacta({ className }: { className?: string }) {
  return (
    <div className={className} style={{ background: "radial-gradient(70% 90% at 78% 30%, #0d3b4f 0%, #061826 65%)" }}>
      <div aria-hidden="true" className="absolute inset-0" style={{ backgroundImage: "linear-gradient(#2ee6c11a 1px, transparent 1px), linear-gradient(90deg, #2ee6c11a 1px, transparent 1px)", backgroundSize: "44px 44px" }} />
      <LatidoPortada className="absolute inset-x-0 top-1/3 h-1/2 w-full" />
    </div>
  );
}
