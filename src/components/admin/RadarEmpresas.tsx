import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight, ArrowUpRight, BadgeCheck, Building2, ChevronDown, Crown, Download, ExternalLink, Eye, Flame, Loader2,
  Mail, MessageCircle, MousePointerClick, RefreshCw, Search, Send, Sparkles, Target, UserCheck, Users,
} from "lucide-react";
import { toast } from "sonner";

import { Tarjeta, haceDesde, type TabId } from "@/components/admin/comun";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { supabase } from "@/integrations/supabase/client";
import { CONSULTORA } from "@/lib/motivar-empresas";
import { cn } from "@/lib/utils";

/**
 * Radar de empresas (7 dic 2026): todas las empresas que existen en Enlace, por sus vacantes o por su cuenta,
 * con su ranking de vistas, aplicaciones, seguidores y si ya están registradas, verificadas, con perfil
 * reclamado o contactadas por el Motor. Más el ranking de publicaciones. Datos: RPC `radar_empresas(p_dias)`.
 */

type Cuenta = { id: string; n: string; ver: boolean; plan: string; hasta: string | null; rec: boolean; at: string; mi: number; marca: boolean; cn: string | null; ce: string | null; ct: string | null; web: string | null };
type Crm = { e: string | null; u: string | null; cn: string | null; ce: string | null; ct: string | null; paso: number | null; x: boolean | null; seg: string | null };
type Emp = {
  s: string; n: string; tot: number; act: number; nue: number; pro: number; sal: number;
  vi: number; via: number; vit: number; ap: number; apa: number; apt: number;
  ult: string | null; pri: string | null; ar: string | null; pv: string | null; li: boolean;
  seg: number; segn: number; op: number; opp: number | null; con: number; sh: number;
  cu: Cuenta | null; crm: Crm | null;
};
type Vac = { id: string; t: string; n: string; s: string; ar: string | null; pv: string | null; e: string; at: string; vi: number; vit: number; ap: number; apt: number; pro: boolean; f: string | null; sal: boolean; de: boolean; act: boolean };
type Datos = { dias: number; generado: string; empresas: Emp[]; vacantes: Vac[]; totales: { vistas: number; vistas_ant: number; apps: number; apps_ant: number; cuentas_nuevas: number } };

type Estado = "verificada" | "cuenta" | "contactada" | "prospecto" | "sin";
type Fila = Emp & { estado: Estado; conv: number; tend: number; indice: number; consultora: boolean };

const PERIODOS = [{ d: 7, t: "7 días" }, { d: 30, t: "30 días" }, { d: 90, t: "90 días" }, { d: 3650, t: "Todo" }];
const fmt = (n: number) => n.toLocaleString("es-DO");
const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 1000) / 10 : 0);
const cambio = (a: number, b: number) => (b > 0 ? Math.round(((a - b) / b) * 100) : a > 0 ? 100 : 0);
const fecha = (f: string | null) => (f ? new Date(f).toLocaleDateString("es-DO", { day: "numeric", month: "short", year: "numeric" }) : "—");

const ESTADO: Record<Estado, { t: string; c: string; orden: number }> = {
  verificada: { t: "Verificada", c: "bg-success/10 text-success", orden: 0 },
  cuenta: { t: "Con cuenta", c: "bg-[#1d6ff2]/10 text-[#1557c4]", orden: 1 },
  contactada: { t: "Contactada · sin cuenta", c: "bg-[#fff4d6] text-[#7a5600]", orden: 2 },
  prospecto: { t: "En el Motor", c: "bg-muted text-muted-foreground", orden: 3 },
  sin: { t: "No registrada", c: "bg-destructive/10 text-destructive", orden: 4 },
};

const estadoDe = (e: Emp): Estado =>
  e.cu ? (e.cu.ver ? "verificada" : "cuenta") : e.crm && e.crm.e === "contactado" ? "contactada" : e.crm && !e.crm.x ? "prospecto" : "sin";

type Orden = "indice" | "vi" | "ap" | "conv" | "seg" | "act" | "tend" | "tot";
const ORDENES: { k: Orden; t: string }[] = [
  { k: "indice", t: "Índice de tracción" }, { k: "vi", t: "Más vistas" }, { k: "ap", t: "Más aplicaciones" },
  { k: "conv", t: "Mejor conversión" }, { k: "seg", t: "Más seguidores" }, { k: "act", t: "Más vacantes activas" },
  { k: "tend", t: "Mayor crecimiento" }, { k: "tot", t: "Más vacantes en la historia" },
];
type Filtro = "todas" | "registradas" | "verificadas" | "sin" | "contactadas" | "activas" | "propias" | "consultoras";
const FILTROS: { k: Filtro; t: string }[] = [
  { k: "todas", t: "Todas" }, { k: "registradas", t: "Con cuenta" }, { k: "verificadas", t: "Verificadas" },
  { k: "sin", t: "Sin cuenta" }, { k: "contactadas", t: "Contactadas sin cuenta" }, { k: "activas", t: "Con vacantes ahora" },
  { k: "propias", t: "Publican solas" }, { k: "consultoras", t: "Consultoras" },
];

