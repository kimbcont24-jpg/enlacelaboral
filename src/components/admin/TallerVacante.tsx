import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeftRight, ArrowUp, ExternalLink, Eye, GripVertical, Monitor, Pencil, Plus, Redo2, Save, Search, Send, Smartphone, Trash2, Undo2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { campo, rotulo } from "@/components/admin/comun";
import { supabase } from "@/integrations/supabase/client";
import {
  ASPECTO, COLOR_APOYO, disenoInicial, FIJAS, guardarBorrador, guardarVersiones, leerTaller, limpiarDiseno, nuevaSeccion, publicarDiseno, PUNTOS_DE_PARTIDA, SECCIONES,
  type AlTaller, type Aspecto, type DelTaller, type DisenoVacante, type SeccionDiseno, type TipoSeccion, type VersionDiseno,
} from "@/lib/diseno-vacante";
import { cn } from "@/lib/utils";

const LOCAL = "enlace:taller-vacante";
const EJEMPLOS = [{ id: "6f2e66d8-3b09-42ca-8e54-87c981083ad2", t: "Vacante completa" }, { id: "22fc2dd8-08c9-4561-b9d9-7e2eb758b5a8", t: "Con poca info" }];
const ANCHO = { pc: 1280, cel: 390 } as const;
const igual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const chip = (si: boolean) => cn("min-h-10 rounded-xl border px-3 py-1.5 text-sm font-semibold transition-colors", si ? "border-[#0a2f5c] bg-[#0a2f5c] text-white" : "border-border bg-background hover:border-primary");

/**
 * Admin → Ajustes → Apariencia → Página de la vacante.
 * A la derecha está la página de verdad de una vacante real (en un marco); a la izquierda, sus secciones.
 * Nada cambia para los visitantes hasta «Publicar».
 */
