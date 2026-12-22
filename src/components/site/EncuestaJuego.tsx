import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Briefcase, Loader2, MessageCircle, Pencil } from "lucide-react";

import { CampoEmpresa, CampoSalario, ResultadoSalario, Resultados } from "@/components/site/PreguntaSemana";
import { MOTIVOS, cargarEncuestas, pct, pesos, responderEncuesta, responderSalario, type Encuesta } from "@/lib/encuestas";

/**
 * /encuestas como juego: una pregunta a la vez y a pantalla completa.
 *
 * Lo psicológico detrás:
 * - Una sola decisión en pantalla: se siente corto, no como un formulario de siete preguntas.
 * - Cada pregunta cambia el color de toda la pantalla desde el punto donde tocaste: avanzar se nota.
 * - El cierre («Tu retrato laboral») le devuelve algo propio a la persona. Al compartir va solo la coincidencia, nunca sus respuestas.
 */

type Tema = { fondo: string; tinta: string };
const TEMAS: Tema[] = [
  { fondo: "#1557c4", tinta: "#ffffff" },
  { fondo: "#ffd84d", tinta: "#061a36" },
  { fondo: "#0f7a43", tinta: "#ffffff" },
  { fondo: "#b9a3ff", tinta: "#061a36" },
  { fondo: "#ff8d78", tinta: "#061a36" },
  { fondo: "#6fdcbb", tinta: "#061a36" },
  { fondo: "#8ec1ff", tinta: "#061a36" },
];
const TEMA_FINAL: Tema = { fondo: "#061a36", tinta: "#ffffff" };
const BOTON = "fx-btn inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-6 text-[15px] font-bold";

/** Preguntas de opciones donde la persona escogió lo mismo que la mayoría. */
function coincidencias(lista: Encuesta[]) {
  const mias = lista.filter((e) => e.tipo === "opciones" && e.mia && e.resultado?.items.length);
  const iguales = mias.filter((e) => {
    const max = Math.max(...e.resultado!.items.map((i) => i.n));
    return e.resultado!.items.find((i) => i.t === e.mia)?.n === max;
  });
  return { de: mias.length, son: iguales.length };
}

function frase(e: Encuesta): { cifra?: string; texto: string } {
  if (e.tipo === "salario") return { texto: "Tu número ya cuenta. Así se compara con tu área." };
  if (e.mia_estado === "pendiente") return { texto: "¡Recibido! Ya sumaste tu voz." };
  const r = e.resultado;
  const mio = r?.items.find((i) => i.t === e.mia);
  if (!r || !mio) return { texto: "¡Listo! Ya sumaste tu voz." };
  if (r.total <= 1) return { texto: "¡Primera huella! Nadie había respondido antes que tú." };
  if (mio.n === 1) return { texto: "¡Contra la corriente! Nadie más ha dicho lo mismo." };
  return { cifra: `${pct(mio.n, r.total)} %`, texto: "respondió lo mismo que tú" };
}

