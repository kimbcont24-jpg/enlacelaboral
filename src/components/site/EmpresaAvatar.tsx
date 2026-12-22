import { useState, type ReactNode } from "react";
import { Lock } from "lucide-react";
import { SimboloEstado } from "@/components/site/SelloEstado";
import { esInstitucionEstado } from "@/lib/colecciones";
import { slug } from "@/lib/empleos";
import { useLogos } from "@/lib/logos-empresas";

const COLORES = ["#0a2f5c", "#0f7a43", "#7a3b0f", "#5b2a86", "#0b6e7a", "#a1274a"];

/** Logo de la empresa si lo subió; si no, el edificio público (instituciones del Estado) o su inicial sobre un color fijo. */
export function EmpresaAvatar({ nombre, className = "size-12 text-xl", claro = false, estado }: { nombre: string; className?: string; claro?: boolean; /** Ya se sabe que es una institución del Estado. */ estado?: boolean }) {
  const limpio = nombre.trim();
  const sinDato = !limpio || limpio === "Empresa no indicada";
  const inicial = sinDato ? <Lock className="size-[45%]" strokeWidth={2.4} /> : (limpio.match(/[\p{L}\p{N}]/u)?.[0] ?? "?").toUpperCase();
  let h = 0;
  for (const ch of limpio) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const color = sinDato ? "#8a95a6" : COLORES[h % COLORES.length];
  const { data: logos } = useLogos();
  const [falla, setFalla] = useState<string | null>(null);
  const logo = sinDato || /confidencial/i.test(limpio) ? undefined : logos?.[slug(limpio)];
  if (logo && falla !== logo) return <LogoCirculo src={logo} className={className} onError={() => setFalla(logo)} />;
  if (!sinDato && (estado ?? esInstitucionEstado(limpio))) {
    return (
      <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-2xl ${claro ? "bg-white text-[#0a2f5c] shadow-lg" : "bg-[#0a2f5c] text-[#ffd84d]"} ${className}`}>
        <SimboloEstado className="size-[58%]" />
      </span>
    );
  }
  // Sin logo: cuadrado de color. El aro se reserva para quien sube el suyo.
  return (
    <span aria-hidden="true" style={claro ? { color } : { backgroundColor: color }} className={`grid shrink-0 place-items-center rounded-2xl font-extrabold ${claro ? "bg-white shadow-lg" : "text-white"} ${className}`}>
      {inicial}
    </span>
  );
}

/** Marco redondo de la marca: aro amarillo y azul, con un borde blanco por dentro. */
function Marco({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span aria-hidden="true" className={`block shrink-0 rounded-full bg-gradient-to-br from-[#ffd84d] to-[#5aa0ff] p-[3px] shadow-md ${className}`}>
      <span className="block size-full rounded-full bg-white p-[2px]">{children}</span>
    </span>
  );
}

/** Los logos cuadrados llenan el círculo; los alargados se muestran completos, sin recortar. */
export function LogoCirculo({ src, className, onError }: { src: string; className: string; onError?: () => void }) {
  const [cuadrado, setCuadrado] = useState(false);
  const medir = (img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalHeight) setCuadrado(Math.abs(img.naturalWidth / img.naturalHeight - 1) < 0.1);
  };
  return (
    <Marco className={className}>
      <span className="block size-full overflow-hidden rounded-full">
        <img ref={medir} src={src} alt="" loading="lazy" decoding="async" onLoad={(e) => medir(e.currentTarget)} onError={onError} className={`size-full ${cuadrado ? "object-cover" : "object-contain p-[6%]"}`} />
      </span>
    </Marco>
  );
}