export function TallerVacante() {
  const [d, setD] = useState<DisenoVacante>(disenoInicial);
  const [publicado, setPublicado] = useState<DisenoVacante | null>(null);
  const [guardado, setGuardado] = useState<DisenoVacante | null>(null);
  const [versiones, setVersiones] = useState<VersionDiseno[]>([]);
  const [listo, setListo] = useState(false);
  const [atras, setAtras] = useState<DisenoVacante[]>([]);
  const [adelante, setAdelante] = useState<DisenoVacante[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [faltan, setFaltan] = useState<string[]>([]);
  const [hoja, setHoja] = useState<"secciones" | "aspecto" | "versiones">("secciones");
  const [vista, setVista] = useState<"pc" | "cel">(() => (window.innerWidth < 700 ? "cel" : "pc"));
  const [probar, setProbar] = useState(false);
  const [vacante, setVacante] = useState(EJEMPLOS[0]!.id);
  const [agregando, setAgregando] = useState(false);
  const [confirma, setConfirma] = useState<"" | "publicar" | "quitar">("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    void leerTaller().then((x) => {
      let local: DisenoVacante | null = null;
      try { local = limpiarDiseno(JSON.parse(localStorage.getItem(LOCAL) ?? "null")); } catch { /* sin almacenamiento */ }
      setPublicado(x.publicado); setGuardado(x.borrador); setVersiones(x.versiones);
      setD(local ?? x.borrador ?? x.publicado ?? disenoInicial());
      setListo(true);
    }, () => { toast.error("No se pudo leer el diseño guardado. Recarga la página."); });
  }, []);

  // ---- cambios con deshacer ----
  const cambiar = (f: (x: DisenoVacante) => DisenoVacante, juntar = false) => {
    const n = f(d);
    if (igual(n, d)) return;
    if (!juntar) setAtras((h) => [...h.slice(-59), d]);
    setAdelante([]);
    setD(n);
  };
  const deshacer = () => { const u = atras.at(-1); if (!u) return; setAtras(atras.slice(0, -1)); setAdelante([...adelante, d]); setD(u); };
  const rehacer = () => { const u = adelante.at(-1); if (!u) return; setAdelante(adelante.slice(0, -1)); setAtras([...atras, d]); setD(u); };
  useEffect(() => { if (listo) try { localStorage.setItem(LOCAL, JSON.stringify(d)); } catch { /* sin almacenamiento */ } }, [d, listo]);

  const una = (id: string, f: (o: SeccionDiseno) => SeccionDiseno, juntar = false) => cambiar((x) => ({ ...x, s: x.s.map((o) => (o.id === id ? f(o) : o)) }), juntar);
  const mover = (id: string, paso: -1 | 1) => cambiar((x) => {
    const o = x.s.find((q) => q.id === id)!;
    const col = x.s.filter((q) => q.c === o.c && q.t !== "cab");
    const otra = col[col.indexOf(o) + paso];
    if (!otra) return x;
    return { ...x, s: x.s.map((q) => (q === o ? otra : q === otra ? o : q)) };
  });
  const quitar = (id: string) => {
    const o = d.s.find((q) => q.id === id)!;
    cambiar((x) => ({ ...x, s: x.s.filter((q) => q.id !== id) }));
    if (sel === id) setSel(null);
    toast(`Quitaste «${SECCIONES[o.t].nombre}»`, { description: "Con «Deshacer» vuelve." });
  };
  const agregar = (t: TipoSeccion) => {
    const actual = d.s.find((o) => o.id === sel);
    const n = nuevaSeccion(t, 0, actual && actual.t !== "cab" ? actual.c : "m");
    cambiar((x) => { const i = actual ? x.s.findIndex((o) => o.id === actual.id) + 1 : x.s.length; return { ...x, s: [...x.s.slice(0, i), n, ...x.s.slice(i)] }; });
    setAgregando(false); ir.current = true; setSel(n.id);
  };

  // ---- la vacante de verdad, en el marco ----
  const marco = useRef<HTMLIFrameElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.6);
  const [alto, setAlto] = useState(760);
  const ir = useRef(false);
  const enviar = useCallback(() => {
    marco.current?.contentWindow?.postMessage({ enlace: "taller", diseno: d, sel: probar ? null : sel, probar, ir: ir.current } satisfies DelTaller, window.location.origin);
    ir.current = false;
  }, [d, sel, probar]);
  useEffect(enviar, [enviar]);
  const enviarRef = useRef(enviar);
  enviarRef.current = enviar;
  useEffect(() => {
    const recibir = (m: MessageEvent) => {
      if (m.origin !== window.location.origin || m.source !== marco.current?.contentWindow || (m.data as Partial<AlTaller>)?.enlace !== "vacante") return;
      const x = m.data as AlTaller;
      if (x.tipo === "toca" && x.id) { setSel(x.id); setHoja("secciones"); setTimeout(() => document.querySelector(`[data-fila="${CSS.escape(x.id!)}"]`)?.scrollIntoView({ block: "nearest" }), 60); }
      else if (x.faltan) setFaltan(x.faltan);
      else enviarRef.current(); // acaba de abrir: se le manda el diseño
    };
    window.addEventListener("message", recibir);
    return () => window.removeEventListener("message", recibir);
  }, []);
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => { setZoom(Math.min(1, el.clientWidth / ANCHO[vista])); setAlto(Math.max(520, window.innerHeight - 190)); };
    medir();
    const o = new ResizeObserver(medir);
    o.observe(el);
    window.addEventListener("resize", medir);
    return () => { o.disconnect(); window.removeEventListener("resize", medir); };
  }, [vista, listo]);

  // ---- arrastrar en la lista ----
  const [arrastra, setArrastra] = useState<string | null>(null);
  const antes = useRef<DisenoVacante | null>(null);
  const alMover = (e: React.PointerEvent) => {
    if (!arrastra) return;
    const bajo = document.elementFromPoint(e.clientX, e.clientY);
    const fila = bajo?.closest<HTMLElement>("[data-fila]");
    const col = bajo?.closest<HTMLElement>("[data-col]")?.dataset["col"] as "m" | "l" | undefined;
    if (!col || fila?.dataset["fila"] === arrastra) return;
    setD((x) => {
      const o = x.s.find((q) => q.id === arrastra);
      if (!o) return x;
      const resto = x.s.filter((q) => q !== o);
      const nueva = o.c === col ? o : { ...o, c: col };
      if (!fila) return o.c === col ? x : { ...x, s: [...resto, nueva] };
      const r = fila.getBoundingClientRect();
      const i = resto.findIndex((q) => q.id === fila.dataset["fila"]) + (e.clientY > r.top + r.height / 2 ? 1 : 0);
      const s = [...resto.slice(0, i), nueva, ...resto.slice(i)];
      return igual(s, x.s) ? x : { ...x, s };
    });
  };
  const soltar = () => { if (arrastra && antes.current && !igual(antes.current, d)) { const a = antes.current; setAtras((h) => [...h.slice(-59), a]); setAdelante([]); } setArrastra(null); };

  // ---- guardar y publicar ----
  const hacer = async (f: () => Promise<{ message: string } | null>, bien: string, luego: () => void) => {
    setOcupado(true);
    const error = await f();
    setOcupado(false); setConfirma("");
    if (error) { toast.error("No se pudo guardar. Intenta otra vez."); return; }
    luego(); toast.success(bien);
  };
  const guardar = () => hacer(() => guardarBorrador(d), "Borrador guardado", () => setGuardado(d));
  /** La página entera con lo que hay ahora. Guarda el borrador antes, porque la otra pestaña lee de ahí. */
  const abrirCompleta = async () => {
    const w = window.open("", "_blank");
    if (!igual(d, guardado)) {
      const error = await guardarBorrador(d);
      if (error) { w?.close(); toast.error("No se pudo guardar el borrador. Intenta otra vez."); return; }
      setGuardado(d);
    }
    if (w) w.location.href = `/vacantes/${vacante}?taller=borrador`;
  };
  const publicar = () => hacer(async () => (await guardarBorrador(d)) ?? (await publicarDiseno(d)), "Publicado. En unos minutos se ve en todas las vacantes.", () => { setPublicado(d); setGuardado(d); });
  const volver = () => hacer(() => publicarDiseno(null), "Listo: las vacantes vuelven a la página de siempre en unos minutos.", () => setPublicado(null));
  const guardarVersion = () => { const n = Math.max(0, ...versiones.map((v) => Number(v.n.match(/^Versión (\d+)/)?.[1] ?? 0))) + 1; const v = [{ id: `v${Date.now()}`, n: `Versión ${n} · ${new Date().toLocaleDateString("es-DO", { day: "numeric", month: "short" })}`, d }, ...versiones].slice(0, 12); void hacer(() => guardarVersiones(v), "Versión guardada", () => setVersiones(v)); };
  const borrarVersion = (id: string) => { const v = versiones.filter((q) => q.id !== id); void hacer(() => guardarVersiones(v), "Versión borrada", () => setVersiones(v)); };
  const cargar = (x: DisenoVacante, nombre: string) => { cambiar(() => x); setSel(null); toast(`Cargado: ${nombre}`, { description: "Con «Deshacer» vuelves a lo que tenías." }); };

  if (!listo) return <p className="text-sm text-muted-foreground">Cargando…</p>;

  const estado = igual(d, publicado) ? "Esto es lo que ven los visitantes." : publicado ? "Hay un diseño publicado y tienes cambios sin publicar." : "Los visitantes ven la página de siempre. Aquí puedes cambiar sin miedo.";
  const elegida = d.s.find((o) => o.id === sel);

  const fila = (o: SeccionDiseno) => {
    const f = SECCIONES[o.t];
    const on = o.id === sel;
    const col = d.s.filter((q) => q.c === o.c && q.t !== "cab");
    return (
      <li key={o.id} data-fila={o.t === "cab" ? undefined : o.id} className={cn("rounded-xl border bg-surface", on ? "border-[#1d6ff2] ring-1 ring-[#1d6ff2]" : "border-border", arrastra === o.id && "opacity-60")}>
        <div className="flex items-center">
          {o.t !== "cab" && (
            <button type="button" aria-label={`Arrastrar ${f.nombre}`} className="grid h-11 w-8 shrink-0 cursor-grab touch-none place-items-center text-muted-foreground"
              onPointerDown={(e) => { e.preventDefault(); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); antes.current = d; setArrastra(o.id); }} onPointerMove={alMover} onPointerUp={soltar} onPointerCancel={soltar}><GripVertical className="size-4" /></button>
          )}
          <button type="button" aria-expanded={on} onClick={() => { ir.current = !on; setSel(on ? null : o.id); }} className={cn("min-h-11 min-w-0 flex-1 text-left text-sm font-semibold", o.t === "cab" && "pl-3")}>
            {f.nombre}{faltan.includes(o.id) && <span className="ml-1.5 text-xs font-normal text-muted-foreground">sin datos aquí</span>}
          </button>
          {!FIJAS.includes(o.t) && <button type="button" onClick={() => quitar(o.id)} aria-label={`Quitar ${f.nombre}`} className="grid size-11 shrink-0 place-items-center text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button>}
        </div>
        {on && (
          <div className="space-y-3 border-t border-border p-3">
            {f.estilos.length > 1 && <div className="flex flex-wrap gap-1.5" role="group" aria-label="Estilo">{f.estilos.map((n, i) => <button key={n} type="button" aria-pressed={o.v === i} onClick={() => una(o.id, (q) => ({ ...q, v: i }))} className={chip(o.v === i)}>{n}</button>)}</div>}
            {o.t !== "cab" && (
              <div className="flex flex-wrap gap-1.5">
                <button type="button" disabled={col[0]?.id === o.id} onClick={() => mover(o.id, -1)} className={cn(chip(false), "inline-flex items-center gap-1 disabled:opacity-40")}><ArrowUp className="size-4" /> Subir</button>
                <button type="button" disabled={col.at(-1)?.id === o.id} onClick={() => mover(o.id, 1)} className={cn(chip(false), "inline-flex items-center gap-1 disabled:opacity-40")}><ArrowDown className="size-4" /> Bajar</button>
                <button type="button" onClick={() => una(o.id, (q) => ({ ...q, c: q.c === "m" ? "l" : "m" }))} className={cn(chip(false), "inline-flex items-center gap-1")}><ArrowLeftRight className="size-4" /> {o.c === "m" ? "Pasar al lado" : "Pasar al centro"}</button>
              </div>
            )}
            {Object.entries(f.textos ?? {}).map(([k, [n, original]]) => (
              <label key={k} className="block"><span className={rotulo}>{n}</span>
                {k === "d"
                  ? <textarea rows={4} maxLength={600} value={o.x[k] ?? ""} onChange={(e) => una(o.id, (q) => ({ ...q, x: { ...q.x, [k]: e.target.value } }), true)} className={campo} />
                  : <input maxLength={160} value={o.x[k] ?? ""} placeholder={original} onChange={(e) => una(o.id, (q) => { const x = { ...q.x, [k]: e.target.value }; if (!e.target.value) delete x[k]; return { ...q, x }; }, true)} className={campo} />}
              </label>
            ))}
            {f.repite && <p className="text-xs text-muted-foreground">Este texto sale igual en todas las vacantes.</p>}
            {o.t === "ali" && <p className="text-xs text-muted-foreground">La marca y su mensaje se cambian en «Espacios de marcas».</p>}
          </div>
        )}
      </li>
    );
  };
  const lista = (c: "m" | "l", titulo: string) => (
    <div data-col={c}><p className={cn(rotulo, "mb-1.5 mt-4")}>{titulo}</p><ul className="min-h-10 space-y-1.5">{d.s.filter((o) => o.c === c && o.t !== "cab").map(fila)}</ul></div>
  );

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => setConfirma("publicar")} disabled={ocupado || igual(d, publicado)}><Send /> Publicar en las vacantes</Button>
          <Button variant="outline" onClick={() => void guardar()} disabled={ocupado || igual(d, guardado)}><Save /> Guardar borrador</Button>
          <Button variant="ghost" onClick={deshacer} disabled={!atras.length}><Undo2 /> Deshacer</Button>
          <Button variant="ghost" onClick={rehacer} disabled={!adelante.length}><Redo2 /> Rehacer</Button>
          <p className="min-w-0 flex-1 basis-60 text-sm text-muted-foreground">{estado}</p>
          {publicado && <button type="button" onClick={() => setConfirma("quitar")} className="text-sm font-semibold text-primary hover:underline">Volver a la página de siempre</button>}
        </div>
        {confirma && (
          <div role="alertdialog" aria-label="Confirmar" className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-[#fff3c4] p-3 text-sm text-[#3d2f00]">
            <p className="min-w-0 flex-1 basis-72 font-semibold">{confirma === "publicar" ? "Este diseño saldrá en todas las vacantes del sitio, para todo el mundo. Puedes volver a la página de siempre cuando quieras." : "Las vacantes dejarán de usar tu diseño y volverán a verse como siempre. Tu borrador no se borra."}</p>
            <Button size="sm" disabled={ocupado} onClick={() => void (confirma === "publicar" ? publicar() : volver())}>{confirma === "publicar" ? "Sí, publicar" : "Sí, volver"}</Button>
            <Button size="sm" variant="outline" onClick={() => setConfirma("")}>Cancelar</Button>
          </div>
        )}
      </section>

      <div className="grid items-start gap-4 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <section aria-label="Herramientas" className="rounded-2xl border border-border bg-background p-3 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
          <div className="grid grid-cols-3 gap-1.5">{([["secciones", "Secciones"], ["aspecto", "Aspecto"], ["versiones", "Versiones"]] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={hoja === k} onClick={() => setHoja(k)} className={cn(chip(hoja === k), "px-1")}>{n}</button>)}</div>
          {hoja === "secciones" && (
            <>
              <Button className="mt-3 w-full" onClick={() => setAgregando(!agregando)} aria-expanded={agregando}>{agregando ? <X /> : <Plus />} {agregando ? "Cerrar" : "Agregar sección"}</Button>
              {agregando && (
                <div className="mt-2 rounded-xl border border-border bg-surface p-2">
                  <p className="px-1 pb-1.5 text-xs text-muted-foreground">{elegida ? `Se pone debajo de «${SECCIONES[elegida.t].nombre}».` : "Se pone al final del centro."}</p>
                  <ul className="grid gap-1">{(Object.entries(SECCIONES) as [TipoSeccion, (typeof SECCIONES)[TipoSeccion]][]).filter(([t, f]) => f.repite || !d.s.some((o) => o.t === t)).map(([t, f]) => <li key={t}><button type="button" onClick={() => agregar(t)} className="w-full rounded-lg px-2 py-2 text-left text-sm hover:bg-secondary"><b>{f.nombre}</b><span className="block text-xs text-muted-foreground">{f.ayuda}</span></button></li>)}</ul>
                </div>
              )}
              <p className={cn(rotulo, "mb-1.5 mt-4")}>Arriba</p><ul>{d.s.filter((o) => o.t === "cab").map(fila)}</ul>
              {lista("m", "Centro")}{lista("l", "Al lado")}
              <p className="mt-4 text-xs text-muted-foreground">La fuente de la vacante, «Reportar» y «Pide retirarla» salen siempre al final: protegen a la gente y a Enlace.</p>
            </>
          )}
          {hoja === "aspecto" && (Object.keys(ASPECTO) as (keyof Aspecto)[]).map((k) => (
            <div key={k} className="mt-4"><p className={rotulo}>{ASPECTO[k].nombre}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">{(ASPECTO[k].opciones as [string, string][]).map(([v, n]) => <button key={v} type="button" aria-pressed={d.g[k] === v} onClick={() => cambiar((x) => ({ ...x, g: { ...x.g, [k]: v } as Aspecto }))} className={chip(d.g[k] === v)}>{k === "ac" && <span className="mr-1.5 inline-block size-3.5 rounded-full border border-black/20 align-[-2px]" style={{ background: COLOR_APOYO[v as Aspecto["ac"]] }} />}{n}</button>)}</div></div>
          ))}
          {hoja === "versiones" && (
            <>
              <Button className="mt-3 w-full" variant="outline" disabled={ocupado} onClick={guardarVersion}><Save /> Guardar esta versión</Button>
              <ul className="mt-2 space-y-1.5">{versiones.map((v) => <li key={v.id} className="flex items-center rounded-xl border border-border bg-surface"><button type="button" onClick={() => cargar(v.d, v.n)} className="min-h-11 flex-1 px-3 text-left text-sm font-semibold">{v.n}</button><button type="button" onClick={() => borrarVersion(v.id)} aria-label={`Borrar ${v.n}`} className="grid size-11 place-items-center text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button></li>)}</ul>
              {!versiones.length && <p className="mt-2 text-sm text-muted-foreground">Guarda aquí las que te gusten para compararlas.</p>}
              <p className={cn(rotulo, "mt-5")}>Empezar desde</p>
              <ul className="mt-1.5 space-y-1.5">{[...PUNTOS_DE_PARTIDA, ...(publicado ? [{ id: "pub", nombre: "Lo publicado", ayuda: "Lo que ven hoy los visitantes", diseno: () => publicado }] : [])].map((q) => <li key={q.id}><button type="button" onClick={() => cargar(q.diseno(), q.nombre)} className="w-full rounded-xl border border-border bg-surface px-3 py-2 text-left text-sm hover:border-primary"><b>{q.nombre}</b><span className="block text-xs text-muted-foreground">{q.ayuda}</span></button></li>)}</ul>
            </>
          )}
        </section>

        <section aria-label="Vista de la vacante" className="min-w-0 lg:sticky lg:top-20">
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <button type="button" aria-pressed={vista === "pc"} onClick={() => setVista("pc")} className={cn(chip(vista === "pc"), "inline-flex items-center gap-1.5")}><Monitor className="size-4" /> Computadora</button>
            <button type="button" aria-pressed={vista === "cel"} onClick={() => setVista("cel")} className={cn(chip(vista === "cel"), "inline-flex items-center gap-1.5")}><Smartphone className="size-4" /> Celular</button>
            <button type="button" aria-pressed={probar} onClick={() => setProbar(!probar)} className={cn(chip(probar), "inline-flex items-center gap-1.5")}>{probar ? <Pencil className="size-4" /> : <Eye className="size-4" />} {probar ? "Volver a editar" : "Ver sin editar"}</button>
            <button type="button" onClick={abrirCompleta} disabled={ocupado} className="ml-auto inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary hover:underline">Abrir en otra pestaña <ExternalLink className="size-3.5" /></button>
          </div>
          <ElegirVacante valor={vacante} alElegir={(id) => { setVacante(id); setFaltan([]); }} />
          <div ref={caja} className="mt-2 overflow-hidden rounded-2xl border border-border bg-[#c9d8ec]" style={{ height: alto }}>
            <iframe ref={marco} key={vacante} src={`/vacantes/${vacante}?taller=1`} title="Vista de la vacante" className="mx-auto block origin-top-left border-0 bg-white" style={{ width: ANCHO[vista], height: alto / zoom, transform: `scale(${zoom})`, marginLeft: vista === "cel" ? `max(0px, calc((100% - ${ANCHO.cel * zoom}px) / 2))` : 0 }} />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Toca una sección en la página para cambiarla. Los datos (puesto, sueldo, requisitos) son de cada vacante y se editan en «Mis vacantes».</p>
        </section>
      </div>
    </div>
  );
}

/** Probar el diseño con cualquier vacante publicada: las dos de ejemplo, una búsqueda o un enlace pegado. */
function ElegirVacante({ valor, alElegir }: { valor: string; alElegir: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [res, setRes] = useState<{ id: string; titulo: string; empresa: string | null }[] | null>(null);
  useEffect(() => {
    const t = q.trim();
    if (t.length < 3) { setRes(null); return; }
    let vivo = true;
    const espera = setTimeout(async () => {
      const id = t.match(/[0-9a-f]{8}-[0-9a-f-]{27}/i)?.[0];
      const base = supabase.from("vacantes").select("id,titulo,etiquetas").eq("estado", "publicada");
      const { data } = await (id ? base.eq("id", id) : base.ilike("titulo", `%${t.replace(/[%_\\]/g, "")}%`)).order("created_at", { ascending: false }).limit(8);
      if (vivo) setRes((data ?? []).map((v) => ({ id: v.id, titulo: v.titulo, empresa: v.etiquetas?.find((e) => e.startsWith("m:empresa:"))?.slice(10) ?? null })));
    }, 300);
    return () => { vivo = false; clearTimeout(espera); };
  }, [q]);
  return (
    <div className="relative flex flex-wrap items-center gap-1.5">
      {EJEMPLOS.map((e) => <button key={e.id} type="button" aria-pressed={valor === e.id} onClick={() => alElegir(e.id)} className={chip(valor === e.id)}>{e.t}</button>)}
      <label className="relative min-w-0 flex-1 basis-56"><span className="sr-only">Buscar otra vacante</span><Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Probar con otra: título o enlace" className="h-10 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm outline-none focus:border-primary" /></label>
      {res && <ul className="absolute right-0 top-full z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-xl border border-border bg-surface p-1 shadow-lg sm:w-96">{res.map((v) => <li key={v.id}><button type="button" onClick={() => { alElegir(v.id); setQ(""); }} className="w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-secondary"><b>{v.titulo}</b><span className="block text-xs text-muted-foreground">{v.empresa || "Sin empresa"}</span></button></li>)}{!res.length && <li className="px-3 py-2 text-sm text-muted-foreground">No encontré una vacante publicada con eso.</li>}</ul>}
    </div>
  );
}
