import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronDown, ClipboardPaste, Copy, FileText, HandCoins, Keyboard, Lightbulb, Mic, Phone, PhoneOff, Play, RotateCcw, Send, Square, Volume2, VolumeX, X } from "lucide-react";

import { Cara, Nexa, type Animo } from "@/components/entrevista/Nexa";
import { POR_ROL, type Pregunta } from "@/lib/entrevista";
import { PIEZAS, analizar, callar, decir, escuchar, hayOido, hayVoz, prepararVoces, repregunta, temasDe, type Analisis, type Dictado, type Marca, type Tema } from "@/lib/entrevista-escucha";
import { DESPEDIDA, SALUDOS, armar, puente } from "@/lib/entrevista-guion";
import { MOLDES } from "@/lib/entrevista-preparar";
import { contar, guardarPrep, historiaLista, usePrep } from "@/lib/entrevista-prep";
import { sonarTimbre } from "@/lib/timbre";
import { RESERVA_ACTIVA, RESERVA_URL } from "@/lib/reserva-flag";
import { contarEntrevista } from "@/lib/entrevista-uso";
import type { Rol } from "@/lib/cv-ayuda";

/**
 * Entrevista en vivo (24 dic 2026). Nexa pregunta en voz alta, escucha, repregunta y enseña sobre las palabras de la persona
 * qué dijo y qué faltó. No usa servicios de pago ni librerías: todo es del navegador. Baja solo cuando alguien la abre.
 */
const K = "enlace-entrevista", KH = "enlace-entrevista-historial";
const leer = <T,>(k: string, vacio: T): T => { try { return (JSON.parse(localStorage.getItem(k) ?? "null") as T) ?? vacio; } catch { return vacio; } };
const poner = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
/** Cuánto conviene hablar como mucho. En una llamada de filtro se espera más corto. */
const LIMITES = { calma: 90, filtro: 60, real: 90 };
const MODOS = [
  { id: "calma", t: "Con calma", n: "3 preguntas", d: "Te ayudo después de cada una." },
  { id: "filtro", t: "Llamada de filtro", n: "5 preguntas cortas", d: "Te suena el teléfono y contestas." },
  { id: "real", t: "Entrevista completa", n: "7 preguntas", d: "Con repreguntas y resumen al final." },
] as const;

/** Lo que ya existe en la página (nervios, salario, derechos…) para usarlo sin salir de la práctica. */
export type Ayuda = { id: string; t: string; I: typeof Mic };
type Modo = (typeof MODOS)[number]["id"];
type Turno = { q: Pregunta; texto: string; seg: number; analisis: Analisis | null; antes?: Analisis; voz: boolean; audio?: string; repregunta?: { t: string; ingles?: boolean } };
type Sesion = { fecha: string; n: number; completas: number; modo?: Modo };

