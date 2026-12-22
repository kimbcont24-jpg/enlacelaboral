import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Building2, Calculator, BriefcaseBusiness, ChevronRight, ExternalLink, FileText, GraduationCap, History, MapPin, MessageCircle, Mic, Scale, Send, ShieldCheck, UserRound, WandSparkles, X } from "lucide-react";

import { useApply } from "@/components/site/apply-context";
import { BotonGuardar, ChipLinkedIn } from "@/components/site/JobCard";
import { contarBusqueda } from "@/lib/busquedas";
import { useMiProvincia } from "@/lib/cercania";
import { leerCV } from "@/lib/cv";
import { provincias } from "@/lib/data";
import { directorioFijo } from "@/lib/directorio-fijo";
import {
  CLAVES_FILTRO, etiquetaFiltro, lugarCorto, lugarDe, quitarFiltro, responderBusqueda, responderConLista, responderNeto, responderOferta, responderSinLista, resumenCorto,
  type Accion, type Busqueda, type Chip, type Enlace, type Respuesta,
} from "@/lib/nexa";
import { contextoNexa } from "@/lib/nexa-contexto";
import {
  crearPractica, empresaDeVacante, evaluar, preguntaDeVacante, responderCV, responderDerechos, responderVacante, saludoPractica, SOBRE_VACANTE, TEMAS_DERECHOS,
  type Practica, type PreguntaVacante,
} from "@/lib/nexa-saber";
import { contarNexa } from "@/lib/nexa-uso";
import { parecidasA } from "@/lib/parecidas";
import { sinTildes } from "@/lib/buscar";
import { usePostulaciones } from "@/lib/postulaciones";
import { CANAL_WHATSAPP, publicadasCompartidas, type Vacante } from "@/lib/vacantes";

/**
 * La conversación con Nexa (22 dic 2026). Antes la ayuda era una lista de enlaces y un cuadro que mandaba a /vacantes.
 * Ahora responde aquí mismo: muestra vacantes reales, afina la búsqueda, calcula y orienta. Lo que entiende está en lib/nexa.
 * La lista de vacantes se baja solo cuando alguien busca (es la misma copia en memoria que usa el resto del sitio).
 */
type Mensaje = { id: number; de: "yo" | "nexa"; texto: string; r?: Respuesta; guia?: Paso };
type Paso = { paso: 1 | 2 | 3; b: Busqueda };

// La conversación vive mientras la pestaña esté abierta: al entrar a una vacante y volver a abrir a Nexa, sigue donde estaba.
let memoria: { mensajes: Mensaje[]; previa: Busqueda | null; practica: Practica | null; vista?: string } = { mensajes: [], previa: null, practica: null };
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
  if (ruta.startsWith("/gestion-humana")) return ["Analista de nómina en Santo Domingo", "Pasantía en Gestión Humana"];
  if (ruta.startsWith("/insignias")) return ["¿Qué insignia me conviene?", "¿Qué es una insignia?"];
  return ["Cajera en Santiago", "Chofer desde 25 mil"];
}

function MiniVacante({ job, porque, onAbrir }: { job: Vacante; porque?: string; onAbrir: () => void }) {
  const aplicar = useApply();
  const { yaAplico } = usePostulaciones();
  return (
    <li className="relative rounded-2xl border border-border bg-surface p-3 transition hover:border-[#1d6ff2]/50">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <Link to="/vacantes/$id" params={{ id: job.id }} onClick={onAbrir} className="block text-[14px] font-extrabold leading-snug text-foreground after:absolute after:inset-0 after:rounded-2xl hover:text-[#1557c4]">{job.titulo}</Link>
          <p className="mt-0.5 truncate text-xs font-semibold text-muted-foreground">{empresaDeVacante(job)}</p>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-foreground/75">
            <span className="inline-flex items-center gap-1"><MapPin className="size-3.5 text-muted-foreground" aria-hidden="true" />{job.modalidad === "Remoto" ? "Desde casa" : lugarCorto(job.provincia)}</span>
            {job.salarioMin > 0 && <span className="font-bold text-success">{job.salario}</span>}
            <span className="text-muted-foreground">{job.publicado}</span>
            <ChipLinkedIn job={job} />
          </p>
          {porque && <p className="mt-1 text-xs font-semibold text-[#1557c4]">Coincide: {porque}</p>}
        </div>
        <div className="relative z-10 flex shrink-0 flex-col items-end gap-1.5">
          <BotonGuardar id={job.id} />
          {yaAplico(job.id) ? <span className="rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-bold text-success">Ya aplicaste</span>
            : <button type="button" onClick={() => { contarNexa("aplicar"); onAbrir(); aplicar(job); }} aria-label={`Aplicar a ${job.titulo}`} className="min-h-9 rounded-xl bg-[#1d6ff2] px-3 text-xs font-extrabold text-white hover:bg-[#155fd4]">Aplicar</button>}
        </div>
      </div>
    </li>
  );
}

