import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, Copy, Keyboard, Lightbulb, Mic, Play, RotateCcw, Send, Square, Volume2, VolumeX, X } from "lucide-react";

import { GENERALES, POR_ROL, type Pregunta } from "@/lib/entrevista";
import { PIEZAS, analizar, callar, decir, escuchar, hayOido, hayVoz, repregunta, type Analisis, type Dictado, type Marca, type Tema } from "@/lib/entrevista-escucha";
import { contarEntrevista } from "@/lib/entrevista-uso";
import type { Rol } from "@/lib/cv-ayuda";

/**
 * Entrevista en vivo (24 dic 2026). Nexa pregunta en voz alta, escucha, repregunta y enseña sobre las palabras de la persona
 * qué dijo y qué faltó. No usa servicios de pago ni librerías: todo es del navegador. Baja solo cuando alguien la abre.
 */
const K = "enlace-entrevista", KH = "enlace-entrevista-historial";
const leer = <T,>(k: string, vacio: T): T => { try { return (JSON.parse(localStorage.getItem(k) ?? "null") as T) ?? vacio; } catch { return vacio; } };
const poner = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
const LIMITE = 90;

type Modo = "calma" | "real";
type Turno = { q: Pregunta; texto: string; seg: number; analisis: Analisis | null; antes?: Analisis; voz: boolean; audio?: string; repregunta?: string };
type Sesion = { fecha: string; n: number; completas: number };

const COLOR: Record<Marca["pieza"], string> = { contexto: "bg-[#d6e5fd]", accion: "bg-[#c9f0d8]", resultado: "bg-[#ffe48a]", numero: "bg-[#e0d6ff]", pasos: "bg-[#d6e5fd]", motivo: "bg-[#ffe48a]", cifra: "bg-[#c9f0d8]", pregunta: "bg-[#d6e5fd]", muletilla: "underline decoration-[#c27803] decoration-wavy underline-offset-4", duda: "underline decoration-[#c27803] decoration-wavy underline-offset-4" };
const reloj = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Preguntas distintas cada vez: las del puesto van rotando según cuántas prácticas lleva la persona. */
function armar(modo: Modo, rol: Rol | null, temas: Tema[], vuelta: number): Pregunta[] {
  const g = (id: string) => GENERALES.find((x) => x.id === id)!, gira = <T,>(l: T[], n: number) => l.map((_, i) => l[(i + vuelta * n) % l.length]!);
  const n = modo === "calma" ? 1 : 2, propias = [...gira(temas, n).map((t) => t.q), ...gira(rol ? POR_ROL[rol.id] ?? [] : [], n)].slice(0, n);
  const relleno = gira([g("g3"), g("g4"), g("g2")], n).slice(0, n - propias.length);
  return modo === "calma" ? [g("g1"), ...propias, ...relleno, g("g6")] : [g("g1"), ...propias, ...relleno, g("g6"), g("g7"), g("g10")];
}

