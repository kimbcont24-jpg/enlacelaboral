import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, BadgeCheck, Check, ExternalLink, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Kpi, Tarjeta, haceDesde } from "@/components/admin/comun";
import { Material, type Contexto } from "@/components/insignias/Material";
import { Medalla } from "@/components/insignias/Sello";
import insCss from "@/components/insignias/insignias.css?url";
import { supabase } from "@/integrations/supabase/client";
import { DETALLE, areaDe } from "@/lib/insignias-areas";
import { NIVEL_TXT, PRUEBAS, infoPrueba, type Nivel, type PruebaInsignia } from "@/lib/insignias-datos";

type PorPrueba = { prueba: PruebaInsignia; activa: boolean; intentos: number; terminadas: number; destacado: number; solido: number; sin_nivel: number; promedio: number | null; minutos: number | null; minutos_previstos: number; antes_terminadas: number; antes_insignias: number };
type Situacion = { id: string; prueba: PruebaInsignia; area: string; dificultad: 1 | 2 | 3; contexto: Contexto | null; enunciado: string; opciones: string[]; puntos: number[]; porque: string; activa: boolean; veces: number; pct: number | null };
type Intento = { ref: string; prueba: PruebaInsignia; nombre: string; correo: string; estado: string; version: number; aciertos: number | null; total: number | null; puntos: number | null; puntos_max: number | null; nivel: Nivel | null; alertas: string[]; salidas: number; created_at: string; minutos: number | null };
type Datos = {
  resumen: { intentos: number; terminadas: number; abandonadas: number; con_nivel: number; destacado: number; solido: number; personas: number; personas_con_insignia: number; con_alerta: number; ultimos_7: number; previos_7: number };
  por_prueba: PorPrueba[];
  por_area: { prueba: PruebaInsignia; area: string; n: number; pct: number }[];
  alertas: Record<string, number>;
  dias: { dia: string; intentos: number; insignias: number }[];
  situaciones: Situacion[];
  ultimos: Intento[];
};

const ALERTA_TXT: Record<string, string> = { incompleta: "La dejó incompleta", muy_rapida: "Respondió demasiado rápido", respuestas_iguales: "Marcó siempre la misma opción", salio_de_la_prueba: "Salió de la pantalla más de 3 veces" };
const DIFICULTAD = { 1: "Fácil", 2: "Mediana", 3: "Difícil" } as const;
const pct = (a: number, b: number) => (b > 0 ? Math.round((100 * a) / b) : 0);
/** Con menos de 5 respuestas no se saca ninguna conclusión de una situación. */
const MIN = 5;

/** Qué dicen los datos de una situación: solo se avisa cuando hay algo que hacer. */
function aviso(s: Situacion): string | null {
  if (s.veces < MIN || s.pct === null) return null;
  if (s.pct <= 25) return "Casi nadie la resuelve: revisa si está confusa o si otra opción también es buena.";
  if (s.dificultad === 1 && s.pct < 50) return "Está marcada como fácil y a la mitad se le dificulta.";
  if (s.dificultad === 3 && s.pct >= 90) return "Está marcada como difícil y casi todos la resuelven.";
  return null;
}

