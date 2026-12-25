import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight, Building2, Sparkles, X } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  anuncioDe, anuncioRecluta, candidatas, claveDe, claveEmpresas, diaRD, elegirUna, enPrueba, enlaceCon, enlaceLinea, fraseDe, registrar, useConfigMarcas,
  type AnuncioRecluta, type Destino, type EspacioId, type Marca,
} from "@/lib/espacios-marcas";

/** Lee la vista previa de la administradora solo en el navegador (evita diferencias con el servidor). */
export function usePrueba() {
  const [prueba, setPrueba] = useState(false);
  useEffect(() => { setPrueba(enPrueba()); }, []);
  return prueba;
}

/** Número distinto en cada visita para rotar marcas, sin romper el render del servidor. */
function useSemilla(extra = 0) {
  const [s, setS] = useState(0);
  useEffect(() => { setS(Math.floor(Math.random() * 1000) + extra); }, [extra]);
  return s;
}

/** Día de hoy (solo en el navegador) para rotar los ganchos de reclutadores. */
export function useDia() {
  const [d, setD] = useState(0);
  useEffect(() => { setD(diaRD()); }, []);
  return d;
}

/** Cuenta una vista cuando al menos la mitad del bloque entra en pantalla. */
export function useVista(clave: string | null, espacio: EspacioId) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !clave || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) { registrar(clave, espacio, "vista"); io.disconnect(); }
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [clave, espacio]);
  return ref;
}

export function LogoMarca({ marca, className, oscuro }: { marca: Marca; className?: string; oscuro?: boolean }) {
  const [falla, setFalla] = useState(false);
  const iniciales = marca.nombre.split(/\s+/).map((p) => p[0]).filter(Boolean).slice(0, 3).join("").toUpperCase();
  if (marca.logo && !falla) {
    return <img src={marca.logo} alt={marca.nombre} loading="lazy" decoding="async" onError={() => setFalla(true)} className={cn("h-9 w-auto max-w-[11rem] object-contain object-left", className)} />;
  }
  return (
    <span className={cn("inline-flex h-10 min-w-10 items-center justify-center rounded-xl px-2 font-display text-sm font-extrabold tracking-tight", className)} style={{ background: oscuro ? "rgba(255,255,255,.12)" : marca.color, color: "#fff" }}>
      {iniciales || "★"}
    </span>
  );
}

