import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BarChart3, Brain, Briefcase, Building2, CalendarRange, Check, Copy, Download, Eye, FileBarChart, FileSpreadsheet, Gauge, Grid3x3, HeartHandshake, Lightbulb, Loader2, MapPin, Newspaper, Scale, Share2, Sparkles, TrendingUp, UserSearch, Users, Wallet, Wrench } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Avance, Balanza, Barras, Candado, CienPuntos, Cuenta, Encabezado, Escalera, MapaPais, PrimaIngles, Pulso, ReglaSueldos, Reparto, Visto, num, pesos, sinParentesis, slugProvincia } from "@/components/observatorio/Piezas";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { NOMBRE_PUESTO, fetchObservatorio, mesesObservatorio, nombreMes, type Observatorio, type Publico } from "@/lib/observatorio";
import { SITIO } from "@/lib/vacantes";

export function headObservatorio(mes: string, d: Observatorio | null | undefined) {
  const titulo = `Observatorio Laboral RD · ${nombreMes(mes)} | Enlace Laboral`;
  const desc = d && d.total
    ? `${num(d.total)} vacantes publicadas en ${nombreMes(mes)}: solo el ${d.pctSalario}% dice cuánto paga. Mapa por provincia, puestos más pedidos, sueldos frente a la canasta familiar y lo que piden las empresas en República Dominicana.`
    : `Lo que dicen las vacantes publicadas en República Dominicana en ${nombreMes(mes)}: provincias, puestos, sueldos y transparencia salarial.`;
  return { titulo, desc, imagen: `${SITIO}/og/observatorio/${mes}.png` };
}

/** Una copia vieja guardada puede venir sin los campos nuevos: se completan vacíos para que nada falle. */
function completar(d: Observatorio): Observatorio {
  return {
    ...d,
    mapa: d.mapa ?? [], remoto: d.remoto ?? 0, dias: d.dias ?? [], alcance: d.alcance ?? null, escalera: d.escalera ?? [], puestosMas: d.puestosMas ?? 0,
    saberHacer: d.saberHacer ?? [], saberSer: d.saberSer ?? [], condiciones: d.condiciones ?? [], beneficios: d.beneficios ?? [],
    aviso: d.aviso ?? { piden: 0, ofrecen: 0, sueldo: d.pctSalario, excluyen: 0, nExcluyen: 0 }, ingles: d.ingles ?? null,
    lecturas: d.lecturas ?? { candidato: d.hallazgos ?? [], empresa: d.hallazgos ?? [], prensa: d.hallazgos ?? [] },
  };
}

const LENTES: { id: Publico; t: string; corto: string; Icono: typeof Eye }[] = [
  { id: "candidato", t: "Busco empleo", corto: "Busco empleo", Icono: UserSearch },
  { id: "empresa", t: "Contrato personal", corto: "Contrato", Icono: Building2 },
  { id: "prensa", t: "Investigo o informo", corto: "Investigo", Icono: Newspaper },
];
const CLAVE_LENTE = "enlace-observatorio-lente";