function Tendencia({ a, b }: { a: number; b: number }) {
  if (!a && !b) return null;
  const c = cambio(a, b);
  if (!b) return <span className="ml-1 rounded bg-[#1d6ff2]/10 px-1 text-[10px] font-bold text-[#1557c4]">nuevo</span>;
  return (
    <span className={cn("ml-1 inline-flex items-center text-[11px] font-bold", c >= 0 ? "text-success" : "text-destructive")}>
      {c >= 0 ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}{Math.abs(c)}%
    </span>
  );
}

function Indicador({ icono: I, titulo, valor, nota, a, b, onClick, className }: { icono: typeof Eye; titulo: string; valor: string; nota?: string; a?: number; b?: number; onClick?: () => void; className?: string }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag type={onClick ? "button" : undefined} onClick={onClick} className={cn("rounded-2xl border border-border bg-surface p-4 text-left", onClick && "lift transition hover:border-primary", className)}>
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><I className="size-3.5" aria-hidden="true" />{titulo}</p>
      <p className="mt-1 text-3xl font-extrabold tabular-nums">{valor}{a !== undefined && b !== undefined && <Tendencia a={a} b={b} />}</p>
      {nota && <p className="mt-1 text-xs text-muted-foreground">{nota}</p>}
    </Tag>
  );
}

