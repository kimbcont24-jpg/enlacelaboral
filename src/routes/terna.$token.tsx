import { createFileRoute, Link } from "@tanstack/react-router";
import { FotoAgente } from "@/components/site/FotoAgente";
import { BadgeCheck, Banknote, Briefcase, Check, CheckCircle2, Clock3, GraduationCap, Linkedin, Loader2, Mail, MapPin, MessageCircle, PhoneCall, RefreshCcw, Search, Sparkles, Star, UserCheck, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { agentePorId, elLa } from "@/lib/agentes";
import { calificarServicio, nombreExtra, plazoDe, rd, experienciaTexto, marcarResultado, pedirReemplazo, repetirPedido, verTerna, waLink, type CandidatoTerna, type VistaTerna } from "@/lib/talento-listo";

export const Route = createFileRoute("/terna/$token")({
  head: () => ({ meta: [{ title: "Tus candidatos | Talento Listo · Enlace Laboral" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Terna,
});

const ETAPAS = [
  { id: "nueva", t: "Pedido recibido", I: CheckCircle2 },
  { id: "armando", t: "Tu reclutador está conversando", I: Search },
  { id: "enviada", t: "Candidatos listos", I: UserCheck },
] as const;

function Terna() {
  const { token } = Route.useParams();
  const [v, setV] = useState<VistaTerna | null | undefined>(undefined);

  useEffect(() => {
    let vivo = true;
    const cargar = () => void verTerna(token).then((x) => { if (vivo) setV(x); });
    cargar();
    const t = setInterval(cargar, 60_000); // si la deja abierta, ve el avance sin recargar
    return () => { vivo = false; clearInterval(t); };
  }, [token]);

  if (v === undefined) return <Marco><Loader2 className="mx-auto mt-24 size-8 animate-spin text-primary" aria-label="Cargando" /></Marco>;
  if (v === null) return <Marco><div className="mx-auto max-w-lg py-24 text-center"><h1 className="text-2xl font-extrabold">Este enlace no es válido</h1><p className="mt-2 text-muted-foreground">Revisa que esté completo o escríbenos a info@enlacelaboralrd.com.</p><Link to="/talento-listo" search={{ vista: "1" }} className="btn-aplicar mt-6 inline-flex h-11 items-center rounded-xl px-5">Pedir candidatos</Link></div></Marco>;

  const lista = v.estado === "enviada" || v.estado === "cerrada";
  const paso = lista ? 2 : v.estado === "armando" ? 1 : 0;
  const horas = Math.max(0, plazoDe(v) - Math.floor((Date.now() - new Date(v.creada).getTime()) / 36e5));

  return (
    <Marco>
      <header className="hero-dark px-4 pb-10 pt-10 sm:px-6">
        <div className="relative mx-auto max-w-4xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[#8EC1FF]">Talento Listo · {v.empresa}</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight md:text-4xl">{v.puesto}</h1>
          <p className="mt-2 inline-flex flex-wrap items-center gap-x-4 gap-y-1 text-white/80"><span className="inline-flex items-center gap-1.5"><MapPin className="size-4" /> {v.provincia}</span><span className="inline-flex items-center gap-1.5"><Briefcase className="size-4" /> {v.area}</span><span className="inline-flex items-center gap-1.5"><Users className="size-4" /> {v.cantidad} candidatos</span>{v.gratis && <span className="rounded-full bg-[#ffd84d] px-2.5 py-0.5 text-xs font-extrabold text-[#071A33]">Primer pedido</span>}</p>
          {((v.extras?.length ?? 0) > 0 || v.frecuencia === "mensual") && (
            <p className="mt-3 flex flex-wrap gap-1.5 text-xs font-bold">
              {v.frecuencia === "mensual" && <span className="rounded-full bg-[#16a34a] px-2.5 py-1 text-white">Plan mensual</span>}
              {v.extras?.map((x) => <span key={x} className={`rounded-full px-2.5 py-1 ${x === "urgente" ? "bg-[#ef4444] text-white" : "bg-white/15 text-white"}`}>{x === "urgente" ? "Exprés · 48 h" : nombreExtra(x)}</span>)}
              {v.total_cotizado ? <span className="rounded-full bg-white/10 px-2.5 py-1 text-white/80">Cotizado: {rd(v.total_cotizado)} + ITBIS</span> : null}
            </p>
          )}

          <ol className="mt-8 grid grid-cols-3 gap-2">
            {ETAPAS.map((e, i) => (
              <li key={e.id} className="flex flex-col items-center text-center">
                <span className={`grid size-11 place-items-center rounded-full ${i < paso ? "bg-success text-white" : i === paso ? `bg-[#1d6ff2] text-white ${lista ? "" : "tl-pulso"}` : "bg-white/10 text-white/50"}`}>{i < paso || (lista && i === paso) ? <Check className="size-5" /> : <e.I className="size-5" />}</span>
                <span className={`mt-2 text-xs font-semibold sm:text-sm ${i <= paso ? "text-white" : "text-white/50"}`}>{e.t}</span>
              </li>
            ))}
          </ol>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Equipo v={v} />
        {!lista && v.estado !== "descartada" && (
          <div className="rounded-3xl border border-border bg-surface p-6 text-center">
            <Clock3 className="mx-auto size-9 text-primary" />
            <h2 className="mt-3 text-xl font-extrabold">{v.estado === "armando" ? "Tu reclutador está conversando con candidatos" : "Ya recibimos tu pedido"}</h2>
            <p className="mx-auto mt-2 max-w-lg text-muted-foreground">
              {v.estado === "armando"
                ? `Le presentamos tu oportunidad a ${v.invitados} ${v.invitados === 1 ? "persona" : "personas"} y ${v.interesados === 1 ? "1 ya dijo" : `${v.interesados} ya dijeron`} que sí. Te avisamos en cuanto tus ${v.cantidad} candidatos estén listos.`
                : "Tu reclutador te escribe en las próximas 24 horas para afinar los detalles y empezar la búsqueda."}
            </p>
            {v.estado === "armando" && (
              <div className="mx-auto mt-5 max-w-sm">
                <div className="flex justify-between text-xs font-semibold text-muted-foreground"><span>Candidatos listos</span><span>{Math.min(v.interesados, v.cantidad)} de {v.cantidad}</span></div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-[#1d6ff2] transition-all" style={{ width: `${Math.min(100, (v.interesados / v.cantidad) * 100)}%` }} /></div>
              </div>
            )}
            {horas > 0 && <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-1.5 text-sm font-semibold">Tiempo prometido: quedan {horas} h</p>}
            <p className="mt-4 text-xs text-muted-foreground">Esta página se actualiza sola. Guárdala: es tu enlace privado.</p>
          </div>
        )}
        {v.estado === "descartada" && <p className="rounded-3xl border border-border bg-surface p-6 text-center text-muted-foreground">Este pedido se cerró. Si todavía necesitas candidatos, escríbenos a info@enlacelaboralrd.com.</p>}

        {lista && (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="eyebrow">Tus candidatos listos{v.reclutador ? ` · Reclutador: ${v.reclutador}` : ""}{agentePorId(v.agente) ? ` · con ${agentePorId(v.agente)!.nombre}, ${agentePorId(v.agente)!.rol.toLowerCase()} virtual` : ""}</p>
                <h2 className="mt-1 text-2xl font-extrabold">{v.candidatos.length} {v.candidatos.length === 1 ? "persona lista" : "personas listas"} para {v.puesto}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{v.candidatos.length === 1 ? "Confirmó que le interesa tu oportunidad. Escríbele hoy" : "Todas confirmaron que les interesa tu oportunidad. Escríbeles hoy"}: la rapidez marca la diferencia.</p>
              </div>
            </div>
            <div className="mt-6 space-y-4">{v.candidatos.map((c, i) => <Ficha key={c.id} c={c} i={i} token={token} puesto={v.puesto} empresa={v.empresa} reemplazos={!!v.enviada && Date.now() - new Date(v.enviada).getTime() < 15 * 864e5} />)}</div>
            <Resultados v={v} />
            <Calificar token={token} v={v} />
            <OtraVez token={token} v={v} />
            <p className="mt-6 flex items-start gap-2 text-xs text-muted-foreground"><BadgeCheck className="mt-0.5 size-4 shrink-0" /> Estos datos se comparten con permiso de cada persona y solo para este proceso de selección (Ley 172-13). No los compartas con terceros.</p>
          </>
        )}
        <Linea v={v} />
      </main>
    </Marco>
  );
}

function Ficha({ c, i, token, puesto, empresa, reemplazos }: { c: CandidatoTerna; i: number; token: string; puesto: string; empresa: string; reemplazos: boolean }) {
  const [res, setRes] = useState(c.resultado);
  const [reemp, setReemp] = useState(c.reemplazo ?? null);
  const [motivo, setMotivo] = useState<string | null>(null);
  const reemplazar = async () => {
    const r = await pedirReemplazo(token, c.id, motivo ?? "");
    if (r === "ok" || r === "ya_pedido") { setReemp(new Date().toISOString()); setMotivo(null); return void toast.success("Listo. Tu reclutador ya está buscando a otra persona."); }
    toast.error(r === "vencido" ? "Los reemplazos sin costo eran por 15 días. Escríbenos y lo vemos." : "No se pudo pedir. Intenta otra vez.");
  };
  const marcar = async (r: NonNullable<CandidatoTerna["resultado"]>) => {
    const ok = await marcarResultado(token, c.id, r);
    if (!ok) return void toast.error("No se pudo guardar. Intenta otra vez.");
    setRes(r);
    toast.success(r === "contratado" ? "¡Felicidades por tu nueva contratación!" : "Anotado. Gracias.");
  };
  const iniciales = c.nombre.split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
  const primer = c.nombre.split(" ")[0];
  const msj = `Hola, ${primer}. Te escribo de ${empresa} por la oportunidad de ${puesto} que te compartió Enlace Laboral. ¿Cuándo podemos conversar?`;
  return (
    <article className="tl-ficha overflow-hidden rounded-3xl border border-border bg-surface" style={{ animationDelay: `${i * 0.12}s` }}>
      <div className="flex flex-wrap items-start gap-4 p-5">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#1d6ff2] to-[#0a2f5c] text-lg font-extrabold text-white">{iniciales}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-extrabold">{c.nombre}</h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] font-extrabold text-[#166534]"><Check className="size-3" /> Le interesa</span>
            {c.verificado && <span className="inline-flex items-center gap-1 rounded-full bg-[#dbeafe] px-2 py-0.5 text-[11px] font-extrabold text-[#1e40af]"><PhoneCall className="size-3" /> Confirmado por reclutador</span>}
            {res === "contratado" && <span className="rounded-full bg-[#ffd84d] px-2 py-0.5 text-[11px] font-extrabold text-[#071A33]">Contratada</span>}
            {c.nuevo && <span className="rounded-full bg-[#ede9fe] px-2 py-0.5 text-[11px] font-extrabold text-[#5b21b6]">Nueva · reemplazo</span>}
            {reemp && <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-extrabold text-muted-foreground">Reemplazo en camino</span>}
          </div>
          <p className="text-sm text-muted-foreground">{c.puesto} · {c.area}{c.nivel ? ` · ${c.nivel}` : ""}</p>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <li className="inline-flex items-center gap-1.5"><MapPin className="size-4 text-muted-foreground" /> {c.provincia}{c.movilidad ? " · puede moverse" : ""}</li>
            {c.experiencia && <li className="inline-flex items-center gap-1.5"><Briefcase className="size-4 text-muted-foreground" /> {experienciaTexto(c.experiencia)}</li>}
            {c.estudios && <li className="inline-flex items-center gap-1.5"><GraduationCap className="size-4 text-muted-foreground" /> {c.estudios}</li>}
            {(c.disponible_desde || c.disponibilidad) && <li className="inline-flex items-center gap-1.5"><Clock3 className="size-4 text-muted-foreground" /> Empieza: {c.disponible_desde || c.disponibilidad}</li>}
            {c.expectativa && <li className="inline-flex items-center gap-1.5"><Banknote className="size-4 text-muted-foreground" /> Aspira: {c.expectativa}</li>}
          </ul>
        </div>
      </div>
      {c.nota && <div className="mx-5 mb-4 rounded-2xl bg-[#f0f6ff] p-4 text-sm dark:bg-[#0c2347]"><p className="inline-flex items-center gap-1.5 font-extrabold text-[#1557c4]"><Sparkles className="size-4" /> Por qué encaja</p><p className="mt-1 leading-relaxed">{c.nota}</p></div>}
      {(c.habilidades || c.resumen) && (
        <div className="space-y-2 px-5 pb-4 text-sm">
          {c.habilidades && <p><b>Habilidades:</b> {c.habilidades}</p>}
          {c.resumen && <p className="text-muted-foreground">{c.resumen}</p>}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-border bg-secondary/30 px-5 py-4">
        {c.whatsapp && <a href={waLink(c.whatsapp, msj)} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#25D366] px-4 text-sm font-bold text-white"><MessageCircle className="size-4" /> WhatsApp</a>}
        {c.correo && <a href={`mailto:${c.correo}?subject=${encodeURIComponent(`${puesto} · ${empresa}`)}&body=${encodeURIComponent(msj)}`} className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-background px-4 text-sm font-semibold hover:border-primary"><Mail className="size-4" /> Correo</a>}
        {c.linkedin && <a href={c.linkedin.startsWith("http") ? c.linkedin : `https://${c.linkedin}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-background px-4 text-sm font-semibold hover:border-primary"><Linkedin className="size-4" /> LinkedIn</a>}
        <span className="ml-auto flex flex-wrap gap-1.5" role="group" aria-label="¿Qué pasó con esta persona?">
          {([["entrevista", "La entrevisté"], ["contratado", "La contraté"], ["no_encaja", "No encajó"]] as const).map(([k, t]) => (
            <button key={k} type="button" onClick={() => void marcar(k)} aria-pressed={res === k} className={`h-9 rounded-lg border px-3 text-xs font-bold transition ${res === k ? "border-[#1d6ff2] bg-[#1d6ff2] text-white" : "border-border bg-background hover:border-primary"}`}>{t}</button>
          ))}
        </span>
      </div>
      {reemplazos && !reemp && res !== "contratado" && (
        <div className="border-t border-border px-5 py-3 text-sm">
          {motivo === null ? (
            <button type="button" onClick={() => setMotivo("")} className="inline-flex items-center gap-1.5 font-semibold text-muted-foreground hover:text-primary"><RefreshCcw className="size-4" /> ¿No responde o ya no está disponible? Pide un reemplazo sin costo</button>
          ) : (
            <div className="flex flex-wrap gap-2">
              <input className="h-10 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-primary" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo (ej.: no contesta, ya consiguió trabajo, no llegó a la entrevista)" maxLength={300} autoFocus />
              <button type="button" onClick={() => void reemplazar()} className="btn-aplicar h-10 rounded-xl px-4 text-sm">Pedir reemplazo</button>
              <button type="button" onClick={() => setMotivo(null)} className="h-10 rounded-xl px-3 text-sm font-semibold text-muted-foreground">Cancelar</button>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

/** El equipo que lleva el pedido: la persona y el agente virtual de su sector. */
function Equipo({ v }: { v: VistaTerna }) {
  const ag = agentePorId(v.agente);
  if (!ag && !v.reclutador) return null;
  return (
    <section className="mb-6 flex flex-wrap items-center gap-4 rounded-3xl border border-border bg-surface p-5">
      {ag && <FotoAgente ag={ag} px={72} />}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Tu equipo en este pedido</p>
        <p className="mt-0.5 text-lg font-extrabold leading-tight">{v.reclutador ? `${v.reclutador}, tu reclutador` : "Equipo de reclutadores de Enlace"}{ag ? <span className="font-semibold text-muted-foreground"> · con {ag.nombre}</span> : null}</p>
        {ag && <p className="text-sm text-muted-foreground">{ag.nombre} es {elLa(ag)} {ag.rol.toLowerCase()} virtual de Enlace para {ag.sector.toLowerCase()}. {ag.estilo} Busca en el Banco, prepara los mensajes y te avisa de cada avance; las decisiones las toma tu reclutador.</p>}
        {ag && <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs"><span className="font-bold text-muted-foreground">Lo que mira primero:</span>{ag.mira.map((m) => <span key={m} className="rounded-full px-2 py-0.5 font-semibold" style={{ background: `${ag.de}1f`, color: ag.a }}>{m}</span>)}</p>}
      </div>
    </section>
  );
}

/** Línea de tiempo: todo lo que pasó con el pedido, en orden. Da tranquilidad (sabes qué pasa sin preguntar). */
function Linea({ v }: { v: VistaTerna }) {
  const eventos = [{ at: v.creada, texto: "Recibimos tu pedido.", quien: "Sistema" }, ...(v.eventos ?? [])];
  if (v.enviada && !eventos.some((e) => /entreg/i.test(e.texto))) eventos.push({ at: v.enviada, texto: `Te entregamos tu lista de ${v.candidatos.length} candidatos.`, quien: "Sistema" });
  eventos.sort((a, b) => a.at.localeCompare(b.at));
  return (
    <section className="mt-10">
      <h2 className="text-lg font-extrabold">Lo que ha pasado con tu pedido</h2>
      <ol className="relative mt-4 space-y-4 border-l-2 border-border pl-6">
        {eventos.map((e, i) => (
          <li key={`${e.at}-${i}`} className="relative">
            <span className={`absolute -left-[31px] top-1 size-3.5 rounded-full ring-4 ring-background ${i === eventos.length - 1 ? "bg-[#1d6ff2]" : "bg-muted-foreground/40"}`} />
            <p className="text-sm">{e.texto}</p>
            <p className="text-xs text-muted-foreground">{new Date(e.at).toLocaleString("es-DO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}{e.quien && e.quien !== "Sistema" && e.quien !== "Empresa" ? ` · ${e.quien}` : ""}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Resultado del pedido en números: entrevistas y contrataciones que la empresa va marcando. */
function Resultados({ v }: { v: VistaTerna }) {
  const ent = v.candidatos.filter((c) => c.resultado === "entrevista" || c.resultado === "contratado").length;
  const con = v.candidatos.filter((c) => c.resultado === "contratado").length;
  const dia = v.enviada ? Math.min(15, Math.floor((Date.now() - new Date(v.enviada).getTime()) / 864e5)) : 0;
  return (
    <section className="mt-8 grid gap-3 sm:grid-cols-3">
      <div className="rounded-3xl bg-secondary/60 p-4"><p className="text-xs font-semibold text-muted-foreground">Entrevistadas</p><p className="text-3xl font-extrabold">{ent}</p></div>
      <div className="rounded-3xl bg-secondary/60 p-4"><p className="text-xs font-semibold text-muted-foreground">Contratadas</p><p className="text-3xl font-extrabold text-success">{con}</p></div>
      <div className="rounded-3xl bg-secondary/60 p-4"><p className="text-xs font-semibold text-muted-foreground">Reemplazos sin costo</p><p className="text-sm font-bold">{dia < 15 ? `Día ${dia} de 15: puedes pedirlos en cada ficha` : "Terminó el período de 15 días"}</p></div>
    </section>
  );
}

function Calificar({ token, v }: { token: string; v: VistaTerna }) {
  const [e, setE] = useState(v.calificacion ?? 0);
  const [c, setC] = useState(v.comentario ?? "");
  const [listo, setListo] = useState(!!v.calificacion);
  const enviar = async () => {
    if (!e) return void toast.error("Toca las estrellas para calificar.");
    const ok = await calificarServicio(token, e, c);
    if (!ok) return void toast.error("No se pudo guardar.");
    setListo(true); toast.success("¡Gracias! Tu opinión nos ayuda a mejorar.");
  };
  return (
    <section className="mt-6 rounded-3xl border border-border bg-surface p-5">
      <p className="font-extrabold">¿Cómo te pareció el servicio?</p>
      <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Calificación">
        {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={e === n} onClick={() => { setE(n); setListo(false); }} aria-label={`${n} de 5`}><Star className={`size-8 ${n <= e ? "fill-[#ffd84d] text-[#e0b100]" : "text-muted-foreground/40"}`} /></button>)}
      </div>
      {!listo && e > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          <input className="h-10 min-w-0 flex-1 rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-primary" value={c} onChange={(x) => setC(x.target.value)} placeholder="¿Qué nos faltó o qué te gustó? (opcional)" maxLength={600} />
          <button type="button" onClick={() => void enviar()} className="btn-aplicar h-10 rounded-xl px-4 text-sm">Enviar</button>
        </div>
      )}
      {listo && <p className="mt-2 text-sm text-muted-foreground">Gracias por tu opinión.</p>}
    </section>
  );
}

/** Repetir el pedido con un toque: mismo puesto, mismo equipo, que ya conoce la empresa. */
function OtraVez({ token, v }: { token: string; v: VistaTerna }) {
  const navigate = useNavigate();
  const [ocupado, setOcupado] = useState(0);
  const opciones = v.tipo === "profesional" ? [3, 5] : [5, 10, 20];
  const pedir = async (n: number) => {
    setOcupado(n);
    const nuevo = await repetirPedido(token, n);
    setOcupado(0);
    if (!nuevo) return void toast.error("No se pudo. Intenta en unos minutos.");
    toast.success("¡Pedido hecho! Tu equipo ya está en eso.");
    void navigate({ to: "/terna/$token", params: { token: nuevo } });
  };
  return (
    <section className="mt-6 rounded-3xl bg-[#071A33] p-5 text-white">
      <p className="text-xs font-bold uppercase tracking-widest text-[#ffd84d]">¿Necesitas más personas?</p>
      <p className="mt-1 text-lg font-extrabold">Pide otra lista para {v.puesto} con un toque</p>
      <p className="mt-1 text-sm text-white/75">Mismo equipo, que ya conoce tu empresa. Lista en 72 horas.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {opciones.map((n) => <button key={n} type="button" disabled={!!ocupado} onClick={() => void pedir(n)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-extrabold text-[#071A33] disabled:opacity-60">{ocupado === n ? <Loader2 className="size-4 animate-spin" /> : <Users className="size-4" />} {n} candidatos más</button>)}
      </div>
    </section>
  );
}

function Marco({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-background text-foreground"><Header />{children}<Footer /></div>;
}