export function VistaObservatorio({ mes, inicial }: { mes: string; inicial: Observatorio | null }) {
  const q = useQuery({ queryKey: ["observatorio", mes, 2], queryFn: () => fetchObservatorio(mes), initialData: inicial ?? undefined, staleTime: 10 * 60_000 });
  const d = q.data ? completar(q.data) : undefined;
  const meses = mesesObservatorio();
  const url = `${SITIO}/observatorio/${mes}`;
  const mesCorto = nombreMes(mes, false);

  const [lente, setLente] = useState<Publico>("candidato");
  useEffect(() => { try { const g = localStorage.getItem(CLAVE_LENTE) as Publico | null; if (g && LENTES.some((l) => l.id === g)) setLente(g); } catch { /* sin memoria del navegador */ } }, []);
  const elegirLente = (l: Publico) => { setLente(l); try { localStorage.setItem(CLAVE_LENTE, l); } catch { /* sin memoria del navegador */ } };

  const frase = d ? `En ${nombreMes(mes)} se publicaron ${num(d.total)} vacantes en República Dominicana y solo el ${d.pctSalario}% dijo cuánto paga. Mira el Observatorio Laboral de Enlace:` : "Observatorio Laboral de Enlace:";
  const compartir = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Observatorio Laboral RD", text: frase, url });
      else { await navigator.clipboard.writeText(`${frase} ${url}`); toast.success("Enlace copiado. Pégalo donde quieras."); }
    } catch { /* la persona canceló */ }
  };
  const copiar = async (texto: string, aviso: string) => { try { await navigator.clipboard.writeText(texto); toast.success(aviso); } catch { toast.error("No se pudo copiar. Selecciona el texto y cópialo a mano."); } };

  const cita = `Enlace Laboral RD. (${mes.slice(0, 4)}). Observatorio Laboral Enlace: ${nombreMes(mes)}. ${url}`;
  const lecturas = d ? (d.lecturas[lente]?.length ? d.lecturas[lente] : d.hallazgos) : [];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Avance />
      <Header />

      {/* 1 · Portada: entra en cascada, cifras que cuentan y el pulso del mes */}
      <section className="relative overflow-hidden bg-[#0a2f5c] text-white">
        <div aria-hidden="true" className="ob-mancha pointer-events-none absolute -right-24 -top-24 size-[30rem] rounded-full bg-[#1d6ff2]/30 blur-3xl" />
        <div aria-hidden="true" className="ob-mancha pointer-events-none absolute -bottom-40 -left-32 size-[26rem] rounded-full bg-[#ffd84d]/10 blur-3xl" style={{ animationDelay: "-7s" }} />
        <div className="relative mx-auto max-w-6xl px-6 pb-12 pt-12 md:pt-16">
          <div className="grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:items-center">
            <div>
              <p className="ob-sube inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[#ffd84d]"><BarChart3 className="size-3.5" aria-hidden="true" /> Observatorio Laboral Enlace{d?.enCurso && <span className="ml-1 inline-flex items-center gap-1 text-white"><span className="size-1.5 animate-pulse rounded-full bg-[#3ecf8e]" /> en vivo</span>}</p>
              <h1 className="ob-sube mt-4 max-w-3xl font-display text-3xl font-bold leading-[1.1] tracking-tight md:text-5xl" style={{ ["--d" as string]: "90ms" }}>El empleo en República Dominicana, <span className="text-[#ffd84d]">{nombreMes(mes)}</span></h1>
              <p className="ob-sube mt-4 max-w-2xl text-lg text-white/80" style={{ ["--d" as string]: "180ms" }}>Lo que dicen las vacantes reales del mes: dónde se contrata, qué se pide, cuánto se paga y cuántas empresas se atreven a decir el sueldo.{d?.enCurso ? " Mes en curso: se actualiza cada día." : ""}</p>
              <div className="ob-sube mt-6 flex flex-wrap items-center gap-2" style={{ ["--d" as string]: "270ms" }}>
                {meses.map((m) => <Link key={m} to="/observatorio/$mes" params={{ mes: m }} className={`rounded-full px-4 py-2 text-sm font-bold ring-1 transition ${m === mes ? "bg-[#ffd84d] text-[#0a2f5c] ring-[#ffd84d]" : "bg-white/5 text-white ring-white/25 hover:bg-white/15"}`}>{nombreMes(m)}</Link>)}
                <button type="button" onClick={() => void compartir()} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-bold ring-1 ring-white/25 hover:bg-white/20"><Share2 className="size-4" aria-hidden="true" /> Compartir</button>
              </div>
            </div>

            {d && d.total > 0 && (
              <div className="ob-sube rounded-3xl bg-white/[0.07] p-5 ring-1 ring-white/15 sm:p-6" style={{ ["--d" as string]: "360ms" }}>
                <p className="text-xs font-extrabold uppercase tracking-widest text-[#ffd84d]">Índice de transparencia salarial</p>
                <div className="mt-3 grid grid-cols-[1fr_auto] items-center gap-5">
                  <div>
                    <p className="font-display text-5xl font-bold tabular-nums text-[#ffd84d] md:text-6xl"><Cuenta a={d.pctSalario} /><span className="text-3xl">/100</span></p>
                    <p className="mt-2 text-sm leading-snug text-white/85">De cada 100 vacantes, solo <strong className="text-white">{d.pctSalario}</strong> dicen cuánto pagan. Las otras {100 - d.pctSalario} piden aplicar a ciegas.</p>
                    {d.anterior && !d.enCurso && <p className="mt-2 text-xs text-white/60">{nombreMes(d.anterior.mes, false)}: {d.anterior.pctSalario}/100</p>}
                  </div>
                  <div className="w-28 sm:w-32"><CienPuntos de100={d.pctSalario} /></div>
                </div>
              </div>
            )}
          </div>

          {d && d.total > 0 && (
            <>
              <dl className="mt-9 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Cifra i={0} Icono={FileBarChart} valor={<Cuenta a={d.total} />} texto="vacantes publicadas" nota={d.anterior && !d.enCurso ? cambio(d.total, d.anterior.total, nombreMes(d.anterior.mes, false)) : d.enCurso ? "en lo que va de mes" : undefined} />
                <Cifra i={1} Icono={Building2} valor={<Cuenta a={d.empresas} />} texto="empresas contratando" nota={`${d.pctEmpresa}% de los avisos dice qué empresa es`} />
                <Cifra i={2} Icono={MapPin} valor={<Cuenta a={d.mapa.length} />} texto="provincias con vacantes" nota={d.mapa[0] ? `La primera: ${sinParentesis(d.mapa[0].t)}` : undefined} />
                <Cifra i={3} Icono={Wallet} valor={d.mediana ? pesos(d.mediana) : "—"} texto="sueldo típico al mes" nota={d.p25 && d.p75 ? `La mitad entre ${pesos(d.p25)} y ${pesos(d.p75)}` : "Pocos salarios publicados"} resalta />
              </dl>
              <Pulso dias={d.dias} mesCorto={mesCorto} />
            </>
          )}
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-6 pb-20 pt-10">
        {!d && q.isFetching && <p className="flex items-center justify-center gap-2 py-20 text-muted-foreground"><Loader2 className="size-5 animate-spin" /> Calculando los números del mes…</p>}
        {!d && !q.isFetching && <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">No pudimos cargar los datos ahora mismo. Intenta de nuevo en unos minutos.</p>}
        {d && d.total === 0 && <p className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">Todavía no hay vacantes publicadas este mes.</p>}

        {d && d.total > 0 && (
          <div className="space-y-16">
            {/* 2 · Lentes: la misma información leída para cada público (se abre en círculo al cambiar) */}
            {lecturas.length > 0 && (
              <section aria-labelledby="h-lectura" className="rounded-3xl border border-[#e8c22e]/50 bg-[#fffbea] p-5 sm:p-8 dark:bg-[#2a2507]">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 id="h-lectura" className="flex items-center gap-2 font-display text-xl font-bold tracking-tight md:text-2xl"><Lightbulb className="size-5 text-[#b88a00]" aria-hidden="true" /> Lo que dicen los datos</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Elige cómo quieres leerlo. Los números son los mismos; cambia lo que te sirve de ellos.</p>
                  </div>
                  <div role="tablist" aria-label="Leer el observatorio como" className="flex w-full gap-1 rounded-2xl bg-[#0a2f5c] p-1 sm:w-auto">
                    {LENTES.map((l) => (
                      <button key={l.id} type="button" role="tab" aria-selected={lente === l.id} onClick={() => elegirLente(l.id)} className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-extrabold transition sm:flex-none sm:px-3 sm:text-sm ${lente === l.id ? "bg-[#ffd84d] text-[#0a2f5c]" : "text-white/80 hover:bg-white/10"}`}>
                        <l.Icono className="hidden size-4 min-[420px]:block" aria-hidden="true" /><span className="sm:hidden">{l.corto}</span><span className="hidden sm:inline">{l.t}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <ul key={lente} role="tabpanel" className="mt-5 grid gap-x-8 gap-y-3 md:grid-cols-2">
                  {lecturas.map((h, i) => <li key={h} className="ob-item flex gap-3 text-[15px] leading-relaxed" style={{ ["--d" as string]: `${i * 70}ms` }}><span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-[#ffb020]" />{h}</li>)}
                </ul>
                <div className="mt-5 flex flex-wrap gap-2">
                  {lente === "candidato" && <><Link to="/vacantes" className="inline-flex items-center gap-2 rounded-xl bg-[#0a2f5c] px-4 py-2.5 text-sm font-extrabold text-white transition hover:-translate-y-0.5">Ver vacantes abiertas <ArrowRight className="size-4" aria-hidden="true" /></Link><Link to="/salarios" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0a2f5c] ring-1 ring-[#0a2f5c]/20 hover:bg-[#f3f6fb]">¿Mi oferta paga bien?</Link></>}
                  {lente === "empresa" && <><Link to="/empresas" className="inline-flex items-center gap-2 rounded-xl bg-[#0a2f5c] px-4 py-2.5 text-sm font-extrabold text-white transition hover:-translate-y-0.5">Publicar mi vacante gratis <ArrowRight className="size-4" aria-hidden="true" /></Link><a href="#pro" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0a2f5c] ring-1 ring-[#0a2f5c]/20 hover:bg-[#f3f6fb]">Ver el Observatorio Pro</a></>}
                  {lente === "prensa" && <><button type="button" onClick={() => void copiar(`${lecturas.join("\n")}\n\nFuente: ${cita}`, "Cifras copiadas con su fuente.")} className="inline-flex items-center gap-2 rounded-xl bg-[#0a2f5c] px-4 py-2.5 text-sm font-extrabold text-white transition hover:-translate-y-0.5"><Copy className="size-4" aria-hidden="true" /> Copiar cifras con la fuente</button><a href="#tarjeta" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0a2f5c] ring-1 ring-[#0a2f5c]/20 hover:bg-[#f3f6fb]">Tarjeta del mes</a></>}
                </div>
              </section>
            )}

            {/* 3 · Mapa vivo */}
            {d.mapa.length > 0 && (
              <section aria-labelledby="h-mapa" className="overflow-hidden rounded-3xl bg-[#071d3a] p-5 text-white sm:p-8">
                <div id="h-mapa"><Encabezado claro Icono={MapPin} chip="Mapa del empleo" titulo={`Dónde se contrató en ${mesCorto}`} texto="Cada círculo es una provincia. Mientras más grande, más vacantes. Tócalo y mira qué se busca ahí." /></div>
                <MapaPais mapa={d.mapa} remoto={d.remoto} total={d.total} />
              </section>
            )}

            {/* 4 · Puestos */}
            <section aria-labelledby="h-puestos" className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-start">
              <div className="rounded-3xl border border-border bg-surface p-5 sm:p-7">
                <div id="h-puestos"><Encabezado Icono={Briefcase} chip="Demanda" titulo="Los puestos que más se pidieron" texto="Agrupados por familia de puesto. Toca uno para ver sus vacantes abiertas." /></div>
                <Barras filas={d.puestos} etiqueta={(c) => NOMBRE_PUESTO[c.t] ?? c.t} enlace={(c) => c.t} />
                {d.puestosMas > 0 && <p className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-dashed border-border bg-secondary/40 px-4 py-3 text-sm"><span>Y {d.puestosMas} familias de puesto más, con su sueldo y su provincia.</span><a href="#pro" className="shrink-0 font-extrabold text-primary underline">Informe Pro</a></p>}
              </div>
              <div className="rounded-3xl border border-border bg-surface p-5 sm:p-7">
                <Encabezado Icono={MapPin} chip="Provincias" titulo="Dónde hay más vacantes" />
                <Barras color="ambar" filas={d.provincias.slice(0, 8)} etiqueta={(c) => sinParentesis(c.t)} enlace={(c) => slugProvincia(c.t)} />
              </div>
            </section>

            {/* 5 · Sueldos: ¿alcanza? */}
            <section aria-labelledby="h-alcanza">
              <div id="h-alcanza"><Encabezado Icono={Wallet} chip="Sueldos" titulo="¿Alcanza lo que se ofrece?" texto="Los sueldos que las empresas sí publicaron, puestos al lado de dos referencias oficiales: el salario mínimo de una empresa grande y lo que cuesta la canasta familiar." /></div>
              {d.alcance ? <ReglaSueldos d={d} /> : <p className="rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">Todavía hay pocos salarios publicados este mes para compararlos con la canasta familiar.</p>}
              {(d.escalera.length >= 2 || d.ingles) && (
                <div className="mt-6 grid gap-6 md:grid-cols-2">
                  <Escalera escalones={d.escalera} />
                  {d.ingles && <PrimaIngles ingles={d.ingles} />}
                </div>
              )}

              <h3 className="mt-10 flex items-center gap-2 text-lg font-extrabold"><BarChart3 className="size-5 text-primary" aria-hidden="true" /> Vacantes y sueldos por área</h3>
              <p className="mt-1 text-sm text-muted-foreground">El sueldo típico es la mediana de los salarios publicados (la mitad paga más, la mitad menos). Solo se calcula con 5 salarios o más.</p>
              <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
                <table className="w-full min-w-[34rem] text-sm">
                  <thead className="bg-secondary/60 text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <tr><th className="px-4 py-3">Área</th><th className="px-4 py-3 text-right">Vacantes</th><th className="px-4 py-3 text-right">Dicen el salario</th><th className="px-4 py-3 text-right">Sueldo típico</th><th className="px-4 py-3 text-right">La mitad entre</th></tr>
                  </thead>
                  <tbody>
                    {d.areas.map((a) => (
                      <tr key={a.area} className="border-t border-border transition-colors hover:bg-secondary/40">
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

            {/* 6 · Lo que piden: saber hacer, saber ser y condiciones */}
            {(d.saberHacer.length > 0 || d.saberSer.length > 0) && (
              <section aria-labelledby="h-piden">
                <div id="h-piden"><Encabezado Icono={Brain} chip="Psicología del aviso" titulo="Lo que de verdad piden las empresas" texto="Leímos el texto y los requisitos de cada aviso. Un puesto no se gana solo con lo que sabes hacer: mira cuánto pesan las habilidades humanas." /></div>
                <div className="grid gap-6 lg:grid-cols-3">
                  <Columna Icono={Wrench} titulo="Saber hacer" nota="Conocimientos y herramientas" filas={d.saberHacer} color="azul" />
                  <Columna Icono={HeartHandshake} titulo="Saber ser" nota="Habilidades humanas" filas={d.saberSer} color="ambar" />
                  <Columna Icono={Check} titulo="Condiciones" nota="Formación y disponibilidad" filas={d.condiciones} color="verde" />
                </div>
                <p className="mt-3 text-xs text-muted-foreground">Porcentaje de avisos del mes que lo menciona. Un aviso puede pedir varias cosas. <Link to="/insignias" className="font-semibold text-primary underline">Demuestra tus habilidades con una insignia</Link>.</p>
              </section>
            )}

            {/* 7 · La balanza: piden frente a ofrecen */}
            {d.aviso.piden > 0 && (
              <section aria-labelledby="h-balanza" className="rounded-3xl border border-border bg-surface p-5 sm:p-8">
                <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
                  <div>
                    <div id="h-balanza"><Encabezado Icono={Scale} chip="La balanza del aviso" titulo="Piden mucho más de lo que cuentan" texto={`${d.aviso.piden}% de los avisos dice lo que pide. Solo ${d.aviso.ofrecen}% dice algo de lo que ofrece además del sueldo, y ${d.aviso.sueldo}% dice el sueldo. Un aviso que solo exige atrae menos y peor.`} /></div>
                    {d.beneficios.length > 0 && (
                      <>
                        <p className="text-sm font-extrabold">Cuando sí ofrecen, esto es lo que mencionan:</p>
                        <ul className="mt-3 flex flex-wrap gap-2">
                          {d.beneficios.map((b) => <li key={b.t} className="rounded-full bg-[#fff6cc] px-3 py-1.5 text-xs font-bold text-[#5c4500] dark:bg-[#3a3206] dark:text-[#ffe680]">{b.t} · {b.pct < 1 ? "<1" : Math.round(b.pct)}%</li>)}
                        </ul>
                      </>
                    )}
                    {d.aviso.nExcluyen >= 3 && <p className="mt-5 rounded-2xl bg-[#fff1ec] p-4 text-sm leading-relaxed text-[#7a2a0b] dark:bg-[#3a1a0e] dark:text-[#ffc3ab]"><strong>{num(d.aviso.nExcluyen)} avisos ({d.aviso.excluyen}%)</strong> incluyen frases que dejan gente fuera por edad, sexo o apariencia. El Código de Trabajo no lo permite. <Link to="/herramientas/generador-flyers" className="font-extrabold underline">Revisa el lenguaje de tu aviso gratis</Link>.</p>}
                  </div>
                  <Balanza piden={d.aviso.piden} ofrecen={d.aviso.ofrecen} />
                </div>
              </section>
            )}

            {/* 8 · Cómo es el trabajo */}
            <section aria-labelledby="h-como">
              <div id="h-como"><Encabezado Icono={Users} chip="Cómo es el trabajo" titulo="Modalidad, experiencia y jornada" /></div>
              <div className="grid gap-6 md:grid-cols-3">
                <Reparto titulo="Modalidad" filas={d.modalidad} renombrar={{ Remoto: "Desde casa" }} />
                <Reparto titulo="Experiencia que piden" filas={d.experiencia} />
                <Reparto titulo="Jornada" filas={d.jornada} />
              </div>
            </section>

            {/* 9 · Observatorio Pro: se ve la forma, no los datos */}
            <section id="pro" aria-labelledby="h-pro" className="ob-luz scroll-mt-28 rounded-[2rem] bg-[#0a2f5c] p-5 text-white sm:p-10">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <p className="inline-flex items-center gap-1.5 rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#0a2f5c]"><Sparkles className="size-3.5" aria-hidden="true" /> Observatorio Pro · muy pronto</p>
                  <h2 id="h-pro" className="mt-3 font-display text-2xl font-bold tracking-tight md:text-3xl">Lo de arriba es para todo el país. Esto es para decidir en tu empresa.</h2>
                  <p className="mt-3 text-white/80">Todo lo que acabas de ver seguirá gratis. El Observatorio Pro baja al detalle que necesita quien contrata, paga o asesora: por puesto, por provincia y mes a mes.</p>
                </div>
                <Link to="/contacto" search={{ tipo: "empresa" }} className="inline-flex items-center gap-2 rounded-xl bg-[#ffd84d] px-5 py-3 font-extrabold text-[#0a2f5c] transition hover:-translate-y-0.5">Quiero acceso anticipado <ArrowRight className="size-4" aria-hidden="true" /></Link>
              </div>
              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Candado Icono={Grid3x3} forma="matriz" titulo="Sueldo por puesto y provincia" texto="La tabla cruzada completa: cuánto se publica por cada puesto en cada provincia y nivel de experiencia." />
                <Candado Icono={Gauge} forma="medidor" titulo="Tu oferta frente al mercado" texto="Escribe el puesto y lo que pagas: mira si quedas abajo, en el centro o arriba de lo que se publica." />
                <Candado Icono={Users} forma="barras" compacto titulo="Dónde falta y dónde sobra talento" texto="Interés real de candidatos por área y provincia frente a la cantidad de vacantes." />
                <Candado Icono={TrendingUp} forma="lineas" compacto titulo="Tendencia mes a mes" texto="Cómo se mueven los sueldos, la demanda y la transparencia de tu sector." />
                <Candado Icono={FileSpreadsheet} forma="documento" compacto titulo="Descarga en Excel y PDF" texto="Los datos listos para tu presupuesto de personal, tu junta o tu propuesta a un cliente." />
                <Candado Icono={FileBarChart} forma="documento" compacto titulo="Informe a la medida" texto="Bandas salariales de tus puestos, revisadas por una especialista en gestión humana." />
              </div>
              <p className="mt-4 text-xs text-white/55">Los recuadros son dibujos de ejemplo: no contienen datos reales. Déjanos tu contacto y te avisamos cuando abra.</p>
            </section>

            {/* 10 · Tarjeta del mes */}
            <section id="tarjeta" aria-labelledby="h-tarjeta" className="scroll-mt-28 grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:items-center">
              <div>
                <div id="h-tarjeta"><Encabezado Icono={Share2} chip="Para compartir" titulo="La tarjeta del mes" texto="Las cifras principales en una imagen lista para LinkedIn, WhatsApp o tu presentación. Se genera sola con los datos del mes." /></div>
                <div className="flex flex-wrap gap-2">
                  <a href={`/og/observatorio/${mes}.png`} download={`observatorio-laboral-${mes}.png`} className="inline-flex items-center gap-2 rounded-xl bg-[#0a2f5c] px-4 py-2.5 text-sm font-extrabold text-white transition hover:-translate-y-0.5"><Download className="size-4" aria-hidden="true" /> Descargar imagen</a>
                  <a href={`/og/observatorio/${mes}-ig.png`} download={`observatorio-laboral-${mes}-vertical.png`} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#0a2f5c] ring-1 ring-[#0a2f5c]/20 hover:bg-[#f3f6fb]"><Download className="size-4" aria-hidden="true" /> Versión vertical</a>
                  <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-[#0a66c2] px-4 py-2.5 text-sm font-extrabold text-white transition hover:-translate-y-0.5">LinkedIn</a>
                  <a href={`https://wa.me/?text=${encodeURIComponent(`${frase} ${url}`)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-[#128c4b] px-4 py-2.5 text-sm font-extrabold text-white transition hover:-translate-y-0.5">WhatsApp</a>
                </div>
              </div>
              <Visto><img src={`/og/observatorio/${mes}.png`} alt={`Tarjeta del Observatorio Laboral de ${nombreMes(mes)}: ${num(d.total)} vacantes, ${d.pctSalario}% dice el sueldo`} width={1200} height={630} loading="lazy" decoding="async" className="w-full rounded-3xl border border-border shadow-xl" /></Visto>
            </section>

            {/* 11 · Método y cita */}
            <section aria-labelledby="h-metodo" className="grid gap-6 border-t border-border pt-10 text-sm text-muted-foreground md:grid-cols-2">
              <div>
                <h2 id="h-metodo" className="flex items-center gap-2 text-base font-extrabold text-foreground"><CalendarRange className="size-4" aria-hidden="true" /> Cómo se calcula</h2>
                <p className="mt-2">Contamos las vacantes publicadas en Enlace Laboral entre el 1 y el último día de {nombreMes(mes)} (hora de RD), estén abiertas o ya cerradas. El salario se toma de la ficha o, si la empresa lo escribió en el aviso, del texto. Un rango cuenta por su punto medio y una vacante repetida cuenta una vez para los sueldos.</p>
                <p className="mt-2">Lo que piden y lo que ofrecen sale de leer la descripción y los requisitos de cada aviso con reglas fijas, sin inteligencia artificial. No es una encuesta: refleja lo que las empresas publican. Por eso decimos cuántas vacantes hay detrás de cada cifra y no calculamos sueldos con muestras pequeñas.</p>
              </div>
              <div>
                <h2 className="text-base font-extrabold text-foreground">Cómo citar</h2>
                <p className="mt-2 rounded-xl border border-border bg-surface p-3 font-mono text-xs text-foreground/80">{cita}</p>
                <button type="button" onClick={() => void copiar(cita, "Cita copiada.")} className="mt-2 inline-flex items-center gap-1.5 text-xs font-extrabold text-primary"><Copy className="size-3.5" aria-hidden="true" /> Copiar cita</button>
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

function Cifra({ Icono, valor, texto, nota, resalta = false, i }: { Icono: typeof Eye; valor: React.ReactNode; texto: string; nota?: string; resalta?: boolean; i: number }) {
  return (
    <div className={`ob-sube rounded-2xl p-4 ring-1 sm:p-5 ${resalta ? "bg-[#ffd84d] text-[#0a2f5c] ring-[#ffd84d]" : "bg-white/[0.07] ring-white/15"}`} style={{ ["--d" as string]: `${450 + i * 90}ms` }}>
      <Icono className={`size-5 ${resalta ? "" : "text-[#ffd84d]"}`} aria-hidden="true" />
      <dd className="mt-2 font-display text-2xl font-bold tabular-nums sm:text-3xl md:text-4xl">{valor}</dd>
      <dt className="mt-0.5 text-sm font-bold">{texto}</dt>
      {nota && <p className={`mt-1 text-xs ${resalta ? "text-[#0a2f5c]/80" : "text-white/65"}`}>{nota}</p>}
    </div>
  );
}

function Columna({ Icono, titulo, nota, filas, color }: { Icono: typeof Eye; titulo: string; nota: string; filas: Observatorio["saberHacer"]; color: "azul" | "ambar" | "verde" }) {
  if (!filas.length) return null;
  const max = Math.max(1, ...filas.map((f) => f.pct));
  const tono = color === "ambar" ? "from-[#ffb020] to-[#ffd84d]" : color === "verde" ? "from-[#0f7a45] to-[#3ecf8e]" : "from-[#1d6ff2] to-[#4b9bff]";
  return (
    <Visto className="rounded-3xl border border-border bg-surface p-5 sm:p-6">
      <h3 className="flex items-center gap-2 font-extrabold"><Icono className="size-4 text-primary" aria-hidden="true" /> {titulo}</h3>
      <p className="text-xs text-muted-foreground">{nota}</p>
      <ol className="mt-4 space-y-2.5">
        {filas.map((f, i) => (
          <li key={f.t}>
            <div className="flex items-baseline justify-between gap-3 text-sm"><span className="font-semibold">{f.t}</span><span className="shrink-0 tabular-nums text-muted-foreground">{f.pct < 1 ? "<1" : Math.round(f.pct)}%</span></div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary"><div className={`ob-llena h-full rounded-full bg-gradient-to-r ${tono}`} style={{ width: `${(f.pct / max) * 100}%`, ["--d" as string]: `${i * 60}ms` }} /></div>
          </li>
        ))}
      </ol>
    </Visto>
  );
}
