import { Link } from "@tanstack/react-router";
import { ArrowRight, Lock, MapPin, Wifi } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { useVisto } from "@/components/empresa/Radiografia";
import { landingsProvincia } from "@/lib/empleos";
import { NOMBRE_PUESTO, type Conteo, type Escalon, type Observatorio, type ProvinciaObs } from "@/lib/observatorio";
import { CENTRO_PROVINCIA } from "@/lib/perfil-empresa";
import { proyectar, RD_MAPA } from "@/lib/rd-mapa";

/**
 * Piezas visuales del Observatorio Laboral. Cada sección tiene su propio movimiento (estilos `ob-*` en styles.css)
 * y todo se ve completo sin animación (movimiento reducido o sin JavaScript).
 */

export const pesos = (n: number) => `RD$${Math.round(n).toLocaleString("es-DO")}`;
export const num = (n: number) => n.toLocaleString("es-DO");
export const sinParentesis = (t: string) => t.replace(/\s*\(.*?\)/, "");
export const slugProvincia = (nombre: string): string | null => landingsProvincia.find((l) => l.nombre === nombre)?.slug ?? null;

/** Marca `ob-visto` cuando el bloque entra en pantalla: ahí arrancan sus barras y escalones. */
export function Visto({ children, className = "", umbral = 0.2 }: { children: ReactNode; className?: string; umbral?: number }) {
  const [ref, visto] = useVisto<HTMLDivElement>(umbral);
  return <div ref={ref} className={`${visto ? "ob-visto" : ""} ${className}`}>{children}</div>;
}

/** Barra fina arriba que avanza con la lectura. */
export function Avance() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const pintar = () => { raf = 0; const alto = document.documentElement.scrollHeight - window.innerHeight; ref.current?.style.setProperty("--ob-p", String(alto > 0 ? Math.min(1, window.scrollY / alto) : 0)); };
    const on = () => { if (!raf) raf = requestAnimationFrame(pintar); };
    pintar();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => { window.removeEventListener("scroll", on); window.removeEventListener("resize", on); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={ref} aria-hidden="true" className="ob-avance" />;
}

