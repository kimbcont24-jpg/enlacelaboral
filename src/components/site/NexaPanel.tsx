import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Building2, Calculator, ChevronRight, ExternalLink, FileText, History, MapPin, MessageCircle, Mic, Send, ShieldCheck, WandSparkles, X } from "lucide-react";

import { BotonGuardar, ChipLinkedIn } from "@/components/site/JobCard";
import { contarBusqueda } from "@/lib/busquedas";
import { useMiProvincia } from "@/lib/cercania";
import { provincias } from "@/lib/data";
import {
  CLAVES_FILTRO, etiquetaFiltro, lugarCorto, lugarDe, quitarFiltro, responderBusqueda, responderConLista, responderNeto, responderOferta, responderSinLista, resumenCorto,
  type Accion, type Busqueda, type Chip, type Enlace, type Respuesta,
} from "@/lib/nexa";
import { nombreEmpresa } from "@/lib/presentar";
import { CANAL_WHATSAPP, publicadasCompartidas, type Vacante } from "@/lib/vacantes";

/**
 * La conversación con Nexa (22 dic 2026). Antes la ayuda era una lista de enlaces y un cuadro que mandaba a /vacantes.
 * Ahora responde aquí mismo: muestra vacantes reales, afina la búsqueda, calcula y orienta. Lo que entiende está en lib/nexa.
 * La lista de vacantes se baja solo cuando alguien busca (es la misma copia en memoria que usa el resto del sitio).
 */
type Mensaje = { id: number; de: "yo" | "nexa"; texto: string; r?: Respuesta; guia?: Paso };
type Paso = { paso: 1 | 2 | 3; b: Busqueda };

// La conversación vive mientras la pestaña esté abierta: al entrar a una vacante y volver a abrir a Nexa, sigue donde estaba.
let memoria: { mensajes: Mensaje[]; previa: Busqueda | null } = { mensajes: [], previa: null };
let numero = 0;

const ULTIMA = "enlace-nexa-ultima";
const leerUltima = (): Busqueda | null => { try { const v = JSON.parse(localStorage.getItem(ULTIMA) ?? "null") as unknown; return v && typeof v === "object" ? (v as Busqueda) : null; } catch { return null; } };
const guardarUltima = (b: Busqueda) => { try { localStorage.setItem(ULTIMA, JSON.stringify(b)); } catch { /* sin almacenamiento */ } };

const AREAS_GUIA: [string, string][] = [
  ["Ventas", "Ventas"], ["Atención al cliente", "Servicio al Cliente"], ["Almacén y choferes", "Logística"], ["Oficina", "Administración"], ["Contabilidad y banca", "Contabilidad y Finanzas"],
  ["Hoteles", "Hotelería y Turismo"], ["Restaurantes", "Gastronomía y Restaurantes"], ["Salud", "Salud"], ["Fábricas", "Producción"], ["Oficios técnicos", "Mantenimiento y Técnicos"], ["Tecnología", "Tecnología"], ["Limpieza", "Limpieza y Servicios Generales"],
];
const LUGARES_GUIA = ["Santo Domingo", "Distrito Nacional", "Santiago", "La Altagracia (Punta Cana)", "San Cristóbal", "La Romana"];

const CHIP = "nexa-chip inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#1d6ff2]/30 bg-[#1d6ff2]/[0.06] px-3.5 py-1.5 text-left text-[13px] font-bold leading-tight text-[#1557c4] transition hover:border-[#1d6ff2] hover:bg-[#1d6ff2]/[0.12]";
const ATAJO = "nexa-item flex min-h-12 items-center gap-2.5 rounded-2xl bg-secondary px-3 py-2 text-left text-[13px] font-bold leading-tight text-foreground transition hover:bg-[#dbe6f6] hover:text-primary";
const orden = (i: number) => ({ "--i": i }) as CSSProperties;

function ejemplosDe(ruta: string): string[] {
  if (ruta.startsWith("/herramientas") || ruta.startsWith("/salarios")) return ["¿Cuánto me llega de 35,000?", "¿Cuánto pagan a un contador?"];
  if (ruta.startsWith("/remoto") || ruta.startsWith("/bilingue")) return ["Servicio al cliente desde casa", "Trabajo bilingüe en Santiago"];
  if (ruta.startsWith("/turismo")) return ["Camarera en Punta Cana", "Recepcionista en Puerto Plata"];
  if (ruta.startsWith("/primer-empleo")) return ["Cajera sin experiencia", "Pasantías en Santo Domingo"];
  return ["Cajera en Santiago", "Chofer desde 25 mil"];
}

