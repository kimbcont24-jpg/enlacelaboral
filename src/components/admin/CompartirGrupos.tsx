import { useEffect, useMemo, useRef, useState } from "react";
import { Check, CircleCheckBig, Copy, Download, ExternalLink, Loader2, Search } from "lucide-react";
import { toast } from "sonner";

import { campo, Kpi, rotulo, Tarjeta } from "@/components/admin/comun";
import { sinTildes } from "@/lib/buscar";
import { nombreCorto } from "@/lib/empleos";
import { leerMetricas, type FilaMetrica } from "@/lib/espacios-marcas";
import { TIPOS_GRUPO, type TipoGrupo } from "@/lib/grupos";
import { CANALES, claveGrupo, disenosDe, esAnterior, marcaEnlace, type Canal, type Diseno } from "@/lib/grupos-enlace";
import { combinar, haceCuanto, historiaDe, hoyRD, marcarCompartido, MINIMO, sugerencias, todasLasCombinaciones, todasLasFichas, type Ficha } from "@/lib/grupos-panel";
import { imagenLanding, miniaturaLanding } from "@/lib/og-meta";
import { CANAL_WHATSAPP, SITIO, useVacantes, type Vacante } from "@/lib/vacantes";

const n = (x: number) => x.toLocaleString("es-DO");
const canales = Object.keys(CANALES) as Canal[];
const pastilla = (on: boolean) => `min-h-9 rounded-full border px-3 text-sm font-semibold ${on ? "border-primary bg-primary text-white" : "border-border hover:border-primary"}`;
const boton = "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold";
/** La vista previa se pide a este mismo sitio (en producción es el dominio). */
const imagenDe = (f: Ficha, d: Diseno) => imagenLanding(f.slug, undefined, f.tipo === "provincia" && d === 1 ? undefined : d, f.total).replace(SITIO, "");
const miniDe = (f: Ficha, d: Diseno = 1) => miniaturaLanding(f.slug, f.tipo === "provincia" && d === 1 ? undefined : d);
const enlaceDe = (f: Ficha, c: Canal, d: Diseno) => `${SITIO}/empleos/${f.slug}?c=${marcaEnlace(c, d === 1 && f.tipo !== "combinacion" ? undefined : d)}`;
const mensajeDe = (f: Ficha) => `📢 *${f.titulo}*\n${n(f.total)} vacantes publicadas en los últimos 30 días. Aplica gratis, sin crear cuenta.`;

type Vista = "hoy" | "disenos" | "todos" | "combinar" | "resultados";
const VISTAS: [Vista, string][] = [["hoy", "Para hoy"], ["todos", "Todos los grupos"], ["disenos", "Ver los diseños"], ["combinar", "Combinaciones"], ["resultados", "Resultados"]];

