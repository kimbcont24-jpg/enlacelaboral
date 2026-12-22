import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Star, X } from "lucide-react";
import { toast } from "sonner";

import { etapaDe, iniciales } from "@/lib/panel";

/**
 * Piezas del panel de empresas (rediseño del 22 dic 2026).
 * Reglas: letra de 14 px o más, botones de 44 px o más, y cada color significa una sola cosa:
 *   amarillo = alguien te espera · azul = lo que puedes hacer · verde = WhatsApp o ya contratado · morado = entrevista · rojo = venció o no cumple.
 */

/* ───────── Botones y campos ───────── */

const base = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-bold transition-colors disabled:pointer-events-none disabled:opacity-50";
export const btnPrimario = `${base} bg-[#1d6ff2] text-white hover:bg-[#155fd4]`;
export const btnLinea = `${base} border border-[#14213a]/20 bg-surface text-foreground hover:border-[#1d6ff2] hover:text-[#1557c4]`;
export const btnWhats = `${base} bg-[#15803d] text-white hover:bg-[#116b33]`;
/** Morado = entrevista: abrir la guía, puntuar, comparar resultados. */
export const btnMorado = `${base} bg-[#7c3aed] text-white hover:bg-[#6a2cd8]`;
export const btnTexto = "inline-flex min-h-11 items-center gap-1.5 text-[15px] font-bold text-[#1557c4] underline-offset-4 hover:underline";
export const campoPanel = "h-12 w-full rounded-xl border border-[#14213a]/20 bg-surface px-3.5 text-base outline-none placeholder:text-muted-foreground/80 focus:border-[#1d6ff2] focus:ring-2 focus:ring-[#1d6ff2]/20";
/** Lista para elegir: mismo campo, con su flecha separada del borde. */
export const campoLista = `${campoPanel} pnl-lista`;
export const rotulo = "mb-1.5 block text-[15px] font-bold";
/** Hoja blanca: el único marco del panel. */
export const hoja = "rounded-2xl border border-border bg-surface";

/* ───────── Personas ───────── */

const TINTES = ["#dbe8fd", "#fff0b8", "#d8f0e2", "#e9e3fb", "#fde4d9"];

export function Persona({ nombre, className = "size-11 text-[15px]" }: { nombre: string; className?: string }) {
  let h = 0;
  for (const ch of nombre) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return <span aria-hidden="true" style={{ backgroundColor: TINTES[h % TINTES.length] }} className={`grid shrink-0 place-items-center rounded-full font-extrabold text-[#0a2f5c] ${className}`}>{iniciales(nombre)}</span>;
}