const TANDA = 3;
function Vacantes({ r, onAbrir }: { r: Respuesta; onAbrir: () => void }) {
  const [n, setN] = useState(TANDA);
  const jobs = r.jobs ?? [];
  return (<>
    <ul className="space-y-2">{jobs.slice(0, n).map((j) => <MiniVacante key={j.id} job={j} porque={r.porque?.[j.id]} onAbrir={onAbrir} />)}</ul>
    {jobs.length > n && <button type="button" onClick={() => setN(n + TANDA)} className="min-h-10 w-full rounded-xl border border-border bg-surface text-[13px] font-bold text-primary hover:border-primary">Mostrar {Math.min(TANDA, jobs.length - n)} más aquí</button>}
  </>);
}

/* Dictado: lo hace el propio navegador (gratis). Si no lo tiene, el botón no sale. */
type Oido = { lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void; abort: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error?: string }) => void) | null };
const fabricaOido = (): (new () => Oido) | undefined => { const w = window as unknown as { SpeechRecognition?: new () => Oido; webkitSpeechRecognition?: new () => Oido }; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };

export function NexaPanel({ ruta, onCerrar, onPensar, onEncontro }: { ruta: string; onCerrar: () => void; onPensar: (si: boolean) => void; onEncontro: () => void }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [mia, guardarMia] = useMiProvincia();
  const [mensajes, setMensajes] = useState<Mensaje[]>(memoria.mensajes);
  const [texto, setTexto] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [ultima, setUltima] = useState(leerUltima);
  const caja = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const vivo = useRef(true);
  const [practica, setPractica] = useState<Practica | null>(memoria.practica);
  const [vacante] = useState(() => (/^\/vacantes\/[^/]+/.test(ruta) ? contextoNexa.vacante : null));
  const { lista: aplicadas } = usePostulaciones();
  const aplicar = useApply();
  const [oye, setOye] = useState(false);
  const [avisoVoz, setAvisoVoz] = useState("");
  const oido = useRef<Oido | null>(null);
  const [hayVoz] = useState(() => !!fabricaOido());
  useEffect(() => {
    vivo.current = true;
    contarNexa("abrio");
    const p = contextoNexa.pendiente;
    contextoNexa.pendiente = "";
    if (p) decir(p);
    else if (vacante && memoria.mensajes.length && !memoria.practica && memoria.vista !== vacante.id) poner({ de: "nexa", texto: "", r: { texto: `Ahora estás viendo «${vacante.titulo}». ¿Qué quieres saber?`, chips: [...SOBRE_VACANTE.map(([k, t]) => ({ t, vac: k })), { t: "Practicar la entrevista", hace: "practica" as const }] } });
    if (vacante) memoria.vista = vacante.id;
    return () => { vivo.current = false; oido.current?.abort(); };
    // Solo al abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const ponerPractica = (p: Practica | null) => { memoria.practica = p; if (vivo.current) setPractica(p); };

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
    if (r.jobs?.length) { onEncontro(); contarNexa("encontro"); if (r.busqueda) guardarUltima(r.busqueda); }
    poner({ de: "nexa", texto: r.texto, r });
  };

  /** Si lo que no aparece es una empresa del directorio, se dice así y se ofrece su portal. */
  const siEsEmpresa = async (r: Respuesta): Promise<Respuesta> => {
    if (!r.sin) return r;
    contarNexa("sin_vacantes");
    const q = sinTildes(r.sin);
    if (q.length < 3 || /sisalril/.test(q)) return r;
    const f = (await directorioFijo()).find((x) => { const n = sinTildes(x.empresa); return n.includes(`(${q})`) || n === q || (q.length >= 5 && n.split(/[^a-z0-9]+/).includes(q)) || (q.includes(" ") && n.includes(q)); });
    if (!f) return r;
    const portal = f.portal && /^https:\/\//.test(f.portal) ? f.portal : "";
    return { texto: `${f.empresa} no tiene vacantes abiertas en Enlace hoy.${portal ? " Puedes revisar su propio portal de empleo." : " Deja una alerta y te avisamos cuando salga una."}`, enlaces: [...(portal ? [{ t: "Ir a su portal", to: "", fuera: portal }] : []), { t: "Empresas con vacantes hoy", to: "/empresas-contratando" }], chips: [{ t: "Guíame en 3 toques", hace: "guia" }] };
  };

  const conLista = async (hacer: (jobs: Vacante[]) => Respuesta, repetir: Chip) => {
    setBuscando(true);
    onPensar(true);
    try {
      const jobs = await publicadasCompartidas(qc);
      if (!jobs.length) throw new Error("lista vacía");
      contestar(await siEsEmpresa(hacer(jobs)));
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
    contarNexa("busco");
    void conLista((jobs) => responderBusqueda(b, jobs), { t: "", b });
  };

  const decir = (v: string) => {
    const t = v.trim().slice(0, 3000);
    if (!t || buscando) return;
    setTexto("");
    poner({ de: "yo", texto: t.length > 220 ? `${t.slice(0, 220)}…` : t });
    const llano = sinTildes(t);
    if (practica && !/^(salir|parar|terminar|ya no|cancelar)\b/.test(llano)) { responderPractica(t); return; }
    if (practica) { ponerPractica(null); contestar({ texto: "Listo, paramos la práctica. ¿Qué más necesitas?", chips: [{ t: "Practicar otra vez", hace: "practica" }, { t: "Guíame en 3 toques", hace: "guia" }] }); return; }
    if (espera === "cerca" || espera === "vivo") {
      const p = lugarDe(t);
      if (p) { vivirEn(p); return; }
    }
    const pv = vacante ? preguntaDeVacante(t) : null;
    if (pv) { sobreVacante(pv); return; }
    const quierePractica = llano.match(/(?:practicar|practiquemos|simul\w+|ensayar)(?: (?:una|la|mi|para))*(?: entrevista)?(?: (?:de|para|como) (.{3,40}))?/);
    if (quierePractica) { empezarPractica(quierePractica[1] ?? ""); return; }
    if (/(segun|con|para) mi (cv|curriculum|perfil)|que encajen? conmigo|recomiendame/.test(llano)) { segunCV(); return; }
    const derecho = responderDerechos(t, espera);
    if (derecho && !/suicid|matarme|quiero morir/.test(llano)) { contarNexa("derechos"); contestar(derecho); return; }
    const directa = responderSinLista(t, espera);
    if (directa) { if (/^De RD/.test(directa.texto)) contarNexa("neto"); else if (t.length > 180 || espera === "oferta") contarNexa("oferta"); contestar(directa); return; }
    contarNexa("busco");
    void conLista((jobs) => {
      const r = responderConLista(t, jobs, memoria.previa, mia);
      if (r.busqueda?.q) contarBusqueda(r.busqueda.q);
      if (r.noSupo) contarNexa("no_supo", t);
      return r;
    }, { t: "", di: t });
  };

  const sobreVacante = (p: PreguntaVacante) => {
    if (!vacante) return;
    contarNexa("vacante");
    if (p === "parecidas") { void conLista((jobs) => { const l = parecidasA(vacante, jobs, 9); return l.length ? { texto: "Estas se parecen a la que estás viendo:", jobs: l } : { texto: `Hoy no hay otras parecidas de ${vacante.area}.`, chips: [{ t: "Guíame en 3 toques", hace: "guia" }] }; }, { t: "", vac: p }); return; }
    contestar(responderVacante(p, vacante, leerCV(), mia));
  };

  const segunCV = () => {
    contarNexa("cv");
    void conLista((jobs) => responderCV(leerCV(), jobs, new Set(aplicadas.map((x) => x.id))), { t: "", hace: "cv" });
  };

  const preguntar = (p: Practica) => poner({ de: "nexa", texto: `Pregunta ${p.i + 1} de ${p.preguntas.length}: «${p.preguntas[p.i]!.p}»` });
  const empezarPractica = (puesto = "") => {
    contarNexa("practica");
    const p = crearPractica(puesto || vacante?.titulo || "", leerCV());
    ponerPractica(p);
    poner({ de: "nexa", texto: saludoPractica(p) });
    preguntar(p);
    window.setTimeout(() => campo.current?.focus(), 50);
  };
  const responderPractica = (t: string) => {
    const { r, sigue } = evaluar(practica!, t);
    contestar(r);
    ponerPractica(sigue);
    if (sigue) preguntar(sigue); else { contarNexa("practica_fin"); onEncontro(); }
  };

  const dictar = () => {
    if (oye) { oido.current?.stop(); return; }
    const Fabrica = fabricaOido();
    if (!Fabrica) return;
    const o = new Fabrica();
    let dicho = "";
    o.lang = "es-DO"; o.interimResults = true; o.continuous = !!practica;
    o.onresult = (e) => { dicho = Array.from(e.results).map((x) => x[0]!.transcript).join(" ").replace(/\s+/g, " ").trim(); if (vivo.current) setTexto(dicho); };
    o.onerror = (e) => { if (vivo.current && e.error !== "aborted") setAvisoVoz(e.error === "not-allowed" || e.error === "service-not-allowed" ? "Tu navegador no tiene permiso para usar el micrófono." : e.error === "no-speech" ? "No te escuché. Toca el micrófono e intenta otra vez." : "El dictado no funcionó aquí. Escríbeme, que te leo."); };
    // Buscando, se envía al terminar de hablar. En la práctica la persona revisa su respuesta antes de enviarla.
    o.onend = () => { if (!vivo.current) return; setOye(false); if (dicho && !practica) decir(dicho); };
    oido.current = o;
    setAvisoVoz(""); setOye(true); contarNexa("voz");
    try { o.start(); } catch { setOye(false); }
  };

  const vivirEn = (p: string) => {
    guardarMia(p);
    if (espera === "vivo" && vacante) { contestar(responderVacante("donde", vacante, leerCV(), p)); return; }
    const b = { ...(memoria.previa ?? {}), provincia: p };
    void conLista((jobs) => responderBusqueda(b, jobs), { t: "", b });
  };

  const guia = (g: Paso, dicho: string) => {
    const texto = g.paso === 1 ? "1 de 3 · ¿En qué te gustaría trabajar?" : g.paso === 2 ? "2 de 3 · ¿Dónde?" : "3 de 3 · ¿Tienes experiencia en eso?";
    poner({ de: "yo", texto: dicho }, { de: "nexa", texto, guia: g });
  };

  const accion = (a: Accion, dicho: string) => {
    if (a === "guia") contarNexa("guia");
    if (a === "guia") { guia({ paso: 1, b: {} }, dicho); return; }
    poner({ de: "yo", texto: dicho });
    if (a === "practica") { empezarPractica(); return; }
    if (a === "cv") { segunCV(); return; }
    if (a === "derechos") { contestar({ texto: "¿Sobre qué tema? También puedes escribirme tu pregunta.", chips: TEMAS_DERECHOS.map((t) => ({ t, di: t })) }); return; }
    contestar(a === "neto" ? responderNeto("") : a === "oferta" ? responderOferta("") : { texto: "¿En qué provincia vives?", espera: "cerca" });
    campo.current?.focus();
  };

  const tocar = (c: Chip) => {
    if (buscando) return;
    if (c.vac) { poner({ de: "yo", texto: c.t }); sobreVacante(c.vac as PreguntaVacante); }
    else if (c.hace) accion(c.hace, c.t);
    else if (c.b) buscarB(c.b, c.t.replace(/ \([\d.,]+\)$/, "") || resumenCorto(c.b));
    else if (c.di) decir(c.di);
  };

  const verTodas = (b: Busqueda) => {
    const search = { ...b };
    contarNexa("ver_todas");
    onCerrar();
    void navigate({ to: "/vacantes", search }).then(() => window.dispatchEvent(new CustomEvent("nexa:filtros", { detail: search })));
  };

  const empezar = () => { setPractica(null); oido.current?.abort(); memoria = { mensajes: [], previa: null, practica: null }; setMensajes([]); setUltima(leerUltima()); };
  const enviar = (e: FormEvent) => { e.preventDefault(); decir(texto); };

  const enlace = (l: Enlace, i: number): ReactNode => {
    const clase = "flex min-h-11 items-center justify-between gap-2 rounded-xl bg-[#1d6ff2] px-4 py-2 text-[13px] font-extrabold text-white transition hover:bg-[#155fd4]";
    const suave = "flex min-h-11 items-center justify-between gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-[13px] font-bold text-foreground transition hover:border-primary hover:text-primary";
    if (l.fuera) return <a key={i} href={l.fuera === "whatsapp" ? CANAL_WHATSAPP : l.fuera} target="_blank" rel="noopener noreferrer" className={i ? suave : clase}>{l.t} <ExternalLink className="size-4 shrink-0" aria-hidden="true" /></a>;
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
    if ((m.r?.espera === "cerca" || m.r?.espera === "vivo") && ultimo) return <Provincia texto="Elige tu provincia" onElegir={(p) => { poner({ de: "yo", texto: lugarCorto(p) }); vivirEn(p); }} />;
    return ultimo ? m.r?.chips?.map((c) => <button key={c.t} type="button" onClick={() => tocar(c)} className={CHIP}>{c.t}</button>) : null;
  };

  return (
    <>
      <div ref={caja} data-lugar="nexa" className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-3.5">
        {mensajes.length === 0 ? (
          <div className="space-y-3">
            {vacante && (
              <div className="nexa-item rounded-2xl border border-[#1d6ff2]/25 bg-[#1d6ff2]/[0.05] p-3" style={orden(0)}>
                <p className="flex items-start gap-2 text-[13px] leading-snug"><BriefcaseBusiness className="mt-0.5 size-4 shrink-0 text-[#1557c4]" aria-hidden="true" /><span><b className="font-extrabold">{vacante.titulo}</b><span className="block text-muted-foreground">{empresaDeVacante(vacante)} · Pregúntame lo que quieras de esta vacante</span></span></p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {SOBRE_VACANTE.map(([k, t]) => <button key={k} type="button" onClick={() => tocar({ t, vac: k })} className={CHIP}>{t}</button>)}
                  <button type="button" onClick={() => accion("practica", "Practicar esta entrevista")} className={CHIP}>Practicar la entrevista</button>
                </div>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {ultima && resumenCorto(ultima) && <button type="button" onClick={() => buscarB(ultima, resumenCorto(ultima))} className={`nexa-item ${CHIP}`} style={orden(0)}><History className="size-3.5 shrink-0" aria-hidden="true" /> Seguir con: {resumenCorto(ultima)}</button>}
              {!vacante && ejemplosDe(ruta).map((e, i) => <button key={e} type="button" onClick={() => decir(e)} className={`nexa-item ${CHIP}`} style={orden(i + 1)}>{e}</button>)}
            </div>
            <button type="button" onClick={() => accion("guia", "Guíame en 3 toques")} className="nexa-item flex w-full items-center gap-3 rounded-2xl bg-[#ffd84d] px-4 py-3.5 text-left text-[#0a2f5c] transition hover:brightness-95" style={orden(3)}>
              <WandSparkles className="size-5 shrink-0" aria-hidden="true" />
              <span className="flex-1"><b className="block text-[15px] font-extrabold leading-tight">Guíame en 3 toques</b><span className="text-[13px] leading-snug">Sin escribir: área, lugar y experiencia.</span></span>
              <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => accion("cv", "Vacantes según mi CV")} className={ATAJO} style={orden(4)}><UserRound className="size-[18px] shrink-0 text-cta" aria-hidden="true" /> Según mi CV</button>
              <button type="button" onClick={() => decir("Cerca de mí")} className={ATAJO} style={orden(5)}><MapPin className="size-[18px] shrink-0 text-cta" aria-hidden="true" /> Cerca de mí</button>
              <button type="button" onClick={() => accion("practica", "Practicar una entrevista")} className={ATAJO} style={orden(6)}><GraduationCap className="size-[18px] shrink-0 text-cta" aria-hidden="true" /> Practicar entrevista</button>
              <button type="button" onClick={() => accion("derechos", "Mis derechos")} className={ATAJO} style={orden(7)}><Scale className="size-[18px] shrink-0 text-cta" aria-hidden="true" /> Mis derechos</button>
              <button type="button" onClick={() => accion("neto", "Calcular mi sueldo neto")} className={ATAJO} style={orden(8)}><Calculator className="size-[18px] shrink-0 text-cta" aria-hidden="true" /> Mi sueldo neto</button>
              <button type="button" onClick={() => accion("oferta", "Revisar una oferta")} className={ATAJO} style={orden(9)}><ShieldCheck className="size-[18px] shrink-0 text-cta" aria-hidden="true" /> ¿Es estafa?</button>
              <Link to="/cv" onClick={onCerrar} className={ATAJO} style={orden(10)}><FileText className="size-[18px] shrink-0 text-cta" aria-hidden="true" /> Crear mi CV</Link>
              <Link to="/empresas" onClick={onCerrar} className={ATAJO} style={orden(11)}><Building2 className="size-[18px] shrink-0 text-cta" aria-hidden="true" /> Publicar vacante</Link>
            </div>
            <a href={CANAL_WHATSAPP} target="_blank" rel="noopener noreferrer" className={`${ATAJO} !bg-[#e9f8ef] hover:!bg-[#d9f1e2]`} style={orden(12)}><MessageCircle className="size-[18px] shrink-0 text-[#1fa855]" aria-hidden="true" /> Recibir vacantes por WhatsApp</a>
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
                  {r?.jobs && r.jobs.length > 0 && <Vacantes r={r} onAbrir={onCerrar} />}
                  {r?.aplicar && <button type="button" onClick={() => { contarNexa("aplicar"); onCerrar(); aplicar(r.aplicar!); }} className="btn-aplicar min-h-11 w-full rounded-xl px-4 text-sm">Aplicar a esta vacante</button>}
                  {b && (r?.total ?? 0) > TANDA && <button type="button" onClick={() => verTodas(b)} className="btn-aplicar flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm">Ver las {r!.total!.toLocaleString("es-DO")} vacantes <ArrowRight className="size-4" aria-hidden="true" /></button>}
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
        {avisoVoz && <p role="status" className="mb-2 text-xs font-semibold text-muted-foreground">{avisoVoz}</p>}
        {practica && <p className="mb-2 flex items-center justify-between gap-2 text-xs font-semibold text-muted-foreground"><span>Practicando: pregunta {practica.i + 1} de {practica.preguntas.length}</span><button type="button" onClick={() => decir("Salir")} className="min-h-8 font-bold text-primary hover:underline">Salir de la práctica</button></p>}
        <form onSubmit={enviar} className="flex items-end gap-2">
          {mensajes.length > 0 && <button type="button" onClick={empezar} aria-label="Volver al inicio de Nexa" title="Empezar de nuevo" className="grid size-11 shrink-0 place-items-center rounded-xl border border-border text-muted-foreground hover:border-primary hover:text-primary"><ArrowLeft className="size-4" aria-hidden="true" /></button>}
          {practica ? (
            <textarea ref={(el) => { campo.current = el; }} value={texto} onChange={(e) => setTexto(e.target.value)} onFocus={() => onPensar(true)} onBlur={() => onPensar(false)} maxLength={3000} rows={3} lang="es" spellCheck placeholder="Responde como lo dirías en persona" aria-label="Tu respuesta a la pregunta"
              className="w-full min-w-0 resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-base leading-snug outline-none focus:border-cta focus:ring-2 focus:ring-cta/30 sm:text-sm" />
          ) : (
            <input ref={(el) => { campo.current = el; }} value={texto} onChange={(e) => setTexto(e.target.value)} onFocus={() => onPensar(true)} onBlur={() => onPensar(false)} maxLength={3000} enterKeyHint="send" autoComplete="off"
              placeholder={oye ? "Te escucho…" : espera === "neto" || espera === "extra" ? "Ej.: 35,000" : espera === "oferta" ? "Pega aquí el mensaje" : espera === "insignia" ? "Ej.: cajera" : vacante && !mensajes.length ? "Pregunta por esta vacante" : "Puesto, lugar, sueldo…"} aria-label="Escríbele a Nexa"
              className="h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3 text-base outline-none focus:border-cta focus:ring-2 focus:ring-cta/30 sm:text-sm" />
          )}
          {hayVoz && <button type="button" onClick={dictar} aria-pressed={oye} aria-label={oye ? "Dejar de escuchar" : "Hablarle a Nexa"} title="El dictado lo hace tu navegador" className={`grid size-11 shrink-0 place-items-center rounded-xl border transition ${oye ? "nexa-oye border-[#d6336c] bg-[#d6336c] text-white" : "border-border text-primary hover:border-primary"}`}><Mic className="size-4" aria-hidden="true" /></button>}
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
