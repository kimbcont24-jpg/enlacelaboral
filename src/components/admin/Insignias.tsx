import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, BadgeCheck, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Kpi, Tarjeta, haceDesde } from "@/components/admin/comun";
import { Medalla } from "@/components/insignias/Sello";
import { supabase } from "@/integrations/supabase/client";
import { NIVEL_TXT, PRUEBAS, infoPrueba, type Nivel, type PruebaInsignia } from "@/lib/insignias-datos";

type PorPrueba = { prueba: PruebaInsignia; intentos: number; terminadas: number; destacado: number; solido: number; sin_nivel: number; promedio: number | null; minutos: number | null; minutos_previstos: number };
type Pregunta = { id: string; prueba: PruebaInsignia; enunciado: string; activa: boolean; veces: number; aciertos: number };
type Intento = { ref: string; prueba: PruebaInsignia; nombre: string; correo: string; estado: string; aciertos: number | null; total: number | null; porcentaje: number | null; nivel: Nivel | null; alertas: string[]; salidas: number; created_at: string; fin: string | null; minutos: number | null };
type Datos = {
  resumen: { intentos: number; terminadas: number; abandonadas: number; con_nivel: number; destacado: number; solido: number; personas: number; personas_con_insignia: number; con_alerta: number; ultimos_7: number; previos_7: number };
  por_prueba: PorPrueba[];
  alertas: Record<string, number>;
  dias: { dia: string; intentos: number; insignias: number }[];
  preguntas: Pregunta[];
  ultimos: Intento[];
};

const ALERTA_TXT: Record<string, string> = { incompleta: "La dejó incompleta", muy_rapida: "Respondió demasiado rápido", respuestas_iguales: "Marcó siempre la misma opción", salio_de_la_prueba: "Salió de la pantalla muchas veces" };
const pct = (a: number, b: number) => (b > 0 ? Math.round((100 * a) / b) : 0);
/** Con menos de 5 respuestas no se saca ninguna conclusión de una pregunta. */
const MIN_RESPUESTAS = 5;