export default function EnVivo({ rol, temas = [], titulo, una, onCerrar }: { rol: Rol | null; temas?: Tema[]; titulo?: string; una?: Pregunta | null; onCerrar: () => void }) {
  const [fase, setFase] = useState<"sala" | "pregunta" | "nota" | "informe">(una ? "pregunta" : "sala");
  const [modo, setModo] = useState<Modo>("calma");
  const [oido] = useState(hayOido), [conVoz, setConVoz] = useState(hayVoz);
  const [porVoz, setPorVoz] = useState(oido);
  const [turnos, setTurnos] = useState<Turno[]>(una ? [{ q: una, texto: "", seg: 0, analisis: null, voz: false }] : []);
  const [i, setI] = useState(0);
  const [estado, setEstado] = useState<"habla" | "espera" | "oye">("espera");
  const [texto, setTexto] = useState(""), [seg, setSeg] = useState(0), [aviso, setAviso] = useState(""), [pista, setPista] = useState(false);
  const [suelta, setSuelta] = useState(!!una); // práctica de una sola pregunta, o repetir una desde el resumen
  const [previa, setPrevia] = useState<Sesion | null>(null);
  const caja = useRef<HTMLDivElement>(null), dictado = useRef<Dictado | null>(null), parar = useRef<() => void>(() => {}), cinta = useRef<MediaRecorder | null>(null), campo = useRef<HTMLTextAreaElement>(null), titular = useRef<HTMLHeadingElement>(null);
  const audios = useRef<string[]>([]), vivo = useRef(true), cerrar = useRef(onCerrar); cerrar.current = onCerrar;
  const t = turnos[i], q = t?.q, enRe = !!t?.repregunta, dicha = t?.repregunta ?? q?.p ?? "", ingles = q?.id === "t-ingles";

  const soltarMicro = () => { dictado.current?.soltar(); dictado.current = null; const c = cinta.current; cinta.current = null; if (c) { if (c.state !== "inactive") c.stop(); c.stream.getTracks().forEach((x) => x.stop()); } };
  useEffect(() => {
    vivo.current = true;
    const antes = document.activeElement as HTMLElement | null, scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden"; caja.current?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") { cerrar.current(); return; }
      if (e.key !== "Tab" || !caja.current) return;
      const l = [...caja.current.querySelectorAll<HTMLElement>("button:not(:disabled),a[href],textarea,summary,audio")].filter((x) => x.offsetParent), a = l[0], z = l[l.length - 1];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === caja.current)) { e.preventDefault(); z?.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a?.focus(); }
    };
    document.addEventListener("keydown", tecla);
    return () => { vivo.current = false; document.removeEventListener("keydown", tecla); document.body.style.overflow = scroll; parar.current(); callar(); soltarMicro(); audios.current.forEach((u) => URL.revokeObjectURL(u)); antes?.focus?.(); };
  }, []);

  const leerPregunta = (p: string, en: boolean) => { parar.current(); if (!conVoz) { setEstado("espera"); return; } setEstado("habla"); parar.current = decir(p, en ? "en" : "es", () => { if (vivo.current) setEstado((e) => (e === "habla" ? "espera" : e)); }); };
  // Cada pregunta nueva se lee en voz alta. En la práctica de una sola, el toque que la abrió ya dio permiso de sonido.
  useEffect(() => { if (fase !== "pregunta" || !dicha) return; leerPregunta(dicha, ingles); titular.current?.focus({ preventScroll: true }); return () => parar.current(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [fase, i, dicha]);
  useEffect(() => { if (estado !== "oye") return; const x = window.setInterval(() => setSeg((s) => s + 1), 1000); return () => window.clearInterval(x); }, [estado]);
  useEffect(() => { caja.current?.querySelector("[data-rueda]")?.scrollTo({ top: 0 }); }, [fase, i]);

  const cambiar = (k: number, c: Partial<Turno>) => setTurnos((l) => l.map((x, n) => (n === k ? { ...x, ...c } : x)));
  const limpiar = () => { setTexto(""); setSeg(0); setAviso(""); setPista(false); };
  const empezar = () => {
    const h = leer<Sesion[]>(KH, []);
    setPrevia(h[h.length - 1] ?? null);
    setTurnos(armar(modo, rol, temas, h.length).map((x) => ({ q: x, texto: "", seg: 0, analisis: null, voz: false })));
    limpiar(); setSuelta(false); setI(0); setFase("pregunta");
  };

  /** Tu propia grabación, para oírte. Solo en computadora: en el celular el micrófono no se puede usar para dos cosas a la vez. */
  const grabar = async () => {
    if (/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || navigator.maxTouchPoints > 1 || !navigator.mediaDevices || typeof MediaRecorder === "undefined") return;
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!vivo.current || !dictado.current) { s.getTracks().forEach((x) => x.stop()); return; }
      const r = new MediaRecorder(s), partes: Blob[] = [], k = i;
      r.ondataavailable = (e) => { if (e.data.size) partes.push(e.data); };
      r.onstop = () => { s.getTracks().forEach((x) => x.stop()); if (!vivo.current || !partes.length) return; const u = URL.createObjectURL(new Blob(partes, { type: r.mimeType })); audios.current.push(u); cambiar(k, { audio: u }); };
      cinta.current = r; r.start();
    } catch { /* sin grabación: la práctica sigue igual */ }
  };
  const hablar = () => {
    parar.current(); callar(); setAviso("");
    const d = escuchar({ lang: ingles ? "en-US" : "es-DO", previo: texto, onTexto: setTexto, onFin: () => { dictado.current = null; const c = cinta.current; cinta.current = null; if (c && c.state !== "inactive") c.stop(); setEstado("espera"); }, onError: (a) => { setAviso(a); setPorVoz(false); } });
    if (!d) { setAviso("Este navegador no puede escucharte. Escribe tu respuesta."); setPorVoz(false); setEstado("espera"); return; }
    dictado.current = d; setEstado("oye"); contarEntrevista("voz", rol?.id); if (!enRe) void grabar();
  };
  const terminarDeHablar = () => dictado.current?.parar();

  const seguir = () => {
    limpiar();
    if (suelta) { if (una) { onCerrar(); return; } setSuelta(false); setFase("informe"); return; }
    if (i < turnos.length - 1) { setI(i + 1); setFase("pregunta"); return; }
    contarEntrevista("termino", rol?.id);
    setFase("informe");
    const con = turnos.filter((x) => x.analisis);
    poner(KH, [...leer<Sesion[]>(KH, []), { fecha: new Date().toISOString(), n: con.length, completas: con.filter((x) => !x.analisis!.faltan.length).length }].slice(-20));
  };
  const enviar = () => {
    if (!t || !texto.trim()) return;
    const todo = enRe ? `${t.texto}${/[.!?]$/.test(t.texto) ? "" : "."} ${texto.trim()}` : texto.trim(), s = (enRe ? t.seg : 0) + seg, a = analizar(t.q, todo, s);
    if (a.palabras >= 15) contarEntrevista("respondio", rol?.id);
    poner(K, { ...leer<Record<string, string>>(K, {}), [t.q.id]: todo });
    // En la entrevista real, Nexa repregunta una vez por respuesta y como mucho en tres.
    const re = modo === "real" && !suelta && !enRe && turnos.filter((x) => x.repregunta).length < 3 ? repregunta(a) : null;
    cambiar(i, { texto: todo, seg: s, analisis: a, voz: t.voz || seg > 0, ...(re ? { repregunta: re } : {}) });
    if (re) { limpiar(); return; }
    if (modo === "calma" || suelta) { limpiar(); setFase("nota"); return; }
    seguir2();
  };
  // El último turno aún no está en `turnos` cuando se envía: se pasa al resumen en el siguiente dibujo.
  const [pase, setPase] = useState(0);
  const seguir2 = () => setPase((x) => x + 1);
  useEffect(() => { if (pase) seguir(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [pase]);

  const repetir = (k = i, desdeResumen = false) => { contarEntrevista("repitio", rol?.id); const x = turnos[k]!; cambiar(k, { antes: x.analisis ?? undefined, repregunta: undefined, texto: "", seg: 0, audio: undefined }); limpiar(); if (desdeResumen) { setSuelta(true); setI(k); } setFase("pregunta"); };
  const saltar = () => { cambiar(i, { analisis: t?.analisis ?? null }); if (enRe) { if (suelta || modo === "calma") setFase("nota"); else seguir2(); } else seguir2(); };

  const cara: Animo = fase === "informe" ? "feliz" : fase === "nota" ? "feliz" : estado;
  return (
    <div className="no-print fixed inset-0 z-[70] bg-[#0a2f5c] text-white" role="dialog" aria-modal="true" aria-label="Practicar entrevista en vivo" data-nexa-no>
      <div ref={caja} tabIndex={-1} className="mx-auto flex h-[100dvh] max-w-5xl flex-col outline-none">
        <header className="flex items-center gap-3 px-4 py-3 sm:px-6">
          {fase === "pregunta" || fase === "nota"
            ? <div className="flex flex-1 items-center gap-3"><span className="text-sm font-bold tabular-nums text-white/80">{suelta ? "Una pregunta" : `${i + 1} de ${turnos.length}`}</span>{!suelta && <span className="flex flex-1 gap-1.5 sm:max-w-xs" aria-hidden="true">{turnos.map((x, n) => <span key={x.q.id} className={`h-1.5 flex-1 rounded-full ${n < i ? "bg-[#7ee2a8]" : n === i ? "bg-[#ffd84d]" : "bg-white/20"}`} />)}</span>}</div>
            : <p className="flex-1 truncate font-bold">{titulo ?? (rol ? rol.nombre.split(" / ")[0] : "Entrevista en vivo")}</p>}
          {hayVoz() && fase !== "informe" && <button type="button" onClick={() => { if (conVoz) { parar.current(); callar(); setEstado((e) => (e === "habla" ? "espera" : e)); } setConVoz(!conVoz); }} aria-pressed={conVoz} aria-label={conVoz ? "Quitar la voz de Nexa" : "Poner la voz de Nexa"} className="grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20">{conVoz ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}</button>}
          <button type="button" onClick={onCerrar} aria-label="Cerrar la práctica" className="grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"><X className="size-5" /></button>
        </header>

        <div data-rueda className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-6 sm:px-6">
          {fase === "sala" && (
            <div className="ent-sale m-auto grid w-full max-w-3xl gap-6 py-4 md:grid-cols-[11rem_1fr] md:items-center md:gap-10">
              <Cara animo="feliz" className="mx-auto w-24 md:w-44" />
              <div>
                <h2 className="text-balance text-center text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl md:text-left">Soy Nexa. Hoy te entrevisto yo.</h2>
                <p className="mt-3 text-center text-lg text-white/85 md:text-left">{temas.length ? "Leí lo que pide la vacante. Te voy a preguntar por esto:" : "Te pregunto, me contestas y te digo qué se entendió y qué faltó."}</p>
                {temas.length > 0 && <p className="mt-3 flex flex-wrap justify-center gap-2 md:justify-start">{temas.slice(0, 6).map((x) => <span key={x.k} className="rounded-full bg-[#e0d6ff] px-3.5 py-1.5 text-sm font-bold text-[#0a2f5c]">{x.k}</span>)}</p>}
                <div role="radiogroup" aria-label="Cómo quieres practicar" className="mt-6 grid gap-3 sm:grid-cols-2">
                  {([["calma", "Con calma", "3 preguntas. Te ayudo después de cada una."], ["real", "Como la de verdad", "6 preguntas, con repreguntas. El resumen sale al final."]] as const).map(([v, a, b]) => (
                    <button key={v} type="button" role="radio" aria-checked={modo === v} onClick={() => setModo(v)} className={`rounded-2xl p-4 text-left transition ${modo === v ? "bg-white text-[#0a2f5c]" : "bg-white/10 hover:bg-white/15"}`}><span className="flex items-center justify-between gap-2 text-lg font-extrabold">{a}{modo === v && <Check className="size-5 text-[#1d6ff2]" aria-hidden="true" />}</span><span className={`mt-1 block text-[15px] leading-snug ${modo === v ? "text-[#3b4a63]" : "text-white/80"}`}>{b}</span></button>
                  ))}
                </div>
                <button type="button" onClick={empezar} className="fx-btn mt-6 flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#ffd84d] px-8 text-lg font-extrabold text-[#0a2f5c] sm:w-auto">Empezar <ArrowRight className="size-5" aria-hidden="true" /></button>
                <Privado oido={oido} />
              </div>
            </div>
          )}

          {fase === "pregunta" && t && (
            <div key={`${i}-${enRe}`} className="ent-sale mx-auto flex w-full max-w-2xl flex-1 flex-col">
              <div className="flex items-end gap-3 pt-2 sm:gap-5 sm:pt-6">
                <Cara animo={cara} className="w-16 shrink-0 sm:w-28" />
                <div className="relative flex-1 rounded-3xl rounded-bl-md bg-white p-5 text-[#0a2f5c] sm:p-7">
                  {enRe && <p className="mb-1 text-sm font-bold text-[#5b3fc4]">Nexa te repregunta</p>}
                  <h2 ref={titular} tabIndex={-1} lang={ingles ? "en" : "es"} className="text-balance text-xl font-extrabold leading-snug outline-none sm:text-3xl sm:leading-tight">{dicha}</h2>
                  {conVoz && estado !== "oye" && <button type="button" onClick={() => leerPregunta(dicha, ingles)} className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[#1557c4]"><RotateCcw className="size-4" aria-hidden="true" /> Oír otra vez</button>}
                </div>
              </div>

              {(modo === "calma" || suelta) && !enRe && (pista
                ? <p className="ent-sale mt-4 rounded-2xl bg-[#ffe48a] p-4 leading-relaxed text-[#0a2f5c]"><b>Pista.</b> {q!.como}</p>
                : <button type="button" onClick={() => setPista(true)} className="mt-3 inline-flex min-h-11 items-center gap-2 self-center px-3 font-bold text-[#ffd84d]"><Lightbulb className="size-4" aria-hidden="true" /> Dame una pista</button>)}

              <div className="mt-4 flex flex-1 flex-col justify-end sm:mt-10 sm:justify-start">
                {porVoz ? <>
                  {(texto || estado === "oye") && <div className="max-h-44 min-h-20 overflow-y-auto rounded-2xl bg-white/10 p-4 text-lg leading-relaxed" ref={(e) => { if (e && estado === "oye") e.scrollTop = e.scrollHeight; }}>
                    {estado !== "oye" && texto ? <textarea value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Lo que se entendió. Puedes corregirlo." rows={4} className="w-full resize-none bg-transparent outline-none" /> : texto || <span className="text-white/60">Te escucho…</span>}
                  </div>}
                  <div className="mt-5 flex flex-col items-center gap-3">
                    {texto && estado !== "oye" ? <div className="flex w-full flex-wrap justify-center gap-3">
                      <button type="button" onClick={hablar} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold hover:bg-white/20"><Mic className="size-5" aria-hidden="true" /> Seguir hablando</button>
                      <button type="button" onClick={enviar} className="fx-btn inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-7 font-extrabold text-[#0a2f5c]">Listo <ArrowRight className="size-5" aria-hidden="true" /></button>
                    </div> : <>
                      <button type="button" onClick={estado === "oye" ? terminarDeHablar : hablar} aria-label={estado === "oye" ? "Terminé de responder" : "Responder hablando"} className={`relative grid size-24 place-items-center rounded-full text-[#0a2f5c] ${estado === "oye" ? "bg-white" : "fx-btn bg-[#ffd84d]"}`}>
                        {estado === "oye" && <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute -inset-2.5 -rotate-90"><circle cx="50" cy="50" r="46" fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="5" /><circle cx="50" cy="50" r="46" fill="none" stroke={seg > LIMITE ? "#ff9b7a" : "#ffd84d"} strokeWidth="5" strokeLinecap="round" strokeDasharray="289" strokeDashoffset={289 * (1 - Math.min(1, seg / LIMITE))} style={{ transition: "stroke-dashoffset 1s linear" }} /></svg>}
                        {estado === "oye" ? <Square className="size-8 fill-current" /> : <Mic className="size-10" />}
                      </button>
                      <p className="mt-1 min-h-6 text-center font-semibold tabular-nums" aria-live="off">{estado === "oye" ? (seg > LIMITE ? `${reloj(seg)} · Ve cerrando la idea` : `${reloj(seg)} · Toca cuando termines`) : "Toca y responde"}</p>
                    </>}
                  </div>
                </> : <>
                  {aviso && <p role="status" className="mb-3 rounded-2xl bg-[#ffe48a] p-3.5 font-semibold text-[#0a2f5c]">{aviso}</p>}
                  <textarea ref={campo} value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Tu respuesta" rows={5} lang={ingles ? "en" : "es"} placeholder="Escríbela como la dirías hablando." className="w-full rounded-2xl bg-white p-4 text-lg leading-relaxed text-[#0a2f5c] outline-none placeholder:text-[#5b6b84] focus:ring-4 focus:ring-[#ffd84d]/60" />
                  <button type="button" onClick={enviar} disabled={!texto.trim()} className="fx-btn mt-3 inline-flex min-h-12 items-center justify-center gap-2 self-end rounded-xl bg-[#ffd84d] px-7 font-extrabold text-[#0a2f5c] disabled:opacity-50">Listo <ArrowRight className="size-5" aria-hidden="true" /></button>
                </>}
                {estado !== "oye" && <div className="mt-4 flex justify-center gap-2 text-[15px] font-bold text-white/85">
                  {oido && <button type="button" onClick={() => { setPorVoz(!porVoz); setAviso(""); if (porVoz) { parar.current(); callar(); setEstado("espera"); window.setTimeout(() => campo.current?.focus(), 50); } }} className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 hover:bg-white/10">{porVoz ? <><Keyboard className="size-4" aria-hidden="true" /> Escribir</> : <><Mic className="size-4" aria-hidden="true" /> Hablar</>}</button>}
                  {!una && <button type="button" onClick={saltar} className="min-h-11 rounded-lg px-3 hover:bg-white/10">Saltar</button>}
                </div>}
                {una && <Privado oido={oido && porVoz} />}
              </div>
            </div>
          )}

          {fase === "nota" && t?.analisis && (
            <div className="ent-sale mx-auto w-full max-w-2xl py-2">
              <div className="flex items-center gap-4"><Cara animo="feliz" className="w-16 shrink-0 sm:w-20" /><h2 className="text-balance text-2xl font-extrabold leading-tight sm:text-3xl">{t.antes ? avance(t.antes, t.analisis) : t.analisis.faltan.length > 1 || t.analisis.mejora?.id === "corta" ? "Buen comienzo. Vamos a completarla." : t.analisis.mejora ? "Vas bien. Te falta un detalle." : "Esa respuesta está lista."}</h2></div>
              <div className="mt-5 rounded-3xl bg-white p-5 text-[#0a2f5c] sm:p-7"><Nota t={t} /></div>
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" onClick={() => repetir()} className={`fx-btn inline-flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 font-extrabold ${t.analisis.mejora ? "bg-[#ffd84d] text-[#0a2f5c]" : "bg-white/10"}`}><RotateCcw className="size-5 shrink-0" aria-hidden="true" /> Decirla otra vez</button>
                <button type="button" onClick={seguir} className={`fx-btn inline-flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 font-extrabold ${t.analisis.mejora ? "bg-white/10" : "bg-[#ffd84d] text-[#0a2f5c]"}`}>{suelta ? (una ? "Terminar" : "Volver al resumen") : i < turnos.length - 1 ? "Siguiente" : "Ver mi resumen"} <ArrowRight className="size-5 shrink-0" aria-hidden="true" /></button>
              </div>
            </div>
          )}

          {fase === "informe" && <Informe turnos={turnos} previa={previa} rol={rol} onRepetir={(k) => repetir(k, true)} onOtra={() => { limpiar(); setSuelta(false); setFase("sala"); }} />}
        </div>
      </div>
    </div>
  );
}

function Privado({ oido }: { oido: boolean }) {
  return <p className="mt-4 text-center text-sm leading-relaxed text-white/75 md:text-left">{oido ? "Para pasar tu voz a texto se usa el servicio de tu navegador (de Google, Apple o Microsoft). Enlace Laboral no recibe tu voz ni tus respuestas." : "Tus respuestas se quedan en este equipo. Enlace Laboral no las recibe."}</p>;
}

function avance(a: Analisis, b: Analisis): string {
  const gano = a.faltan.filter((p) => !b.faltan.includes(p));
  if (gano.length) return `Ahora sí. Antes faltaba «${PIEZAS[gano[0]!].toLowerCase()}».`;
  if (a.mejora && !b.mejora) return "Mucho mejor. Quedó lista.";
  return b.mejora ? "Ya suena más tuya. Queda un detalle." : "Quedó lista.";
}

/** La respuesta de la persona con lo que dijo marcado encima. */
function Subrayada({ texto, marcas }: { texto: string; marcas: Marca[] }) {
  const out: ReactNode[] = []; let k = 0;
  marcas.forEach((m) => { if (m.a < k) return; out.push(texto.slice(k, m.a), <mark key={m.a} className={`rounded px-0.5 text-inherit ${m.pieza === "muletilla" || m.pieza === "duda" ? "bg-transparent" : ""} ${COLOR[m.pieza]}`}>{texto.slice(m.a, m.b)}</mark>); k = m.b; });
  return <p className="text-lg leading-relaxed">{out}{texto.slice(k)}</p>;
}

function Nota({ t }: { t: Turno }) {
  const a = t.analisis!;
  return <>
    {[...a.tiene, ...a.faltan].length > 0 && <ul className="mb-4 flex flex-wrap gap-2">
      {a.tiene.map((p) => <li key={p} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold ${COLOR[p]}`}><Check className="size-4" aria-hidden="true" /> {PIEZAS[p]}<span className="sr-only"> (lo dijiste)</span></li>)}
      {a.faltan.map((p) => <li key={p} className="rounded-full border-2 border-dashed border-[#b9c5d6] px-3 py-1 text-sm font-bold text-[#4a5a74]"><span className="sr-only">Falta: </span>{PIEZAS[p]}</li>)}
    </ul>}
    <Subrayada texto={t.texto} marcas={a.marcas} />
    {t.audio && <div className="mt-4"><p className="mb-1.5 flex items-center gap-1.5 text-sm font-bold"><Play className="size-4" aria-hidden="true" /> Escúchate</p><audio controls src={t.audio} className="h-11 w-full" /></div>}
    <p className="mt-5 flex gap-2.5 text-[#0f5c34]"><Check className="mt-1 size-5 shrink-0" aria-hidden="true" /><span className="font-semibold">{a.bien}</span></p>
    {a.mejora && <div className="mt-4 rounded-2xl bg-[#ece6ff] p-4"><p className="text-lg font-extrabold">{a.mejora.t}</p><p className="mt-1 leading-relaxed">{a.mejora.d}</p>{a.mejora.frase && <p className="mt-3 rounded-xl bg-white px-4 py-3 font-semibold">«{a.mejora.frase}»</p>}</div>}
  </>;
}

function Informe({ turnos, previa, rol, onRepetir, onOtra }: { turnos: Turno[]; previa: Sesion | null; rol: Rol | null; onRepetir: (k: number) => void; onOtra: () => void }) {
  const [copiado, setCopiado] = useState(false);
  const con = turnos.filter((x) => x.analisis), completas = con.filter((x) => !x.analisis!.faltan.length).length;
  const { clave, veces } = useMemo(() => {
    const m = new Map<string, { a: Analisis; n: number }>(); con.forEach((x) => { const e = x.analisis!.mejora; if (e) m.set(e.id, { a: x.analisis!, n: (m.get(e.id)?.n ?? 0) + 1 }); });
    const [p] = [...m.values()].sort((a, b) => b.n - a.n); return { clave: p?.a.mejora ?? null, veces: p?.n ?? 0 };
  }, [con]);
  const mejor = [...con].sort((a, b) => a.analisis!.faltan.length - b.analisis!.faltan.length || b.analisis!.tiene.length - a.analisis!.tiene.length)[0];
  const ritmos = con.map((x) => x.analisis!.ritmo).filter((x): x is number => x !== null), ritmo = ritmos.length ? Math.round(ritmos.reduce((a, b) => a + b, 0) / ritmos.length) : null;
  const mul = new Map<string, number>(); con.forEach((x) => x.analisis!.muletillas.forEach((m) => mul.set(m.t, (mul.get(m.t) ?? 0) + m.n)));
  const top = [...mul].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const copiar = async () => { const x = con.map((c) => `${c.q.p}\n${c.texto}`).join("\n\n"); try { await navigator.clipboard.writeText(x); setCopiado(true); contarEntrevista("copio", rol?.id); window.setTimeout(() => setCopiado(false), 2000); } catch { window.prompt("Copia tus respuestas", x); } };
  const paraOtro = `Ayúdame a practicar mi entrevista. Hazme estas preguntas y fíjate si doy un ejemplo y digo en qué terminó:\n\n${turnos.map((x, k) => `${k + 1}. ${x.q.p}`).join("\n")}\n\nEstán en enlacelaboralrd.com/entrevista`;
  if (!con.length) return <div className="m-auto max-w-md text-center"><Cara animo="espera" className="mx-auto w-28" /><h2 className="mt-4 text-3xl font-extrabold">Esta vez no respondiste ninguna</h2><p className="mt-2 text-lg text-white/85">Prueba con calma. Son 3 preguntas y te ayudo en cada una.</p><button type="button" onClick={onOtra} className="fx-btn mt-6 min-h-12 rounded-xl bg-[#ffd84d] px-7 font-extrabold text-[#0a2f5c]">Intentarlo</button></div>;
  return (
    <div className="ent-sale mx-auto w-full max-w-4xl py-2">
      <div className="flex items-center gap-4 sm:gap-6"><Cara animo="feliz" className="w-20 shrink-0 sm:w-28" /><div><h2 className="text-balance text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{completas === con.length ? "Respondiste completo en todas." : completas ? `${completas} de ${con.length} respuestas salieron completas.` : "Ya hiciste la más difícil: la primera vez."}</h2>{previa && previa.n > 0 && <p className="mt-2 text-white/85">La vez pasada fueron {previa.completas} de {previa.n}.</p>}</div></div>
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {mejor && <section className="rounded-3xl bg-[#c9f0d8] p-5 text-[#0a2f5c]"><h3 className="font-extrabold">Tu mejor respuesta</h3><p className="mt-1.5 text-lg font-bold leading-snug">{mejor.q.p}</p><p className="mt-1.5 leading-relaxed">{mejor.analisis!.bien}</p></section>}
        {clave ? <section className="rounded-3xl bg-[#e0d6ff] p-5 text-[#0a2f5c]"><h3 className="font-extrabold">Practica esto primero</h3><p className="mt-1.5 text-lg font-bold leading-snug">{clave.t}</p><p className="mt-1.5 leading-relaxed">{clave.d}{veces > 1 ? ` Te pasó en ${veces} respuestas.` : ""}</p></section>
          : <section className="rounded-3xl bg-[#e0d6ff] p-5 text-[#0a2f5c]"><h3 className="font-extrabold">Lo que sigue</h3><p className="mt-1.5 text-lg font-bold leading-snug">Repítelas mañana sin mirar</p><p className="mt-1.5 leading-relaxed">Así dejan de sonar aprendidas.</p></section>}
      </div>
      {(ritmo !== null || top.length > 0) && <p className="mt-3 rounded-3xl bg-white/10 p-5 leading-relaxed">{ritmo !== null && <>Hablaste a unas <b>{ritmo} palabras por minuto</b>{ritmo > 195 ? ", bastante rápido" : ritmo < 85 ? ", con calma" : ", un ritmo cómodo"}. </>}{top.length > 0 && <>Lo que más repetiste: {top.map(([x, n], k) => <span key={x}>{k ? ", " : ""}<b>«{x}»</b> ({n})</span>)}.</>}</p>}
      <h3 className="mt-8 text-xl font-extrabold">Tus respuestas</h3>
      <ul className="mt-3 space-y-2.5">{turnos.map((x, k) => <li key={x.q.id} className="overflow-hidden rounded-2xl bg-white text-[#0a2f5c]">
        {x.analisis ? <details className="group"><summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 font-bold [&::-webkit-details-marker]:hidden"><span className={`grid size-7 shrink-0 place-items-center rounded-full ${x.analisis.faltan.length ? "bg-[#ffe48a]" : "bg-[#c9f0d8]"}`} aria-hidden="true">{x.analisis.faltan.length ? <Lightbulb className="size-4" /> : <Check className="size-4" />}</span><span className="flex-1">{x.q.p}</span><ChevronDown className="size-5 shrink-0 transition group-open:rotate-180" aria-hidden="true" /></summary><div className="border-t border-[#e3e9f2] p-4 sm:p-6"><Nota t={x} /><button type="button" onClick={() => onRepetir(k)} className="fx-btn mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0a2f5c] px-5 font-bold text-white"><RotateCcw className="size-4" aria-hidden="true" /> Decirla otra vez</button></div></details>
          : <div className="flex min-h-14 items-center gap-3 px-4 py-2"><span className="flex-1 font-bold text-[#4a5a74]">{x.q.p}</span><button type="button" onClick={() => onRepetir(k)} className="min-h-11 shrink-0 px-2 font-bold text-[#1557c4] hover:underline">Responderla</button></div>}
      </li>)}</ul>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={onOtra} className="fx-btn inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c]"><RotateCcw className="size-5" aria-hidden="true" /> Otra entrevista</button>
        <button type="button" onClick={() => void copiar()} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold hover:bg-white/20">{copiado ? <Check className="size-5" aria-hidden="true" /> : <Copy className="size-5" aria-hidden="true" />} {copiado ? "Copiadas" : "Copiar mis respuestas"}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(paraOtro)}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold hover:bg-white/20"><Send className="size-5" aria-hidden="true" /> Que alguien me pregunte</a>
      </div>
      <p className="mt-5 text-sm leading-relaxed text-white/75">Esta revisión es automática: busca palabras, no entiende la historia como una persona. Úsala como guía.</p>
    </div>
  );
}

/* ---------- Nexa, dibujada en SVG: habla, espera, escucha y se alegra ---------- */
type Animo = "habla" | "espera" | "oye" | "feliz";
function Cara({ animo, className = "" }: { animo: Animo; className?: string }) {
  return (
    <svg viewBox="0 0 100 92" aria-hidden="true" focusable="false" data-animo={animo} className={`nx-cara block h-auto overflow-visible ${className}`}>
      <line x1="50" y1="22" x2="50" y2="9" stroke="#8ec1ff" strokeWidth="3.6" strokeLinecap="round" />
      <circle className="nx-senal" cx="50" cy="7" r="6" fill="none" stroke="#ffd84d" strokeWidth="2" /><circle cx="50" cy="7" r="6" fill="#ffd84d" />
      <rect x="1" y="42" width="13" height="25" rx="6.5" fill="#8ec1ff" /><rect x="86" y="42" width="13" height="25" rx="6.5" fill="#8ec1ff" />
      <rect x="8" y="20" width="84" height="68" rx="27" fill="#1d6ff2" stroke="#fff" strokeWidth="2.5" /><rect x="17" y="30" width="66" height="48" rx="18" fill="#071f40" />
      {animo === "feliz" ? <g fill="none" stroke="#8ec1ff" strokeWidth="4" strokeLinecap="round"><path d="M31 52 Q37 42 43 52" /><path d="M57 52 Q63 42 69 52" /><path d="M39 62 Q50 73 61 62" /></g>
        : <><g className="nx-ojos" fill="#8ec1ff"><rect x="31" y="41" width="12" height="17" rx="6" /><rect x="57" y="41" width="12" height="17" rx="6" /></g>
          {animo === "habla" ? <ellipse className="nx-boca" cx="50" cy="68" rx="7" ry="4.5" fill="#8ec1ff" /> : animo === "oye" ? <g className="nx-ondas" fill="#ffd84d">{[38, 44, 50, 56, 62].map((x, n) => <rect key={x} x={x - 1.5} y="63" width="3" height="9" rx="1.5" style={{ animationDelay: `${n * -.17}s` }} />)}</g> : <path d="M42 66 Q50 72 58 66" fill="none" stroke="#8ec1ff" strokeWidth="3.4" strokeLinecap="round" />}</>}
    </svg>
  );
}