export function Encabezado({ chip, titulo, texto, Icono, claro = false }: { chip: string; titulo: string; texto?: string; Icono: typeof MapPin; claro?: boolean }) {
  return (
    <div className="mb-6 max-w-3xl">
      <p className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wide ${claro ? "bg-white/10 text-[#ffd84d]" : "bg-[#1d6ff2]/10 text-[#1557c4] dark:text-[#8ec1ff]"}`}><Icono className="size-3.5" aria-hidden="true" /> {chip}</p>
      <h2 className={`mt-2 font-display text-xl font-bold tracking-tight md:text-[1.7rem] md:leading-tight ${claro ? "text-white" : ""}`}>{titulo}</h2>
      {texto && <p className={`mt-2 text-[15px] leading-relaxed ${claro ? "text-white/75" : "text-muted-foreground"}`}>{texto}</p>}
    </div>
  );
}

/** Número que cuenta hasta su valor al entrar en pantalla, con separador de miles. */
export function Cuenta({ a, ms = 1300 }: { a: number; ms?: number }) {
  const [ref, visto] = useVisto<HTMLSpanElement>(0.4);
  const [n, setN] = useState(a);
  useEffect(() => {
    if (!visto || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0; const t0 = performance.now();
    const paso = () => { const p = Math.min(1, (performance.now() - t0) / ms); setN(Math.round(a * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(paso); };
    raf = requestAnimationFrame(paso);
    const fin = setTimeout(() => { cancelAnimationFrame(raf); setN(a); }, ms + 250);
    return () => { cancelAnimationFrame(raf); clearTimeout(fin); };
  }, [visto, a, ms]);
  return <span ref={ref} className="tabular-nums">{num(n)}</span>;
}

// ── Pulso del mes: una barra por día ─────────────────────────────────

export function Pulso({ dias, mesCorto }: { dias: number[]; mesCorto: string }) {
  if (dias.length < 3) return null;
  const max = Math.max(1, ...dias);
  const pico = dias.indexOf(max) + 1;
  const activos = dias.filter((n) => n > 0).length;
  return (
    <Visto className="mt-8 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-xs font-extrabold uppercase tracking-widest text-[#ffd84d]">Pulso del mes</p>
        <p className="text-xs text-white/70">Vacantes publicadas cada día · el día más movido fue el {pico} de {mesCorto} ({num(max)})</p>
      </div>
      <div className="mt-3 flex h-20 items-end gap-[3px] sm:h-24" role="img" aria-label={`Vacantes publicadas por día en ${mesCorto}. Hubo publicaciones ${activos} de ${dias.length} días; el máximo fue ${max} el día ${pico}.`}>
        {dias.map((n, i) => (
          <span key={i} title={`${i + 1} de ${mesCorto}: ${num(n)}`} className="relative flex h-full flex-1 items-end">
            <span className={`ob-barra-dia block w-full rounded-t-[3px] ${i + 1 === pico ? "bg-[#ffd84d]" : "bg-gradient-to-t from-[#1d6ff2] to-[#8ec1ff]"}`} style={{ height: `${Math.max(n ? 6 : 2, (n / max) * 100)}%`, opacity: n ? 1 : 0.25, ["--d" as string]: `${i * 22}ms` }} />
          </span>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] font-bold tabular-nums text-white/50"><span>1</span><span>{Math.ceil(dias.length / 2)}</span><span>{dias.length}</span></div>
    </Visto>
  );
}

// ── 100 puntos: cuántas dicen el sueldo ──────────────────────────────

export function CienPuntos({ de100 }: { de100: number }) {
  const [ref, visto] = useVisto<HTMLDivElement>(0.3);
  return (
    <div ref={ref} className="grid grid-cols-10 gap-[5px]" role="img" aria-label={`${de100} de cada 100 vacantes publican el salario`}>
      {Array.from({ length: 100 }, (_, i) => (
        <span key={i} className={`aspect-square rounded-full transition-all duration-500 ${visto && i < de100 ? "scale-110 bg-[#ffd84d] shadow-[0_0_10px_#ffd84d]" : "bg-white/15"}`} style={{ transitionDelay: `${300 + i * 10}ms` }} />
      ))}
    </div>
  );
}

// ── Mapa interactivo ─────────────────────────────────────────────────

export function MapaPais({ mapa, remoto, total }: { mapa: ProvinciaObs[]; remoto: number; total: number }) {
  const [sel, setSel] = useState<string | null>(mapa[0]?.t ?? null);
  const [k, setK] = useState(1);
  useEffect(() => { const f = () => setK(window.innerWidth < 640 ? 1.55 : 1); f(); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []);
  const pts = mapa.map((p) => { const c = CENTRO_PROVINCIA[p.t]; if (!c) return null; const [x, y] = proyectar(c[0], c[1]); return { ...p, x, y }; }).filter((p): p is ProvinciaObs & { x: number; y: number } => !!p);
  if (!pts.length) return null;
  const maxN = Math.max(1, ...pts.map((p) => p.n));
  const radio = (n: number) => (6 + Math.sqrt(n / maxN) * 30) * k;
  const calor = RD_MAPA.puntos.map(([x, y]) => { let c = 0; for (const p of pts) { const d = Math.hypot(x - p.x, y - p.y); const rad = 26 + Math.sqrt(p.n / maxN) * 95; if (d < rad) c = Math.max(c, 1 - d / rad); } return c; });
  const activo = pts.find((p) => p.t === sel) ?? pts[0]!;
  const VX = 180, VY = 20, VW = RD_MAPA.ancho - 180, VH = 450;
  const orden = [...pts].sort((a, b) => b.n - a.n); // las pequeñas se pintan encima
  const slug = slugProvincia(activo.t);
  const puesto = activo.puesto ? (NOMBRE_PUESTO[activo.puesto] ?? activo.puesto) : null;
  return (
    <div className="grid gap-6 lg:grid-cols-[1.45fr_1fr] lg:items-center">
      <div className="relative">
        <svg viewBox={`${VX} ${VY} ${VW} ${VH}`} className="w-full" role="img" aria-label={`Mapa de República Dominicana con las vacantes por provincia: ${pts.slice(0, 8).map((p) => `${sinParentesis(p.t)} ${p.n}`).join(", ")}`}>
          <path d={RD_MAPA.contorno} fill="#0d2a52" opacity=".55" />
          {RD_MAPA.puntos.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3 + calor[i]! * 2.4} fill={calor[i]! > 0 ? "#4fa3ff" : "#ffffff"} opacity={calor[i]! > 0 ? 0.2 + calor[i]! * 0.8 : 0.09} />)}
          {orden.map((p) => {
            const rr = radio(p.n), es = p.t === activo.t;
            return (
              <g key={p.t} className="cursor-pointer outline-none" tabIndex={0} role="button" aria-label={`${sinParentesis(p.t)}: ${p.n} vacantes`} aria-pressed={es}
                onMouseEnter={() => setSel(p.t)} onFocus={() => setSel(p.t)} onClick={() => setSel(p.t)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSel(p.t); } }}>
                {es && <circle cx={p.x} cy={p.y} r={rr} fill="#ffd84d" opacity=".3"><animate attributeName="r" values={`${rr};${rr * 1.9};${rr}`} dur="2.6s" repeatCount="indefinite" /><animate attributeName="opacity" values=".4;0;.4" dur="2.6s" repeatCount="indefinite" /></circle>}
                <circle cx={p.x} cy={p.y} r={rr} fill={es ? "#ffd84d" : "#ffd84d"} fillOpacity={es ? 1 : 0.72} stroke={es ? "#ffffff" : "#071d3a"} strokeWidth={es ? 3.5 : 2} style={{ transition: "fill-opacity .25s, stroke .25s" }} />
                {rr >= 17 && <text x={p.x} y={p.y + rr * 0.24} textAnchor="middle" fontSize={Math.min(22, rr * 0.62)} fontWeight="800" fill="#071d3a" style={{ pointerEvents: "none" }}>{p.n >= 1000 ? `${(p.n / 1000).toFixed(1)}k` : p.n}</text>}
              </g>
            );
          })}
        </svg>
        <p className="mt-1 text-center text-xs text-white/55">Toca una provincia para ver su detalle. El tamaño del círculo es la cantidad de vacantes.</p>
      </div>

      <div key={activo.t} className="ob-ficha rounded-3xl bg-white p-5 text-[#0a2f5c] shadow-2xl sm:p-6">
        <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-[#1557c4]"><MapPin className="size-3.5" aria-hidden="true" /> Provincia</p>
        <h3 className="mt-1 font-display text-2xl font-bold tracking-tight">{sinParentesis(activo.t)}</h3>
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-[#eef4ff] p-3"><dd className="font-display text-xl font-bold tabular-nums sm:text-2xl">{num(activo.n)}</dd><dt className="mt-0.5 text-[11px] font-bold leading-tight text-[#0a2f5c]/70">vacantes</dt></div>
          <div className="rounded-2xl bg-[#eef4ff] p-3"><dd className="font-display text-xl font-bold tabular-nums sm:text-2xl">{Math.round(activo.pct) || "<1"}%</dd><dt className="mt-0.5 text-[11px] font-bold leading-tight text-[#0a2f5c]/70">del país</dt></div>
          <div className="rounded-2xl bg-[#fff6cc] p-3"><dd className="font-display text-xl font-bold tabular-nums sm:text-2xl">{activo.pctSalario}%</dd><dt className="mt-0.5 text-[11px] font-bold leading-tight text-[#0a2f5c]/70">dice el sueldo</dt></div>
        </dl>
        {puesto && activo.puesto && (
          <p className="mt-4 text-sm">Lo que más se busca aquí: <Link to="/empleos/$slug" params={{ slug: activo.puesto }} className="font-extrabold text-[#1557c4] underline decoration-[#ffd84d] decoration-2 underline-offset-2">{puesto}</Link> ({num(activo.nPuesto)} vacantes).</p>
        )}
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-dashed border-[#0a2f5c]/25 bg-[#f6f8fc] px-4 py-3 text-sm">
          <span><span className="font-bold">Sueldo típico por puesto en {sinParentesis(activo.t)}</span><span className="block text-xs text-[#0a2f5c]/65">Parte del informe para empresas</span></span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0a2f5c] px-2.5 py-1 text-[11px] font-extrabold text-[#ffd84d]"><Lock className="size-3" aria-hidden="true" /> Pro</span>
        </div>
        {slug && <Link to="/empleos/$slug" params={{ slug }} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#1d6ff2] px-4 py-2.5 text-sm font-extrabold text-white transition hover:-translate-y-0.5">Ver vacantes en {sinParentesis(activo.t)} <ArrowRight className="size-4" aria-hidden="true" /></Link>}
      </div>

      <div className="flex flex-wrap gap-2 lg:col-span-2">
        {pts.slice(0, 12).map((p) => <button key={p.t} type="button" onClick={() => setSel(p.t)} className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${p.t === activo.t ? "bg-[#ffd84d] text-[#071d3a]" : "bg-white/10 text-white hover:bg-white/20"}`}>{sinParentesis(p.t)} · {num(p.n)}</button>)}
        {pts.length > 12 && <span className="rounded-full bg-white/5 px-3 py-1.5 text-xs font-bold text-white/60">+{pts.length - 12} provincias en el mapa</span>}
        {remoto > 0 && <span className="inline-flex items-center gap-1 rounded-full bg-[#8ec1ff] px-3 py-1.5 text-xs font-extrabold text-[#071d3a]"><Wifi className="size-3.5" aria-hidden="true" /> {num(remoto)} desde casa ({Math.round((remoto / (total || 1)) * 1000) / 10}%)</span>}
      </div>
    </div>
  );
}

