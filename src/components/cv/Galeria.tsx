import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Check, ChevronLeft, ChevronRight, Columns2, LayoutGrid, Rows3, Sparkles, X } from "lucide-react";

import { HojaCV } from "@/components/cv/Hojas";
import type { EstiloCV } from "@/components/cv/Estudio";
import { COLORES, disenoDe, GRUPOS, PLANTILLAS, recomendar, type Color, type Grupo, type Plantilla } from "@/lib/cv-disenos";
import type { CV } from "@/lib/cv";
import { enPromo, esDePlus } from "@/lib/plus";

export const TOTAL_DISENOS = PLANTILLAS.length;
/** Color que le toca a un diseño: el que eligió la persona o, si no ha elegido, el propio del diseño. */
export const colorPara = (id: Plantilla, estilo: EstiloCV): Color => (estilo.propio ? estilo.color : (disenoDe(id).color as Color));
export const conDiseno = (id: Plantilla, estilo: EstiloCV): EstiloCV => ({ ...estilo, plantilla: id, color: colorPara(id, estilo) });

/** Hoja en miniatura. Se dibuja solo cuando está por verse: así la galería abre rápido en el celular. */
const Miniatura = memo(function Miniatura({ cv, estilo }: { cv: CV; estilo: EstiloCV }) {
  const ref = useRef<HTMLDivElement>(null);
  const [s, setS] = useState(0);
  const [ver, setVer] = useState(false);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const ro = new ResizeObserver(() => setS(m.clientWidth / 794));
    ro.observe(m);
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setVer(true); io.disconnect(); } }, { rootMargin: "300px" });
    io.observe(m);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);
  return (
    <div ref={ref} className="cvg-mini" style={{ "--s": s } as CSSProperties} aria-hidden="true">
      {ver && s > 0 && <div><HojaCV cv={cv} plantilla={estilo.plantilla} color={estilo.color} fuente={estilo.fuente} /></div>}
    </div>
  );
});

