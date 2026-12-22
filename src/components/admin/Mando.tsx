/**
 * Centro de mando del admin (Admin → Inicio).
 * Datos: RPC `panel_mando(p_dias)` (sql/2026-11-28-panel-mando.sql) + `panel_admin()` + CRM de empresas.
 * Idea: en 10 segundos saber cómo va todo (índice de salud), qué cambió (tendencias), qué hacer (lecturas y metas)
 * y dónde mirar (embudo, mercado, ritmo, robots). Todo se puede tocar para ir a la sección.
 */
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, ArrowDownRight, ArrowUpRight, Bell, BellOff, Bot, Brain, CheckCircle2, Clock, Flame, Gauge, Lightbulb, Loader2, Maximize2, Minus, Pencil, RefreshCw, Sparkles, Target, TriangleAlert, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Tarjeta, campo, haceDesde, rotulo, type TabId } from "@/components/admin/comun";
import { supabase } from "@/integrations/supabase/client";
import { crm } from "@/lib/crm-empresas";
import { cn } from "@/lib/utils";

/* ───────────────────────── Tipos ───────────────────────── */
type Par = [number, number];
export type DatosMando = {
  dias: number; generado: string;
  periodo: Record<"vacantes" | "aplicaciones" | "alertas" | "cuentas" | "vistas" | "enviadas" | "redes" | "insignias" | "empresas_solas", Par>;
  serie: { dia: string; vacantes: number; aplicaciones: number; alertas: number; cuentas: number; vistas: number }[];
  calidad: { activas: number; con_salario: number; con_aplicar: number; con_fuente_url: number; con_imagen: number; exp_indicada: number; con_area: number; destacadas: number; edad_media_dias: number; frescas_7d: number; por_vencer: number; consultoras: number; empresas_distintas: number; salario_mediana: number | null };
  areas: { area: string; oferta: number; con_salario: number; salario: number | null; aplicaciones: number; alertas: number }[];
  provincias: { provincia: string; oferta: number; aplicaciones: number; alertas: number }[];
  top_vacantes: { id: string; titulo: string; empresa: string | null; aplicaciones: number; vistas: number }[];
  mas_vistas: { id: string; titulo: string; empresa: string | null; vistas: number; aplicaciones: number }[];
  embudo: { vistas: number; aplicaciones: number; enviadas: number; en_proceso: number; entrevista: number; contratados: number };
  ritmo: [number, number, number][];
  comunidad: { cuentas: number; con_cv: number; visibles: number; alertas_activas: number; ferias: number; seguidores: number; insignias: number; empresas_cuenta: number };
  robots: { importacion: string | null; vacante_nueva: string | null; redes: string | null; alertas: string | null; reenvio: string | null; reenvio_pendientes: number; retenidas: number; gracias: string | null; correo: string | null; blog: string | null; ferias: string | null };
  metas: Partial<Metas>;
};
type Metas = { vacantes: number; aplicaciones: number; alertas: number; cuentas: number; pct_salario: number };
const METAS_BASE: Metas = { vacantes: 500, aplicaciones: 20, alertas: 50, cuentas: 30, pct_salario: 25 };
type ResumenCrm = { resumen: { total: number; por_contactar: number; en_secuencia: number; respondieron: number; registradas: number; correos_enviados: number }; config: { activo: boolean; limite_diario: number }; enviados_hoy: number };

export function useMando(dias: number) {
  return useQuery({
    queryKey: ["panel_mando", dias],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("panel_mando" as never, { p_dias: dias } as never);
      if (error) throw error;
      return data as unknown as DatosMando;
    },
    refetchInterval: 5 * 60_000, // lo de minuto a minuto lo trae «Tu jornada»
    staleTime: 2 * 60_000,
  });
}

function useCrm() {
  return useQuery({
    queryKey: ["crm_resumen"],
    queryFn: () => crm<ResumenCrm>("listar"),
    staleTime: 5 * 60_000,
    refetchInterval: 10 * 60_000,
    retry: 0,
  });
}

