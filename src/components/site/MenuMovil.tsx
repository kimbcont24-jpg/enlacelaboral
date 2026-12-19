import { useEffect, useRef, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, type LinkProps } from "@tanstack/react-router";
import {
  Accessibility, Activity, ArrowRight, Award, BadgeCheck, Bookmark, Building2, Calculator, CalendarDays, ChartColumn,
  ChevronDown, Compass, ChevronRight, FileText, Handshake, Layers, LayoutDashboard, Lightbulb, Map, Megaphone,
  MessagesSquare, Newspaper, Search, Sparkles, Wallet, X,
} from "lucide-react";

import { Logo } from "@/components/site/Logo";
import { cn } from "@/lib/utils";

/**
 * Menú del celular (rediseño 13 dic 2026).
 * Antes: una caja que caía debajo de la barra, sin desplazamiento (en teléfonos pequeños lo de abajo
 * quedaba fuera de alcance) y con 20 enlaces de texto en dos columnas apretadas.
 * Ahora: panel lateral a pantalla completa, con lo más usado arriba (buscar, Mi búsqueda, Mi CV, Banco),
 * pocas opciones visibles y el resto agrupado en tres secciones que se abren al tocarlas
 * (menos opciones a la vista = decisiones más rápidas), y el botón de publicar siempre fijo abajo.
 */
type Ruta = NonNullable<LinkProps["to"]>;
type Icono = ComponentType<{ className?: string; style?: React.CSSProperties }>;
type Opcion = { to: Ruta; label: string; icono: Icono; nota?: string };

const PRINCIPALES: Opcion[] = [
  { to: "/empresas-contratando", label: "Empresas contratando", icono: Building2, nota: "Directorio" },
  { to: "/jornadas", label: "Ferias de empleo", icono: CalendarDays, nota: "Próximas" },
  { to: "/alianzas", label: "Alianzas", icono: Handshake },
];

const GRUPOS: { id: string; titulo: string; linea: string; color: string; fondo: string; icono: Icono; opciones: Opcion[] }[] = [
  {
    id: "busca", titulo: "Busca", linea: "Otras formas de encontrar empleo", color: "#1d6ff2", fondo: "rgb(29 111 242 / .1)", icono: Compass,
    opciones: [
      { to: "/pulso", label: "El Pulso del empleo", icono: Activity },
      { to: "/descubrir", label: "Descubrir deslizando", icono: Layers },
      { to: "/explorar", label: "Mapa del empleo", icono: Map },
      { to: "/empleo-para-todos", label: "Empleo para todos", icono: Accessibility },
      { to: "/empresas-claras", label: "Empresas que publican claro", icono: BadgeCheck },
    ],
  },
  {
    id: "calcula", titulo: "Calcula", linea: "Salarios, datos y calculadoras", color: "#7c5cff", fondo: "rgb(124 92 255 / .1)", icono: Calculator,
    opciones: [
      { to: "/salarios", label: "Salarios", icono: Wallet },
      { to: "/observatorio", label: "Observatorio laboral", icono: ChartColumn },
      { to: "/herramientas", label: "Calculadoras y herramientas", icono: Calculator },
    ],
  },
  {
    id: "aprende", titulo: "Aprende", linea: "Entrevistas, consejos y blog", color: "#c98a00", fondo: "rgb(255 201 60 / .18)", icono: Lightbulb,
    opciones: [
      { to: "/entrevista", label: "Prepárate para tu entrevista", icono: MessagesSquare },
      { to: "/recursos", label: "Consejos", icono: Lightbulb },
      { to: "/blog", label: "Blog", icono: Newspaper },
      { to: "/insignias", label: "Insignias", icono: Award },
    ],
  },
];

