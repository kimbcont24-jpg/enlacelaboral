import { useEffect, useRef, useState } from "react";
import { Bell, CalendarClock, ClipboardList, Clock, DoorClosed, Eye, Scale, ThumbsUp, X } from "lucide-react";

import { Carpeta, CarpetaNueva } from "@/components/panel/Carpeta";
import { btnLinea, btnMorado, btnPrimario, btnTexto, btnWhats, hoja, Persona } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { EstadoReclamo } from "@/components/panel/EstadoReclamo";
import { Aplicacion } from "@/components/panel/Hoja";
import { PrimeraVacante } from "@/components/panel/PrimeraVacante";
import { SiguientePaso } from "@/components/panel/SiguientePaso";
import { nota1 } from "@/lib/entrevista-guias";
import { cuandoEs, diasDesde, estadoVacante, evaluacionDe, primerNombre, recibeCorreo, yaLeEscribio, type Candidato, type Etapa } from "@/lib/panel";
import { useAhora } from "@/lib/reloj";
import { hace, type Vacante } from "@/lib/vacantes";

const saludo = (h: number) => (h < 5 ? "Buenas noches" : h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches");

/**
 * La portada pone delante a la persona que espera, no los números: se lee, se decide y pasa la siguiente.
 * Al lado, lo que sigue (entrevistas y a quién escribirle). Debajo, cómo va cada vacante.
 */
export function Inicio() {
  const p = usePanel();
  const ahora = useAhora();
  const { candidatos, vacantes } = p;
  const quien = p.yo.dueno ? primerNombre(p.empresa.contacto_nombre ?? "") : "";
  const esperan = candidatos.filter((c) => c.etapa === "nuevo");
  const masVieja = esperan.length ? diasDesde(esperan[esperan.length - 1]!.created_at) : 0;

  if (!vacantes.length) return <>{!p.demo && <EstadoReclamo />}<PrimeraVacante saludo={saludo(new Date(ahora).getHours())} nombre={quien} /></>;

  const abiertas = vacantes.filter((v) => ["activa", "vencida", "revision"].includes(estadoVacante(v).id));
  // Primero las carpetas donde alguien espera respuesta.
  const espera = (v: Vacante) => candidatos.filter((c) => c.vacante_id === v.id && c.etapa === "nuevo").length;
  const enOrden = [...abiertas].sort((a, b) => Number(espera(b) > 0) - Number(espera(a) > 0));
  // Acaba de publicar y la estamos revisando: eso es lo que quiere saber, no que «está al día».
  const enRevision = !candidatos.length && abiertas.length > 0 && abiertas.every((v) => estadoVacante(v).id === "revision") ? abiertas : [];
  return (
    <>
      {!p.demo && <EstadoReclamo />}
      <p className="text-[15px] text-muted-foreground">{saludo(new Date(ahora).getHours())}{quien && `, ${quien}`}</p>
      <h1 className="mt-0.5 text-balance font-display text-[1.55rem] font-extrabold leading-tight tracking-tight sm:text-[2.1rem]">
        {enRevision.length ? (enRevision.length === 1 ? "Recibimos tu vacante" : "Recibimos tus vacantes") : esperan.length === 0 ? "Estás al día" : esperan.length === 1 ? "1 persona espera tu respuesta" : `${esperan.length.toLocaleString("es-DO")} personas esperan tu respuesta`}
      </h1>
      {masVieja >= 3 && <p className="mt-1.5 text-[15px] text-muted-foreground">La que más tiempo lleva aplicó hace {masVieja} días.</p>}

      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:grid-rows-[auto_1fr] lg:gap-x-8 lg:gap-y-10">
        {esperan.length ? <Pila esperan={esperan} /> : enRevision.length ? <EnRevision vacantes={enRevision} /> : <AlDia vacantes={abiertas} />}
        <aside aria-label="Lo que sigue" className="space-y-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Entrevistas ahora={ahora} />
          {/* Con todo revisado, a quién escribirle ya es lo principal de la página. */}
          {esperan.length > 0 && <PorEscribir />}
          <Avisos />
          <SiguientePaso />
        </aside>
        <section aria-label="Tus vacantes" className="min-w-0 max-lg:mt-4 lg:col-start-1">
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 className="text-xl font-extrabold">Tus vacantes</h2>
          <button type="button" onClick={() => p.ir("vacantes")} className={btnTexto}>{abiertas.length > 4 ? `Ver las ${p.totalVacantes > vacantes.length ? p.totalVacantes.toLocaleString("es-DO") : vacantes.length}` : "Ver todas"}</button>
        </div>
        {abiertas.length ? <ul className="grid gap-x-5 gap-y-7 pt-1 sm:grid-cols-2">{enOrden.slice(0, 4).map((v) => <Carpeta key={v.id} v={v} />)}{abiertas.length < 4 && <CarpetaNueva />}</ul>
          : <div className={`${hoja} flex flex-wrap items-center justify-between gap-4 p-5`}><p className="text-[15px]">No tienes vacantes abiertas en este momento.</p><button type="button" onClick={() => p.ir("publicar")} className={btnPrimario}>Publicar una vacante</button></div>}
        </section>
      </div>
    </>
  );
}

type Salida = { c: Candidato; hacia: "si" | "no" | "luego" };
/** Tres descartes en menos de este tiempo es ir sin leer: se para y se pregunta qué quiere hacer con el resto. */
const RITMO_MS = 9_000;

/** La hoja de la persona que sigue, encima de las que esperan. Al decidir, la hoja sale sellada y aparece la próxima. */
function Pila({ esperan }: { esperan: Candidato[] }) {
  const p = usePanel();
  const ahora = useAhora();
  const [luego, setLuego] = useState<string[]>([]);
  const [salida, setSalida] = useState<Salida | null>(null);
  const caja = useRef<HTMLDivElement>(null);
  /** Desde cuándo se mira el ritmo: al decir «seguir una por una» se empieza de nuevo. */
  const desde = useRef(0);
  const [pausa, setPausa] = useState<"" | "pregunta" | "luego">("");
  const cola = [...esperan.filter((c) => !luego.includes(c.id)), ...luego.map((id) => esperan.find((c) => c.id === id)).filter((c): c is Candidato => !!c)];
  const c = cola[0]!;
  useEffect(() => { if (!salida) return; const t = window.setTimeout(() => setSalida(null), 420); return () => window.clearTimeout(t); }, [salida]);

  const decidir = (hacia: Salida["hacia"], etapa?: Etapa) => {
    setSalida({ c, hacia });
    if (etapa === "descartado") {
      // Se cuentan los descartes que siguen en pie: si deshizo uno, no va a ciegas.
      const seguidos = p.candidatos.filter((x) => x.etapa === "descartado" && !!x.etapa_at && new Date(x.etapa_at).getTime() > Math.max(desde.current, Date.now() - RITMO_MS)).length;
      if (cola.length > 3 && seguidos >= 2) window.setTimeout(() => setPausa("pregunta"), 380);
    }
    if (etapa) void p.mover(c, etapa); else setLuego((xs) => [...xs.filter((x) => x !== c.id), c.id]);
    // En celular la hoja nueva se lee desde su comienzo.
    if (caja.current && caja.current.getBoundingClientRect().top < 0) caja.current.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  if (pausa) return <Pausa modo={pausa} cola={cola} onSeguir={() => { desde.current = Date.now(); setPausa(""); }} onLuego={() => setPausa("luego")} />;

  return (
    <div className="min-w-0">
      <div ref={caja} className="pnl-pila scroll-mt-24" data-n={Math.min(3, cola.length)}>
        <article key={c.id} aria-label={`Aplicación de ${c.nombre}`} className="pnl-hoja relative rounded-[1.25rem] border border-border bg-surface shadow-[0_18px_40px_-28px_rgb(7_26_51/0.55)]">
          <Contenido c={c} ahora={ahora} />
          <footer className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 flex flex-wrap gap-2 rounded-b-[1.2rem] border-t border-border bg-surface p-3 sm:px-6 sm:py-4 lg:bottom-0">
            <button type="button" onClick={() => decidir("no", "descartado")} className={`${btnLinea} min-h-12 flex-1 hover:!border-destructive hover:!text-destructive sm:flex-none sm:px-6`}><X className="size-5" aria-hidden="true" /> Descartar</button>
            {cola.length > 1 && <button type="button" onClick={() => decidir("luego")} className={`${btnTexto} min-h-12 px-3 !text-muted-foreground hover:!text-foreground max-sm:hidden`}>Dejar para después</button>}
            <button type="button" onClick={() => decidir("si", "revision")} className={`${btnPrimario} min-h-12 flex-[1.3] sm:ml-auto sm:flex-none sm:px-10`}><ThumbsUp className="size-5" aria-hidden="true" /> Me interesa</button>
          </footer>
          {/* En celular va al final de la hoja: la barra que se queda fija lleva solo las dos decisiones. */}
          {cola.length > 1 && <button type="button" onClick={() => decidir("luego")} className="min-h-12 w-full border-t border-border text-[15px] font-bold text-muted-foreground sm:hidden">Dejar para después</button>}
        </article>
        {salida && (
          <div key={`s-${salida.c.id}-${salida.hacia}`} aria-hidden="true" className={`pnl-sale pnl-sale-${salida.hacia} pointer-events-none absolute inset-0 overflow-hidden rounded-[1.25rem] border border-border bg-surface`}>
            <Contenido c={salida.c} ahora={ahora} />
            {salida.hacia !== "luego" && <span className={`pnl-sello absolute left-1/2 top-1/3 rounded-xl border-[5px] whitespace-nowrap px-5 py-2 font-display text-2xl font-extrabold sm:text-3xl ${salida.hacia === "si" ? "border-[#1d6ff2] text-[#1d6ff2]" : "border-[#7b8798] text-[#7b8798]"}`}>{salida.hacia === "si" ? "Me interesa" : "Descartada"}</span>}
          </div>
        )}
      </div>

      {cola.length > 1 && (
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <ul aria-label="Quiénes siguen" className="flex items-center">
            {cola.slice(1, 6).map((x) => <li key={x.id} className="-ml-2 first:ml-0"><button type="button" onClick={() => p.abrir(x.id)} title={x.nombre} aria-label={`Ver a ${x.nombre}`} className="block rounded-full ring-[3px] ring-background transition-transform hover:-translate-y-1"><Persona nombre={x.nombre} /></button></li>)}
          </ul>
          <p className="text-[15px] text-muted-foreground">{cola.length === 2 ? `Sigue ${primerNombre(cola[1]!.nombre)}` : `Siguen ${primerNombre(cola[1]!.nombre)} y ${cola.length - 2 === 1 ? "1 persona" : `${(cola.length - 2).toLocaleString("es-DO")} personas`} más`}</p>
          <button type="button" onClick={() => p.ir("candidatos", { etapa: "nuevo", vacante: "" })} className={`${btnTexto} ml-auto`}>Ver a todas en una lista</button>
        </div>
      )}
    </div>
  );
}

/**
 * Descartar muy seguido casi nunca es una decisión sobre cada persona: es que el puesto ya se cubrió o que se quiere limpiar la lista.
 * En vez de dejar que siga a ciegas, se ofrece hacer eso mismo de una vez y bien hecho. (La primera empresa que usó el panel descartó a 24 en un minuto.)
 */
function Pausa({ modo, cola, onSeguir, onLuego }: { modo: "pregunta" | "luego"; cola: Candidato[]; onSeguir: () => void; onLuego: () => void }) {
  const p = usePanel();
  const [guardando, setGuardando] = useState(false);
  const [seguro, setSeguro] = useState(false);
  const n = cola.length, conCorreo = cola.filter(recibeCorreo).length;
  // El cursor venía haciendo clic: lo primero que caiga aquí encima no cuenta.
  const aparecio = useRef(Date.now());
  const conCalma = (f: () => void) => () => { if (Date.now() - aparecio.current > 700) f(); };
  const ids = [...new Set(cola.map((c) => c.vacante_id))];
  const vacantes = ids.map((id) => p.vacante(id)).filter((v): v is Vacante => !!v && ["activa", "vencida"].includes(estadoVacante(v).id)).slice(0, 3);
  if (modo === "luego") return (
    <div className={`${hoja} flex flex-wrap items-center justify-between gap-4 p-5 sm:p-7`}>
      <p className="text-[15px]"><span className="block text-lg font-extrabold">{n} personas quedan por revisar</span><span className="text-muted-foreground">Nadie recibió nada. Siguen aquí cuando vuelvas.</span></p>
      <button type="button" onClick={onSeguir} className={btnPrimario}>Seguir revisando</button>
    </div>
  );
  const opcion = "flex w-full items-start gap-4 rounded-2xl border border-[#14213a]/15 p-4 text-left transition-colors hover:border-[#1d6ff2] hover:bg-[#1d6ff2]/[0.04] disabled:opacity-50";
  return (
    <section aria-label="Vas rápido" className="pnl-hoja rounded-[1.25rem] border border-border bg-surface p-5 shadow-[0_18px_40px_-28px_rgb(7_26_51/0.55)] sm:p-7">
      <h2 className="text-balance text-[1.45rem] font-extrabold leading-tight tracking-tight sm:text-[1.7rem]">Vas rápido. ¿Qué hacemos con las {n} que faltan?</h2>
      <p className="mt-1.5 max-w-xl text-[15px] text-muted-foreground">Quien dejó su correo recibe un aviso cuando lo descartas. Si no los estás leyendo, hay una forma mejor.</p>
      <div className="mt-5 space-y-2.5">
        {vacantes.map((v) => {
          const avisos = cola.filter((c) => c.vacante_id === v.id && recibeCorreo(c)).length;
          return <button key={v.id} type="button" onClick={conCalma(() => void p.accionVacante(v, "cerrar"))} className={opcion}><DoorClosed className="mt-0.5 size-6 shrink-0 text-[#0f7a43]" aria-hidden="true" /><span className="text-[15px]"><span className="block font-extrabold">Ya cubrí «{v.titulo}»</span><span className="text-muted-foreground">Cierra la vacante{avisos ? ` y avisamos por correo a ${avisos === 1 ? "la persona que espera" : `${avisos} personas que esperan`}` : ""}.</span></span></button>;
        })}
        <button type="button" onClick={conCalma(onSeguir)} className={opcion}><Eye className="mt-0.5 size-6 shrink-0 text-[#1d6ff2]" aria-hidden="true" /><span className="text-[15px]"><span className="block font-extrabold">Seguir una por una</span><span className="text-muted-foreground">Te muestro a la siguiente.</span></span></button>
        <button type="button" onClick={conCalma(onLuego)} className={opcion}><Clock className="mt-0.5 size-6 shrink-0 text-[#8a6500]" aria-hidden="true" /><span className="text-[15px]"><span className="block font-extrabold">Dejarlas para después</span><span className="text-muted-foreground">Quedan por revisar y nadie recibe nada.</span></span></button>
        {!seguro ? <button type="button" onClick={conCalma(() => setSeguro(true))} className={opcion}><X className="mt-0.5 size-6 shrink-0 text-destructive" aria-hidden="true" /><span className="text-[15px]"><span className="block font-extrabold">Descartar a las {n}</span><span className="text-muted-foreground">{conCorreo ? `En 4 horas avisamos por correo a ${conCorreo === n ? "todas" : `${conCorreo}`}.` : "Ninguna dejó su correo."}</span></span></button> : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border-2 border-destructive/50 p-4">
            <p className="min-w-0 flex-1 basis-56 text-[15px]"><span className="block font-extrabold">¿Descartar a {n} personas sin leerlas?</span><span className="text-muted-foreground">Las encuentras en «Descartados» si cambias de idea.</span></p>
            <div className="flex gap-2"><button type="button" disabled={guardando} onClick={() => setSeguro(false)} className={btnLinea}>No</button><button type="button" disabled={guardando} onClick={() => { setGuardando(true); void p.moverVarios(cola, "descartado").finally(() => { setGuardando(false); onSeguir(); }); }} className="inline-flex min-h-11 items-center rounded-xl bg-destructive px-4 text-[15px] font-bold text-white hover:brightness-95 disabled:opacity-50">{guardando ? "Guardando…" : "Sí, descartarlas"}</button></div>
          </div>
        )}
      </div>
    </section>
  );
}

function Contenido({ c, ahora }: { c: Candidato; ahora: number }) {
  const p = usePanel();
  return (
    <div className="p-5 sm:p-7">
      <div className="mb-5 flex items-start gap-4">
        <Persona nombre={c.nombre} className="size-14 text-xl" />
        <div className="min-w-0 flex-1">
          <h2 className="text-[1.45rem] font-extrabold leading-tight tracking-tight sm:text-[1.7rem]"><button type="button" onClick={() => p.abrir(c.id)} className="text-left hover:underline hover:decoration-2 hover:underline-offset-4">{c.nombre}</button></h2>
          <p className="mt-1 text-[15px] text-muted-foreground">Aplicó a <span className="font-semibold text-foreground">{p.puesto(c.vacante_id)}</span> <span className="whitespace-nowrap">{hace(c.created_at, ahora)}</span></p>
        </div>
      </div>
      <Aplicacion c={c} corta />
    </div>
  );
}

/** Ya publicó y falta nuestra parte: qué estamos haciendo, cuánto tarda y qué puede adelantar. */
function EnRevision({ vacantes }: { vacantes: Vacante[] }) {
  const p = usePanel();
  const una = vacantes.length === 1;
  return (
    <div className={`${hoja} p-6 sm:p-8`}>
      <h2 className="text-xl font-extrabold">{una ? `«${vacantes[0]!.titulo}» sale en cuanto la aprobemos` : `Tus ${vacantes.length} vacantes salen en cuanto las aprobemos`}</h2>
      <p className="mt-2 max-w-xl text-[15px] text-muted-foreground">{p.empresa.verificada ? `${una ? "La estamos" : "Las estamos"} revisando, casi siempre en menos de 24 horas.` : "Primero confirmamos tu RNC, casi siempre en menos de 24 horas."} Mientras tanto, completa la página de tu empresa: es lo que la gente mira antes de decidir si aplica.</p>
      <div className="mt-5 flex flex-wrap gap-2"><button type="button" onClick={() => p.ir("empresa")} className={btnPrimario}>Completar mi página</button><button type="button" onClick={() => p.ir("publicar")} className={btnLinea}>Publicar otra vacante</button></div>
    </div>
  );
}

/** Nadie espera: en vez de una pantalla vacía, el paso que hace que llegue más gente o que avance quien ya está. */
function AlDia({ vacantes }: { vacantes: Vacante[] }) {
  const p = usePanel();
  const interesan = p.candidatos.filter((c) => c.etapa === "revision");
  const v = vacantes.find((x) => estadoVacante(x).id === "activa");
  const vistas = v ? p.vistas[v.id]?.siempre ?? 0 : 0;
  return (
    <div className={`${hoja} p-6 sm:p-8`}>
      {interesan.length > 0 ? (
        <>
          <h2 className="text-xl font-extrabold">{interesan.length === 1 ? `${primerNombre(interesan[0]!.nombre)} te interesa. ¿Le agendas una entrevista?` : `Te interesan ${interesan.length} personas. ¿A quién entrevistas primero?`}</h2>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {interesan.slice(0, 4).map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-x-2 gap-y-3 py-3.5">
                <button type="button" onClick={() => p.abrir(c.id)} className="flex min-w-0 grow basis-full items-center gap-3 text-left sm:basis-0"><Persona nombre={c.nombre} /><span className="min-w-0"><span className="block truncate font-bold">{c.nombre}</span><span className="block truncate text-sm text-muted-foreground">{p.puesto(c.vacante_id)}</span></span></button>
                {!yaLeEscribio(c) && <button type="button" onClick={() => p.escribir(c)} aria-label={`Escribirle a ${c.nombre}`} className="min-h-11 rounded-xl px-3 text-[15px] font-bold text-[#15803d] hover:bg-[#15803d]/10">Escribirle</button>}
                <button type="button" onClick={() => p.agendar(c)} className={`${btnLinea} max-sm:flex-1`}>Invitar a entrevista</button>
              </li>
            ))}
          </ul>
          {interesan.length > 4 && <button type="button" onClick={() => p.ir("candidatos", { etapa: "revision", vacante: "" })} className={`${btnTexto} mt-2`}>Ver a las {interesan.length}</button>}
        </>
      ) : v ? (
        <>
          <h2 className="text-xl font-extrabold">Haz que «{v.titulo}» llegue a más gente</h2>
          <p className="mt-2 max-w-xl text-[15px] text-muted-foreground">{vistas > 0 ? `${vistas === 1 ? "La ha visto 1 persona" : `La han visto ${vistas.toLocaleString("es-DO")} personas`}. ` : ""}Mándala a los grupos de WhatsApp de tu equipo, ponla en tu Instagram o imprime el cartel con QR para tu local.</p>
          <button type="button" onClick={() => p.compartir(v)} className={`${btnPrimario} mt-5`}>Compartir la vacante</button>
        </>
      ) : (
        <>
          <h2 className="text-xl font-extrabold">¿Qué puesto necesitas cubrir ahora?</h2>
          <p className="mt-2 text-[15px] text-muted-foreground">Publicar es gratis y toma dos minutos. Si ya tienes el flyer, súbelo y llenamos los datos.</p>
          <button type="button" onClick={() => p.ir("publicar")} className={`${btnPrimario} mt-5`}>Publicar una vacante</button>
        </>
      )}
    </div>
  );
}