function MiniVacante({ job, onAbrir }: { job: Vacante; onAbrir: () => void }) {
  return (
    <li className="relative flex items-start gap-2 rounded-2xl border border-border bg-surface p-3 transition hover:border-[#1d6ff2]/50">
      <div className="min-w-0 flex-1">
        <Link to="/vacantes/$id" params={{ id: job.id }} onClick={onAbrir} className="block text-[14px] font-extrabold leading-snug text-foreground after:absolute after:inset-0 after:rounded-2xl hover:text-[#1557c4]">{job.titulo}</Link>
        <p className="mt-0.5 truncate text-xs font-semibold text-muted-foreground">{job.particular ? "Hogar particular" : nombreEmpresa(job.empresa)}</p>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-foreground/75">
          <span className="inline-flex items-center gap-1"><MapPin className="size-3.5 text-muted-foreground" aria-hidden="true" />{job.modalidad === "Remoto" ? "Desde casa" : lugarCorto(job.provincia)}</span>
          {job.salarioMin > 0 && <span className="font-bold text-success">{job.salario}</span>}
          <span className="text-muted-foreground">{job.publicado}</span>
          <ChipLinkedIn job={job} />
        </p>
      </div>
      <div className="relative z-10 shrink-0"><BotonGuardar id={job.id} /></div>
    </li>
  );
}