// ── Barras con enlace ────────────────────────────────────────────────

export function Barras({ filas, etiqueta, enlace, color = "azul" }: { filas: Conteo[]; etiqueta: (c: Conteo) => string; enlace?: (c: Conteo) => string | null; color?: "azul" | "ambar" | "verde" }) {
  const max = Math.max(1, ...filas.map((f) => f.n));
  const tono = color === "ambar" ? "from-[#ffb020] to-[#ffd84d]" : color === "verde" ? "from-[#0f7a45] to-[#3ecf8e]" : "from-[#1d6ff2] to-[#4b9bff]";
  return (
    <Visto>
      <ol className="space-y-3">
        {filas.map((f, i) => {
          const destino = enlace?.(f) ?? null;
          const cuerpo = (
            <>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-semibold group-hover:text-primary"><span className="mr-2 inline-block w-5 text-right tabular-nums text-muted-foreground">{i + 1}</span>{etiqueta(f)}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">{num(f.n)} · {f.pct}%</span>
              </div>
              <div className="ml-7 mt-1 h-2 overflow-hidden rounded-full bg-secondary"><div className={`ob-llena h-full rounded-full bg-gradient-to-r ${tono}`} style={{ width: `${(f.n / max) * 100}%`, ["--d" as string]: `${i * 70}ms` }} /></div>
            </>
          );
          return <li key={f.t}>{destino ? <Link to="/empleos/$slug" params={{ slug: destino }} className="group block">{cuerpo}</Link> : <div className="group block">{cuerpo}</div>}</li>;
        })}
      </ol>
    </Visto>
  );
}