/** Insignias: quién hace las pruebas, qué logran y qué preguntas hay que ajustar. Solo lectura, salvo apagar una pregunta. */
export function Insignias() {
  const [d, setD] = useState<Datos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [prueba, setPrueba] = useState<PruebaInsignia | "todas">("todas");
  const [cambiando, setCambiando] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    const { data, error } = await supabase.rpc("insignias_admin" as never);
    if (error) toast.error("No se pudieron leer las insignias.");
    else setD(data as unknown as Datos);
    setCargando(false);
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  const preguntas = useMemo(() => {
    const l = (d?.preguntas ?? []).filter((p) => prueba === "todas" || p.prueba === prueba);
    // Primero las que ya tienen datos suficientes, de la más fallada a la más acertada.
    return [...l].sort((a, b) => Number(b.veces >= MIN_RESPUESTAS) - Number(a.veces >= MIN_RESPUESTAS) || (a.veces ? a.aciertos / a.veces : 2) - (b.veces ? b.aciertos / b.veces : 2));
  }, [d, prueba]);

  const activar = async (p: Pregunta) => {
    setCambiando(p.id);
    const { error } = await supabase.rpc("insignia_pregunta_activar" as never, { p_id: p.id, p_activa: !p.activa } as never);
    setCambiando(null);
    if (error) return void toast.error((error as { code?: string }).code === "P0001" ? error.message : "No se pudo cambiar.");
    setD((x) => (x ? { ...x, preguntas: x.preguntas.map((q) => (q.id === p.id ? { ...q, activa: !p.activa } : q)) } : x));
    toast.success(p.activa ? "Pregunta apagada: ya no sale en pruebas nuevas." : "Pregunta encendida.");
  };

  if (cargando && !d) return <p className="flex items-center gap-2 p-6 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando insignias…</p>;
  if (!d) return <p className="p-6 text-sm text-muted-foreground">No hay datos todavía.</p>;

  const r = d.resumen;
  const maxDia = Math.max(1, ...d.dias.map((x) => x.intentos));
  const intentos = d.ultimos.filter((i) => prueba === "todas" || i.prueba === prueba);
  const conDatos = d.preguntas.filter((p) => p.veces >= MIN_RESPUESTAS);
  const muyFaciles = conDatos.filter((p) => p.aciertos / p.veces >= 0.95).length;
  const muyDificiles = conDatos.filter((p) => p.aciertos / p.veces <= 0.25).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Insignias</h1>
          <p className="text-sm text-muted-foreground">Quién hace las pruebas, qué logran y qué preguntas conviene ajustar.</p>
        </div>
        <div className="flex gap-2">
          <a href="/insignias" target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-sm font-semibold hover:border-primary">Ver la página <ExternalLink className="size-4" /></a>
          <button type="button" onClick={() => void cargar()} disabled={cargando} className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-sm font-semibold hover:border-primary disabled:opacity-60"><RefreshCw className={`size-4 ${cargando ? "animate-spin" : ""}`} /> Actualizar</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi valor={r.intentos} titulo="Pruebas empezadas" nota={`${r.ultimos_7} en los últimos 7 días (antes: ${r.previos_7})`} />
        <Kpi valor={`${pct(r.terminadas, r.intentos)}%`} titulo="Las terminan" nota={`${r.terminadas} terminadas · ${r.abandonadas} sin terminar`} tono={pct(r.terminadas, r.intentos) >= 70 ? "bien" : "ojo"} />
        <Kpi valor={r.con_nivel} titulo="Insignias logradas" nota={`${r.destacado} Destacado · ${r.solido} Sólido`} tono="bien" />
        <Kpi valor={r.personas} titulo="Personas" nota={`${r.personas_con_insignia} ya tienen al menos una`} />
      </div>

      <Tarjeta titulo="Por prueba" ayuda="El promedio es de aciertos entre quienes la terminaron. Si pasa de 90 %, la prueba está fácil; si la mayoría la termina en la cuarta parte del tiempo, también.">
        <div className="grid gap-3 md:grid-cols-2">
          {PRUEBAS.map((info) => {
            const p = d.por_prueba.find((x) => x.prueba === info.id);
            const logran = p ? p.destacado + p.solido : 0;
            const facil = !!p && p.terminadas >= MIN_RESPUESTAS && (p.promedio ?? 0) >= 90;
            const nadieTermina = !!p && p.intentos >= 3 && p.terminadas === 0;
            return (
              <div key={info.id} className="rounded-xl border border-border p-4">
                <div className="flex items-center gap-3">
                  <Medalla prueba={info.id} size={42} />
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold leading-tight">{info.nombre}</p>
                    <p className="text-xs text-muted-foreground">{p ? `${p.intentos} empezadas · ${p.terminadas} terminadas` : "Nadie la ha hecho todavía"}</p>
                  </div>
                </div>
                {p && p.terminadas > 0 && (
                  <>
                    <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${p.destacado} Destacado, ${p.solido} Sólido, ${p.sin_nivel} sin insignia`}>
                      <span style={{ width: `${pct(p.destacado, p.terminadas)}%`, backgroundColor: "#5B39F9" }} />
                      <span style={{ width: `${pct(p.solido, p.terminadas)}%`, backgroundColor: "#a594fb" }} />
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground"><b className="text-foreground">{pct(logran, p.terminadas)} %</b> logra la insignia ({p.destacado} Destacado, {p.solido} Sólido, {p.sin_nivel} sin insignia)</p>
                    <p className="text-xs text-muted-foreground">Promedio de aciertos: <b className="text-foreground">{p.promedio ?? "–"} %</b> · Tardan <b className="text-foreground">{p.minutos ?? "–"} min</b> de {p.minutos_previstos}</p>
                  </>
                )}
                {facil && <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-[#8a5200]"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> Está saliendo fácil: conviene subirle el nivel para que la insignia pese.</p>}
                {nadieTermina && <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-[#8a5200]"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> La empiezan y no la terminan: revisar si es larga o confusa.</p>}
              </div>
            );
          })}
        </div>
      </Tarjeta>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Tarjeta titulo="Últimos 30 días" ayuda="Barra completa: pruebas empezadas. Parte oscura: las que terminaron en insignia.">
          <div className="flex h-28 items-end gap-[3px]" role="img" aria-label="Pruebas por día en los últimos 30 días">
            {d.dias.map((x) => (
              <div key={x.dia} title={`${new Date(`${x.dia}T12:00:00`).toLocaleDateString("es-DO", { day: "numeric", month: "short" })}: ${x.intentos} pruebas, ${x.insignias} insignias`} className="relative flex-1 rounded-t bg-[#5B39F9]/20" style={{ height: `${Math.max(x.intentos ? 8 : 2, (100 * x.intentos) / maxDia)}%` }}>
                <span className="absolute inset-x-0 bottom-0 rounded-t bg-[#5B39F9]" style={{ height: `${x.intentos ? (100 * x.insignias) / x.intentos : 0}%` }} />
              </div>
            ))}
          </div>
        </Tarjeta>
        <Tarjeta titulo="Controles contra trampa" ayuda="Pruebas terminadas que no dieron insignia por una alerta.">
          {Object.keys(d.alertas).length ? (
            <ul className="space-y-2 text-sm">
              {Object.entries(d.alertas).sort((a, b) => b[1] - a[1]).map(([a, n]) => <li key={a} className="flex items-center justify-between gap-3"><span>{ALERTA_TXT[a] ?? a}</span><b className="tabular-nums">{n}</b></li>)}
            </ul>
          ) : <p className="text-sm text-muted-foreground">Ninguna alerta hasta ahora.</p>}
          <p className="mt-3 text-xs text-muted-foreground">{r.con_alerta} de {r.terminadas} terminadas tuvieron alguna alerta.</p>
        </Tarjeta>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por prueba">
        {[{ id: "todas" as const, corto: "Todas" }, ...PRUEBAS].map((p) => (
          <button key={p.id} type="button" aria-pressed={prueba === p.id} onClick={() => setPrueba(p.id)} className={`h-9 rounded-full border px-3.5 text-sm font-semibold ${prueba === p.id ? "border-[#0a2f5c] bg-[#0a2f5c] text-white" : "border-border bg-surface hover:border-primary"}`}>{p.corto}</button>
        ))}
      </div>

      <Tarjeta titulo="Preguntas del banco" ayuda={`De la más fallada a la más acertada. Solo cuentan pruebas terminadas y sin alertas; con menos de ${MIN_RESPUESTAS} respuestas todavía no se puede concluir nada. Con datos suficientes hoy: ${muyDificiles} casi nadie las acierta y ${muyFaciles} casi todos las aciertan.`}>
        <ul className="divide-y divide-border">
          {preguntas.map((p) => {
            const suficiente = p.veces >= MIN_RESPUESTAS;
            const a = pct(p.aciertos, p.veces);
            const tono = !suficiente ? "bg-muted text-muted-foreground" : a <= 25 ? "bg-destructive/12 text-destructive" : a >= 95 ? "bg-[#c27803]/12 text-[#8a5200]" : "bg-success/12 text-success";
            return (
              <li key={p.id} className={`flex items-start gap-3 py-3 ${p.activa ? "" : "opacity-55"}`}>
                <span className={`mt-0.5 w-16 shrink-0 rounded-lg px-2 py-1 text-center text-xs font-extrabold tabular-nums ${tono}`}>{p.veces ? `${a} %` : "–"}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm">{p.enunciado}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {infoPrueba(p.prueba)?.corto} · {p.veces ? `${p.aciertos} de ${p.veces} la acertaron` : "aún no ha salido"}
                    {suficiente && a <= 25 && " · casi nadie la acierta: revisar si está confusa o mal marcada"}
                    {suficiente && a >= 95 && " · casi todos la aciertan: no diferencia a nadie"}
                    {!p.activa && " · apagada"}
                  </span>
                </span>
                <button type="button" onClick={() => void activar(p)} disabled={cambiando === p.id} className="shrink-0 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold hover:border-primary disabled:opacity-60">{cambiando === p.id ? "…" : p.activa ? "Apagar" : "Encender"}</button>
              </li>
            );
          })}
        </ul>
      </Tarjeta>

      <Tarjeta titulo="Últimas pruebas" ayuda="Las 200 más recientes. El enlace abre la verificación pública (solo muestra primer nombre, prueba y nivel).">
        {intentos.length === 0 ? <p className="text-sm text-muted-foreground">Todavía nadie ha hecho esta prueba.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead><tr className="text-xs uppercase tracking-wide text-muted-foreground"><th className="pb-2 pr-3 font-semibold">Persona</th><th className="pb-2 pr-3 font-semibold">Prueba</th><th className="pb-2 pr-3 font-semibold">Resultado</th><th className="pb-2 pr-3 font-semibold">Tiempo</th><th className="pb-2 font-semibold">Cuándo</th></tr></thead>
              <tbody className="divide-y divide-border">
                {intentos.map((i) => (
                  <tr key={i.ref}>
                    <td className="py-2.5 pr-3"><span className="block font-semibold">{i.nombre}</span><span className="block text-xs text-muted-foreground">{i.correo}</span></td>
                    <td className="py-2.5 pr-3">{infoPrueba(i.prueba)?.corto ?? i.prueba}</td>
                    <td className="py-2.5 pr-3">
                      {i.estado !== "terminada" ? <span className="text-muted-foreground">{i.estado === "en_curso" ? "En curso" : "No la terminó"}</span> : (
                        <>
                          <span className="font-semibold tabular-nums">{i.aciertos}/{i.total}</span>{" "}
                          {i.nivel
                            ? <a href={`/insignias/${i.ref}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full bg-[#5B39F9]/12 px-2 py-0.5 text-xs font-bold text-[#3d22c9] hover:underline"><BadgeCheck className="size-3" /> {NIVEL_TXT[i.nivel]}</a>
                            : <span className="text-xs text-muted-foreground">sin insignia</span>}
                          {i.alertas.length > 0 && <span className="mt-0.5 block text-xs font-semibold text-[#8a5200]">{i.alertas.map((a) => ALERTA_TXT[a] ?? a).join(" · ")}</span>}
                        </>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums text-muted-foreground">{i.minutos != null ? `${i.minutos} min` : "–"}</td>
                    <td className="py-2.5 text-muted-foreground">{haceDesde(i.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>
    </div>
  );
}
