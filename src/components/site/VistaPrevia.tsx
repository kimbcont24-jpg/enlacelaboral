import { Link } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CercaDeTi, ChipCercania } from "@/components/site/CercaDeTi";
import { ArrowUpRight, BadgeCheck, Briefcase, Check, Clock, Gift, GraduationCap, Info, type LucideIcon, MapPin, Monitor, Plus, ShieldCheck, Target } from "lucide-react";

import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { BotonGuardar, ChipLinkedIn, ClaridadPill } from "@/components/site/JobCard";
import { InclusionPills } from "@/components/site/InclusionPills";
import { CompartirBoton } from "@/components/site/CompartirBoton";
import { useApply } from "@/components/site/apply-context";
import { diasRestantes, esClara, esNueva, venceTexto } from "@/lib/claridad";
import { viaAplicar } from "@/lib/mensajes";
import { usePostulaciones } from "@/lib/postulaciones";
import { deLaEmpresa, type Vacante } from "@/lib/vacantes";
import { ParaTiChip, useAfinidad } from "@/lib/afinidad";
import { registrarVista } from "@/lib/vistas";
import { NOMBRE_PARTICULAR, nombreEmpresa, parrafos, presentar } from "@/lib/presentar";
import { useAhora } from "@/lib/reloj";

/** Una familia que contrata no es una «empresa confidencial». */
const quienOfrece = (job: Vacante) => (job.particular ? NOMBRE_PARTICULAR : nombreEmpresa(job.empresa));

