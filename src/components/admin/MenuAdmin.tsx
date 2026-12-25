/**
 * Menú del panel (25 dic 2026). Tres piezas que leen el mismo mapa (estructura.ts):
 *  · la barra: un clic en un área y ya estás ahí, sin desplegables;
 *  · el encabezado de cada página: las páginas del área en grande y, debajo, sus vistas;
 *  · «Todo el panel»: el mapa completo en una sola hoja, igual en computadora y celular.
 * El amarillo significa siempre lo mismo: te espera. Cada área tiene su color.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Accessibility, Bell, BellOff, ExternalLink, LayoutGrid, LogOut, Plus, Search, Settings, X } from "lucide-react";

import { Logo, LogoMarca } from "@/components/site/Logo";
import type { TabId } from "@/components/admin/comun";
import { avisosArea, avisosPagina, entrada, ubicar, type Area, type Pendiente, type Vista } from "@/components/admin/estructura";
import { abrirAccesibilidad } from "@/lib/accesibilidad";
import { cn } from "@/lib/utils";

const color = (c: string) => ({ "--ar": c }) as CSSProperties;
const tope = (n: number) => (n > 99 ? "99+" : n);

const Espera = ({ n, className }: { n?: number; className?: string }) =>
  n ? <span className={cn("adm-espera", className)}><span className="sr-only">, pendientes: </span>{tope(n)}</span> : null;

type Props = {
  areas: Area[];
  tab: TabId;
  onIr: (t: TabId) => void;
  onBuscar: () => void;
  onPublicar: () => void;
  pendientes: Pendiente[];
  avisosActivos: boolean;
  onAlternarAvisos: () => void;
  onSalir: () => void;
};

export function MenuAdmin({ areas, tab, onIr, onBuscar, onPublicar, pendientes, avisosActivos, onAlternarAvisos, onSalir }: Props) {
  const [campana, setCampana] = useState(false);
  const [mapa, setMapa] = useState(false);
  const refCampana = useRef<HTMLDivElement>(null);
  const total = pendientes.reduce((s, p) => s + p.n, 0);
  const actual = ubicar(areas, tab).area.id;
  const principales = areas.filter((a) => a.id !== "ajustes");
  const elegir = (t: TabId) => { setCampana(false); setMapa(false); onIr(t); };
  const abrirArea = (a: Area) => elegir(entrada(a.paginas[0]!));

  useEffect(() => {
    if (!campana) return;
    const fuera = (e: PointerEvent) => { if (!refCampana.current?.contains(e.target as Node)) setCampana(false); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") setCampana(false); };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("pointerdown", fuera); document.removeEventListener("keydown", tecla); };
  }, [campana]);

  const redondo = "relative grid size-10 shrink-0 place-items-center rounded-xl text-foreground transition hover:bg-muted";
  const abajo = (id: string) => areas.find((a) => a.id === id)!;

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-1 px-4 sm:px-6">
          <Logo tamano="text-[20px]" className="mr-auto shrink-0 lg:hidden" />
          <a href="/" className="mr-3 hidden shrink-0 text-[24px] lg:block" aria-label="Enlace Laboral, ir al sitio público" title="Ir al sitio público"><LogoMarca className="h-9 w-auto" /></a>

          <nav aria-label="Áreas del panel" className="mr-auto hidden items-center gap-0.5 lg:flex">
            {principales.map((a) => (
              <button key={a.id} type="button" onClick={() => abrirArea(a)} aria-current={actual === a.id ? "true" : undefined} style={color(a.color)} className="adm-area">
                <a.icono className="hidden size-[1.15rem] min-[1180px]:block" aria-hidden="true" />{a.label}<Espera n={avisosArea(a)} />
              </button>
            ))}
          </nav>

          <button type="button" onClick={onBuscar} className={redondo} aria-label="Buscar en el panel (Ctrl K)" title="Buscar (Ctrl K)"><Search className="size-5" aria-hidden="true" /></button>
          <div ref={refCampana} className="relative">
            <button type="button" onClick={() => setCampana(!campana)} aria-expanded={campana} aria-label={`Pendientes: ${total}`} title="Lo que te espera" className={cn(redondo, campana && "bg-muted")}>
              <Bell className="size-5" aria-hidden="true" />{total > 0 && <span className="adm-espera absolute left-1/2 top-0 ring-2 ring-surface" aria-hidden="true">{tope(total)}</span>}
            </button>
            {campana && (
              <div className="adm-entra absolute right-0 top-12 z-50 w-[min(23rem,calc(100vw-1.5rem))] rounded-2xl border border-border bg-surface p-2 shadow-[var(--shadow-lift)] max-sm:fixed max-sm:inset-x-3 max-sm:top-[4.25rem] max-sm:w-auto">
                <p className="px-3 pb-1 pt-2 text-base font-extrabold">Lo que te espera</p>
                {pendientes.length === 0 ? <p className="px-3 py-4 text-sm text-muted-foreground">Todo al día. No hay nada pendiente.</p> : (
                  <ul>
                    {pendientes.map((p) => (
                      <li key={p.ir}><button type="button" onClick={() => elegir(p.ir)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold hover:bg-muted"><span className="size-2.5 shrink-0 rounded-full" style={{ background: p.color }} aria-hidden="true" /><span className="flex-1">{p.texto}</span><Espera n={p.n} /></button></li>
                    ))}
                  </ul>
                )}
                <button type="button" onClick={() => { onAlternarAvisos(); setCampana(false); }} className="mt-1 flex w-full items-center gap-2 border-t border-border px-3 pb-2 pt-3 text-left text-sm text-muted-foreground hover:text-foreground">
                  {avisosActivos ? <Bell className="size-4 text-success" aria-hidden="true" /> : <BellOff className="size-4" aria-hidden="true" />}
                  {avisosActivos ? "Avisos activos en este dispositivo (apagar)" : "Activar avisos en este dispositivo"}
                </button>
              </div>
            )}
          </div>
          <button type="button" onClick={() => abrirArea(abajo("ajustes"))} aria-current={actual === "ajustes" ? "true" : undefined} aria-label="Ajustes" title="Ajustes" className={cn(redondo, "hidden lg:grid", actual === "ajustes" && "bg-muted")}><Settings className="size-5" aria-hidden="true" /></button>
          <button type="button" onClick={() => setMapa(true)} aria-label="Todo el panel" title="Todo el panel" className={cn(redondo, "hidden lg:grid")}><LayoutGrid className="size-5" aria-hidden="true" /></button>
          <button type="button" onClick={onPublicar} className="ml-2 hidden h-10 shrink-0 items-center gap-1.5 rounded-xl bg-cta px-4 text-sm font-bold text-white transition hover:opacity-90 lg:flex"><Plus className="size-4" aria-hidden="true" />Publicar</button>
        </div>
      </header>

      {/* Celular y tableta */}
      <nav aria-label="Menú del panel" className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="mx-auto grid h-16 max-w-xl grid-cols-5 items-center px-2">
          <BotonAbajo area={abajo("hoy")} activa={actual === "hoy"} onClick={() => abrirArea(abajo("hoy"))} />
          <BotonAbajo area={abajo("vacantes")} activa={actual === "vacantes"} onClick={() => abrirArea(abajo("vacantes"))} />
          <button type="button" onClick={onPublicar} className="mx-auto -mt-6 grid size-14 place-items-center rounded-full bg-cta text-white shadow-lg ring-4 ring-surface" aria-label="Publicar una vacante"><Plus className="size-6" aria-hidden="true" /></button>
          <BotonAbajo area={abajo("empresas")} activa={actual === "empresas"} onClick={() => abrirArea(abajo("empresas"))} />
          <button type="button" onClick={() => setMapa(true)} className={cn("flex min-h-12 flex-col items-center justify-center gap-0.5 text-xs font-semibold", !["hoy", "vacantes", "empresas"].includes(actual) ? "text-foreground" : "text-muted-foreground")}><LayoutGrid className="size-5" aria-hidden="true" />Todo</button>
        </div>
      </nav>

      {mapa && <Mapa areas={areas} tab={tab} onIr={elegir} onCerrar={() => setMapa(false)} onSalir={onSalir} />}
    </>
  );
}