const COLOR: Record<Marca["pieza"], string> = { contexto: "bg-[#d6e5fd]", accion: "bg-[#c9f0d8]", resultado: "bg-[#ffe48a]", numero: "bg-[#e0d6ff]", pasos: "bg-[#d6e5fd]", motivo: "bg-[#ffe48a]", cifra: "bg-[#c9f0d8]", pregunta: "bg-[#d6e5fd]", muletilla: "underline decoration-[#c27803] decoration-wavy underline-offset-4", duda: "underline decoration-[#c27803] decoration-wavy underline-offset-4" };
const ORDEN = Object.keys(PIEZAS);
const reloj = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function EnVivo({ rol, temas: deVacante = [], titulo, una, ayudas = [], panelDe, onAyuda, onHoja, onCerrar }: { rol: Rol | null; temas?: Tema[]; titulo?: string; una?: Pregunta | null; ayudas?: Ayuda[]; panelDe?: (id: string, ir: (id: string) => void) => ReactNode; onAyuda?: (id: string | null) => void; onHoja?: () => void; onCerrar: () => void }) {
  const [fase, setFase] = useState<"sala" | "llamada" | "pregunta" | "nota" | "informe">(una ? "pregunta" : "sala");
  const [modo, setModo] = useState<Modo>("calma");
  const examen = modo !== "calma", LIMITE = LIMITES[modo]; // en examen Nexa no ayuda hasta el final
  const prep = usePrep(), [pegar, setPegar] = useState(false);
  const temas = useMemo(() => (deVacante.length ? deVacante : prep.pide ? temasDe({ titulo: "", requisitos: [prep.pide] }) : []), [deVacante, prep.pide]);
  const [primera, setPrimera] = useState(rol?.id === "primer");
  const [antes, setAntes] = useState(""); // lo que Nexa dice antes de preguntar: el saludo o cómo recibió la respuesta anterior
  const [oido] = useState(hayOido), [conVoz, setConVoz] = useState(hayVoz);
  const [porVoz, setPorVoz] = useState(oido);
  const [turnos, setTurnos] = useState<Turno[]>(una ? [{ q: una, texto: "", seg: 0, analisis: null, voz: false }] : []);
  const [i, setI] = useState(0);
  const [estado, setEstado] = useState<"habla" | "espera" | "oye">("espera");
  const [texto, setTexto] = useState(""), [seg, setSeg] = useState(0), [aviso, setAviso] = useState(""), [pista, setPista] = useState(false);
  const [ayuda, setAyuda] = useState<string | null>(null);
  const verAyuda = (x: string | null) => { const id = x || null; parar.current(); callar(); setEstado("espera"); setAyuda(id); onAyuda?.(id); requestAnimationFrame(() => caja.current?.querySelector("[data-rueda]")?.scrollTo({ top: 0 })); };
  const [suelta, setSuelta] = useState(!!una); // práctica de una sola pregunta, o repetir una desde el resumen
  const [previa, setPrevia] = useState<Sesion | null>(null);
  const caja = useRef<HTMLDivElement>(null), dictado = useRef<Dictado | null>(null), parar = useRef<() => void>(() => {}), cinta = useRef<MediaRecorder | null>(null), campo = useRef<HTMLTextAreaElement>(null), titular = useRef<HTMLHeadingElement>(null);
  const audios = useRef<string[]>([]), vivo = useRef(true), cerrar = useRef(onCerrar); cerrar.current = onCerrar;
  const t = turnos[i], q = t?.q, enRe = !!t?.repregunta, dicha = t?.repregunta?.t ?? q?.p ?? "", ingles = enRe ? !!t?.repregunta?.ingles : q?.id === "t-ingles";

  const soltarMicro = () => { dictado.current?.soltar(); dictado.current = null; const c = cinta.current; cinta.current = null; if (c) { if (c.state !== "inactive") c.stop(); c.stream.getTracks().forEach((x) => x.stop()); } };
  useEffect(() => {
    vivo.current = true; prepararVoces();
    const antes = document.activeElement as HTMLElement | null, scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden"; caja.current?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") { cerrar.current(); return; }
      if (e.key !== "Tab" || !caja.current) return;
      const l = [...caja.current.querySelectorAll<HTMLElement>("button:not(:disabled),a[href],input,textarea,summary,audio")].filter((x) => x.offsetParent), a = l[0], z = l[l.length - 1];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === caja.current)) { e.preventDefault(); z?.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a?.focus(); }
    };
    document.addEventListener("keydown", tecla);
    return () => { vivo.current = false; document.removeEventListener("keydown", tecla); document.body.style.overflow = scroll; parar.current(); callar(); soltarMicro(); audios.current.forEach((u) => URL.revokeObjectURL(u)); antes?.focus?.(); };
  }, []);

  const leerPregunta = (p: string[], en: boolean) => { parar.current(); if (!conVoz) { setEstado("espera"); return; } setEstado("habla"); parar.current = decir(p, en ? "en" : "es", () => { if (vivo.current) setEstado((e) => (e === "habla" ? "espera" : e)); }); };
  // Cada pregunta nueva se lee en voz alta. En la práctica de una sola, el toque que la abrió ya dio permiso de sonido.
  useEffect(() => { if (fase !== "pregunta" || !dicha) return; leerPregunta(ingles || enRe || !antes ? [dicha] : [antes, dicha], ingles); titular.current?.focus({ preventScroll: true }); return () => parar.current(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [fase, i, dicha]);
  useEffect(() => { if (estado !== "oye") return; const x = window.setInterval(() => setSeg((s) => s + 1), 1000); return () => window.clearInterval(x); }, [estado]);
  useEffect(() => { caja.current?.querySelector("[data-rueda]")?.scrollTo({ top: 0 }); }, [fase, i]);

  /* La llamada de filtro: suena, la persona contesta y corre el tiempo hasta que alguien cuelga. */
  const [ocupado, setOcupado] = useState(false), [enLlamada, setEnLlamada] = useState(0);
  const llamada = modo === "filtro" && !suelta, hablando = llamada && fase === "pregunta";
  useEffect(() => { if (fase !== "llamada" || ocupado) return; return sonarTimbre(!conVoz); }, [fase, ocupado, conVoz]);
  useEffect(() => { if (!hablando) return; const x = window.setInterval(() => setEnLlamada((s) => s + 1), 1000); return () => window.clearInterval(x); }, [hablando]);
  useEffect(() => { if (fase === "llamada") titular.current?.focus({ preventScroll: true }); }, [fase, ocupado]);
  const colgar = () => { parar.current(); callar(); soltarMicro(); setEstado("espera"); limpiar(); if (turnos.some((x) => x.analisis)) terminar(false); else setFase("sala"); };

  const cambiar = (k: number, c: Partial<Turno>) => setTurnos((l) => l.map((x, n) => (n === k ? { ...x, ...c } : x)));
  const limpiar = () => { setTexto(""); setSeg(0); setAviso(""); setPista(false); };
  const empezar = () => {
    const h = leer<Sesion[]>(KH, []);
    setPrevia(h[h.length - 1] ?? null);
    setTurnos(armar({ real: modo === "real", filtro: modo === "filtro", delPuesto: rol ? POR_ROL[rol.id] ?? [] : [], temas: temas.map((x) => x.q), vuelta: h.length, primera }).map((x) => ({ q: x, texto: "", seg: 0, analisis: null, voz: false })));
    limpiar(); setSuelta(false); setAntes(SALUDOS[modo]); setI(0); setOcupado(false); setEnLlamada(0); setFase(modo === "filtro" ? "llamada" : "pregunta");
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
    terminar(true);
  };
  const terminar = (despide: boolean) => {
    contarEntrevista("termino", rol?.id);
    setFase("informe");
    if (despide && conVoz && examen) parar.current = decir([DESPEDIDA], "es", () => {});
    const con = turnos.filter((x) => x.analisis);
    poner(KH, [...leer<Sesion[]>(KH, []), { fecha: new Date().toISOString(), n: con.length, completas: con.filter((x) => !x.analisis!.faltan.length).length, modo }].slice(-20));
  };
  const enviar = () => {
    if (!t || !texto.trim()) return;
    const todo = enRe ? `${t.texto}${/[.!?]$/.test(t.texto) ? "" : "."} ${texto.trim()}` : texto.trim(), s = (enRe ? t.seg : 0) + seg, a = analizar(t.q, todo, s, primera);
    if (a.palabras >= 15) contarEntrevista("respondio", rol?.id);
    poner(K, { ...leer<Record<string, string>>(K, {}), [t.q.id]: todo });
    guardarPrep((p) => ({ dichas: { ...p.dichas, [t.q.id]: { p: t.q.p, t: todo, ok: a.palabras >= 10 && !a.faltan.length } } }));
    // En la entrevista completa, Nexa repregunta una vez por respuesta y como mucho en tres. En la llamada de filtro, una sola vez.
    const re = examen && !suelta && !enRe && turnos.filter((x) => x.repregunta).length < (modo === "filtro" ? 1 : 3) ? repregunta(t.q, a, i) : null;
    cambiar(i, { texto: todo, seg: s, analisis: a, voz: t.voz || seg > 0, ...(re ? { repregunta: re } : {}) });
    setAntes(puente(a.clase === "salario" && a.tiene.length ? "salario" : a.palabras >= 25 && !a.faltan.length ? "bien" : "normal", i));
    if (re) { limpiar(); return; }
    if (modo === "calma" || suelta) { limpiar(); setFase("nota"); return; }
    seguir2();
  };
  // El último turno aún no está en `turnos` cuando se envía: se pasa al resumen en el siguiente dibujo.
  const [pase, setPase] = useState(0);
  const seguir2 = () => setPase((x) => x + 1);
  useEffect(() => { if (pase) seguir(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [pase]);

  const repetir = (k = i, desdeResumen = false) => { contarEntrevista("repitio", rol?.id); const x = turnos[k]!; cambiar(k, { antes: x.analisis ?? undefined, repregunta: undefined, texto: "", seg: 0, audio: undefined }); limpiar(); setAntes(""); if (desdeResumen) { setSuelta(true); setI(k); } setFase("pregunta"); };
  const saltar = () => { setAntes(puente("salto", 0)); cambiar(i, { analisis: t?.analisis ?? null }); if (enRe) { if (suelta || modo === "calma") setFase("nota"); else seguir2(); } else seguir2(); };

  const animo: Animo = estado;
  const claro = fase === "sala" && !ayuda, elegida = ayudas.find((x) => x.id === ayuda);
  // En calma, Nexa va anotando mientras la persona habla: se ve en el momento qué ya dijo y qué falta.
  const enCurso = useMemo(() => (q && (modo === "calma" || suelta) && fase === "pregunta" ? analizar(q, texto, 0, primera) : null), [q, texto, modo, suelta, fase, primera]);
  // Si ya escribió una historia que sirve para esta pregunta, la pista se la recuerda.
  const mia = useMemo(() => { if (q?.tipo !== "historia") return ""; const l = MOLDES.filter((m) => historiaLista(prep.historias[m.id])), m = l.find((x) => x.q.id === q.id) ?? l[0]; return m ? contar(prep.historias[m.id]) : ""; }, [q, prep.historias]);
  const redondo = `grid size-11 place-items-center rounded-full ${claro ? "bg-white text-[#0a2f5c] hover:bg-[#f6f3ff]" : "bg-white/10 hover:bg-white/20"}`;
  return (
    <div className={`no-print fixed inset-0 z-[70] transition-colors duration-700 ${claro ? "bg-[#d9ccff] text-[#0a2f5c]" : "bg-[#0a2f5c] text-white"}`} role="dialog" aria-modal="true" aria-label="Practicar entrevista en vivo" data-nexa-no>
      <div ref={caja} tabIndex={-1} className="mx-auto flex h-[100dvh] max-w-5xl flex-col outline-none">
        <header className="flex items-center gap-3 px-4 py-3 sm:px-6">
          {ayuda ? <button type="button" onClick={() => verAyuda(null)} className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 font-bold hover:bg-white/10"><ArrowLeft className="size-5" aria-hidden="true" /> Volver con Nexa</button>
            : fase === "llamada" ? <span className="flex-1" />
            : hablando
            ? <div className="flex min-w-0 flex-1 items-center gap-3"><span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#1f9d5b] px-3.5 py-2 text-sm font-extrabold tabular-nums"><Phone className="size-4 fill-current" aria-hidden="true" /><span className="sr-only">En llamada </span>{reloj(enLlamada)}</span><span className="truncate text-sm font-bold text-white/80">{i + 1} de {turnos.length}</span></div>
            : fase === "pregunta" || fase === "nota"
            ? <div className="flex flex-1 items-center gap-3"><span className="text-sm font-bold tabular-nums text-white/80">{suelta ? "Una pregunta" : `${i + 1} de ${turnos.length}`}</span>{!suelta && <span className="flex flex-1 gap-1.5 sm:max-w-xs" aria-hidden="true">{turnos.map((x, n) => <span key={x.q.id} className={`h-1.5 flex-1 rounded-full ${n < i ? "bg-[#7ee2a8]" : n === i ? "bg-[#ffd84d]" : "bg-white/20"}`} />)}</span>}</div>
            : <p className="flex-1 truncate font-bold">{titulo ?? (rol ? rol.nombre.split(" / ")[0] : "Practica con Nexa")}</p>}
          <span className="ml-auto flex gap-2">
            {hayVoz() && fase !== "informe" && !ayuda && <button type="button" onClick={() => { if (conVoz) { parar.current(); callar(); setEstado((e) => (e === "habla" ? "espera" : e)); } setConVoz(!conVoz); }} aria-pressed={conVoz} aria-label={conVoz ? "Quitar la voz de Nexa" : "Poner la voz de Nexa"} className={redondo}>{conVoz ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}</button>}
            {hablando && !ayuda && <button type="button" onClick={colgar} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#d63a2f] px-4 font-extrabold hover:bg-[#bd2f25]"><PhoneOff className="size-5" aria-hidden="true" /> Colgar</button>}
            <button type="button" onClick={onCerrar} aria-label="Cerrar la práctica" className={redondo}><X className="size-5" /></button>
          </span>
        </header>

        <div data-rueda className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pb-6 sm:px-6">
          {ayuda && elegida && panelDe && <div className="ent-sale mx-auto w-full max-w-4xl rounded-3xl bg-surface p-5 text-foreground sm:p-8">{panelDe(ayuda, verAyuda)}</div>}

          {fase === "sala" && !ayuda && (
            <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center sm:justify-center">
              <h2 className="mt-1 text-balance text-center text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl">Soy Nexa. Hoy te entrevisto yo.</h2>
              <div className="overflow-hidden px-6 pt-3"><Nexa animo="feliz" diadema={modo === "filtro"} className="nx-sube -mb-7 h-36 w-auto sm:-mb-9 sm:h-52" /></div>
              <div className="relative z-10 w-full rounded-3xl bg-white p-4 shadow-[0_24px_0_-12px_#b9a5f5] sm:p-6">
                <div role="radiogroup" aria-label="Cómo quieres practicar" className="grid gap-2 sm:grid-cols-3 sm:gap-3">
                  {MODOS.map((x) => (
                    <button key={x.id} type="button" role="radio" aria-checked={modo === x.id} onClick={() => setModo(x.id)} className={`flex flex-col rounded-2xl px-4 py-3 text-left transition sm:py-4 ${modo === x.id ? "bg-[#0a2f5c] text-white" : "bg-[#f3efff] hover:bg-[#e9e2ff]"}`}><span className="flex items-baseline justify-between gap-2 sm:block"><span className="block font-extrabold leading-tight sm:text-lg">{x.t}</span><span className={`block shrink-0 text-sm font-bold sm:mt-0.5 ${modo === x.id ? "text-[#ffd84d]" : "text-[#5b3fc4]"}`}>{x.n}</span></span><span className={`mt-0.5 block text-sm leading-snug sm:mt-1.5 ${modo === x.id ? "text-white/85" : "text-[#3b4a63]"}`}>{x.d}</span></button>
                  ))}
                </div>
                {temas.length > 0 && !pegar ? <p className="mt-3 flex flex-wrap items-center gap-2 px-1 text-[15px]"><span>Te preguntaré por</span> {temas.slice(0, 5).map((x) => <span key={x.k} className="rounded-full bg-[#e9e2ff] px-3 py-1 text-sm font-bold">{x.k}</span>)}{!deVacante.length && <button type="button" onClick={() => setPegar(true)} className="min-h-11 px-1 text-sm font-bold text-[#5b3fc4] hover:underline">Cambiar</button>}</p>
                  : !deVacante.length && (pegar ? <div className="ent-sale mt-3 rounded-2xl bg-[#f3efff] p-3.5">
                    <label className="block font-bold">Pega aquí lo que pide la vacante<textarea autoFocus value={prep.pide ?? ""} onChange={(e) => guardarPrep({ pide: e.target.value.slice(0, 4000) || undefined })} rows={4} placeholder="Ej.: Servicio al cliente, manejo de Excel, turnos rotativos…" className="mt-2 block w-full rounded-xl bg-white p-3 text-base font-normal leading-relaxed outline-none placeholder:text-[#5b6b84] focus:ring-3 focus:ring-[#c4b2ff]" /></label>
                    <div className="mt-2 flex items-center justify-between gap-3"><p role="status" className="text-sm font-semibold">{!prep.pide ? "" : temas.length ? `Encontré ${temas.length === 1 ? "un tema" : `${temas.length} temas`} para preguntarte.` : "Todavía no veo requisitos que reconozca."}</p><button type="button" onClick={() => setPegar(false)} className="min-h-11 shrink-0 rounded-xl bg-[#0a2f5c] px-4 font-bold text-white">Listo</button></div>
                  </div> : <button type="button" onClick={() => setPegar(true)} className="mt-2 inline-flex min-h-11 items-center gap-2 px-1 text-[15px] font-bold text-[#5b3fc4] hover:underline"><ClipboardPaste className="size-5" aria-hidden="true" /> Pegar lo que pide la vacante</button>)}
                <label className="flex min-h-11 cursor-pointer items-center gap-2.5 px-1 text-[15px] font-semibold"><input type="checkbox" checked={primera} onChange={(e) => setPrimera(e.target.checked)} className="size-5 accent-[#5b3fc4]" /> Todavía no tengo experiencia</label>
                <button type="button" onClick={empezar} className="fx-btn mt-1.5 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#ffd84d] text-lg font-extrabold">Empezar <ArrowRight className="size-5" aria-hidden="true" /></button>
              </div>
              {ayudas.length > 0 && <div className="mt-9 w-full">
                <p className="text-center font-bold">O prepárate primero</p>
                <ul className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-6">{ayudas.map(({ id, t: n, I }) => <li key={id}><button type="button" onClick={() => verAyuda(id)} className="flex min-h-[4.75rem] w-full flex-col items-center justify-center gap-1.5 rounded-2xl bg-white/60 px-1 text-sm font-bold transition hover:-translate-y-0.5 hover:bg-white"><I className="size-6 text-[#5b3fc4]" aria-hidden="true" />{n}</button></li>)}</ul>
              </div>}
              <Privado oido={oido} claro />
            </div>
          )}

          {fase === "llamada" && !ayuda && (
            <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-evenly py-4 text-center">
              <div>
                <h2 ref={titular} tabIndex={-1} className="text-4xl font-extrabold tracking-tight outline-none sm:text-5xl">{ocupado ? "¿Mal momento? Dilo." : "Nexa"}</h2>
                <p className="mt-2 text-lg text-white/85" role="status">{ocupado ? "Es normal, y suena mejor que contestar corriendo." : `Reclutamiento${titulo || rol ? ` · ${titulo ?? rol!.nombre.split(" / ")[0]}` : ""}. Te está llamando…`}</p>
              </div>
              {ocupado ? <>
                <p className="nx-entra w-full rounded-3xl bg-white p-5 text-lg font-bold leading-relaxed text-[#0a2f5c]">«Buenas, sí me interesa. Ahora mismo no puedo hablar bien. ¿Me puede llamar en diez minutos?»</p>
                <p className="leading-relaxed text-white/85">Busca un sitio tranquilo y ten a mano tu CV, la vacante y cuánto vas a pedir.</p>
                <button type="button" onClick={() => setOcupado(false)} className="fx-btn inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#ffd84d] text-lg font-extrabold text-[#0a2f5c]"><Phone className="size-5" aria-hidden="true" /> Ya estoy listo, que llame</button>
              </> : <>
                <div className="relative grid size-56 place-items-center sm:size-64"><span aria-hidden="true" className="ent-ola" /><span aria-hidden="true" className="ent-ola" style={{ animationDelay: "-2s" }} /><Cara animo="feliz" diadema className="nx-suena relative w-36 sm:w-44" /></div>
                <div className="flex w-full justify-around">
                  <button type="button" onClick={() => setOcupado(true)} className="group flex w-32 flex-col items-center gap-2.5 font-bold"><span className="grid size-[4.5rem] place-items-center rounded-full bg-[#d63a2f] transition group-hover:scale-105"><PhoneOff className="size-8" aria-hidden="true" /></span> Ahora no puedo</button>
                  <button type="button" onClick={() => setFase("pregunta")} className="group flex w-32 flex-col items-center gap-2.5 font-bold"><span className="nx-suena grid size-[4.5rem] place-items-center rounded-full bg-[#1f9d5b] transition group-hover:scale-105"><Phone className="size-8 fill-current" aria-hidden="true" /></span> Contestar</button>
                </div>
              </>}
            </div>
          )}

          {fase === "pregunta" && !ayuda && t && (
            <div key={`${i}-${enRe}`} className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center sm:justify-center">
              <div className={`nx-globo nx-pico-b nx-entra w-full rounded-3xl px-5 py-4 text-center text-[#0a2f5c] sm:px-8 sm:py-6 ${enRe ? "bg-[#e0d6ff]" : "bg-white"}`}>
                {enRe && <p className="mb-1 text-sm font-bold text-[#5b3fc4]">Nexa te repregunta</p>}
                {!enRe && antes && <p className="mb-1.5 text-[15px] font-semibold text-[#4a5a74] sm:text-lg">{antes}</p>}
                <h2 ref={titular} tabIndex={-1} lang={ingles ? "en" : "es"} className="text-balance text-xl font-extrabold leading-snug outline-none sm:text-3xl sm:leading-tight">{dicha}</h2>
              </div>
              {pista && <div className="nx-entra mt-5 w-full space-y-2 rounded-2xl bg-[#ffe48a] p-4 leading-relaxed text-[#0a2f5c]"><p><b>Pista.</b> {q!.como}</p>{mia && <p className="rounded-xl bg-white/70 p-3"><b>Tu historia:</b> {mia}</p>}</div>}
              <Nexa animo={animo} diadema={llamada} className={`relative -mb-6 mt-5 w-auto shrink-0 sm:-mb-9 ${pista || !porVoz ? "h-24 sm:h-36" : "h-36 sm:h-52"}`} />
              <div className="relative z-10 w-full rounded-3xl bg-white p-4 text-[#0a2f5c] shadow-[0_24px_0_-12px_#071f40] sm:p-6">
                {enCurso && enCurso.tiene.length + enCurso.faltan.length > 0 && !enRe && <Piezas tiene={enCurso.tiene} faltan={enCurso.faltan} centro />}
                {porVoz ? <>
                  {(texto || estado === "oye") && <div className="mb-4 max-h-36 min-h-16 overflow-y-auto rounded-2xl bg-[#f3efff] p-4 text-lg leading-relaxed" ref={(e) => { if (e && estado === "oye") e.scrollTop = e.scrollHeight; }}>
                    {estado !== "oye" && texto ? <textarea value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Lo que se entendió. Puedes corregirlo." rows={4} className="block w-full resize-none bg-transparent outline-none" /> : texto || <span className="text-[#5b6b84]">Te escucho…</span>}
                  </div>}
                  {texto && estado !== "oye" ? <div className="grid grid-cols-2 gap-2.5">
                    <button type="button" onClick={hablar} className="inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-[#e9e2ff] font-bold"><Mic className="size-5 shrink-0" aria-hidden="true" /> Seguir</button>
                    <button type="button" onClick={enviar} className="fx-btn inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl bg-[#ffd84d] font-extrabold">Listo <ArrowRight className="size-5 shrink-0" aria-hidden="true" /></button>
                  </div> : <button type="button" onClick={estado === "oye" ? terminarDeHablar : hablar} className={`relative flex min-h-16 w-full items-center justify-center gap-3 overflow-hidden rounded-2xl text-lg font-extrabold ${estado === "oye" ? "bg-[#e9e2ff]" : "fx-btn bg-[#ffd84d]"}`}>
                    {estado === "oye" && <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-full origin-left ${seg > LIMITE ? "bg-[#ffc2a8]" : "bg-[#c4b2ff]"}`} style={{ transform: `scaleX(${Math.min(1, seg / LIMITE)})`, transition: "transform 1s linear" }} />}
                    <span className="relative flex items-center gap-3">{estado === "oye" ? <><Square className="size-5 fill-current" aria-hidden="true" /> Terminé <span className="font-bold tabular-nums">{reloj(seg)}</span></> : <><Mic className="size-6" aria-hidden="true" /> Responder hablando</>}</span>
                  </button>}
                  {estado === "oye" && seg > LIMITE && <p className="mt-2 text-center text-sm font-bold" role="status">Ve cerrando la idea.</p>}
                </> : <>
                  {aviso && <p role="status" className="mb-3 rounded-2xl bg-[#ffe48a] p-3.5 font-semibold">{aviso}</p>}
                  <textarea ref={campo} value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Tu respuesta" rows={4} lang={ingles ? "en" : "es"} placeholder="Escríbela como la dirías hablando." className="block w-full rounded-2xl bg-[#f3efff] p-4 text-lg leading-relaxed outline-none placeholder:text-[#5b6b84] focus:ring-4 focus:ring-[#c4b2ff]" />
                  <button type="button" onClick={enviar} disabled={!texto.trim()} className="fx-btn mt-3 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#ffd84d] text-lg font-extrabold disabled:opacity-50">Listo <ArrowRight className="size-5" aria-hidden="true" /></button>
                </>}
              </div>
              {estado !== "oye" && <div className="mt-6 flex flex-wrap justify-center gap-x-1 text-[15px] font-bold text-white/90">
                {(modo === "calma" || suelta) && !enRe && !pista && <Chico onClick={() => setPista(true)}><Lightbulb className="size-4 text-[#ffd84d]" aria-hidden="true" /> Pista</Chico>}
                {q!.tipo === "salario" && ayudas.length > 0 && <Chico onClick={() => verAyuda("salario")}><HandCoins className="size-4 text-[#ffd84d]" aria-hidden="true" /> Calcular mi rango</Chico>}
                {conVoz && <Chico onClick={() => leerPregunta([dicha], ingles)}><RotateCcw className="size-4" aria-hidden="true" /> Repetir</Chico>}
                {oido && <Chico onClick={() => { setPorVoz(!porVoz); setAviso(""); if (porVoz) { parar.current(); callar(); setEstado("espera"); window.setTimeout(() => campo.current?.focus(), 50); } }}>{porVoz ? <><Keyboard className="size-4" aria-hidden="true" /> Escribir</> : <><Mic className="size-4" aria-hidden="true" /> Hablar</>}</Chico>}
                {!una && <Chico onClick={saltar}>Saltar</Chico>}
              </div>}
              {una && <Privado oido={oido && porVoz} />}
            </div>
          )}

          {fase === "nota" && !ayuda && t?.analisis && (
            <div className="ent-sale mx-auto w-full max-w-2xl py-2">
              <div className="flex items-center gap-4"><Cara animo="feliz" className="w-16 shrink-0 sm:w-20" /><h2 className="text-balance text-2xl font-extrabold leading-tight sm:text-3xl">{t.antes ? avance(t.antes, t.analisis) : t.analisis.faltan.length > 1 || t.analisis.mejora?.id === "corta" ? "Buen comienzo. Vamos a completarla." : t.analisis.mejora?.id === "ejemplo" ? "Está bien. Con un ejemplo queda mejor." : t.analisis.mejora ? "Vas bien. Te falta un detalle." : "Esa respuesta está lista."}</h2></div>
              <div className="mt-5 rounded-3xl bg-white p-5 text-[#0a2f5c] sm:p-7"><Nota t={t} /></div>
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" onClick={() => repetir()} className={`fx-btn inline-flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 font-extrabold ${t.analisis.mejora ? "bg-[#ffd84d] text-[#0a2f5c]" : "bg-white/10"}`}><RotateCcw className="size-5 shrink-0" aria-hidden="true" /> Decirla otra vez</button>
                <button type="button" onClick={seguir} className={`fx-btn inline-flex min-h-12 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 font-extrabold ${t.analisis.mejora ? "bg-white/10" : "bg-[#ffd84d] text-[#0a2f5c]"}`}>{suelta ? (una ? "Terminar" : "Volver al resumen") : i < turnos.length - 1 ? "Siguiente" : "Ver mi resumen"} <ArrowRight className="size-5 shrink-0" aria-hidden="true" /></button>
              </div>
            </div>
          )}

          {fase === "informe" && !ayuda && <Informe turnos={turnos} previa={previa} modo={modo} rol={rol} duro={modo === "filtro" ? enLlamada : 0} onHoja={onHoja} onRepetir={(k) => repetir(k, true)} onOtra={() => { limpiar(); setSuelta(false); setFase("sala"); }} />}
        </div>
      </div>
    </div>
  );
}

const Chico = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => <button type="button" onClick={onClick} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 hover:bg-white/10">{children}</button>;

function Privado({ oido, claro }: { oido: boolean; claro?: boolean }) {
  return <p className={`mt-6 max-w-lg text-center text-[13px] leading-relaxed ${claro ? "text-[#3a3266]" : "text-white/75"}`}>{oido ? "Para pasar tu voz a texto se usa el servicio de tu navegador (de Google, Apple o Microsoft). Enlace Laboral no recibe tu voz ni tus respuestas." : "Tus respuestas se quedan en este equipo. Enlace Laboral no las recibe."}</p>;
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

function Piezas({ tiene, faltan, centro }: { tiene: Analisis["tiene"]; faltan: Analisis["faltan"]; centro?: boolean }) {
  return <ul className={`mb-4 flex flex-wrap gap-2 ${centro ? "justify-center" : ""}`}>
    {[...tiene, ...faltan].sort((a, b) => ORDEN.indexOf(a) - ORDEN.indexOf(b)).map((p) => (tiene.includes(p)
      ? <li key={`${p}-si`} className={`nx-entra inline-flex items-center gap-1 rounded-full border-2 border-transparent px-2.5 py-0.5 text-sm font-bold ${COLOR[p]}`}><Check className="size-4" aria-hidden="true" /> {PIEZAS[p]}<span className="sr-only"> (lo dijiste)</span></li>
      : <li key={p} className="rounded-full border-2 border-dashed border-[#b9c5d6] px-2.5 py-0.5 text-sm font-bold text-[#4a5a74]"><span className="sr-only">Falta: </span>{PIEZAS[p]}</li>))}
  </ul>;
}

function Nota({ t }: { t: Turno }) {
  const a = t.analisis!;
  return <>
    {a.tiene.length + a.faltan.length > 0 && <Piezas tiene={a.tiene} faltan={a.faltan} />}
    <Subrayada texto={t.texto} marcas={a.marcas} />
    {t.audio && <div className="mt-4"><p className="mb-1.5 flex items-center gap-1.5 text-sm font-bold"><Play className="size-4" aria-hidden="true" /> Escúchate</p><audio controls src={t.audio} className="h-11 w-full" /></div>}
    <p className="mt-5 flex gap-2.5 text-[#0f5c34]"><Check className="mt-1 size-5 shrink-0" aria-hidden="true" /><span className="font-semibold">{a.bien}</span></p>
    {a.mejora && <div className="mt-4 rounded-2xl bg-[#ece6ff] p-4"><p className="text-lg font-extrabold">{a.mejora.t}</p><p className="mt-1 leading-relaxed">{a.mejora.d}</p>{a.mejora.frase && <p className="mt-3 rounded-xl bg-white px-4 py-3 font-semibold">«{a.mejora.frase}»</p>}</div>}
  </>;
}

function Informe({ turnos, previa, modo, duro, rol, onHoja, onRepetir, onOtra }: { turnos: Turno[]; previa: Sesion | null; modo: Modo; /** Segundos de llamada. */ duro: number; onHoja?: () => void; rol: Rol | null; onRepetir: (k: number) => void; onOtra: () => void }) {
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
  // De cada cosa que se espera oír, en cuántas respuestas salió.
  const partes = ORDEN.map((p) => { const l = con.filter((x) => x.analisis!.tiene.includes(p as Marca["pieza"] & keyof typeof PIEZAS) || x.analisis!.faltan.includes(p as keyof typeof PIEZAS)); return { p: p as keyof typeof PIEZAS, l: l.map((x) => x.analisis!.tiene.includes(p as keyof typeof PIEZAS)) }; }).filter((x) => x.l.length);
  const floja = clave ? turnos.findIndex((x) => x.analisis?.mejora?.id === clave.id) : -1;
  const [sesiones] = useState(() => leer<Sesion[]>(KH, []).filter((x) => x && x.n > 0).slice(-8));
  const copiar = async () => { const x = con.map((c) => `${c.q.p}\n${c.texto}`).join("\n\n"); try { await navigator.clipboard.writeText(x); setCopiado(true); contarEntrevista("copio", rol?.id); window.setTimeout(() => setCopiado(false), 2000); } catch { window.prompt("Copia tus respuestas", x); } };
  const paraOtro = `Ayúdame a practicar mi entrevista. Hazme estas preguntas y fíjate si doy un ejemplo y digo en qué terminó:\n\n${turnos.map((x, k) => `${k + 1}. ${x.q.p}`).join("\n")}\n\nEstán en enlacelaboralrd.com/entrevista`;
  if (!con.length) return <div className="m-auto max-w-md text-center"><Cara animo="espera" className="mx-auto w-28" /><h2 className="mt-4 text-3xl font-extrabold">Esta vez no respondiste ninguna</h2><p className="mt-2 text-lg text-white/85">Prueba con calma. Son 3 preguntas y te ayudo en cada una.</p><button type="button" onClick={onOtra} className="fx-btn mt-6 min-h-12 rounded-xl bg-[#ffd84d] px-7 font-extrabold text-[#0a2f5c]">Intentarlo</button></div>;
  return (
    <div className="ent-sale mx-auto w-full max-w-4xl py-2">
      <div className="flex items-center gap-4 sm:gap-6"><Cara animo="feliz" diadema={modo === "filtro"} className="w-20 shrink-0 sm:w-28" /><div><h2 className="text-balance text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{con.length < turnos.length && completas === con.length ? `Contestaste ${con.length} de ${turnos.length} preguntas, bien completas.` : completas === con.length ? "Respondiste completo en todas." : completas ? `${completas} de ${con.length} respuestas ${completas === 1 ? "salió completa" : "salieron completas"}.` : "Ya hiciste la más difícil: la primera vez."}</h2><p className="mt-2 text-white/85">{modo === "filtro" ? `Llamada de ${reloj(duro)}` : MODOS.find((x) => x.id === modo)!.t}{previa && previa.n > 0 ? `. La vez pasada fueron ${previa.completas} de ${previa.n}.` : "."}</p></div></div>
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {mejor && <section className="rounded-3xl bg-[#c9f0d8] p-5 text-[#0a2f5c]"><h3 className="font-extrabold">Tu mejor respuesta</h3><p className="mt-1.5 text-lg font-bold leading-snug">{mejor.q.p}</p><p className="mt-1.5 leading-relaxed">{mejor.analisis!.bien}</p></section>}
        {clave ? <section className="rounded-3xl bg-[#e0d6ff] p-5 text-[#0a2f5c]"><h3 className="font-extrabold">Practica esto primero</h3><p className="mt-1.5 text-lg font-bold leading-snug">{clave.t}</p><p className="mt-1.5 leading-relaxed">{clave.d}{veces > 1 ? ` Te pasó en ${veces} respuestas.` : ""}</p>{floja >= 0 && <button type="button" onClick={() => onRepetir(floja)} className="fx-btn mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0a2f5c] px-4 font-bold text-white"><RotateCcw className="size-4" aria-hidden="true" /> Repetir esa respuesta</button>}</section>
          : <section className="rounded-3xl bg-[#e0d6ff] p-5 text-[#0a2f5c]"><h3 className="font-extrabold">Lo que sigue</h3><p className="mt-1.5 text-lg font-bold leading-snug">Repítelas mañana sin mirar</p><p className="mt-1.5 leading-relaxed">Así dejan de sonar aprendidas.</p></section>}
      </div>
      {(partes.length > 0 || sesiones.length > 1) && <div className={`mt-3 grid gap-3 ${sesiones.length > 1 && partes.length ? "md:grid-cols-[1.5fr_1fr]" : ""}`}>
        {partes.length > 0 && <section className="rounded-3xl bg-white p-5 text-[#0a2f5c]"><h3 className="font-extrabold">Lo que se oyó en tus respuestas</h3>
          <ul className="mt-3 space-y-2.5">{partes.map(({ p, l }) => { const si = l.filter(Boolean).length; return <li key={p} className="flex items-center gap-3"><span className="w-40 shrink-0 text-[15px] font-semibold">{PIEZAS[p]}</span><span className="flex flex-1 gap-1" aria-hidden="true">{[...l].sort((a, b) => Number(b) - Number(a)).map((ok, n) => <span key={n} className={`h-3 max-w-14 flex-1 rounded-full ${ok ? "bg-[#1f9d5b]" : "bg-[#dfe5ee]"}`} />)}</span><span className="shrink-0 text-sm font-bold tabular-nums">{si} de {l.length}</span></li>; })}</ul>
        </section>}
        {sesiones.length > 1 && <section className="flex flex-col rounded-3xl bg-white/10 p-5"><h3 className="font-extrabold">Tus prácticas</h3>
          <ol className="mt-2 flex min-h-28 flex-1 items-end gap-2 pt-4">{sesiones.map((x, n) => <li key={x.fecha} className="flex h-full min-w-0 max-w-14 flex-1 flex-col items-center justify-end gap-1.5"><span className="text-xs font-bold tabular-nums">{x.completas}/{x.n}</span><span aria-hidden="true" className={`w-full rounded-t-lg ${n === sesiones.length - 1 ? "bg-[#ffd84d]" : "bg-white/35"}`} style={{ height: `${Math.max(6, Math.round((x.completas / x.n) * 100) * .78)}%` }} /></li>)}</ol>
          <p className="mt-2 text-sm text-white/80">Respuestas completas en cada una.</p></section>}
      </div>}
      {(ritmo !== null || top.length > 0) && <p className="mt-3 rounded-3xl bg-white/10 p-5 leading-relaxed">{ritmo !== null && <>Hablaste a unas <b>{ritmo} palabras por minuto</b>{ritmo > 195 ? ", bastante rápido" : ritmo < 85 ? ", con calma" : ", un ritmo cómodo"}. </>}{top.length > 0 && <>Lo que más repetiste: {top.map(([x, n], k) => <span key={x}>{k ? ", " : ""}<b>«{x}»</b> ({n})</span>)}.</>}</p>}
      <h3 className="mt-8 text-xl font-extrabold">Tus respuestas</h3>
      <ul className="mt-3 space-y-2.5">{turnos.map((x, k) => <li key={x.q.id} className="overflow-hidden rounded-2xl bg-white text-[#0a2f5c]">
        {x.analisis ? <details className="group"><summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 font-bold [&::-webkit-details-marker]:hidden"><span className={`grid size-7 shrink-0 place-items-center rounded-full ${x.analisis.faltan.length ? "bg-[#ffe48a]" : "bg-[#c9f0d8]"}`} aria-hidden="true">{x.analisis.faltan.length ? <Lightbulb className="size-4" /> : <Check className="size-4" />}</span><span className="flex-1">{x.q.p}</span><ChevronDown className="size-5 shrink-0 transition group-open:rotate-180" aria-hidden="true" /></summary><div className="border-t border-[#e3e9f2] p-4 sm:p-6"><Nota t={x} /><button type="button" onClick={() => onRepetir(k)} className="fx-btn mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0a2f5c] px-5 font-bold text-white"><RotateCcw className="size-4" aria-hidden="true" /> Decirla otra vez</button></div></details>
          : <div className="flex min-h-14 items-center gap-3 px-4 py-2"><span className="flex-1 font-bold text-[#4a5a74]">{x.q.p}</span><button type="button" onClick={() => onRepetir(k)} className="min-h-11 shrink-0 px-2 font-bold text-[#1557c4] hover:underline">Responderla</button></div>}
      </li>)}</ul>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={onOtra} className="fx-btn inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#ffd84d] px-6 font-extrabold text-[#0a2f5c]"><RotateCcw className="size-5" aria-hidden="true" /> Otra entrevista</button>
        {onHoja && <button type="button" onClick={onHoja} className="fx-btn inline-flex min-h-12 items-center gap-2 rounded-xl bg-white px-5 font-extrabold text-[#0a2f5c]"><FileText className="size-5" aria-hidden="true" /> Ver mi hoja</button>}
        <button type="button" onClick={() => void copiar()} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold hover:bg-white/20">{copiado ? <Check className="size-5" aria-hidden="true" /> : <Copy className="size-5" aria-hidden="true" />} {copiado ? "Copiadas" : "Copiar mis respuestas"}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(paraOtro)}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-white/10 px-5 font-bold hover:bg-white/20"><Send className="size-5" aria-hidden="true" /> Que alguien me pregunte</a>
      </div>
      {RESERVA_ACTIVA && RESERVA_URL && <a href={RESERVA_URL} target="_blank" rel="noopener noreferrer" onClick={() => contarEntrevista("ayuda", rol?.id)} className="fx-btn mt-6 flex items-center gap-4 rounded-3xl bg-[#e0d6ff] p-5 text-[#0a2f5c]"><CalendarDays className="size-8 shrink-0 text-[#5b3fc4]" aria-hidden="true" /><span className="flex-1"><b className="block text-lg font-extrabold">Practica con una persona del equipo</b>Reserva una orientación con nuestros reclutadores.</span><ArrowRight className="size-5 shrink-0" aria-hidden="true" /></a>}
      <p className="mt-5 text-sm leading-relaxed text-white/75">Tus respuestas quedaron en «Mi hoja», en este equipo. Esta revisión es automática: busca palabras, no entiende la historia como una persona. Úsala como guía.</p>
    </div>
  );
}