/** Fila compacta del listado en computadora: al tocarla se ve la vacante al lado. */
export function FilaVacante({ job, activa, onElegir }: { job: Vacante; activa: boolean; onElegir: () => void }) {
  const ahora = useAhora();
  const { yaAplico } = usePostulaciones();
  const afin = useAfinidad(job);
  return (
    <button type="button" onClick={() => { registrarVista(job.id, job.estado); onElegir(); }} aria-pressed={activa} className={`group relative w-full rounded-2xl border bg-surface p-4 text-left transition-[border-color,box-shadow] ${activa ? "border-[#1d6ff2] shadow-[0_0_0_3px_rgb(29_111_242/0.15)]" : "border-border hover:border-[#1d6ff2]/50"}`}>
      {job.destacada && <span aria-hidden="true" className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-[#ffd84d]" />}
      <span className="flex items-start gap-3">
        <EmpresaAvatar nombre={job.empresa} className="size-11 text-lg" />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <ChipLinkedIn job={job} className="!text-[10px]" />
            {job.destacada && <span className="rounded-full bg-[#ffd84d] px-2 py-0.5 text-[10px] font-extrabold text-[#3d2f00]">Destacada</span>}
            {esNueva(job, ahora) && <span className="rounded-full bg-cta px-2 py-0.5 text-[10px] font-bold text-cta-foreground">Nueva</span>}
            {esClara(job) && <span className="inline-flex items-center gap-1 rounded-full bg-[#0a7a4b] px-2 py-0.5 text-[10px] font-extrabold text-white"><BadgeCheck className="size-3" aria-hidden="true" /> Clara 6/6</span>}
            {yaAplico(job.id) && <span className="rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-bold text-success">Ya aplicaste</span>}
            <ParaTiChip r={afin} />
          </span>
          <span className={`mt-0.5 block text-[15px] font-extrabold leading-snug ${activa ? "text-[#1557c4]" : "group-hover:text-[#1557c4]"}`}>{job.titulo}</span>
          <span className="block truncate text-sm text-muted-foreground">{quienOfrece(job)}</span>
          {job.salarioMin > 0 && <span className="mt-1.5 block text-base font-extrabold tabular-nums text-success">{job.salario} <span className="text-xs font-semibold text-muted-foreground">al mes</span></span>}
          <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" /> {job.provincia}<ChipCercania job={job} className="ml-1" /></span>
            <span>{job.modalidad === "Remoto" ? "Desde casa" : job.modalidad}</span>
            <span>{job.publicado}</span>
          </span>
        </span>
      </span>
    </button>
  );
}

// ── La vacante elegida, a la derecha del listado (solo en computadora) ──────────────────────────────
// 21 dic 2026 (pedido de Kim): el panel NO tiene barra propia. Se lee con la misma rueda con que se baja la página
// y muestra la vacante completa. Antes era una ventanita con su barra: en una laptop se veía menos de la mitad.

/** Alto del menú fijo del sitio con la página bajada, y desde dónde arranca el panel (menú + aire). En rem: crecen con la letra. */
const MENU_REM = 4.375;
const ARRIBA_REM = 5.5;
/** Aire que queda debajo cuando se ve el final del panel. */
const ABAJO = 16;
const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;

/**
 * El panel acompaña a la lista. Si cabe en la pantalla, se queda quieto al lado. Si es más alto, sube con la página hasta
 * que se ve su final y ahí se queda; al devolverse, vuelve a mostrar su comienzo. Al elegir una vacante arranca desde arriba.
 *
 * Lo hace el navegador con `sticky` y dos topes; el espacio guía solo recuerda por dónde iba el panel. Se mide al cambiar
 * de sentido, no en cada movimiento: por eso no tiembla. `vez` cambia con cada clic en la lista.
 */
export function PanelVacante({ job, vez }: { job: Vacante; vez: number }) {
  const columna = useRef<HTMLDivElement>(null);
  const guia = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const sentido = useRef(0);
  const vezAnterior = useRef(vez);

  const topes = () => {
    const p = panel.current;
    if (!p?.offsetHeight) return;
    const arriba = ARRIBA_REM * rem();
    p.style.top = `${Math.min(arriba, window.innerHeight - p.offsetHeight - ABAJO)}px`;
    p.style.bottom = `${window.innerHeight - p.offsetHeight - arriba}px`;
  };
  /** Muestra el comienzo del panel. Con un clic en las últimas de la lista, la página crece lo necesario para que quepa. */
  const alInicio = (crece: boolean) => {
    const c = columna.current, g = guia.current, p = panel.current;
    if (!c || !g || !p?.offsetHeight) return;
    const desde = Math.max(0, ARRIBA_REM * rem() - c.getBoundingClientRect().top);
    const lista = c.previousElementSibling instanceof HTMLElement ? c.previousElementSibling.offsetHeight : 0;
    g.style.height = `${crece ? desde : Math.min(desde, Math.max(0, lista - p.offsetHeight))}px`;
    sentido.current = 0;
  };

  useLayoutEffect(() => {
    const clic = vezAnterior.current !== vez;
    vezAnterior.current = vez;
    topes();
    alInicio(clic);
  }, [job.id, vez]);

  useEffect(() => {
    const p = panel.current;
    if (!p) return;
    let y = window.scrollY;
    const alMover = () => {
      const d = window.scrollY - y;
      y = window.scrollY;
      if (!d) return;
      // Un salto grande (volver atrás, arrastrar la barra de la página) no es leer: se muestra desde el comienzo.
      if (Math.abs(d) > window.innerHeight) return alInicio(false);
      const s = Math.sign(d);
      const c = columna.current, g = guia.current;
      if (s === sentido.current || !c || !g) return;
      sentido.current = s;
      const enPantalla = p.getBoundingClientRect().top, cima = c.getBoundingClientRect().top;
      // Si estaba detenido en un tope, este primer movimiento también cuenta: el panel arranca junto con la página.
      const detenido = Math.abs(enPantalla - cima - g.offsetHeight) > 1;
      g.style.height = `${Math.max(0, enPantalla - cima - (detenido ? d : 0))}px`;
    };
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(topes);
    ro?.observe(p);
    window.addEventListener("resize", topes);
    window.addEventListener("scroll", alMover, { passive: true });
    return () => { ro?.disconnect(); window.removeEventListener("resize", topes); window.removeEventListener("scroll", alMover); };
  }, []);

  return (
    <div ref={columna} className="hidden lg:block lg:self-stretch">
      <div ref={guia} aria-hidden="true" />
      <div ref={panel} className="sticky top-[5.5rem]"><VistaPrevia job={job} /></div>
    </div>
  );
}

/** true cuando el menú empieza a tapar los botones de arriba: ahí sale la barra fija con «Aplicar» (los cubre justo en su lugar). */
function useBotonesArriba(id: string) {
  const botones = useRef<HTMLDivElement>(null);
  // Se guarda de cuál vacante es: al elegir otra, la barra no alcanza a asomarse.
  const [tapados, setTapados] = useState<string | null>(null);
  useEffect(() => {
    const el = botones.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const menu = MENU_REM * rem();
    const io = new IntersectionObserver(([e]) => setTapados(e.boundingClientRect.top < menu - 2 ? id : null), { rootMargin: `-${Math.round(menu)}px 0px 0px 0px`, threshold: [0, 0.5, 0.9, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, [id]);
  return { botones, fuera: tapados === id };
}

/** Solo las vacantes muy largas (más de una pantalla y pico de texto) se cortan, y solo si lo que se esconde es bastante. */
function useCorte(id: string) {
  const contenido = useRef<HTMLDivElement>(null);
  const [alto, setAlto] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = contenido.current;
    if (!el) return;
    const medir = () => {
      const tope = Math.max(640, Math.round(window.innerHeight * 1.2));
      setAlto(el.offsetHeight > tope + 160 ? tope : null);
    };
    medir();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(medir);
    ro?.observe(el);
    window.addEventListener("resize", medir);
    return () => { ro?.disconnect(); window.removeEventListener("resize", medir); };
  }, [id]);
  return { contenido, alto };
}

function Parte({ I, t, children }: { I: LucideIcon; t: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="flex items-center gap-2 text-[1.05rem] font-extrabold"><span aria-hidden="true" className="grid size-7 place-items-center rounded-lg bg-[#e6efff] text-[#1557c4]"><I className="size-4" /></span>{t}</h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function VistaPrevia({ job }: { job: Vacante }) {
  const ahora = useAhora();
  const aplicar = useApply();
  const via = viaAplicar(job);
  const pronto = diasRestantes(job, ahora) <= 5;
  const p = useMemo(() => presentar(job), [job]);
  const afin = useAfinidad(job);
  const empresa = quienOfrece(job);
  const { botones, fuera } = useBotonesArriba(job.id);
  const { contenido, alto } = useCorte(job.id);
  // Igual que en la página de la vacante: un comienzo escrito TODO EN MAYÚSCULAS se lee como oración normal.
  const textos = parrafos(p.resumen).map((t, i) => (i === 0 && t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t));
  const chips = [
    { I: MapPin, t: job.provincia },
    { I: Monitor, t: job.modalidad === "Remoto" ? "Desde casa" : job.modalidad },
    { I: Briefcase, t: job.tipo },
    ...(job.experiencia && job.experiencia !== "No indica" ? [{ I: GraduationCap, t: job.experiencia }] : []),
  ];
  // Dos columnas cuando el panel es ancho y hay con qué llenar las dos: la vacante entera ocupa casi la mitad de alto.
  const izquierda = p.funciones.length > 0 || p.ofrece.length > 0;
  const derecha = p.imprescindibles.length > 0 || p.cualidades.length > 0 || p.suman.length > 0;
  const dos = izquierda && derecha;
  const lista = `grid gap-y-2.5 ${dos ? "" : "@2xl:grid-cols-2 @2xl:gap-x-9"}`;
  const completa = (clase: string) => <Link to="/vacantes/$id" params={{ id: job.id }} className={clase}>Ver página completa <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" /></Link>;
  return (
    <article key={job.id} aria-label={`Vacante: ${job.titulo}`} className="vista-entra @container relative rounded-[1.75rem] border border-border bg-surface shadow-[var(--shadow-soft)]">
      {/* Barra fija: al bajar se queda debajo del menú, para saber qué vacante se lee y aplicar en cualquier momento. */}
      <div inert={!fuera} className="pointer-events-none absolute inset-0 z-20">
        <div className={`sticky top-[4.375rem] flex items-center gap-2 border-b border-border bg-surface/95 px-6 py-2.5 shadow-[0_10px_20px_-16px_rgb(10_37_84/0.5)] backdrop-blur transition-[opacity,transform] duration-200 ${fuera ? "pointer-events-auto opacity-100" : "-translate-y-2 opacity-0"}`}>
          <p className="min-w-0 flex-1 leading-tight"><span className="block truncate text-sm font-extrabold">{job.titulo}</span><span className="block truncate text-xs text-muted-foreground">{empresa}</span></p>
          {completa("mr-1 hidden shrink-0 items-center gap-1 text-sm font-bold text-[#1557c4] hover:underline @2xl:inline-flex")}
          <button type="button" onClick={() => aplicar(job)} className="btn-aplicar h-10 shrink-0 rounded-xl px-6 text-[15px]">Aplicar</button>
          <BotonGuardar id={job.id} />
          <CompartirBoton job={job} solo className="!size-10" />
        </div>
      </div>

      <header className="hero-dark rounded-t-[1.7rem] px-6 pb-5 pt-5">
        <div className="flex items-center gap-4">
          <EmpresaAvatar nombre={job.empresa} claro className="size-14 text-2xl" />
          <div className="min-w-0 flex-1">
            <h2 className="text-balance text-[1.5rem] font-extrabold leading-[1.14] tracking-[-0.02em]">{job.titulo}</h2>
            <p className="mt-1 text-[15px] leading-snug text-white/75"><b className="text-white">{empresa}</b> · {deLaEmpresa(job) ? "Publicada" : "Compartida por Enlace"} {job.publicado}</p>
          </div>
        </div>
        {job.salarioMin > 0 && <p className="mt-3.5 font-display text-[1.45rem] font-bold leading-none tracking-tight text-[#7ff0b8]">{job.salario} <span className="font-sans text-sm font-semibold text-white/70">al mes</span></p>}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[13px]">
          {chips.map(({ I, t }) => <span key={t} className="vidrio inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 font-semibold text-white"><I className="size-4 text-[#8ec1ff]" aria-hidden="true" />{t}</span>)}
          <CercaDeTi job={job} />
          {afin && <span title="Según lo que buscas" className="rounded-full bg-white/12 px-3 py-1.5 text-xs font-bold text-white">✦ Coincide con: {afin.porque.slice(0, 2).join(", ")}</span>}
        </div>
      </header>

      <div className="border-b border-border px-6 pb-3.5 pt-4">
        <div ref={botones} className="flex items-center gap-2">
          <button type="button" onClick={() => aplicar(job)} className="btn-aplicar h-12 min-w-0 flex-1 rounded-xl text-base">Aplicar</button>
          {completa("inline-flex h-12 shrink-0 items-center gap-1 rounded-xl border border-[#1d6ff2]/35 px-4 text-[15px] font-bold text-[#1557c4] transition-colors hover:border-[#1d6ff2] hover:bg-[#1d6ff2]/[0.06]")}
          <div className="[&_button]:size-12"><BotonGuardar id={job.id} /></div>
          <CompartirBoton job={job} solo className="!size-12" />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-4" aria-hidden="true" /> Gratis · {via.texto}</span>
          <span className={`inline-flex items-center gap-1.5 ${pronto ? "font-bold text-destructive" : ""}`}><Clock className="size-3.5" aria-hidden="true" /> {venceTexto(job, ahora)}</span>
          <ClaridadPill job={job} /><InclusionPills categorias={job.categorias} max={5} />
        </div>
      </div>

      <div className="relative overflow-hidden" style={alto ? { maxHeight: alto } : undefined}>
        <div ref={contenido} className="space-y-6 px-6 pb-6 pt-5">
          {(textos.length > 0 || p.lista.length > 0) && (
            <div className="max-w-[74ch] space-y-2.5 text-[15px] leading-relaxed text-foreground/85">
              {textos.map((t, i) => <p key={i} className="[overflow-wrap:anywhere]">{t}</p>)}
              {p.lista.length > 0 && <ul className="space-y-1.5">{p.lista.map((x, i) => <li key={i} className="flex gap-2.5"><span aria-hidden="true" className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-[#1d6ff2]" /><span className="min-w-0 [overflow-wrap:anywhere]">{x}</span></li>)}</ul>}
            </div>
          )}
          {p.lugares.length > 0 && <p className="flex gap-2 rounded-xl border border-border p-3 text-sm leading-snug"><MapPin className="mt-0.5 size-4 shrink-0 text-[#1557c4]" aria-hidden="true" /><span className="min-w-0 [overflow-wrap:anywhere]"><b>Dónde:</b> {p.lugares.join(" ")}</span></p>}
          {(izquierda || derecha) && (
            <div className={`grid gap-7 ${dos ? "@2xl:grid-cols-2 @2xl:gap-x-9" : ""}`}>
              {izquierda && (
                <div className="min-w-0 space-y-7">
                  {p.funciones.length > 0 && (
                    <Parte I={Target} t="Lo que harás">
                      <ol className={lista}>{p.funciones.map((f, i) => <li key={f} className="flex gap-3 text-[15px] leading-snug"><span aria-hidden="true" className="pt-[0.2em] font-display text-xs font-bold tabular-nums text-[#1d6ff2]">{String(i + 1).padStart(2, "0")}</span><span className="min-w-0 [overflow-wrap:anywhere]">{f}</span></li>)}</ol>
                    </Parte>
                  )}
                  {p.ofrece.length > 0 && (
                    <Parte I={Gift} t="Lo que ofrecen">
                      <ul className="flex flex-wrap gap-1.5">{p.ofrece.map((b) => <li key={b} className="rounded-2xl bg-success/10 px-3 py-1.5 text-sm font-semibold leading-snug text-success [overflow-wrap:anywhere]">{b}</li>)}</ul>
                    </Parte>
                  )}
                </div>
              )}
              {derecha && (
                <div className="min-w-0 space-y-5">
                  {p.imprescindibles.length > 0 && (
                    <Parte I={Check} t="Lo que piden">
                      <ul className={lista}>{p.imprescindibles.map((r) => <li key={r} className="flex items-start gap-2.5 text-[15px] leading-snug"><span aria-hidden="true" className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-success/12 text-success"><Check className="size-3.5" strokeWidth={3} /></span><span className="min-w-0 [overflow-wrap:anywhere]">{r}</span></li>)}</ul>
                    </Parte>
                  )}
                  {p.cualidades.length > 0 && <ul aria-label="Cualidades que buscan" className="flex flex-wrap gap-1.5">{p.cualidades.map((c) => <li key={c} className="rounded-full bg-[#e8f0ff] px-3 py-1 text-xs font-semibold text-[#0f3f8c]">{c}</li>)}</ul>}
                  {p.suman.length > 0 && (
                    <div>
                      <p className="text-sm font-bold">Suman puntos <span className="font-normal text-muted-foreground">(no son obligatorios)</span></p>
                      <ul className="mt-2 flex flex-wrap gap-1.5">{p.suman.map((s) => <li key={s} className="inline-flex items-center gap-1 rounded-2xl bg-[#fffaf0] px-3 py-1 text-xs font-semibold text-[#6b4a00] ring-1 ring-[#d99400]/25"><Plus className="size-3 shrink-0" strokeWidth={3} aria-hidden="true" />{s}</li>)}</ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          {p.notas.length > 0 && <p className="flex gap-2 rounded-xl bg-[#f2f7ff] p-3 text-sm leading-snug"><Info className="mt-0.5 size-4 shrink-0 text-[#1557c4]" aria-hidden="true" /><span className="min-w-0 space-y-1 [overflow-wrap:anywhere]">{p.notas.map((n, i) => <span key={i} className="block">{n}</span>)}</span></p>}
        </div>
        {alto && <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-surface to-transparent" />}
      </div>
      {alto && <div className="px-6 pb-5">{completa("flex h-12 w-full items-center justify-center gap-1.5 rounded-xl bg-[#1d6ff2]/[0.08] text-[15px] font-bold text-[#1557c4] transition-colors hover:bg-[#1d6ff2]/[0.14]")}</div>}

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border px-6 py-3.5 text-[13px] text-muted-foreground">
        <span className="min-w-0 truncate">Fuente: {job.fuente}</span>
        {job.imagen && <a href={job.imagen} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-[#1557c4] hover:underline">Ver el anuncio original <ArrowUpRight className="size-3.5" aria-hidden="true" /></a>}
      </p>
    </article>
  );
}
