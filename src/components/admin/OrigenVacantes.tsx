import { useCallback, useEffect, useMemo, useState } from "react";
import { BadgeCheck, Bot, Building2, ChevronDown, Clock, ExternalLink, FileText, Loader2, Mail, RefreshCw, Search, UserRound, Zap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Kpi, campo, fechaRD } from "@/components/admin/comun";
import { supabase } from "@/integrations/supabase/client";
import { slug as slugDe } from "@/lib/empleos";
import { empresaDe, leerMeta } from "@/lib/vacantes";
import { cn } from "@/lib/utils";

/**
 * Origen y aprobación de cada vacante (18 dic 2026, pedido de Kim).
 * Lee las columnas `via` y `aprobada_por` que llena la base sola (trigger zzz_origen_aprobacion):
 *   via:          cuenta (la empresa la subió desde su panel) · formulario (sin cuenta, formulario o flyer) · envio (correo/WhatsApp) · enlace (rastreo)
 *   aprobada_por: Claude (tareas automáticas) · Kim (admin) · Automática (empresa verificada o confiable) · Sin registro (viejas)
 */

type Via = "cuenta" | "formulario" | "envio" | "enlace";
type Quien = "Claude" | "Kim" | "Automática" | "Sin registro";
type Vac = { id: string; titulo: string; provincia: string; estado: string; creado: string; empresa: string; via: Via; quien: Quien | null; cuando: string | null; nota: string };
type Periodo = "hoy" | "7" | "30" | "todo";
type FiltroQuien = "todas" | Quien | "revision";

const PERIODOS: { id: Periodo; t: string; dias: number | null }[] = [
  { id: "hoy", t: "Hoy", dias: 0 },
  { id: "7", t: "7 días", dias: 7 },
  { id: "30", t: "30 días", dias: 30 },
  { id: "todo", t: "Todo", dias: null },
];

const QUIEN: Record<Quien | "revision", { t: string; cls: string; icono: typeof Bot }> = {
  Claude: { t: "Aprobada por Claude", cls: "bg-[#efe7fb] text-[#5b2a9b]", icono: Bot },
  Kim: { t: "Aprobada por Kim", cls: "bg-primary/10 text-primary", icono: UserRound },
  "Automática": { t: "Salió sola (empresa confiable)", cls: "bg-success/12 text-success", icono: Zap },
  "Sin registro": { t: "Sin registro", cls: "bg-muted text-muted-foreground", icono: Clock },
  revision: { t: "Esperando aprobación", cls: "bg-[#fff4d6] text-[#7a5300]", icono: Clock },
};

const VIA_TXT: Record<Via, { t: string; icono: typeof Bot }> = {
  cuenta: { t: "Desde su cuenta", icono: BadgeCheck },
  formulario: { t: "Formulario o flyer, sin cuenta", icono: FileText },
  envio: { t: "Por correo o WhatsApp", icono: Mail },
  enlace: { t: "Cargada por Enlace", icono: Bot },
};

const inicioRD = (dias: number) => {
  const ahora = new Date(Date.now() - 4 * 3600e3); // hora RD
  ahora.setUTCHours(0, 0, 0, 0);
  return new Date(ahora.getTime() - dias * 864e5 + 4 * 3600e3).toISOString();
};

const claveQuien = (v: Vac): Quien | "revision" => (v.estado === "revision" ? "revision" : v.quien ?? "Sin registro");

function Chip({ q }: { q: Quien | "revision" }) {
  const c = QUIEN[q];
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold", c.cls)}><c.icono className="size-3" aria-hidden="true" />{c.t}</span>;
}