export function EtapaPill({ etapa, className = "" }: { etapa: string; className?: string }) {
  const e = etapaDe(etapa);
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[13px] font-bold ${e.tono} ${className}`}>{e.corto}</span>;
}

export function Estrellas({ valor, onCambio, tam = "size-6" }: { valor: number | null; onCambio?: (v: number | null) => void; tam?: string }) {
  const v = valor ?? 0;
  if (!onCambio) {
    if (!v) return null;
    return <span role="img" className="inline-flex items-center gap-0.5 text-[#c98a00]" aria-label={`${v} de 5 estrellas`}>{Array.from({ length: v }, (_, i) => <Star key={i} className="size-3.5 fill-current" />)}</span>;
  }
  return (
    <span className="inline-flex items-center" role="radiogroup" aria-label="Tu calificación">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={v === n} aria-label={`${n} de 5`} onClick={() => onCambio(v === n ? null : n)} className="grid size-9 place-items-center text-[#c98a00]">
          <Star className={`${tam} ${n <= v ? "fill-current" : "fill-transparent text-muted-foreground/45"}`} />
        </button>
      ))}
    </span>
  );
}

/* ───────── Encabezados y vacíos ───────── */

export function Titulo({ titulo, sub, children }: { titulo: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="text-balance font-display text-[1.45rem] font-extrabold leading-tight tracking-tight sm:text-[1.75rem]">{titulo}</h1>
        {sub && <p className="mt-1.5 max-w-2xl text-pretty text-[15px] text-muted-foreground">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

/** Título de una parte de la sección (Equipo dentro de Mi empresa, Jornadas dentro de Vacantes…). */
export function Subtitulo({ titulo, sub, children }: { titulo: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0"><h2 className="text-xl font-extrabold leading-tight">{titulo}</h2>{sub && <p className="mt-1 max-w-2xl text-pretty text-[15px] text-muted-foreground">{sub}</p>}</div>
      {children}
    </div>
  );
}

export function Vacio({ titulo, texto, children }: { titulo: string; texto: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#14213a]/20 px-6 py-12 text-center">
      <p className="text-xl font-extrabold">{titulo}</p>
      <p className="mx-auto mt-2 max-w-md text-[15px] text-muted-foreground">{texto}</p>
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

/** Pestañas de una sección. En celular se deslizan hacia los lados. */
export function Pestanas<T extends string>({ opciones, activa, onCambio, etiqueta }: { opciones: { id: T; t: string; n?: number; alerta?: boolean }[]; activa: T; onCambio: (id: T) => void; etiqueta: string }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => { caja.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "center" }); }, [activa]);
  return (
    <div ref={caja} role="tablist" aria-label={etiqueta} className="relative -mx-4 flex gap-1 overflow-x-auto border-b border-border px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      {opciones.map((o) => {
        const si = o.id === activa;
        return (
          <button key={o.id} type="button" role="tab" aria-selected={si} onClick={() => onCambio(o.id)} className={`relative inline-flex min-h-12 shrink-0 items-center gap-2 px-3 text-[15px] font-bold transition-colors after:absolute after:inset-x-2 after:-bottom-px after:h-[3px] after:rounded-full ${si ? "text-foreground after:bg-[#1d6ff2]" : "text-muted-foreground hover:text-foreground"}`}>
            {o.t}
            {o.n !== undefined && <span className={`min-w-6 rounded-full px-1.5 text-center text-[13px] tabular-nums ${o.alerta && o.n > 0 ? "bg-[#ffd84d] text-[#3d2f00]" : "bg-[#14213a]/[0.07] text-foreground/80"}`}>{o.n.toLocaleString("es-DO")}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ───────── Ventanas y menús ───────── */

/** Hasta dónde llega lo que se queda pegado arriba en computadora: la barra (64 px) y un respiro. */
export const TOPE = 80;

let encima = 0;
/** La página de atrás no se mueve mientras hay algo encima. Quien se desplaza en este sitio es <html>; con <body> no hacía efecto. */
export function fijarFondo() {
  const h = document.documentElement;
  if (encima++ === 0) {
    const barra = window.innerWidth - h.clientWidth; // sin esto, al quitarse la barra la página daría un brinco
    h.style.overflow = "hidden";
    if (barra > 0) h.style.paddingRight = `${barra}px`;
  }
  let suelto = false;
  return () => { if (suelto) return; suelto = true; if (--encima === 0) { h.style.overflow = ""; h.style.paddingRight = ""; } };
}

/** Ventana del panel: centrada en computadora, desde abajo en celular. Esc o tocar fuera la cierra. */
export function Dialogo({ titulo, sub, onCerrar, children, ancho = "max-w-lg" }: { titulo: string; sub?: ReactNode; onCerrar: () => void; children: ReactNode; ancho?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const cerrar = useRef(onCerrar);
  cerrar.current = onCerrar;
  useEffect(() => {
    // Lo que se avisó antes no tapa la ventana que se acaba de abrir.
    toast.dismiss();
    const antes = document.activeElement as HTMLElement | null;
    const soltar = fijarFondo();
    caja.current?.focus({ preventScroll: true });
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); cerrar.current(); }
      if (e.key !== "Tab" || !caja.current) return;
      const f = [...caja.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex="0"]')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const [uno, ultimo] = [f[0]!, f[f.length - 1]!];
      if (e.shiftKey && (document.activeElement === uno || document.activeElement === caja.current)) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); uno.focus(); }
    };
    document.addEventListener("keydown", tecla, true);
    return () => { document.removeEventListener("keydown", tecla, true); soltar(); antes?.focus?.({ preventScroll: true }); };
  }, []);
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-4">
      <button type="button" tabIndex={-1} aria-label="Cerrar" onClick={onCerrar} className="absolute inset-0 cursor-default bg-[#071a33]/55" />
      <div ref={caja} tabIndex={-1} role="dialog" aria-modal="true" aria-label={titulo} className={`vista-entra relative flex max-h-[92dvh] w-full sm:max-h-[calc(100dvh-2rem)] ${ancho} flex-col rounded-t-3xl bg-surface shadow-[0_30px_70px_-20px_rgb(7_26_51/0.6)] outline-none sm:rounded-3xl`}>
        <header className="flex items-start gap-3 px-5 pb-3 pt-5 sm:px-6 sm:pt-6">
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-extrabold leading-snug">{titulo}</h2>
            {sub && <p className="mt-0.5 text-[15px] text-muted-foreground">{sub}</p>}
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
        </header>
        <div className="overflow-y-auto px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:px-6 sm:pb-6">{children}</div>
      </div>
    </div>
  );
}

/** Pie de una ventana: el botón principal siempre a la vista, aunque la pantalla sea bajita y haya que bajar para ver el resto. */
export const pieVentana = "sticky -bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-10 sm:-bottom-6 -mx-5 -mb-[calc(1.25rem+env(safe-area-inset-bottom))] border-t border-border bg-surface px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 sm:-mx-6 sm:-mb-6 sm:rounded-b-3xl sm:px-6 sm:py-3";

export type Opcion = { t: string; d?: string; I?: React.ComponentType<{ className?: string }>; f?: () => void; href?: string; aviso?: number; peligro?: boolean; marcada?: boolean };

/** Botón que abre una lista de acciones. Se cierra al elegir, al tocar fuera o con Esc. En celular la lista sube desde abajo. */
export function Menu({ boton, claseBoton, etiqueta, grupos, arriba, className = "", lado = "right" }: { boton: ReactNode; claseBoton: string; etiqueta: string; grupos: Opcion[][]; arriba?: ReactNode; className?: string; lado?: "left" | "right" }) {
  const [abierto, setAbierto] = useState(false);
  const [y, setY] = useState<number>();
  const grande = useGrande();
  const caja = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const disparador = useRef<HTMLButtonElement>(null);
  const abrir = () => {
    if (!abierto) toast.dismiss();
    setAbierto((x) => !x);
  };
  const cerrar = useCallback((foco = false) => { setAbierto(false); if (foco) disparador.current?.focus(); }, []);
  useEffect(() => (abierto && !grande ? fijarFondo() : undefined), [abierto, grande]);
  // Debajo del botón; si no cabe, encima; y si tampoco (laptops bajitas), se sube lo justo para que se vea entera.
  useLayoutEffect(() => {
    const b = disparador.current?.getBoundingClientRect(), alto = lista.current?.offsetHeight ?? 0;
    if (!abierto || !grande || !b) return;
    const sobra = b.bottom + 8 + alto - (window.innerHeight - 8);
    setY(sobra <= 0 ? b.height + 8 : b.top - 16 >= alto ? -alto - 8 : b.height + 8 - sobra);
  }, [abierto, grande]);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => { if (!caja.current?.contains(e.target as Node) && !lista.current?.contains(e.target as Node)) cerrar(); };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); cerrar(true); return; }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      const xs = [...(lista.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
      if (!xs.length) return;
      e.preventDefault();
      const i = xs.indexOf(document.activeElement as HTMLElement);
      xs[(i + (e.key === "ArrowDown" ? 1 : -1) + xs.length) % xs.length]!.focus();
    };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla, true);
    return () => { document.removeEventListener("pointerdown", fuera); document.removeEventListener("keydown", tecla, true); };
  }, [abierto, cerrar]);
  const enSuSitio = (x: ReactNode) => (grande ? x : createPortal(<div className="fixed inset-0 z-[80] flex items-end"><button type="button" tabIndex={-1} aria-label="Cerrar" onClick={() => cerrar()} className="absolute inset-0 cursor-default bg-[#071a33]/55" />{x}</div>, document.body));
  const clase = (o: Opcion) => `flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-[15px] font-semibold hover:bg-secondary focus-visible:bg-secondary ${o.peligro ? "text-destructive" : ""}`;
  return (
    <div ref={caja} className={`relative ${className}`}>
      <button ref={disparador} type="button" aria-haspopup="menu" aria-expanded={abierto} aria-label={etiqueta} onClick={abrir} className={claseBoton}>{boton}</button>
      {abierto && enSuSitio(
        <div ref={lista} role="menu" aria-label={etiqueta} style={grande ? { top: y } : undefined} className={grande
          ? `vista-entra absolute z-50 max-h-[calc(100dvh-1rem)] w-72 overflow-y-auto rounded-2xl border border-border bg-surface p-1.5 text-foreground shadow-[0_24px_50px_-18px_rgb(7_26_51/0.45)] ${lado === "right" ? "right-0" : "left-0"}`
          : "vista-entra relative max-h-[86dvh] w-full overflow-y-auto rounded-t-3xl bg-surface px-3 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-4 text-foreground"}>
          {arriba}
          {grupos.filter((g) => g.length).map((g, i) => (
            <div key={i} className={i || arriba ? "mt-1.5 border-t border-border pt-1.5" : ""}>
              {g.map((o) => {
                const dentro = (
                  <>
                    {o.I && <o.I className="size-5 shrink-0 text-muted-foreground" />}
                    <span className="min-w-0 flex-1"><span className="block">{o.t}</span>{o.d && <span className="block text-[13px] font-normal leading-snug text-muted-foreground">{o.d}</span>}</span>
                    {!!o.aviso && <span className="rounded-full bg-[#ffd84d] px-2 text-[13px] font-bold tabular-nums text-[#3d2f00]">{o.aviso}</span>}
                  </>
                );
                return o.href
                  ? <a key={o.t} role="menuitem" href={o.href} target="_blank" rel="noopener noreferrer" onClick={() => cerrar()} className={clase(o)}>{dentro}</a>
                  : <button key={o.t} type="button" role="menuitem" onClick={() => { cerrar(); o.f?.(); }} className={clase(o)}>{dentro}</button>;
              })}
            </div>
          ))}
        </div>,
      )}
    </div>
  );
}

/** Interruptor de encendido y apagado, con su explicación al lado. */
export function Interruptor({ activo, onCambio, t, d, disabled }: { activo: boolean; onCambio: (v: boolean) => void; t: string; d?: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={activo} disabled={disabled} onClick={() => onCambio(!activo)} className="flex min-h-11 w-full items-start justify-between gap-4 text-left disabled:opacity-60">
      <span className="min-w-0"><span className="block text-[15px] font-bold">{t}</span>{d && <span className="mt-0.5 block text-sm text-muted-foreground">{d}</span>}</span>
      <span aria-hidden="true" className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-colors ${activo ? "bg-[#1d6ff2]" : "bg-[#14213a]/25"}`}><span className={`absolute top-1 size-5 rounded-full bg-white shadow transition-[left] ${activo ? "left-6" : "left-1"}`} /></span>
    </button>
  );
}

