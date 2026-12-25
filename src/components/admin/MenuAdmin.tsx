import { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, Bell, BellOff, ChevronDown, ExternalLink, LogOut, MoreHorizontal, Plus, Search, Settings, X } from "lucide-react";

import { Logo } from "@/components/site/Logo";
import { cn } from "@/lib/utils";
import type { TabId } from "@/components/admin/comun";

export type ItemMenu = { id: TabId; label: string; desc?: string; icono: LucideIcon; aviso?: number; pistas?: string; /** Botón grande y de otro color, aparte de las demás pestañas. */ llamativo?: boolean };
export type AreaMenu = { id: string; label: string; icono: LucideIcon; aviso?: number; items: ItemMenu[] };
export type Pendiente = { texto: string; n: number; ir: TabId };

type Props = {
  areas: AreaMenu[];
  ajustes: AreaMenu;
  tab: TabId;
  onIr: (t: TabId) => void;
  onBuscar: () => void;
  onPublicar: () => void;
  pendientes: Pendiente[];
  avisosActivos: boolean;
  onAlternarAvisos: () => void;
  onSalir: () => void;
};

const Punto = ({ n, claro }: { n?: number; claro?: boolean }) =>
  n ? <span className={cn("grid min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold leading-5 tabular-nums", claro ? "bg-white text-primary" : "bg-destructive text-white")}>{n > 99 ? "99+" : n}</span> : null;

/** Hook pequeño: cierra el desplegable al tocar fuera o con Escape. */
function useCerrarFuera(abierto: string | null, cerrar: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) cerrar(); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") cerrar(); };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("pointerdown", fuera); document.removeEventListener("keydown", tecla); };
  }, [abierto, cerrar]);
  return ref;
}

/** Amarillo de la marca: no se confunde con ninguna otra pestaña. */
function BotonLlamativo({ it, activo, onClick, grande }: { it: ItemMenu; activo: boolean; onClick: () => void; grande?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-current={activo ? "page" : undefined} className={cn("flex w-full items-center gap-3 rounded-2xl bg-[#ffc928] text-left text-[#0a2f5c] shadow-sm transition hover:bg-[#ffd350]", grande ? "min-h-16 px-4 py-3 sm:w-auto sm:min-w-[26rem] sm:px-5" : "px-3 py-3", activo && "ring-2 ring-[#0a2f5c] ring-offset-2 ring-offset-surface")}>
      <it.icono className={cn("shrink-0", grande ? "size-7" : "size-6")} aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className={cn("block font-extrabold uppercase leading-tight", grande ? "text-base sm:text-lg" : "text-sm")}>{it.label}</span>
        {it.desc && <span className="block text-xs font-medium">{it.aviso ? it.desc : "Nada pendiente por ahora"}</span>}
      </span>
      {it.aviso ? <span className={cn("grid shrink-0 place-items-center rounded-full bg-[#0a2f5c] font-extrabold tabular-nums text-white", grande ? "h-10 min-w-10 px-2.5 text-lg" : "h-7 min-w-7 px-2 text-sm")}>{it.aviso}</span> : null}
      {grande && !activo && <ArrowRight className="size-5 shrink-0" aria-hidden="true" />}
    </button>
  );
}