function Lista({ titulo, sub, icono: Icono, tono, vacs, vacio }: { titulo: string; sub: string; icono: typeof Bot; tono: string; vacs: Vac[]; vacio: string }) {
  const [abiertas, setAbiertas] = useState<Record<string, boolean>>({});
  const [ver, setVer] = useState(25);
  return (
    <section className="flex min-w-0 flex-col rounded-2xl border border-border bg-surface">
      <header className={cn("flex items-start gap-3 rounded-t-2xl border-b border-border p-4", tono)}>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/80"><Icono className="size-5" aria-hidden="true" /></span>
        <div className="min-w-0">
          <h3 className="text-base font-extrabold">{titulo} <span className="tabular-nums">({vacs.length})</span></h3>
          <p className="text-xs opacity-80">{sub}</p>
        </div>
      </header>
      {vacs.length === 0 ? (
        <p className="p-6 text-center text-sm text-muted-foreground">{vacio}</p>
      ) : (
        <ul className="divide-y divide-border">
          {vacs.slice(0, ver).map((v) => {
            const q = claveQuien(v);
            const ViaIc = VIA_TXT[v.via].icono;
            return (
              <li key={v.id} className="p-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{v.titulo}</p>
                    <p className="truncate text-xs text-muted-foreground">{v.empresa} · {v.provincia}</p>
                  </div>
                  <a href={`/vacantes/${v.id}`} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-primary" aria-label={`Ver ${v.titulo}`}><ExternalLink className="size-4" /></a>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Chip q={q} />
                  <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold text-foreground"><ViaIc className="size-3" aria-hidden="true" />{VIA_TXT[v.via].t}</span>
                  {v.estado !== "publicada" && v.estado !== "revision" && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold capitalize text-muted-foreground">{v.estado}</span>}
                  <span className="text-[11px] text-muted-foreground">{fechaRD(v.cuando ?? v.creado)}</span>
                </div>
                {v.nota && (
                  <button type="button" onClick={() => setAbiertas((a) => ({ ...a, [v.id]: !a[v.id] }))} className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-primary">
                    <ChevronDown className={cn("size-3 transition", abiertas[v.id] && "rotate-180")} />{abiertas[v.id] ? "Ocultar motivo" : "Ver por qué se aprobó"}
                  </button>
                )}
                {v.nota && abiertas[v.id] && <p className="mt-1 rounded-lg bg-muted/60 p-2 text-xs">{v.nota}</p>}
              </li>
            );
          })}
        </ul>
      )}
      {vacs.length > ver && (
        <div className="border-t border-border p-3 text-center">
          <Button variant="outline" size="sm" onClick={() => setVer((n) => n + 50)}>Ver más ({vacs.length - ver})</Button>
        </div>
      )}
    </section>
  );
}

export function OrigenVacantes() {
  const [vacs, setVacs] = useState<Vac[]>([]);
  const [enlace, setEnlace] = useState<Record<string, number>>({});
  const [cargando, setCargando] = useState(true);
  const [periodo, setPeriodo] = useState<Periodo>("7");
  const [filtro, setFiltro] = useState<FiltroQuien>("todas");
  const [buscar, setBuscar] = useState("");

  const cargar = useCallback(async () => {
    setCargando(true);
    const p = PERIODOS.find((x) => x.id === periodo)!;
    const desde = p.dias === null ? null : inicioRD(p.dias);
    type Fila = { id: string; titulo: string; provincia: string; estado: string; created_at: string; empresa: string | null; etiquetas: string[] | null; via: Via; aprobada_por: Quien | null; aprobada_at: string | null; aprobacion_nota: string | null };
    let q = supabase.from("vacantes").select("id,titulo,provincia,estado,created_at,empresa,etiquetas,via,aprobada_por,aprobada_at,aprobacion_nota").filter("via", "in", "(cuenta,formulario,envio)").order("created_at", { ascending: false }).limit(1000);
    if (desde) q = q.or(`aprobada_at.gte.${desde},and(aprobada_at.is.null,created_at.gte.${desde})`);
    // Las cargadas por Enlace (rastreo, flyers públicos): solo el conteo de quién las aprobó.
    const contar = (quien: Quien) => {
      let c = supabase.from("vacantes").select("id", { count: "exact", head: true }).filter("via", "eq", "enlace").filter("aprobada_por", "eq", quien);
      if (desde) c = c.filter("aprobada_at", "gte", desde);
      return c;
    };
    const [{ data }, cl, km] = await Promise.all([q, contar("Claude"), contar("Kim")]);
    setVacs(((data ?? []) as unknown as Fila[]).map((r) => {
      const { meta } = leerMeta(r.etiquetas);
      return {
        id: r.id, titulo: r.titulo, provincia: r.provincia, estado: r.estado, creado: r.created_at,
        empresa: empresaDe(r.empresa || meta["empresa"]), via: r.via, quien: r.aprobada_por, cuando: r.aprobada_at, nota: r.aprobacion_nota ?? "",
      };
    }));
    setEnlace({ Claude: cl.count ?? 0, Kim: km.count ?? 0 });
    setCargando(false);
  }, [periodo]);
  useEffect(() => { void cargar(); }, [cargar]);

  const qb = slugDe(buscar);
  const pasa = (v: Vac) => (filtro === "todas" || claveQuien(v) === filtro) && (!qb || slugDe(`${v.titulo} ${v.empresa}`).includes(qb));
  const conCuenta = useMemo(() => vacs.filter((v) => v.via === "cuenta"), [vacs]);
  const sinCuenta = useMemo(() => vacs.filter((v) => v.via !== "cuenta" && v.estado !== "revision"), [vacs]);
  const cuenta = (lista: Vac[], q: Quien | "revision") => lista.filter((v) => claveQuien(v) === q).length;

  return (
    <div className="grid gap-5">
      <div className="rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-lg font-extrabold">¿Quién publicó y quién aprobó?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Cada vacante queda marcada sola. A la izquierda, las que las empresas subieron <b>desde su cuenta</b>. A la derecha, las que las empresas nos
          enviaron <b>sin cuenta</b> (formulario, flyer, correo o WhatsApp) y que aprobamos: <b>Claude</b> con las tareas automáticas o <b>tú</b> desde este panel.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {PERIODOS.map((p) => (
            <button key={p.id} type="button" onClick={() => setPeriodo(p.id)} className={cn("rounded-full border px-3 py-1.5 text-xs font-bold transition", periodo === p.id ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary")}>{p.t}</button>
          ))}
          <Button variant="ghost" size="sm" onClick={() => void cargar()} disabled={cargando}><RefreshCw className={cn("size-4", cargando && "animate-spin")} />Actualizar</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Kpi titulo="Con cuenta" valor={conCuenta.length} nota="Subidas por la empresa" onClick={() => setFiltro("todas")} />
        <Kpi titulo="Salieron solas" valor={cuenta(conCuenta, "Automática")} nota="Empresa verificada o confiable" tono="bien" onClick={() => setFiltro("Automática")} />
        <Kpi titulo="Esperando aprobación" valor={cuenta(conCuenta, "revision")} nota="Empresas sin verificar" tono={cuenta(conCuenta, "revision") ? "ojo" : "normal"} onClick={() => setFiltro("revision")} />
        <Kpi titulo="Aprobó Claude" valor={cuenta(vacs, "Claude")} nota="Empresas que publicaron directo" onClick={() => setFiltro("Claude")} />
        <Kpi titulo="Aprobaste tú" valor={cuenta(vacs, "Kim")} nota="Desde el admin" onClick={() => setFiltro("Kim")} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 mt-0.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar empresa o puesto" className={cn(campo, "mt-0 pl-9")} />
        </div>
        {(["todas", "Claude", "Kim", "Automática", "revision"] as FiltroQuien[]).map((f) => (
          <button key={f} type="button" onClick={() => setFiltro(f)} className={cn("rounded-full border px-3 py-1.5 text-xs font-bold transition", filtro === f ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary")}>
            {f === "todas" ? "Todas" : QUIEN[f].t}
          </button>
        ))}
      </div>

      {cargando ? (
        <div className="grid place-items-center p-10 text-muted-foreground"><Loader2 className="size-6 animate-spin" /></div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <Lista titulo="Publicadas por empresas con cuenta" sub="Las subió la empresa desde su panel en Enlace." icono={Building2} tono="bg-success/10 text-success" vacs={conCuenta.filter(pasa)} vacio="Ninguna en este período." />
          <Lista titulo="Enviadas sin cuenta y aprobadas" sub="Formulario, flyer, correo o WhatsApp. Dice si la aprobó Claude o tú." icono={Bot} tono="bg-[#efe7fb] text-[#5b2a9b]" vacs={sinCuenta.filter(pasa)} vacio="Ninguna en este período." />
        </div>
      )}

      <div className="rounded-2xl border border-dashed border-border p-4 text-sm">
        <p className="font-bold">Aparte: las que carga Enlace (redes, portales y flyers públicos)</p>
        <p className="mt-1 text-muted-foreground">
          En este período: <b className="text-foreground tabular-nums">{(enlace.Claude ?? 0).toLocaleString("es-DO")}</b> cargadas y aprobadas por Claude ·{" "}
          <b className="text-foreground tabular-nums">{(enlace.Kim ?? 0).toLocaleString("es-DO")}</b> por ti. No salen en las listas de arriba porque no las envió la empresa.
        </p>
      </div>
    </div>
  );
}