export function EncuestaJuego() {
  const [lista, setLista] = useState<Encuesta[] | null>(null);
  const [paso, setPaso] = useState(0);
  const [antes, setAntes] = useState<string>(TEMAS[0]!.fondo);
  const [cambiar, setCambiar] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [fiesta, setFiesta] = useState(0);
  const escena = useRef<HTMLElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const toque = useRef({ x: "50%", y: "50%" });

  useEffect(() => {
    let vivo = true;
    void cargarEncuestas().then((l) => {
      if (!vivo) return;
      const sin = l.findIndex((e) => !e.mia);
      setLista(l);
      setPaso(sin >= 0 ? sin : l.length);
      if (sin < 0) setAntes(TEMA_FINAL.fondo);
    });
    return () => { vivo = false; };
  }, []);

  const total = lista?.length ?? 0;
  const final = lista !== null && total > 0 && paso >= total;
  const e = lista?.[paso];
  const tema = final ? TEMA_FINAL : TEMAS[paso % TEMAS.length]!;
  const respondida = Boolean(e?.mia) && !cambiar;
  const faltan = lista?.filter((x) => !x.mia).length ?? 0;

  const ir = useCallback((n: number) => {
    if (n === paso) return;
    setAntes(tema.fondo); setCambiar(false); setError(""); setFiesta(0); setPaso(n);
    if (n >= total) setFiesta(Date.now());
    requestAnimationFrame(() => {
      titulo.current?.focus({ preventScroll: true });
      // Si la persona bajó leyendo resultados largos, la pregunta nueva empieza arriba.
      const s = escena.current;
      // En celular el menú crece al subir (vuelve el buscador): se deja ese espacio.
      const menu = (document.querySelector<HTMLElement>("nav.sticky")?.offsetHeight ?? 0) + (window.innerWidth < 768 ? 60 : 0);
      if (s && s.getBoundingClientRect().top < 0) window.scrollTo({ top: s.getBoundingClientRect().top + window.scrollY - menu, behavior: "smooth" });
    });
  }, [paso, tema.fondo, total]);

  const siguiente = () => {
    const i = lista!.findIndex((x, k) => k > paso && !x.mia);
    ir(i >= 0 ? i : total);
  };

  const responder = useCallback(async (texto: string, salario?: { puesto: string; monto: number }) => {
    if (!e || guardando) return;
    setGuardando(true); setError("");
    const r = salario ? await responderSalario(e.id, texto, salario.puesto, salario.monto) : await responderEncuesta(e.id, texto);
    setGuardando(false);
    if (!r.ok) return void setError(MOTIVOS[r.motivo] ?? MOTIVOS["conexion"]!);
    setCambiar(false); setFiesta(Date.now());
    setLista((l) => l?.map((x) => (x.id === e.id ? { ...x, mia: r.mia, mia_estado: r.estado, mia_monto: r.mia_monto ?? null, resultado: r.resultado } : x)) ?? l);
  }, [e, guardando]);

  // Teclas 1 a 9 para escoger una opción (si no se está escribiendo en un campo).
  useEffect(() => {
    if (!e || e.tipo !== "opciones" || respondida) return;
    const tecla = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat) return;
      if (ev.target instanceof HTMLElement && ev.target.closest("input, textarea, select, [contenteditable], [role=dialog]")) return;
      const o = e.opciones[Number(ev.key) - 1];
      if (o) void responder(o);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [e, respondida, responder]);

  const guardarToque = (ev: React.PointerEvent<HTMLElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    toque.current = { x: `${Math.round(ev.clientX - r.left)}px`, y: `${Math.round(ev.clientY - r.top)}px` };
  };

  return (
    <section ref={escena} onPointerDownCapture={guardarToque} aria-label="Preguntas" className="enc-escena relative isolate overflow-hidden px-4 pb-14 pt-6 sm:px-6 md:pb-20 md:pt-9"
      style={{ backgroundColor: antes, color: tema.tinta }}>
      <div key={paso} aria-hidden="true" className="enc-tinta absolute inset-0 -z-10 overflow-hidden" style={{ backgroundColor: tema.fondo, "--x": toque.current.x, "--y": toque.current.y } as React.CSSProperties}>
        <span className="enc-signo font-display">?</span>
      </div>

      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight md:text-3xl">¿Pensamos igual?</h1>
            <p className="mt-1 text-[15px] font-medium">Responde en 10 segundos y mira qué dijeron los demás.</p>
          </div>
          {total > 0 && (
            <nav aria-label="Ir a una pregunta" className="flex w-full gap-1.5 md:w-80">
              {lista!.map((x, i) => (
                <button key={x.id} type="button" onClick={() => ir(i)} aria-current={i === paso ? "step" : undefined} aria-label={`Pregunta ${i + 1}${x.mia ? ", respondida" : ""}`}
                  className="group flex h-8 flex-1 items-center">
                  <span className={`relative block w-full overflow-hidden rounded-full bg-current/25 transition-[height] ${i === paso ? "h-3" : "h-1.5 group-hover:h-3"}`}>
                    <span className="absolute inset-0 origin-left rounded-full bg-current transition-transform duration-500" style={{ transform: `scaleX(${x.mia ? 1 : 0})` }} />
                  </span>
                </button>
              ))}
            </nav>
          )}
        </div>

        <div className="relative mt-8 md:mt-12">
          {lista === null ? (
            <p role="status" className="flex min-h-[24rem] items-center justify-center gap-2 font-semibold"><Loader2 className="size-5 animate-spin" aria-hidden="true" /> Cargando preguntas…</p>
          ) : !total ? (
            <p className="flex min-h-[16rem] items-center justify-center text-lg font-semibold">No hay preguntas abiertas ahora mismo. Vuelve pronto.</p>
          ) : final ? (
            <Retrato lista={lista} faltan={faltan} titulo={titulo} onIr={ir} />
          ) : e ? (
            <div key={e.id} className="grid items-start gap-7 md:min-h-[27rem] lg:grid-cols-[1.05fr_1fr] lg:gap-14">
              <div className="enc-pregunta lg:pt-4">
                <p className="text-sm font-bold">Pregunta {paso + 1} de {total}</p>
                <h2 ref={titulo} tabIndex={-1} className="mt-2 text-balance font-display text-[2.1rem] font-extrabold leading-[1.05] tracking-tight outline-none sm:text-5xl lg:text-[3.6rem]">{e.pregunta}</h2>
                {!respondida && e.ayuda && <p className="mt-4 max-w-md text-base font-medium">{e.ayuda}</p>}
                {respondida && <Frase e={e} />}
              </div>

              <div className="relative">
                {fiesta > 0 && respondida && <Confeti key={fiesta} />}
                {respondida ? (
                  <div className="enc-carta rounded-[1.75rem] bg-white p-5 text-[#0a2f5c] sm:p-7">
                    {e.resultado && (e.tipo === "salario"
                      ? <ResultadoSalario r={e.resultado} area={e.mia} monto={e.mia_monto ?? null} />
                      : <Resultados r={e.resultado} mia={e.mia} pendiente={e.mia_estado === "pendiente"} tipo={e.tipo} sinFrase />)}
                    <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                      <button type="button" onClick={siguiente} className={`${BOTON} bg-[#0a2f5c] text-white max-sm:w-full`}>
                        {lista.some((x, k) => k > paso && !x.mia) ? "Siguiente pregunta" : "Ver mi retrato laboral"} <ArrowRight className="size-4" aria-hidden="true" />
                      </button>
                      <button type="button" onClick={() => setCambiar(true)} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#1557c4] hover:underline"><Pencil className="size-3.5" aria-hidden="true" /> Cambiar mi respuesta</button>
                    </div>
                  </div>
                ) : e.tipo === "opciones" ? (
                  <div className="grid gap-3">
                    {e.opciones.map((o, i) => (
                      <button key={o} type="button" disabled={guardando} onClick={() => void responder(o)} aria-pressed={o === e.mia}
                        className="enc-opcion flex min-h-[3.75rem] items-center gap-4 rounded-2xl bg-white px-4 py-3 text-left text-lg font-bold leading-snug text-[#061a36]" style={{ "--i": i } as React.CSSProperties}>
                        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-xl font-display text-base font-extrabold" style={{ backgroundColor: tema.fondo, color: tema.tinta }}>{i + 1}</span>
                        {o}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="enc-carta rounded-[1.75rem] bg-white p-5 text-[#0a2f5c] sm:p-7">
                    {e.tipo === "salario"
                      ? <CampoSalario area={cambiar ? (e.mia ?? "") : ""} montoInicial={cambiar ? (e.mia_monto ?? 0) : 0} guardando={guardando} onEnviar={(a, p, m) => void responder(a, { puesto: p, monto: m })} />
                      : <CampoEmpresa inicial={cambiar ? (e.mia ?? "") : ""} guardando={guardando} onEnviar={(t) => void responder(t)} />}
                  </div>
                )}
                {error && <p role="alert" className="mt-3 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#b42318]">{error}</p>}
                {!respondida && (
                  <button type="button" onClick={() => (cambiar ? setCambiar(false) : siguiente())} className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-[15px] font-bold underline decoration-2 underline-offset-4">
                    {cambiar ? "Dejar mi respuesta como estaba" : "Saltar esta pregunta"}
                  </button>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function Frase({ e }: { e: Encuesta }) {
  const f = frase(e);
  return (
    <p role="status" className="enc-sello mt-6 inline-flex max-w-md flex-wrap items-center gap-x-3 rounded-2xl bg-[#061a36] px-5 py-3 text-white">
      {f.cifra && <span className="font-display text-4xl font-extrabold tabular-nums text-[#ffd84d]">{f.cifra}</span>}
      <span className="text-lg font-bold leading-snug">{f.texto}</span>
    </p>
  );
}

function Retrato({ lista, faltan, titulo, onIr }: { lista: Encuesta[]; faltan: number; titulo: React.RefObject<HTMLHeadingElement | null>; onIr: (n: number) => void }) {
  const mias = lista.map((e, i) => ({ e, i })).filter((x) => x.e.mia);
  const { de, son } = coincidencias(lista);
  const pendiente = lista.findIndex((e) => !e.mia);
  const texto = `${de > 0 ? `Respondí las preguntas de Enlace Laboral y coincido con la mayoría en ${son} de ${de}.` : "Respondí las preguntas de Enlace Laboral sobre el trabajo en RD."} ¿Y tú, piensas igual? https://enlacelaboralrd.com/encuestas`;

  if (!mias.length) {
    return (
      <div className="mx-auto max-w-xl py-14 text-center">
        <h2 ref={titulo} tabIndex={-1} className="text-balance font-display text-4xl font-extrabold leading-tight outline-none">Tu retrato está en blanco</h2>
        <p className="mt-3 text-lg text-white/85">Responde al menos una pregunta y aquí verás en qué coincides con los demás.</p>
        <button type="button" onClick={() => onIr(0)} className={`${BOTON} mt-6 bg-[#ffd84d] text-[#061a36]`}>Empezar <ArrowRight className="size-4" aria-hidden="true" /></button>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-9 lg:grid-cols-[1fr_1.35fr] lg:gap-14">
      <div className="enc-pregunta relative">
        <Confeti />
        <p className="text-sm font-bold text-[#ffd84d]">Tu retrato laboral</p>
        <h2 ref={titulo} tabIndex={-1} className="mt-2 text-balance font-display text-[2.1rem] font-extrabold leading-[1.05] tracking-tight outline-none sm:text-5xl">
          {de > 0 ? <>Coincides con la mayoría en <span className="text-[#ffd84d]">{son} de {de}</span></> : "Esto es lo que buscas en un trabajo"}
        </h2>
        <p className="mt-4 max-w-md text-white/85">Al compartir no se envían tus respuestas{de > 0 ? ", solo en cuántas coincides" : ""}.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer" className={`${BOTON} bg-[#ffd84d] text-[#061a36] max-sm:w-full`}><MessageCircle className="size-5" aria-hidden="true" /> Retar por WhatsApp</a>
          {faltan > 0
            ? <button type="button" onClick={() => onIr(pendiente)} className={`${BOTON} ring-2 ring-inset ring-white/50 max-sm:w-full`}>{faltan === 1 ? "Te falta 1 pregunta" : `Te faltan ${faltan} preguntas`} <ArrowRight className="size-4" aria-hidden="true" /></button>
            : <Link to="/vacantes" className={`${BOTON} ring-2 ring-inset ring-white/50 max-sm:w-full`}><Briefcase className="size-4" aria-hidden="true" /> Ver vacantes</Link>}
        </div>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {mias.map(({ e, i }, k) => {
          const t = TEMAS[i % TEMAS.length]!;
          return (
            <li key={e.id} className="enc-ficha sm:last:odd:col-span-2" style={{ "--i": k } as React.CSSProperties}>
              <button type="button" onClick={() => onIr(i)} className="flex h-full w-full flex-col justify-between gap-4 rounded-2xl p-4 text-left transition-transform hover:-translate-y-1" style={{ backgroundColor: t.fondo, color: t.tinta }}>
                <span className="text-sm font-semibold leading-snug">{e.pregunta}</span>
                <span className="font-display text-xl font-extrabold leading-tight">{e.tipo === "salario" && e.mia_monto ? pesos(e.mia_monto) : e.mia}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const COLORES = ["#ffd84d", "#1d6ff2", "#ff8d78", "#6fdcbb", "#b9a3ff", "#ffffff"];
export function Confeti() {
  return (
    <span aria-hidden="true" className="enc-confeti pointer-events-none absolute left-1/2 top-10 z-20">
      {Array.from({ length: 26 }, (_, i) => {
        const a = (i / 26) * Math.PI * 2;
        const d = 120 + ((i * 53) % 130);
        return <i key={i} style={{ "--dx": `${Math.round(Math.cos(a) * d)}px`, "--dy": `${Math.round(Math.sin(a) * d * .7 - 60)}px`, "--g": `${(i * 97) % 720}deg`, background: COLORES[i % COLORES.length], borderRadius: i % 3 ? "2px" : "50%" } as React.CSSProperties} />;
      })}
    </span>
  );
}