function BotonAbajo({ area, activa, onClick }: { area: Area; activa: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-current={activa ? "true" : undefined} style={activa ? { color: area.color } : undefined} className={cn("relative flex min-h-12 flex-col items-center justify-center gap-0.5 text-xs font-semibold", !activa && "text-muted-foreground")}>
      <area.icono className="size-5" aria-hidden="true" />{area.label}<Espera n={avisosArea(area)} className="absolute left-1/2 top-0 ml-1.5" />
    </button>
  );
}

/** El panel entero en una hoja: 7 áreas, cada página con sus vistas. */
function Mapa({ areas, tab, onIr, onCerrar, onSalir }: { areas: Area[]; tab: TabId; onIr: (t: TabId) => void; onCerrar: () => void; onSalir: () => void }) {
  const caja = useRef<HTMLDialogElement>(null);
  // <dialog> trae de fábrica el foco atrapado, Escape y devolver el foco al cerrar.
  useEffect(() => { const d = caja.current; if (d && !d.open) d.showModal(); document.body.style.overflow = "hidden"; return () => { document.body.style.overflow = ""; }; }, []);
  const pie = "flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold hover:bg-muted";
  return (
    <dialog ref={caja} aria-label="Todo el panel" onClose={onCerrar} onClick={(e) => { if (e.target === caja.current) onCerrar(); }} className="adm-mapa">
      <div className="p-4 sm:p-6">
        <div className="flex items-center justify-between"><h2 className="text-xl font-extrabold tracking-tight">Todo el panel</h2><button type="button" onClick={onCerrar} className="grid size-11 place-items-center rounded-xl hover:bg-muted" aria-label="Cerrar"><X className="size-5" aria-hidden="true" /></button></div>
        <div className="mt-3 gap-x-8 sm:columns-2 md:columns-3 lg:columns-4">
          {areas.map((a) => (
            <section key={a.id} style={color(a.color)} className="mb-6 break-inside-avoid">
              <h3 className="flex items-center gap-2.5 text-base font-extrabold"><span className="adm-ficha-area"><a.icono className="size-4" aria-hidden="true" /></span>{a.label}</h3>
              {a.paginas.map((p) => (
                <div key={p.id} className="mt-2">
                  {p.vistas.length > 1 && <p className="px-2 pt-1 text-xs font-bold text-muted-foreground">{p.label}</p>}
                  <ul>
                    {p.vistas.map((v) => (
                      <li key={v.id}><button type="button" onClick={() => onIr(v.id)} aria-current={v.id === tab ? "page" : undefined} className="adm-enlace">{v.label}<Espera n={v.aviso} /></button></li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          ))}
        </div>
        <div className="flex flex-wrap gap-1 border-t border-border pt-3">
          <a href="/" target="_blank" rel="noreferrer" className={pie}><ExternalLink className="size-4" aria-hidden="true" />Ver el sitio público</a>
          <button type="button" onClick={() => { onCerrar(); abrirAccesibilidad(); }} className={pie}><Accessibility className="size-4" aria-hidden="true" />Tamaño de letra y contraste</button>
          <button type="button" onClick={onSalir} className={pie}><LogOut className="size-4" aria-hidden="true" />Cerrar sesión</button>
        </div>
      </div>
    </dialog>
  );
}

function PestanaVista({ v, activa, onClick }: { v: Vista; activa: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-current={activa ? "page" : undefined} data-llama={v.llamativo && v.aviso ? "" : undefined} className="adm-vista">
      <v.icono className="size-4 shrink-0" aria-hidden="true" />{v.label}<Espera n={v.aviso} />{!!v.cola && <span className="text-xs font-semibold tabular-nums opacity-70">{v.cola}</span>}
    </button>
  );
}

/** Encabezado de cada página: dónde estás, qué más hay en el área y qué puedes ver aquí. */
export function Encabezado({ areas, tab, onIr }: { areas: Area[]; tab: TabId; onIr: (t: TabId) => void }) {
  const { area, pagina, vista } = ubicar(areas, tab);
  const fila = useRef<HTMLElement>(null), vistas = useRef<HTMLDivElement>(null);
  // En el celular las filas se deslizan: lo activo siempre queda a la vista.
  useEffect(() => {
    for (const r of [fila.current, vistas.current]) { const a = r?.querySelector<HTMLElement>("[aria-current]"); if (r && a && (a.offsetLeft < r.scrollLeft || a.offsetLeft + a.offsetWidth > r.scrollLeft + r.clientWidth)) r.scrollTo({ left: a.offsetLeft - (r.clientWidth - a.offsetWidth) / 2 }); }
  }, [tab, areas]); // «areas»: al llegar los contadores, las pestañas crecen
  return (
    <div style={color(area.color)} data-area={area.id} className="adm-banda">
      <div className="mx-auto max-w-[1400px]">
        <nav ref={fila} aria-label={`Páginas de ${area.label}`} className="adm-fila gap-x-7">
          {area.paginas.map((p) => {
            const activa = p.id === pagina.id;
            const boton = <button type="button" onClick={() => { if (!activa) onIr(entrada(p)); }} aria-current={activa ? "true" : undefined} className="adm-pagina">{p.label}{!activa && <Espera n={avisosPagina(p)} />}</button>;
            return activa ? <h1 key={p.id} className="shrink-0">{boton}</h1> : <span key={p.id} className="shrink-0">{boton}</span>;
          })}
        </nav>
        {pagina.vistas.length > 1 && (
          <div ref={vistas} role="group" aria-label={`Vistas de ${pagina.label}`} className="adm-fila gap-1.5 pt-3">
            {pagina.vistas.map((v) => <PestanaVista key={v.id} v={v} activa={v.id === tab} onClick={() => onIr(v.id)} />)}
          </div>
        )}
        {tab !== "inicio" && <p className="px-4 pt-2.5 text-sm text-[#44536a] sm:px-6">{vista.desc}.</p>}
      </div>
    </div>
  );
}
