import { useMemo, useState } from "react";
import { RevisionRapida } from "@/components/panel/RevisionRapida";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { AlertCircle, CalendarClock, CalendarPlus, ChevronRight, Clock3, Crown, DollarSign, Eye, RefreshCw, Users, XCircle } from "lucide-react";

import { usePanel } from "@/components/panel/contexto";
import { PulsoEmpresa } from "@/components/panel/MarcaPanel";
import { PrimerosPasos } from "@/components/panel/PrimerosPasos";
import { Cabina } from "@/components/panel/Cabina";
import { Coincide, Persona, Vacio } from "@/components/panel/comun";
import { coincidencia, diasPlan, ETAPAS, estadoVacante, planActivo, horaCorta, horasRespuesta, partirMensaje, pendientesDe, textoHoras, type Pendiente } from "@/lib/panel";

export function Inicio() {
  const p = usePanel();
  const { candidatos, vacantes } = p;
  const activos = candidatos.filter((c) => c.etapa !== "descartado");
  const pendientes = useMemo(() => pendientesDe(vacantes, candidatos), [vacantes, candidatos]);
  const hoy = new Date();
  const proximas = candidatos.filter((c) => c.etapa === "entrevista" && c.entrevista_at && new Date(c.entrevista_at).getTime() > hoy.getTime() - 3600e3).sort((a, b) => a.entrevista_at!.localeCompare(b.entrevista_at!)).slice(0, 4);
  const h = horasRespuesta(candidatos);
  const nuevos = candidatos.filter((c) => c.etapa === "nuevo");
  const [rapida, setRapida] = useState(false);

  // Aplicaciones de los últimos 14 días.
  const dias = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (13 - i));
    const fin = d.getTime() + 864e5;
    return { d, n: candidatos.filter((c) => { const t = new Date(c.created_at).getTime(); return t >= d.getTime() && t < fin; }).length };
  }), [candidatos]);
  const maxDia = Math.max(1, ...dias.map((x) => x.n));
  const semana = dias.slice(7).reduce((a, b) => a + b.n, 0), semanaAntes = dias.slice(0, 7).reduce((a, b) => a + b.n, 0);
  const vistasSemana = Object.values(p.vistas).reduce((a, v) => a + v.semana, 0);
  const pro = planActivo(p.empresa);
  const quedan = diasPlan(p.empresa);
  // Sugerencia honesta: la vacante abierta con menos aplicaciones, si no está destacada.
  const floja = vacantes.filter((v) => estadoVacante(v).id === "activa" && !v.destacada).map((v) => ({ v, n: candidatos.filter((c) => c.vacante_id === v.id).length })).sort((a, b) => a.n - b.n)[0];

  // Mejores perfiles sin revisar: más requisitos encontrados primero.
  const destacados = useMemo(() => nuevos.map((c) => {
    const v = p.vacante(c.vacante_id);
    const m = partirMensaje(c.mensaje);
    return { c, k: v ? coincidencia(`${m.mensaje}\n${m.cv}`, v.requisitos) : null };
  }).filter((x) => x.k && x.k.ok.length > 0).sort((a, b) => b.k!.ok.length / b.k!.total - a.k!.ok.length / a.k!.total).slice(0, 3), [nuevos, p]);

  const resolver = (x: Pendiente) => {
    const v = vacantes.find((y) => y.id === x.vacanteId);
    if (x.tipo === "candidatos") p.ir("candidatos", { etapa: "nuevo", vacante: "" });
    else if (x.tipo === "decidir") p.ir("agenda");
    else if (x.tipo === "entrevista-hoy" && x.candidatoId) p.abrir(x.candidatoId);
    else if (v && x.tipo === "renovar") void p.accionVacante(v, "renovar");
    else if (v && x.tipo === "cerrar") void p.accionVacante(v, "cerrar");
    else if (v && x.tipo === "salario") p.editarVacante(v);
  };

  if (!vacantes.length) {
    return (
      <div className="space-y-6">
        <Cabina />
        <PrimerosPasos />
        <PulsoEmpresa />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Cabina onRapida={() => setRapida(true)} />
      {rapida && <RevisionRapida onCerrar={() => setRapida(false)} />}

      <PulsoEmpresa />

      {/* El proceso completo de un vistazo */}
      <section aria-label="Tu proceso de selección" className="pnl-tarjeta overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-5 sm:px-6"><h2 className="text-base font-extrabold">Tu proceso de selección</h2><button type="button" onClick={() => p.ir("candidatos")} className="text-sm font-bold text-[#1557c4] hover:underline">Ver candidatos</button></div>
        <div className="grid grid-cols-2 gap-px bg-border/70 p-px pt-0 sm:grid-cols-4 [&>*]:bg-surface mt-4 border-t border-border">
          {ETAPAS.filter((e) => e.id !== "descartado").map((e, i) => {
            const gente = activos.filter((c) => c.etapa === e.id);
            const previo = i > 0 ? activos.filter((c) => ETAPAS.findIndex((x) => x.id === c.etapa) >= i - 1).length : 0;
            const llegan = activos.filter((c) => ETAPAS.findIndex((x) => x.id === c.etapa) >= i).length;
            const color = e.color === "#5b6b82" ? "#7d8ea6" : e.color;
            return (
              <button key={e.id} type="button" onClick={() => p.ir("candidatos", { etapa: e.id, vacante: "" })} className="group relative p-5 text-left transition-colors hover:bg-secondary/40 sm:p-6">
                <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: color }} aria-hidden="true" />
                <span className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold text-muted-foreground"><span className="size-2 rounded-full" style={{ backgroundColor: color }} />{e.label}</span>
                  {i > 0 && previo > 0 && <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-bold tabular-nums text-muted-foreground" title="Del paso anterior, cuántos llegan hasta aquí">{Math.round((llegan / previo) * 100)}% avanza</span>}
                </span>
                <span className="mt-2 block font-display text-4xl font-extrabold tabular-nums sm:text-[2.8rem]" style={{ color: gente.length ? undefined : "var(--muted-foreground)" }}>{gente.length}</span>
                <span className="mt-3 flex h-7 items-center">
                  {gente.length === 0 ? <span className="text-xs text-muted-foreground">Nadie en este paso</span> : gente.slice(0, 4).map((c, j) => <span key={c.id} style={{ marginLeft: j ? -8 : 0 }} className="rounded-full ring-2 ring-surface"><Persona nombre={c.nombre} className="size-7 text-[10px]" /></span>)}
                  {gente.length > 4 && <span className="ml-1.5 text-xs font-semibold text-muted-foreground">+{gente.length - 4}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {pendientes.length > 0 && (
        <section aria-label="Lo que toca hoy" className="pnl-tarjeta overflow-hidden">
          <div className="flex items-center gap-2.5 border-b border-border px-5 py-4 sm:px-6"><h2 className="text-base font-extrabold">Lo que toca hoy</h2><span className="rounded-full bg-[#1d6ff2]/10 px-2 py-0.5 text-xs font-bold tabular-nums text-[#1557c4]">{Math.min(7, pendientes.length)}</span></div>
          <ul className="divide-y divide-border">
            {pendientes.slice(0, 7).map((x) => {
              const t = x.urgente ? { I: AlertCircle, c: "bg-[#c27803]/12 text-[#a76400]" } : x.tipo === "entrevista-hoy" || x.tipo === "decidir" ? { I: CalendarClock, c: "bg-[#1d6ff2]/10 text-[#1557c4]" } : x.tipo === "renovar" ? { I: RefreshCw, c: "bg-[#7c5cff]/10 text-[#5b3fd6]" } : x.tipo === "salario" ? { I: DollarSign, c: "bg-[#0f7a43]/10 text-[#0f7a43]" } : x.tipo === "cerrar" ? { I: XCircle, c: "bg-secondary text-muted-foreground" } : { I: Users, c: "bg-[#1d6ff2]/10 text-[#1557c4]" };
              return (
                <li key={x.id}>
                  <button type="button" onClick={() => resolver(x)} className="group flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition-colors hover:bg-secondary/40 sm:px-6">
                    <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${t.c}`}><t.I className="size-[18px]" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1 text-sm leading-snug">{x.texto}</span>
                    <span className="hidden shrink-0 rounded-lg border border-border px-3 py-1.5 text-[13px] font-bold text-[#1557c4] transition-colors group-hover:border-[#1d6ff2] group-hover:bg-[#1d6ff2] group-hover:text-white sm:inline">{x.accion}</span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground sm:hidden" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="pnl-tarjeta p-5 sm:p-6 lg:col-span-3" aria-label="Aplicaciones de las últimas dos semanas">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-extrabold">Aplicaciones de los últimos 14 días</h2>
            <p className="text-sm text-muted-foreground"><span className="font-bold text-foreground">{semana}</span> esta semana{semanaAntes > 0 ? <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-bold ${semana >= semanaAntes ? "bg-[#0f7a43]/10 text-[#0f7a43]" : "bg-[#c27803]/12 text-[#a76400]"}`}>{semana >= semanaAntes ? "+" : ""}{semana - semanaAntes} vs. la anterior</span> : null}</p>
          </div>
          <div className="relative mt-6 flex h-36 items-end gap-1.5">
            <span className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-border" aria-hidden="true" />
            <span className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-border" aria-hidden="true" />
            {dias.map((x, i) => (
              <div key={i} className="relative flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${x.d.toLocaleDateString("es-DO", { day: "numeric", month: "short" })}: ${x.n}`}>
                {x.n > 0 && <span className={`text-[10.5px] font-bold tabular-nums ${i === 13 ? "text-[#1557c4]" : "text-muted-foreground"}`}>{x.n}</span>}
                <span className="w-full rounded-t-lg" style={{ height: `${x.n ? Math.max(6, (x.n / maxDia) * 100) : 2}%`, background: i >= 7 ? `linear-gradient(180deg, ${i === 13 ? "#2b7cff" : "#3d86f5"} 0%, #155fd4 100%)` : "rgb(29 111 242 / 0.22)", boxShadow: i === 13 && x.n ? "0 8px 18px -8px rgb(29 111 242 / 0.8)" : undefined }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[11.5px] text-muted-foreground"><span>{dias[0]!.d.toLocaleDateString("es-DO", { day: "numeric", month: "short" })}</span><span className="inline-flex items-center gap-3"><span className="inline-flex items-center gap-1"><span className="size-2 rounded-sm bg-[#1d6ff2]/25" />Semana pasada</span><span className="inline-flex items-center gap-1"><span className="size-2 rounded-sm bg-[#1d6ff2]" />Esta semana</span></span><span>Hoy</span></div>
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {[
              { t: "Respondes en", v: h === null ? "—" : textoHoras(h) },
              { t: "Vistas esta semana", v: vistasSemana.toLocaleString("es-DO") },
              { t: "Total recibidos", v: candidatos.length.toLocaleString("es-DO") },
              { t: "Contratados", v: candidatos.filter((c) => c.etapa === "contratado").length.toLocaleString("es-DO") },
            ].map((x) => <div key={x.t} className="rounded-xl bg-secondary/60 px-3 py-2.5"><p className="text-[12px] text-muted-foreground">{x.t}</p><p className="mt-0.5 font-display text-lg font-extrabold tabular-nums">{x.v}</p></div>)}
          </div>
        </section>

        <section className="pnl-tarjeta flex flex-col p-5 sm:p-6 lg:col-span-2" aria-label="Próximas entrevistas">
          <div className="flex items-center justify-between"><h2 className="text-base font-extrabold">Próximas entrevistas</h2><button type="button" onClick={() => p.ir("agenda")} className="text-sm font-bold text-[#1557c4] hover:underline">Ver agenda</button></div>
          {proximas.length === 0 ? (
            <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-secondary/30 px-5 py-8 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-[#c27803]/10 text-[#a76400]"><CalendarPlus className="size-6" aria-hidden="true" /></span>
              <p className="mt-3 font-bold">Aún no hay entrevistas agendadas</p>
              <p className="mt-1 max-w-[17rem] text-sm text-muted-foreground">Abre un candidato, elige «Invitar a entrevista» y escoge fecha y hora. Aparece aquí.</p>
              {nuevos.length > 0 && <button type="button" onClick={() => p.ir("candidatos", { etapa: "nuevo", vacante: "" })} className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0a2f5c] px-4 text-sm font-bold text-white hover:bg-[#0c3a74]">Ver candidatos nuevos</button>}
            </div>
          ) : (
            <ul className="mt-3 space-y-1.5">
              {proximas.map((c) => (
                <li key={c.id}><button type="button" onClick={() => p.abrir(c.id)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-secondary/60">
                  <span className="w-14 shrink-0 rounded-xl bg-[#c27803]/10 py-1.5 text-center leading-tight text-[#8a5200]"><span className="block text-[10.5px] font-bold">{new Date(c.entrevista_at!).toLocaleDateString("es-DO", { weekday: "short" })}</span><span className="block font-display text-lg font-extrabold">{new Date(c.entrevista_at!).getDate()}</span></span>
                  <span className="min-w-0"><span className="block truncate font-bold">{c.nombre}</span><span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock3 className="size-3" /> {horaCorta(c.entrevista_at!)} · {p.puesto(c.vacante_id)}</span></span>
                </button></li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {!PAGOS_ACTIVOS ? null : pro && quedan !== null && quedan <= 5 ? (
        <button type="button" onClick={() => p.ir("planes")} className="flex w-full items-center gap-4 rounded-2xl border border-[#e0b400]/50 bg-[#ffd84d]/15 p-4 text-left">
          <Crown className="size-6 shrink-0 text-[#a37f00]" />
          <span className="min-w-0 flex-1 text-sm"><span className="block font-extrabold">Tu Plan Empresa termina en {quedan === 1 ? "1 día" : `${quedan} días`}</span><span className="text-muted-foreground">Después vuelves a Gratis sin perder nada. Si quieres seguir, avísanos desde aquí.</span></span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </button>
      ) : !pro && floja && floja.n < 5 ? (
        <button type="button" onClick={() => p.ir("planes")} className="flex w-full items-center gap-4 rounded-2xl border border-border bg-surface p-4 text-left hover:border-[#e0b400]">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#ffd84d]/30 text-[#6b5000]"><Eye className="size-5" /></span>
          <span className="min-w-0 flex-1 text-sm"><span className="block font-extrabold">«{floja.v.titulo}» tiene {floja.n === 0 ? "pocas aplicaciones" : `${floja.n} ${floja.n === 1 ? "aplicación" : "aplicaciones"}`}{p.vistas[floja.v.id]?.siempre ? ` y ${p.vistas[floja.v.id]!.siempre} vistas` : ""}</span><span className="text-muted-foreground">Destacada sale primero en el listado y la compartimos en nuestros canales. {p.empresa.prueba_usada ? "Desde RD$500." : "Pruébalo 14 días gratis."}</span></span>
          <span className="hidden shrink-0 text-sm font-bold text-[#1557c4] sm:inline">Ver opciones</span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </button>
      ) : null}

      {destacados.length > 0 && (
        <section aria-label="Perfiles que más coinciden">
          <div className="mb-3"><h2 className="text-base font-extrabold">Los que más se acercan a lo que pides</h2><p className="text-sm text-muted-foreground">Candidatos sin revisar que cumplen más requisitos de la vacante.</p></div>
          <div className="grid gap-3 sm:grid-cols-3">
            {destacados.map(({ c, k }) => (
              <button key={c.id} type="button" onClick={() => p.abrir(c.id)} className="pnl-tarjeta flex items-center gap-3 p-4 text-left transition hover:-translate-y-0.5 hover:border-[#1d6ff2]/60">
                <Persona nombre={c.nombre} />
                <span className="min-w-0"><span className="block truncate font-bold">{c.nombre}</span><span className="block truncate text-xs text-muted-foreground">{p.puesto(c.vacante_id)}</span><span className="mt-1 block"><Coincide ok={k!.ok.length} total={k!.total} /></span></span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section aria-label="Cómo va cada vacante">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-base font-extrabold">Cómo va cada vacante</h2><button type="button" onClick={() => p.ir("vacantes")} className="text-sm font-bold text-[#1557c4]">Ver todas</button></div>
        <div className="pnl-tarjeta overflow-x-auto">
          <table className="w-full min-w-[34rem] text-sm">
            <thead><tr className="border-b border-border bg-secondary/50 text-left text-xs text-muted-foreground"><th className="px-4 py-3 font-semibold">Vacante</th><th className="px-3 py-3 font-semibold">Estado</th><th className="px-3 py-3 font-semibold">Proceso</th><th className="px-3 py-3 text-right font-semibold">Vistas</th><th className="px-3 py-3 text-right font-semibold">Candidatos</th></tr></thead>
            <tbody>
              {vacantes.filter((v) => estadoVacante(v).id !== "cerrada").slice(0, 8).map((v) => {
                const suyos = candidatos.filter((c) => c.vacante_id === v.id);
                const e = estadoVacante(v);
                return (
                  <tr key={v.id} onClick={() => p.ir("candidatos", { vacante: v.id, etapa: "" })} className="cursor-pointer border-b border-border last:border-0 hover:bg-secondary/40">
                    <td className="max-w-[18rem] truncate px-4 py-3.5 font-semibold">{v.titulo}</td>
                    <td className="px-3 py-3"><span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${e.tono}`}>{e.label}</span></td>
                    <td className="px-3 py-3"><Barra candidatos={suyos} /></td>
                    <td className="px-3 py-3 text-right tabular-nums text-muted-foreground" title="Desde que se publicó · nunca se reinicia"><span className="font-semibold text-foreground">{(p.vistas[v.id]?.siempre ?? 0).toLocaleString("es-DO")}</span>{(p.vistas[v.id]?.total ?? 0) > 0 && <span className="ml-1 text-[11px] font-bold text-success">+{p.vistas[v.id]!.total}</span>}</td>
                    <td className="px-3 py-3 text-right font-bold tabular-nums">{suyos.length}{suyos.some((c) => c.etapa === "nuevo") && <span className="ml-1.5 rounded-full bg-[#1d6ff2] px-1.5 text-[10px] text-white">{suyos.filter((c) => c.etapa === "nuevo").length}</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/** Barra apilada con cuántas personas hay en cada etapa. */
export function Barra({ candidatos }: { candidatos: { etapa: string }[] }) {
  if (!candidatos.length) return <span className="text-xs text-muted-foreground">Sin candidatos aún</span>;
  return (
    <span className="flex h-2 w-32 overflow-hidden rounded-full bg-muted" role="img" aria-label={ETAPAS.map((e) => `${e.label}: ${candidatos.filter((c) => c.etapa === e.id).length}`).join(", ")}>
      {ETAPAS.map((e) => { const n = candidatos.filter((c) => c.etapa === e.id).length; return n ? <span key={e.id} style={{ width: `${(n / candidatos.length) * 100}%`, backgroundColor: e.color }} /> : null; })}
    </span>
  );
}