function Tarjeta({ id, cv, estilo, onElegir }: { id: Plantilla; cv: CV; estilo: EstiloCV; onElegir: (e: EstiloCV) => void }) {
  const d = disenoDe(id), puesto = estilo.plantilla === id, color = colorPara(id, estilo);
  const suyo = useMemo<EstiloCV>(() => ({ plantilla: id, color, fuente: estilo.fuente }), [id, color, estilo.fuente]);
  return (
    <button type="button" onClick={() => onElegir(conDiseno(id, estilo))} aria-pressed={puesto} className="cvg-tarjeta group">
      <span className="cvg-marco"><Miniatura cv={cv} estilo={suyo} />{puesto && <span className="cvg-puesto"><Check className="size-3.5" /> En uso</span>}</span>
      <span className="mt-3 block text-[15px] font-extrabold leading-tight">{d.t}{esDePlus(id) && <span className="ml-2 inline-block rounded-full bg-[#ece5ff] px-2 py-0.5 align-[1px] text-xs font-extrabold text-[#4c22b0]">{enPromo() ? "Plus, gratis por ahora" : "Plus"}</span>}</span>
      <span className="mt-0.5 block text-[13px] leading-snug text-muted-foreground">{d.ideal}</span>
      <span className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-[#1557c4]">{d.col === 1 ? <><Rows3 className="size-3.5" /> Una columna</> : <><Columns2 className="size-3.5" /> Dos columnas</>}</span>
    </button>
  );
}

export function PuntosColor({ estilo, onEstilo, claro = false }: { estilo: EstiloCV; onEstilo: (e: EstiloCV) => void; claro?: boolean }) {
  return (
    <div className="flex flex-wrap items-center sm:gap-1" role="group" aria-label="Color del CV">
      {COLORES.map((c) => (
        <button key={c.id} type="button" onClick={() => onEstilo({ ...estilo, color: c.id, propio: true })} aria-pressed={estilo.color === c.id} aria-label={c.t} title={c.t} className="grid size-8 place-items-center rounded-full">
          <span className={`block size-6 rounded-full ring-2 ring-offset-2 transition-transform ${claro ? "ring-offset-surface" : "ring-offset-[#0a2f5c]"} ${estilo.color === c.id ? `scale-110 ${claro ? "ring-[#1d6ff2]" : "ring-white"}` : claro ? "ring-transparent" : "ring-white/25"}`} style={{ backgroundColor: c.c }} />
        </button>
      ))}
    </div>
  );
}

type Filtro = Grupo | "todos" | "ti" | "una";

export function Galeria({ cv, muestra, estilo, onElegir }: { cv: CV; muestra: CV; estilo: EstiloCV; onElegir: (e: EstiloCV) => void }) {
  const rec = useMemo(() => recomendar(cv), [cv]);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const hoja = cv.nombre.trim() ? cv : muestra;
  const ids: Plantilla[] = filtro === "ti" && rec ? rec.ids : PLANTILLAS.filter((p) => filtro === "todos" || filtro === "ti" || (filtro === "una" ? p.col === 1 : (p.grupos as readonly Grupo[]).includes(filtro))).map((p) => p.id);
  const chips: { id: Filtro; t: string }[] = [{ id: "todos", t: `Todos (${TOTAL_DISENOS})` }, ...(rec ? [{ id: "ti" as const, t: "Para ti" }] : []), { id: "una", t: "Una columna" }, ...GRUPOS];
  return (
    <div>
      <div className="cve-pasos -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filtrar diseños">
        {chips.map((c) => <button key={c.id} type="button" onClick={() => setFiltro(c.id)} aria-pressed={filtro === c.id} className={`inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-sm font-bold transition-colors ${filtro === c.id ? "bg-[#0a2f5c] text-white" : "bg-secondary text-foreground hover:bg-[#dfe8f5]"}`}>{c.id === "ti" && <Sparkles className="size-4" />}{c.t}</button>)}
      </div>
      <p className="mt-3 min-h-5 text-sm text-muted-foreground" aria-live="polite">
        {filtro === "una" ? "La lectura más segura para portales de empleo y filtros automáticos." : filtro === "ti" && rec ? `${rec.porque}: estos tres te quedan bien.` : hoja === muestra ? "Se muestran con un CV de ejemplo. Toca uno para usarlo con tus datos." : "Se muestran con tus propios datos. Lo que escribiste no cambia."}
      </p>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 xl:grid-cols-5">
        {ids.map((id) => <li key={id}><Tarjeta id={id} cv={hoja} estilo={estilo} onElegir={onElegir} /></li>)}
      </ul>
    </div>
  );
}

/** Tres sugerencias según lo escrito (o las tres más versátiles). */
export function Sugeridos({ cv, muestra, estilo, onElegir }: { cv: CV; muestra: CV; estilo: EstiloCV; onElegir: (e: EstiloCV) => void }) {
  const rec = useMemo(() => recomendar(cv), [cv]);
  const ids = rec?.ids ?? (["clasico", "moderno", "minimal"] as Plantilla[]);
  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground">{rec ? `${rec.porque}. Te sugerimos:` : "Para empezar, estos tres sirven para casi todo:"}</p>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">{ids.map((id, i) => <li key={id} className={i === 2 ? "max-sm:hidden" : ""}><Tarjeta id={id} cv={cv.nombre.trim() ? cv : muestra} estilo={estilo} onElegir={onElegir} /></li>)}</ul>
    </div>
  );
}

export function ModalGaleria({ onCerrar, estilo, onEstilo, ...p }: { cv: CV; muestra: CV; estilo: EstiloCV; onEstilo: (e: EstiloCV) => void; onCerrar: () => void }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previo = document.activeElement as HTMLElement | null;
    const t = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); };
    document.addEventListener("keydown", t);
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    caja.current?.focus();
    return () => { document.removeEventListener("keydown", t); document.body.style.overflow = o; previo?.focus?.(); };
  }, [onCerrar]);
  return (
    <div ref={caja} tabIndex={-1} className="no-print fixed inset-0 z-[80] flex flex-col bg-surface outline-none" role="dialog" aria-modal="true" aria-label="Elige el diseño de tu CV">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border px-4 py-3 sm:px-8">
        <h2 className="font-display text-lg font-extrabold tracking-tight sm:text-xl">Elige tu diseño</h2>
        <div className="order-3 w-full sm:order-none sm:ml-auto sm:w-auto"><PuntosColor estilo={estilo} onEstilo={onEstilo} claro /></div>
        <button type="button" onClick={onCerrar} className="ml-auto inline-flex h-11 items-center gap-1.5 rounded-xl border border-border px-4 text-sm font-bold hover:border-[#1d6ff2] sm:ml-0"><X className="size-4" /> Cerrar</button>
      </div>
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-8"><div className="mx-auto max-w-[88rem] pb-10"><Galeria {...p} estilo={estilo} onElegir={(e) => { onEstilo(e); onCerrar(); }} /></div></div>
    </div>
  );
}

