import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Calculator, Clock, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Calculadora } from "@/components/insignias/Calculadora";
import { Informe } from "@/components/insignias/Informe";
import { Material } from "@/components/insignias/Material";
import { Medalla } from "@/components/insignias/Sello";
import insCss from "@/components/insignias/insignias.css?url";
import { LogoHorizontal } from "@/components/site/Logo";
import { DETALLE } from "@/lib/insignias-areas";
import { PERFILA, guardarInsignia, guardarResultado, infoPrueba, quitarPendiente, type PruebaInsignia } from "@/lib/insignias";
import { abrirPrueba, entregarPrueba, type EntregaTerminada, type PruebaAbierta } from "@/lib/insignias.functions";

/** La prueba en sí: el material a la vista, una situación por pantalla, reloj del servidor y avance guardado en el dispositivo. */
export const Route = createFileRoute("/insignias/prueba/$ref")({
  head: () => ({
    meta: [{ title: "Prueba de habilidad | Enlace Laboral" }, { name: "robots", content: "noindex, nofollow" }],
    links: [{ rel: "stylesheet", href: insCss }],
  }),
  component: Prueba,
});

type EnCurso = Extract<PruebaAbierta, { estado: "en_curso" }>;
type Guardado = { respuestas: Record<string, number>; salidas: number; actual: number };
const VACIO: Guardado = { respuestas: {}, salidas: 0, actual: 0 };
/** Una mirada rápida a una notificación no cuenta: solo estar fuera 3 segundos o más. */
const MS_SALIDA = 3000;
const SALIDAS_MAX = 3;
const clave = (ref: string) => `enlace-prueba-${ref}`;

function leerGuardado(ref: string): Guardado {
  try {
    const g = JSON.parse(localStorage.getItem(clave(ref)) ?? "null") as Guardado | null;
    if (g && typeof g === "object" && g.respuestas) return { respuestas: g.respuestas, salidas: Number(g.salidas) || 0, actual: Number(g.actual) || 0 };
  } catch { /* sin almacenamiento */ }
  return VACIO;
}
function guardar(ref: string, g: Guardado) {
  try { localStorage.setItem(clave(ref), JSON.stringify(g)); } catch { /* sin almacenamiento */ }
}