/** Opciones que se tocan (una o varias). */
export function Chip({ activa, onClick, children }: { activa: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={activa} onClick={onClick} className={`min-h-11 rounded-full border px-4 text-[15px] font-semibold transition-colors ${activa ? "border-[#1d6ff2] bg-[#1d6ff2] text-white" : "border-[#14213a]/20 bg-surface hover:border-[#1d6ff2] hover:text-[#1557c4]"}`}>{children}</button>;
}

/* ───────── Pantalla ───────── */

const consulta = "(min-width: 1024px)";
const suscribir = (f: () => void) => { const m = window.matchMedia(consulta); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
/** true en computadora (1024 px o más): dos columnas; en celular, una cosa a la vez. */
export const useGrande = () => useSyncExternalStore(suscribir, () => window.matchMedia(consulta).matches, () => true);

/** Tarjetas grises mientras cargan los datos: la página no brinca cuando llegan. */
export function Esqueleto({ filas = 4 }: { filas?: number }) {
  return (
    <div role="status" aria-label="Cargando" className="animate-pulse space-y-4 motion-reduce:animate-none">
      <div className="h-8 w-2/3 max-w-md rounded-lg bg-[#14213a]/10" />
      <div className={`${hoja} divide-y divide-border`}>
        {Array.from({ length: filas }, (_, i) => <div key={i} className="flex items-center gap-4 p-5"><span className="size-11 rounded-full bg-[#14213a]/10" /><span className="flex-1 space-y-2"><span className="block h-4 w-1/3 rounded bg-[#14213a]/10" /><span className="block h-3 w-1/2 rounded bg-[#14213a]/[0.07]" /></span></div>)}
      </div>
    </div>
  );
}
