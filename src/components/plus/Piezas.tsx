import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Check, Copy, MapPin, Wallet } from "lucide-react";
import { toast } from "sonner";

import { ROLES, rolDe } from "@/lib/cv-ayuda";
import { cvVacio, type CV } from "@/lib/cv";
import { nombreEmpresa } from "@/lib/presentar";
import type { Elegida } from "@/lib/plus-motor";
import type { Vacante } from "@/lib/vacantes";

/** Encaje en un anillo que se dibuja. */
export function Anillo({ pct, px = 56, claro = false }: { pct: number; px?: number; claro?: boolean }) {
  const r = 42, c = 2 * Math.PI * r;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: px, height: px }} role="img" aria-label={`Encaje estimado: ${pct} de 100`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="9" stroke={claro ? "rgb(255 255 255 / .18)" : "#e9e1ff"} />
        <circle key={pct} cx="50" cy="50" r={r} fill="none" strokeWidth="9" strokeLinecap="round" stroke={claro ? "#ffd84d" : "#5b2fc7"} strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} className="pl-anillo" style={{ "--c": c } as CSSProperties} />
      </svg>
      <span className="font-extrabold tabular-nums leading-none" style={{ fontSize: px * 0.27 }}>{pct}%</span>
    </span>
  );
}

export const empresaVisible = (job: Pick<Vacante, "empresa">) => nombreEmpresa(job.empresa);

/** Una vacante elegida, como una ficha de papel. */
export function Ficha({ x, className = "", style, activa, onClick, razones = 2 }: { x: Elegida; className?: string; style?: CSSProperties; activa?: boolean; onClick?: () => void; razones?: number }) {
  const C = onClick ? "button" : "div";
  return (
    <C {...(onClick ? { type: "button" as const, onClick, "aria-pressed": activa } : {})} className={`pl-ficha ${activa ? "is-activa" : ""} ${className}`} style={style}>
      <span className="flex items-start gap-3.5">
        <Anillo pct={x.pct} px={54} />
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-extrabold leading-snug text-[#1c1140]">{x.job.titulo}</span>
          <span className="block truncate text-sm text-[#625a7d]">{empresaVisible(x.job)}</span>
          <span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[13px] font-semibold text-[#443a66]">
            <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden="true" /> {x.job.provincia}</span>
            {x.job.salarioMin > 0 && <span className="inline-flex items-center gap-1"><Wallet className="size-3.5" aria-hidden="true" /> {x.job.salario}</span>}
          </span>
        </span>
      </span>
      {razones > 0 && <span className="mt-3 block border-t border-[#ece5ff] pt-2.5 text-sm leading-relaxed text-[#443a66]">{x.porque.slice(0, razones).join(" ")}</span>}
    </C>
  );
}

export async function copiar(t: string, aviso = "Copiado") {
  try { await navigator.clipboard.writeText(t); toast.success(aviso); return true; } catch { toast.error("No se pudo copiar. Selecciona el texto y cópialo."); return false; }
}
export function BotonCopiar({ texto, children = "Copiar", className = "" }: { texto: string; children?: ReactNode; className?: string }) {
  const [ok, setOk] = useState(false);
  return <button type="button" onClick={() => void copiar(texto).then((r) => { if (r) { setOk(true); window.setTimeout(() => setOk(false), 1800); } })} className={`pl-btn-claro ${className}`}>{ok ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />} {ok ? "Copiado" : children}</button>;
}

/** Marca `is-in` cuando el bloque entra en pantalla. Sin JavaScript o con movimiento reducido, todo se ve desde el principio. */
export function useAlVer<T extends HTMLElement>(margen = "0px 0px -12% 0px") {
  const ref = useRef<T>(null);
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setVisto(true); return; }
    el.classList.add("pl-espera");
    const io = new IntersectionObserver((e) => { if (e.some((o) => o.isIntersecting)) { setVisto(true); io.disconnect(); } }, { rootMargin: margen, threshold: 0.08 });
    io.observe(el);
    return () => io.disconnect();
  }, [margen]);
  return { ref, visto, clase: visto ? "is-in" : "" };
}

/** Número que sube hasta su valor. */
export function Cuenta({ n }: { n: number }) {
  const [v, setV] = useState(n);
  const antes = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(n); return; }
    const de = antes.current, t0 = performance.now(); let raf = 0; antes.current = n;
    const paso = (t: number) => { const k = Math.max(0, Math.min(1, (t - t0) / 700)); setV(Math.round(de + (n - de) * (1 - (1 - k) ** 3))); if (k < 1) raf = requestAnimationFrame(paso); };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [n]);
  return <span className="tabular-nums">{v}</span>;
}

/** Llena los espacios de las sugerencias («[número]») con datos inventados; la frase que siga con un espacio no se usa. */
const conDatos = (t: string) => {
  let n = 0;
  const l = t.replace(/\[número\] de \[número\] meses/g, "10 de 12 meses").replace(/\[número\](?= (?:gerentes|máquinas)|\D*años)/g, "3").replace(/\[número\]/g, () => (n++ ? "12" : "20")).replace(/\[tiempo\]/g, "seis meses").replace(/\[X\]/g, "3").replace(/\[nivel\]/g, "intermedio")
    .replace(/\[porcentaje\]/g, /satisfacción|primera llamada|diaria|promoción/i.test(t) ? "95 %" : /defectos/i.test(t) ? "2 %" : "15 %");
  return l.split(/(?<=\.)\s+/).filter((f) => !/\[/.test(f)).join(" ");
};
/** CV inventado para enseñar cómo queda, según el puesto que la persona escriba. Siempre se dice que es un ejemplo. */
export function cvDeEjemplo(puesto: string): CV {
  const rol = rolDe({ puesto, experiencia: [] }) ?? ROLES[0]!;
  return { ...cvVacio, nombre: "María Pérez", puesto, telefono: "809-555-0142", correo: "maria@ejemplo.com", ciudad: "Santo Domingo", resumen: rol.resumenes.map(conDatos).find(Boolean) ?? "", experiencia: [{ puesto, empresa: "Empresa de Ejemplo", desde: "Ene 2023", hasta: "Actual", logros: rol.logros.map(conDatos).filter(Boolean).slice(0, 3).join("\n") }], educacion: [{ titulo: "Bachiller", centro: "", anio: "2019" }], habilidades: rol.habilidades.slice(0, 7).join(", "), idiomas: "Español", cursos: [], referencias: true };
}