function Entrevistas({ ahora }: { ahora: number }) {
  const p = usePanel();
  const citas = p.candidatos.filter((c) => c.etapa === "entrevista" && c.entrevista_at).sort((a, b) => a.entrevista_at!.localeCompare(b.entrevista_at!));
  const paso = (c: Candidato) => new Date(c.entrevista_at!).getTime() < ahora - 36e5;
  const decidir = citas.filter(paso), vienen = citas.filter((c) => !paso(c));
  if (!citas.length) return null;
  return (
    <section aria-label="Entrevistas" className={`${hoja} p-5`}>
      {decidir.slice(0, 2).map((c) => {
        const e = evaluacionDe(c);
        const rivales = p.candidatos.filter((x) => x.vacante_id === c.vacante_id && x.id !== c.id && ["revision", "entrevista"].includes(x.etapa)).slice(0, 3);
        const quien = <button type="button" onClick={() => p.abrir(c.id)} className="font-extrabold underline decoration-[#ffd84d] decoration-[3px] underline-offset-4">{c.nombre}</button>;
        return (
          <div key={c.id} className="mb-4 border-b border-border pb-4 last:mb-0 last:border-0 last:pb-0">
            {e ? <p className="text-[15px] font-bold leading-snug">{quien} sacó {nota1(e.media)} de 5 en la entrevista. ¿Qué decides?</p> : <p className="text-[15px] font-bold leading-snug">¿Cómo te fue con {quien}?</p>}
            <p className="mt-0.5 text-sm text-muted-foreground">{p.puesto(c.vacante_id)}, {cuandoEs(c.entrevista_at!, ahora)}</p>
            {!e && <button type="button" onClick={() => p.entrevistar(c)} className={`${btnMorado} mt-2.5 w-full`}><ClipboardList className="size-5" aria-hidden="true" /> Anotar cómo le fue</button>}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => void p.mover(c, "descartado")} className={btnLinea}>Descartar</button>
              <button type="button" onClick={() => void p.mover(c, "contratado")} className={e ? btnWhats : btnLinea}>Contratar</button>
            </div>
            {e && rivales.length > 0 && <button type="button" onClick={() => p.comparar([c.id, ...rivales.map((x) => x.id)])} className={`${btnTexto} mt-1`}><Scale className="size-5" aria-hidden="true" /> Comparar con {rivales.length === 1 ? primerNombre(rivales[0]!.nombre) : `los otros ${rivales.length}`}</button>}
          </div>
        );
      })}
      {vienen.length > 0 && (
        <>
          <h2 className="flex items-center gap-2 font-extrabold"><CalendarClock className="size-5 text-[#7c3aed]" aria-hidden="true" /> Próximas entrevistas</h2>
          <ul className="mt-2 divide-y divide-border">
            {vienen.slice(0, 3).map((c) => (
              <li key={c.id} className="flex items-center gap-2">
                <button type="button" onClick={() => p.abrir(c.id)} className="min-w-0 flex-1 py-2.5 text-left hover:text-[#1557c4]"><span className="block text-[15px] font-bold first-letter:uppercase">{cuandoEs(c.entrevista_at!, ahora)}</span><span className="block truncate text-[15px]">{c.nombre}<span className="text-muted-foreground">, {p.puesto(c.vacante_id)}</span></span></button>
                {!evaluacionDe(c) && <button type="button" onClick={() => p.entrevistar(c)} aria-label={`Guía de preguntas para ${c.nombre}`} className="min-h-11 shrink-0 rounded-xl px-3 text-[15px] font-bold text-[#5b21b6] hover:bg-[#7c3aed]/10">Guía</button>}
              </li>
            ))}
          </ul>
          {citas.length > 3 && <button type="button" onClick={() => p.ir("agenda")} className={btnTexto}>Ver todas las entrevistas</button>}
        </>
      )}
    </section>
  );
}