function Prueba() {
  const { ref } = Route.useParams();
  const [datos, setDatos] = useState<PruebaAbierta | null>(null);
  const [error, setError] = useState(false);
  const [g, setG] = useState<Guardado>(VACIO);
  const [restante, setRestante] = useState<number | null>(null);
  const [entregando, setEntregando] = useState(false);
  const [final, setFinal] = useState<EntregaTerminada | null>(null);
  const [calc, setCalc] = useState(false);
  const desfase = useRef(0);
  const entregada = useRef(false);

  const cargar = useCallback(() => {
    setError(false);
    abrirPrueba(ref).then((d) => {
      if (d.estado === "en_curso") desfase.current = new Date(d.ahora).getTime() - Date.now();
      else quitarPendiente(ref);
      setG(leerGuardado(ref));
      setDatos(d);
    }).catch(() => setError(true));
  }, [ref]);
  useEffect(cargar, [cargar]);

  const enCurso: EnCurso | null = datos?.estado === "en_curso" ? datos : null;
  const prueba: PruebaInsignia | undefined = datos && "prueba" in datos ? datos.prueba : undefined;
  const info = prueba ? infoPrueba(prueba) : null;
  const total = enCurso?.preguntas.length ?? 0;

  const cambiar = useCallback((f: (prev: Guardado) => Guardado) => setG((prev) => { const n = f(prev); guardar(ref, n); return n; }), [ref]);

  const entregar = useCallback(async (automatica = false) => {
    if (!enCurso || entregada.current) return;
    entregada.current = true;
    setEntregando(true);
    try {
      const actual = leerGuardado(ref);
      const r = await entregarPrueba(ref, actual.respuestas, actual.salidas);
      try { localStorage.removeItem(clave(ref)); } catch { /* nada */ }
      quitarPendiente(ref);
      if (r.estado === "vencida") setDatos({ estado: "vencida", prueba: enCurso.prueba });
      else {
        // La insignia pasa sola al CV y el detalle por área se queda en este dispositivo.
        const fecha = new Date().toISOString();
        if (r.nivel) guardarInsignia({ ref, prueba: enCurso.prueba, nivel: r.nivel, fecha, emisor: "enlace" });
        if (r.areas?.length && r.maximo) guardarResultado({ ref, prueba: enCurso.prueba, nivel: r.nivel, fecha, puntos: r.puntos ?? 0, maximo: r.maximo, areas: r.areas, alertas: r.alertas });
        setFinal(r);
      }
      window.scrollTo({ top: 0 });
    } catch (e) {
      entregada.current = false;
      toast.error(e instanceof Error ? e.message : "No se pudo entregar.");
      if (automatica) setTimeout(() => void entregar(true), 5000);
    } finally {
      setEntregando(false);
    }
  }, [enCurso, ref]);

  const activa = !!enCurso && !final;

  // Reloj con la hora del servidor.
  useEffect(() => {
    if (!enCurso || !activa) return;
    const limite = new Date(enCurso.limite).getTime();
    const tic = () => {
      const s = Math.max(0, Math.round((limite - (Date.now() + desfase.current)) / 1000));
      setRestante(s);
      if (s === 0) void entregar(true);
    };
    tic();
    const t = setInterval(tic, 1000);
    return () => clearInterval(t);
  }, [enCurso, activa, entregar]);

  // Salir de la pantalla cuenta y se dice desde la primera vez. La pantalla no se apaga sola mientras dura la prueba.
  useEffect(() => {
    if (!activa) return;
    let desde = 0;
    let bloqueo: { release: () => Promise<void> } | null = null;
    const despierta = async () => {
      try { bloqueo = await (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen") ?? null; } catch { /* no disponible */ }
    };
    void despierta();
    const alCambiar = () => {
      if (document.visibilityState === "hidden") { desde = Date.now(); return; }
      void despierta();
      if (!desde || Date.now() - desde < MS_SALIDA) { desde = 0; return; }
      desde = 0;
      cambiar((prev) => {
        const n = prev.salidas + 1;
        setTimeout(() => toast.warning(n > SALIDAS_MAX ? "Saliste de la pantalla más de 3 veces. Puedes terminar y ver tu resultado, pero esta vez no dará insignia." : n === SALIDAS_MAX ? "Llevas 3 salidas. Si sales otra vez, esta prueba ya no puede dar insignia." : `Saliste de la prueba. Llevas ${n} de ${SALIDAS_MAX} salidas permitidas.`), 200);
        return { ...prev, salidas: n };
      });
    };
    document.addEventListener("visibilitychange", alCambiar);
    return () => { document.removeEventListener("visibilitychange", alCambiar); void bloqueo?.release().catch(() => undefined); };
  }, [activa, cambiar]);

  const i = Math.min(g.actual, Math.max(0, total - 1));
  const p = enCurso?.preguntas[i];
  const responder = useCallback((id: string, op: number) => cambiar((prev) => ({ ...prev, respuestas: { ...prev.respuestas, [id]: op } })), [cambiar]);
  const ir = useCallback((n: number) => { cambiar((prev) => ({ ...prev, actual: Math.min(Math.max(n, 0), total - 1) })); window.scrollTo({ top: 0 }); }, [cambiar, total]);

  // Teclado: 1 a 4 (o A a D) para responder, flechas para moverse.
  useEffect(() => {
    if (!activa || !p) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement)?.closest?.(".pru-calc, input, textarea")) return;
      const k = "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : "abcd".indexOf(e.key.toLowerCase());
      if (e.key.length === 1 && k >= 0 && k < p.opciones.length) responder(p.id, k);
      else if (e.key === "ArrowRight" && g.respuestas[p.id] !== undefined && i < total - 1) ir(i + 1);
      else if (e.key === "ArrowLeft" && i > 0) ir(i - 1);
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [activa, p, g.respuestas, i, total, ir, responder]);

  const respondidas = enCurso ? enCurso.preguntas.filter((x) => g.respuestas[x.id] !== undefined).length : 0;
  const faltan = total - respondidas;
  const estilo = { "--c": info?.color ?? PERFILA.violeta, "--ct": info?.tinta ?? "#4527d1" } as React.CSSProperties;

  if (final && enCurso) return <div className="ins pru" style={estilo}><Informe r={final} prueba={enCurso.prueba} refPrueba={ref} /></div>;

  if (!enCurso || !p) {
    const [t, x] = error ? ["No pudimos cargar la prueba", "Revisa tu conexión. Tus respuestas siguen guardadas en este dispositivo."]
      : !datos ? ["", ""]
      : datos.estado === "terminada" ? ["Esta prueba ya se entregó", "Si ganaste la insignia, está en tu vitrina y en tu CV."]
      : datos.estado === "vencida" ? ["Se acabó el tiempo de esta prueba", "Se cerró antes de entregarla y no cuenta como resultado. Puedes empezar otra: son dos intentos cada 15 días."]
      : ["No encontramos esta prueba", "Revisa el enlace o empieza una prueba nueva."];
    return (
      <div className="ins pru" style={estilo}>
        <header className="pru-cab"><div className="ins-caja pru-cab-fila"><LogoHorizontal className="text-[17px]" /></div></header>
        <main className="ins-caja pru-aviso">
          {!datos && !error ? <Loader2 className="size-9 animate-spin" style={{ color: "var(--violeta)" }} aria-label="Cargando la prueba" /> : (
            <>
              {prueba && <Medalla prueba={prueba} size={120} apagada />}
              <h1 className="ins-t ins-t3">{t}</h1>
              <p>{x}</p>
              {error ? <button type="button" onClick={cargar} className="ins-btn">Intentar de nuevo</button>
                : <Link to="/insignias" search={datos?.estado === "terminada" ? { insignia: ref } : {}} className="ins-btn">Ir a las insignias</Link>}
            </>
          )}
        </main>
      </div>
    );
  }

  const elegida = g.respuestas[p.id];
  const ultima = i === total - 1;
  const conCalc = !!DETALLE[enCurso.prueba].calculadora;
  const reloj = restante === null ? "" : `${Math.floor(restante / 60)}:${String(restante % 60).padStart(2, "0")}`;

  return (
    <div className="ins pru" style={estilo}>
      <header className="pru-cab">
        <div className="ins-caja pru-cab-fila">
          <Medalla prueba={enCurso.prueba} marcas={(respondidas / total) * 16} size={60} />
          <p className="pru-titulo"><b>{info?.nombre}</b><span>Situación {i + 1} de {total}</span></p>
          <p className="pru-datos">
            <b className="pru-reloj" data-poco={restante !== null && restante < 180}><Clock className="size-4" aria-hidden="true" /><span className="sr-only">Tiempo que queda: </span>{reloj}</b>
            <span data-ojo={g.salidas >= SALIDAS_MAX}>Salidas: {g.salidas} de {SALIDAS_MAX}</span>
          </p>
        </div>
        <nav aria-label="Ir a una situación" className="ins-caja pru-nav">
          {enCurso.preguntas.map((x, n) => <button key={x.id} type="button" onClick={() => ir(n)} data-hecha={g.respuestas[x.id] !== undefined} aria-current={n === i ? "step" : undefined} aria-label={`Situación ${n + 1}${g.respuestas[x.id] !== undefined ? ", respondida" : ""}`}><i /></button>)}
        </nav>
      </header>

      <main key={p.id} className="ins-caja pru-situ" data-solo={!p.contexto || undefined}>
        {p.contexto && <div className="pru-material"><Material c={p.contexto} /></div>}
        <section className="pru-pregunta">
          <h1 id="pru-enunciado">{p.enunciado}</h1>
          <div className="ins-opciones" role="radiogroup" aria-labelledby="pru-enunciado">
            {p.opciones.map((op, n) => (
              <button key={n} type="button" role="radio" aria-checked={elegida === n} className="ins-op pru-op" onClick={() => responder(p.id, n)}><span>{op}</span></button>
            ))}
          </div>
          {ultima && faltan > 0 && (
            <p className="pru-faltan">{faltan === 1 ? "Te falta una:" : `Te faltan ${faltan}:`}{" "}
              {enCurso.preguntas.map((x, n) => g.respuestas[x.id] === undefined && <button key={x.id} type="button" onClick={() => ir(n)} aria-label={`Ir a la situación ${n + 1}`}>{n + 1}</button>)}
            </p>
          )}
        </section>
      </main>

      {calc && conCalc && <Calculadora onCerrar={() => setCalc(false)} />}

      <footer className="pru-pie">
        <div className="ins-caja">
          <button type="button" className="ins-enlace" onClick={() => ir(i - 1)} disabled={i === 0}>Anterior</button>
          {conCalc && <button type="button" className="pru-boton-calc" aria-pressed={calc} onClick={() => setCalc((x) => !x)}><Calculator className="size-5" aria-hidden="true" /> <span>Calculadora</span></button>}
          {ultima
            ? <button type="button" className="ins-btn ins-btn-chico" onClick={() => void entregar()} disabled={entregando || faltan > 0}>{entregando ? <><Loader2 className="size-5 animate-spin" /> Calificando</> : "Entregar"}</button>
            : <button type="button" className="ins-btn ins-btn-chico ins-btn-tinta" onClick={() => ir(i + 1)} disabled={elegida === undefined}>Siguiente</button>}
        </div>
      </footer>
    </div>
  );
}
