import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BadgeCheck, Clock, Loader2, ShieldAlert, Wifi } from "lucide-react";
import { toast } from "sonner";

import { Medalla } from "@/components/insignias/Sello";
import { SiguienteEscalon } from "@/components/insignias/Ruta";
import { LogoHorizontal } from "@/components/site/Logo";
import { NIVEL_TXT, PERFILA, infoPrueba, quitarPendiente } from "@/lib/insignias";
import { abrirPrueba, entregarPrueba, type Entrega, type PruebaAbierta } from "@/lib/insignias.functions";

/** La prueba en sí: una pregunta por pantalla, con reloj, guardado automático y control de salidas. */
export const Route = createFileRoute("/insignias/prueba/$ref")({
  head: () => ({
    meta: [
      { title: "Prueba de insignia | Enlace Laboral" },
      { name: "robots", content: "noindex, nofollow" },
    ],
    links: [{ rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400..800&display=swap" }],
  }),
  component: Prueba,
});

const FUENTE = { fontFamily: "Manrope, Figtree, ui-sans-serif, system-ui, sans-serif" };
type Guardado = { respuestas: Record<string, number>; salidas: number; actual: number };
const clave = (ref: string) => `enlace-prueba-${ref}`;

function leerGuardado(ref: string): Guardado {
  try {
    const g = JSON.parse(localStorage.getItem(clave(ref)) ?? "null") as Guardado | null;
    if (g && typeof g === "object" && g.respuestas) return { respuestas: g.respuestas, salidas: Number(g.salidas) || 0, actual: Number(g.actual) || 0 };
  } catch { /* sin almacenamiento */ }
  return { respuestas: {}, salidas: 0, actual: 0 };
}
function guardar(ref: string, g: Guardado) {
  try { localStorage.setItem(clave(ref), JSON.stringify(g)); } catch { /* sin almacenamiento */ }
}

const ALERTAS: Record<string, string> = {
  incompleta: "quedaron preguntas sin responder",
  muy_rapida: "se respondió demasiado rápido para leer cada situación",
  respuestas_iguales: "todas las respuestas fueron la misma opción",
  salio_de_la_prueba: "se salió de la pantalla de la prueba varias veces",
};

function Prueba() {
  const { ref } = Route.useParams();
  const [datos, setDatos] = useState<PruebaAbierta | null>(null);
  const [error, setError] = useState(false);
  const [g, setG] = useState<Guardado>({ respuestas: {}, salidas: 0, actual: 0 });
  const [restante, setRestante] = useState<number | null>(null);
  const [entregando, setEntregando] = useState(false);
  const [final, setFinal] = useState<Entrega | null>(null);
  const desfase = useRef(0);
  const entregada = useRef(false);

  const cargar = useCallback(() => {
    setError(false);
    abrirPrueba(ref)
      .then((d) => {
        if (d.estado === "en_curso") desfase.current = new Date(d.ahora).getTime() - Date.now();
        setDatos(d);
        setG(leerGuardado(ref));
      })
      .catch(() => setError(true));
  }, [ref]);
  useEffect(cargar, [cargar]);

  const enCurso = datos?.estado === "en_curso" ? datos : null;
  const total = enCurso?.preguntas.length ?? 0;

  const entregar = useCallback(async (automatica = false) => {
    if (!enCurso || entregada.current) return;
    entregada.current = true;
    setEntregando(true);
    try {
      const actual = leerGuardado(ref);
      const r = await entregarPrueba(ref, actual.respuestas, actual.salidas);
      try { localStorage.removeItem(clave(ref)); } catch { /* nada */ }
      if (r.estado === "vencida") quitarPendiente(ref);
      setFinal(r);
      window.scrollTo({ top: 0 });
    } catch (e) {
      entregada.current = false;
      toast.error(e instanceof Error ? e.message : "No se pudo entregar.");
      if (automatica) setTimeout(() => void entregar(true), 5000);
    } finally {
      setEntregando(false);
    }
  }, [enCurso, ref]);

  // Reloj con la hora del servidor.
  useEffect(() => {
    if (!enCurso || final) return;
    const limite = new Date(enCurso.limite).getTime();
    const tic = () => {
      const s = Math.max(0, Math.round((limite - (Date.now() + desfase.current)) / 1000));
      setRestante(s);
      if (s === 0) void entregar(true);
    };
    tic();
    const t = setInterval(tic, 1000);
    return () => clearInterval(t);
  }, [enCurso, final, entregar]);

  // Salir de la pantalla cuenta (copiar la pregunta y buscarla, por ejemplo). Se avisa desde la primera vez.
  useEffect(() => {
    if (!enCurso || final) return;
    const alSalir = () => {
      if (document.visibilityState !== "hidden") return;
      setG((prev) => {
        const nuevo = { ...prev, salidas: prev.salidas + 1 };
        guardar(ref, nuevo);
        setTimeout(() => toast.warning(nuevo.salidas >= 3
          ? "Cuidado: si sales de la prueba una vez más, no se podrá dar la insignia."
          : "Mantente en esta pantalla hasta terminar. Salir de la prueba cuenta en contra."), 300);
        return nuevo;
      });
    };
    document.addEventListener("visibilitychange", alSalir);
    return () => document.removeEventListener("visibilitychange", alSalir);
  }, [enCurso, final, ref]);

  function responder(id: string, opcion: number) {
    setG((prev) => {
      const nuevo = { ...prev, respuestas: { ...prev.respuestas, [id]: opcion } };
      guardar(ref, nuevo);
      return nuevo;
    });
  }
  function ir(n: number) {
    setG((prev) => {
      const nuevo = { ...prev, actual: Math.min(Math.max(n, 0), total - 1) };
      guardar(ref, nuevo);
      return nuevo;
    });
    window.scrollTo({ top: 0 });
  }

  const info = infoPrueba(enCurso?.prueba ?? (datos && "prueba" in datos ? datos.prueba ?? "" : ""));

  return (
    <div className="min-h-screen bg-[#f4f2ff] text-[#06004b]" style={FUENTE}>
      <header className="sticky top-0 z-20 border-b border-[#e3dff5] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-3 px-4">
          <LogoHorizontal className="text-[17px]" />
          {enCurso && !final && restante !== null && (
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-extrabold tabular-nums ${restante < 120 ? "bg-[#f2557a]/15 text-[#c2264d]" : "bg-[#f4f2ff]"}`}>
              <Clock className="size-4" /> {Math.floor(restante / 60)}:{String(restante % 60).padStart(2, "0")}
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8">
        {error ? (
          <Aviso icono={<Wifi className="size-11 text-[#5B39F9]" />} titulo="No pudimos cargar la prueba" texto="Revisa tu conexión. Tus respuestas siguen guardadas en este teléfono.">
            <button type="button" onClick={cargar} className="mt-5 h-12 rounded-full bg-[#06004b] px-6 font-bold text-white">Intentar de nuevo</button>
          </Aviso>
        ) : !datos ? (
          <div className="grid place-items-center py-24"><Loader2 className="size-8 animate-spin text-[#5B39F9]" /></div>
        ) : final ? (
          <Resultado ref_={ref} r={final} nombrePrueba={info?.nombre ?? "la prueba"} prueba={enCurso?.prueba} />
        ) : !enCurso ? (
          <Aviso
            icono={<ShieldAlert className="size-11 text-[#f2557a]" />}
            titulo={datos.estado === "terminada" ? "Esta prueba ya se entregó" : datos.estado === "vencida" ? "Se acabó el tiempo de esta prueba" : "No encontramos esta prueba"}
            texto={datos.estado === "terminada" ? "Mira tu resultado en la página de insignias." : datos.estado === "vencida" ? "Puedes empezarla de nuevo desde la página de insignias (hasta 2 veces cada 15 días)." : "Revisa el enlace o empieza una prueba nueva."}
          >
            <Link to="/insignias" search={datos.estado === "terminada" ? { insignia: ref } : {}} className="mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-[#f9c400] px-6 font-extrabold">Ir a mis insignias <ArrowRight className="size-5" /></Link>
          </Aviso>
        ) : (
          <Pregunta
            datos={enCurso} g={g} entregando={entregando}
            onResponder={responder} onIr={ir} onEntregar={() => void entregar()}
          />
        )}
      </main>
    </div>
  );
}

function Pregunta({ datos, g, entregando, onResponder, onIr, onEntregar }: {
  datos: Extract<PruebaAbierta, { estado: "en_curso" }>; g: Guardado; entregando: boolean;
  onResponder: (id: string, op: number) => void; onIr: (n: number) => void; onEntregar: () => void;
}) {
  const total = datos.preguntas.length;
  const i = Math.min(g.actual, total - 1);
  const p = datos.preguntas[i];
  const respondidas = datos.preguntas.filter((x) => g.respuestas[x.id] !== undefined).length;
  const elegida = g.respuestas[p.id];
  const ultima = i === total - 1;
  const info = infoPrueba(datos.prueba);
  const C = 2 * Math.PI * 27.5;
  const animo = respondidas === total ? "¡Todas respondidas! Revisa y entrega cuando quieras."
    : respondidas === 0 ? "Lee con calma. No hay preguntas con trampa."
    : respondidas === Math.floor(total / 2) ? "Vas por la mitad. Buen ritmo."
    : total - respondidas === 1 ? "Solo te falta una."
    : total - respondidas <= 3 ? `Ya casi: te faltan ${total - respondidas}.`
    : `${respondidas} respondidas. Sigue así.`;

  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="relative grid size-[60px] shrink-0 place-items-center">
          <svg viewBox="0 0 60 60" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="30" cy="30" r="27.5" fill="none" stroke="#e3dff5" strokeWidth="4" />
            <circle cx="30" cy="30" r="27.5" fill="none" stroke={info?.color ?? PERFILA.violeta} strokeWidth="4" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - respondidas / total)} className="transition-[stroke-dashoffset] duration-500" />
          </svg>
          <Medalla prueba={datos.prueba} size={44} apagada={respondidas < total} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold text-[#5B39F9]">{info?.nombre} · «{info?.sello}»</p>
          <p className="text-sm font-semibold text-[#4b4680]">Pregunta {i + 1} de {total}</p>
          <p key={animo} className="pru-animo text-xs font-bold text-[#06004b]">{animo}</p>
        </div>
      </div>
      <nav aria-label="Ir a una pregunta" className="mt-3 flex gap-1">
        {datos.preguntas.map((x, n) => {
          const hecha = g.respuestas[x.id] !== undefined;
          return <button key={x.id} type="button" onClick={() => onIr(n)} aria-label={`Pregunta ${n + 1}${hecha ? ", respondida" : ""}`} aria-current={n === i ? "step" : undefined}
            className={`h-2.5 flex-1 rounded-full transition-all ${n === i ? "scale-y-150" : ""}`} style={{ backgroundColor: hecha ? info?.color ?? PERFILA.violeta : n === i ? "#bdb5ea" : "#ffffff" }} />;
        })}
      </nav>

      <section key={p.id} className="fx-paso mt-6 rounded-[1.6rem] bg-white p-6 shadow-[0_20px_50px_-30px_rgb(6_0_75/0.4)] sm:p-7">
        <h1 className="select-none text-[20px] font-extrabold leading-snug sm:text-[22px]">{p.enunciado}</h1>
        <div className="mt-5 grid gap-2.5" role="radiogroup" aria-label="Opciones">
          {p.opciones.map((op, n) => {
            const activa = elegida === n;
            return (
              <button
                key={n} type="button" role="radio" aria-checked={activa}
                onClick={() => onResponder(p.id, n)}
                className={`flex min-h-14 w-full select-none items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-[16px] font-semibold transition active:scale-[0.985] ${activa ? "pru-elegida border-[#5B39F9] bg-[#f4f2ff]" : "border-[#e3dff5] hover:border-[#bdb5ea]"}`}
              >
                <span className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-extrabold ${activa ? "bg-[#5B39F9] text-white" : "bg-[#f4f2ff] text-[#4b4680]"}`}>{"ABCD"[n]}</span>
                <span>{op}</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="mt-5 flex items-center justify-between gap-3">
        <button type="button" onClick={() => onIr(i - 1)} disabled={i === 0} className="inline-flex h-12 items-center gap-2 rounded-full px-4 font-bold text-[#4b4680] disabled:opacity-30">
          <ArrowLeft className="size-5" /> Anterior
        </button>
        {ultima ? (
          <button type="button" onClick={onEntregar} disabled={entregando || respondidas < total} className="inline-flex h-12 items-center gap-2 rounded-full bg-[#f9c400] px-6 font-extrabold disabled:opacity-50">
            {entregando ? <><Loader2 className="size-5 animate-spin" /> Calificando…</> : <>Entregar prueba <BadgeCheck className="size-5" /></>}
          </button>
        ) : (
          <button type="button" onClick={() => onIr(i + 1)} disabled={elegida === undefined} className="inline-flex h-12 items-center gap-2 rounded-full bg-[#06004b] px-6 font-bold text-white disabled:opacity-40">
            Siguiente <ArrowRight className="size-5" />
          </button>
        )}
      </div>
      {ultima && respondidas < total && (
        <p className="mt-3 text-center text-sm text-[#4b4680]">
          Te faltan {total - respondidas}. Toca un número para ir:{" "}
          {datos.preguntas.map((x, n) => g.respuestas[x.id] === undefined && (
            <button key={x.id} type="button" onClick={() => onIr(n)} className="mx-0.5 rounded-full bg-white px-2 font-bold text-[#5B39F9]">{n + 1}</button>
          ))}
        </p>
      )}
      {entregando && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#06004b]/90 p-6 text-center text-white backdrop-blur" role="status">
          <div>
            <div className="pru-latido mx-auto w-fit"><Medalla prueba={datos.prueba} size={120} /></div>
            <p className="mt-5 text-2xl font-extrabold">Revisando tus respuestas…</p>
            <p className="mt-1 text-white/70">Un momento, estamos preparando tu resultado.</p>
          </div>
        </div>
      )}
      <p className="mt-8 text-center text-xs text-[#4b4680]">Tu avance se guarda solo. Si se te va el internet, vuelve a abrir este enlace y sigues donde ibas.</p>
    </div>
  );
}

function Resultado({ ref_, r, nombrePrueba, prueba }: { ref_: string; r: Entrega; nombrePrueba: string; prueba?: Parameters<typeof Medalla>[0]["prueba"] }) {
  if (r.estado === "vencida") {
    return (
      <Aviso icono={<Clock className="size-11 text-[#f2557a]" />} titulo="Se acabó el tiempo" texto="La prueba se cerró antes de entregarla. Puedes intentarlo de nuevo desde la página de insignias.">
        <Link to="/insignias" className="mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-[#f9c400] px-6 font-extrabold">Volver a insignias <ArrowRight className="size-5" /></Link>
      </Aviso>
    );
  }
  const motivos = r.alertas.map((a) => ALERTAS[a]).filter(Boolean);
  const info = prueba ? infoPrueba(prueba) : null;
  const paraOro = Math.max(0, Math.ceil(r.total * 0.85) - r.aciertos);
  const paraPlata = Math.max(0, Math.ceil(r.total * 0.7) - r.aciertos);
  const C = 2 * Math.PI * 52;
  return (
    <div className="relative overflow-hidden rounded-[1.75rem] bg-[#06004b] p-7 text-center text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-24 mx-auto size-80 rounded-full opacity-60 blur-3xl" style={{ background: `radial-gradient(circle, ${info?.color ?? PERFILA.violeta}, transparent 70%)` }} />
      {r.nivel && (
        <div aria-hidden="true" className="pru-confeti pointer-events-none absolute inset-0">
          {Array.from({ length: 28 }, (_, k) => <i key={k} style={{ left: `${(k * 37) % 100}%`, background: ["#f9c400", "#ff6f91", "#5cc28a", "#8ec1ff", "#ffffff"][k % 5], animationDelay: `${(k % 7) * 0.12}s`, animationDuration: `${2.2 + (k % 5) * 0.35}s`, rotate: `${k * 47}deg` }} />)}
        </div>
      )}
      <div className="relative">
        {prueba && (
          <div className="relative mx-auto w-fit">
            {r.nivel && <><span className="ins-onda absolute inset-0 rounded-full border-2 border-[#f9c400]" /><span className="ins-onda absolute inset-0 rounded-full border-2 border-white/60 [animation-delay:.95s]" /></>}
            <div className={r.nivel ? "ins-sellar" : ""}><Medalla prueba={prueba} nivel={r.nivel} size={r.nivel ? 170 : 110} apagada={!r.nivel} /></div>
          </div>
        )}
        <p className="mt-5 text-xs font-extrabold uppercase tracking-[0.18em] text-white/60">{r.nivel ? "¡Lograste tu insignia!" : "Prueba entregada"}</p>
        <h1 className="mt-1 text-3xl font-extrabold leading-tight">{r.nivel && info ? info.sello : "Esta vez no llegó la insignia"}</h1>
        {r.nivel && info && <p className="mt-1 italic text-white/85">«{info.lema}»</p>}
        <div className="mx-auto mt-5 flex w-fit items-center gap-4 rounded-2xl bg-white/[0.08] px-5 py-3 text-left">
          <span className="relative grid size-[76px] shrink-0 place-items-center">
            <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden="true">
              <circle cx="60" cy="60" r="52" fill="none" stroke="rgb(255 255 255 / .15)" strokeWidth="11" />
              <circle cx="60" cy="60" r="52" fill="none" stroke={r.nivel === "destacado" ? "#f9c400" : r.nivel ? "#dfe3ec" : "#8ec1ff"} strokeWidth="11" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - r.aciertos / Math.max(1, r.total))} className="fx-ring" style={{ "--fx-c": C } as React.CSSProperties} />
            </svg>
            <b className="relative text-[15px] tabular-nums">{r.aciertos}/{r.total}</b>
          </span>
          <span className="text-sm leading-snug text-white/85">
            <b className="block text-base text-white">{r.nivel ? `${r.nivel === "destacado" ? "Oro" : "Plata"} · Nivel ${NIVEL_TXT[r.nivel]}` : `${r.aciertos} de ${r.total} correctas`}</b>
            {r.nivel === "destacado" ? "Lo dominas. El nivel más alto."
              : r.nivel === "solido" ? `Te ${paraOro === 1 ? "faltó 1 respuesta" : `faltaron ${paraOro} respuestas`} para el oro.`
              : motivos.length ? "Mira abajo qué pasó." : `Te ${paraPlata === 1 ? "faltó 1 respuesta" : `faltaron ${paraPlata} respuestas`} para la insignia.`}
          </span>
        </div>
      {!r.nivel && (
        <p className="mt-3 rounded-2xl bg-white/10 p-3 text-sm text-white/85">
          {motivos.length
            ? `Esta vez no se puede dar la insignia porque ${motivos.join(" y ")}. No se muestra en ningún lado y puedes repetirla.`
            : "Para la insignia se necesita 70 % o más. No se muestra en ningún lado: practica y repítela más adelante."}
        </p>
      )}
      {!r.nivel && prueba && infoPrueba(prueba) && (
        <ul className="mt-3 space-y-1.5 rounded-2xl bg-white/10 p-4 text-left text-sm text-white/90">
          <li className="text-xs font-extrabold uppercase tracking-[0.1em] text-[#f9c400]">Para la próxima, practica esto</li>
          {infoPrueba(prueba)!.reforzar.map((c) => <li key={c}>• {c}</li>)}
        </ul>
      )}
      {prueba && <SiguienteEscalon prueba={prueba} nivel={r.nivel} />}
      <Link to="/insignias" search={{ insignia: ref_ }} className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#f9c400] font-extrabold text-[#06004b]">
        {r.nivel ? "Guardar en mi CV y compartirla" : "Volver a insignias"} <ArrowRight className="size-5" />
      </Link>
      {r.nivel === "solido" && <p className="mt-3 text-xs text-white/60">Puedes repetirla para subir a oro (hasta 2 veces cada 15 días).</p>}
      </div>
    </div>
  );
}

function Aviso({ icono, titulo, texto, children }: { icono: React.ReactNode; titulo: string; texto: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-[1.75rem] bg-white p-8 text-center">
      <div className="mx-auto w-fit">{icono}</div>
      <h1 className="mt-4 text-2xl font-extrabold">{titulo}</h1>
      <p className="mt-2 text-[#4b4680]">{texto}</p>
      {children}
    </div>
  );
}