// ── ¿Alcanza? Regla de sueldos frente a la canasta y el mínimo ───────

export function ReglaSueldos({ d }: { d: Observatorio }) {
  const a = d.alcance;
  if (!a || !d.mediana || !d.p25 || !d.p75) return null;
  const tope = Math.max(d.p75, a.canasta) * 1.18;
  const x = (v: number) => `${Math.min(100, (v / tope) * 100)}%`;
  return (
    <Visto className="rounded-3xl border border-border bg-surface p-5 sm:p-7">
      <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
        <div className="md:w-56">
          <p className="font-display text-5xl font-bold tabular-nums text-[#c2410c] dark:text-[#ffb089] md:text-6xl">{a.bajoCanasta}%</p>
          <p className="mt-1 text-sm font-bold leading-snug">de los sueldos publicados no llega al costo de la canasta familiar.</p>
          <p className="mt-2 text-xs text-muted-foreground">Calculado con {num(a.n)} salarios publicados. El sueldo típico cubre el {a.cubre}% de la canasta.</p>
        </div>
        <div>
          <div className="relative mb-8 mt-10 h-4 rounded-full bg-secondary">
            <span className="ob-llena absolute inset-y-0 rounded-full bg-gradient-to-r from-[#1d6ff2] to-[#4b9bff]" style={{ left: x(d.p25), width: `calc(${x(d.p75)} - ${x(d.p25)})` }} />
            <span className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-[#0a2f5c] shadow" style={{ left: x(d.mediana) }} />
            <Marca x={x(a.minimo)} arriba texto="Salario mínimo" valor={pesos(a.minimo)} color="#64748b" />
            <Marca x={x(a.canasta)} arriba texto="Canasta familiar" valor={pesos(a.canasta)} color="#c2410c" />
            <Marca x={x(d.mediana)} texto="Sueldo típico" valor={pesos(d.mediana)} color="#0a2f5c" />
          </div>
          <p className="text-xs text-muted-foreground">La franja azul es donde cae la mitad de los sueldos publicados ({pesos(d.p25)} a {pesos(d.p75)}). Salario mínimo de empresa grande y canasta familiar nacional: cifras oficiales (Ministerio de Trabajo y Banco Central).</p>
        </div>
      </div>
    </Visto>
  );
}

function Marca({ x, texto, valor, color, arriba = false }: { x: string; texto: string; valor: string; color: string; arriba?: boolean }) {
  return (
    <span className="absolute" style={{ left: x, top: arriba ? "-2.4rem" : "1.5rem" }}>
      {arriba && <span aria-hidden="true" className="absolute left-0 top-[2.1rem] h-7 w-0.5 -translate-x-1/2" style={{ background: color }} />}
      <span className="block -translate-x-1/2 whitespace-nowrap text-center text-[11px] font-bold leading-tight" style={{ color }}><span className="dark:brightness-200">{texto}</span><span className="block tabular-nums dark:brightness-200">{valor}</span></span>
    </span>
  );
}

// ── Escalera de experiencia ──────────────────────────────────────────

export function Escalera({ escalones }: { escalones: Escalon[] }) {
  if (escalones.length < 2) return null;
  const max = Math.max(...escalones.map((e) => e.mediana));
  const base = escalones[0]!.mediana;
  return (
    <Visto className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
      <h3 className="font-extrabold">La escalera de la experiencia</h3>
      <p className="mt-1 text-sm text-muted-foreground">Sueldo típico publicado según la experiencia que pide el aviso.</p>
      <div className="mt-5 flex h-44 items-end gap-3">
        {escalones.map((e, i) => (
          <div key={e.t} className="flex h-full flex-1 flex-col justify-end text-center">
            <p className="text-sm font-extrabold tabular-nums">{pesos(e.mediana)}</p>
            {i > 0 && e.mediana !== base && <p className={`text-[11px] font-bold ${e.mediana > base ? "text-success" : "text-muted-foreground"}`}>{e.mediana > base ? "+" : "−"}{Math.abs(Math.round(((e.mediana - base) / base) * 100))}%</p>}
            <div className="ob-escalon mt-1 rounded-t-xl bg-gradient-to-t from-[#0a2f5c] to-[#1d6ff2]" style={{ height: `${Math.max(18, (e.mediana / max) * 68)}%`, ["--d" as string]: `${i * 160}ms` }} />
            <p className="mt-2 text-xs font-bold leading-tight">{e.t}</p>
            <p className="text-[10px] text-muted-foreground">{e.n} salarios</p>
          </div>
        ))}
      </div>
    </Visto>
  );
}

export function PrimaIngles({ ingles }: { ingles: NonNullable<Observatorio["ingles"]> }) {
  const dif = Math.round(((ingles.con.mediana - ingles.sin.mediana) / ingles.sin.mediana) * 100);
  const max = Math.max(ingles.con.mediana, ingles.sin.mediana);
  return (
    <Visto className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
      <h3 className="font-extrabold">Lo que mueve el inglés</h3>
      <p className="mt-1 text-sm text-muted-foreground">{ingles.pct}% de los avisos pide inglés. Así se compara su sueldo típico publicado.</p>
      <div className="mt-5 space-y-4">
        {[{ t: "Piden inglés", v: ingles.con, c: "from-[#ffb020] to-[#ffd84d]" }, { t: "No lo piden", v: ingles.sin, c: "from-[#1d6ff2] to-[#4b9bff]" }].map((f, i) => (
          <div key={f.t}>
            <div className="flex items-baseline justify-between text-sm"><span className="font-bold">{f.t}</span><span className="font-extrabold tabular-nums">{pesos(f.v.mediana)}</span></div>
            <div className="mt-1 h-3 overflow-hidden rounded-full bg-secondary"><div className={`ob-llena h-full rounded-full bg-gradient-to-r ${f.c}`} style={{ width: `${(f.v.mediana / max) * 100}%`, ["--d" as string]: `${i * 150}ms` }} /></div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{f.v.n} salarios publicados</p>
          </div>
        ))}
      </div>
      {dif !== 0 && <p className="mt-4 rounded-xl bg-secondary/60 px-3 py-2 text-xs text-muted-foreground"><span className="font-extrabold text-foreground">{dif > 0 ? `${dif}% más` : `${Math.abs(dif)}% menos`}</span> en los avisos que piden inglés. Es una comparación de lo publicado, no una garantía: también cambia el tipo de puesto.</p>}
    </Visto>
  );
}

// ── La balanza del aviso: lo que piden frente a lo que ofrecen ───────

export function Balanza({ piden, ofrecen }: { piden: number; ofrecen: number }) {
  const [ref, visto] = useVisto<SVGSVGElement>(0.45);
  const grados = Math.max(-13, Math.min(13, ((ofrecen - piden) / 100) * 16)); // negativo: baja el lado de «piden»
  return (
    <svg ref={ref} viewBox="0 0 360 230" className="mx-auto w-full max-w-sm" role="img" aria-label={`Balanza: ${piden}% de los avisos dice lo que pide y ${ofrecen}% dice lo que ofrece`}>
      <rect x="174" y="52" width="12" height="150" rx="6" fill="#0a2f5c" />
      <rect x="120" y="198" width="120" height="14" rx="7" fill="#0a2f5c" />
      <g className="ob-balanza" style={{ transformBox: "view-box", transformOrigin: "180px 52px", transform: `rotate(${visto ? grados : 0}deg)` }}>
        <rect x="40" y="46" width="280" height="12" rx="6" fill="#1d6ff2" />
        <circle cx="180" cy="52" r="13" fill="#ffd84d" stroke="#0a2f5c" strokeWidth="4" />
        <g className="ob-balanza" style={{ transformBox: "view-box", transformOrigin: "62px 54px", transform: `rotate(${visto ? -grados : 0}deg)` }}>
          <line x1="62" y1="56" x2="62" y2="92" stroke="#0a2f5c" strokeWidth="3" />
          <circle cx="62" cy="128" r="44" fill="#0a2f5c" />
          <text x="62" y="126" textAnchor="middle" fontSize="27" fontWeight="800" fill="#ffd84d">{piden}%</text>
          <text x="62" y="146" textAnchor="middle" fontSize="12" fontWeight="700" fill="#ffffff">piden</text>
        </g>
        <g className="ob-balanza" style={{ transformBox: "view-box", transformOrigin: "298px 54px", transform: `rotate(${visto ? -grados : 0}deg)` }}>
          <line x1="298" y1="56" x2="298" y2="92" stroke="#0a2f5c" strokeWidth="3" />
          <circle cx="298" cy="118" r="34" fill="#ffd84d" />
          <text x="298" y="118" textAnchor="middle" fontSize="22" fontWeight="800" fill="#0a2f5c">{ofrecen}%</text>
          <text x="298" y="135" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0a2f5c">ofrecen</text>
        </g>
      </g>
    </svg>
  );
}

// ── Reparto (modalidad, experiencia, jornada) ────────────────────────

export function Reparto({ titulo, filas, renombrar = {} }: { titulo: string; filas: Conteo[]; renombrar?: Record<string, string> }) {
  const colores = ["#1d6ff2", "#ffb020", "#0f7a45", "#8b5cf6", "#94a3b8"];
  return (
    <Visto className="rounded-3xl border border-border bg-surface p-5">
      <h3 className="font-extrabold">{titulo}</h3>
      <div className="ob-llena mt-3 flex h-3 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
        {filas.map((f, i) => <div key={f.t} style={{ width: `${f.pct}%`, background: colores[i % colores.length] }} />)}
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {filas.map((f, i) => <li key={f.t} className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: colores[i % colores.length] }} />{renombrar[f.t] ?? f.t}</span><span className="tabular-nums text-muted-foreground">{f.pct < 1 ? "<1" : Math.round(f.pct)}%</span></li>)}
      </ul>
    </Visto>
  );
}

