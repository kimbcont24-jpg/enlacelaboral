import { categoria, enlaceSeguro } from "@/lib/blog";
import { FONDOS_BLOG, ilustracionDe } from "@/lib/blog-temas";
import { cn } from "@/lib/utils";

/**
 * Portada de un artículo. Si tiene foto, la muestra con un velo de color; si no, lleva la ilustración de su tema
 * (lib/blog-temas decide cuál y el marco toma su mismo color de fondo). `titulo` también es el texto alternativo.
 */
export function Tapa({ titulo, cat, portada, etiquetas, className, prioridad = false }: { titulo: string; cat: string; portada?: string | null; etiquetas?: string[] | null; className?: string; prioridad?: boolean }) {
  const src = portada ? enlaceSeguro(portada) : null;
  const id = ilustracionDe(titulo, cat, etiquetas ?? []);
  return (
    <div role="img" aria-label={`Portada: ${titulo}`} className={cn("relative isolate overflow-hidden", className)} style={{ background: src ? "#1b0b33" : FONDOS_BLOG[id] }}>
      {src ? (
        <>
          <img src={src} alt="" loading={prioridad ? "eager" : "lazy"} fetchPriority={prioridad ? "high" : undefined} className="absolute inset-0 -z-10 size-full object-cover" />
          <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: "linear-gradient(180deg, transparent 30%, rgb(13 5 32 / .25) 100%)" }} />
        </>
      ) : <img src={`/ilustraciones/${id}.svg`} alt="" loading={prioridad ? "eager" : "lazy"} fetchPriority={prioridad ? "high" : undefined} className="absolute inset-0 size-full object-contain p-[3%]" />}
    </div>
  );
}

export function Etiqueta({ cat, claro = false, className }: { cat: string; claro?: boolean; className?: string }) {
  const c = categoria(cat);
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.12em]", claro ? "bg-white/12 text-white ring-1 ring-white/20" : "bg-white text-[#1b0b33] ring-1 ring-border", className)}>
      <span className="size-1.5 rounded-full" style={{ background: claro ? "#cc9cff" : c.color }} />{c.t}
    </span>
  );
}
