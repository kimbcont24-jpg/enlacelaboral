import { Link } from "@tanstack/react-router";
import { ArrowRight, BellRing, Check, CheckCircle2, ChevronRight, Copy, ExternalLink, Loader2, MessageCircle } from "lucide-react";
import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { CASOS, type Caso, type CasoId } from "@/components/para-todos/casos";
import { U } from "@/components/para-todos/foto";
import { AlertaForm } from "@/components/site/AlertaForm";
import { provincias } from "@/lib/data";
import { nombreCorto } from "@/lib/empleos";
import { contarCaso, type CuentaCaso, type FilaCaso, type ResumenParaTodos } from "@/lib/para-todos";
import { SITIO, useVacantesSi } from "@/lib/vacantes";

type Css = CSSProperties & Record<`--${string}`, string | number>;
const miles = (n: number) => n.toLocaleString("es-DO");
const compartir = (c: Caso) => `https://wa.me/?text=${encodeURIComponent(`${c.titulo}: qué vacantes hay hoy, qué decir y quién ayuda gratis. Míralo en Enlace Laboral: ${SITIO}/empleo-para-todos#${c.id}`)}`;

/**
 * «Tu caso»: eliges el que más se parece a ti y ves, en orden, qué vacantes hay hoy, qué hacer, qué decir, qué te toca por ley
 * y quién te ayuda. Los números y las primeras vacantes vienen con la página; la lista completa se pide solo al elegir provincia.
 */
export function TuCaso({ caso, elegir, resumen, sinResumen }: { caso: CasoId; elegir: (id: CasoId) => void; resumen: ResumenParaTodos | null; /** Los números no llegaron por ningún lado: se sacan de la lista completa. */ sinResumen: boolean }) {
  const [provincia, setProvincia] = useState("");
  const { jobs, completa } = useVacantesSi(!!provincia || sinResumen);
  const cuentas = useMemo(() => (completa ? Object.fromEntries(CASOS.map((c) => [c.id, contarCaso(jobs, c.id, provincia)])) : provincia ? null : (resumen?.casos ?? null)) as Record<CasoId, CuentaCaso> | null, [completa, jobs, provincia, resumen]);
  const total = completa ? jobs.length : (resumen?.total ?? 0);
  const enTodoElPais = useMemo(() => (completa && provincia ? contarCaso(jobs, caso).n : 0), [completa, jobs, provincia, caso]);
  const lista = useRef<HTMLDivElement>(null);

  const teclas = (e: KeyboardEvent) => {
    const i = CASOS.findIndex((c) => c.id === caso);
    const a = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: CASOS.length - 1 }[e.key];
    if (a === undefined) return;
    e.preventDefault();
    const id = CASOS[(a + CASOS.length) % CASOS.length]!.id;
    elegir(id);
    lista.current?.querySelector<HTMLButtonElement>(`#tab-${id}`)?.focus();
  };

  return (
    <section id="tu-caso" aria-labelledby="t-tu-caso" className="scroll-mt-28">
      <div className="fx-reveal mx-auto max-w-2xl text-center">
        <h2 id="t-tu-caso" className="font-display text-[2rem] font-extrabold leading-tight md:text-[2.7rem]">Elige lo que más se parece a ti</h2>
        <p className="mt-2 text-lg text-muted-foreground">Te decimos qué vacantes te sirven, qué hacer, qué decir y quién te ayuda.</p>
      </div>

      {/* Los enlaces de siempre (#discapacidad, #buscador…) llegan aquí y abren su caso. */}
      <div className="relative">{[...CASOS.map((c) => c.id), "buscador", "apoyo"].map((x) => <span key={x} id={x} className="absolute -top-2 scroll-mt-28" />)}</div>
      <div ref={lista} role="tablist" aria-label="Elige tu caso" onKeyDown={teclas} className="mt-8 flex flex-wrap justify-center gap-2">
        {CASOS.map((c) => (
          <button key={c.id} id={`tab-${c.id}`} type="button" role="tab" aria-selected={caso === c.id} aria-controls={`caso-${c.id}`} tabIndex={caso === c.id ? 0 : -1} onClick={() => elegir(c.id)}
            className="ept-tab inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-border bg-surface px-4 text-[0.95rem] font-bold hover:border-[var(--c)] sm:px-5" style={{ "--c": c.color } as Css}>
            <c.I className="size-[1.1rem]" style={caso === c.id ? undefined : { color: c.color }} aria-hidden="true" /> {c.corto}
          </button>
        ))}
      </div>

      <noscript dangerouslySetInnerHTML={{ __html: "<style>.ept-panel[data-oculto]{display:block}</style>" }} />
      {CASOS.map((c) => (
        <Panel key={c.id} c={c} activo={caso === c.id} cuenta={cuentas?.[c.id] ?? null} total={total} enTodoElPais={caso === c.id ? enTodoElPais : 0} provincia={provincia} setProvincia={setProvincia} fallo={sinResumen && !completa} />
      ))}
    </section>
  );
}