function Etiqueta({ texto, className }: { texto: string; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full bg-foreground/[0.06] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground", className)}><Sparkles className="size-3" aria-hidden="true" />{texto}</span>;
}

const estilo = (m: Marca) => ({ "--mc": m.color, "--mc2": m.color2 }) as CSSProperties;

/** Tarjeta de una marca. Variantes según el lugar donde va. */
export function TarjetaMarca({ marca, espacio, etiqueta, variante, area, onClic, refEl }: {
  marca: Marca; espacio: EspacioId; etiqueta: string;
  variante: "destacada" | "fila" | "tarjeta" | "franja";
  /** Área de la vacante: si la marca tiene una línea para ella, cambia el mensaje y el enlace. */
  area?: string;
  onClic?: () => void;
  refEl?: React.Ref<HTMLElement>;
}) {
  const a = anuncioDe(marca, espacio, area);
  const { href, frase } = a;
  const clic = () => { registrar(a.clave, espacio, "clic"); onClic?.(); };
  // La segunda puerta es de la empresa que contrata: se cuenta aparte para saber cuántos clics son de reclutadores.
  const clicEmpresas = () => { registrar(claveEmpresas(a.clave), espacio, "clic"); onClic?.(); };
  const rel = marca.tipo === "patrocinada" ? "sponsored noopener noreferrer" : "noopener noreferrer";
  const antetitulo = espacio === "publicar" ? (a.linea ? `¿Necesitas apoyo para cubrir este puesto de ${area}?` : "¿Necesitas apoyo para cubrir este puesto?") : "";

  if (variante === "fila") {
    return (
      <aside ref={refEl as React.Ref<HTMLElement>} style={estilo(marca)} aria-label={`${etiqueta}: ${marca.nombre}`} className="em-tarjeta group relative overflow-hidden rounded-2xl border border-border bg-surface p-4">
        <span aria-hidden="true" className="em-filete absolute inset-x-0 top-0 h-1" />
        <div className="flex items-center justify-between gap-2"><Etiqueta texto={etiqueta} /><LogoMarca marca={marca} className="h-7" /></div>
        {antetitulo && <p className="mt-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">{antetitulo}</p>}
        <p className={cn("text-[15px] font-bold leading-snug text-foreground", antetitulo ? "mt-1" : "mt-2.5")}>{frase}</p>
        <a href={href} target="_blank" rel={rel} onClick={clic} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[var(--mc)] hover:underline">{a.boton} <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" /></a>
        {a.empresas && (
          <a href={a.empresas.href} target="_blank" rel={rel} onClick={clicEmpresas} className="mt-3 flex items-start gap-2 border-t border-border pt-3 text-[13px] leading-snug text-muted-foreground hover:text-foreground">
            <Building2 className="mt-0.5 size-4 shrink-0 text-[var(--mc)]" aria-hidden="true" />
            <span><span className="font-bold text-foreground">¿Tu empresa contrata este perfil?</span> {a.empresas.frase}. <span className="font-bold text-[var(--mc)]">{a.empresas.boton} →</span></span>
          </a>
        )}
      </aside>
    );
  }

  // franja: delgada y en azul, para la página de la vacante armada desde el panel
  if (variante === "franja") {
    return (
      <aside ref={refEl as React.Ref<HTMLElement>} aria-label={`${etiqueta}: ${marca.nombre}`} className="dv-fr dv-nv">
        <span className="shrink-0 rounded-xl bg-white px-2.5 py-1.5"><LogoMarca marca={marca} className="h-7 max-w-[7.5rem]" /></span>
        <div><p className="dv-frt">{frase}</p><p className="text-sm text-white/75">{etiqueta} de Enlace{a.empresas && <> · <a href={a.empresas.href} target="_blank" rel={rel} onClick={clicEmpresas} className="font-semibold underline underline-offset-2">¿Contratas este perfil?</a></>}</p></div>
        <a href={href} target="_blank" rel={rel} onClick={clic} className="dv-btn dv-y">{a.boton}</a>
      </aside>
    );
  }

  if (variante === "tarjeta") {
    return (
      <article ref={refEl as React.Ref<HTMLElement>} style={estilo(marca)} className="em-tarjeta group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-surface p-6 transition hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_var(--mc)]">
        <span aria-hidden="true" className="em-filete absolute inset-x-0 top-0 h-1.5" />
        <span aria-hidden="true" className="em-brillo pointer-events-none absolute -right-16 -top-16 size-48 rounded-full opacity-0 blur-3xl transition-opacity duration-500 group-hover:opacity-100" />
        <div className="relative flex min-h-12 items-center"><LogoMarca marca={marca} className="h-10" /></div>
        <h3 className="relative mt-4 text-lg font-extrabold leading-snug">{marca.nombre}</h3>
        <p className="relative mt-1.5 flex-1 text-sm text-muted-foreground">{frase}</p>
        <a href={href} target="_blank" rel={rel} onClick={clic} className="em-boton relative mt-5 inline-flex h-11 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-bold text-white">{a.boton} <ArrowUpRight className="size-4" aria-hidden="true" /></a>
      </article>
    );
  }

  // destacada: después de aplicar, en la vacante y en el blog
  return (
    <aside ref={refEl as React.Ref<HTMLElement>} style={estilo(marca)} aria-label={`${etiqueta}: ${marca.nombre}`} className="em-tarjeta em-destacada group relative overflow-hidden rounded-3xl p-5 text-white sm:p-6">
      <span aria-hidden="true" className="em-malla pointer-events-none absolute inset-0" />
      <span aria-hidden="true" className="em-filete absolute inset-x-0 top-0 h-1" />
      <div className="relative flex flex-wrap items-center justify-between gap-3">
        <Etiqueta texto={etiqueta} className="bg-white/10 text-white/80" />
        <span className="rounded-xl bg-white px-2.5 py-1.5"><LogoMarca marca={marca} className="h-7" /></span>
      </div>
      <p className="relative mt-4 text-xs font-bold uppercase tracking-[0.16em] text-white/60">{espacio === "aplicacion" ? "Mientras esperas respuesta" : espacio === "blog" ? "Para seguir aprendiendo" : a.linea && area ? `Para el área de ${area}` : "Te puede servir"}</p>
      <p className="relative mt-1 text-lg font-extrabold leading-snug sm:text-xl">{frase}</p>
      <a href={href} target="_blank" rel={rel} onClick={clic} className="relative mt-4 inline-flex h-11 items-center gap-1.5 rounded-xl bg-white px-4 text-sm font-bold text-[var(--mc)] transition hover:gap-2.5">{a.boton} <ArrowUpRight className="size-4" aria-hidden="true" /></a>
      {a.empresas && (
        <a href={a.empresas.href} target="_blank" rel={rel} onClick={clicEmpresas} className="relative mt-4 flex items-center gap-3 rounded-2xl bg-white/[0.08] p-3.5 ring-1 ring-white/15 transition hover:bg-white/[0.14]">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/10"><Building2 className="size-4" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-white/60">¿Tu empresa contrata este perfil?</span>
            <span className="mt-0.5 block text-sm font-semibold leading-snug">{a.empresas.frase}</span>
          </span>
          <span className="hidden shrink-0 items-center gap-1 text-sm font-bold sm:inline-flex">{a.empresas.boton} <ArrowUpRight className="size-4" aria-hidden="true" /></span>
        </a>
      )}
    </aside>
  );
}

/**
 * Tarjeta del listado que le habla primero a quien recluta: pregunta que lo identifica («¿Reclutas?»),
 * un beneficio concreto y un botón grande. Debajo, una segunda puerta para quien busca empleo.
 * Va en oscuro para que se distinga de las vacantes sin parecer una de ellas.
 */
export function TarjetaRecluta({ marca, a, etiqueta, refEl }: { marca: Marca; a: AnuncioRecluta; etiqueta: string; refEl?: React.Ref<HTMLElement> }) {
  const rel = marca.tipo === "patrocinada" ? "sponsored noopener noreferrer" : "noopener noreferrer";
  const c = a.candidatos;
  return (
    <aside ref={refEl as React.Ref<HTMLElement>} style={estilo(marca)} aria-label={`${etiqueta}: ${marca.nombre}`} className="em-tarjeta em-destacada group relative overflow-hidden rounded-2xl p-4 text-white sm:p-5">
      <span aria-hidden="true" className="em-malla pointer-events-none absolute inset-0" />
      <span aria-hidden="true" className="em-filete absolute inset-x-0 top-0 h-1" />
      <div className="relative flex items-center justify-between gap-3">
        <Etiqueta texto={etiqueta} className="bg-white/10 text-white/80" />
        <span className="rounded-lg bg-white px-2 py-1"><LogoMarca marca={marca} className="h-6 max-w-[8.5rem]" /></span>
      </div>
      <p className="relative mt-3.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.14em] text-[color-mix(in_srgb,var(--mc2)_55%,#fff)]"><Building2 className="size-3.5" aria-hidden="true" />{a.para}</p>
      <p className="relative mt-1.5 text-balance text-[1.05rem] font-extrabold leading-snug">{a.frase}</p>
      <a href={a.href} target="_blank" rel={rel} onClick={() => registrar(a.claveClic, "listado", "clic")} className="em-recluta-boton relative mt-3.5 inline-flex h-11 items-center gap-1.5 rounded-xl bg-white px-4 text-sm font-extrabold text-[var(--mc)]">{a.boton} <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" /></a>
      {c && (
        <a href={c.href} target="_blank" rel={rel} onClick={() => registrar(c.clave, "listado", "clic")} className="relative mt-3.5 block border-t border-white/15 pt-3 text-[13px] leading-snug text-white/75 hover:text-white">
          <span className="font-bold text-white">¿Buscas empleo?</span> {c.frase}. <span className="whitespace-nowrap font-bold text-white underline decoration-white/40 underline-offset-2">{c.boton} →</span>
        </a>
      )}
    </aside>
  );
}

/** Tarjeta del listado: si la marca tiene algo para reclutadores va esa; si no, la de siempre. */
function EspacioListado({ area, indice, turno, className }: { area?: string; indice: number; turno?: number; className?: string }) {
  const { config } = useConfigMarcas();
  const prueba = usePrueba();
  const semilla = useSemilla(indice);
  const marca = elegirUna(candidatas(config, "listado", area, prueba), semilla, area);
  const dia = useDia();
  // Turno 0 en la primera tarjeta de la página, 1 en la segunda… así alternan línea y gancho.
  // La franja de arriba usa el gancho del día; las tarjetas empiezan por el siguiente.
  const a = marca ? anuncioRecluta(marca, "listado", area, turno ?? Math.floor(indice / 10), dia + 1) : null;
  const ref = useVista(marca ? (a ? a.clave : anuncioDe(marca, "listado", area).clave) : null, "listado");
  if (!marca) return null;
  return (
    <div className={className}>
      {a ? <TarjetaRecluta marca={marca} a={a} etiqueta={config.etiqueta} refEl={ref} />
        : <TarjetaMarca marca={marca} espacio="listado" area={area} etiqueta={config.etiqueta} variante="fila" refEl={ref} />}
    </div>
  );
}

/**
 * Páginas de grupo (/empleos/…, 23 dic 2026). Más sutil que la tarjeta oscura de /vacantes: fondo claro y del alto de una vacante.
 * `gancho`: la segunda, solo en grupos largos. Le habla a quien recluta con el gancho del día; si la marca no tiene ganchos, no sale.
 */
export function EspacioGrupo({ area, gancho = false }: { area?: string; gancho?: boolean }) {
  const { config } = useConfigMarcas();
  const prueba = usePrueba();
  const semilla = useSemilla();
  const dia = useDia();
  const marca = elegirUna(candidatas(config, "grupos", area, prueba), semilla, area);
  const g = gancho && marca && marca.ganchos.length > 0 ? anuncioRecluta(marca, "grupos", area, 1, dia) : null;
  const ref = useVista(!marca ? null : gancho ? g?.clave ?? null : anuncioDe(marca, "grupos", area).clave, "grupos");
  if (!marca || (gancho && !g)) return null;
  if (!g) return <TarjetaMarca marca={marca} espacio="grupos" area={area} etiqueta={config.etiqueta} variante="fila" refEl={ref} />;
  return (
    <aside ref={ref as React.Ref<HTMLElement>} style={estilo(marca)} aria-label={`${config.etiqueta}: ${marca.nombre}`} className="em-tarjeta group relative overflow-hidden rounded-2xl border border-border bg-surface p-4">
      <span aria-hidden="true" className="em-filete absolute inset-x-0 top-0 h-1" />
      <div className="flex items-center justify-between gap-2"><Etiqueta texto={config.etiqueta} /><LogoMarca marca={marca} className="h-7" /></div>
      <p className="mt-2.5 text-[15px] leading-snug"><span className="font-extrabold text-[var(--mc)]">{g.para}</span> <span className="font-bold text-foreground">{g.frase}</span></p>
      <a href={g.href} target="_blank" rel={marca.tipo === "patrocinada" ? "sponsored noopener noreferrer" : "noopener noreferrer"} onClick={() => registrar(g.claveClic, "grupos", "clic")} className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-bold text-[var(--mc)] hover:underline">{g.boton} <ArrowUpRight className="size-4" aria-hidden="true" /></a>
    </aside>
  );
}

const CLAVE_CERRADA = "enlace_franja_recluta";

/**
 * /vacantes: una sola línea encima del listado para quien recluta. Se puede cerrar (no vuelve en 14 días).
 * `ocultar` la apaga para quien ya dijo qué empleo busca: esa persona no está reclutando.
 */
export function FranjaReclutador({ area, ocultar, className }: { area?: string; ocultar?: boolean; className?: string }) {
  const { config } = useConfigMarcas();
  const prueba = usePrueba();
  const semilla = useSemilla();
  const dia = useDia();
  const [cerrada, setCerrada] = useState(true);
  useEffect(() => {
    try { setCerrada(Number(window.localStorage.getItem(CLAVE_CERRADA) ?? 0) > Date.now()); } catch { setCerrada(false); }
  }, []);
  const lista = candidatas(config, "reclutador", area, prueba);
  const marca = elegirUna(lista, semilla, area);
  // Con filtro de área sale la línea de esa área; sin filtro, el gancho del día.
  const a = marca ? anuncioRecluta(marca, "reclutador", area, 0, dia) : null;
  const visible = !!marca && !!a && !cerrada && !ocultar;
  const ref = useVista(visible && a ? a.clave : null, "reclutador");
  if (!visible || !marca || !a) return null;
  const rel = marca.tipo === "patrocinada" ? "sponsored noopener noreferrer" : "noopener noreferrer";
  const cerrar = () => { setCerrada(true); try { window.localStorage.setItem(CLAVE_CERRADA, String(Date.now() + 14 * 864e5)); } catch { /* sin almacenamiento */ } };
  return (
    <aside ref={ref as React.Ref<HTMLElement>} style={estilo(marca)} aria-label={`${config.etiqueta}: ${marca.nombre}`} className={cn("em-tarjeta em-franja relative flex items-center gap-3 overflow-hidden rounded-2xl border border-border bg-surface py-2.5 pl-4 pr-2", className)}>
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-[linear-gradient(var(--mc),var(--mc2))]" />
      <a href={a.href} target="_blank" rel={rel} onClick={() => registrar(a.claveClic, "reclutador", "clic")} className="group flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 text-sm leading-snug">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--mc)] px-2.5 py-1 text-xs font-extrabold text-white"><Building2 className="size-3.5" aria-hidden="true" />{a.para}</span>
        <span className="min-w-0 flex-1 basis-56 font-semibold text-foreground">{a.frase}</span>
        <span className="inline-flex shrink-0 items-center gap-1 font-extrabold text-[var(--mc)] group-hover:underline">{a.boton} <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" /></span>
        <span className="shrink-0 text-[11px] font-semibold text-muted-foreground">{config.etiqueta} · {marca.nombre}</span>
      </a>
      <button type="button" onClick={cerrar} aria-label="Cerrar este aviso" className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground"><X className="size-4" aria-hidden="true" /></button>
    </aside>
  );
}

