import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, Building2, CalendarRange, Eye, FileBarChart, Lightbulb, Loader2, MapPin, Share2, Wallet } from "lucide-react";
import type React from "react";
import { toast } from "sonner";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { landingsProvincia } from "@/lib/empleos";
import { NOMBRE_PUESTO, fetchObservatorio, mesesObservatorio, nombreMes, type Conteo, type Observatorio } from "@/lib/observatorio";
import { SITIO } from "@/lib/vacantes";

const pesos = (n: number) => `RD$${Math.round(n).toLocaleString("es-DO")}`;
const num = (n: number) => n.toLocaleString("es-DO");
const sinParentesis = (t: string) => t.replace(/\s*\(.*?\)/, "");

export function headObservatorio(mes: string, d: Observatorio | null | undefined) {
  const titulo = `Observatorio Laboral RD · ${nombreMes(mes)} | Enlace Laboral`;
  const desc = d && d.total
    ? `${num(d.total)} vacantes publicadas en ${nombreMes(mes)}: solo el ${d.pctSalario}% dice cuánto paga. Provincias que más contratan, puestos más pedidos y sueldos por área en República Dominicana.`
    : `Lo que dicen las vacantes publicadas en República Dominicana en ${nombreMes(mes)}: provincias, puestos, sueldos y transparencia salarial.`;
  return { titulo, desc };
}