// ── Vista previa con candado (Observatorio Pro) ──────────────────────

/** Dibujo de ejemplo, sin datos reales: solo enseña la forma de lo que trae el informe. */
export function Candado({ titulo, texto, forma, Icono, compacto = false }: { titulo: string; texto: string; forma: "matriz" | "medidor" | "lineas" | "barras" | "documento"; Icono: typeof MapPin; compacto?: boolean }) {
  return (
    <article className="ob-candado relative overflow-hidden rounded-3xl bg-white/[0.06] p-5 ring-1 ring-white/15">
      <div className="flex items-start justify-between gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-[#ffd84d] text-[#0a2f5c]"><Icono className="size-5" aria-hidden="true" /></span>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-[#ffd84d]"><Lock className="size-3" aria-hidden="true" /> Pro</span>
      </div>
      <h3 className="mt-3 font-extrabold text-white">{titulo}</h3>
      <p className="mt-1 text-sm text-white/70">{texto}</p>
      <div aria-hidden="true" className={`ob-borroso mt-4 h-24 rounded-2xl bg-[#071d3a] p-3 ${compacto ? "hidden sm:block" : ""}`}>
        {forma === "matriz" && <div className="grid h-full grid-cols-6 gap-1">{[0.9, 0.5, 0.7, 0.3, 0.8, 0.4, 0.6, 0.95, 0.35, 0.75, 0.5, 0.85, 0.45, 0.65, 0.9, 0.55, 0.3, 0.7].map((o, i) => <span key={i} className="rounded bg-[#4fa3ff]" style={{ opacity: o }} />)}</div>}
        {forma === "medidor" && <div className="flex h-full flex-col justify-center gap-3"><div className="relative h-3 rounded-full bg-gradient-to-r from-[#c2410c] via-[#ffd84d] to-[#3ecf8e]"><span className="absolute -top-1.5 left-[62%] size-6 rounded-full border-4 border-white bg-[#0a2f5c]" /></div><div className="flex justify-between"><span className="h-2 w-12 rounded bg-white/30" /><span className="h-2 w-16 rounded bg-white/60" /><span className="h-2 w-12 rounded bg-white/30" /></div></div>}
        {forma === "lineas" && <svg viewBox="0 0 200 70" className="size-full" preserveAspectRatio="none"><polyline points="0,55 25,48 50,52 75,38 100,42 125,28 150,30 175,16 200,12" fill="none" stroke="#ffd84d" strokeWidth="4" strokeLinecap="round" /><polyline points="0,62 25,60 50,54 75,56 100,48 125,50 150,40 175,42 200,34" fill="none" stroke="#4fa3ff" strokeWidth="4" strokeLinecap="round" /></svg>}
        {forma === "barras" && <div className="flex h-full items-end gap-2">{[45, 80, 30, 95, 60, 40, 72].map((h, i) => <span key={i} className="flex-1 rounded-t" style={{ height: `${h}%`, background: i % 2 ? "#ffd84d" : "#4fa3ff" }} />)}</div>}
        {forma === "documento" && <div className="flex h-full flex-col justify-center gap-2">{[90, 70, 82, 55].map((w, i) => <span key={i} className="h-2.5 rounded bg-white/50" style={{ width: `${w}%` }} />)}</div>}
      </div>
    </article>
  );
}
