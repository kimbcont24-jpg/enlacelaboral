/** Centro de robots: todo lo que trabaja solo en Enlace, si falló, y su interruptor. */
import { useMemo, useState } from "react";
import { AlertTriangle, BellRing, CalendarClock, CheckCircle2, ChevronDown, Loader2, Lock, PauseCircle, PlayCircle, Search } from "lucide-react";
import { toast } from "sonner";

import { BotonAvisosCelular } from "@/components/admin/CentroFunciones";
import { Interruptor, campo, fechaRD, haceDesde } from "@/components/admin/comun";
import { enCristiano, estadoDe, mensajeError, rpc, useRobots, type EstadoRobot, type Robot } from "@/lib/centro-robots";
import { cn } from "@/lib/utils";

const ORDEN = ["Vacantes", "Redes", "Empresas", "Candidatos", "Correos", "Vigilancia", "Limpieza", "Otros"];
const CHIP: Record<EstadoRobot, [string, string]> = {
  falla: ["Falló", "bg-destructive/10 text-destructive"], bien: ["Al día", "bg-success/10 text-success"], apagado: ["Apagado", "bg-muted text-muted-foreground"],
  cambio: ["Cambio pendiente", "bg-[#fff4d6] text-[#6b4a00]"], espera: ["Sin correr aún", "bg-muted text-muted-foreground"],
};
const dia = (iso: string) => new Date(iso).toLocaleDateString("es-DO", { timeZone: "America/Santo_Domingo", weekday: "long", day: "numeric", month: "long" });
const boton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition disabled:opacity-50";

