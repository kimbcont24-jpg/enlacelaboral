import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Check, Clock3, Loader2, MessageCircle, Pencil, Vote, Wallet } from "lucide-react";

import { MOTIVOS, cargarEncuestas, pct, pesos, responderEncuesta, responderSalario, sugerirEmpresas, type Encuesta, type ResultadoEncuesta } from "@/lib/encuestas";
import { areas } from "@/lib/data";

/**
 * «Pregunta de la semana»: encuestas de 10 segundos para candidatos.
 *
 * Lo psicológico detrás:
 * - Una sola pregunta a la vez y fácil de contestar: pedir poco hace que la gente participe.
 * - La recompensa es inmediata: al responder ve qué contestaron los demás («¿pensamos igual?»).
 * - Los resultados se esconden hasta responder, para no influir en la respuesta.
 * - Anónima de verdad: no pide nombre ni correo, y en las de empresa se piden solo nombres de empresas.
 */

export function PreguntaSemana({ variante = "portada", className = "", slug, onRespondida }: { variante?: "portada" | "pagina" | "aplicar"; className?: string; slug?: string; onRespondida?: () => void }) {
  const [lista, setLista] = useState<Encuesta[] | null>(null);
  const [actual, setActual] = useState(0);
  const [habiaSin, setHabiaSin] = useState(false);

  useEffect(() => {
    let vivo = true;
    void cargarEncuestas().then((l) => {
      if (!vivo) return;
      setLista(l);
      const sin = l.findIndex((e) => !e.mia);
      setActual(sin >= 0 ? sin : 0);
      setHabiaSin(sin >= 0);
    });
    return () => { vivo = false; };
  }, []);

  const actualizar = (id: string, cambio: Partial<Encuesta>) => setLista((l) => l?.map((e) => (e.id === id ? { ...e, ...cambio } : e)) ?? l);

  if (lista === null) return variante === "pagina" ? <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando preguntas…</p> : null;
  if (!lista.length) return variante === "pagina" ? <p className="text-muted-foreground">No hay preguntas abiertas ahora mismo. Vuelve pronto.</p> : null;

  // Una sola pregunta (ej. en la página del ranking).
  if (slug) {
    const e = lista.find((x) => x.slug === slug);
    if (!e) return null;
    return <div className={className}><TarjetaPregunta e={e} n={1} total={1} compacta nota="Anónima · 10 segundos" onCambio={(c) => { actualizar(e.id, c); if (c.mia) onRespondida?.(); }} /></div>;
  }

  if (variante === "pagina") {
    return (
      <div className={`grid gap-5 ${className}`}>
        {lista.map((e, i) => <TarjetaPregunta key={e.id} e={e} n={i + 1} total={lista.length} onCambio={(c) => actualizar(e.id, c)} />)}
      </div>
    );
  }

  // Después de aplicar: solo si queda alguna sin responder, y sin botones extra (la ventana ya trae bastante).
  if (variante === "aplicar") {
    if (!habiaSin) return null;
    const e = lista[actual];
    return <div className={`text-left ${className}`}><TarjetaPregunta e={e} n={actual + 1} total={lista.length} compacta onCambio={(c) => actualizar(e.id, c)} /></div>;
  }

  const e = lista[actual];
  const siguiente = lista.findIndex((x, i) => i !== actual && !x.mia);
  return (
    <section aria-labelledby="t-pregunta" className={`px-4 sm:px-6 ${className}`}>
      <div className="mx-auto max-w-3xl">
        <TarjetaPregunta e={e} n={actual + 1} total={lista.length} onCambio={(c) => actualizar(e.id, c)}
          pie={e.mia ? (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {siguiente >= 0 && <button type="button" onClick={() => setActual(siguiente)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white shadow-md transition hover:bg-[#0f4aa8]">Siguiente pregunta <ArrowRight className="size-4" aria-hidden="true" /></button>}
              <Link to="/encuestas" className="inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-primary ring-1 ring-[#bcd3f7] transition hover:ring-primary">Ver todas las preguntas</Link>
            </div>
          ) : null}
        />
      </div>
    </section>
  );
}

function TarjetaPregunta({ e, n, total, onCambio, pie, compacta, nota }: { e: Encuesta; n: number; total: number; onCambio: (c: Partial<Encuesta>) => void; pie?: React.ReactNode; compacta?: boolean; nota?: string }) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [cambiar, setCambiar] = useState(false);
  const respondida = Boolean(e.mia) && !cambiar;

  const responder = async (texto: string, salario?: { puesto: string; monto: number }) => {
    if (guardando) return;
    setGuardando(true); setError("");
    const r = salario ? await responderSalario(e.id, texto, salario.puesto, salario.monto) : await responderEncuesta(e.id, texto);
    setGuardando(false);
    if (!r.ok) return void setError(MOTIVOS[r.motivo] ?? MOTIVOS.conexion);
    setCambiar(false);
    onCambio({ mia: r.mia, mia_estado: r.estado, mia_monto: r.mia_monto ?? null, resultado: r.resultado });
  };

  const compartir = `https://wa.me/?text=${encodeURIComponent(`${e.pregunta} Responde en 10 segundos y mira qué dicen los demás: https://enlacelaboralrd.com/encuestas`)}`;

  return (
    <article className={`relative bg-white ring-1 ring-[#d6e4fa] ${compacta ? "rounded-2xl p-4" : "rounded-[1.75rem] p-6 shadow-[0_24px_50px_-30px_rgba(10,47,92,.55)] sm:p-8"}`}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"><span className="absolute -right-10 -top-10 size-40 rounded-full bg-[#ffe14d]/35 blur-2xl" /></span>
      <div className="relative flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ffe14d] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#0a2f5c]"><Vote className="size-3.5" aria-hidden="true" /> Pregunta de la semana</span>
        <span className="text-xs font-semibold text-muted-foreground">{compacta ? (nota ?? "Mientras esperas · anónima") : `${n} de ${total} · anónima · 10 segundos`}</span>
      </div>
      <h2 id={n === 1 ? "t-pregunta" : undefined} className={`relative mt-3 font-display font-extrabold leading-tight text-[#0a2f5c] ${compacta ? "text-lg" : "text-xl sm:text-2xl"}`}>{e.pregunta}</h2>
      {e.ayuda && !respondida && <p className="relative mt-1.5 text-sm text-muted-foreground">{e.ayuda}</p>}

      <div className="relative mt-5">
        {respondida && e.resultado ? (
          e.tipo === "salario" ? <ResultadoSalario r={e.resultado} area={e.mia} monto={e.mia_monto ?? null} /> :
          <Resultados r={e.resultado} mia={e.mia} pendiente={e.mia_estado === "pendiente"} tipo={e.tipo} />
        ) : e.tipo === "salario" ? (
          <CampoSalario area={cambiar ? (e.mia ?? "") : ""} montoInicial={cambiar ? (e.mia_monto ?? 0) : 0} guardando={guardando} onEnviar={(a, p, m) => void responder(a, { puesto: p, monto: m })} />
        ) : e.tipo === "opciones" ? (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {e.opciones.map((o) => (
              <button key={o} type="button" disabled={guardando} onClick={() => void responder(o)}
                className={`flex min-h-12 items-center gap-3 rounded-2xl border-2 px-4 py-2.5 text-left text-[15px] font-semibold transition hover:-translate-y-0.5 hover:border-primary hover:bg-[#f2f7ff] disabled:opacity-60 ${o === e.mia ? "border-primary bg-[#f2f7ff]" : "border-[#dbe6f7] bg-white"}`}>
                <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-full border-2 border-[#9db9e6]">{o === e.mia && <span className="size-2.5 rounded-full bg-primary" />}</span>
                {o}
              </button>
            ))}
          </div>
        ) : (
          <CampoEmpresa inicial={cambiar ? (e.mia ?? "") : ""} guardando={guardando} onEnviar={(t) => void responder(t)} />
        )}
        {error && <p role="alert" className="mt-3 text-sm font-semibold text-[#b42318]">{error}</p>}
      </div>

      {respondida && (
        <div className="relative mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <button type="button" onClick={() => setCambiar(true)} className="inline-flex items-center gap-1.5 font-bold text-primary hover:underline"><Pencil className="size-3.5" aria-hidden="true" /> Cambiar mi respuesta</button>
          <a href={compartir} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-bold text-[#0f7a43] hover:underline"><MessageCircle className="size-3.5" aria-hidden="true" /> Pregúntale a un amigo</a>
        </div>
      )}
      {pie}
    </article>
  );
}

function CampoEmpresa({ inicial, guardando, onEnviar }: { inicial: string; guardando: boolean; onEnviar: (t: string) => void }) {
  const [texto, setTexto] = useState(inicial);
  const [sug, setSug] = useState<string[]>([]);
  const [abierto, setAbierto] = useState(false);
  const pedido = useRef(0);

  useEffect(() => {
    const q = texto.trim();
    if (q.length < 2) { setSug([]); return; }
    const id = ++pedido.current;
    const t = setTimeout(() => { void sugerirEmpresas(q).then((s) => { if (id === pedido.current) setSug(s); }); }, 250);
    return () => clearTimeout(t);
  }, [texto]);

  const exacta = useMemo(() => sug.some((s) => s.toLowerCase() === texto.trim().toLowerCase()), [sug, texto]);

  return (
    <form onSubmit={(ev) => { ev.preventDefault(); if (texto.trim().length >= 2) onEnviar(texto); }} className="flex flex-col gap-2.5 sm:flex-row">
      <div className="relative flex-1">
        <Building2 aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-[#7f9cc9]" />
        <input value={texto} onChange={(ev) => { setTexto(ev.target.value); setAbierto(true); }} onFocus={() => setAbierto(true)} onBlur={() => setTimeout(() => setAbierto(false), 150)}
          maxLength={80} autoComplete="off" placeholder="Nombre de la empresa" aria-label="Nombre de la empresa"
          className="h-12 w-full rounded-2xl border-2 border-[#dbe6f7] bg-white pl-11 pr-4 text-[15px] font-semibold outline-none transition focus:border-primary" />
        {abierto && sug.length > 0 && !exacta && (
          <ul role="listbox" className="absolute inset-x-0 top-full z-20 mt-1.5 max-h-64 overflow-auto rounded-2xl bg-white p-1.5 shadow-xl ring-1 ring-[#d6e4fa]">
            {sug.map((s) => (
              <li key={s}><button type="button" onMouseDown={(ev) => ev.preventDefault()} onClick={() => { setTexto(s); setAbierto(false); }}
                className="w-full rounded-xl px-3 py-2 text-left text-sm font-semibold hover:bg-[#f2f7ff]">{s}</button></li>
            ))}
          </ul>
        )}
      </div>
      <button type="submit" disabled={guardando || texto.trim().length < 2}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-bold text-white shadow-md transition hover:bg-[#0f4aa8] disabled:opacity-50">
        {guardando ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" aria-hidden="true" />} Responder
      </button>
    </form>
  );
}

function CampoSalario({ area: a0, montoInicial, guardando, onEnviar }: { area: string; montoInicial: number; guardando: boolean; onEnviar: (area: string, puesto: string, monto: number) => void }) {
  const [area, setArea] = useState(a0);
  const [puesto, setPuesto] = useState("");
  const [monto, setMonto] = useState(montoInicial ? String(montoInicial) : "");
  const n = Number(monto.replace(/[^\d]/g, ""));
  const valido = area && n >= 8000 && n <= 600000;
  const campo = "h-12 w-full rounded-2xl border-2 border-[#dbe6f7] bg-white px-4 text-[15px] font-semibold outline-none transition focus:border-primary";
  return (
    <form onSubmit={(ev) => { ev.preventDefault(); if (valido) onEnviar(area, puesto, n); }} className="grid gap-2.5 sm:grid-cols-2">
      <select value={area} onChange={(ev) => setArea(ev.target.value)} aria-label="Tu área" className={campo}>
        <option value="">Tu área de trabajo…</option>
        {areas.map((x) => <option key={x} value={x}>{x}</option>)}
      </select>
      <input value={puesto} onChange={(ev) => setPuesto(ev.target.value)} maxLength={60} placeholder="Puesto (opcional): ej. Cajera" aria-label="Puesto (opcional)" className={campo} />
      <div className="relative">
        <Wallet aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-[#7f9cc9]" />
        <input value={monto ? Number(n).toLocaleString("es-DO") : ""} onChange={(ev) => setMonto(ev.target.value.replace(/[^\d]/g, "").slice(0, 6))} inputMode="numeric" placeholder="Sueldo al mes, en pesos" aria-label="Sueldo mensual que esperas, en pesos" className={`${campo} pl-11`} />
      </div>
      <button type="submit" disabled={guardando || !valido} className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-sm font-bold text-white shadow-md transition hover:bg-[#0f4aa8] disabled:opacity-50">
        {guardando ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" aria-hidden="true" />} Ver cuánto esperan los demás
      </button>
    </form>
  );
}

function ResultadoSalario({ r, area, monto }: { r: ResultadoEncuesta; area: string | null; monto: number | null }) {
  const mia = r.items.find((i) => i.t === area);
  const otras = r.items.filter((i) => i.t !== area && i.mediana).slice(0, 6);
  const dif = mia?.ofrecido && monto ? Math.round(((monto - mia.ofrecido) / mia.ofrecido) * 100) : null;
  return (
    <div>
      <p className="mb-3 text-sm font-semibold text-[#0a2f5c]">¡Gracias! Así se ve tu área:</p>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-2xl bg-[#fff6c7] p-4">
          <p className="text-xs font-extrabold uppercase tracking-wide text-[#7a5d00]">Lo que esperan en {area}</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#0a2f5c]">{mia?.mediana ? pesos(mia.mediana) : "Aún pocas respuestas"}</p>
          <p className="text-xs text-[#5c4a00]">{mia?.mediana ? `sueldo típico de ${mia.n} candidatos` : "Lo mostramos cuando respondan 3 personas de tu área."}</p>
        </div>
        <div className="rounded-2xl bg-[#eaf2ff] p-4">
          <p className="text-xs font-extrabold uppercase tracking-wide text-primary">Lo que ofrecen las vacantes</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-[#0a2f5c]">{mia?.ofrecido ? pesos(mia.ofrecido) : "Sin datos suficientes"}</p>
          <p className="text-xs text-muted-foreground">{mia?.ofrecido ? "sueldo típico publicado en los últimos 4 meses" : "Todavía hay pocas vacantes de esta área con salario."}</p>
        </div>
      </div>
      {dif !== null && Math.abs(dif) >= 5 && (
        <p className="mt-3 text-sm text-[#0a2f5c]">Lo que tú esperas ({pesos(monto!)}) está <strong>{Math.abs(dif)} % {dif > 0 ? "por encima" : "por debajo"}</strong> de lo que publican las vacantes de tu área. <a href="/salarios" className="font-bold text-primary underline">Mira el radar salarial por puesto</a>.</p>
      )}
      {otras.length > 0 && (
        <ul className="mt-4 grid gap-1.5 text-sm">
          {otras.map((i) => <li key={i.t} className="flex justify-between gap-3 rounded-xl bg-[#f2f6fc] px-3.5 py-2"><span className="truncate font-semibold text-[#0a2f5c]">{i.t}</span><span className="shrink-0 font-extrabold tabular-nums text-[#0a2f5c]">{pesos(i.mediana!)}</span></li>)}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted-foreground">{r.total === 1 ? "1 respuesta" : `${r.total.toLocaleString("es-DO")} respuestas`} de candidatos de Enlace Laboral. Cifras redondeadas.</p>
    </div>
  );
}

function Resultados({ r, mia, pendiente, tipo }: { r: ResultadoEncuesta; mia: string | null; pendiente: boolean; tipo: "opciones" | "empresa" | "salario" }) {
  const [listo, setListo] = useState(false);
  useEffect(() => { const t = requestAnimationFrame(() => setListo(true)); return () => cancelAnimationFrame(t); }, []);
  const max = Math.max(1, ...r.items.map((i) => i.n));
  const miaItem = r.items.find((i) => i.t === mia);

  return (
    <div>
      <p className="mb-3 text-sm font-semibold text-[#0a2f5c]">
        {miaItem && r.total > 0 ? <>¡Gracias! El <strong>{pct(miaItem.n, r.total)} %</strong> {miaItem.n === 1 ? "eres tú por ahora" : "respondió lo mismo que tú"}.</> : <>¡Gracias por responder!</>}
      </p>
      {pendiente && (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-[#fff8d6] px-3 py-2 text-sm text-[#5c4a00]"><Clock3 className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> Recibimos «{mia}». La revisamos antes de sumarla a los resultados.</p>
      )}
      {r.items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay resultados para mostrar. ¡Vas entre las primeras personas!</p>
      ) : (
        <ul className="grid gap-2">
          {r.items.map((i, k) => {
            const yo = i.t === mia;
            const ancho = tipo === "empresa" ? (i.n / max) * 100 : pct(i.n, r.total);
            return (
              <li key={i.t} className="relative overflow-hidden rounded-xl bg-[#f2f6fc]">
                <span aria-hidden="true" className={`absolute inset-y-0 left-0 rounded-xl transition-[width] duration-700 ease-out ${yo ? "bg-[#ffe14d]" : "bg-[#d4e3fb]"}`} style={{ width: listo ? `${Math.max(ancho, 2)}%` : "0%", transitionDelay: `${k * 60}ms` }} />
                <span className="relative flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                  <span className="min-w-0 truncate font-semibold text-[#0a2f5c]">{tipo === "empresa" && <span className="mr-1.5 text-muted-foreground">{k + 1}.</span>}{i.t}{yo && <span className="ml-2 text-xs font-extrabold uppercase text-[#7a5d00]">Tú</span>}</span>
                  <span className="shrink-0 font-extrabold tabular-nums text-[#0a2f5c]">{pct(i.n, r.total)} %</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-3 text-xs text-muted-foreground">{r.total === 1 ? "1 respuesta" : `${r.total.toLocaleString("es-DO")} respuestas`} de candidatos de Enlace Laboral{tipo === "empresa" ? " · las 8 más mencionadas" : ""}.</p>
    </div>
  );
}
