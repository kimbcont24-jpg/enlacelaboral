/**
 * Menú lateral del panel de empresas.
 * - Indicador que se desliza hasta la opción activa (no salta: viaja).
 * - Cada grupo tiene su color (azul, lila, amarillo, verde agua), como fichas de color.
 * - Modo compacto (solo íconos, con globos de ayuda); se recuerda en este dispositivo. Atajo: tecla «[».
 * - Figuras geométricas suaves de fondo (círculo, cuarto de círculo, aro).
 */
import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { BadgeCheck, Bell, BellOff, ChevronRight, ChevronsLeft, ExternalLink, LogOut, type LucideIcon } from "lucide-react";

import { Logo, LogoMarca } from "@/components/site/Logo";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { useIndiceAtraccion } from "@/components/panel/Cabina";
import type { Seccion } from "@/components/panel/contexto";

export type ItemMenu = { id: Seccion; label: string; Icono: LucideIcon; badge?: number };
export type GrupoMenu = { titulo: string; color: string; items: ItemMenu[] };

const CLAVE = "panel-menu-compacto";
export function useMenuCompacto() {
  const [compacto, setCompacto] = useState(false);
  useEffect(() => { try { setCompacto(localStorage.getItem(CLAVE) === "1"); } catch { /* sin almacenamiento */ } }, []);
  const cambiar = useCallback((v?: boolean) => setCompacto((x) => {
    const n = v ?? !x;
    try { localStorage.setItem(CLAVE, n ? "1" : "0"); } catch { /* nada */ }
    return n;
  }), []);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "[" && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); cambiar(); }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [cambiar]);
  return [compacto, cambiar] as const;
}

type Props = {
  compacto: boolean;
  onCompacto: () => void;
  empresa: { nombre: string; verificada: boolean };
  yo: { correo: string; dueno: boolean };
  seccion: Seccion;
  grupos: GrupoMenu[];
  ir: (s: Seccion) => void;
  avisos: NotificationPermission | "no";
  onAvisos: () => void;
  onSalir: () => void;
};