/* ───────────────────────── Ayudas ───────────────────────── */
const n0 = (n: number) => Math.round(n).toLocaleString("es-DO");
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
const rd = (n: number | null | undefined) => (n ? `RD$${n0(n)}` : "—");
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const DIAS = ["", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const DIAS_C = ["L", "M", "X", "J", "V", "S", "D"];

function variacion([a, b]: Par): { texto: string; tono: "sube" | "baja" | "igual" | "nuevo" } {
  if (b === 0 && a === 0) return { texto: "sin cambio", tono: "igual" };
  if (b === 0) return { texto: "nuevo", tono: "nuevo" };
  const v = Math.round(((a - b) / b) * 100);
  if (Math.abs(v) < 3) return { texto: "estable", tono: "igual" };
  return { texto: `${v > 0 ? "+" : ""}${v}%`, tono: v > 0 ? "sube" : "baja" };
}

export function saludo() {
  const h = Number(new Date().toLocaleString("en-US", { timeZone: "America/Santo_Domingo", hour: "numeric", hour12: false }));
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

/* ───────────────────────── Índice de salud ───────────────────────── */
type Parte = { id: string; nombre: string; peso: number; valor: number; detalle: string; ir: TabId };

type Robot = { nombre: string; fecha: string | null; cada: number; nota: string; critico?: boolean };
function robots(m: DatosMando): (Robot & { estado: "ok" | "ojo" | "mal" | "info" })[] {
  const lista: Robot[] = [
    { nombre: "Importación de vacantes", fecha: m.robots.importacion, cada: 1, nota: "cada 20 min", critico: true },
    { nombre: "Vacantes nuevas entrando", fecha: m.robots.vacante_nueva, cada: 24, nota: "a diario", critico: true },
    { nombre: "Reenvío de aplicaciones a empresas", fecha: m.robots.reenvio, cada: m.robots.reenvio_pendientes > 0 ? 2 : 24 * 7, nota: m.robots.reenvio_pendientes ? `${m.robots.reenvio_pendientes} esperando` : "cada hora, 8 a. m.–8 p. m." },
    { nombre: "Publicación en redes", fecha: m.robots.redes, cada: 26, nota: "a diario" },
    { nombre: "Alertas a suscriptores", fecha: m.robots.alertas, cada: 26, nota: "a diario" },
    { nombre: "Gracias a empresas", fecha: m.robots.gracias, cada: 72, nota: "cuando publican" },
    { nombre: "Ferias de empleo", fecha: m.robots.ferias, cada: 24 * 10, nota: "rastreo diario" },
    { nombre: "Blog", fecha: m.robots.blog, cada: 24 * 21, nota: "ideal: 1 cada 3 semanas" },
  ];
  return lista.map((r) => {
    if (!r.fecha) return { ...r, estado: r.critico ? "mal" : "info" };
    const h = (Date.now() - new Date(r.fecha).getTime()) / 36e5;
    return { ...r, estado: h <= r.cada ? "ok" : h <= r.cada * 2 ? "ojo" : r.critico ? "mal" : "ojo" };
  });
}

function partes(m: DatosMando, reportes: number, discriminan: number): Parte[] {
  const c = m.calidad, a = c.activas || 1;
  const demanda = (p: DatosMando["periodo"]) => [p.aplicaciones[0] + p.alertas[0] + p.cuentas[0], p.aplicaciones[1] + p.alertas[1] + p.cuentas[1]] as Par;
  const [dHoy, dAnt] = demanda(m.periodo);
  const ratio = dAnt ? dHoy / dAnt : dHoy > 0 ? 2 : 1;
  const rb = robots(m).filter((r) => r.estado !== "info");
  return [
    { id: "salario", nombre: "Transparencia salarial", peso: 25, valor: clamp(c.con_salario / a / 0.5), detalle: `${pct(c.con_salario, a)}% con salario · meta 50%`, ir: "vacantes" },
    { id: "traccion", nombre: "Tracción de candidatos", peso: 20, valor: clamp(ratio / 2), detalle: `${n0(dHoy)} acciones vs ${n0(dAnt)} antes`, ir: "aplicaciones" },
    { id: "frescura", nombre: "Frescura del catálogo", peso: 15, valor: clamp(c.frescas_7d / a / 0.25), detalle: `${pct(c.frescas_7d, a)}% de esta semana · edad media ${c.edad_media_dias} días`, ir: "fotos" },
    { id: "completo", nombre: "Vacantes completas", peso: 15, valor: (c.con_aplicar + c.exp_indicada + c.con_area) / (3 * a), detalle: `${pct(c.exp_indicada, a)}% dice la experiencia · ${pct(c.con_area, a)}% con área clara`, ir: "vacantes" },
    { id: "robots", nombre: "Automatizaciones al día", peso: 15, valor: rb.length ? rb.filter((r) => r.estado === "ok").length / rb.length : 1, detalle: `${rb.filter((r) => r.estado === "ok").length} de ${rb.length} al día`, ir: "control" },
    { id: "confianza", nombre: "Confianza", peso: 10, valor: clamp(1 - reportes * 0.2 - discriminan * 0.05), detalle: reportes || discriminan ? `${reportes} reportes · ${discriminan} discriminan` : "Sin reportes ni vacantes que discriminen", ir: "reportes" },
  ];
}

function Medidor({ valor }: { valor: number }) {
  const r = 70, cx = 90, cy = 90, ini = Math.PI * 0.8, fin = Math.PI * 2.2;
  const ang = ini + (fin - ini) * (valor / 100);
  const punto = (t: number) => [cx + r * Math.cos(t), cy + r * Math.sin(t)] as const;
  const arco = (a: number, b: number) => { const [x1, y1] = punto(a), [x2, y2] = punto(b); return `M ${x1} ${y1} A ${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${x2} ${y2}`; };
  const color = valor >= 75 ? "#5fd49a" : valor >= 50 ? "#8ec5ff" : "#ffc93c";
  const banda = valor >= 75 ? "Saludable" : valor >= 50 ? "En camino" : "Necesita atención";
  return (
    <div className="relative mx-auto w-[180px]">
      <svg viewBox="0 0 180 160" className="w-full" role="img" aria-label={`Índice de salud ${valor} de 100: ${banda}`}>
        <path d={arco(ini, fin)} fill="none" stroke="rgb(255 255 255 / 0.14)" strokeWidth={14} strokeLinecap="round" />
        <path d={arco(ini, Math.max(ini + 0.01, ang))} fill="none" stroke={color} strokeWidth={14} strokeLinecap="round" className="mando-arco" />
      </svg>
      <div className="absolute inset-x-0 top-[52px] text-center">
        <p className="text-5xl font-extrabold tabular-nums leading-none">{valor}</p>
        <p className="mt-1 text-[11px] font-bold uppercase tracking-widest" style={{ color }}>{banda}</p>
      </div>
    </div>
  );
}

/* ───────────────────────── Piezas gráficas ───────────────────────── */
function Chispa({ datos, clase = "stroke-white" }: { datos: number[]; clase?: string }) {
  if (datos.length < 2) return null;
  const max = Math.max(1, ...datos), w = 100, h = 28;
  const pts = datos.map((d, i) => `${(i / (datos.length - 1)) * w},${h - 2 - (d / max) * (h - 4)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-7 w-full" aria-hidden="true">
      <polyline points={pts} fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" className={clase} />
    </svg>
  );
}

function Delta({ par, claro }: { par: Par; claro?: boolean }) {
  const v = variacion(par);
  const Icono = v.tono === "sube" || v.tono === "nuevo" ? ArrowUpRight : v.tono === "baja" ? ArrowDownRight : Minus;
  const color = claro
    ? v.tono === "baja" ? "bg-[#ffc93c]/20 text-[#ffe08a]" : v.tono === "igual" ? "bg-white/10 text-white/80" : "bg-[#5fd49a]/20 text-[#a6f0c8]"
    : v.tono === "baja" ? "bg-[#fff4d6] text-[#7a5600]" : v.tono === "igual" ? "bg-muted text-muted-foreground" : "bg-success/10 text-success";
  return <span className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums", color)}><Icono className="size-3" aria-hidden="true" />{v.texto}</span>;
}

/* ───────────────────────── Lecturas (insights) ───────────────────────── */
type Lectura = { tipo: "palanca" | "oportunidad" | "riesgo" | "logro"; titulo: string; texto: string; ir?: TabId; boton?: string };

function lecturas(m: DatosMando): Lectura[] {
  const out: Lectura[] = [];
  const c = m.calidad, a = c.activas || 1;
  const ps = pct(c.con_salario, a);
  if (ps < 50) out.push({ tipo: "palanca", titulo: `Solo ${ps}% de las vacantes muestra salario`, texto: `Es tu palanca más fuerte: ver el salario reduce la incertidumbre y sube la intención de aplicar. Hay ${n0(a - c.con_salario)} vacantes activas sin salario; empieza por las de empresas aliadas.`, ir: "vacantes", boton: "Ver vacantes" });

  // Tensión del mercado: interés (alertas + aplicaciones×3) por cada 100 vacantes
  const areas = m.areas.filter((x) => x.area !== "Otros" && x.oferta >= 10).map((x) => ({ ...x, interes: ((x.alertas + x.aplicaciones * 3) / x.oferta) * 100 }));
  if (areas.length >= 3) {
    const orden = [...areas].sort((x, y) => y.interes - x.interes);
    const alta = orden[0]!, baja = orden[orden.length - 1]!;
    if (alta.interes > 0) out.push({ tipo: "oportunidad", titulo: `${alta.area}: mucha gente, pocas vacantes`, texto: `${alta.alertas} personas tienen alerta de ${alta.area.toLowerCase()} y solo hay ${n0(alta.oferta)} vacantes activas. Prioriza esta área en la carga diaria y en el motor de empresas.`, ir: "crm", boton: "Abrir motor" });
    if (baja.oferta >= 100) out.push({ tipo: "oportunidad", titulo: `${baja.area} tiene ${n0(baja.oferta)} vacantes y poca demanda`, texto: `Casi nadie la está buscando. Es buen material para redes: un carrusel de «${baja.area}» puede atraer público nuevo.`, ir: "estudio", boton: "Estudio viral" });
  }

  // Tendencia más fuerte
  const nombres: Record<string, string> = { aplicaciones: "aplicaciones", alertas: "suscripciones a alertas", cuentas: "cuentas nuevas", vacantes: "vacantes nuevas", empresas_solas: "vacantes publicadas por empresas" };
  const cambios = Object.entries(nombres).map(([k, label]) => ({ label, par: m.periodo[k as keyof DatosMando["periodo"]], k })).filter((x) => x.par[1] >= 3);
  const peor = cambios.map((x) => ({ ...x, v: (x.par[0] - x.par[1]) / x.par[1] })).sort((x, y) => x.v - y.v)[0];
  const mejor = cambios.map((x) => ({ ...x, v: (x.par[0] - x.par[1]) / x.par[1] })).sort((x, y) => y.v - x.v)[0];
  if (mejor && mejor.v >= 0.15) out.push({ tipo: "logro", titulo: `Las ${mejor.label} subieron ${Math.round(mejor.v * 100)}%`, texto: `${n0(mejor.par[0])} contra ${n0(mejor.par[1])} del periodo anterior. Repite lo que hiciste estos días.` });
  if (peor && peor.v <= -0.2) out.push({ tipo: "riesgo", titulo: `Las ${peor.label} bajaron ${Math.abs(Math.round(peor.v * 100))}%`, texto: `${n0(peor.par[0])} contra ${n0(peor.par[1])} del periodo anterior.${peor.k === "empresas_solas" ? " Un recordatorio del motor de empresas puede reactivarlas." : ""}`, ir: peor.k === "empresas_solas" ? "aliadas" : undefined, boton: peor.k === "empresas_solas" ? "Ver aliadas" : undefined });

  // Mejor momento de la audiencia
  const top = [...m.ritmo].sort((x, y) => y[2] - x[2])[0];
  if (top && top[2] >= 2) out.push({ tipo: "palanca", titulo: `Tu gente se mueve los ${DIAS[top[0]]} a las ${top[1] % 12 || 12} ${top[1] < 12 ? "a. m." : "p. m."}`, texto: "Es la hora con más registros, alertas y aplicaciones de los últimos 90 días. Programa ahí las publicaciones importantes (30 minutos antes).", ir: "estudio", boton: "Preparar post" });

  if (c.por_vencer > 0) out.push({ tipo: "riesgo", titulo: `${n0(c.por_vencer)} vacantes vencen en 5 días o menos`, texto: "Renueva solo las que siguen vigentes; las demás deja que salgan solas para que el catálogo se vea fresco y confiable.", ir: "vacantes", boton: "Revisar" });
  if (m.robots.retenidas > 0) out.push({ tipo: "riesgo", titulo: `${m.robots.retenidas} aplicación${m.robots.retenidas === 1 ? "" : "es"} retenida${m.robots.retenidas === 1 ? "" : "s"} sin llegar a la empresa`, texto: "El reenvío automático las apartó (sin contacto de la empresa o con duda). Una persona está esperando respuesta.", ir: "aplicaciones", boton: "Ver aplicaciones" });
  if (m.embudo.vistas === 0) out.push({ tipo: "riesgo", titulo: "No está llegando el conteo de vistas", texto: "Sin vistas, el embudo empieza a ciegas: no sabemos qué vacantes atraen y no convierten. Hay que revisar el registro de vistas en la página de cada vacante." });
  if (c.salario_mediana) {
    const mejorPaga = [...m.areas].filter((x) => x.salario && x.con_salario >= 3).sort((x, y) => (y.salario ?? 0) - (x.salario ?? 0))[0];
    if (mejorPaga) out.push({ tipo: "logro", titulo: `Salario mediano publicado: ${rd(c.salario_mediana)}`, texto: `El área que mejor paga en Enlace es ${mejorPaga.area} (${rd(mejorPaga.salario)}). Dato listo para contenido del radar salarial.` });
  }
  return out.slice(0, 6);
}

const ESTILO_LECTURA = {
  palanca: { icono: Lightbulb, clase: "border-cta/30 bg-cta/5", etiqueta: "Palanca", color: "text-cta" },
  oportunidad: { icono: Sparkles, clase: "border-success/30 bg-success/5", etiqueta: "Oportunidad", color: "text-success" },
  riesgo: { icono: TriangleAlert, clase: "border-[#e0b100]/50 bg-[#fff8dc]", etiqueta: "Ojo", color: "text-[#9a6b00]" },
  logro: { icono: CheckCircle2, clase: "border-border bg-surface", etiqueta: "Logro", color: "text-primary" },
} as const;

/* ───────────────────────── Metas de la semana ───────────────────────── */
function semana(m: DatosMando) {
  const hoy = m.serie[m.serie.length - 1]?.dia ?? "";
  const dow = ((new Date(`${hoy}T12:00:00`).getDay() + 6) % 7) + 1; // 1 = lunes
  const dias = m.serie.slice(-dow);
  const suma = (k: "vacantes" | "aplicaciones" | "alertas" | "cuentas") => dias.reduce((s, d) => s + d[k], 0);
  return { dow, vacantes: suma("vacantes"), aplicaciones: suma("aplicaciones"), alertas: suma("alertas"), cuentas: suma("cuentas") };
}

function Anillo({ valor, meta, etiqueta, proyeccion, sufijo = "" }: { valor: number; meta: number; etiqueta: string; proyeccion?: number; sufijo?: string }) {
  const p = clamp(meta ? valor / meta : 0), r = 26, L = 2 * Math.PI * r;
  const llega = proyeccion !== undefined ? proyeccion >= meta : p >= 1;
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 64 64" className="size-16 shrink-0 -rotate-90" role="img" aria-label={`${etiqueta}: ${valor}${sufijo} de ${meta}${sufijo}`}>
        <circle cx={32} cy={32} r={r} fill="none" strokeWidth={7} className="stroke-muted" />
        <circle cx={32} cy={32} r={r} fill="none" strokeWidth={7} strokeLinecap="round" strokeDasharray={`${p * L} ${L}`} className={cn("mando-arco", p >= 1 ? "stroke-success" : "stroke-cta")} />
      </svg>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{etiqueta}</p>
        <p className="text-lg font-extrabold tabular-nums">{n0(valor)}{sufijo} <span className="text-sm font-semibold text-muted-foreground">/ {n0(meta)}{sufijo}</span></p>
        {proyeccion !== undefined && <p className={cn("text-xs font-semibold", llega ? "text-success" : "text-[#9a6b00]")}>{p >= 1 ? "¡Meta cumplida!" : `Al ritmo actual: ${n0(proyeccion)}${sufijo} el domingo`}</p>}
      </div>
    </div>
  );
}

function EditarMetas({ metas, onCerrar }: { metas: Metas; onCerrar: () => void }) {
  const [f, setF] = useState(metas);
  const [guardando, setGuardando] = useState(false);
  const qc = useQueryClient();
  const guardar = async () => {
    setGuardando(true);
    const { error } = await supabase.from("contenido_sitio").upsert({ clave: "metas_panel", valor: JSON.stringify(f), updated_at: new Date().toISOString() });
    setGuardando(false);
    if (error) return void toast.error("No se pudieron guardar las metas");
    toast.success("Metas guardadas");
    await qc.invalidateQueries({ queryKey: ["panel_mando"] });
    onCerrar();
  };
  const filas: [keyof Metas, string][] = [["vacantes", "Vacantes nuevas por semana"], ["aplicaciones", "Aplicaciones por semana"], ["alertas", "Suscripciones a alertas por semana"], ["cuentas", "Cuentas nuevas por semana"], ["pct_salario", "% de vacantes con salario"]];
  return (
    <div className="mt-4 grid gap-3 rounded-xl border border-border bg-background p-4 sm:grid-cols-2">
      {filas.map(([k, t]) => (
        <label key={k} className="block"><span className={rotulo}>{t}</span><input type="number" min={0} className={campo} value={f[k]} onChange={(e) => setF({ ...f, [k]: Math.max(0, Number(e.target.value) || 0) })} /></label>
      ))}
      <div className="flex items-end gap-2"><Button onClick={() => void guardar()} disabled={guardando}>{guardando && <Loader2 className="animate-spin" />}Guardar metas</Button><Button variant="ghost" onClick={onCerrar}><X /> Cancelar</Button></div>
    </div>
  );
}

/* ───────────────────────── Bloques ───────────────────────── */
function Tendencia({ serie }: { serie: DatosMando["serie"] }) {
  const [serieSel, setSerieSel] = useState<"demanda" | "vacantes">("demanda");
  const [hover, setHover] = useState<number | null>(null);
  const valores = serie.map((s) => (serieSel === "vacantes" ? { a: s.vacantes, b: 0 } : { a: s.aplicaciones + s.alertas + s.cuentas, b: s.aplicaciones }));
  const max = Math.max(1, ...valores.map((v) => v.a));
  const W = 600, H = 150, paso = W / serie.length;
  const sel = hover !== null ? serie[hover] : null;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-border p-0.5 text-xs font-bold" role="group" aria-label="Qué ver">
          {([["demanda", "Candidatos"], ["vacantes", "Vacantes"]] as const).map(([id, t]) => (
            <button key={id} type="button" onClick={() => setSerieSel(id)} aria-pressed={serieSel === id} className={cn("rounded-md px-3 py-1", serieSel === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{t}</button>
          ))}
        </div>
        <p className="min-h-5 text-xs text-muted-foreground" aria-live="polite">
          {sel ? <><strong className="text-foreground">{new Date(`${sel.dia}T12:00:00`).toLocaleDateString("es-DO", { weekday: "short", day: "numeric", month: "short" })}</strong> · {serieSel === "vacantes" ? `${sel.vacantes} vacantes` : `${sel.aplicaciones} aplicaciones · ${sel.alertas} alertas · ${sel.cuentas} cuentas`}</> : "Pasa el dedo o el ratón por las barras"}
        </p>
      </div>
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full touch-none" role="img" aria-label={`Últimos 30 días: ${serieSel === "vacantes" ? "vacantes nuevas" : "acciones de candidatos"} por día`} onMouseLeave={() => setHover(null)}>
        {[0.5, 1].map((g) => <line key={g} x1={0} x2={W} y1={H - H * g} y2={H - H * g} className="stroke-border" strokeDasharray="2 4" />)}
        {valores.map((v, i) => {
          const h = (v.a / max) * (H - 6), hb = (v.b / max) * (H - 6), x = i * paso;
          const finde = [0, 6].includes(new Date(`${serie[i]!.dia}T12:00:00`).getDay());
          return (
            <g key={serie[i]!.dia} onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)}>
              <rect x={x} y={0} width={paso} height={H} fill="transparent" />
              {finde && <rect x={x} y={H} width={paso} height={3} className="fill-border" />}
              <rect x={x + 2} y={H - h} width={paso - 4} height={Math.max(0, h)} rx={3} className={cn(serieSel === "vacantes" ? "fill-primary" : "fill-cta/35", hover === i && "opacity-80")} />
              {serieSel === "demanda" && hb > 0 && <rect x={x + 2} y={H - hb} width={paso - 4} height={hb} rx={3} className="fill-cta" />}
              {i % 5 === 4 && <text x={x + paso / 2} y={H + 14} textAnchor="middle" className="fill-muted-foreground text-[10px]">{serie[i]!.dia.slice(8)}/{serie[i]!.dia.slice(5, 7)}</text>}
            </g>
          );
        })}
        <text x={2} y={10} className="fill-muted-foreground text-[10px]">{max}</text>
      </svg>
      {serieSel === "demanda" && <p className="mt-1 flex gap-4 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-cta" /> Aplicaciones</span><span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-sm bg-cta/35" /> Alertas y cuentas</span></p>}
    </div>
  );
}

function Embudo({ e }: { e: DatosMando["embudo"] }) {
  const pasos = [
    { t: "Vieron una vacante", n: e.vistas },
    { t: "Aplicaron", n: e.aplicaciones },
    { t: "Llegó a la empresa", n: e.enviadas },
    { t: "En proceso", n: e.en_proceso },
    { t: "Entrevista", n: e.entrevista },
    { t: "Contratados", n: e.contratados },
  ];
  const max = Math.max(1, ...pasos.map((p) => p.n));
  return (
    <ol className="space-y-2">
      {pasos.map((p, i) => {
        const ant = i > 0 ? pasos[i - 1]!.n : 0;
        return (
          <li key={p.t}>
            <div className="flex items-baseline justify-between gap-2 text-sm"><span className="font-semibold">{p.t}</span><span className="tabular-nums"><strong>{n0(p.n)}</strong>{i > 0 && ant > 0 && <span className="ml-2 text-xs text-muted-foreground">{pct(p.n, ant)}% del paso anterior</span>}</span></div>
            <div className="mt-1 h-2.5 rounded-full bg-muted"><div className="mando-barra h-2.5 rounded-full bg-primary" style={{ width: `${Math.max(p.n ? 2 : 0, (p.n / max) * 100)}%`, opacity: 1 - i * 0.11 }} /></div>
          </li>
        );
      })}
      <li className="pt-1 text-xs text-muted-foreground">Últimos 30 días. «En proceso», «Entrevista» y «Contratados» solo se ven cuando la empresa mueve al candidato en su panel.</li>
    </ol>
  );
}

function Mercado({ areas, onIr }: { areas: DatosMando["areas"]; onIr: (t: TabId) => void }) {
  const filas = areas.filter((a) => a.oferta > 0).map((a) => ({ ...a, interes: ((a.alertas + a.aplicaciones * 3) / a.oferta) * 100 }));
  const maxO = Math.max(1, ...filas.map((f) => f.oferta));
  const prom = filas.reduce((s, f) => s + f.interes, 0) / (filas.length || 1);
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-sm">
        <caption className="sr-only">Oferta, interés y salario por área</caption>
        <thead><tr className="text-left text-xs uppercase tracking-wide text-muted-foreground"><th className="pb-2 font-semibold">Área</th><th className="pb-2 font-semibold">Vacantes activas</th><th className="pb-2 font-semibold">Interés*</th><th className="pb-2 text-right font-semibold">Salario mediano</th></tr></thead>
        <tbody>
          {filas.map((f) => {
            const estado = f.interes > prom * 1.6 ? { t: "Falta oferta", c: "bg-success/10 text-success", i: Flame } : f.interes < prom * 0.4 ? { t: "Poca demanda", c: "bg-muted text-muted-foreground", i: Minus } : null;
            return (
              <tr key={f.area} className="border-t border-border">
                <td className="py-2 pr-3 font-semibold">{f.area}{estado && <span className={cn("ml-2 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold", estado.c)}><estado.i className="size-3" aria-hidden="true" />{estado.t}</span>}</td>
                <td className="py-2 pr-3"><div className="flex items-center gap-2"><div className="h-2 flex-1 rounded-full bg-muted"><div className="mando-barra h-2 rounded-full bg-primary" style={{ width: `${(f.oferta / maxO) * 100}%` }} /></div><span className="w-10 text-right tabular-nums">{n0(f.oferta)}</span></div></td>
                <td className="py-2 pr-3 tabular-nums" title={`${f.alertas} alertas · ${f.aplicaciones} aplicaciones (30 días)`}>{f.interes.toFixed(1)} <span className="text-xs text-muted-foreground">({f.alertas} alertas · {f.aplicaciones} apl.)</span></td>
                <td className="py-2 text-right tabular-nums">{rd(f.salario)}<span className="block text-[11px] text-muted-foreground">{pct(f.con_salario, f.oferta)}% con salario</span></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-muted-foreground">*Interés = (alertas activas + aplicaciones del mes × 3) por cada 100 vacantes. Alto = la gente busca más de lo que hay. <button type="button" className="font-bold text-primary hover:underline" onClick={() => onIr("crm")}>Buscar empresas de esas áreas →</button></p>
    </div>
  );
}

function Ritmo({ ritmo }: { ritmo: DatosMando["ritmo"] }) {
  const mapa = new Map(ritmo.map(([d, h, n]) => [`${d}-${h}`, n]));
  const max = Math.max(1, ...ritmo.map((r) => r[2]));
  const total = ritmo.reduce((s, r) => s + r[2], 0);
  const top = [...ritmo].sort((a, b) => b[2] - a[2])[0];
  return (
    <div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[480px] gap-[3px]" style={{ gridTemplateColumns: "18px repeat(24, minmax(0, 1fr))" }} role="img" aria-label={`Actividad de candidatos por día y hora en los últimos 90 días. ${top ? `Pico: ${DIAS[top[0]]} a las ${top[1]}:00.` : ""}`}>
          <span />
          {Array.from({ length: 24 }, (_, h) => <span key={h} className="text-center text-[9px] text-muted-foreground">{h % 3 === 0 ? h : ""}</span>)}
          {DIAS_C.map((d, i) => (
            <div key={d} className="contents">
              <span className="text-[10px] font-bold leading-[14px] text-muted-foreground">{d}</span>
              {Array.from({ length: 24 }, (_, h) => {
                const n = mapa.get(`${i + 1}-${h}`) ?? 0;
                return <span key={h} title={`${DIAS[i + 1]} ${h}:00 · ${n}`} className="h-3.5 rounded-[3px]" style={{ background: n ? `rgb(29 111 242 / ${0.15 + 0.85 * (n / max)})` : "var(--muted)" }} />;
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">Menos <span className="flex gap-0.5">{[0.15, 0.4, 0.65, 1].map((o) => <span key={o} className="size-3 rounded-[3px]" style={{ background: `rgb(29 111 242 / ${o})` }} />)}</span> Más</span>
        <span>{n0(total)} acciones en 90 días (registros, alertas, aplicaciones, insignias)</span>
      </div>
    </div>
  );
}

function Calidad({ c }: { c: DatosMando["calidad"] }) {
  const a = c.activas || 1;
  const filas = [
    { t: "Con salario visible", v: c.con_salario, meta: 50 },
    { t: "Dice la experiencia", v: c.exp_indicada, meta: 70 },
    { t: "Con cómo aplicar", v: c.con_aplicar, meta: 98 },
    { t: "Con área clara (no «Otros»)", v: c.con_area, meta: 90 },
    { t: "Con enlace de la fuente", v: c.con_fuente_url, meta: 60 },
    { t: "Con imagen original", v: c.con_imagen, meta: 40 },
  ];
  return (
    <ul className="space-y-3">
      {filas.map((f) => {
        const p = pct(f.v, a), ok = p >= f.meta;
        return (
          <li key={f.t} className="text-sm">
            <div className="flex justify-between gap-2"><span>{f.t}</span><span className="tabular-nums"><strong className={ok ? "text-success" : ""}>{p}%</strong> <span className="text-xs text-muted-foreground">meta {f.meta}%</span></span></div>
            <div className="relative mt-1 h-2 rounded-full bg-muted">
              <div className={cn("mando-barra h-2 rounded-full", ok ? "bg-success" : "bg-cta")} style={{ width: `${p}%` }} />
              <span className="absolute top-[-3px] h-3.5 w-0.5 rounded bg-foreground/60" style={{ left: `${f.meta}%` }} aria-hidden="true" />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

const PUNTO = { ok: "bg-success", ojo: "bg-[#e0b100]", mal: "bg-destructive", info: "bg-border" } as const;
const ESTADO_ROBOT = { ok: "Al día", ojo: "Atrasado", mal: "Detenido", info: "Sin datos" } as const;

/** Primer nombre de quien entró, para el saludo. */
export function useMiNombre(uid: string): string {
  const nombre = useQuery({
    queryKey: ["mi_nombre", uid],
    queryFn: async () => {
      const sb = supabase as unknown as { from: (t: string) => { select: (c: string) => { eq: (k: string, v: string) => { maybeSingle: () => Promise<{ data: { nombre: string | null } | null }> } } } };
      return (await sb.from("profiles").select("nombre").eq("id", uid).maybeSingle()).data?.nombre ?? "";
    },
    enabled: !!uid,
    staleTime: Infinity,
  });
  return (nombre.data ?? "").trim().split(/\s+/)[0] ?? "";
}

/* ───────────────────────── Componente principal ───────────────────────── */
export function Mando({ reportes, discriminan, onIr, avisos, onAvisos, completo = true }: { reportes: number; discriminan: number; onIr: (t: TabId) => void; avisos: boolean; onAvisos: () => void; completo?: boolean }) {
  const [dias, setDias] = useState(7);
  const [editMetas, setEditMetas] = useState(false);
  const q = useMando(dias);
  const crmQ = useCrm();
  const m = q.data;
  const calc = useMemo(() => {
    if (!m) return null;
    const ps = partes(m, reportes, discriminan);
    const indice = Math.round(ps.reduce((s, p) => s + p.valor * p.peso, 0) / ps.reduce((s, p) => s + p.peso, 0) * 100);
    return { partes: ps, indice, lecturas: lecturas(m), robots: robots(m), semana: semana(m) };
  }, [m, reportes, discriminan]);

  if (q.isLoading) return <div className="flex justify-center py-16"><Loader2 className="size-6 animate-spin text-primary" /></div>;
  if (q.isError || !m || !calc) return <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">No pude cargar el centro de mando. <button className="font-bold underline" onClick={() => void q.refetch()}>Intentar de nuevo</button></p>;

  const metas: Metas = { ...METAS_BASE, ...m.metas };
  const sem = calc.semana;
  const proy = (v: number) => (sem.dow ? Math.round((v / sem.dow) * 7) : v);
  const ultimos = (k: "vacantes" | "aplicaciones" | "alertas" | "cuentas" | "vistas") => m.serie.slice(-Math.max(7, Math.min(30, dias === 1 ? 7 : dias))).map((s) => s[k]);
  const periodoTxt = dias === 1 ? "últimas 24 h" : `últimos ${dias} días`;

  const kpis: { k: keyof DatosMando["periodo"]; t: string; s?: "vacantes" | "aplicaciones" | "alertas" | "cuentas" | "vistas"; ir?: TabId }[] = [
    { k: "aplicaciones", t: "Aplicaciones", s: "aplicaciones", ir: "aplicaciones" },
    { k: "alertas", t: "Suscripciones a alertas", s: "alertas" },
    { k: "cuentas", t: "Cuentas nuevas", s: "cuentas", ir: "usuarios" },
    { k: "vacantes", t: "Vacantes nuevas", s: "vacantes", ir: "vacantes" },
    { k: "enviadas", t: "Enviadas a empresas", ir: "aplicaciones" },
    { k: "empresas_solas", t: "Publicadas por empresas", ir: "aliadas" },
    { k: "redes", t: "Compartidas en redes", ir: "estudio" },
    { k: "vistas", t: "Vistas de vacantes", s: "vistas" },
  ];

  const pantallaCompleta = () => {
    const el = document.getElementById("mando");
    if (!document.fullscreenElement) void el?.requestFullscreen?.().catch(() => toast.error("Tu navegador no permite pantalla completa aquí"));
    else void document.exitFullscreen();
  };

  return (
    <div id="mando" className="space-y-6 overflow-y-auto bg-background [&:fullscreen]:p-6">
      {/* ───── Cabina ───── */}
      <section className="hero-dark rounded-3xl p-5 sm:p-7" aria-label="Resumen general">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-white/70"><span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#5fd49a] opacity-75" /><span className="relative inline-flex size-2 rounded-full bg-[#5fd49a]" /></span>En vivo · actualizado {haceDesde(m.generado)}</p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Cómo va Enlace Laboral</h2>
            <p className="mt-1 max-w-xl text-sm text-white/75">Enlace Laboral tiene <strong className="text-white">{n0(m.calidad.activas)} vacantes activas</strong> de <strong className="text-white">{n0(m.calidad.empresas_distintas)} empresas</strong> y <strong className="text-white">{n0(m.comunidad.alertas_activas)} personas</strong> esperando alertas.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-white/10 p-1 text-xs font-bold" role="group" aria-label="Periodo">
              {[[1, "24 h"], [7, "7 días"], [30, "30 días"]].map(([d, t]) => (
                <button key={d} type="button" onClick={() => setDias(d as number)} aria-pressed={dias === d} className={cn("rounded-lg px-3 py-1.5 transition", dias === d ? "bg-white text-primary" : "text-white/80 hover:text-white")}>{t}</button>
              ))}
            </div>
            <button type="button" onClick={onAvisos} className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20" aria-pressed={avisos} title="Notificaciones en este dispositivo cuando entren aplicaciones, reportes o borradores">
              {avisos ? <Bell className="size-4" /> : <BellOff className="size-4" />}{avisos ? "Avisos activos" : "Activar avisos"}
            </button>
            <button type="button" onClick={() => void q.refetch()} className="grid size-9 place-items-center rounded-xl bg-white/10 hover:bg-white/20" aria-label="Actualizar"><RefreshCw className={cn("size-4", q.isFetching && "animate-spin")} /></button>
            <button type="button" onClick={pantallaCompleta} className="grid size-9 place-items-center rounded-xl bg-white/10 hover:bg-white/20" aria-label="Pantalla completa (modo TV)"><Maximize2 className="size-4" /></button>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[220px_1fr]">
          <div className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10">
            <p className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-widest text-white/70"><Gauge className="size-4" aria-hidden="true" />Índice de salud</p>
            <Medidor valor={calc.indice} />
            <ul className="mt-1 space-y-1.5">
              {calc.partes.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => onIr(p.ir)} className="group w-full text-left" title={p.detalle}>
                    <div className="flex justify-between text-[11px] text-white/80 group-hover:text-white"><span>{p.nombre}</span><span className="tabular-nums">{Math.round(p.valor * 100)}</span></div>
                    <div className="mt-0.5 h-1 rounded-full bg-white/10"><div className="mando-barra h-1 rounded-full" style={{ width: `${p.valor * 100}%`, background: p.valor >= 0.75 ? "#5fd49a" : p.valor >= 0.5 ? "#8ec5ff" : "#ffc93c" }} /></div>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className={cn("grid grid-cols-2 gap-3", completo && "md:grid-cols-4")}>
            {(completo ? kpis : kpis.slice(0, 4)).map((k) => {
              const par = m.periodo[k.k];
              const contenido = (
                <>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-white/65">{k.t}</p>
                  <p className="mt-1 flex items-baseline gap-2"><span className="text-3xl font-extrabold tabular-nums">{n0(par[0])}</span><Delta par={par} claro /></p>
                  <p className="text-[11px] text-white/55">{periodoTxt} · antes {n0(par[1])}</p>
                  {k.s && <div className={cn("mt-2 opacity-80", !completo && "lg:mt-auto lg:[&>svg]:h-20")}><Chispa datos={ultimos(k.s)} clase="stroke-[#8ec5ff]" /></div>}
                </>
              );
              const clase = "flex flex-col justify-start rounded-2xl bg-white/[0.06] p-3.5 sm:p-4 text-left ring-1 ring-white/10 transition";
              return k.ir ? <button key={k.k} type="button" onClick={() => onIr(k.ir!)} className={cn(clase, "hover:bg-white/[0.12]")}>{contenido}</button> : <div key={k.k} className={clase}>{contenido}</div>;
            })}
          </div>
        </div>
      </section>

      {/* ───── Lecturas ───── */}
      {calc.lecturas.length > 0 && (
        <section aria-labelledby="lecturas">
          <h2 id="lecturas" className="mb-3 flex items-center gap-2 text-base font-extrabold"><Brain className="size-5 text-cta" aria-hidden="true" />Lo que dicen los datos</h2>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {(completo ? calc.lecturas : calc.lecturas.slice(0, 3)).map((l) => {
              const e = ESTILO_LECTURA[l.tipo];
              return (
                <article key={l.titulo} className={cn("flex flex-col rounded-2xl border p-4", e.clase)}>
                  <p className={cn("flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest", e.color)}><e.icono className="size-3.5" aria-hidden="true" />{e.etiqueta}</p>
                  <h3 className="mt-1.5 font-extrabold leading-snug">{l.titulo}</h3>
                  <p className="mt-1 flex-1 text-sm text-muted-foreground">{l.texto}</p>
                  {l.ir && <Button size="sm" variant="outline" className="mt-3 self-start" onClick={() => onIr(l.ir!)}>{l.boton ?? "Ir"}</Button>}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {completo && <>
      {/* ───── Metas + robots ───── */}
      <div className="grid gap-6 lg:grid-cols-5">
        <Tarjeta className="lg:col-span-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><h2 className="flex items-center gap-2 text-base font-extrabold"><Target className="size-5 text-cta" aria-hidden="true" />Metas de la semana</h2><p className="mt-1 text-sm text-muted-foreground">De lunes a domingo · día {sem.dow} de 7. La proyección usa tu ritmo actual.</p></div>
            {!editMetas && <Button size="sm" variant="outline" onClick={() => setEditMetas(true)}><Pencil /> Ajustar metas</Button>}
          </div>
          {editMetas && <EditarMetas metas={metas} onCerrar={() => setEditMetas(false)} />}
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Anillo etiqueta="Vacantes nuevas" valor={sem.vacantes} meta={metas.vacantes} proyeccion={proy(sem.vacantes)} />
            <Anillo etiqueta="Aplicaciones" valor={sem.aplicaciones} meta={metas.aplicaciones} proyeccion={proy(sem.aplicaciones)} />
            <Anillo etiqueta="Suscripciones a alertas" valor={sem.alertas} meta={metas.alertas} proyeccion={proy(sem.alertas)} />
            <Anillo etiqueta="Cuentas nuevas" valor={sem.cuentas} meta={metas.cuentas} proyeccion={proy(sem.cuentas)} />
            <Anillo etiqueta="Vacantes con salario" valor={pct(m.calidad.con_salario, m.calidad.activas)} meta={metas.pct_salario} sufijo="%" />
          </div>
        </Tarjeta>

        <Tarjeta className="lg:col-span-2">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><Bot className="size-5 text-cta" aria-hidden="true" />Robots y automatizaciones</h2>
          <p className="mt-1 text-sm text-muted-foreground">Verde = trabajó cuando le tocaba.</p>
          <ul className="mt-4 space-y-2.5">
            {calc.robots.map((r) => (
              <li key={r.nombre} className="flex items-center gap-3 text-sm">
                <span className={cn("size-2.5 shrink-0 rounded-full", PUNTO[r.estado], r.estado === "mal" && "animate-pulse")} aria-hidden="true" />
                <span className="min-w-0 flex-1"><span className="font-semibold">{r.nombre}</span><span className="block text-xs text-muted-foreground">{r.nota}</span></span>
                <span className="text-right text-xs"><span className="block font-bold">{ESTADO_ROBOT[r.estado]}</span><span className="text-muted-foreground">{haceDesde(r.fecha)}</span></span>
              </li>
            ))}
          </ul>
          {m.robots.retenidas > 0 && <p className="mt-3 rounded-lg bg-[#fff8dc] px-3 py-2 text-xs font-semibold text-[#7a5600]">{m.robots.retenidas} aplicación(es) retenida(s) por el reenvío: revísalas en Aplicaciones.</p>}
          <Button size="sm" variant="outline" className="mt-4" onClick={() => onIr("control")}>Interruptores</Button>
        </Tarjeta>
      </div>

      {/* ───── Tendencia + embudo ───── */}
      <div className="grid gap-6 lg:grid-cols-5">
        <Tarjeta className="lg:col-span-3" titulo="Últimos 30 días"><Tendencia serie={m.serie} /></Tarjeta>
        <Tarjeta className="lg:col-span-2" titulo="Embudo del candidato"><Embudo e={m.embudo} /></Tarjeta>
      </div>

      {/* ───── Mercado ───── */}
      <Tarjeta titulo="Termómetro del mercado" ayuda="Dónde hay más vacantes, dónde hay más gente buscando y cuánto se paga. Vacantes activas de los últimos 30 días.">
        <Mercado areas={m.areas} onIr={onIr} />
      </Tarjeta>

      {/* ───── Ritmo + calidad ───── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Tarjeta titulo="Ritmo de tu audiencia" ayuda="Cuándo se registran, se suscriben y aplican (hora de RD). Úsalo para programar redes y correos."><Ritmo ritmo={m.ritmo} /></Tarjeta>
        <Tarjeta titulo="Calidad del catálogo" ayuda={`${n0(m.calidad.activas)} vacantes activas · edad media ${m.calidad.edad_media_dias} días · ${n0(m.calidad.consultoras)} de consultoras aprobadas`}><Calidad c={m.calidad} /></Tarjeta>
      </div>

      {/* ───── Comunidad, motor y vacantes estrella ───── */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Tarjeta titulo="Comunidad">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            {([["Cuentas", m.comunidad.cuentas, "usuarios"], ["Con CV guardado", m.comunidad.con_cv], ["Personas con alertas", m.comunidad.alertas_activas], ["En banco de talento", m.comunidad.visibles], ["Insignias logradas", m.comunidad.insignias], ["Seguidores de empresas", m.comunidad.seguidores], ["Empresas con cuenta", m.comunidad.empresas_cuenta, "empresas"], ["Alertas de ferias", m.comunidad.ferias]] as [string, number, TabId?][]).map(([t, v, ir]) => (
              <div key={t} className="rounded-xl bg-muted/60 p-3">
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t}</dt>
                <dd className="mt-0.5 text-xl font-extrabold tabular-nums">{ir ? <button type="button" className="hover:text-primary hover:underline" onClick={() => onIr(ir)}>{n0(v)}</button> : n0(v)}</dd>
              </div>
            ))}
          </dl>
        </Tarjeta>

        <Tarjeta titulo="Motor de empresas">
          {crmQ.isLoading && <Loader2 className="size-5 animate-spin text-primary" />}
          {crmQ.isError && <p className="text-sm text-muted-foreground">No pude leer el CRM ahora. <button type="button" className="font-bold text-primary underline" onClick={() => void crmQ.refetch()}>Reintentar</button></p>}
          {crmQ.data && (() => {
            const r = crmQ.data.resumen, c = crmQ.data.config;
            return (
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between rounded-xl bg-muted/60 p-3">
                  <span><span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Correos de hoy</span><strong className="text-xl tabular-nums">{crmQ.data.enviados_hoy}</strong> <span className="text-muted-foreground">/ {c.limite_diario}</span></span>
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", c.activo ? "bg-success/10 text-success" : "bg-muted text-muted-foreground")}>{c.activo ? "Enviando" : "En pausa"}</span>
                </div>
                <ul className="space-y-1.5">
                  {([["Empresas en el radar", r.total], ["Por contactar", r.por_contactar], ["En secuencia", r.en_secuencia], ["Respondieron", r.respondieron], ["Se registraron", r.registradas]] as const).map(([t, v]) => (
                    <li key={t} className="flex justify-between"><span>{t}</span><strong className="tabular-nums">{n0(v)}</strong></li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground">Tasa de respuesta: <strong className="text-foreground">{pct(r.respondieron, r.en_secuencia + r.respondieron + r.registradas)}%</strong></p>
              </div>
            );
          })()}
          <Button size="sm" variant="outline" className="mt-4" onClick={() => onIr("crm")}>Abrir motor</Button>
        </Tarjeta>

        <Tarjeta titulo={m.mas_vistas.length ? "Vacantes estrella" : "Vacantes con más aplicaciones"} ayuda="Últimos 30 días.">
          {(m.mas_vistas.length ? m.mas_vistas : m.top_vacantes).length === 0 ? <p className="text-sm text-muted-foreground">Todavía no hay aplicaciones este mes.</p> : (
            <ol className="space-y-2">
              {(m.mas_vistas.length ? m.mas_vistas : m.top_vacantes).map((v, i) => (
                <li key={v.id} className="flex items-start gap-2 text-sm">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">{i + 1}</span>
                  <a href={`/vacantes/${v.id}`} target="_blank" rel="noreferrer" className="min-w-0 flex-1 hover:underline"><span className="line-clamp-1 font-semibold">{v.titulo}</span><span className="line-clamp-1 text-xs text-muted-foreground">{v.empresa ?? "Empresa no indicada"}</span></a>
                  <span className="shrink-0 text-right text-xs tabular-nums"><strong>{v.aplicaciones}</strong> apl.{v.vistas ? <span className="block text-muted-foreground">{v.vistas} vistas</span> : null}</span>
                </li>
              ))}
            </ol>
          )}
        </Tarjeta>
      </div>

      </>}

      <p className="flex items-center justify-center gap-1.5 pb-2 text-xs text-muted-foreground"><Activity className="size-3.5" aria-hidden="true" />Se actualiza solo · <Clock className="size-3.5" aria-hidden="true" />hora de República Dominicana · atajo <kbd className="rounded border border-border bg-surface px-1 font-mono">Ctrl K</kbd> para buscar cualquier cosa</p>
    </div>
  );
}