function ListaItems({ items, tab, onElegir }: { items: ItemMenu[]; tab: TabId; onElegir: (t: TabId) => void }) {
  return (
    <ul className="grid gap-0.5">
      {items.map((it) => {
        const activo = it.id === tab;
        if (it.llamativo) return <li key={it.id} className="mb-1"><BotonLlamativo it={it} activo={activo} onClick={() => onElegir(it.id)} /></li>;
        return (
          <li key={it.id}>
            <button type="button" onClick={() => onElegir(it.id)} aria-current={activo ? "page" : undefined} className={cn("flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition", activo ? "bg-primary/10" : "hover:bg-muted")}>
              <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg", activo ? "bg-primary text-primary-foreground" : "bg-muted text-primary")}><it.icono className="size-4" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className={cn("flex items-center gap-2 text-sm", activo ? "font-bold text-primary" : "font-semibold")}>{it.label}<Punto n={it.aviso} /></span>
                {it.desc && <span className="block text-xs text-muted-foreground">{it.desc}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function MenuAdmin({ areas, ajustes, tab, onIr, onBuscar, onPublicar, pendientes, avisosActivos, onAlternarAvisos, onSalir }: Props) {
  const [abierto, setAbierto] = useState<string | null>(null);
  const [mas, setMas] = useState(false);
  const cerrar = () => setAbierto(null);
  const ref = useCerrarFuera(abierto, cerrar);
  const totalPend = pendientes.reduce((s, p) => s + p.n, 0);
  const areaActual = [...areas, ajustes].find((a) => a.items.some((i) => i.id === tab))?.id;
  const elegir = (t: TabId) => { setAbierto(null); setMas(false); onIr(t); };

  useEffect(() => {
    if (!mas) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") setMas(false); };
    document.addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", tecla); document.body.style.overflow = ""; };
  }, [mas]);

  const Campana = (
    <div className="relative">
      <button type="button" onClick={() => setAbierto(abierto === "pend" ? null : "pend")} aria-expanded={abierto === "pend"} aria-label={`Pendientes: ${totalPend}`} className="relative grid size-10 place-items-center rounded-xl text-foreground hover:bg-muted">
        <Bell className="size-5" aria-hidden="true" />
        {totalPend > 0 && <span className="absolute -right-0.5 -top-0.5"><Punto n={totalPend} /></span>}
      </button>
      {abierto === "pend" && (
        <div className="absolute right-0 top-12 z-50 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border border-border bg-surface p-2 shadow-[var(--shadow-lift)]">
          <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Lo que te espera</p>
          {pendientes.length === 0 ? <p className="px-3 py-4 text-sm text-muted-foreground">Todo al día. No hay nada pendiente.</p> : (
            <ul className="grid gap-0.5">
              {pendientes.map((p) => (
                <li key={p.texto}>
                  <button type="button" onClick={() => elegir(p.ir)} className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-muted">
                    <span>{p.texto}</span><Punto n={p.n} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={() => { onAlternarAvisos(); cerrar(); }} className="mt-1 flex w-full items-center gap-2 border-t border-border px-3 pb-2 pt-3 text-left text-sm text-muted-foreground hover:text-foreground">
            {avisosActivos ? <Bell className="size-4 text-success" aria-hidden="true" /> : <BellOff className="size-4" aria-hidden="true" />}
            {avisosActivos ? "Avisos activos en este dispositivo (apagar)" : "Activar avisos en este dispositivo"}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Barra superior */}
      <div ref={ref} className="sticky top-0 z-50 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-2 px-4 sm:px-6">
          <Logo tamano="text-[20px]" className="mr-2 shrink-0 lg:mr-4" />
          <span className="hidden rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-primary sm:inline lg:hidden xl:inline">Admin</span>

          {/* Áreas (computadora) */}
          <nav aria-label="Menú del panel" className="ml-2 hidden items-center gap-1 lg:flex">
            {areas.map((a) => {
              const activa = areaActual === a.id;
              const unico = a.items.length === 1;
              return (
                <div key={a.id} className="relative">
                  <button
                    type="button"
                    onClick={() => (unico ? elegir(a.items[0]!.id) : setAbierto(abierto === a.id ? null : a.id))}
                    aria-expanded={unico ? undefined : abierto === a.id}
                    aria-current={activa ? "page" : undefined}
                    className={cn("flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold transition", activa ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted", abierto === a.id && !activa && "bg-muted")}
                  >
                    <a.icono className="size-4" aria-hidden="true" />{a.label}
                    <Punto n={a.aviso} claro={activa} />
                    {!unico && <ChevronDown className={cn("size-3.5 opacity-70 transition", abierto === a.id && "rotate-180")} aria-hidden="true" />}
                  </button>
                  {abierto === a.id && (
                    <div className="absolute left-0 top-12 z-50 w-[22rem] rounded-2xl border border-border bg-surface p-2 shadow-[var(--shadow-lift)]">
                      <ListaItems items={a.items} tab={tab} onElegir={elegir} />
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <button type="button" onClick={onBuscar} className="hidden h-10 items-center gap-2 rounded-xl border border-border px-3 text-sm text-muted-foreground hover:border-primary xl:flex" aria-label="Buscar en el panel">
              <Search className="size-4" aria-hidden="true" /><span className="hidden items-center gap-2 min-[1400px]:flex">Buscar<kbd className="whitespace-nowrap rounded border border-border px-1 font-mono text-[10px]">Ctrl K</kbd></span>
            </button>
            <button type="button" onClick={onBuscar} className="grid size-10 place-items-center rounded-xl hover:bg-muted xl:hidden" aria-label="Buscar en el panel"><Search className="size-5" aria-hidden="true" /></button>
            {Campana}
            <div className="relative hidden lg:block">
              <button type="button" onClick={() => setAbierto(abierto === "ajustes" ? null : "ajustes")} aria-expanded={abierto === "ajustes"} aria-label="Ajustes" className={cn("grid size-10 place-items-center rounded-xl hover:bg-muted", areaActual === "ajustes" && "bg-primary/10 text-primary")}>
                <Settings className="size-5" aria-hidden="true" />
              </button>
              {abierto === "ajustes" && (
                <div className="absolute right-0 top-12 z-50 w-[22rem] rounded-2xl border border-border bg-surface p-2 shadow-[var(--shadow-lift)]">
                  <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Ajustes</p>
                  <ListaItems items={ajustes.items} tab={tab} onElegir={elegir} />
                  <div className="mt-1 grid gap-0.5 border-t border-border pt-1">
                    <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm hover:bg-muted"><ExternalLink className="size-4" aria-hidden="true" />Ver el sitio público</a>
                    <button type="button" onClick={onSalir} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground"><LogOut className="size-4" aria-hidden="true" />Cerrar sesión</button>
                  </div>
                </div>
              )}
            </div>
            <button type="button" onClick={() => { cerrar(); onPublicar(); }} className="ml-1 hidden h-10 items-center gap-1.5 rounded-xl bg-cta px-4 text-sm font-bold text-white shadow-sm hover:opacity-90 lg:flex">
              <Plus className="size-4" aria-hidden="true" />Publicar
            </button>
          </div>
        </div>
      </div>

      {/* Barra de abajo (celular y tableta) */}
      <nav aria-label="Menú del panel" className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
        <div className="mx-auto grid h-16 max-w-xl grid-cols-5 items-center px-2">
          {[areas[0]!, areas[1]!].map((a) => (
            <BotonAbajo key={a.id} area={a} activa={areaActual === a.id} onClick={() => elegir(a.items[0]!.id)} />
          ))}
          <button type="button" onClick={() => { setMas(false); onPublicar(); }} className="mx-auto -mt-6 grid size-14 place-items-center rounded-full bg-cta text-white shadow-lg ring-4 ring-surface" aria-label="Publicar una vacante">
            <Plus className="size-6" aria-hidden="true" />
          </button>
          {areas[3] && <BotonAbajo area={areas[3]} activa={areaActual === areas[3].id} onClick={() => elegir(areas[3]!.items[0]!.id)} />}
          <button type="button" onClick={() => setMas(true)} className={cn("relative flex flex-col items-center gap-0.5 text-[11px] font-semibold", mas || areaActual === "ajustes" || areaActual === areas[2]?.id || areaActual === areas[4]?.id ? "text-primary" : "text-muted-foreground")}>
            <MoreHorizontal className="size-5" aria-hidden="true" />Más
          </button>
        </div>
      </nav>

      {/* Hoja «Más» (celular) */}
      {mas && (
        <div className="fixed inset-0 z-[70] flex flex-col justify-end bg-black/40 lg:hidden" onClick={() => setMas(false)}>
          <div role="dialog" aria-label="Todo el panel" className="max-h-[85dvh] overflow-y-auto rounded-t-3xl bg-surface p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-base font-extrabold">Todo el panel</p>
              <button type="button" onClick={() => setMas(false)} className="grid size-9 place-items-center rounded-full hover:bg-muted" aria-label="Cerrar"><X className="size-5" /></button>
            </div>
            {[...areas.slice(1), ajustes].map((a) => (
              <section key={a.id} className="mt-3">
                <p className="mb-1 flex items-center gap-2 px-3 text-xs font-bold uppercase tracking-wide text-muted-foreground"><a.icono className="size-3.5" aria-hidden="true" />{a.label}</p>
                <ListaItems items={a.items} tab={tab} onElegir={elegir} />
              </section>
            ))}
            <button type="button" onClick={onSalir} className="mt-4 flex w-full items-center gap-2 rounded-xl border border-border px-3 py-3 text-sm font-semibold text-muted-foreground"><LogOut className="size-4" aria-hidden="true" />Cerrar sesión</button>
          </div>
        </div>
      )}
    </>
  );
}

function BotonAbajo({ area, activa, onClick }: { area: AreaMenu; activa: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-current={activa ? "page" : undefined} className={cn("relative flex flex-col items-center gap-0.5 text-[11px] font-semibold", activa ? "text-primary" : "text-muted-foreground")}>
      <area.icono className="size-5" aria-hidden="true" />{area.label}
      {!!area.aviso && <span className="absolute -top-1 left-1/2 ml-2"><Punto n={area.aviso} /></span>}
    </button>
  );
}

/** Pestañas de la sección actual, debajo del título. */
export function PestanasArea({ area, tab, onIr }: { area: AreaMenu; tab: TabId; onIr: (t: TabId) => void }) {
  if (area.items.length < 2) return null;
  const grandes = area.items.filter((it) => it.llamativo);
  return (
    <>
    {grandes.map((it) => <div key={it.id} className="mt-4"><BotonLlamativo it={it} activo={it.id === tab} onClick={() => onIr(it.id)} grande /></div>)}
    <div className="-mx-1 mt-4 flex gap-1 overflow-x-auto px-1 pb-1" role="tablist" aria-label={`Secciones de ${area.label}`}>
      {area.items.filter((it) => !it.llamativo).map((it) => {
        const activo = it.id === tab;
        return (
          <button key={it.id} type="button" role="tab" aria-selected={activo} onClick={() => onIr(it.id)} className={cn("flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm transition", activo ? "bg-primary font-bold text-primary-foreground" : "bg-muted/70 font-semibold text-foreground hover:bg-muted")}>
            <it.icono className="size-3.5" aria-hidden="true" />{it.label}<Punto n={it.aviso} claro={activo} />
          </button>
        );
      })}
    </div>
    </>
  );
}