export function VistaObservatorio({ mes, inicial }: { mes: string; inicial: Observatorio | null }) {
  const q = useQuery({ queryKey: ["observatorio", mes], queryFn: () => fetchObservatorio(mes), initialData: inicial ?? undefined, staleTime: 10 * 60_000 });
  const d = q.data;
  const meses = mesesObservatorio();

  const compartir = async () => {
    const url = `${SITIO}/observatorio/${mes}`;
    const texto = d ? `En ${nombreMes(mes)} se publicaron ${num(d.total)} vacantes en RD y solo el ${d.pctSalario}% dijo cuánto paga. Mira el Observatorio Laboral de Enlace:` : "Observatorio Laboral de Enlace:";
    try {
      if (navigator.share) await navigator.share({ title: "Observatorio Laboral RD", text: texto, url });
      else { await navigator.clipboard.writeText(`${texto} ${url}`); toast.success("Enlace copiado. Pégalo donde quieras."); }
    } catch { /* la persona canceló */ }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      <section className="relative overflow-hidden bg-[#0a2f5c] text-white">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-[28rem] rounded-full bg-[#1d6ff2]/25 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-6 pb-12 pt-12 md:pt-16">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#ffd84d]"><BarChart3 className="size-3.5" aria-hidden="true" /> Observatorio Laboral Enlace</p>
          <h1 className="mt-4 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">El empleo en República Dominicana, <span className="text-[#ffd84d]">{nombreMes(mes)}</span></h1>
          <p className="mt-4 max-w-2xl text-lg text-white/80">Lo que dicen las vacantes publicadas este mes: dónde se contrata, qué puestos se piden, cuánto se paga y cuántas empresas dicen el sueldo.{d?.enCurso ? " Mes en curso: los números se actualizan cada día." : ""}</p>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="mes-obs">Mes</label>
            <div className="flex flex-wrap gap-2" id="mes-obs">
              {meses.map((m) => <Link key={m} to="/observatorio/$mes" params={{ mes: m }} className={`rounded-full px-4 py-2 text-sm font-bold ring-1 transition ${m === mes ? "bg-[#ffd84d] text-[#0a2f5c] ring-[#ffd84d]" : "bg-white/5 text-white ring-white/25 hover:bg-white/15"}`}>{nombreMes(m)}</Link>)}
            </div>
            <button type="button" onClick={() => void compartir()} className="ml-auto inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-bold ring-1 ring-white/25 hover:bg-white/20"><Share2 className="size-4" aria-hidden="true" /> Compartir</button>
          </div>

          {d && d.total > 0 && (
            <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Cifra Icono={FileBarChart} valor={num(d.total)} texto="vacantes publicadas" nota={d.anterior && !d.enCurso ? cambio(d.total, d.anterior.total, nombreMes(d.anterior.mes, false)) : d.enCurso ? "en lo que va de mes" : undefined} />
              <Cifra Icono={Building2} valor={num(d.empresas)} texto="empresas contratando" nota={`${d.pctEmpresa}% de las vacantes dice qué empresa es`} />
              <Cifra Icono={Eye} valor={`${d.pctSalario}%`} texto="publica el salario" nota={`${num(d.conSalario)} de ${num(d.total)}`} resalta />
              <Cifra Icono={Wallet} valor={d.mediana ? pesos(d.mediana) : "—"} texto="sueldo típico al mes" nota={d.p25 && d.p75 ? `La mitad entre ${pesos(d.p25)} y ${pesos(d.p75)}` : "Pocos salarios publicados"} />
            </dl>
          )}
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-6 pb-20 pt-10">
        {!d && q.isFetching && <p className="flex items-center justify-center gap-2 py-20 text-muted-foreground"><Loader2 className="size-5 animate-spin" /> Calculando los números del mes…</p>}
        {!d && !q.isFetching && <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">No pudimos cargar los datos ahora mismo. Intenta de nuevo en unos minutos.</p>}
        {d && d.total === 0 && <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">Todavía no hay vacantes publicadas este mes.</p>}

        {d && d.total > 0 && (
          <div className="space-y-12">
            {d.hallazgos.length > 0 && (
              <section aria-labelledby="h-lectura" className="rounded-3xl border border-[#e8c22e]/50 bg-[#fffbea] p-6 sm:p-8 dark:bg-[#2a2507]">
                <h2 id="h-lectura" className="flex items-center gap-2 text-xl font-extrabold"><Lightbulb className="size-5 text-[#b88a00]" aria-hidden="true" /> Lo que dicen los datos</h2>
                <ul className="mt-4 grid gap-3 md:grid-cols-2">
                  {d.hallazgos.map((h) => <li key={h} className="flex gap-3 text-[15px] leading-relaxed"><span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-[#ffb020]" />{h}</li>)}
                </ul>
              </section>
            )}

            <div className="grid gap-8 lg:grid-cols-2">
              <Barras id="h-prov" Icono={MapPin} titulo="Provincias que más contratan" filas={d.provincias} etiqueta={(c) => sinParentesis(c.t)} enlace={(c) => slugProvincia(c.t)} />
              <Barras id="h-puestos" Icono={BarChart3} titulo="Puestos más pedidos" filas={d.puestos} etiqueta={(c) => NOMBRE_PUESTO[c.t] ?? c.t} enlace={(c) => c.t} />
            </div>

            <section aria-labelledby="h-areas">
              <h2 id="h-areas" className="flex items-center gap-2 text-xl font-extrabold"><Wallet className="size-5 text-primary" aria-hidden="true" /> Vacantes y sueldos por área</h2>
              <p className="mt-1 text-sm text-muted-foreground">El sueldo típico es la mediana de los salarios publicados (la mitad paga más, la mitad menos). Solo se calcula con {5} salarios o más.</p>
              <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
                <table className="w-full min-w-[34rem] text-sm">
                  <thead className="bg-secondary/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr><th className="px-4 py-3">Área</th><th className="px-4 py-3 text-right">Vacantes</th><th className="px-4 py-3 text-right">Dicen el salario</th><th className="px-4 py-3 text-right">Sueldo típico</th><th className="px-4 py-3 text-right">La mitad entre</th></tr>
                  </thead>
                  <tbody>
                    {d.areas.map((a) => (
                      <tr key={a.area} className="border-t border-border">
                        <td className="px-4 py-3 font-semibold">{a.area}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{num(a.vacantes)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{a.vacantes ? Math.round((a.conSalario / a.vacantes) * 100) : 0}%</td>
                        <td className="px-4 py-3 text-right font-bold tabular-nums text-success">{a.mediana ? pesos(a.mediana) : <span className="font-normal text-muted-foreground">Pocos datos</span>}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{a.p25 && a.p75 ? `${pesos(a.p25)} – ${pesos(a.p75)}` : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="grid gap-6 md:grid-cols-3">
              <Reparto titulo="Modalidad" filas={d.modalidad} renombrar={{ Remoto: "Desde casa" }} />
              <Reparto titulo="Experiencia que piden" filas={d.experiencia} />
              <Reparto titulo="Jornada" filas={d.jornada} />
            </div>

            <section className="relative overflow-hidden rounded-3xl bg-[#0a2f5c] p-6 text-white sm:p-10">
              <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-[#ffd84d]" />
              <p className="text-xs font-bold uppercase tracking-widest text-[#ffd84d]">Para empresas y consultoras</p>
              <h2 className="mt-2 max-w-2xl text-2xl font-extrabold md:text-3xl">¿Necesitas saber cuánto pagar por un puesto?</h2>
              <p className="mt-3 max-w-2xl text-white/80">El informe detallado trae sueldos por puesto y provincia, rangos típicos, cómo se compara tu oferta con el mercado y la tendencia mes a mes. Lo preparamos para tu empresa con las vacantes reales que se publican en el país.</p>
              <ul className="mt-4 grid max-w-2xl gap-2 text-sm text-white/85 sm:grid-cols-2">
                {["Sueldo por puesto, provincia y experiencia", "Tu oferta frente a lo que se publica", "Puestos difíciles de llenar", "Tendencia de los últimos meses"].map((t) => <li key={t} className="flex gap-2"><ArrowRight className="mt-0.5 size-4 shrink-0 text-[#ffd84d]" aria-hidden="true" />{t}</li>)}
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/contacto" search={{ tipo: "empresa" }} className="inline-flex items-center gap-2 rounded-xl bg-[#ffd84d] px-5 py-3 font-extrabold text-[#0a2f5c] transition hover:-translate-y-0.5">Pedir el informe detallado <ArrowRight className="size-4" aria-hidden="true" /></Link>
                <Link to="/salarios" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 font-bold ring-1 ring-white/30 hover:bg-white/20">Ver el radar salarial gratis</Link>
              </div>
            </section>

            <section aria-labelledby="h-metodo" className="grid gap-6 text-sm text-muted-foreground md:grid-cols-2">
              <div>
                <h2 id="h-metodo" className="flex items-center gap-2 text-base font-extrabold text-foreground"><CalendarRange className="size-4" aria-hidden="true" /> Cómo se calcula</h2>
                <p className="mt-2">Contamos las vacantes publicadas en Enlace Laboral entre el 1 y el último día de {nombreMes(mes)} (hora de RD), estén abiertas o ya cerradas. El salario se toma de la ficha o, si la empresa lo escribió en el aviso, del texto. Un rango cuenta por su punto medio y una vacante repetida cuenta una vez para los sueldos.</p>
                <p className="mt-2">No es una encuesta de salarios: refleja lo que las empresas publican. Por eso siempre decimos cuántas vacantes hay detrás de cada cifra y no calculamos sueldos con muestras pequeñas.</p>
              </div>
              <div>
                <h2 className="text-base font-extrabold text-foreground">Cómo citar</h2>
                <p className="mt-2 rounded-xl border border-border bg-surface p-3 font-mono text-xs text-foreground/80">Enlace Laboral RD. ({mes.slice(0, 4)}). Observatorio Laboral Enlace: {nombreMes(mes)}. {SITIO}/observatorio/{mes}</p>
                <p className="mt-2">Periodistas, universidades y centros de estudio pueden usar estas cifras citando la fuente. Actualizado el {new Date(d.actualizado).toLocaleDateString("es-DO", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Santo_Domingo" })}.</p>
              </div>
            </section>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

function cambio(actual: number, antes: number, mesAntes: string) {
  if (!antes) return undefined;
  const c = Math.round(((actual - antes) / antes) * 100);
  return `${c >= 0 ? "+" : "−"}${Math.abs(c)}% frente a ${mesAntes}`;
}

const slugProvincia = (nombre: string): string | null => landingsProvincia.find((l) => l.nombre === nombre)?.slug ?? null;

function Cifra({ Icono, valor, texto, nota, resalta = false }: { Icono: typeof Eye; valor: string; texto: string; nota?: string; resalta?: boolean }) {
  return (
    <div className={`rounded-2xl p-4 ring-1 sm:p-5 ${resalta ? "bg-[#ffd84d] text-[#0a2f5c] ring-[#ffd84d]" : "bg-white/[0.07] ring-white/15"}`}>
      <Icono className={`size-5 ${resalta ? "" : "text-[#ffd84d]"}`} aria-hidden="true" />
      <dd className="mt-2 font-display text-3xl font-bold tabular-nums md:text-4xl">{valor}</dd>
      <dt className="mt-0.5 text-sm font-bold">{texto}</dt>
      {nota && <p className={`mt-1 text-xs ${resalta ? "text-[#0a2f5c]/80" : "text-white/65"}`}>{nota}</p>}
    </div>
  );
}

function Barras({ id, Icono, titulo, filas, etiqueta, enlace }: { id: string; Icono: typeof Eye; titulo: string; filas: Conteo[]; etiqueta: (c: Conteo) => string; enlace: (c: Conteo) => string | null }) {
  const max = Math.max(1, ...filas.map((f) => f.n));
  return (
    <section aria-labelledby={id} className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
      <h2 id={id} className="flex items-center gap-2 text-xl font-extrabold"><Icono className="size-5 text-primary" aria-hidden="true" /> {titulo}</h2>
      <ol className="mt-4 space-y-2.5">
        {filas.map((f, i) => (
          <li key={f.t}>
            <Fila destino={enlace(f)}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-semibold group-hover:text-primary"><span className="mr-2 inline-block w-5 text-right tabular-nums text-muted-foreground">{i + 1}</span>{etiqueta(f)}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">{num(f.n)} · {f.pct}%</span>
              </div>
              <div className="ml-7 mt-1 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-gradient-to-r from-[#1d6ff2] to-[#4b9bff] transition-all group-hover:from-[#ffb020] group-hover:to-[#ffd84d]" style={{ width: `${(f.n / max) * 100}%` }} /></div>
            </Fila>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Fila({ destino, children }: { destino: string | null; children: React.ReactNode }) {
  return destino ? <Link to="/empleos/$slug" params={{ slug: destino }} className="group block">{children}</Link> : <div className="group block">{children}</div>;
}

function Reparto({ titulo, filas, renombrar = {} }: { titulo: string; filas: Conteo[]; renombrar?: Record<string, string> }) {
  const colores = ["#1d6ff2", "#ffb020", "#0f7a45", "#8b5cf6", "#94a3b8"];
  return (
    <section className="rounded-3xl border border-border bg-surface p-5">
      <h3 className="font-extrabold">{titulo}</h3>
      <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-secondary" aria-hidden="true">
        {filas.map((f, i) => <div key={f.t} style={{ width: `${f.pct}%`, background: colores[i % colores.length] }} />)}
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {filas.map((f, i) => <li key={f.t} className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: colores[i % colores.length] }} />{renombrar[f.t] ?? f.t}</span><span className="tabular-nums text-muted-foreground">{Math.round(f.pct)}%</span></li>)}
      </ul>
    </section>
  );
}