/** Cambio rápido pegado a la vista previa: anterior / siguiente, todos y color. */
export function CambioRapido({ estilo, onEstilo, onVerTodos }: { estilo: EstiloCV; onEstilo: (e: EstiloCV) => void; onVerTodos: () => void }) {
  const i = PLANTILLAS.findIndex((p) => p.id === estilo.plantilla), d = disenoDe(estilo.plantilla);
  const mover = (n: number) => onEstilo(conDiseno(PLANTILLAS[(i + n + TOTAL_DISENOS) % TOTAL_DISENOS]!.id, estilo));
  const flecha = "grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20";
  return (
    <div className="no-print mb-3 space-y-2.5">
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => mover(-1)} aria-label="Diseño anterior" className={flecha}><ChevronLeft className="size-5" /></button>
        <div className="min-w-0 flex-1 text-center text-white" aria-live="polite"><p className="text-[15px] font-extrabold leading-tight">{d.t}</p><p className="truncate text-xs text-white/75">{d.ideal}</p></div>
        <button type="button" onClick={() => mover(1)} aria-label="Diseño siguiente" className={flecha}><ChevronRight className="size-5" /></button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PuntosColor estilo={estilo} onEstilo={onEstilo} />
        <button type="button" onClick={onVerTodos} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#ffd84d] px-3.5 text-[13px] font-extrabold text-[#0a2f5c] transition-transform hover:-translate-y-0.5"><LayoutGrid className="size-4" /> Ver los {TOTAL_DISENOS} diseños</button>
      </div>
    </div>
  );
}

/** La colección completa, dentro de la página. */
export function Coleccion(p: { cv: CV; muestra: CV; estilo: EstiloCV; onElegir: (e: EstiloCV) => void }) {
  return (
    <section id="disenos" className="no-print mt-16 scroll-mt-24" aria-labelledby="cvg-t">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2 id="cvg-t" className="max-w-3xl text-balance font-display text-2xl font-extrabold tracking-tight md:text-[1.9rem]">{TOTAL_DISENOS} diseños, según el puesto que buscas</h2>
        <p className="max-w-md text-[15px] leading-relaxed text-muted-foreground">Todos salen con texto de verdad, títulos que Gestión Humana reconoce y sin barras ni estrellas de nivel, que no dicen nada concreto.</p>
      </div>
      <div className="mt-6"><Galeria {...p} /></div>
      <div className="mt-10 grid gap-6 rounded-3xl bg-secondary/70 p-6 sm:grid-cols-2 sm:p-8">
        <div><h3 className="flex items-center gap-2 font-extrabold"><Rows3 className="size-5 text-[#1557c4]" /> Una columna</h3><p className="mt-1.5 text-[15px] leading-relaxed text-foreground/80">Si vas a subir el CV a un portal o a la página de una empresa grande. Los programas que filtran CV leen de arriba hacia abajo y aquí no se confunden.</p></div>
        <div><h3 className="flex items-center gap-2 font-extrabold"><Columns2 className="size-5 text-[#1557c4]" /> Dos columnas</h3><p className="mt-1.5 text-[15px] leading-relaxed text-foreground/80">Si se lo mandas directo a una persona por correo o WhatsApp, o lo llevas impreso. Se ve de un vistazo, pero algunos programas mezclan las columnas.</p></div>
      </div>
    </section>
  );
}