/** Un espacio con una sola marca (rota entre las que apliquen). Si no hay nada que mostrar, no ocupa lugar. */
export function EspacioMarca({ turno, ...props }: { espacio: Exclude<EspacioId, "empresas" | "pie" | "reclutador" | "sector" | "grupos">; area?: string; indice?: number; /** Solo listado: qué número de tarjeta es (0, 1, 2…). */ turno?: number; className?: string; /** Cómo se pinta (página de la vacante armada desde el panel). */ forma?: "fila" | "franja" | "destacada" }) {
  if (props.espacio === "listado") return <EspacioListado area={props.area} indice={props.indice ?? 0} turno={turno} className={props.className} />;
  return <EspacioGeneral {...props} />;
}

function EspacioGeneral({ espacio, area, indice = 0, className, forma }: { espacio: Exclude<EspacioId, "empresas" | "pie" | "reclutador" | "sector">; area?: string; indice?: number; className?: string; forma?: "fila" | "franja" | "destacada" }) {
  const { config } = useConfigMarcas();
  const prueba = usePrueba();
  const semilla = useSemilla(indice);
  const lista = candidatas(config, espacio, area, prueba);
  const marca = elegirUna(lista, semilla, area);
  const ref = useVista(marca ? anuncioDe(marca, espacio, area).clave : null, espacio);
  if (!marca) return null;
  return (
    <div className={className}>
      <TarjetaMarca marca={marca} espacio={espacio} area={area} etiqueta={config.etiqueta} variante={forma ?? (espacio === "listado" || espacio === "publicar" ? "fila" : "destacada")} refEl={ref} />
    </div>
  );
}