export function MenuMovil({ abierto, onCerrar, total, guardadas, cuenta }: {
  abierto: boolean;
  onCerrar: () => void;
  total: number | null;
  guardadas: number;
  cuenta: { to: "/admin" | "/panel"; t: string } | null;
}) {
  const [montado, setMontado] = useState(false);
  const [visible, setVisible] = useState(false);
  const { pathname } = useLocation();
  const cerrarRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const grupoActual = GRUPOS.find((g) => g.opciones.some((o) => pathname.startsWith(o.to)))?.id ?? null;
  const [abiertoGrupo, setAbiertoGrupo] = useState<string | null>(grupoActual);

  useEffect(() => setMontado(true), []);

  // Entrada y salida con animación (se queda montado unos milisegundos al cerrar).
  const [enPantalla, setEnPantalla] = useState(false);
  useEffect(() => {
    if (abierto) {
      setEnPantalla(true);
      setAbiertoGrupo(grupoActual);
      const r = requestAnimationFrame(() => requestAnimationFrame(() => setVisible(true)));
      return () => cancelAnimationFrame(r);
    }
    setVisible(false);
    const t = window.setTimeout(() => setEnPantalla(false), 320);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  // Mientras está abierto: la página de atrás no se mueve, Escape cierra y el foco entra al panel.
  useEffect(() => {
    if (!abierto) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); };
    document.addEventListener("keydown", tecla);
    const f = window.setTimeout(() => cerrarRef.current?.focus({ preventScroll: true }), 60);
    return () => { document.body.style.overflow = antes; document.removeEventListener("keydown", tecla); window.clearTimeout(f); };
  }, [abierto, onCerrar]);

  // Si se cambia de página por cualquier vía, se cierra.
  const ruta = useRef(pathname);
  useEffect(() => { if (ruta.current !== pathname) { ruta.current = pathname; if (abierto) onCerrar(); } }, [pathname, abierto, onCerrar]);

  // Deslizar el dedo hacia la derecha cierra el panel, como en las apps.
  const toque = useRef<{ x: number; y: number; dx: number } | null>(null);
  const [arrastre, setArrastre] = useState(0);
  const alTocar = (e: React.TouchEvent) => { toque.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0 }; };
  const alMover = (e: React.TouchEvent) => {
    const t = toque.current; if (!t) return;
    const dx = e.touches[0].clientX - t.x; const dy = e.touches[0].clientY - t.y;
    if (Math.abs(dy) > Math.abs(dx) && arrastre === 0) { toque.current = null; return; }
    t.dx = Math.max(0, dx); setArrastre(t.dx);
  };
  const alSoltar = () => { const dx = toque.current?.dx ?? 0; toque.current = null; setArrastre(0); if (dx > 90) onCerrar(); };

  if (!montado || !enPantalla) return null;

  const fila = "flex min-h-[52px] items-center gap-3 rounded-2xl px-3 py-2.5 text-[15px] font-semibold text-foreground transition-colors active:bg-secondary";

  return createPortal(
    <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Menú del sitio">
      <button type="button" aria-label="Cerrar menú" tabIndex={-1} onClick={onCerrar}
        className={cn("absolute inset-0 bg-[#071a3d]/55 backdrop-blur-[2px] transition-opacity duration-300", visible ? "opacity-100" : "opacity-0")} />

      <div ref={panelRef} id="menu-movil" onTouchStart={alTocar} onTouchMove={alMover} onTouchEnd={alSoltar}
        style={{ transform: visible ? `translateX(${arrastre}px)` : "translateX(100%)", transition: arrastre ? "none" : undefined }}
        className="mm-panel absolute inset-y-0 right-0 flex w-full max-w-[26rem] flex-col bg-surface shadow-2xl sm:rounded-l-3xl">

        {/* Encabezado */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3 pt-[max(.75rem,env(safe-area-inset-top))]">
          <Logo tamano="text-[22px]" />
          <button ref={cerrarRef} type="button" onClick={onCerrar} aria-label="Cerrar menú"
            className="grid size-11 place-items-center rounded-full bg-secondary text-foreground transition-transform active:scale-90">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-4">
          {/* Buscar empleos: la puerta principal */}
          <Link to="/vacantes" onClick={onCerrar} style={{ "--i": 0 } as React.CSSProperties}
            className="mm-item group relative flex items-center gap-3 overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a2f5c] via-[#1557c4] to-[#1d6ff2] p-4 text-white shadow-[0_12px_28px_-14px_rgb(29_111_242/.9)] active:scale-[.99]">
            <span aria-hidden="true" className="pointer-events-none absolute -right-6 -top-8 size-28 rounded-full border-[14px] border-white/10" />
            <span aria-hidden="true" className="pointer-events-none absolute -bottom-5 right-16 size-10 rounded-tl-full bg-[#ffd84d]/80" />
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25"><Search className="size-6" aria-hidden="true" /></span>
            <span className="relative min-w-0 flex-1">
              <span className="block text-[17px] font-extrabold leading-tight">Buscar empleos</span>
              <span className="block text-[13px] text-white/80">{total ? <><strong className="font-bold tabular-nums text-white">{total.toLocaleString("es-DO")}</strong> vacantes abiertas hoy</> : "Vacantes reales en todo el país"}</span>
            </span>
            <ArrowRight className="relative size-5 shrink-0 transition-transform group-active:translate-x-1" aria-hidden="true" />
          </Link>

          {/* Accesos rápidos */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Atajo i={1} to="/guardadas" onCerrar={onCerrar} icono={Bookmark} label="Mi búsqueda" color="#1d6ff2" fondo="rgb(29 111 242 / .1)" insignia={guardadas > 0 ? String(guardadas) : undefined} activo={pathname.startsWith("/guardadas")} />
            <Atajo i={2} to="/cv" onCerrar={onCerrar} icono={FileText} label="Mi CV" color="#7c5cff" fondo="rgb(124 92 255 / .1)" activo={pathname.startsWith("/cv")} />
            <Atajo i={3} to="/banco-de-talento" onCerrar={onCerrar} icono={Sparkles} label="Banco de Talento" color="#071a3d" fondo="#ffd84d" insignia="Nuevo" amarillo activo={pathname.startsWith("/banco-de-talento")} />
          </div>

          {/* Principales */}
          <ul className="mt-4 space-y-0.5">
            {PRINCIPALES.map((o, n) => (
              <li key={o.to} className="mm-item" style={{ "--i": 4 + n } as React.CSSProperties}>
                <Link to={o.to} onClick={onCerrar} className={fila} activeProps={{ className: "bg-secondary text-primary" }}>
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-primary in-data-[status=active]:bg-surface"><o.icono className="size-[18px]" aria-hidden="true" /></span>
                  <span className="flex-1">{o.label}</span>
                  {o.nota && <span className="text-xs font-medium text-muted-foreground">{o.nota}</span>}
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>

          <div className="my-4 h-px bg-border" />

          {/* Más opciones, agrupadas y plegables */}
          <div className="space-y-2">
            {GRUPOS.map((g, n) => {
              const abiertoEste = abiertoGrupo === g.id;
              return (
                <div key={g.id} className="mm-item overflow-hidden rounded-2xl border border-border" style={{ "--i": 7 + n } as React.CSSProperties}>
                  <button type="button" onClick={() => setAbiertoGrupo(abiertoEste ? null : g.id)} aria-expanded={abiertoEste} aria-controls={`mm-${g.id}`}
                    className="flex w-full items-center gap-3 px-3 py-3 text-left active:bg-secondary">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl" style={{ background: g.fondo, color: g.color }}><g.icono className="size-[18px]" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-bold">{g.titulo} <span className="ml-1 text-xs font-semibold text-muted-foreground">{g.opciones.length}</span></span>
                      <span className="block truncate text-xs text-muted-foreground">{g.linea}</span>
                    </span>
                    <ChevronDown className={cn("size-5 text-muted-foreground transition-transform duration-300", abiertoEste && "rotate-180")} aria-hidden="true" />
                  </button>
                  <div id={`mm-${g.id}`} className={cn("grid transition-[grid-template-rows] duration-300 ease-out", abiertoEste ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                    <ul className="min-h-0 overflow-hidden" inert={!abiertoEste || undefined}>
                      <li className="px-2 pb-2">
                        {g.opciones.map((o) => (
                          <Link key={o.to} to={o.to} onClick={onCerrar} className="flex min-h-[46px] items-center gap-3 rounded-xl px-2.5 py-2 text-[14.5px] font-semibold active:bg-secondary" activeProps={{ className: "bg-secondary text-primary" }}>
                            <o.icono className="size-[18px] shrink-0" style={{ color: g.color } as React.CSSProperties} aria-hidden="true" />
                            <span className="flex-1">{o.label}</span>
                          </Link>
                        ))}
                      </li>
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Llamado fijo abajo */}
        <div className="border-t border-border bg-surface px-4 pt-3 pb-[max(.9rem,env(safe-area-inset-bottom))]">
          {cuenta ? (
            <Link to={cuenta.to} onClick={onCerrar} className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-foreground font-bold text-background active:scale-[.99]">
              <LayoutDashboard className="size-[18px]" aria-hidden="true" /> {cuenta.t}
            </Link>
          ) : (
            <>
              <Link to="/empresas" onClick={onCerrar} className="btn-aplicar flex h-12 items-center justify-center gap-2 rounded-2xl active:scale-[.99]">
                <Megaphone className="size-[18px]" aria-hidden="true" /> Publicar vacante gratis
              </Link>
              <p className="mt-1.5 text-center text-[12px] text-muted-foreground">¿Eres empresa o reclutador? Publica en minutos.</p>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Atajo({ i, to, onCerrar, icono: I, label, color, fondo, insignia, amarillo, activo }: {
  i: number; to: Ruta; onCerrar: () => void; icono: Icono; label: string; color: string; fondo: string; insignia?: string; amarillo?: boolean; activo?: boolean;
}) {
  return (
    <Link to={to} onClick={onCerrar} style={{ "--i": i } as React.CSSProperties}
      className={cn("mm-item relative flex flex-col items-center gap-1.5 rounded-2xl border px-1.5 pb-2.5 pt-3 text-center transition-transform active:scale-95",
        amarillo ? "border-[#f2c200] bg-[#fff6cc]" : "border-border bg-surface", activo && "ring-2 ring-primary/40")}>
      <span className="grid size-10 place-items-center rounded-xl" style={{ background: fondo, color }}><I className="size-5" /></span>
      <span className="text-[12.5px] font-bold leading-tight text-foreground">{label}</span>
      {insignia && (
        <span className={cn("absolute -top-2 right-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none", amarillo ? "bg-[#071a3d] text-[#ffd84d]" : "bg-primary text-primary-foreground")}>{insignia}</span>
      )}
    </Link>
  );
}