export function CompartirGrupos() {
  const { jobs, cargando, error } = useVacantes();
  const [filas, setFilas] = useState<FilaMetrica[] | null>(null);
  const [fallo, setFallo] = useState(false);
  const [vista, setVista] = useState<Vista>("hoy");
  const [elegida, setElegida] = useState<Ficha | null>(null);
  const [disenoElegido, setDisenoElegido] = useState<Diseno>(1);
  const editor = useRef<HTMLDivElement>(null);
  const leer = () => leerMetricas(90, "canales").then((x) => { setFilas(x); setFallo(false); }, () => setFallo(true));
  useEffect(() => { void leer(); }, []);

  const todas = useMemo(() => todasLasFichas(jobs), [jobs]);
  const fichas = useMemo(() => todas.filter((f) => f.total >= MINIMO), [todas]);
  const combos = useMemo(() => todasLasCombinaciones(fichas), [fichas]);
  const historia = useMemo(() => historiaDe(filas ?? []), [filas]);
  const paraHoy = useMemo(() => (filas || fallo ? sugerencias(fichas, combos, historia) : []), [fichas, combos, historia, filas, fallo]);

  if (error) return <p className="text-muted-foreground">No se pudieron leer las vacantes. Recarga la página.</p>;
  if (cargando || !fichas.length) return <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>;

  const semana = hoyRD(6);
  const deSemana = (filas ?? []).filter((f) => f.dia >= semana);
  const historiaSemana = [...historiaDe(deSemana)].sort((a, b) => b[1].llegaron - a[1].llegaron);
  const nombreDe = (clave: string) => [...fichas, ...combos].find((f) => claveGrupo(f.slug) === clave)?.nombre ?? clave.replace(/-/g, " ");
  const mejor = historiaSemana[0]?.[1].llegaron ? historiaSemana[0] : null;
  const actual = elegida ?? paraHoy[0] ?? fichas[0]!;
  const bajar = () => requestAnimationFrame(() => editor.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }));
  const elegir = (f: Ficha) => {
    setElegida(f);
    setDisenoElegido(1);
    // En el celular el editor queda debajo de la lista: se lleva hasta él.
    if (window.matchMedia("(max-width: 1023px)").matches) bajar();
  };
  const usarDiseno = (f: Ficha, d: Diseno) => { setElegida(f); setDisenoElegido(d); setVista("todos"); bajar(); };
  const lista = { historia, actual: actual.slug, elegir };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi titulo="Compartidos" valor={n(deSemana.reduce((s, f) => s + f.clics, 0))} nota="Esta semana, los que marcaste" />
        <Kpi titulo="Llegaron" valor={n(deSemana.reduce((s, f) => s + f.vistas, 0))} nota="Visitas de tus enlaces en 7 días" />
        <Kpi titulo="El que más trajo" valor={<span className="text-xl leading-tight">{mejor ? nombreDe(mejor[0]) : "—"}</span>} nota={mejor ? `${n(mejor[1].llegaron)} en 7 días` : "Aún sin visitas"} />
        <Kpi titulo="Listos para compartir" valor={n(fichas.length + combos.length)} nota={`${n(fichas.length)} grupos y ${n(combos.length)} combinaciones`} />
      </div>
      {fallo && <p role="alert" className="text-sm text-destructive">No se pudo leer lo que ya compartiste. Puedes seguir copiando enlaces. <button type="button" onClick={() => void leer()} className="font-bold underline">Probar otra vez</button></p>}

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Qué ver">
        {VISTAS.map(([id, t]) => <button key={id} type="button" aria-pressed={vista === id} onClick={() => setVista(id)} className={pastilla(vista === id)}>{t}</button>)}
      </div>

      {vista === "resultados" ? <Resultados historia={historia} nombreDe={nombreDe} /> : vista === "disenos" ? <Galeria fichas={todas} usar={usarDiseno} /> : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {vista === "hoy" && <Tarjeta titulo="Lo que compartiría hoy" ayuda="Tienen vacantes nuevas, no los has compartido en 7 días y no se repiten entre sí."><Lista fichas={paraHoy} {...lista} vacio={filas || fallo ? "Ya compartiste los que tienen vacantes nuevas. Mira Combinaciones." : "Cargando…"} /></Tarjeta>}
          {vista === "todos" && <Todos fichas={fichas} {...lista} />}
          {vista === "combinar" && <Combinar fichas={fichas} combos={combos} {...lista} />}
          <div ref={editor} className="min-w-0 scroll-mt-24 space-y-5">
            <Editor key={`${actual.slug}${disenoElegido}`} f={actual} inicial={disenoElegido} ultimo={historia.get(claveGrupo(actual.slug))?.ultimo ?? ""} alMarcar={() => void leer()} />
            <Vacantes f={actual} />
          </div>
        </div>
      )}
    </div>
  );
}

type PropsLista = { historia: ReturnType<typeof historiaDe>; actual: string; elegir: (f: Ficha) => void };

