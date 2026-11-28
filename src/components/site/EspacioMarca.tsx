import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowUpRight, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  candidatas, elegirUna, enPrueba, enlaceCon, fraseDe, registrar, useConfigMarcas,
  type EspacioId, type Marca,
} from "@/lib/espacios-marcas";

/** Lee la vista previa de la administradora solo en el navegador (evita diferencias con el servidor). */
function usePrueba() {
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

/** Cuenta una vista cuando al menos la mitad del bloque entra en pantalla. */
function useVista(marca: Marca | null, espacio: EspacioId) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !marca || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entradas) => {
      if (entradas.some((e) => e.isIntersecting)) { registrar(marca.id, espacio, "vista"); io.disconnect(); }
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [marca, espacio]);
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
export function TarjetaMarca({ marca, espacio, etiqueta, variante, onClic, refEl }: {
  marca: Marca; espacio: EspacioId; etiqueta: string;
  variante: "destacada" | "fila" | "tarjeta";
  onClic?: () => void;
  refEl?: React.Ref<HTMLElement>;
}) {
  const href = enlaceCon(marca, espacio);
  const frase = fraseDe(marca, espacio);
  const clic = () => { registrar(marca.id, espacio, "clic"); onClic?.(); };
  const rel = marca.tipo === "patrocinada" ? "sponsored noopener noreferrer" : "noopener noreferrer";

  if (variante === "fila") {
    return (
      <aside ref={refEl as React.Ref<HTMLElement>} style={estilo(marca)} aria-label={`${etiqueta}: ${marca.nombre}`} className="em-tarjeta group relative overflow-hidden rounded-2xl border border-border bg-surface p-4">
        <span aria-hidden="true" className="em-filete absolute inset-x-0 top-0 h-1" />
        <div className="flex items-center justify-between gap-2"><Etiqueta texto={etiqueta} /><LogoMarca marca={marca} className="h-7" /></div>
        <p className="mt-2.5 text-[15px] font-bold leading-snug text-foreground">{frase}</p>
        <a href={href} target="_blank" rel={rel} onClick={clic} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[var(--mc)] hover:underline">{marca.boton} <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" /></a>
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
        <a href={href} target="_blank" rel={rel} onClick={clic} className="em-boton relative mt-5 inline-flex h-11 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-bold text-white">{marca.boton} <ArrowUpRight className="size-4" aria-hidden="true" /></a>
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
      <p className="relative mt-4 text-xs font-bold uppercase tracking-[0.16em] text-white/60">{espacio === "aplicacion" ? "Mientras esperas respuesta" : espacio === "blog" ? "Para seguir aprendiendo" : "Te puede servir"}</p>
      <p className="relative mt-1 text-lg font-extrabold leading-snug sm:text-xl">{fraseDe(marca, espacio)}</p>
      <a href={href} target="_blank" rel={rel} onClick={clic} className="relative mt-4 inline-flex h-11 items-center gap-1.5 rounded-xl bg-white px-4 text-sm font-bold text-[var(--mc)] transition hover:gap-2.5">{marca.boton} <ArrowUpRight className="size-4" aria-hidden="true" /></a>
    </aside>
  );
}

/** Un espacio con una sola marca (rota entre las que apliquen). Si no hay nada que mostrar, no ocupa lugar. */
export function EspacioMarca({ espacio, area, indice = 0, className }: { espacio: Exclude<EspacioId, "empresas" | "pie">; area?: string; indice?: number; className?: string }) {
  const { config } = useConfigMarcas();
  const prueba = usePrueba();
  const semilla = useSemilla(indice);
  const lista = candidatas(config, espacio, area, prueba);
  const marca = elegirUna(lista, semilla, area);
  const ref = useVista(marca, espacio);
  if (!marca) return null;
  return (
    <div className={className}>
      <TarjetaMarca marca={marca} espacio={espacio} etiqueta={config.etiqueta} variante={espacio === "listado" ? "fila" : "destacada"} refEl={ref} />
    </div>
  );
}

function TarjetaConVista({ marca, espacio, etiqueta }: { marca: Marca; espacio: EspacioId; etiqueta: string }) {
  const ref = useVista(marca, espacio);
  return <TarjetaMarca marca={marca} espacio={espacio} etiqueta={etiqueta} variante="tarjeta" refEl={ref} />;
}

/** Cuando hay una sola marca para empresas: una franja ancha, más protagonista. */
function TarjetaAncha({ marca, etiqueta }: { marca: Marca; etiqueta: string }) {
  const ref = useVista(marca, "empresas");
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
      </div>
    </section>
  );
}

function ChipPie({ marca }: { marca: Marca }) {
  const ref = useVista(marca, "pie");
  const rel = marca.tipo === "patrocinada" ? "sponsored noopener noreferrer" : "noopener noreferrer";
  return (
    <a ref={ref as React.Ref<HTMLAnchorElement>} href={enlaceCon(marca, "pie")} target="_blank" rel={rel} onClick={() => registrar(marca.id, "pie", "clic")} className="group inline-flex items-center gap-2.5 rounded-2xl bg-white/[0.06] px-3.5 py-2.5 text-sm font-semibold text-white/85 ring-1 ring-white/10 transition hover:bg-white/[0.12] hover:text-white">
      <span className="rounded-lg bg-white px-2 py-1"><LogoMarca marca={marca} className="h-5 max-w-[7rem]" /></span>
      <span className="hidden sm:inline">{marca.nombre}</span>
      <ArrowUpRight className="size-3.5 opacity-60 transition group-hover:opacity-100" aria-hidden="true" />
    </a>
  );
}

/** Pie de página: franja discreta con todas las marcas activas. */
export function FranjaMarcas() {
  const { config } = useConfigMarcas();
  const prueba = usePrueba();
  const lista = candidatas(config, "pie", undefined, prueba).slice(0, 8);
  if (lista.length === 0) return null;
  return (
    <div className="relative mx-auto mb-10 max-w-7xl border-b border-white/10 pb-8">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/50">{config.etiqueta === "Proyecto aliado" ? "Proyectos aliados" : config.etiqueta}</p>
      <div className="mt-3 flex flex-wrap gap-2.5">{lista.map((m) => <ChipPie key={m.id} marca={m} />)}</div>
    </div>
  );
}