/** Insignias: quién hace las pruebas, qué logran y las 224 situaciones con su respuesta para revisarlas o apagarlas. */
export function Insignias() {
  const [d, setD] = useState<Datos | null>(null);
  const [cargando, setCargando] = useState(true);
  const [prueba, setPrueba] = useState<PruebaInsignia | "todas">("todas");
  const [area, setArea] = useState("todas");
  const [soloRevisar, setSoloRevisar] = useState(false);
  const [abrirTodas, setAbrirTodas] = useState(false);
  const [cambiando, setCambiando] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true);
    const { data, error } = await supabase.rpc("insignias2_admin" as never);
    if (error) toast.error("No se pudieron leer las insignias.");
    else setD(data as unknown as Datos);
    setCargando(false);
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  const situaciones = useMemo(() => (d?.situaciones ?? []).filter((s) => (prueba === "todas" || s.prueba === prueba) && (area === "todas" || s.area === area) && (!soloRevisar || aviso(s))), [d, prueba, area, soloRevisar]);
  const paraRevisar = useMemo(() => (d?.situaciones ?? []).filter(aviso).length, [d]);

  async function cambiar(id: string, fn: "insignia2_situacion_activar" | "insignia2_prueba_activar", activa: boolean) {
    setCambiando(id);
    const { error } = await supabase.rpc(fn as never, { p_id: id, p_activa: activa } as never);
    setCambiando(null);
    if (error) return void toast.error((error as { code?: string }).code === "P0001" ? error.message : "No se pudo cambiar.");
    setD((x) => x && (fn === "insignia2_prueba_activar"
      ? { ...x, por_prueba: x.por_prueba.map((p) => (p.prueba === id ? { ...p, activa } : p)) }
      : { ...x, situaciones: x.situaciones.map((s) => (s.id === id ? { ...s, activa } : s)) }));
    toast.success(activa ? "Encendida." : fn === "insignia2_prueba_activar" ? "Prueba apagada: ya no sale en la página. Las insignias ganadas siguen valiendo." : "Situación apagada: ya no sale en pruebas nuevas.");
  }

  if (cargando && !d) return <p className="flex items-center gap-2 p-6 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando insignias…</p>;
  if (!d) return <p className="p-6 text-sm text-muted-foreground">No hay datos todavía.</p>;

  const r = d.resumen;
  const maxDia = Math.max(1, ...d.dias.map((x) => x.intentos));
  const intentos = d.ultimos.filter((i) => prueba === "todas" || i.prueba === prueba);
  const chip = (activo: boolean) => `h-9 rounded-full border px-3.5 text-sm font-semibold ${activo ? "border-[#0a2f5c] bg-[#0a2f5c] text-white" : "border-border bg-surface hover:border-primary"}`;

  return (
    <div className="space-y-5">
      <link rel="stylesheet" href={insCss} precedence="default" />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Insignias</h1>
          <p className="text-sm text-muted-foreground">Quién hace las pruebas, qué logran y las situaciones con su respuesta. Lo que ves aquí es privado.</p>
        </div>
        <div className="flex gap-2">
          <a href="/insignias" target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-sm font-semibold hover:border-primary">Ver la página <ExternalLink className="size-4" /></a>
          <button type="button" onClick={() => void cargar()} disabled={cargando} className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-sm font-semibold hover:border-primary disabled:opacity-60"><RefreshCw className={`size-4 ${cargando ? "animate-spin" : ""}`} /> Actualizar</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi valor={r.intentos} titulo="Pruebas empezadas" nota={`${r.ultimos_7} en los últimos 7 días (antes: ${r.previos_7})`} />
        <Kpi valor={`${pct(r.terminadas, r.intentos)}%`} titulo="Las terminan" nota={`${r.terminadas} terminadas, ${r.abandonadas} sin terminar`} tono={pct(r.terminadas, r.intentos) >= 70 ? "bien" : "ojo"} />
        <Kpi valor={r.con_nivel} titulo="Insignias logradas" nota={`${r.destacado} Destacado y ${r.solido} Sólido`} tono="bien" />
        <Kpi valor={r.personas} titulo="Personas" nota={`${r.personas_con_insignia} ya tienen al menos una`} />
      </div>

      <Tarjeta titulo="Por prueba" ayuda="Solo cuenta la prueba nueva de 16 situaciones. Las barras de cada área dicen qué porcentaje de los puntos saca la gente: la más baja es lo que más cuesta.">
        <div className="grid gap-3 md:grid-cols-2">
          {PRUEBAS.map((info) => {
            const p = d.por_prueba.find((x) => x.prueba === info.id);
            if (!p) return null;
            const logran = p.destacado + p.solido;
            const facil = p.terminadas >= MIN && (p.promedio ?? 0) >= 90;
            const dificil = p.terminadas >= MIN && pct(logran, p.terminadas) <= 15;
            return (
              <div key={info.id} className={`rounded-xl border border-border p-4 ${p.activa ? "" : "opacity-60"}`}>
                <div className="flex items-center gap-3">
                  <Medalla prueba={info.id} size={52} apagada={!p.activa} />
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold leading-tight">{info.nombre}</p>
                    <p className="text-xs text-muted-foreground">{p.intentos ? `${p.intentos} empezadas, ${p.terminadas} terminadas` : "Nadie la ha hecho todavía"}{p.antes_terminadas ? `. Antes: ${p.antes_terminadas} con la prueba anterior` : ""}</p>
                  </div>
                  <button type="button" onClick={() => void cambiar(info.id, "insignia2_prueba_activar", !p.activa)} disabled={cambiando === info.id} className="shrink-0 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold hover:border-primary disabled:opacity-60">{cambiando === info.id ? "…" : p.activa ? "Apagar" : "Encender"}</button>
                </div>
                {p.terminadas > 0 && (
                  <>
                    <p className="mt-3 text-xs text-muted-foreground"><b className="text-foreground">{pct(logran, p.terminadas)} %</b> gana la insignia ({p.destacado} Destacado, {p.solido} Sólido, {p.sin_nivel} sin insignia). Promedio: <b className="text-foreground">{p.promedio ?? "–"} %</b> de los puntos en <b className="text-foreground">{p.minutos ?? "–"} min</b>.</p>
                    <ul className="mt-3 space-y-1.5">
                      {DETALLE[info.id].areas.map((a) => {
                        const x = d.por_area.find((y) => y.prueba === info.id && y.area === a.id);
                        return (
                          <li key={a.id} className="grid grid-cols-[9.5rem_1fr_2.6rem] items-center gap-2 text-xs">
                            <span className="truncate">{a.nombre}</span>
                            <span className="h-2 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full" style={{ width: `${x?.pct ?? 0}%`, backgroundColor: info.color }} /></span>
                            <span className="text-right font-bold tabular-nums">{x ? `${x.pct} %` : "–"}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
                {facil && <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-[#8a5200]"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> Está saliendo fácil: conviene subirle el nivel para que la insignia pese.</p>}
                {dificil && <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-[#8a5200]"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> Muy poca gente la gana: revisa las situaciones que casi nadie resuelve.</p>}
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
        <Tarjeta titulo="Controles" ayuda="Pruebas terminadas que no dieron insignia por una alerta.">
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
          <button key={p.id} type="button" aria-pressed={prueba === p.id} onClick={() => { setPrueba(p.id); setArea("todas"); }} className={chip(prueba === p.id)}>{p.corto}</button>
        ))}
      </div>

      <Tarjeta titulo={`Situaciones (${situaciones.length})`} ayuda={`Toca una para ver el material, la mejor respuesta y la explicación. El porcentaje es de puntos logrados; con menos de ${MIN} respuestas todavía no se concluye nada. ${paraRevisar ? `Hoy hay ${paraRevisar} para revisar.` : "Hoy no hay ninguna que revisar."}`}>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {prueba !== "todas" && [{ id: "todas", nombre: "Todas las áreas" }, ...DETALLE[prueba].areas].map((a) => <button key={a.id} type="button" aria-pressed={area === a.id} onClick={() => setArea(a.id)} className={chip(area === a.id)}>{a.nombre}</button>)}
          <button type="button" aria-pressed={soloRevisar} onClick={() => setSoloRevisar((x) => !x)} className={chip(soloRevisar)}>Solo las que hay que revisar</button>
          <button type="button" aria-pressed={abrirTodas} onClick={() => setAbrirTodas((x) => !x)} className={chip(abrirTodas)}>{abrirTodas ? "Cerrar todas" : "Leerlas todas"}</button>
        </div>
        <ul className="divide-y divide-border">
          {situaciones.map((s) => {
            const av = aviso(s);
            const tono = s.veces < MIN || s.pct === null ? "bg-muted text-muted-foreground" : av ? "bg-[#c27803]/12 text-[#8a5200]" : "bg-success/12 text-success";
            const mejor = Math.max(...s.puntos);
            return (
              <li key={s.id} className={s.activa ? "" : "opacity-55"}>
                <details open={abrirTodas} className="group">
                  <summary className="flex cursor-pointer items-start gap-3 py-3 [&::-webkit-details-marker]:hidden">
                    <span className={`mt-0.5 w-14 shrink-0 rounded-lg px-1.5 py-1 text-center text-xs font-extrabold tabular-nums ${tono}`}>{s.pct !== null && s.veces ? `${s.pct} %` : "–"}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{s.enunciado}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">{infoPrueba(s.prueba)?.corto}, {areaDe(s.prueba, s.area)?.nombre.toLowerCase()}. {DIFICULTAD[s.dificultad]}. {s.veces ? `Ha salido ${s.veces} ${s.veces === 1 ? "vez" : "veces"}.` : "Aún no ha salido."}{!s.activa && " Apagada."}</span>
                      {av && <span className="mt-0.5 block text-xs font-semibold text-[#8a5200]">{av}</span>}
                    </span>
                  </summary>
                  <div className="grid gap-4 pb-5 md:grid-cols-2 md:pl-[4.25rem]">
                    <div style={{ "--c": infoPrueba(s.prueba)?.color, "--ct": infoPrueba(s.prueba)?.tinta } as React.CSSProperties}>{s.contexto ? <Material c={s.contexto} /> : <p className="text-sm text-muted-foreground">Sin material: la pregunta va sola.</p>}</div>
                    <div>
                      <ul className="space-y-1.5 text-sm">
                        {s.opciones.map((o, k) => {
                          const pts = s.puntos[k] ?? 0;
                          return <li key={o} className={`flex gap-2 rounded-lg px-2.5 py-2 ${pts === mejor ? "bg-success/12 font-semibold" : pts ? "bg-[#c27803]/10" : "bg-muted/60"}`}><Check className={`mt-0.5 size-4 shrink-0 ${pts === mejor ? "text-success" : "opacity-0"}`} aria-hidden="true" /><span className="flex-1">{o}</span>{pts > 0 && <span className="shrink-0 text-xs font-bold">{pts} {pts === 1 ? "punto" : "puntos"}</span>}</li>;
                        })}
                      </ul>
                      <p className="mt-3 text-sm">{s.porque}</p>
                      <button type="button" onClick={() => void cambiar(s.id, "insignia2_situacion_activar", !s.activa)} disabled={cambiando === s.id} className="mt-3 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:border-primary disabled:opacity-60">{cambiando === s.id ? "…" : s.activa ? "Apagar esta situación" : "Encenderla"}</button>
                    </div>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
        {!situaciones.length && <p className="py-3 text-sm text-muted-foreground">Nada que mostrar con ese filtro.</p>}
      </Tarjeta>

      <Tarjeta titulo="Últimas pruebas" ayuda="Las 200 más recientes. El enlace abre la verificación pública, que solo muestra el primer nombre, la prueba y el nivel.">
        {intentos.length === 0 ? <p className="text-sm text-muted-foreground">Todavía nadie ha hecho esta prueba.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead><tr className="text-xs text-muted-foreground"><th className="pb-2 pr-3 font-semibold">Persona</th><th className="pb-2 pr-3 font-semibold">Prueba</th><th className="pb-2 pr-3 font-semibold">Resultado</th><th className="pb-2 pr-3 font-semibold">Tiempo</th><th className="pb-2 font-semibold">Cuándo</th></tr></thead>
              <tbody className="divide-y divide-border">
                {intentos.map((i) => (
                  <tr key={i.ref}>
                    <td className="py-2.5 pr-3"><span className="block font-semibold">{i.nombre}</span><span className="block text-xs text-muted-foreground">{i.correo}</span></td>
                    <td className="py-2.5 pr-3">{infoPrueba(i.prueba)?.corto ?? i.prueba}{i.version === 1 && <span className="block text-xs text-muted-foreground">Prueba anterior</span>}</td>
                    <td className="py-2.5 pr-3">
                      {i.estado !== "terminada" ? <span className="text-muted-foreground">{i.estado === "en_curso" ? "En curso" : "No la terminó"}</span> : (
                        <>
                          <span className="font-semibold tabular-nums">{i.version === 2 ? `${i.puntos}/${i.puntos_max} puntos` : `${i.aciertos}/${i.total}`}</span>{" "}
                          {i.nivel
                            ? <a href={`/insignias/${i.ref}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-full bg-[#5B39F9]/12 px-2 py-0.5 text-xs font-bold text-[#3d22c9] hover:underline"><BadgeCheck className="size-3" /> {NIVEL_TXT[i.nivel]}</a>
                            : <span className="text-xs text-muted-foreground">sin insignia</span>}
                          {i.alertas.length > 0 && <span className="mt-0.5 block text-xs font-semibold text-[#8a5200]">{i.alertas.map((a) => ALERTA_TXT[a] ?? a).join(". ")}</span>}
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