/** Marcó «Me interesa» pero no le ha escrito: es donde más gente buena se pierde. */
function PorEscribir() {
  const p = usePanel();
  const xs = p.candidatos.filter((c) => c.etapa === "revision" && !yaLeEscribio(c));
  if (!xs.length) return null;
  return (
    <section aria-label="Te interesan y no les has escrito" className={`${hoja} p-5`}>
      <h2 className="font-extrabold">{xs.length === 1 ? "Te interesa y no le has escrito" : `Te interesan ${xs.length} y no les has escrito`}</h2>
      <ul className="mt-1.5 divide-y divide-border">
        {xs.slice(0, 3).map((c) => (
          <li key={c.id} className="flex items-center gap-3 py-2">
            <button type="button" onClick={() => p.abrir(c.id)} className="min-w-0 flex-1 text-left"><span className="block truncate text-[15px] font-bold">{c.nombre}</span><span className="block truncate text-sm text-muted-foreground">{p.puesto(c.vacante_id)}</span></button>
            <button type="button" onClick={() => p.escribir(c)} aria-label={`Escribirle a ${c.nombre}`} className="min-h-11 rounded-xl px-3 text-[15px] font-bold text-[#15803d] hover:bg-[#15803d]/10">Escribirle</button>
          </li>
        ))}
      </ul>
      {xs.length > 3 && <button type="button" onClick={() => p.ir("candidatos", { etapa: "revision", vacante: "" })} className={btnTexto}>Ver a las {xs.length}</button>}
    </section>
  );
}