function Lista({ fichas, historia, actual, elegir, vacio }: PropsLista & { fichas: Ficha[]; vacio: string }) {
  if (!fichas.length) return <p className="py-6 text-center text-sm text-muted-foreground">{vacio}</p>;
  return (
    <ul className="max-h-96 space-y-1 overflow-y-auto pr-1 lg:max-h-[44rem]">
      {fichas.map((f) => {
        const h = historia.get(claveGrupo(f.slug)), activo = f.slug === actual;
        return (
          <li key={f.slug}>
            <button type="button" aria-pressed={activo} onClick={() => elegir(f)} className={`flex w-full items-center gap-3 rounded-xl p-2.5 text-left ${activo ? "bg-secondary" : "hover:bg-muted"}`}>
              <img src={miniDe(f)} width={480} height={252} alt="" loading="lazy" decoding="async" className={`aspect-[480/252] w-24 shrink-0 rounded-md bg-muted ${activo ? "ring-2 ring-primary" : ""}`} />
              <span className="min-w-0 flex-1">
                <span className="block font-bold leading-tight">{f.nombre}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{f.nuevas > 0 && <><b className="text-success">{n(f.nuevas)} {f.nuevas === 1 ? "nueva" : "nuevas"} en 3 días</b> · </>}{haceCuanto(h?.ultimo ?? "")}{h?.llegaron ? ` · trajo ${n(h.llegaron)}` : ""}</span>
              </span>
              <span className="shrink-0 text-right text-lg font-extrabold tabular-nums">{n(f.total)}<span className="sr-only"> vacantes</span></span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const POR_TANDA = 24;

/** Los diseños juntos, en pequeño. Las imágenes se piden al llegar a ellas. */
function Galeria({ fichas, usar }: { fichas: Ficha[]; usar: (f: Ficha, d: Diseno) => void }) {
  const [tipo, setTipo] = useState<TipoGrupo>("provincia");
  const [diseno, setDiseno] = useState<Diseno>(1);
  const [ver, setVer] = useState(POR_TANDA);
  const lista = fichas.filter((f) => f.tipo === tipo);
  return (
    <Tarjeta titulo="Todos los diseños" ayuda="Toca uno para verlo en grande y copiar su enlace.">
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tipo de grupo">
        {(["provincia", "oficio", "area", "oportunidad"] as const).map((t) => <button key={t} type="button" aria-pressed={tipo === t} onClick={() => { setTipo(t); setDiseno(1); setVer(POR_TANDA); }} className={pastilla(tipo === t)}>{TIPOS_GRUPO[t]} ({fichas.filter((f) => f.tipo === t).length})</button>)}
      </div>
      <label className="mt-4 block max-w-xs"><span className={rotulo}>Modelo</span>
        <select value={diseno} onChange={(e) => setDiseno(Number(e.target.value) as Diseno)} className={campo}>
          {disenosDe(tipo).map((d) => <option key={d.n} value={d.n}>{d.nombre}{esAnterior(d.n) ? " (anterior)" : ""}</option>)}
        </select>
      </label>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {lista.slice(0, ver).map((f) => (
          <li key={f.slug}>
            <button type="button" onClick={() => usar(f, diseno)} className="group block w-full text-left">
              <img key={miniDe(f, diseno)} src={miniDe(f, diseno)} width={480} height={252} alt="" loading="lazy" decoding="async" className="aspect-[480/252] w-full rounded-lg border border-border bg-muted group-hover:border-primary" />
              <span className="mt-1.5 block text-sm font-bold leading-tight group-hover:text-primary">{f.nombre}</span>
              <span className="block text-xs text-muted-foreground">{f.total === 1 ? "1 vacante" : `${n(f.total)} vacantes`}</span>
            </button>
          </li>
        ))}
      </ul>
      {ver < lista.length && <button type="button" onClick={() => setVer((x) => x + POR_TANDA)} className={`${boton} mt-5 border border-border hover:border-primary`}>Ver más ({lista.length - ver})</button>}
    </Tarjeta>
  );
}

function Todos({ fichas, ...p }: PropsLista & { fichas: Ficha[] }) {
  const [tipo, setTipo] = useState<TipoGrupo | "todos">("oficio");
  const [busca, setBusca] = useState("");
  const q = sinTildes(busca.trim());
  const lista = fichas.filter((f) => (q || tipo === "todos" || f.tipo === tipo) && (!q || sinTildes(`${f.nombre} ${f.titulo}`).includes(q)));
  return (
    <Tarjeta titulo="Elige a quién llamar" ayuda={`Solo salen los que tienen ${MINIMO} vacantes o más.`}>
      <label className="relative block"><span className="sr-only">Buscar un grupo</span><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Chofer, limpieza, Santiago…" className={`${campo} mt-0 pl-9`} /></label>
      <div className="my-3 flex flex-wrap gap-1.5" role="group" aria-label="Tipo de grupo">
        {(["todos", ...Object.keys(TIPOS_GRUPO)] as (TipoGrupo | "todos")[]).map((t) => <button key={t} type="button" aria-pressed={tipo === t} onClick={() => { setTipo(t); setBusca(""); }} className={pastilla(tipo === t && !q)}>{t === "todos" ? "Todos" : TIPOS_GRUPO[t]}</button>)}
      </div>
      <Lista fichas={lista} {...p} vacio={`No hay un grupo con ese nombre que tenga ${MINIMO} vacantes o más.`} />
    </Tarjeta>
  );
}

function Combinar({ fichas, combos, ...p }: PropsLista & { fichas: Ficha[]; combos: Ficha[] }) {
  const [que, setQue] = useState(""), [donde, setDonde] = useState("");
  const bases = fichas.filter((f) => f.tipo !== "provincia"), provincias = fichas.filter((f) => f.tipo === "provincia");
  const base = bases.find((f) => f.slug === que);
  const enProvincia = (f: Ficha) => !donde || (f.landing.tipo === "combo" && f.landing.provincia.slug === donde);
  // Con un grupo elegido se ven todas sus provincias, también las de 1 o 2 vacantes, para que decida ella.
  const lista = (base ? combinar(base) : combos).filter(enProvincia).slice(0, 60);
  const elegir = `${campo} h-11`;
  return (
    <Tarjeta titulo="Cruza un grupo con una provincia" ayuda="Elige uno o los dos. Abajo salen los cruces que tienen vacantes, de más a menos.">
      <div className="mb-3 grid gap-3 sm:grid-cols-2">
        <label><span className={rotulo}>A quién</span>
          <select value={que} onChange={(e) => setQue(e.target.value)} className={elegir}>
            <option value="">Cualquiera</option>
            {(["oficio", "area", "oportunidad"] as const).map((t) => <optgroup key={t} label={TIPOS_GRUPO[t]}>{bases.filter((f) => f.tipo === t).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map((f) => <option key={f.slug} value={f.slug}>{f.nombre} ({n(f.total)})</option>)}</optgroup>)}
          </select>
        </label>
        <label><span className={rotulo}>Dónde</span>
          <select value={donde} onChange={(e) => setDonde(e.target.value)} className={elegir}>
            <option value="">Todo el país</option>
            {provincias.map((f) => <option key={f.slug} value={f.slug}>{nombreCorto(f.landing.nombre)} ({n(f.total)})</option>)}
          </select>
        </label>
      </div>
      <Lista fichas={lista} {...p} vacio="Ese cruce no tiene vacantes ahora mismo." />
    </Tarjeta>
  );
}

function Editor({ f, inicial, ultimo, alMarcar }: { f: Ficha; inicial: Diseno; ultimo: string; alMarcar: () => void }) {
  const [diseno, setDiseno] = useState<Diseno>(inicial);
  const [canal, setCanal] = useState<Canal>("wa");
  const [texto, setTexto] = useState(() => mensajeDe(f));
  const [copiado, setCopiado] = useState<"" | "todo" | "enlace">("");
  const [marca, setMarca] = useState<"" | "guardando" | Canal>("");
  const enlace = enlaceDe(f, canal, diseno);
  const copiar = async (que: "todo" | "enlace") => {
    try { await navigator.clipboard.writeText(que === "todo" ? `${texto}\n\n${enlace}` : enlace); setCopiado(que); setTimeout(() => setCopiado(""), 2500); } catch { toast.error("No se pudo copiar. Selecciona el enlace y cópialo a mano."); }
  };
  const marcar = async () => {
    setMarca("guardando");
    try { await marcarCompartido(f.slug, canal); setMarca(canal); alMarcar(); toast.success(`Anotado: ${f.nombre}, ${CANALES[canal]}.`); } catch { setMarca(""); toast.error("No se pudo anotar. Prueba otra vez."); }
  };
  return (
    <Tarjeta titulo={f.titulo} ayuda={`${haceCuanto(ultimo)}.`}>
      {f.total < MINIMO && <p className="mb-3 rounded-xl bg-[#fff6db] p-3 text-sm font-semibold text-[#6b4a00]">Tiene {f.total === 1 ? "1 vacante" : `${f.total} vacantes`}. Mejor súmale otra provincia o comparte el grupo completo.</p>}
      <img key={imagenDe(f, diseno)} src={imagenDe(f, diseno)} width={1200} height={630} alt={`Imagen que saldrá al compartir: ${f.titulo}`} className="aspect-[1200/630] w-full rounded-xl border border-border bg-muted" />
      {([["Nuevos", false], ["Anteriores", true]] as const).map(([t, antes]) => (
        <div key={t} role="group" aria-label={`Diseños: ${t.toLowerCase()}`}>
          <p className={`${rotulo} mt-3`}>{t}</p>
          <div className="mt-1 grid grid-cols-4 gap-2">
            {disenosDe(f.tipo).filter((d) => esAnterior(d.n) === antes).map((d) => <button key={d.n} type="button" aria-pressed={diseno === d.n} onClick={() => setDiseno(d.n)} className={`rounded-lg border-2 p-0.5 text-xs font-semibold ${diseno === d.n ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:border-border"}`}><img src={miniDe(f, d.n)} width={1200} height={630} alt="" loading="lazy" className="aspect-[1200/630] w-full rounded-md bg-muted" /><span className="mt-1 block">{d.nombre}</span></button>)}
          </div>
        </div>
      ))}
      <p className={`${rotulo} mt-5`}>¿Dónde lo vas a poner?</p>
      <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Dónde lo vas a poner">
        {canales.map((c) => <button key={c} type="button" aria-pressed={canal === c} onClick={() => setCanal(c)} className={pastilla(canal === c)}>{CANALES[c]}</button>)}
      </div>
      <label className="mt-5 block"><span className={rotulo}>Mensaje</span><textarea rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} className={campo} /></label>
      <p className="mt-2 break-all text-sm font-semibold text-primary">{enlace}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => void copiar("todo")} className={`${boton} bg-primary text-white`}>{copiado === "todo" ? <Check className="size-4" /> : <Copy className="size-4" />}{copiado === "todo" ? "Copiado" : "Copiar mensaje y enlace"}</button>
        <button type="button" onClick={() => void copiar("enlace")} className={`${boton} border border-border hover:border-primary`}>{copiado === "enlace" ? "Copiado" : "Solo el enlace"}</button>
        {canal === "wa" && <a href={CANAL_WHATSAPP} target="_blank" rel="noopener noreferrer" className={`${boton} border border-border hover:border-primary`}>Abrir mi canal</a>}
        <a href={imagenDe(f, diseno)} download={`enlace-${f.slug}.png`} className={`${boton} border border-border hover:border-primary`}><Download className="size-4" /> Imagen</a>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">Al pegarlo en WhatsApp, espera a que salga la imagen antes de enviar.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
        <button type="button" disabled={marca === "guardando" || marca === canal} onClick={() => void marcar()} className={`${boton} bg-[#ffc83d] text-[#0a2f5c] disabled:opacity-60`}><CircleCheckBig className="size-4" /> {marca === canal ? "Anotado" : "Ya lo compartí"}</button>
        <p className="min-w-0 flex-1 basis-48 text-sm text-muted-foreground">Tócalo después de enviarlo. Así no te lo vuelvo a sugerir en 7 días y sabes cuánto trajo.</p>
      </div>
    </Tarjeta>
  );
}

const cuando = (v: Vacante) => { const d = Math.floor((Date.now() - new Date(v.creado).getTime()) / 864e5); return d <= 0 ? "Hoy" : d === 1 ? "Ayer" : `Hace ${d} días`; };

function Vacantes({ f }: { f: Ficha }) {
  const [ver, setVer] = useState(8);
  useEffect(() => setVer(8), [f.slug]);
  const lista = useMemo(() => [...f.vacantes].sort((a, b) => b.creado.localeCompare(a.creado)), [f]);
  const conSalario = lista.filter((v) => v.salarioMin > 0).length;
  return (
    <Tarjeta titulo="Las vacantes que verá la gente" ayuda={`${n(f.total)} en total · ${n(f.nuevas)} de los últimos 3 días · ${n(conSalario)} con salario visible`}>
      <ul className="divide-y divide-border">
        {lista.slice(0, ver).map((v) => (
          <li key={v.id}><a href={`/vacantes/${v.id}`} target="_blank" rel="noopener" className="group flex items-start justify-between gap-3 py-2.5 text-sm"><span className="min-w-0"><span className="block font-bold leading-snug group-hover:text-primary">{v.titulo}</span><span className="text-muted-foreground">{v.empresa} · {nombreCorto(v.provincia)}{v.salarioMin > 0 ? <b className="text-success"> · {v.salario}</b> : ""}</span></span><span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">{cuando(v)} <ExternalLink className="size-3.5" aria-hidden="true" /><span className="sr-only">(abre en otra pestaña)</span></span></a></li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        {ver < lista.length && <button type="button" onClick={() => setVer((x) => x + 20)} className={`${boton} border border-border hover:border-primary`}>Ver más</button>}
        <a href={`/empleos/${f.slug}`} target="_blank" rel="noopener" className={`${boton} border border-border hover:border-primary`}>Abrir la página del grupo <ExternalLink className="size-4" aria-hidden="true" /></a>
      </div>
    </Tarjeta>
  );
}

function Resultados({ historia, nombreDe }: { historia: ReturnType<typeof historiaDe>; nombreDe: (clave: string) => string }) {
  const filas = [...historia].sort((a, b) => b[1].llegaron - a[1].llegaron || b[1].veces - a[1].veces);
  return (
    <Tarjeta titulo="Qué grupo y qué canal traen gente" ayuda="Últimos 90 días. Cuenta solo los enlaces copiados desde aquí, una vez por visita. Tu equipo no cuenta.">
      {!filas.length ? <p className="text-sm text-muted-foreground">Todavía no hay nada. Comparte el primero y vuelve en un rato.</p> : (
        <div className="overflow-x-auto"><table className="w-full min-w-[40rem] text-sm">
          <thead><tr className="border-b border-border text-xs text-muted-foreground"><th scope="col" className="pb-2 text-left">Grupo</th>{canales.map((c) => <th key={c} scope="col" className="pb-2 pl-3 text-right">{CANALES[c].replace(" de WhatsApp", "")}</th>)}<th scope="col" className="pb-2 pl-3 text-right">Llegaron</th><th scope="col" className="pb-2 pl-3 text-right">Veces</th><th scope="col" className="pb-2 pl-3 text-right">Por vez</th></tr></thead>
          <tbody className="divide-y divide-border">{filas.map(([s, h]) => <tr key={s}><th scope="row" className="py-2.5 text-left"><span className="block font-bold">{nombreDe(s)}</span><span className="text-xs font-normal text-muted-foreground">{haceCuanto(h.ultimo)}</span></th>{canales.map((c) => <td key={c} className="py-2.5 pl-3 text-right tabular-nums">{n(h.porCanal[c]?.llegaron ?? 0)}</td>)}<td className="py-2.5 pl-3 text-right font-bold tabular-nums">{n(h.llegaron)}</td><td className="py-2.5 pl-3 text-right tabular-nums">{n(h.veces)}</td><td className="py-2.5 pl-3 text-right tabular-nums">{h.veces ? n(Math.round(h.llegaron / h.veces)) : "—"}</td></tr>)}</tbody>
        </table></div>
      )}
    </Tarjeta>
  );
}