export function MenuLateral({ compacto, onCompacto, empresa, yo, seccion, grupos, ir, avisos, onAvisos, onSalir }: Props) {
  const lista = useRef<HTMLDivElement>(null);
  const botones = useRef<Map<Seccion, HTMLButtonElement>>(new Map());
  const [marca, setMarca] = useState<{ y: number; h: number; color: string } | null>(null);
  const [globo, setGlobo] = useState<{ texto: string; y: number } | null>(null);

  const activo = grupos.find((g) => g.items.some((i) => i.id === seccion));

  // Mide la opción activa y mueve el indicador hasta ella.
  const medir = useCallback(() => {
    const b = botones.current.get(seccion);
    if (!b || !lista.current) return setMarca(null);
    setMarca({ y: b.offsetTop, h: b.offsetHeight, color: activo?.color ?? "#8ec1ff" });
  }, [seccion, activo?.color]);
  useLayoutEffect(() => { medir(); }, [medir, compacto, grupos.length]);
  useEffect(() => {
    if (!lista.current || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => medir());
    ro.observe(lista.current);
    return () => ro.disconnect();
  }, [medir]);
  useEffect(() => { botones.current.get(seccion)?.scrollIntoView({ block: "nearest" }); }, [seccion]);

  const mostrar = (texto: string, el: HTMLElement) => {
    if (!compacto) return;
    const r = el.getBoundingClientRect();
    setGlobo({ texto, y: r.top + r.height / 2 });
  };

  return (
    <aside data-compacto={compacto ? "" : undefined} className="pnl-lateral isolate fixed inset-y-0 left-0 z-40 hidden flex-col text-white transition-[width] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] print:!hidden lg:flex" style={{ width: compacto ? "5.25rem" : "17.5rem" }} onMouseLeave={() => setGlobo(null)}>
      {/* Figuras de fondo */}
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-72 w-full" viewBox="0 0 280 288" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
        <circle cx="250" cy="250" r="70" fill="none" stroke="#a98bff" strokeOpacity=".18" strokeWidth="14" />
        <path d="M0 288 V198 A90 90 0 0 1 90 288 Z" fill="#ffc93c" fillOpacity=".09" />
      </svg>

      <div className={`relative flex h-16 shrink-0 items-center ${compacto ? "justify-center px-0" : "px-6"}`}>
        {compacto ? <Link to="/" aria-label="Enlace Laboral, inicio" className="pnl-foco grid size-10 place-items-center rounded-xl"><LogoMarca invertido className="h-7 w-auto" /></Link> : <Logo invertido tamano="text-[19px]" />}
      </div>

      {/* Botón para encoger o abrir el menú */}
      <button type="button" onClick={onCompacto} aria-label={compacto ? "Abrir el menú" : "Hacer el menú compacto"} title={compacto ? "Abrir el menú ( [ )" : "Menú compacto ( [ )"} className="pnl-foco absolute -right-3.5 top-[4.6rem] z-10 grid size-7 place-items-center rounded-full bg-white text-[#0a2f5c] shadow-[0_6px_16px_-6px_rgb(0_0_0/0.5)] ring-1 ring-black/5 transition hover:scale-110">
        <ChevronsLeft className={`size-4 transition-transform duration-300 ${compacto ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      <TarjetaEmpresa compacto={compacto} nombre={empresa.nombre} verificada={empresa.verificada} onEmpresa={() => ir("empresa")} onIndice={() => ir("inicio")} onGlobo={mostrar} />

      <nav className="pnl-scroll relative mt-3 flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4" aria-label="Panel" onScroll={() => setGlobo(null)}>
        <div ref={lista} className="relative">
          {/* Indicador que viaja */}
          {marca && (
            <span aria-hidden="true" className="pnl-marca pointer-events-none absolute inset-x-0 rounded-xl" style={{ transform: `translateY(${marca.y}px)`, height: marca.h, ["--mc" as string]: marca.color } as CSSProperties} />
          )}
          {grupos.map((g) => (
            <div key={g.titulo} className="relative mt-4 first:mt-1">
              {compacto
                ? <span className="mx-auto mb-2 block h-px w-8 rounded-full" style={{ background: `${g.color}55` }} aria-hidden="true" />
                : <p className="flex items-center gap-2 px-3 pb-1.5 text-[11.5px] font-semibold text-white/45"><span className="h-2.5 w-1 rounded-full" style={{ background: g.color }} aria-hidden="true" />{g.titulo}</p>}
              <ul className="space-y-0.5">
                {g.items.map(({ id, label, Icono, badge }) => {
                  const es = seccion === id;
                  return (
                    <li key={id}>
                      <button
                        ref={(el) => { if (el) botones.current.set(id, el); else botones.current.delete(id); }}
                        type="button"
                        onClick={() => ir(id)}
                        onMouseEnter={(e) => mostrar(badge ? `${label} (${badge})` : label, e.currentTarget)}
                        onFocus={(e) => mostrar(label, e.currentTarget)}
                        onBlur={() => setGlobo(null)}
                        aria-current={es ? "page" : undefined}
                        aria-label={compacto ? (badge ? `${label}, ${badge} nuevos` : label) : undefined}
                        style={{ ["--gc" as string]: g.color } as CSSProperties}
                        className={`pnl-item group relative z-[1] flex h-11 w-full items-center gap-3 rounded-xl text-[14px] font-semibold ${compacto ? "justify-center px-0" : "px-2"} ${es ? "text-white" : "text-white/70 hover:text-white"}`}
                      >
                        <span className="pnl-ficha relative grid size-8 shrink-0 place-items-center rounded-[10px]">
                          <Icono className="size-[17px]" aria-hidden="true" />
                          {!!badge && compacto && <span className={`absolute -right-1.5 -top-1.5 min-w-[17px] rounded-full px-1 text-center text-[9.5px] font-bold leading-[17px] ring-2 ring-[#082850] ${id === "agenda" ? "bg-[#ffc93c] text-[#3d2c00]" : "bg-[#2b7cff] text-white"}`}>{badge > 99 ? "99+" : badge}</span>}
                        </span>
                        {!compacto && <span className="flex-1 truncate text-left">{label}</span>}
                        {!!badge && !compacto && (
                          <span className={`relative min-w-6 rounded-full px-1.5 py-px text-center text-[11px] font-bold tabular-nums ${id === "agenda" ? "bg-[#ffc93c] text-[#3d2c00]" : "bg-[#2b7cff] text-white"}`}>
                            {id === "candidatos" && <span className="pnl-pulso absolute inset-0 rounded-full" aria-hidden="true" />}
                            <span className="relative">{badge > 99 ? "99+" : badge}</span>
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <div className={`relative border-t border-white/[0.08] p-3 ${compacto ? "space-y-1" : ""}`}>
        <button type="button" onClick={onAvisos} onMouseEnter={(e) => mostrar(avisos === "granted" ? "Avisos activos" : "Activar avisos", e.currentTarget)} aria-label={avisos === "granted" ? "Avisos activos" : "Activar avisos"} className={`pnl-foco flex w-full items-center gap-3 rounded-xl py-2.5 text-left text-[13px] text-white/75 hover:bg-white/[0.06] ${compacto ? "justify-center px-0" : "px-3"}`}>
          {avisos === "granted" ? <Bell className="size-4 text-[#8ec1ff]" aria-hidden="true" /> : <BellOff className="size-4" aria-hidden="true" />}
          {!compacto && <>
            <span className="flex-1">{avisos === "granted" ? "Avisos activos" : "Activar avisos"}</span>
            <span className={`relative h-5 w-9 rounded-full transition-colors ${avisos === "granted" ? "bg-[#2b7cff]" : "bg-white/15"}`} aria-hidden="true"><span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-all ${avisos === "granted" ? "left-[18px]" : "left-0.5"}`} /></span>
          </>}
        </button>
        {compacto ? (
          <>
            <Link to="/" aria-label="Ver la página de empleos" onMouseEnter={(e) => mostrar("Ver la página de empleos", e.currentTarget)} className="pnl-foco mx-auto grid size-10 place-items-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white"><ExternalLink className="size-4" /></Link>
            <button type="button" onClick={onSalir} aria-label="Salir" onMouseEnter={(e) => mostrar("Salir", e.currentTarget)} className="pnl-foco mx-auto grid size-10 place-items-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white"><LogOut className="size-4" /></button>
          </>
        ) : (
          <div className="mt-1 flex items-center gap-2.5 rounded-xl px-2 py-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#a98bff] to-[#2b7cff] text-[12px] font-bold uppercase text-white">{(yo.correo || "?").slice(0, 1)}</span>
            <span className="min-w-0 flex-1"><span className="block truncate text-[12.5px] font-semibold text-white/90">{yo.correo.split("@")[0] || "Mi cuenta"}</span><span className="block truncate text-[11px] text-white/45">{yo.dueno ? "Dueña de la cuenta" : "Equipo"}</span></span>
            <Link to="/" title="Ver la página de empleos" aria-label="Ver la página de empleos" className="pnl-foco grid size-8 place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white"><ExternalLink className="size-4" /></Link>
            <button type="button" onClick={onSalir} title="Salir" aria-label="Salir" className="pnl-foco grid size-8 place-items-center rounded-lg text-white/60 hover:bg-white/10 hover:text-white"><LogOut className="size-4" /></button>
          </div>
        )}
      </div>

      {/* Globo de ayuda en modo compacto */}
      {compacto && globo && (
        <span role="tooltip" className="pnl-globo pointer-events-none fixed left-[5.9rem] z-50 -translate-y-1/2 whitespace-nowrap rounded-lg bg-[#0a1f3d] px-2.5 py-1.5 text-[12.5px] font-semibold text-white shadow-[0_10px_30px_-10px_rgb(0_0_0/0.6)] ring-1 ring-white/10" style={{ top: globo.y }}>{globo.texto}</span>
      )}
    </aside>
  );
}

/** Empresa e Índice de atracción, siempre a la vista. */
function TarjetaEmpresa({ compacto, nombre, verificada, onEmpresa, onIndice, onGlobo }: { compacto: boolean; nombre: string; verificada: boolean; onEmpresa: () => void; onIndice: () => void; onGlobo: (t: string, el: HTMLElement) => void }) {
  const { indice } = useIndiceAtraccion();
  const color = indice >= 75 ? "#5fd49a" : indice >= 50 ? "#8ec5ff" : "#ffc93c";
  const banda = indice >= 75 ? "Muy atractiva" : indice >= 50 ? "Atractiva" : "Puede mejorar";
  if (compacto) {
    return (
      <button type="button" onClick={onIndice} onMouseEnter={(e) => onGlobo(`${nombre}: índice ${indice}/100`, e.currentTarget)} aria-label={`${nombre}. Índice de atracción ${indice} de 100`} className="pnl-foco pnl-anillo relative mx-auto grid size-12 place-items-center rounded-full" style={{ ["--v" as string]: indice, ["--c" as string]: color } as CSSProperties}>
        <span className="grid size-10 place-items-center rounded-full bg-[#0a2a52]"><EmpresaAvatar nombre={nombre} className="size-8 text-sm" claro /></span>
      </button>
    );
  }
  return (
    <div className="pnl-vidrio relative mx-3 rounded-2xl p-3">
      <button type="button" onClick={onEmpresa} className="pnl-foco flex w-full items-center gap-3 rounded-xl text-left" title="Ver y editar mi empresa">
        <EmpresaAvatar nombre={nombre} className="size-10 text-base" claro />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-bold leading-tight">{nombre}</span>
          {verificada
            ? <span className="mt-0.5 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#a6f0c8]"><BadgeCheck className="size-3.5" aria-hidden="true" />Verificada</span>
            : <span className="mt-0.5 block text-[11.5px] text-[#ffe08a]">Verificación en proceso</span>}
        </span>
      </button>
      <button type="button" onClick={onIndice} className="pnl-foco group mt-3 flex w-full items-center gap-3 rounded-xl bg-black/15 p-2.5 text-left transition hover:bg-black/25" title="Índice de atracción: qué tan atractiva se ve tu empresa para los candidatos">
        <span className="pnl-anillo grid size-10 shrink-0 place-items-center rounded-full" style={{ ["--v" as string]: indice, ["--c" as string]: color } as CSSProperties}>
          <span className="grid size-[32px] place-items-center rounded-full bg-[#0a2a52] font-display text-[12px] font-extrabold tabular-nums">{indice}</span>
        </span>
        <span className="min-w-0 flex-1"><span className="block text-[12px] font-semibold text-white/85">Índice de atracción</span><span className="block text-[11.5px] font-semibold" style={{ color }}>{banda}</span></span>
        <ChevronRight className="size-4 text-white/40 transition group-hover:translate-x-0.5 group-hover:text-white/80" aria-hidden="true" />
      </button>
    </div>
  );
}