const CLAVE_AVISOS = "panel-avisos-luego";

/** Una empresa que se entera al momento responde el mismo día. Si dice «ahora no», se le vuelve a ofrecer en dos semanas. */
function Avisos() {
  const p = usePanel();
  const [oculto, setOculto] = useState(true);
  useEffect(() => { try { setOculto(Date.now() - Number(localStorage.getItem(CLAVE_AVISOS) ?? 0) < 14 * 864e5); } catch { setOculto(false); } }, []);
  if (oculto || !p.avisos || p.avisos === "activo" || p.avisos === "no_soporta") return null;
  const dejar = () => { setOculto(true); if (!p.demo) { try { localStorage.setItem(CLAVE_AVISOS, String(Date.now())); } catch { /* sin almacenamiento */ } } };
  return (
    <section aria-label="Avisos" className={`${hoja} p-5`}>
      <h2 className="flex items-center gap-2 font-extrabold"><Bell className="size-5 text-[#1d6ff2]" aria-hidden="true" /> Entérate cuando alguien aplique</h2>
      <p className="mt-1.5 text-[15px] text-muted-foreground">Te llega un aviso a este dispositivo, aunque tengas el panel cerrado.</p>
      <div className="mt-3 flex items-center gap-2"><button type="button" onClick={() => void p.pedirAvisos()} className={btnLinea}>Activar avisos</button><button type="button" onClick={dejar} className="min-h-11 px-3 text-[15px] font-semibold text-muted-foreground hover:text-foreground">Ahora no</button></div>
    </section>
  );
}