function TarjetaConVista({ marca, espacio, etiqueta }: { marca: Marca; espacio: EspacioId; etiqueta: string }) {
  const ref = useVista(marca.id, espacio);
  return <TarjetaMarca marca={marca} espacio={espacio} etiqueta={etiqueta} variante="tarjeta" refEl={ref} />;
}

/** Cuando hay una sola marca para empresas: una franja ancha, más protagonista. */
function TarjetaAncha({ marca, etiqueta }: { marca: Marca; etiqueta: string }) {
  const ref = useVista(marca.id, "empresas");
  const rel = marca.tipo === "patrocinada" ? "sponsored noopener noreferrer" : "noopener noreferrer";
  return (
    <article ref={ref as React.Ref<HTMLElement>} style={estilo(marca)} className="em-tarjeta em-destacada group relative grid gap-6 overflow-hidden rounded-[2rem] p-7 text-white sm:p-9 md:grid-cols-[auto_1fr_auto] md:items-center">
      <span aria-hidden="true" className="em-malla pointer-events-none absolute inset-0" />
      <span aria-hidden="true" className="em-filete absolute inset-x-0 top-0 h-1.5" />
      <span className="relative grid h-20 w-44 place-items-center rounded-2xl bg-white px-4 shadow-lg"><LogoMarca marca={marca} className="h-11 max-w-[9.5rem]" /></span>
      <div className="relative min-w-0">
        <Etiqueta texto={etiqueta} className="bg-white/10 text-white/80" />
        <h3 className="mt-3 font-display text-2xl font-extrabold tracking-tight">{marca.nombre}</h3>
        <p className="mt-1 max-w-xl text-white/80">{fraseDe(marca, "empresas")}</p>
      </div>
      <a href={enlaceCon(marca, "empresas")} target="_blank" rel={rel} onClick={() => registrar(marca.id, "empresas", "clic")} className="relative inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-white px-6 font-bold text-[var(--mc)] transition hover:gap-3">{marca.boton} <ArrowUpRight className="size-4" aria-hidden="true" /></a>
    </article>
  );
}

