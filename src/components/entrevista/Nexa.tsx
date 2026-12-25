import { LOGO_BROCHE, LOGO_CABEZA, LOGO_CUERPO, LOGO_MALETIN, LOGO_VIEWBOX } from "@/components/site/logo-paths";

/** Nexa de entrevistadora (25 dic 2026): SVG y CSS, sin imágenes. Habla, espera, anota mientras escucha y se alegra. */
export type Animo = "habla" | "espera" | "oye" | "feliz";

/** La diadema con micrófono que se pone para llamar por teléfono. */
const Diadema = () => <g>
  <rect x="-3" y="39" width="15" height="31" rx="7.5" fill="#ffd84d" /><rect x="88" y="39" width="15" height="31" rx="7.5" fill="#ffd84d" />
  <path d="M5 66 Q6 86 27 85" fill="none" stroke="#ffd84d" strokeWidth="4" strokeLinecap="round" /><rect x="24" y="79.5" width="15" height="10" rx="5" fill="#ffd84d" />
</g>;

function Cabeza({ animo, diadema }: { animo: Animo; diadema?: boolean }) {
  return <>
    {diadema && <path d="M4 50 C2 2 98 2 96 50" fill="none" stroke="#ffd84d" strokeWidth="6.5" strokeLinecap="round" />}
    <line x1="50" y1="22" x2="50" y2="9" stroke="#0a2f5c" strokeWidth="3.6" strokeLinecap="round" />
    <circle className="nx-senal" cx="50" cy="7" r="6" fill="none" stroke="#ffd84d" strokeWidth="2" /><circle cx="50" cy="7" r="6" fill="#ffd84d" />
    <rect x="1" y="42" width="13" height="25" rx="6.5" fill="#8ec1ff" /><rect x="86" y="42" width="13" height="25" rx="6.5" fill="#8ec1ff" />
    <rect x="8" y="20" width="84" height="68" rx="27" fill="#1d6ff2" /><path d="M20 40 Q24 27 40 26" fill="none" stroke="#8ec1ff" strokeOpacity=".7" strokeWidth="3.4" strokeLinecap="round" />
    <rect x="17" y="31" width="66" height="47" rx="18" fill="#071f40" />
    <g className="nx-mirada">
      {animo === "feliz" ? <g fill="none" stroke="#8ec1ff" strokeWidth="4" strokeLinecap="round"><path d="M31 52 Q37 42 43 52" /><path d="M57 52 Q63 42 69 52" /><path d="M39 62 Q50 73 61 62" /></g>
        : <><g className="nx-ojos" fill="#8ec1ff"><rect x="31" y="41" width="12" height="17" rx="6" /><rect x="57" y="41" width="12" height="17" rx="6" /></g>
          {animo === "habla" ? <ellipse className="nx-boca" cx="50" cy="68" rx="7" ry="4.5" fill="#8ec1ff" /> : <path d={animo === "oye" ? "M45 67 H55" : "M42 66 Q50 72 58 66"} fill="none" stroke="#8ec1ff" strokeWidth="3.4" strokeLinecap="round" />}</>}
    </g>
    {diadema && <Diadema />}
  </>;
}

export function Cara({ animo, diadema, className = "" }: { animo: Animo; diadema?: boolean; className?: string }) {
  return <svg viewBox="0 0 100 92" aria-hidden="true" focusable="false" data-animo={animo} className={`nx-cara block h-auto overflow-visible ${className}`}><Cabeza animo={animo} diadema={diadema} /></svg>;
}

/** De cuerpo entero hasta la cintura, para sentarla detrás de un escritorio. La parte de abajo queda tapada por la mesa. */
export function Nexa({ animo, diadema, className = "" }: { animo: Animo; diadema?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 170 172" aria-hidden="true" focusable="false" data-animo={animo} className={`nx-cara block overflow-visible ${className}`}>
      <rect x="46" y="86" width="78" height="100" rx="30" fill="#155fd4" />
      <path d="M52 108 Q34 122 40 146 Q44 156 60 152" fill="none" stroke="#1d6ff2" strokeWidth="14" strokeLinecap="round" />
      <g transform="translate(35 0)"><Cabeza animo={animo} diadema={diadema} /></g>
      <g className="nx-tabla">
        <rect x="55" y="108" width="60" height="72" rx="8" fill="#ffffff" /><rect x="73" y="102" width="24" height="11" rx="4" fill="#ffd84d" />
        <svg x="68" y="122" width="34" height="27" viewBox={LOGO_VIEWBOX}><path fill="#0a2f5c" d={LOGO_CABEZA} /><path fill="#0a2f5c" d={LOGO_CUERPO} /><path fill="#1d6ff2" d={LOGO_MALETIN} /><path fill="#1d6ff2" d={LOGO_BROCHE} /></svg>
        <circle cx="57" cy="150" r="8.5" fill="#8ec1ff" />
      </g>
      <g className="nx-brazo">
        <path d="M118 108 Q138 116 134 134 Q132 140 122 138" fill="none" stroke="#1d6ff2" strokeWidth="14" strokeLinecap="round" />
        <g className="nx-lapiz"><path d="M108 100 L122 136" stroke="#ffd84d" strokeWidth="5.5" strokeLinecap="round" /><path d="M107 97.500 L108.500 101.5" stroke="#e86fb0" strokeWidth="5.5" strokeLinecap="round" /></g>
        <circle cx="120" cy="136" r="8.5" fill="#8ec1ff" />
      </g>
    </svg>
  );
}