export function NexaPanel({ ruta, onCerrar, onPensar, onEncontro }: { ruta: string; onCerrar: () => void; onPensar: (si: boolean) => void; onEncontro: () => void }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [mia, guardarMia] = useMiProvincia();
  const [mensajes, setMensajes] = useState<Mensaje[]>(memoria.mensajes);
  const [texto, setTexto] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [ultima, setUltima] = useState(leerUltima);
  const caja = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);

  const espera = mensajes[mensajes.length - 1]?.r?.espera;

  // Se baja hasta lo último que la persona dijo, para que lea la respuesta desde el principio.
  useEffect(() => {
    const c = caja.current;
    if (!c || !mensajes.length) return;
    const mios = c.querySelectorAll<HTMLElement>("[data-mio]");
    const m = mios[mios.length - 1];
    c.scrollTop = m ? m.offsetTop - 12 : c.scrollHeight;
  }, [mensajes, buscando]);

  const poner = (...ms: Omit<Mensaje, "id">[]) => {
    memoria.mensajes = [...memoria.mensajes, ...ms.map((m) => ({ ...m, id: ++numero }))].slice(-24);
    if (vivo.current) setMensajes(memoria.mensajes);
  };

  const contestar = (r: Respuesta) => {
    if (r.busqueda) memoria.previa = r.busqueda;
    if (r.jobs?.length && r.busqueda) { guardarUltima(r.busqueda); onEncontro(); }
    poner({ de: "nexa", texto: r.texto, r });
  };

  const conLista = async (hacer: (jobs: Vacante[]) => Respuesta, repetir: Chip) => {
    setBuscando(true);
    onPensar(true);
    try {
      const jobs = await publicadasCompartidas(qc);
      if (!jobs.length) throw new Error("lista vacía");
      contestar(hacer(jobs));
    } catch {
      poner({ de: "nexa", texto: "", r: { texto: "No pude traer las vacantes. Puede ser la conexión; intenta otra vez en un momento.", chips: [{ ...repetir, t: "Intentar otra vez" }] } });
    } finally {
      onPensar(false);
      if (vivo.current) setBuscando(false);
    }
  };

  const buscarB = (b: Busqueda, dicho?: string) => {
    if (dicho) poner({ de: "yo", texto: dicho });
    contarBusqueda(b.q);
    void conLista((jobs) => responderBusqueda(b, jobs), { t: "", b });
  };

  const decir = (v: string) => {
    const t = v.trim().slice(0, 3000);
    if (!t || buscando) return;
    setTexto("");
    poner({ de: "yo", texto: t.length > 220 ? `${t.slice(0, 220)}…` : t });
    if (espera === "cerca") {
      const p = lugarDe(t);
      if (p) { vivirEn(p); return; }
    }
    const directa = responderSinLista(t, espera);
    if (directa) { contestar(directa); return; }
    void conLista((jobs) => {
      const r = responderConLista(t, jobs, memoria.previa, mia);
      if (r.busqueda?.q) contarBusqueda(r.busqueda.q);
      return r;
    }, { t: "", di: t });
  };

  const vivirEn = (p: string) => {
    guardarMia(p);
    const b = { ...(memoria.previa ?? {}), provincia: p };
    void conLista((jobs) => responderBusqueda(b, jobs), { t: "", b });
  };

  const guia = (g: Paso, dicho: string) => {
    const texto = g.paso === 1 ? "1 de 3 · ¿En qué te gustaría trabajar?" : g.paso === 2 ? "2 de 3 · ¿Dónde?" : "3 de 3 · ¿Tienes experiencia en eso?";
    poner({ de: "yo", texto: dicho }, { de: "nexa", texto, guia: g });
  };

  const accion = (a: Accion, dicho: string) => {
    if (a === "guia") { guia({ paso: 1, b: {} }, dicho); return; }
    poner({ de: "yo", texto: dicho });
    contestar(a === "neto" ? responderNeto("") : a === "oferta" ? responderOferta("") : { texto: "¿En qué provincia vives?", espera: "cerca" });
    campo.current?.focus();
  };

  const tocar = (c: Chip) => {
    if (buscando) return;
    if (c.hace) accion(c.hace, c.t);
    else if (c.b) buscarB(c.b, c.t.replace(/ \([\d.,]+\)$/, "") || resumenCorto(c.b));
    else if (c.di) decir(c.di);
  };

  const verTodas = (b: Busqueda) => {
    const search = { ...b };
    onCerrar();
    void navigate({ to: "/vacantes", search }).then(() => window.dispatchEvent(new CustomEvent("nexa:filtros", { detail: search })));
  };

  const empezar = () => { memoria = { mensajes: [], previa: null }; setMensajes([]); setUltima(leerUltima()); };
  const enviar = (e: FormEvent) => { e.preventDefault(); decir(texto); };

  const enlace = (l: Enlace, i: number): ReactNode => {
    const clase = "flex min-h-11 items-center justify-between gap-2 rounded-xl bg-[#1d6ff2] px-4 py-2 text-[13px] font-extrabold text-white transition hover:bg-[#155fd4]";
    const suave = "flex min-h-11 items-center justify-between gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-[13px] font-bold text-foreground transition hover:border-primary hover:text-primary";
    if (l.fuera) return <a key={i} href={CANAL_WHATSAPP} target="_blank" rel="noopener noreferrer" className={i ? suave : clase}>{l.t} <ExternalLink className="size-4 shrink-0" aria-hidden="true" /></a>;
    return <Link key={i} to={l.to as never} search={(l.search ?? {}) as never} onClick={onCerrar} className={i ? suave : clase}>{l.t} <ArrowRight className="size-4 shrink-0" aria-hidden="true" /></Link>;
  };

  const chipsDe = (m: Mensaje, ultimo: boolean): ReactNode => {
    const g = m.guia;
    if (g) {
      if (!ultimo) return null;
      if (g.paso === 1) return AREAS_GUIA.map(([t, area]) => <button key={t} type="button" onClick={() => guia({ paso: 2, b: { area } }, t)} className={CHIP}>{t}</button>);
      if (g.paso === 2) {
        const primero = mia && !LUGARES_GUIA.includes(mia) ? [mia, ...LUGARES_GUIA] : LUGARES_GUIA;
        return (<>
          {primero.map((p) => <button key={p} type="button" onClick={() => guia({ paso: 3, b: { ...g.b, provincia: p } }, lugarCorto(p))} className={CHIP}>{lugarCorto(p)}</button>)}
          <button type="button" onClick={() => guia({ paso: 3, b: { ...g.b, modalidad: "Remoto" } }, "Desde casa")} className={CHIP}>Desde casa</button>
          <button type="button" onClick={() => guia({ paso: 3, b: g.b }, "En todo el país")} className={CHIP}>En todo el país</button>
          <Provincia texto="Otra provincia" onElegir={(p) => guia({ paso: 3, b: { ...g.b, provincia: p } }, lugarCorto(p))} />
        </>);
      }
      return (<>
        <button type="button" onClick={() => buscarB({ ...g.b, experiencia: "Sin experiencia" }, "No, sería la primera vez")} className={CHIP}>No, sería la primera vez</button>
        <button type="button" onClick={() => buscarB(g.b, "Sí, tengo experiencia")} className={CHIP}>Sí, tengo experiencia</button>
      </>);
    }
    if (m.r?.espera === "cerca" && ultimo) return <Provincia texto="Elige tu provincia" onElegir={(p) => { poner({ de: "yo", texto: lugarCorto(p) }); vivirEn(p); }} />;
    return ultimo ? m.r?.chips?.map((c) => <button key={c.t} type="button" onClick={() => tocar(c)} className={CHIP}>{c.t}</button>) : null;
  };

  return (
    <>
      <div ref={caja} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-3.5">
        {mensajes.length === 0 ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {ultima && resumenCorto(ultima) && <button type="button" onClick={() => buscarB(ultima, resumenCorto(ultima))} className={`nexa-item ${CHIP}`} style={orden(0)}><History className="size-3.5 shrink-0" aria-hidden="true" /> Seguir con: {resumenCorto(ultima)}</button>}
              {ejemplosDe(ruta).map((e, i) => <button key={e} type="button" onClick={() => decir(e)} className={`nexa-item ${CHIP}`} style={orden(i + 1)}>{e}</button>)}
            </div>
            <button type="button" onClick={() => accion("guia", "Guíame en 3 toques")} className="nexa-item flex w-full items-center gap-3 rounded-2xl bg-[#ffd84d] px-4 py-3.5 text-left text-[#0a2f5c] transition hover:brightness-95" style={orden(3)}>
              <WandSparkles className="size-5 shrink-0" aria-hidden="true" />
              <span className="flex-1"><b className="block text-[15px] font-extrabold leading-tight">Guíame en 3 toques</b><span className="text-[13px] leading-snug">Sin escribir: área, lugar y experiencia.</span></span>
              <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => decir("Cerca de mí")} className={ATAJO} style={orden(4)}><MapPin className="size-[18px] shrink-0 text-cta" aria-hidden="true" /> Cerca de mí</button>
              <button type="button" onClick={() => accion("neto", "Calcular mi sueldo neto")} className={ATAJO} style={orden(5)}><Calculator className="size-[18px] shrink-0 text-cta" aria-hidden="true" /> Mi sueldo neto</button>
              <button type="button" onClick={() => accion("oferta", "Revisar una oferta")} className={ATAJO} style={orden(6)}><ShieldCheck className="size-[18px] shrink-0 text-cta" aria-hidden="true" /> ¿Es estafa?</button>
              <Link to="/cv" onClick={onCerrar} className={ATAJO} style={orden(7)}><FileText className="size-[18px] shrink-0 text-cta" aria-hidden="true" /> Crear mi CV</Link>
              <Link to="/entrevista" onClick={onCerrar} className={ATAJO} style={orden(8)}><Mic className="size-[18px] shrink-0 text-cta" aria-hidden="true" /> Mi entrevista</Link>
              <Link to="/empresas" onClick={onCerrar} className={ATAJO} style={orden(9)}><Building2 className="size-[18px] shrink-0 text-cta" aria-hidden="true" /> Publicar vacante</Link>
            </div>
            <a href={CANAL_WHATSAPP} target="_blank" rel="noopener noreferrer" className={`${ATAJO} !bg-[#e9f8ef] hover:!bg-[#d9f1e2]`} style={orden(10)}><MessageCircle className="size-[18px] shrink-0 text-[#1fa855]" aria-hidden="true" /> Recibir vacantes por WhatsApp</a>
          </div>
        ) : (
          <div role="log" aria-live="polite" aria-label="Conversación con Nexa" className="space-y-3">
            {mensajes.map((m, i) => {
              const ultimo = i === mensajes.length - 1 && !buscando;
              if (m.de === "yo") return <p key={m.id} data-mio="" className="nexa-msg ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-[#0a2f5c] px-3.5 py-2.5 text-sm font-semibold text-white"><span className="sr-only">Tú: </span>{m.texto}</p>;
              const r = m.r;
              const b = r?.jobs?.length ? r.busqueda : undefined;
              const filtros = b ? CLAVES_FILTRO.filter((k) => b[k]) : [];
              const chips = chipsDe(m, ultimo);
              return (
                <div key={m.id} className="nexa-msg space-y-2.5">
                  <div className="w-fit max-w-[92%] rounded-2xl rounded-bl-md bg-secondary px-3.5 py-2.5 text-sm leading-relaxed text-foreground">
                    <span className="sr-only">Nexa: </span>{r?.texto ?? m.texto}
                    {r?.puntos && r.puntos.length > 0 && <ul className="mt-2 space-y-1.5 border-t border-border pt-2 text-[13px]">{r.puntos.map((p) => <li key={p}>{p}</li>)}</ul>}
                  </div>
                  {b && ultimo && filtros.length > 0 && (b.q || filtros.length > 1) && (
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtros de esta búsqueda">
                      {filtros.map((k) => { const t = etiquetaFiltro(k, b[k]!); return <button key={k} type="button" onClick={() => buscarB(quitarFiltro(b, k), `Quitar «${t}»`)} aria-label={`Quitar ${t}`} className="inline-flex min-h-9 items-center gap-1 rounded-full bg-[#0a2f5c]/[0.08] px-3 text-xs font-bold text-[#0a2f5c] hover:bg-[#0a2f5c]/[0.16]">{t} <X className="size-3" aria-hidden="true" /></button>; })}
                    </div>
                  )}
                  {r?.jobs && r.jobs.length > 0 && <ul className="space-y-2">{r.jobs.map((j) => <MiniVacante key={j.id} job={j} onAbrir={onCerrar} />)}</ul>}
                  {b && (r?.total ?? 0) > (r?.jobs?.length ?? 0) && <button type="button" onClick={() => verTodas(b)} className="btn-aplicar flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm">Ver las {r!.total!.toLocaleString("es-DO")} vacantes <ArrowRight className="size-4" aria-hidden="true" /></button>}
                  {r?.enlaces && r.enlaces.length > 0 && <div className="grid gap-2">{r.enlaces.map(enlace)}</div>}
                  {chips && <div className="flex flex-wrap gap-2">{chips}</div>}
                </div>
              );
            })}
            {buscando && <p role="status" className="nexa-msg w-fit rounded-2xl rounded-bl-md bg-secondary px-4 py-3.5"><span className="sr-only">Buscando…</span><span className="nexa-puntos" aria-hidden="true"><i /><i /><i /></span></p>}
          </div>
        )}
      </div>
      <div className="shrink-0 border-t border-border bg-surface p-3">
        <form onSubmit={enviar} className="flex items-center gap-2">
          {mensajes.length > 0 && <button type="button" onClick={empezar} aria-label="Volver al inicio de Nexa" title="Empezar de nuevo" className="grid size-11 shrink-0 place-items-center rounded-xl border border-border text-muted-foreground hover:border-primary hover:text-primary"><ArrowLeft className="size-4" aria-hidden="true" /></button>}
          <input ref={campo} value={texto} onChange={(e) => setTexto(e.target.value)} onFocus={() => onPensar(true)} onBlur={() => onPensar(false)} maxLength={3000} enterKeyHint="send" autoComplete="off"
            placeholder={espera === "neto" ? "Ej.: 35,000" : espera === "oferta" ? "Pega aquí el mensaje" : "Puesto, lugar, sueldo…"} aria-label="Escríbele a Nexa"
            className="h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3.5 text-base outline-none focus:border-cta focus:ring-2 focus:ring-cta/30 sm:text-sm" />
          <button type="submit" disabled={buscando || !texto.trim()} aria-label="Enviar" className="btn-aplicar grid size-11 shrink-0 place-items-center rounded-xl disabled:opacity-50"><Send className="size-4" aria-hidden="true" /></button>
        </form>
      </div>
    </>
  );
}

function Provincia({ texto, onElegir }: { texto: string; onElegir: (p: string) => void }) {
  return (
    <select aria-label={texto} value="" onChange={(e) => { if (e.target.value) onElegir(e.target.value); }} className={`${CHIP} cursor-pointer pr-2`}>
      <option value="">{texto}</option>
      {provincias.slice(1, -1).map((p) => <option key={p} value={p}>{p}</option>)}
    </select>
  );
}