/** Una línea de la marca (ej. «Perfiles tecnológicos») con su propio enlace para empresas. */
function TarjetaLinea({ marca, linea }: { marca: Marca; linea: Destino }) {
  const clave = claveDe(marca, linea);
  const ref = useVista(clave, "empresas");
  const rel = marca.tipo === "patrocinada" ? "sponsored noopener noreferrer" : "noopener noreferrer";
  return (
    <a ref={ref as React.Ref<HTMLAnchorElement>} href={enlaceLinea(marca, linea, "empresas")} target="_blank" rel={rel} onClick={() => registrar(clave, "empresas", "clic")} style={estilo(marca)} className="em-tarjeta group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-surface p-5 transition hover:-translate-y-1 hover:border-[var(--mc2)] hover:shadow-[0_18px_40px_-22px_var(--mc)]">
      <span aria-hidden="true" className="em-filete absolute inset-x-0 top-0 h-1" />
      <h4 className="font-display text-base font-extrabold leading-snug tracking-tight">{linea.nombre}</h4>
      <p className="mt-1 text-xs font-semibold text-muted-foreground">{linea.areas.join(" · ")}</p>
      <p className="mt-3 flex-1 text-sm leading-snug">{linea.fraseEmpresas}</p>
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-[var(--mc)]">{linea.botonEmpresas || marca.boton} <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" /></span>
    </a>
  );
}