export function RadarEmpresas({ onIr }: { onIr?: (t: TabId) => void }) {
  const [dias, setDias] = useState(30);
  const [datos, setDatos] = useState<Datos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [vista, setVista] = useState<"empresas" | "publicaciones" | "oportunidades">("empresas");
  const [q, setQ] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [orden, setOrden] = useState<Orden>("indice");
  const [abierta, setAbierta] = useState<string | null>(null);
  const [limite, setLimite] = useState(50);
  const [ordenVac, setOrdenVac] = useState<"ap" | "vi" | "conv">("ap");
  const [soloActivas, setSoloActivas] = useState(true);

  const cargar = useCallback(async (d: number) => {
    setCargando(true);
    const { data, error } = await supabase.rpc("radar_empresas" as never, { p_dias: d } as never);
    if (error) toast.error("No se pudo leer el radar de empresas.");
    else setDatos(data as unknown as Datos);
    setCargando(false);
  }, []);
  useEffect(() => { void cargar(dias); }, [cargar, dias]);

  const filas: Fila[] = useMemo(() => {
    const es = datos?.empresas ?? [];
    const max = (k: (e: Emp) => number) => Math.max(1, ...es.map(k));
    const lg = (v: number, m: number) => Math.log1p(v) / Math.log1p(m);
    const mVi = max((e) => e.vi), mAp = max((e) => e.ap), mSeg = max((e) => e.seg), mAct = max((e) => e.act);
    return es.map((e) => {
      // Índice de tracción 0–100: interés (vistas), acción (aplicaciones), lealtad (seguidores) y presencia (activas).
      const indice = Math.round(lg(e.vi, mVi) * 35 + lg(e.ap, mAp) * 35 + lg(e.seg, mSeg) * 15 + lg(e.act, mAct) * 15);
      return { ...e, estado: estadoDe(e), conv: pct(e.ap, e.vi), tend: e.via ? cambio(e.vi, e.via) : e.vi ? 100 : 0, indice, consultora: CONSULTORA.test(e.n) };
    });
  }, [datos]);

  const resumen = useMemo(() => {
    const c = (f: (x: Fila) => boolean) => filas.filter(f).length;
    return {
      total: filas.length,
      conVacantes: c((f) => f.tot > 0),
      activas: c((f) => f.act > 0),
      motor: c((f) => !!f.crm),
      contactadas: c((f) => f.crm?.e === "contactado" || !!f.cu),
      cuenta: c((f) => !!f.cu),
      verificadas: c((f) => !!f.cu?.ver),
      reclamadas: c((f) => !!f.cu?.rec),
      propias: c((f) => f.pro > 0),
      marca: c((f) => !!f.cu?.marca),
    };
  }, [filas]);

  const lista = useMemo(() => {
    const t = q.trim().normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const ok = (f: Fila) => {
      if (t && !`${f.n} ${f.s} ${f.ar ?? ""} ${f.pv ?? ""}`.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().includes(t)) return false;
      switch (filtro) {
        case "registradas": return !!f.cu;
        case "verificadas": return !!f.cu?.ver;
        case "sin": return !f.cu && !f.consultora;
        case "contactadas": return f.estado === "contactada";
        case "activas": return f.act > 0;
        case "propias": return f.pro > 0;
        case "consultoras": return f.consultora;
        default: return true;
      }
    };
    const val = (f: Fila): number => (orden === "conv" ? (f.vi >= 10 ? f.conv : -1) : orden === "tend" ? (f.vi >= 10 ? f.tend : -1e9) : f[orden]);
    return filas.filter(ok).sort((a, b) => val(b) - val(a) || b.vi - a.vi || b.tot - a.tot);
  }, [filas, q, filtro, orden]);

  const lecturas = useMemo(() => {
    const L: { tipo: string; texto: string; accion?: () => void; boton?: string }[] = [];
    const sinCuenta = filas.filter((f) => !f.cu && !f.consultora && f.vi > 0).sort((a, b) => b.vi - a.vi);
    if (sinCuenta[0]) L.push({ tipo: "Oportunidad", texto: `${sinCuenta[0].n} tuvo ${fmt(sinCuenta[0].vi)} vistas y no tiene cuenta. ${sinCuenta.slice(0, 10).length} empresas así concentran ${fmt(sinCuenta.slice(0, 10).reduce((s, f) => s + f.vi, 0))} vistas: invítalas a reclamar su perfil.`, accion: () => { setVista("oportunidades"); }, boton: "Ver oportunidades" });
    const fria = filas.filter((f) => f.vi >= 40 && f.ap === 0).sort((a, b) => b.vi - a.vi)[0];
    if (fria) L.push({ tipo: "Ojo", texto: `${fria.n}: ${fmt(fria.vi)} personas vieron sus vacantes y nadie aplicó. Suele pasar cuando no dicen salario o cómo aplicar.`, accion: () => { setQ(fria.n); setFiltro("todas"); setVista("empresas"); setAbierta(fria.s); }, boton: "Revisar" });
    const dormidas = filas.filter((f) => f.cu?.ver && f.act === 0);
    if (dormidas.length) L.push({ tipo: "Palanca", texto: `${dormidas.length} empresa${dormidas.length === 1 ? "" : "s"} verificada${dormidas.length === 1 ? "" : "s"} sin vacantes activas (${dormidas.slice(0, 3).map((f) => f.n).join(", ")}${dormidas.length > 3 ? "…" : ""}). Un mensaje directo las puede activar.`, accion: () => { setFiltro("verificadas"); setOrden("act"); setVista("empresas"); }, boton: "Ver verificadas" });
    const sube = filas.filter((f) => f.via >= 10).sort((a, b) => b.tend - a.tend)[0];
    if (sube && sube.tend > 0) L.push({ tipo: "Logro", texto: `${sube.n} es la que más crece: +${sube.tend}% de vistas frente al periodo anterior.` });
    const mejor = filas.filter((f) => f.vi >= 20).sort((a, b) => b.conv - a.conv)[0];
    if (mejor && mejor.conv > 0) L.push({ tipo: "Logro", texto: `${mejor.n} convierte mejor: de cada 100 que ven sus vacantes, ${mejor.conv} aplican.` });
    return L.slice(0, 4);
  }, [filas]);

  const vacantes = useMemo(() => {
    const vs = (datos?.vacantes ?? []).filter((v) => !soloActivas || v.act);
    const val = (v: Vac) => (ordenVac === "conv" ? (v.vi >= 10 ? v.ap / v.vi : -1) : v[ordenVac]);
    return [...vs].sort((a, b) => val(b) - val(a) || b.vi - a.vi);
  }, [datos, ordenVac, soloActivas]);

  const exportar = () => {
    const enc = ["posicion", "empresa", "estado", "verificada", "perfil_reclamado", "plan", "vacantes_activas", "vacantes_total", "publica_sola", "vistas", "vistas_periodo_anterior", "aplicaciones", "conversion_%", "seguidores", "contrataciones", "indice", "ultima_vacante", "area", "provincia", "contacto", "correo", "telefono", "perfil"];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const filasCsv = lista.map((f, i) => [i + 1, f.n, ESTADO[f.estado].t, f.cu?.ver ? "sí" : "no", f.cu?.rec ? "sí" : "no", f.cu?.plan ?? "", f.act, f.tot, f.pro, f.vi, f.via, f.ap, f.conv, f.seg, f.con, f.indice, f.ult?.slice(0, 10) ?? "", f.ar ?? "", f.pv ?? "", f.cu?.cn ?? f.crm?.cn ?? "", f.cu?.ce ?? f.crm?.ce ?? "", f.cu?.ct ?? f.crm?.ct ?? "", `https://enlacelaboralrd.com/empresa/${f.s}`].map(esc).join(","));
    const blob = new Blob(["﻿" + [enc.join(","), ...filasCsv].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `radar-empresas-${dias === 3650 ? "todo" : `${dias}d`}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (cargando && !datos) return <div className="flex justify-center py-16"><Loader2 className="size-6 animate-spin text-primary" /></div>;
  if (!datos) return <p className="py-10 text-center text-sm text-muted-foreground">No se pudo cargar el radar. <button type="button" className="font-semibold text-primary underline" onClick={() => void cargar(dias)}>Reintentar</button></p>;

  const T = datos.totales;
  const podio = [...filas].filter((f) => !f.consultora).sort((a, b) => b.indice - a.indice).slice(0, 3);
  const embudo = [
    { t: "Existen en Enlace", n: resumen.total, d: "Por sus vacantes o su cuenta" },
    { t: "En el Motor de empresas", n: resumen.motor, d: "Tenemos su contacto" },
    { t: "Ya contactadas", n: resumen.contactadas, d: "Recibieron la invitación" },
    { t: "Con cuenta", n: resumen.cuenta, d: "Se registraron" },
    { t: "Verificadas", n: resumen.verificadas, d: `${resumen.reclamadas} con perfil reclamado` },
    { t: "Publican solas", n: resumen.propias, d: `${resumen.marca} con marca empleadora` },
  ];
  const oportunidades = filas.filter((f) => !f.cu && !f.consultora && (f.vi > 0 || f.ap > 0 || f.seg > 0)).sort((a, b) => b.indice - a.indice).slice(0, 40);

  return (
    <div className="space-y-5">
      {/* Cabina */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b2e5c] via-[#12408a] to-[#1d6ff2] p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.15em] text-[#ffd84d]"><Target className="size-3.5" />Radar de empresas</p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{fmt(resumen.total)} empresas en Enlace</h2>
            <p className="mt-1 text-sm text-white/80">{fmt(resumen.activas)} contratando ahora · {fmt(resumen.cuenta)} con cuenta · {fmt(resumen.verificadas)} verificadas · actualizado {haceDesde(datos.generado)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {PERIODOS.map((p) => (
              <button key={p.d} type="button" onClick={() => setDias(p.d)} className={cn("rounded-full px-3 py-1.5 text-xs font-bold transition", dias === p.d ? "bg-[#ffd84d] text-[#0b2e5c]" : "bg-white/10 hover:bg-white/20")}>{p.t}</button>
            ))}
            <button type="button" onClick={() => void cargar(dias)} aria-label="Actualizar" className="rounded-full bg-white/10 p-2 hover:bg-white/20"><RefreshCw className={cn("size-3.5", cargando && "animate-spin")} /></button>
          </div>
        </div>
        {podio.length > 0 && (
          <div className="mt-5 grid gap-2 sm:grid-cols-3">
            {podio.map((f, i) => (
              <button key={f.s} type="button" onClick={() => { setVista("empresas"); setQ(f.n); setFiltro("todas"); setAbierta(f.s); }} className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 text-left transition hover:bg-white/15">
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold", i === 0 ? "bg-[#ffd84d] text-[#0b2e5c]" : "bg-white/20")}>{i === 0 ? <Crown className="size-4" /> : i + 1}</span>
                <div className="min-w-0">
                  <p className="truncate font-bold">{f.n}</p>
                  <p className="text-xs text-white/75">{fmt(f.vi)} vistas · {fmt(f.ap)} aplicaciones · índice {f.indice}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Indicadores */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Indicador icono={Eye} titulo="Vistas" valor={fmt(T.vistas)} a={T.vistas} b={T.vistas_ant} nota="Personas que abrieron vacantes" />
        <Indicador icono={Send} titulo="Aplicaciones" valor={fmt(T.apps)} a={T.apps} b={T.apps_ant} nota="Aplicaron dentro de Enlace" />
        <Indicador icono={MousePointerClick} titulo="Conversión" valor={`${pct(T.apps, T.vistas)}%`} nota="De cada 100 que ven, aplican" />
        <Indicador icono={UserCheck} titulo="Con cuenta" valor={fmt(resumen.cuenta)} nota={`${T.cuentas_nuevas} nuevas en el periodo`} onClick={() => { setVista("empresas"); setFiltro("registradas"); }} />
        <Indicador icono={Flame} titulo="Por invitar" valor={fmt(oportunidades.length)} nota="Con público y sin cuenta" onClick={() => setVista("oportunidades")} className="col-span-2 lg:col-span-1" />
      </div>

      {/* Embudo + lecturas */}
      <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <Tarjeta titulo="Embudo de registro" ayuda="De empresa que aparece en Enlace a empresa que publica sola.">
          <div className="space-y-2">
            {embudo.map((p, i) => {
              const w = Math.max(4, pct(p.n, embudo[0]!.n));
              return (
                <div key={p.t}>
                  <div className="flex items-baseline justify-between text-sm"><span className="font-semibold">{p.t}</span><span className="tabular-nums"><b>{fmt(p.n)}</b>{i > 0 && <span className="ml-1.5 text-xs text-muted-foreground">{pct(p.n, embudo[i - 1]!.n)}% del paso anterior</span>}</span></div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-r from-[#1d6ff2] to-[#12408a]" style={{ width: `${w}%` }} /></div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{p.d}</p>
                </div>
              );
            })}
          </div>
        </Tarjeta>
        <Tarjeta titulo="Lo que dicen los datos" ayuda="Lecturas automáticas del periodo.">
          <div className="space-y-2">
            {lecturas.length === 0 && <p className="text-sm text-muted-foreground">Todavía no hay suficientes datos en este periodo.</p>}
            {lecturas.map((l, i) => (
              <div key={i} className="rounded-xl bg-muted/50 p-3 text-sm">
                <span className={cn("mr-2 rounded-full px-2 py-0.5 text-[11px] font-extrabold uppercase", { Oportunidad: "bg-[#fff4d6] text-[#7a5600]", Ojo: "bg-destructive/10 text-destructive", Palanca: "bg-[#1d6ff2]/10 text-[#1557c4]", Logro: "bg-success/10 text-success" }[l.tipo])}>{l.tipo}</span>
                {l.texto}
                {l.accion && <button type="button" onClick={l.accion} className="ml-2 font-semibold text-primary underline">{l.boton}</button>}
              </div>
            ))}
          </div>
        </Tarjeta>
      </div>

      {/* Vistas */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1 rounded-full bg-muted p-1">
          {([["empresas", "Ranking de empresas", Building2], ["publicaciones", "Ranking de publicaciones", Sparkles], ["oportunidades", "Oportunidades", Flame]] as const).map(([k, t, I]) => (
            <button key={k} type="button" onClick={() => setVista(k)} className={cn("flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold transition", vista === k ? "bg-background shadow" : "text-muted-foreground hover:text-foreground")}><I className="size-4" /><span className="hidden sm:inline">{t}</span><span className="sm:hidden">{t.split(" ").pop()}</span></button>
          ))}
        </div>
        {vista === "empresas" && <button type="button" onClick={exportar} className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-semibold hover:border-primary"><Download className="size-4" />Descargar Excel (CSV)</button>}
      </div>

      {vista === "empresas" && (
        <Tarjeta>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-[14rem] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input value={q} onChange={(e) => { setQ(e.target.value); setLimite(50); }} placeholder="Buscar empresa, área o provincia… ¿ya está registrada?" className="w-full rounded-xl border border-input bg-background py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary" />
            </label>
            <select value={orden} onChange={(e) => setOrden(e.target.value as Orden)} className="rounded-xl border border-input bg-background px-3 py-2.5 text-sm font-semibold">
              {ORDENES.map((o) => <option key={o.k} value={o.k}>{o.t}</option>)}
            </select>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {FILTROS.map((f) => {
              const n = f.k === "todas" ? filas.length : f.k === "registradas" ? resumen.cuenta : f.k === "verificadas" ? resumen.verificadas : f.k === "activas" ? resumen.activas : f.k === "propias" ? resumen.propias : f.k === "contactadas" ? filas.filter((x) => x.estado === "contactada").length : f.k === "consultoras" ? filas.filter((x) => x.consultora).length : filas.filter((x) => !x.cu && !x.consultora).length;
              return <button key={f.k} type="button" onClick={() => { setFiltro(f.k); setLimite(50); }} className={cn("rounded-full border px-3 py-1 text-xs font-bold transition", filtro === f.k ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary")}>{f.t} <span className="opacity-70">{fmt(n)}</span></button>;
            })}
          </div>
          {q.trim() && (
            <p className="mt-3 rounded-xl bg-muted/50 px-3 py-2 text-sm">
              {lista.length === 0 ? <>«{q.trim()}» <b>no aparece en Enlace</b>: no tiene vacantes ni cuenta. Puedes buscarla en el Motor de empresas.</> : <>{lista.length} resultado{lista.length === 1 ? "" : "s"}: {lista.slice(0, 3).map((f) => `${f.n} (${ESTADO[f.estado].t.toLowerCase()})`).join(" · ")}</>}
            </p>
          )}

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-2">#</th><th className="py-2 pr-2">Empresa</th><th className="py-2 pr-2 text-right">Activas</th>
                  <th className="py-2 pr-2 text-right">Vistas</th><th className="py-2 pr-2 text-right">Aplicaron</th><th className="py-2 pr-2 text-right">Conv.</th>
                  <th className="py-2 pr-2 text-right">Siguen</th><th className="py-2 pr-2">Índice</th><th />
                </tr>
              </thead>
              <tbody>
                {lista.slice(0, limite).map((f, i) => {
                  const ab = abierta === f.s;
                  return [
                    <tr key={f.s} onClick={() => setAbierta(ab ? null : f.s)} className={cn("cursor-pointer border-b border-border/60 transition hover:bg-muted/40", ab && "bg-muted/40")}>
                      <td className="py-2.5 pr-2 font-extrabold tabular-nums text-muted-foreground">{i < 3 && orden !== "tend" ? ["🥇", "🥈", "🥉"][i] : i + 1}</td>
                      <td className="py-2.5 pr-2">
                        <div className="flex items-center gap-2.5">
                          <EmpresaAvatar nombre={f.n} className="size-8 text-sm" />
                          <div className="min-w-0">
                            <p className="truncate font-bold">{f.n}{f.cu?.ver && <BadgeCheck className="ml-1 inline size-4 text-success" />}</p>
                            <p className="flex flex-wrap items-center gap-1 text-[11px]">
                              <span className={cn("rounded-full px-1.5 py-0.5 font-bold", ESTADO[f.estado].c)}>{ESTADO[f.estado].t}</span>
                              {f.cu?.rec && <span className="rounded-full bg-success/10 px-1.5 py-0.5 font-bold text-success">Perfil reclamado</span>}
                              {f.pro > 0 && <span className="rounded-full bg-[#ffd84d]/40 px-1.5 py-0.5 font-bold text-[#7a5600]">Publica sola</span>}
                              {f.consultora && <span className="rounded-full bg-muted px-1.5 py-0.5 font-bold text-muted-foreground">Consultora</span>}
                              {f.li && <span className="text-muted-foreground">LinkedIn</span>}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 pr-2 text-right tabular-nums">{f.act || <span className="text-muted-foreground">0</span>}</td>
                      <td className="py-2.5 pr-2 text-right tabular-nums font-semibold">{fmt(f.vi)}<Tendencia a={f.vi} b={f.via} /></td>
                      <td className="py-2.5 pr-2 text-right tabular-nums font-semibold">{fmt(f.ap)}</td>
                      <td className="py-2.5 pr-2 text-right tabular-nums">{f.vi ? `${f.conv}%` : "—"}</td>
                      <td className="py-2.5 pr-2 text-right tabular-nums">{f.seg || "—"}</td>
                      <td className="py-2.5 pr-2"><div className="flex items-center gap-2"><div className="h-2 w-16 overflow-hidden rounded-full bg-muted"><div className={cn("h-full rounded-full", f.indice >= 66 ? "bg-success" : f.indice >= 33 ? "bg-[#1d6ff2]" : "bg-[#c27803]")} style={{ width: `${Math.max(3, f.indice)}%` }} /></div><span className="text-xs font-bold tabular-nums">{f.indice}</span></div></td>
                      <td className="py-2.5"><ChevronDown className={cn("size-4 text-muted-foreground transition", ab && "rotate-180")} /></td>
                    </tr>,
                    ab && <tr key={`${f.s}-d`}><td colSpan={9} className="bg-muted/30 p-0"><Detalle f={f} onIr={onIr} /></td></tr>,
                  ];
                })}
              </tbody>
            </table>
            {lista.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Ninguna empresa con ese filtro.</p>}
          </div>
          {lista.length > limite && <button type="button" onClick={() => setLimite((l) => l + 100)} className="mt-3 w-full rounded-xl border border-border py-2 text-sm font-semibold hover:border-primary">Ver 100 más ({fmt(lista.length - limite)} restantes)</button>}
        </Tarjeta>
      )}

      {vista === "publicaciones" && (
        <Tarjeta titulo="Publicaciones que más se mueven" ayuda={`Vistas y aplicaciones en ${dias === 3650 ? "toda la historia" : `los últimos ${dias} días`}. Las marcadas en rojo atraen miradas pero no aplicaciones.`}>
          <div className="flex flex-wrap items-center gap-2">
            {([["ap", "Más aplicaciones"], ["vi", "Más vistas"], ["conv", "Mejor conversión"]] as const).map(([k, t]) => (
              <button key={k} type="button" onClick={() => setOrdenVac(k)} className={cn("rounded-full border px-3 py-1 text-xs font-bold", ordenVac === k ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary")}>{t}</button>
            ))}
            <label className="ml-auto flex items-center gap-2 text-sm"><input type="checkbox" checked={soloActivas} onChange={(e) => setSoloActivas(e.target.checked)} />Solo activas</label>
          </div>
          <div className="mt-4 space-y-2">
            {vacantes.slice(0, 60).map((v, i) => {
              const fria = v.vi >= 30 && v.ap === 0;
              return (
                <div key={v.id} className={cn("flex flex-wrap items-center gap-3 rounded-xl border p-3", fria ? "border-destructive/40 bg-destructive/5" : "border-border")}>
                  <span className="w-7 text-center font-extrabold tabular-nums text-muted-foreground">{i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <a href={`/vacantes/${v.id}`} target="_blank" rel="noopener noreferrer" className="font-bold hover:underline">{v.t}</a>
                    <p className="text-xs text-muted-foreground">{v.n} · {[v.ar, v.pv].filter(Boolean).join(" · ")} · {haceDesde(v.at)}
                      {v.pro && <span className="ml-1 rounded-full bg-[#ffd84d]/40 px-1.5 font-bold text-[#7a5600]">la publicó la empresa</span>}
                      {v.f === "linkedin" && <span className="ml-1">· LinkedIn</span>}
                      {!v.sal && <span className="ml-1 font-semibold text-[#9a6b00]">· sin salario</span>}
                      {!v.act && <span className="ml-1">· {v.e === "publicada" ? "fuera de lista" : v.e}</span>}
                      {fria && <span className="ml-1 font-bold text-destructive">· la ven y nadie aplica</span>}
                    </p>
                  </div>
                  <div className="flex gap-4 text-right text-sm tabular-nums">
                    <div><p className="font-extrabold">{fmt(v.vi)}</p><p className="text-[10px] uppercase text-muted-foreground">vistas</p></div>
                    <div><p className="font-extrabold">{fmt(v.ap)}</p><p className="text-[10px] uppercase text-muted-foreground">aplicaron</p></div>
                    <div><p className="font-extrabold">{v.vi ? `${pct(v.ap, v.vi)}%` : "—"}</p><p className="text-[10px] uppercase text-muted-foreground">conv.</p></div>
                  </div>
                </div>
              );
            })}
            {vacantes.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Sin movimiento en este periodo.</p>}
          </div>
        </Tarjeta>
      )}

      {vista === "oportunidades" && (
        <Tarjeta titulo="Empresas con público y sin cuenta" ayuda="Ya tienen candidatos mirándolas en Enlace. Son las más fáciles de convencer: muéstrales sus propias cifras y que reclamen su perfil gratis. (No incluye consultoras.)">
          <div className="grid gap-2 md:grid-cols-2">
            {oportunidades.map((f) => {
              const tel = (f.crm?.ct ?? "").replace(/\D/g, "");
              const msj = `Hola${f.crm?.cn ? `, ${f.crm.cn.split(" ")[0]}` : ""}. Le escribe el Equipo de Empleo de Enlace Laboral RD. En los últimos ${dias === 3650 ? "meses" : `${dias} días`}, ${fmt(f.vi)} personas vieron las vacantes de ${f.n} en enlacelaboralrd.com${f.ap ? ` y ${fmt(f.ap)} aplicaron` : ""}${f.seg ? `; ${f.seg} siguen su perfil` : ""}. Su perfil ya existe y puede reclamarlo gratis para manejar sus candidatos y publicar directo: https://enlacelaboralrd.com/empresa/${f.s}`;
              return (
                <div key={f.s} className="rounded-xl border border-border p-3">
                  <div className="flex items-center gap-2.5">
                    <EmpresaAvatar nombre={f.n} className="size-9 text-sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{f.n}</p>
                      <p className="text-xs text-muted-foreground"><span className={cn("mr-1 rounded-full px-1.5 py-0.5 font-bold", ESTADO[f.estado].c)}>{ESTADO[f.estado].t}</span>{f.crm?.u ? `último correo ${haceDesde(f.crm.u)}` : f.crm ? "sin correo enviado" : "sin contacto en el Motor"}</p>
                    </div>
                    <span className="text-right text-xs"><b className="text-base tabular-nums">{fmt(f.vi)}</b><br />vistas</span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">{fmt(f.ap)} aplicaron · {f.seg} siguen · {f.act} vacantes activas{f.con ? ` · ${f.con} contrataciones` : ""}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => void navigator.clipboard?.writeText(msj).then(() => toast.success("Mensaje copiado con sus cifras."))} className="rounded-full border border-border px-2.5 py-1 text-xs font-semibold hover:border-primary">Copiar mensaje</button>
                    {tel.length >= 10 && <a href={`https://wa.me/${tel.length === 10 ? `1${tel}` : tel}?text=${encodeURIComponent(msj)}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs font-semibold text-[#0f7a43] hover:border-[#0f7a43]"><MessageCircle className="size-3" />WhatsApp</a>}
                    {f.crm?.ce && <a href={`mailto:${f.crm.ce}?subject=${encodeURIComponent(`${f.n}: sus candidatos en Enlace Laboral`)}&body=${encodeURIComponent(msj)}`} className="flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs font-semibold hover:border-primary"><Mail className="size-3" />Correo</a>}
                    <a href={`/empresa/${f.s}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs font-semibold hover:border-primary"><ExternalLink className="size-3" />Perfil</a>
                  </div>
                </div>
              );
            })}
            {oportunidades.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground md:col-span-2">No hay oportunidades en este periodo.</p>}
          </div>
        </Tarjeta>
      )}
    </div>
  );
}

