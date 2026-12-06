import { useCallback, useEffect, useMemo, useState } from "react";
import { BadgeCheck, ExternalLink, Loader2, MessageCircle, PartyPopper, Plus, Quote, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { Kpi, Tarjeta, campo, haceDesde, rotulo } from "@/components/admin/comun";
import { supabase } from "@/integrations/supabase/client";
import { FUENTES, MOMENTOS, MOTIVOS_BAJA, agrupar, resumir, type Contratacion } from "@/lib/contrataciones";
import { areas, provincias } from "@/lib/data";

type Resumen = { resultados: Record<string, number>; cierres: Record<string, number>; bajas: Record<string, number> };
type Filtro = "todas" | "empresa" | "candidato" | "admin" | "historia" | "otra";

const fecha = (f: string) => new Date(f).toLocaleDateString("es-DO", { timeZone: "America/Santo_Domingo", day: "numeric", month: "short", year: "numeric" });
const enlaceContacto = (c: string): string | null => {
  const t = c.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return `mailto:${t}`;
  const n = t.replace(/\D/g, "");
  return n.length === 10 ? `https://wa.me/1${n}` : n.length === 11 && n.startsWith("1") ? `https://wa.me/${n}` : null;
};

/**
 * Contrataciones: quién consiguió empleo por Enlace Laboral y cómo nos enteramos.
 * Tres fuentes con distinto nivel de certeza: la empresa lo confirma, el candidato lo cuenta o la administradora lo anota.
 */
export function Contrataciones({ onVisto }: { onVisto?: () => void }) {
  const [filas, setFilas] = useState<Contratacion[]>([]);
  const [res, setRes] = useState<Resumen | null>(null);
  const [cargando, setCargando] = useState(true);
  const [filtro, setFiltro] = useState<Filtro>("todas");
  const [nueva, setNueva] = useState(false);
  const [nuevas, setNuevas] = useState<Set<string>>(new Set());

  const cargar = useCallback(async () => {
    const [{ data, error }, { data: r }] = await Promise.all([
      supabase.from("contrataciones" as never).select("*").order("created_at", { ascending: false }).limit(2000),
      supabase.rpc("contrataciones_resumen_admin" as never),
    ]);
    if (error) toast.error("No se pudieron leer las contrataciones.");
    const lista = (data ?? []) as unknown as Contratacion[];
    setFilas(lista);
    setRes((r ?? null) as unknown as Resumen | null);
    setCargando(false);
    const sinVer = lista.filter((f) => !f.vista).map((f) => f.id);
    if (sinVer.length) {
      setNuevas(new Set(sinVer));
      await supabase.from("contrataciones" as never).update({ vista: true } as never).eq("vista", false);
    }
    onVisto?.();
  }, [onVisto]);
  useEffect(() => { void cargar(); }, [cargar]);

  const r = useMemo(() => resumir(filas), [filas]);
  const lista = useMemo(() => filas.filter((f) => filtro === "todas" ? true : filtro === "historia" ? f.permiso_historia : filtro === "otra" ? f.por_enlace !== "si" : f.fuente === filtro), [filas, filtro]);
  const borrar = async (f: Contratacion) => {
    if (!confirm(`¿Borrar esta contratación (${f.puesto ?? "sin puesto"})? No se puede deshacer.`)) return;
    const { error } = await supabase.from("contrataciones" as never).delete().eq("id", f.id);
    if (error) return void toast.error("No se pudo borrar.");
    setFilas((l) => l.filter((x) => x.id !== f.id));
    toast.success("Borrada.");
  };

  if (cargando) return <div className="flex justify-center py-10"><Loader2 className="size-5 animate-spin text-primary" /></div>;

  const resp = res?.resultados ?? {};
  const totalResp = Object.values(resp).reduce((a, b) => a + b, 0);
  const llamados = (resp["entrevista"] ?? 0) + (resp["contratado"] ?? 0);
  const cier = res?.cierres ?? {};
  const totalCier = Object.values(cier).reduce((a, b) => a + b, 0);
  const bajas = res?.bajas ?? {};
  const totalBajas = Object.values(bajas).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-[#0a2f5c] to-[#1557c4] p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-sm font-bold text-[#ffd257]"><PartyPopper className="size-4" /> Personas que consiguieron empleo por Enlace Laboral</p>
            <p className="mt-2 font-display text-5xl font-bold tabular-nums">{r.total}</p>
            <p className="mt-1 max-w-xl text-sm text-white/85">{r.total === 0 ? "Todavía no hay ninguna registrada. Aparecerán aquí cuando un candidato lo cuente, una empresa lo confirme o tú la anotes." : "Es un mínimo: solo cuenta a quienes lo dijeron o a quienes la empresa confirmó. Lo real siempre es más."}</p>
          </div>
          <button type="button" onClick={() => setNueva(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#ffd257] px-4 py-2.5 text-sm font-extrabold text-[#3d2f00]"><Plus className="size-4" /> Registrar contratación</button>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2 text-center text-sm">
          <Mini n={r.porEmpresa} t="Confirmadas por la empresa" />
          <Mini n={r.porCandidato} t="Las contó el candidato" />
          <Mini n={r.porAdmin} t="Registradas por ti" />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi valor={r.ultimos30} titulo="Últimos 30 días" tono={r.ultimos30 ? "bien" : "normal"} />
        <Kpi valor={r.diasPromedio === null ? "—" : `${r.diasPromedio} d`} titulo="De aplicar a ser contratado" nota={r.diasPromedio === null ? "Aún sin datos" : "Promedio de las que tienen fecha de aplicación"} />
        <Kpi valor={r.historias} titulo="Historias con permiso" nota="Aceptaron que cuentes su caso" onClick={() => setFiltro("historia")} />
        <Kpi valor={new Set(r.cuentan.map((f) => f.vacante_id).filter(Boolean)).size} titulo="Vacantes que terminaron en empleo" nota="Vacantes distintas con al menos una contratación" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Tarjeta titulo="¿Cómo les fue a los 7 días?" ayuda="Respuestas anónimas de candidatos en «Mis aplicaciones».">
          {totalResp === 0 ? <Vacio t="Aún nadie ha respondido. La pregunta aparece 7 días después de aplicar." /> : (
            <>
              <Barras total={totalResp} filas={[["No los han llamado", resp["sin_respuesta"] ?? 0, "#9aa3b2"], ["Los entrevistaron", resp["entrevista"] ?? 0, "#c27803"], ["Los contrataron", resp["contratado"] ?? 0, "#0f7a43"]]} />
              <p className="mt-3 text-sm text-muted-foreground"><b className="text-foreground">{Math.round((llamados / totalResp) * 100)}%</b> de quienes respondieron recibió una llamada o entrevista.</p>
            </>
          )}
        </Tarjeta>
        <Tarjeta titulo="Vacantes que cerraron las empresas" ayuda="Lo que respondieron al cerrar en su panel.">
          {totalCier === 0 ? <Vacio t="Aún ninguna empresa ha cerrado una vacante desde su panel con la pregunta nueva." /> : (
            <Barras total={totalCier} filas={[["Cubierta con alguien de Enlace", cier["enlace"] ?? 0, "#0f7a43"], ["Cubierta por otra vía", cier["otra_via"] ?? 0, "#1d6ff2"], ["No se cubrió", cier["no_cubierta"] ?? 0, "#9aa3b2"]]} />
          )}
        </Tarjeta>
        <Tarjeta titulo="Por qué dejan las alertas" ayuda="Lo que marcan al darse de baja del correo.">
          {totalBajas === 0 ? <Vacio t="Aún nadie ha respondido al darse de baja." /> : (
            <Barras total={totalBajas} filas={MOTIVOS_BAJA.map((m) => [m.t, bajas[m.v] ?? 0, m.v === "empleo" ? "#0f7a43" : "#9aa3b2"] as [string, number, string])} />
          )}
        </Tarjeta>
      </div>

      {r.total > 0 && (
        <div className="grid gap-5 lg:grid-cols-3">
          {([["Empresas que más contratan", "empresa"], ["Por área", "area"], ["Por provincia", "provincia"]] as const).map(([t, c]) => {
            const g = agrupar(r.cuentan, c);
            return <Tarjeta key={c} titulo={t}>{g.length ? <Barras total={Math.max(...g.map((x) => x.n))} filas={g.map((x) => [x.nombre, x.n, "#1d6ff2"] as [string, number, string])} sinPct /> : <Vacio t="Sin datos todavía." />}</Tarjeta>;
          })}
        </div>
      )}

      <Tarjeta titulo="Registro de contrataciones">
        <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
          {([["todas", "Todas", filas.length], ["empresa", "Confirmó la empresa", filas.filter((f) => f.fuente === "empresa").length], ["candidato", "Contó el candidato", filas.filter((f) => f.fuente === "candidato").length], ["admin", "Registradas por ti", filas.filter((f) => f.fuente === "admin").length], ["historia", "Con permiso de historia", r.historias], ["otra", "No fue por Enlace", r.otraVia]] as [Filtro, string, number][]).map(([v, t, n]) => (
            <button key={v} type="button" aria-pressed={filtro === v} onClick={() => setFiltro(v)} className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold ${filtro === v ? "border-[#0a2f5c] bg-[#0a2f5c] text-white" : "border-border bg-surface"}`}>{t}<span className={`rounded-full px-1.5 text-xs ${filtro === v ? "bg-white/20" : "bg-muted"}`}>{n}</span></button>
          ))}
        </div>
        {lista.length === 0 ? <Vacio t={filas.length ? "No hay contrataciones con este filtro." : "Cuando llegue la primera, la verás aquí con su fuente, la fecha y el contacto si la persona lo dejó."} /> : (
          <ul className="space-y-3">
            {lista.map((f) => {
              const fu = FUENTES[f.fuente];
              const href = f.contacto ? enlaceContacto(f.contacto) : null;
              return (
                <li key={f.id} className={`rounded-2xl border p-4 ${nuevas.has(f.id) ? "border-[#ffd257] bg-[#ffd257]/10" : "border-border"}`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-extrabold">{f.puesto || "Puesto sin indicar"}{f.cuantos > 1 && <span className="ml-2 rounded-full bg-success/10 px-2 py-0.5 text-xs font-extrabold text-success">{f.cuantos} personas</span>}{nuevas.has(f.id) && <span className="ml-2 rounded-full bg-[#ffd257] px-2 py-0.5 text-[11px] font-extrabold uppercase text-[#3d2f00]">Nueva</span>}</p>
                      <p className="text-sm text-muted-foreground">{[f.empresa, f.provincia, f.area].filter(Boolean).join(" · ") || "Empresa sin indicar"}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {f.vacante_id && <a href={`/vacantes/${f.vacante_id}`} target="_blank" rel="noopener noreferrer" aria-label="Ver la vacante" className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted"><ExternalLink className="size-4" /></a>}
                      <button type="button" onClick={() => void borrar(f)} aria-label="Borrar" className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-destructive"><Trash2 className="size-4" /></button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs font-bold">
                    <span className={`rounded-full px-2 py-0.5 ${fu.clase}`}>{f.fuente === "empresa" && <BadgeCheck className="mr-1 inline size-3.5" />}{fu.t}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 font-semibold text-muted-foreground">{MOMENTOS[f.momento] ?? f.momento}</span>
                    {f.por_enlace !== "si" && <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">{f.por_enlace === "no" ? "No fue por Enlace" : "No sabe si fue por Enlace"}</span>}
                    {r.coincide(f) && <span className="rounded-full bg-success/10 px-2 py-0.5 text-success">Coincide con la empresa (no suma doble)</span>}
                    {f.permiso_historia && <span className="rounded-full bg-[#ffd84d] px-2 py-0.5 text-[#3d2f00]"><Quote className="mr-1 inline size-3" />Permite contar su historia</span>}
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {fecha(f.created_at)} ({haceDesde(f.created_at)})
                    {f.aplico_at && <> · aplicó el {fecha(f.aplico_at)}</>}
                    {f.nombre && <> · <b className="text-foreground">{f.nombre}</b></>}
                    {f.contacto && <> · {f.contacto}</>}
                  </p>
                  {f.comentario && <p className="mt-2 rounded-xl bg-background p-3 text-sm">«{f.comentario}»</p>}
                  {href && f.permiso_historia && <a href={href} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-[#1557c4] hover:underline"><MessageCircle className="size-4" /> Escribirle para su historia</a>}
                </li>
              );
            })}
          </ul>
        )}
      </Tarjeta>

      <Tarjeta titulo="Cómo se llena este apartado" ayuda="Nada de esto envía correos.">
        <ul className="grid gap-3 text-sm sm:grid-cols-3">
          <li className="rounded-xl bg-background p-3"><b>El candidato lo cuenta.</b> A los 7 días de aplicar ve «¿Cómo te fue?» en Mis aplicaciones. También está el botón «¿Conseguiste empleo?» en el pie de la página y la pregunta al dejar las alertas.</li>
          <li className="rounded-xl bg-background p-3"><b>La empresa lo confirma.</b> Cuando pasa a alguien a «Contratado» en su panel o cuando cierra la vacante y dice que la cubrió con alguien de Enlace.</li>
          <li className="rounded-xl bg-background p-3"><b>Tú lo registras.</b> Si alguien te lo cuenta por WhatsApp, Instagram o en persona, usa «Registrar contratación».</li>
        </ul>
      </Tarjeta>

      {nueva && <Registrar onCerrar={() => setNueva(false)} onListo={() => { setNueva(false); void cargar(); }} />}
    </div>
  );
}

/** Cuántas contrataciones nuevas hay desde la última visita (para la campana del panel). */
export async function contarContratacionesNuevas(): Promise<number> {
  const { count } = await supabase.from("contrataciones" as never).select("id", { count: "exact", head: true }).eq("vista", false);
  return count ?? 0;
}

function Mini({ n, t }: { n: number; t: string }) {
  return <div className="rounded-xl bg-white/10 px-2 py-2.5"><p className="font-display text-2xl font-bold tabular-nums">{n}</p><p className="text-xs text-white/75">{t}</p></div>;
}
function Vacio({ t }: { t: string }) {
  return <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">{t}</p>;
}
function Barras({ filas, total, sinPct }: { filas: [string, number, string][]; total: number; sinPct?: boolean }) {
  return (
    <ul className="space-y-2.5">
      {filas.map(([t, n, color]) => (
        <li key={t}>
          <div className="flex justify-between gap-3 text-sm"><span className="min-w-0 truncate">{t}</span><span className="shrink-0 font-bold tabular-nums">{n}{!sinPct && total > 0 && <span className="ml-1 font-normal text-muted-foreground">({Math.round((n / total) * 100)}%)</span>}</span></div>
          <div className="mt-1 h-2 rounded-full bg-muted"><div className="h-2 rounded-full" style={{ width: `${total ? Math.max(n ? 3 : 0, (n / total) * 100) : 0}%`, backgroundColor: color }} /></div>
        </li>
      ))}
    </ul>
  );
}

function Registrar({ onCerrar, onListo }: { onCerrar: () => void; onListo: () => void }) {
  const [d, setD] = useState({ puesto: "", empresa: "", nombre: "", contacto: "", provincia: "", area: "", vacante: "", fecha: "", por_enlace: "si", permiso: false, comentario: "" });
  const [guardando, setGuardando] = useState(false);
  const pon = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setD((x) => ({ ...x, [k]: e.target.value }));

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!d.puesto.trim() && !d.empresa.trim()) return void toast.error("Escribe al menos el puesto o la empresa.");
    setGuardando(true);
    const id = d.vacante.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0] ?? null;
    const limpio = (t: string) => t.trim() || null;
    const { error } = await supabase.from("contrataciones" as never).insert({
      fuente: "admin", momento: "manual", por_enlace: d.por_enlace, vacante_id: id,
      puesto: limpio(d.puesto), empresa: limpio(d.empresa), nombre: limpio(d.nombre), contacto: limpio(d.contacto),
      provincia: limpio(d.provincia), area: limpio(d.area), comentario: limpio(d.comentario), permiso_historia: d.permiso, vista: true,
      ...(d.fecha ? { created_at: new Date(`${d.fecha}T12:00:00-04:00`).toISOString() } : {}),
    } as never);
    setGuardando(false);
    if (error) return void toast.error(id ? "No se pudo guardar. Revisa que el enlace de la vacante sea correcto." : "No se pudo guardar.");
    toast.success("Contratación registrada.");
    onListo();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={onCerrar}>
      <form onSubmit={(e) => void guardar(e)} role="dialog" aria-modal="true" aria-label="Registrar contratación" className="max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-surface p-5 sm:rounded-3xl sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div><h2 className="text-xl font-extrabold">Registrar contratación</h2><p className="mt-0.5 text-sm text-muted-foreground">Para cuando te lo cuentan por WhatsApp, Instagram o en persona.</p></div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label><span className={rotulo}>Puesto</span><input value={d.puesto} onChange={pon("puesto")} maxLength={160} className={campo} /></label>
          <label><span className={rotulo}>Empresa</span><input value={d.empresa} onChange={pon("empresa")} maxLength={160} className={campo} /></label>
          <label><span className={rotulo}>Nombre de la persona (opcional)</span><input value={d.nombre} onChange={pon("nombre")} maxLength={80} className={campo} /></label>
          <label><span className={rotulo}>WhatsApp o correo (opcional)</span><input value={d.contacto} onChange={pon("contacto")} maxLength={120} className={campo} /></label>
          <label><span className={rotulo}>Provincia</span><select value={d.provincia} onChange={pon("provincia")} className={campo}><option value="">Sin indicar</option>{provincias.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label><span className={rotulo}>Área</span><select value={d.area} onChange={pon("area")} className={campo}><option value="">Sin indicar</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
          <label><span className={rotulo}>Fecha en que te enteraste</span><input type="date" value={d.fecha} onChange={pon("fecha")} max={new Date().toISOString().slice(0, 10)} className={campo} /></label>
          <label><span className={rotulo}>¿Fue por Enlace Laboral?</span><select value={d.por_enlace} onChange={pon("por_enlace")} className={campo}><option value="si">Sí</option><option value="nose">No está claro</option><option value="no">No, fue por otra vía</option></select></label>
          <label className="sm:col-span-2"><span className={rotulo}>Enlace de la vacante (opcional)</span><input value={d.vacante} onChange={pon("vacante")} placeholder="https://enlacelaboralrd.com/vacantes/…" className={campo} /></label>
          <label className="sm:col-span-2"><span className={rotulo}>Nota (opcional)</span><textarea value={d.comentario} onChange={pon("comentario")} rows={2} maxLength={600} placeholder="Cómo te enteraste, qué te dijo…" className={`${campo} resize-y`} /></label>
          <label className="flex items-start gap-2.5 text-sm sm:col-span-2"><input type="checkbox" checked={d.permiso} onChange={(e) => setD((x) => ({ ...x, permiso: e.target.checked }))} className="mt-0.5 size-4 accent-[var(--primary)]" /><span>La persona <b>dio permiso</b> para contar su historia (solo con su primer nombre).</span></label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCerrar} className="rounded-xl border border-border px-5 py-3 text-sm font-bold">Cancelar</button>
          <button type="submit" disabled={guardando} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground disabled:opacity-50">{guardando && <Loader2 className="size-4 animate-spin" />} Guardar</button>
        </div>
      </form>
    </div>
  );
}
