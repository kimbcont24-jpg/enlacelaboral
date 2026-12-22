import { useState, type CSSProperties, type ReactNode } from "react";
import { Building2, House, Lock } from "lucide-react";
import { SimboloEstado } from "@/components/site/SelloEstado";
import { esInstitucionEstado } from "@/lib/colecciones";
import { slug } from "@/lib/empleos";
import { useLogos } from "@/lib/logos-empresas";
import { monograma, tamanoMonograma, tonoEmpresa } from "@/lib/monograma";
import { PARTICULAR } from "@/lib/vacantes";

/** Fondo suave que baja un poco de tono y letra fuerte de la misma familia, en el orden de `tonoEmpresa`. */
const TONOS = [
  { a: "#e9f1ff", b: "#cfe1ff", t: "#0f4aa8" }, // azul
  { a: "#e4f8ed", b: "#c3ecd6", t: "#0b6b3a" }, // verde
  { a: "#fff5d6", b: "#ffe291", t: "#7a5200" }, // amarillo
  { a: "#f2edff", b: "#dccfff", t: "#5b2fb0" }, // lila
  { a: "#e2f6fb", b: "#bfe8f2", t: "#0a5f78" }, // turquesa
  { a: "#ffecf1", b: "#ffd0dd", t: "#a5254f" }, // rosado
] as const;
const GRIS = { a: "#f1f4f8", b: "#dde4ed", t: "#556275" };

/** «Empresa de manufactura (confidencial)», «Restaurante (vía X)»: describe a la empresa, no la nombra. No lleva siglas. */
const sinNombre = (n: string) => /confidencial/i.test(n) || /^\s*(una\s+)?empresa\b/i.test(n) || (/\(\s*v[ií]a\s/i.test(n) && !/\s\p{Lu}/u.test(n.replace(/\(.*?\)/g, "").trim()));

/**
 * Ícono de la empresa: su logo si lo subió; si no, el edificio público (instituciones del Estado) o sus siglas
 * sobre un tono suave (21 dic 2026: las letras blancas sobre colores oscuros se veían feas).
 */
export function EmpresaAvatar({ nombre, className = "size-12", claro = false, estado }: { nombre: string; className?: string; /** Va sobre un fondo oscuro. */ claro?: boolean; /** Ya se sabe que es una institución del Estado. */ estado?: boolean }) {
  const limpio = nombre.trim();
  const sinDato = !limpio || limpio === "Empresa no indicada";
  const { data: logos } = useLogos();
  const [falla, setFalla] = useState<string | null>(null);
  const logo = sinDato || /confidencial/i.test(limpio) ? undefined : logos?.[slug(limpio)];
  if (logo && falla !== logo) return <LogoCirculo src={logo} className={className} onError={() => setFalla(logo)} />;

  if (!sinDato && (estado ?? esInstitucionEstado(limpio))) {
    return <Ficha className={className} claro={claro} estilo={claro ? { background: "#fff", color: "#0a2f5c" } : { background: "linear-gradient(150deg, #174b86, #0a2f5c)", color: "#ffd84d" }}><SimboloEstado className="size-[56%]" /></Ficha>;
  }
  const { a, b, t } = sinDato ? GRIS : TONOS[tonoEmpresa(limpio)]!;
  // El aro se reserva para quien sube su logo; aquí solo un borde fino del mismo tono.
  const estilo = { background: claro ? `linear-gradient(150deg, #fff 35%, ${b})` : `linear-gradient(150deg, ${a}, ${b})`, color: t, boxShadow: `inset 0 0 0 1px ${t}1f${claro ? ", 0 10px 20px -10px rgb(0 0 0 / .45)" : ""}` };
  const Icono = sinDato ? Lock : PARTICULAR.test(limpio) ? House : sinNombre(limpio) ? Building2 : null;
  if (Icono) return <Ficha className={className} estilo={estilo}><Icono className="size-[46%]" strokeWidth={2.2} /></Ficha>;
  const siglas = monograma(limpio);
  const letra = tamanoMonograma(siglas);
  return (
    <Ficha className={className} estilo={estilo}>
      {/* En SVG para que las siglas crezcan con el ícono, del más pequeño al del perfil. */}
      <svg viewBox="0 0 48 48" className="size-full"><text x="24" y={24 + letra * 0.375} textAnchor="middle" fill="currentColor" fontSize={letra} className="font-display font-extrabold tracking-[-0.02em]">{siglas}</text></svg>
    </Ficha>
  );
}

function Ficha({ className, estilo, claro, children }: { className: string; estilo: CSSProperties; claro?: boolean; children: ReactNode }) {
  return <span aria-hidden="true" style={estilo} className={`grid shrink-0 select-none place-items-center rounded-[30%] ${claro ? "shadow-lg" : ""} ${className}`}>{children}</span>;
}

/** Marco redondo de la marca: aro amarillo y azul. En los íconos pequeños es más fino, para que el logo se vea más grande. */
function Marco({ className, children }: { className: string; children: ReactNode }) {
  const grande = Number(className.match(/(?:^|\s)size-(\d+)/)?.[1] ?? 12) >= 20;
  return (
    <span aria-hidden="true" className={`block shrink-0 rounded-full bg-gradient-to-br from-[#ffd84d] to-[#5aa0ff] ${grande ? "p-[3px] shadow-md" : "p-[2px]"} ${className}`}>
      <span className={`block size-full rounded-full bg-white ${grande ? "p-[2px]" : ""}`}>{children}</span>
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