function Detalle({ f, onIr }: { f: Fila; onIr?: (t: TabId) => void }) {
  const c = f.cu, m = f.crm;
  const tel = (c?.ct ?? m?.ct ?? "").replace(/\D/g, "");
  const correo = c?.ce ?? m?.ce;
  const dato = (t: string, v: React.ReactNode) => <div><p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">{t}</p><p className="font-bold tabular-nums">{v}</p></div>;
  return (
    <div className="space-y-3 p-4 text-sm">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {dato("Vacantes en la historia", fmt(f.tot))}
        {dato("Nuevas en el periodo", fmt(f.nue))}
        {dato("Con salario (activas)", f.act ? `${pct(f.sal, f.act)}%` : "—")}
        {dato("Vistas en la historia", fmt(f.vit))}
        {dato("Aplicaciones en la historia", fmt(f.apt))}
        {dato("Contrataciones", fmt(f.con))}
        {dato("Compartidas en redes", fmt(f.sh))}
        {dato("Seguidores nuevos", fmt(f.segn))}
        {dato("Opiniones", f.op ? `${f.op} · ${f.opp ?? "—"}★` : "—")}
        {dato("Primera vacante", fecha(f.pri))}
        {dato("Última vacante", fecha(f.ult))}
        {dato("Área / provincia", [f.ar, f.pv].filter(Boolean).join(" · ") || "—")}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-background p-3">
          <p className="flex items-center gap-1.5 font-bold"><Users className="size-4" />Registro</p>
          {c ? (
            <ul className="mt-1.5 space-y-0.5 text-muted-foreground">
              <li>Cuenta <b className="text-foreground">{c.n}</b> · registrada {fecha(c.at)}</li>
              <li>{c.ver ? "✅ Verificada" : "⏳ Sin verificar"} · {c.rec ? "✅ Perfil público reclamado" : "Perfil público sin reclamar"}</li>
              <li>Plan: <b className="text-foreground">{c.plan === "empresa" ? `Empresa${c.hasta ? ` hasta ${c.hasta}` : ""}` : "Gratis"}</b> · {c.mi} miembro{c.mi === 1 ? "" : "s"} del equipo · {c.marca ? "con marca empleadora" : "sin marca empleadora"}</li>
              <li>{f.pro} vacante{f.pro === 1 ? "" : "s"} publicada{f.pro === 1 ? "" : "s"} por ella misma</li>
            </ul>
          ) : (
            <p className="mt-1.5 text-muted-foreground"><b className="text-destructive">No tiene cuenta.</b> Sus vacantes las carga Enlace. {f.vi > 0 && "Ya tiene público: buena candidata para reclamar su perfil."}</p>
          )}
        </div>
        <div className="rounded-xl border border-border bg-background p-3">
          <p className="flex items-center gap-1.5 font-bold"><Mail className="size-4" />Contacto y Motor</p>
          <ul className="mt-1.5 space-y-0.5 text-muted-foreground">
            <li>{c?.cn ?? m?.cn ?? "Sin persona de contacto"}{correo ? ` · ${correo}` : ""}{tel ? ` · ${tel}` : ""}</li>
            <li>{m ? <>Motor: <b className="text-foreground">{m.e ?? "—"}</b>{m.paso ? ` · paso ${m.paso}` : ""}{m.u ? ` · último correo ${haceDesde(m.u)}` : ""}{m.x ? " · excluida" : ""}</> : "No está en el Motor de empresas"}</li>
            {c?.web && <li><a href={c.web} target="_blank" rel="noopener noreferrer" className="text-primary underline">{c.web}</a></li>}
          </ul>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={`/empresa/${f.s}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:border-primary"><ExternalLink className="size-3.5" />Ver perfil público</a>
        {f.act > 0 && <a href={`/empleos/${f.s}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:border-primary"><ExternalLink className="size-3.5" />Ver sus vacantes</a>}
        {tel.length >= 10 && <a href={`https://wa.me/${tel.length === 10 ? `1${tel}` : tel}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-[#0f7a43] hover:border-[#0f7a43]"><MessageCircle className="size-3.5" />WhatsApp</a>}
        {correo && <a href={`mailto:${correo}`} className="flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:border-primary"><Mail className="size-3.5" />Correo</a>}
        {c && onIr && <button type="button" onClick={() => onIr("empresas")} className="flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:border-primary"><BadgeCheck className="size-3.5" />Gestionar cuenta</button>}
        {!c && onIr && <button type="button" onClick={() => onIr("crm")} className="flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold hover:border-primary"><Send className="size-3.5" />Ir al Motor de empresas</button>}
      </div>
    </div>
  );
}