/** /empresas: las líneas de una marca, para que la empresa vaya directo al perfil que necesita. */
function LineasMarca({ marca }: { marca: Marca }) {
  const lineas = marca.destinos.filter((d) => d.fraseEmpresas);
  if (lineas.length === 0) return null;
  return (
    <div className="mt-6">
      <p className="text-sm font-bold">¿Qué perfil necesitas cubrir? <span className="font-normal text-muted-foreground">Ve directo a la línea de {marca.nombre} que lo trabaja.</span></p>
      <div className={cn("mt-3 grid gap-4 sm:grid-cols-2", lineas.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
        {lineas.map((d) => <TarjetaLinea key={d.id} marca={marca} linea={d} />)}
      </div>
    </div>
  );
}

/** /empresas: todas las marcas para empresas, en tarjetas. */
export function MarcasParaEmpresas() {
  const { config } = useConfigMarcas();
  const prueba = usePrueba();
  const lista = candidatas(config, "empresas", undefined, prueba).slice(0, 6);
  if (lista.length === 0) return null;
  return (
    <section aria-labelledby="t-herramientas-gh" className="px-4 pb-16 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">{config.etiqueta === "Proyecto aliado" ? "Proyectos aliados" : config.etiqueta}</p>
            <h2 id="t-herramientas-gh" className="mt-1 max-w-2xl text-balance font-display text-2xl font-extrabold tracking-tight md:text-[2rem]">Herramientas para tu equipo de Gestión Humana</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">Además de publicar, puedes apoyarte en estos aliados para seleccionar, evaluar y cuidar a tu gente.</p>
          </div>
        </div>
        {lista.length === 1 ? (
          <div className="mt-8"><TarjetaAncha marca={lista[0]!} etiqueta={config.etiqueta} /></div>
        ) : (
          <div className={cn("mt-8 grid gap-5", lista.length === 2 ? "sm:grid-cols-2 lg:max-w-4xl" : "sm:grid-cols-2 lg:grid-cols-3")}>
            {lista.map((m) => <TarjetaConVista key={m.id} marca={m} espacio="empresas" etiqueta={config.etiqueta} />)}
          </div>
        )}
        {lista.map((m) => <LineasMarca key={m.id} marca={m} />)}
      </div>
    </section>
  );
}

function ChipPie({ marca }: { marca: Marca }) {
  const ref = useVista(marca.id, "pie");
  const rel = marca.tipo === "patrocinada" ? "sponsored noopener noreferrer" : "noopener noreferrer";
  return (
    <a ref={ref as React.Ref<HTMLAnchorElement>} href={enlaceCon(marca, "pie")} target="_blank" rel={rel} onClick={() => registrar(marca.id, "pie", "clic")} className="pie-enlace group inline-flex min-h-11 items-center gap-2.5 text-sm font-medium md:min-h-0">
      <span className="rounded-md bg-white px-2 py-1"><LogoMarca marca={marca} className="h-5 max-w-[7rem]" /></span>
      <span>{marca.nombre}</span>
      <ArrowUpRight className="size-3.5 opacity-60 transition group-hover:opacity-100" aria-hidden="true" />
    </a>
  );
}

const PLURAL: Record<string, string> = { "Aliado": "Aliados", "Proyecto aliado": "Proyectos aliados" };

/** Pie de página: una fila más, con el mismo formato que las de provincias y áreas, con todas las marcas activas. */
export function FranjaMarcas() {
  const { config } = useConfigMarcas();
  const prueba = usePrueba();
  const lista = candidatas(config, "pie", undefined, prueba).slice(0, 8);
  if (lista.length === 0) return null;
  return (
    <div className="pie-fila pie-marcas">
      <p className="pie-titulo">{lista.length > 1 ? PLURAL[config.etiqueta] ?? config.etiqueta : config.etiqueta}</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">{lista.map((m) => <ChipPie key={m.id} marca={m} />)}</div>
    </div>
  );
}