function Panel({ c, activo, cuenta, total, enTodoElPais, provincia, setProvincia, fallo }: { c: Caso; activo: boolean; cuenta: CuentaCaso | null; total: number; enTodoElPais: number; provincia: string; setProvincia: (p: string) => void; fallo: boolean }) {
  const [alerta, setAlerta] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const n = cuenta?.n ?? 0;
  const copiar = async () => {
    try { await navigator.clipboard.writeText(c.decir.texto); setCopiado(true); window.setTimeout(() => setCopiado(false), 2500); toast.success("Copiado. Cambia lo que está entre corchetes."); }
    catch { toast.error("No se pudo copiar. Mantén presionado el texto y cópialo."); }
  };

  return (
    <div role="tabpanel" id={`caso-${c.id}`} aria-labelledby={`tab-${c.id}`} data-oculto={activo ? undefined : ""} className="ept-panel mt-12" style={{ "--c": c.color } as Css}>
      <div className="grid gap-10 lg:grid-cols-[19rem_1fr] lg:gap-14">
        {/* En el celular la foto es pequeña: lo primero que se tiene que ver son las vacantes */}
        <div className="flex items-center gap-4 lg:sticky lg:top-28 lg:block lg:self-start">
          <div className="relative w-[7rem] shrink-0 lg:mx-auto lg:w-auto lg:max-w-[19rem]">
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 top-5 rounded-[1.1rem] bg-[var(--c)] lg:top-12 lg:rounded-[2rem]" />
            <img src={U(c.foto, 560, 640, c.recorte?.[1])} alt="" loading="lazy" width={560} height={640} className="relative mx-auto h-[7rem] w-[84%] rounded-[.8rem] object-cover lg:h-[20rem] lg:rounded-[1.5rem] lg:shadow-[0_24px_40px_-24px_rgb(7_26_61/.6)]" />
            {!!cuenta && n > 0 && <span className="bt-chip absolute -right-2 bottom-8 hidden rounded-xl bg-white px-3 py-2 text-sm font-extrabold text-[#071a3d] shadow-xl lg:block" style={{ "--k": 0 } as Css}><span className="mr-1.5 inline-block size-3 rounded-sm bg-[var(--c)] align-middle" />{miles(n)} {n === 1 ? "vacante" : "vacantes"} hoy</span>}
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-[1.45rem] font-extrabold leading-tight lg:mt-7 lg:text-[1.7rem]">{c.titulo}</h3>
            <p className="mt-1.5 text-[0.95rem] text-muted-foreground lg:text-base">{c.para}</p>
            <a href={compartir(c)} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#0f7a43] hover:underline lg:mt-3"><MessageCircle className="size-4" aria-hidden="true" /> Enviárselo a alguien</a>
          </div>
        </div>

        <div className="min-w-0 space-y-10">
          <Bloque t="Vacantes que te sirven hoy" al={
            <label className="flex items-center gap-2 text-sm font-semibold"><span className="shrink-0 text-muted-foreground">Provincia</span>
              <select value={provincia} onChange={(e) => setProvincia(e.target.value)} className="h-11 min-w-0 rounded-xl border-2 border-input bg-surface px-3 text-sm font-semibold outline-none focus:border-[var(--c)]">
                <option value="">Todo el país</option>
                {provincias.slice(1).map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </label>}>
            <p className="text-[0.95rem] text-muted-foreground">{c.regla}</p>
            <div aria-live="polite">
              {!cuenta ? (
                fallo ? <p className="mt-4 rounded-2xl bg-secondary/60 p-4">No pudimos cargar las vacantes. <Link to="/vacantes" search={{ incl: c.id } as never} className="font-bold text-primary underline">Ábrelas aquí</Link>.</p>
                  : <p className="mt-5 inline-flex items-center gap-2 font-semibold"><Loader2 className="size-5 animate-spin text-[var(--c)]" aria-hidden="true" /> Buscando{provincia ? ` en ${nombreCorto(provincia)}` : ""}…</p>
              ) : n > 0 ? (
                <>
                  <ul className="mt-4 grid gap-x-8 lg:grid-cols-2">{cuenta.filas.map((j) => <Fila key={j.id} j={j} />)}</ul>
                  <Link to="/vacantes" search={{ incl: c.id, provincia: provincia || undefined } as never} className="fx-btn mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[var(--c)] px-5 py-2.5 font-bold text-white">{n === 1 ? "Ver la vacante" : `Ver las ${miles(n)}`}{provincia ? ` en ${nombreCorto(provincia)}` : ""} <ArrowRight className="size-4" aria-hidden="true" /></Link>
                </>
              ) : enTodoElPais > 0 ? (
                <div className="mt-4 rounded-2xl bg-secondary/60 p-5">
                  <p>Hoy no hay ninguna en {nombreCorto(provincia)}. En todo el país hay {miles(enTodoElPais)}.</p>
                  <button type="button" onClick={() => setProvincia("")} className="fx-btn mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--c)] px-5 py-2 font-bold text-white">Ver en todo el país</button>
                </div>
              ) : (
                <div className="mt-4 rounded-2xl bg-secondary/60 p-5">
                  <p><b>Hoy no hay ninguna{c.soloMarcadas ? ` marcada ${c.soloMarcadas.como}` : " para este caso"}.</b> Eso no te deja fuera: puedes aplicar a {total ? `cualquiera de las ${miles(total)} abiertas` : "cualquiera de las abiertas"}.{c.soloMarcadas ? ` ${c.soloMarcadas.pero}` : ""}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link to="/vacantes" className="fx-btn inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--c)] px-5 py-2 font-bold text-white">Ver todas las vacantes <ArrowRight className="size-4" aria-hidden="true" /></Link>
                    <Link to="/vacantes" search={{ modalidad: "Remoto" } as never} className="inline-flex min-h-11 items-center rounded-xl bg-surface px-5 py-2 font-bold ring-2 ring-border hover:ring-[var(--c)]">Solo desde casa</Link>
                  </div>
                </div>
              )}
            </div>
            <button type="button" aria-expanded={alerta} onClick={() => setAlerta((v) => !v)} className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--c)] hover:underline"><BellRing className="size-4" aria-hidden="true" /> Avísame por correo cuando entren nuevas</button>
            {alerta && <div className="vista-entra mt-1"><AlertaForm key={provincia} compacta provinciaInicial={provincia} /></div>}
          </Bloque>

          <Bloque t="Qué hacer">
            <ol className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
              {c.plan.map((p, i) => (
                <li key={p.t} className="flex gap-3.5">
                  <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--c)] font-extrabold text-white">{i + 1}</span>
                  <div className="min-w-0">
                    <p className="font-extrabold leading-snug">{p.t}</p>
                    <p className="mt-0.5 text-[0.95rem] leading-relaxed text-muted-foreground">{p.d}</p>
                    {p.link && <Link to={p.link.to} className="mt-1 inline-flex min-h-9 items-center gap-1 text-[0.95rem] font-bold text-[var(--c)] hover:underline">{p.link.t} <ArrowRight className="size-4" aria-hidden="true" /></Link>}
                  </div>
                </li>
              ))}
            </ol>
          </Bloque>

          <Bloque t="Qué decir">
            <figure className="ept-globo max-w-2xl px-5 py-4">
              <figcaption className="text-sm font-extrabold text-[var(--c)]">{c.decir.cuando}</figcaption>
              <blockquote className="mt-1 text-[1.05rem] leading-relaxed">{c.decir.texto.split(/(\[[^\]]+\])/).map((x, i) => (x.startsWith("[") ? <span key={i} className="ept-llena">{x.slice(1, -1)}</span> : x))}</blockquote>
            </figure>
            <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
              <button type="button" onClick={() => void copiar()} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-bold text-foreground ring-2 ring-border hover:ring-[var(--c)]">{copiado ? <Check className="size-4 text-[#0f7a43]" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />} {copiado ? "Copiado" : "Copiar mensaje"}</button>
              Lo subrayado lo cambias por lo tuyo.
            </p>
          </Bloque>

          <div className="grid gap-10 md:grid-cols-2">
            <Bloque t="Qué te toca por ley">
              <ul className="space-y-3">{c.derechos.map((d) => <li key={d} className="flex gap-2.5 text-[0.95rem] leading-relaxed"><CheckCircle2 className="mt-1 size-[1.1rem] shrink-0 text-[var(--c)]" aria-hidden="true" /> {d}</li>)}</ul>
            </Bloque>
            <Bloque t="Quién te ayuda gratis">
              <ul className="space-y-3">{c.ayuda.map((r) => (
                <li key={r.n} className="text-[0.95rem] leading-relaxed">
                  {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-extrabold text-[var(--c)] hover:underline">{r.n} <ExternalLink className="size-3.5" aria-hidden="true" /></a> : <b className="font-extrabold">{r.n}</b>}
                  <span className="block text-muted-foreground">{r.d}</span>
                </li>
              ))}</ul>
            </Bloque>
          </div>
        </div>
      </div>
    </div>
  );
}

function Bloque({ t, al, children }: { t: string; al?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h4 className="flex items-center gap-2.5 font-display text-[1.3rem] font-extrabold"><span aria-hidden="true" className="h-6 w-1.5 rounded-full bg-[var(--c)]" />{t}</h4>
        {al}
      </div>
      {children}
    </section>
  );
}

function Fila({ j }: { j: FilaCaso }) {
  return (
    <li className="border-b border-border">
      <Link to="/vacantes/$id" params={{ id: j.id }} className="group flex min-h-[4.25rem] items-center gap-3 py-3">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-bold leading-snug group-hover:underline">{j.titulo}</span>
          <span className="block truncate text-sm text-muted-foreground">{j.por && <b className="font-bold text-[var(--c)]">{j.por} · </b>}{[j.empresa, nombreCorto(j.provincia), j.salario].filter(Boolean).join(" · ")}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-[var(--c)] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    </li>
  );
}