export function CentroRobots() {
  const { data, isError, refetch } = useRobots();
  const [q, setQ] = useState("");
  const [solo, setSolo] = useState<"todos" | "falla" | "apagado">("todos");
  const [ocupado, setOcupado] = useState<string | null>(null);
  const grupos = useMemo(() => {
    const t = q.trim().toLowerCase();
    const l = (data?.robots ?? []).filter((r) => (solo === "todos" || estadoDe(r) === solo) && (!t || `${r.nombre} ${r.que} ${r.grupo}`.toLowerCase().includes(t)));
    return ORDEN.map((g) => [g, l.filter((r) => (ORDEN.includes(r.grupo) ? r.grupo : "Otros") === g).sort((a, b) => Number(estadoDe(b) === "falla") - Number(estadoDe(a) === "falla"))] as const).filter(([, x]) => x.length);
  }, [data, q, solo]);

  if (isError) return <p className="rounded-2xl border border-border p-6 text-sm">No se pudo abrir el Centro de robots. <button type="button" onClick={() => void refetch()} className="font-bold text-primary hover:underline">Intentar otra vez</button></p>;
  if (!data) return <div className="flex justify-center py-20"><Loader2 className="size-6 animate-spin text-primary" aria-label="Cargando" /></div>;

  const hacer = async (id: string, f: () => Promise<unknown>, bien: string) => {
    setOcupado(id);
    try { await f(); await refetch(); toast.success(bien); } catch (e) { toast.error(mensajeError(e, "No se pudo guardar. Intenta otra vez.")); } finally { setOcupado(null); }
  };
  const fallan = data.robots.filter((r) => estadoDe(r) === "falla");
  const apagados = data.robots.filter((r) => estadoDe(r) === "apagado").length;
  const claude = data.robots.filter((r) => r.tipo === "claude").length;

  return (
    <div className="space-y-6">
      <section className={cn("rounded-3xl p-6 sm:p-7", fallan.length ? "bg-destructive/10" : "bg-success/10")} aria-live="polite">
        <h2 className="flex items-center gap-2.5 text-xl font-extrabold sm:text-2xl">
          {fallan.length ? <AlertTriangle className="size-6 text-destructive" aria-hidden="true" /> : <CheckCircle2 className="size-6 text-success" aria-hidden="true" />}
          {fallan.length ? (fallan.length === 1 ? "Un robot está fallando" : `${fallan.length} robots están fallando`) : "Todos los robots están al día"}
        </h2>
        {fallan.length > 0
          ? <ul className="mt-3 space-y-2">{fallan.map((r) => <li key={r.clave} className="text-sm"><strong>{r.nombre}.</strong> {enCristiano(r.nota)} <span className="text-muted-foreground">Última vez: {haceDesde(r.ultima_at)}.</span></li>)}</ul>
          : <p className="mt-1.5 text-sm">{data.robots.length} trabajando{apagados ? `, ${apagados} apagados por decisión` : ""}.</p>}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <PausaRedes robots={data.robots} ocupado={ocupado === "redes"} onPausar={(h) => hacer("redes", () => rpc("robots_pausar_redes", { p_hasta: h }), h ? "Redes en pausa. Vuelven solas en la fecha." : "Redes encendidas otra vez.")} />
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="flex items-center gap-2 text-base font-extrabold"><BellRing className="size-5 text-primary" aria-hidden="true" />Avisos al celular</h2>
          <p className="mt-1 text-sm text-muted-foreground">{data.celulares ? `Llegan a ${data.celulares} ${data.celulares === 1 ? "equipo tuyo" : "equipos tuyos"}, de 7 a. m. a 8:50 p. m.` : "Todavía ningún equipo tuyo los recibe. Abre esta página en tu celular y toca el botón."}</p>
          <div className="mt-4 space-y-3">
            {([["avisar_fallas", "Cuando un robot falle"], ["resumen", "Resumen de la mañana, 7:35 a. m."]] as const).map(([k, t]) => (
              <div key={k} className="flex items-center justify-between gap-3 text-sm font-semibold"><span>{t}</span>
                <Interruptor activo={data.ajustes[k]} etiqueta={t} deshabilitado={ocupado === "aj"} onCambio={(v) => { const n = { ...data.ajustes, [k]: v }; void hacer("aj", () => rpc("robots_ajustar", { p_fallas: n.avisar_fallas, p_resumen: n.resumen }), v ? "Aviso encendido" : "Aviso apagado"); }} /></div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2"><BotonAvisosCelular />
            <button type="button" disabled={!data.celulares || ocupado === "prueba"} onClick={() => void hacer("prueba", () => rpc("robots_probar_aviso"), "Prueba en camino: llega en menos de 10 minutos.")} className="h-9 rounded-xl border border-border px-3 text-xs font-semibold hover:border-primary disabled:opacity-50">Enviarme una prueba</button></div>
        </section>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {([["todos", "Todos", data.robots.length], ["falla", "Con falla", fallan.length], ["apagado", "Apagados", apagados]] as const).map(([k, t, n]) => (
          <button key={k} type="button" aria-pressed={solo === k} onClick={() => setSolo(k)} className={cn("min-h-10 rounded-full px-4 text-sm font-semibold", solo === k ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70")}>{t} <span className="tabular-nums opacity-80">{n}</span></button>
        ))}
        <label className="relative min-w-56 flex-1 sm:ml-auto sm:max-w-xs"><span className="sr-only">Buscar robot</span><Search className="pointer-events-none absolute left-3 top-1/2 mt-0.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar robot…" className={cn(campo, "pl-9")} /></label>
      </div>

      {!grupos.length && <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">{solo === "falla" ? "Ninguno está fallando." : "No hay robots con ese filtro."}</p>}
      {grupos.map(([g, l]) => (
        <section key={g} aria-labelledby={`g-${g}`}>
          <h2 id={`g-${g}`} className="mb-2 text-base font-extrabold">{g} <span className="font-semibold text-muted-foreground">{l.length}</span></h2>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
            {l.map((r) => <Fila key={r.clave} r={r} ocupado={ocupado === r.clave} onCambio={(v) => hacer(r.clave, () => rpc("robot_cambiar", { p_clave: r.clave, p_on: v }), r.tipo === "claude" ? "Anotado. Se aplica en la próxima vuelta del Centro." : v ? "Encendido" : "Apagado")} />)}
          </ul>
        </section>
      ))}
      <p className="text-sm text-muted-foreground">{claude ? <>Las {claude} tareas de Claude se revisan una vez al día{data.ajustes.sync_at ? ` (última vez ${haceDesde(data.ajustes.sync_at)})` : ""} y sus cambios se aplican en 4 vueltas diarias. Los demás cambian al instante.</> : "Las tareas de Claude aparecerán aquí después de su primera revisión."}</p>
    </div>
  );
}

function Fila({ r, ocupado, onCambio }: { r: Robot; ocupado: boolean; onCambio: (v: boolean) => void }) {
  const [ver, setVer] = useState(false);
  const e = estadoDe(r), [t, c] = CHIP[e];
  const activo = r.quiere ?? r.encendido;
  return (
    <li className="px-4 py-3 sm:px-5">
      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setVer(!ver)} aria-expanded={ver} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{r.nombre}</span><span className="block text-xs text-muted-foreground">{r.ultima_at ? `Corrió ${haceDesde(r.ultima_at)}` : "Todavía no ha corrido"}{r.pausado_hasta ? ` · vuelve el ${dia(r.pausado_hasta)}` : ""}</span></span>
          <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs font-bold", c)}>{t}</span>
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition", ver && "rotate-180")} aria-hidden="true" />
        </button>
        {r.protegido ? <span className="grid h-6 w-11 shrink-0 place-items-center text-muted-foreground" title="Protege la página: no se apaga desde aquí"><Lock className="size-4" aria-label="Siempre encendido" /></span>
          : <Interruptor activo={activo} etiqueta={r.nombre} deshabilitado={ocupado} onCambio={onCambio} />}
      </div>
      {ver && (
        <div className="mt-3 space-y-2 rounded-xl bg-muted/60 p-4 text-sm">
          {r.que && <p>{r.que}</p>}
          <p className="text-muted-foreground">{[r.horario, r.ultima_at && `última vez ${fechaRD(r.ultima_at)}`, r.encendido && r.proxima_at && `próxima ${fechaRD(r.proxima_at)}`].filter(Boolean).join(" · ")}</p>
          {e === "falla" && <p className="font-semibold text-destructive">{enCristiano(r.nota)}</p>}
          {r.dias && (
            <div className="flex items-end gap-1.5" role="img" aria-label={`Últimos 7 días: ${r.dias.reduce((a, d) => a + d[1], 0)} fallas en ${r.dias.reduce((a, d) => a + d[0] + d[1], 0)} corridas`}>
              {r.dias.map(([b, m], i) => <span key={i} title={`${b} bien, ${m} con falla`} className={cn("h-6 w-3 rounded", m ? "bg-destructive" : b ? "bg-success" : "bg-border")} />)}
              <span className="ml-2 text-xs text-muted-foreground">7 días{r.dias.some((d) => d[1]) ? `: ${r.dias.reduce((a, d) => a + d[1], 0)} fallas` : r.dias.some((d) => d[0]) ? ", sin fallas" : ", sin corridas"}</span>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function PausaRedes({ robots, ocupado, onPausar }: { robots: Robot[]; ocupado: boolean; onPausar: (hasta: string | null) => void }) {
  const [fecha, setFecha] = useState("");
  const redes = robots.filter((r) => r.es_redes), hasta = redes.find((r) => r.pausado_hasta)?.pausado_hasta ?? null;
  const manana = new Date(Date.now() + 864e5).toLocaleDateString("en-CA", { timeZone: "America/Santo_Domingo" });
  const activas = redes.filter((r) => r.encendido).length;
  return (
    <section className="rounded-2xl border border-border bg-surface p-5">
      <h2 className="flex items-center gap-2 text-base font-extrabold"><CalendarClock className="size-5 text-primary" aria-hidden="true" />Pausar redes con fecha</h2>
      {hasta ? (<>
        <p className="mt-1 text-sm text-muted-foreground">En pausa. Vuelven solas el <strong className="text-foreground">{dia(hasta)}</strong>, a las 6:00 a. m.</p>
        <button type="button" disabled={ocupado} onClick={() => onPausar(null)} className={cn(boton, "mt-4 bg-primary text-primary-foreground")}><PlayCircle className="size-4" aria-hidden="true" />Encenderlas ya</button>
      </>) : (<>
        <p className="mt-1 text-sm text-muted-foreground">{redes.some((r) => r.tipo === "claude") ? `Detiene de una vez los ${activas} robots que publican en Instagram, Facebook, LinkedIn y Telegram.` : "Por ahora detiene solo Telegram: las tareas de Claude que publican en las demás redes todavía no están conectadas aquí."} La página sigue recibiendo vacantes.</p>
        <form className="mt-4 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (fecha) onPausar(new Date(`${fecha}T06:00:00-04:00`).toISOString()); }}>
          <label className="block text-sm font-semibold"><span className="block">Vuelven el</span><input type="date" required min={manana} value={fecha} onChange={(e) => setFecha(e.target.value)} className={cn(campo, "w-44")} /></label>
          <button type="submit" disabled={ocupado || !fecha || !activas} className={cn(boton, "bg-[#0a2f5c] text-white")}><PauseCircle className="size-4" aria-hidden="true" />Pausar redes</button>
        </form>
      </>)}
    </section>
  );
}
