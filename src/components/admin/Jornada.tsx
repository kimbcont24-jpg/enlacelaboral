/**
 * «Tu jornada»: en vez de una pared de avisos, el panel escoge UNA cosa a la vez (la que más destraba),
 * dice por qué importa y cuánto toma, y deja resolverla ahí mismo. Al lado, lo que está pasando en Enlace.
 */
import { useMemo, useState, type CSSProperties } from "react";
import { ArrowRight, Bell, BriefcaseBusiness, Building2, Check, ChevronDown, Clock, Copy, FileText, Loader2, MessageCircle, PartyPopper, Sparkles, UserRound, type LucideIcon } from "lucide-react";
import { toast } from "sonner";

import { fechaRD, haceDesde, type TabId } from "@/components/admin/comun";
import { AREA } from "@/components/admin/estructura";
import type { Panel } from "@/components/admin/Inicio";
import { guardarDia, leerDia, mensajeCandidatos, useJornada, whatsapp, type DatosJornada, type Evento, type Pulso, type RefFicha } from "@/lib/panel-admin";
import { cn } from "@/lib/utils";

type Accion = { t: string; href?: string; run?: () => void };
export type Tarea = { id: string; peso: number; min: number; titulo: string; porque: string; accion: Accion; otra?: Accion };

const s = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
const copiar = async (t: string, ok: string) => { try { await navigator.clipboard.writeText(t); toast.success(ok); } catch { toast.error("No se pudo copiar."); } };
const dias = (f: string) => Math.max(1, Math.floor((Date.now() - new Date(f).getTime()) / 864e5));

type Ayuda = { ayuda: number; otros: number };
function armar(j: DatosJornada, p: Panel | undefined, u: Pulso, m: Ayuda | undefined, discriminan: number, ir: (t: TabId) => void, ver: (f: RefFicha) => void): Tarea[] {
  const l: Tarea[] = [];
  if (m?.ayuda) l.push({ id: "ayuda", peso: 100, min: 4, titulo: `${s(m.ayuda, "persona pidió", "personas pidieron")} ayuda para entrar`, porque: "Alguien está trancado con su cuenta. Es lo primero, porque si no entra, se va.", accion: { t: "Responder", run: () => ir("empresas") } });
  if (m?.otros) l.push({ id: "mensajes", peso: 62, min: 4, titulo: `${s(m.otros, "mensaje", "mensajes")} de contacto sin atender`, porque: "Incluye solicitudes de datos personales, que tienen plazo para responderse.", accion: { t: "Ver mensajes", run: () => ir("empresas") } });
  if (p?.pedidos.por_entregar) l.push({ id: "entregar", peso: 90, min: 10, titulo: `${s(p.pedidos.por_entregar, "pedido pagado", "pedidos pagados")} por entregar`, porque: "Ya pagaron y la promesa es entregar en menos de 24 horas.", accion: { t: "Ver pedidos", run: () => ir("pedidos") } });
  for (const r of j.reportes) l.push({ id: `rep:${r.id}`, peso: r.n >= 3 ? 95 : 80, min: 2, titulo: `Revisa «${r.titulo}»: ${s(r.n, "reporte", "reportes")}`, porque: r.motivo ? `Motivo: ${r.motivo}.` : "Alguien avisó que algo no está bien en esta vacante.", accion: { t: "Revisar", run: () => ir("reportes") }, otra: { t: "Ver ficha", run: () => ver({ tipo: "vacante", ref: r.id }) } });

  if (discriminan) l.push({ id: "discriminan", peso: 78, min: discriminan * 2, titulo: `${s(discriminan, "vacante publicada discrimina", "vacantes publicadas discriminan")}`, porque: "Piden edad, sexo, foto u otra cosa que no se permite en Enlace. Ábrela, quita esa parte y guarda.", accion: { t: "Corregir", run: () => ir("reportes") } });

  // Dudas: se agrupan por contacto, porque una sola llamada puede destrabar varias.
  const grupos = new Map<string, DatosJornada["borradores"]>();
  for (const b of j.borradores.filter((x) => x.duda !== null)) { const k = (b.telefono ?? "").replace(/\D/g, "") || (b.correo ?? "").toLowerCase() || b.id; grupos.set(k, [...(grupos.get(k) ?? []), b]); }
  for (const [k, g] of grupos) {
    const b = g[0]!, quien = b.nombre?.trim() || b.empresa || "la empresa", wa = whatsapp(b.telefono);
    l.push({ id: `duda:${k}`, peso: 68 + Math.min(20, g.length * 3), min: 5, titulo: g.length > 1 ? `Confirma con ${quien}: un contacto destraba ${g.length} vacantes` : `Confirma con ${quien} «${b.titulo ?? "su vacante"}»`, porque: b.duda || "Quedó una duda por confirmar antes de publicar.", accion: wa ? { t: "Abrir WhatsApp", href: wa } : { t: "Ver borradores", run: () => ir("borradores") }, otra: wa ? { t: "Ver borradores", run: () => ir("borradores") } : undefined });
  }
  const listos = j.borradores.filter((x) => x.duda === null);
  if (listos.length) l.push({ id: "listos", peso: 76, min: Math.min(15, listos.length * 2), titulo: listos.length === 1 ? `Borrador sin dudas: «${listos[0]!.titulo ?? "sin título"}»` : `${listos.length} borradores sin dudas pendientes`, porque: `${listos.length === 1 ? "Llegó" : "El más viejo llegó"} ${haceDesde(listos[0]!.creado)}. Mientras más rápido sale, más confía quien la envió.`, accion: { t: "Revisar y publicar", run: () => ir("borradores") } });
  if (j.revision.length) l.push({ id: "revision", peso: 74, min: j.revision.length * 2, titulo: `${s(j.revision.length, "vacante", "vacantes")} por aprobar`, porque: j.revision.slice(0, 3).map((v) => v.titulo).join(", ") + ".", accion: { t: "Revisar", run: () => ir("aprobar") } });
  if (u.ternas + u.si) l.push({ id: "ternas", peso: 65, min: 6, titulo: `Talento Listo: ${s(u.ternas + u.si, "respuesta", "respuestas")} por atender`, porque: "Hay empresas o candidatos esperando el siguiente paso.", accion: { t: "Abrir Talento Listo", run: () => ir("talento") } });

  for (const c of j.candidatos_esperando) {
    const msj = mensajeCandidatos(c), wa = whatsapp(c.telefono, msj);
    l.push({ id: `cand:${c.id}`, peso: 50 + Math.min(24, c.n), min: 2, titulo: `${c.nombre} tiene ${s(c.n, "candidato", "candidatos")} sin revisar`, porque: `El más antiguo espera hace ${s(dias(c.desde), "día", "días")}. Un recordatorio cuida a esas personas y a la empresa.`, accion: wa ? { t: "Recordar por WhatsApp", href: wa } : { t: "Copiar recordatorio", run: () => void copiar(msj, "Recordatorio copiado. Envíalo por el canal que uses con esta empresa.") }, otra: { t: "Ver empresa", run: () => ver({ tipo: "empresa", ref: c.slug }) } });
  }
  if (p?.hojas.con_error) l.push({ id: "hojas", peso: 60, min: 3, titulo: `${s(p.hojas.con_error, "hoja de Google", "hojas de Google")} con error`, porque: "Esas vacantes no están entrando.", accion: { t: "Ver hojas", run: () => ir("masiva") } });
  const nuevas = j.sin_verificar.filter((e) => !/\(prueba\)/i.test(e.nombre));
  if (nuevas.length) l.push({ id: "verificar", peso: 58, min: nuevas.length * 3, titulo: `${s(nuevas.length, "empresa espera", "empresas esperan")} verificación`, porque: `${nuevas.slice(0, 3).map((e) => e.nombre).join(", ")}. Hasta que las verifiques, sus vacantes quedan en revisión.`, accion: { t: "Verificar", run: () => ir("empresas") }, otra: { t: "Ver la más nueva", run: () => ver({ tipo: "empresa", ref: nuevas[0]!.slug }) } });
  if (u.opiniones) l.push({ id: "opiniones", peso: 45, min: u.opiniones * 2, titulo: `${s(u.opiniones, "opinión", "opiniones")} por moderar`, porque: "No se publican hasta que las leas.", accion: { t: "Moderar", run: () => ir("opiniones") } });
  if (u.contrataciones) l.push({ id: "contrat", peso: 44, min: 2, titulo: `${s(u.contrataciones, "persona consiguió", "personas consiguieron")} empleo`, porque: "Buena noticia. Mira si dio permiso para contar su historia.", accion: { t: "Ver", run: () => ir("contrataciones") } });
  for (const v of j.por_vencer) l.push({ id: `vence:${v.id}`, peso: 34 + Math.min(12, v.vistas / 30), min: 1, titulo: `«${v.titulo}» vence el ${new Date(v.vence).toLocaleDateString("es-DO", { timeZone: "America/Santo_Domingo", day: "numeric", month: "short" })} y la gente la busca`, porque: `${v.vistas.toLocaleString("es-DO")} vistas${v.empresa ? ` · ${v.empresa}` : ""}. Si sigue abierta, renuévala desde su ficha.`, accion: { t: "Abrir ficha", run: () => ver({ tipo: "vacante", ref: v.id }) } });
  if (p?.pedidos.sin_pagar) l.push({ id: "sinpagar", peso: 32, min: 2, titulo: `${s(p.pedidos.sin_pagar, "pedido espera", "pedidos esperan")} pago`, porque: "Confirma si ya llegó el comprobante.", accion: { t: "Ver pedidos", run: () => ir("pedidos") } });
  if (u.encuestas) l.push({ id: "encuestas", peso: 30, min: 2, titulo: `${s(u.encuestas, "respuesta", "respuestas")} de encuesta por revisar`, porque: "Son nombres de empresa nuevos que aún no cuentan en el resultado.", accion: { t: "Revisar", run: () => ir("encuestas") } });
  if (u.avisos) l.push({ id: "avisosrec", peso: 28, min: 5, titulo: `Avisa a ${Math.min(5, u.avisos)} reclutadores de LinkedIn`, porque: `Hay ${u.avisos} en la lista. Con 5 al día avanzas sin saturarte.`, accion: { t: "Empezar", run: () => ir("avisosrec") } });
  if (u.marca) l.push({ id: "marca", peso: 20, min: 3, titulo: `${s(u.marca, "empresa mejoró", "empresas mejoraron")} su marca empleadora`, porque: "Son las que más cuidan su imagen: buenas candidatas para destacar.", accion: { t: "Ver", run: () => ir("marcaemp") } });
  return l.sort((a, b) => b.peso - a.peso);
}

/** De qué área es cada asunto: el mismo color e ícono del menú. */
const DE_AREA: [RegExp, keyof typeof AREA][] = [[/^(rep:|duda:|vence:|listos|revision|hojas|discriminan)/, "vacantes"], [/^(ternas|opiniones|contrat|encuestas)/, "candidatos"], [/^(entregar|sinpagar)/, "ingresos"]];
const areaDe = (id: string) => AREA[DE_AREA.find(([r]) => r.test(id))?.[1] ?? "empresas"];

function Boton({ a, clase, alUsar }: { a: Accion; clase: string; alUsar?: () => void }) {
  return a.href
    ? <a href={a.href} target="_blank" rel="noopener noreferrer" className={clase} onClick={alUsar}><MessageCircle className="size-4" aria-hidden="true" />{a.t}</a>
    : <button type="button" className={clase} onClick={() => { alUsar?.(); a.run?.(); }}>{a.t}</button>;
}

const EVENTO: Record<Evento["tipo"], { i: LucideIcon; c: string; t: (e: Evento) => string }> = {
  aplicacion: { i: UserRound, c: "bg-primary/10 text-primary", t: () => "aplicó a" },
  empresa: { i: Building2, c: "bg-[#fff4d6] text-[#7a5600]", t: () => "creó su cuenta" },
  borrador: { i: FileText, c: "bg-[#fff4d6] text-[#7a5600]", t: () => "llegó como vacante" },
  banco: { i: Sparkles, c: "bg-success/10 text-success", t: () => "entró al Banco de Talento" },
  alerta: { i: Bell, c: "bg-muted text-foreground", t: () => "alerta nueva" },
  contratacion: { i: PartyPopper, c: "bg-success/10 text-success", t: () => "consiguió empleo" },
};

function EnVivo({ lista, onVer, onIr }: { lista: Evento[]; onVer: (f: RefFicha) => void; onIr: (t: TabId) => void }) {
  const [todo, setTodo] = useState(false);
  return (
    <section aria-labelledby="en-vivo" className="flex flex-col rounded-3xl border border-border bg-surface p-5">
      <h2 id="en-vivo" className="flex items-center gap-2 text-base font-extrabold"><span className="relative flex size-2.5" aria-hidden="true"><span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:hidden" /><span className="relative inline-flex size-2.5 rounded-full bg-success" /></span>Pasando ahora</h2>
      <ol className="mt-3 flex-1 space-y-0.5">
        {lista.slice(0, todo ? 16 : 7).map((e, i) => {
          const x = EVENTO[e.tipo];
          const abre = e.ficha === "borrador" ? () => onIr("borradores") : e.ficha && e.ref ? () => onVer({ tipo: e.ficha as RefFicha["tipo"], ref: e.ref! }) : null;
          const cuerpo = <>
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", x.c)}><x.i className="size-4" aria-hidden="true" /></span>
            <span className="min-w-0 flex-1 text-sm leading-snug"><span className="line-clamp-2"><strong>{e.texto}</strong> {x.t(e)}{e.detalle ? <> {e.tipo === "aplicacion" ? <strong>{e.detalle}</strong> : `· ${e.detalle}`}</> : null}</span><time className="text-xs text-muted-foreground" dateTime={e.t} title={fechaRD(e.t)}>{haceDesde(e.t)}</time></span>
          </>;
          return <li key={`${e.tipo}${e.t}${i}`} className="adm-entra">{abre ? <button type="button" onClick={abre} className="flex w-full items-start gap-3 rounded-xl p-2 text-left hover:bg-muted">{cuerpo}</button> : <div className="flex items-start gap-3 p-2">{cuerpo}</div>}</li>;
        })}
      </ol>
      {lista.length > 7 && <button type="button" onClick={() => setTodo(!todo)} aria-expanded={todo} className="mt-2 self-start rounded-lg px-2 py-1 text-sm font-bold text-primary hover:underline">{todo ? "Ver menos" : "Ver más movimientos"}</button>}
    </section>
  );
}

const HOY: [keyof DatosJornada["hoy"], string, TabId][] = [["aplicaciones", "Aplicaciones", "aplicaciones"], ["cuentas", "Cuentas nuevas", "usuarios"], ["alertas", "Alertas", "correos"], ["banco", "Banco de Talento", "banco"], ["vacantes", "Vacantes", "vacantes"]];
/** Compara con un día igual; con números chiquitos no exagera. */
function lectura([hoy, normal]: [number, number]) {
  const dif = hoy - normal;
  if (Math.abs(dif) < 2 || Math.abs(dif) < normal * 0.2) return { t: "como siempre", c: "text-muted-foreground" };
  return dif > 0 ? { t: `más que lo normal (${Math.round(normal)})`, c: "text-success" } : { t: `menos que lo normal (${Math.round(normal)})`, c: "text-[#8a5200]" };
}

export function Jornada({ saludo, panel, pulso, mensajes, discriminan, onIr, onVer }: { saludo: string; panel?: Panel; pulso: Pulso; mensajes?: Ayuda; discriminan: number; onIr: (t: TabId) => void; onVer: (f: RefFicha) => void }) {
  const q = useJornada();
  const [mem, setMem] = useState(leerDia);
  const [elegida, setElegida] = useState<string | null>(null);
  const [todas, setTodas] = useState(false);
  const j = q.data;
  const tareas = useMemo(() => (j ? armar(j, panel, pulso, mensajes, discriminan, onIr, onVer) : []), [j, panel, pulso, mensajes, discriminan, onIr, onVer]);
  if (q.isLoading) return <div className="grid h-72 place-items-center rounded-3xl bg-muted/60"><Loader2 className="size-6 animate-spin text-primary" aria-label="Cargando tu jornada" /></div>;
  if (!j) return <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm">No pude cargar tu jornada. <button type="button" className="font-bold underline" onClick={() => void q.refetch()}>Intentar de nuevo</button></p>;

  const quedan = tareas.filter((t) => !mem.hechas.includes(t.id) && !mem.pospuestas.includes(t.id));
  const actual = quedan.find((t) => t.id === elegida) ?? quedan[0];
  const resto = quedan.filter((t) => t !== actual);
  const minutos = quedan.reduce((a, t) => a + t.min, 0);
  const total = quedan.length + mem.hechas.length;
  const marcar = (id: string, donde: "hechas" | "pospuestas") => { const n = { ...leerDia() }; n[donde] = [...new Set([...n[donde], id])]; guardarDia(n); setMem(n); setElegida(null); };
  const traer = () => { const n = { ...leerDia(), pospuestas: [] }; guardarDia(n); setMem(n); };
  const dia = new Date().toLocaleDateString("es-DO", { timeZone: "America/Santo_Domingo", weekday: "long" });
  const resumen = () => copiar([`*Enlace Laboral, ${new Date().toLocaleDateString("es-DO", { timeZone: "America/Santo_Domingo", weekday: "long", day: "numeric", month: "long" })}*`, "", ...HOY.map(([k, t]) => `• ${t}: ${j.hoy[k][0]} (${lectura(j.hoy[k]).t})`), "", quedan.length ? `*Pendiente (${quedan.length})*` : "Todo al día.", ...quedan.slice(0, 6).map((t) => `• ${t.titulo}`)].join("\n"), "Resumen del día copiado.");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight">{saludo}</h2>
          <p className="mt-1 text-muted-foreground">{quedan.length ? <>Tienes {s(quedan.length, "asunto", "asuntos")}, unos {minutos} minutos. Empieza por este.</> : "Lo de hoy está resuelto."}</p>
        </div>
        <button type="button" onClick={() => void resumen()} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold hover:border-primary hover:text-primary"><Copy className="size-4" aria-hidden="true" />Copiar resumen del día</button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3">
          {actual ? (
            <article key={actual.id} className="adm-foco adm-entra relative overflow-hidden rounded-3xl p-6 sm:p-8" aria-live="polite">
              <div className="flex items-center justify-between gap-4 text-sm font-bold"><span className="inline-flex items-center gap-1.5"><Clock className="size-4" aria-hidden="true" />{actual.min} min</span>{mem.hechas.length > 0 && <span>{mem.hechas.length} de {total} listos hoy</span>}</div>
              <h3 className="mt-4 max-w-2xl text-balance text-2xl font-extrabold leading-tight tracking-tight sm:text-[2rem]">{actual.titulo}</h3>
              <p className="mt-3 line-clamp-4 max-w-xl text-base leading-relaxed">{actual.porque}</p>
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <Boton a={actual.accion} clase="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0a2f5c] px-5 text-sm font-bold text-white hover:bg-[#07213f]" />
                {actual.otra && <Boton a={actual.otra} clase="inline-flex h-11 items-center gap-2 rounded-xl bg-white/60 px-4 text-sm font-bold hover:bg-white" />}
                <span className="flex gap-1 sm:ml-auto">
                  <button type="button" onClick={() => marcar(actual.id, "hechas")} className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-bold hover:bg-white/50"><Check className="size-4" aria-hidden="true" />Listo</button>
                  <button type="button" onClick={() => marcar(actual.id, "pospuestas")} className="h-11 rounded-xl px-3 text-sm font-bold hover:bg-white/50">Mañana</button>
                </span>
              </div>
              {mem.hechas.length > 0 && <div className="absolute inset-x-0 bottom-0 h-1.5 bg-[#0a2f5c]/15" aria-hidden="true"><div className="h-full bg-[#0a2f5c] transition-[width] duration-500" style={{ width: `${(mem.hechas.length / total) * 100}%` }} /></div>}
            </article>
          ) : (
            <article className="adm-foco adm-entra rounded-3xl p-8 text-center"><Check className="mx-auto size-10" aria-hidden="true" /><h2 className="mt-3 text-2xl font-extrabold">Todo al día</h2><p className="mt-2">{mem.hechas.length ? `Resolviste ${s(mem.hechas.length, "asunto", "asuntos")} hoy. ` : ""}Buen momento para cargar vacantes nuevas.</p><button type="button" onClick={() => onIr("fotos")} className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-[#0a2f5c] px-5 text-sm font-bold text-white"><BriefcaseBusiness className="size-4" aria-hidden="true" />Subir flyers</button></article>
          )}
          {resto.length > 0 && (
            <div className="rounded-3xl border border-border bg-surface p-2">
              <ul>
                {resto.slice(0, todas ? undefined : 5).map((t) => { const ar = areaDe(t.id); return (
                  <li key={t.id}><button type="button" onClick={() => setElegida(t.id)} className="group flex min-h-13 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left hover:bg-muted"><span className="adm-ficha-area" style={{ "--ar": ar.color } as CSSProperties}><ar.icono className="size-4" aria-hidden="true" /></span><span className="min-w-0 flex-1 text-[.95rem] font-semibold leading-snug">{t.titulo}</span><span className="shrink-0 text-xs tabular-nums text-muted-foreground">{t.min} min</span><ArrowRight className="size-4 shrink-0 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" /></button></li>
                ); })}
              </ul>
              {resto.length > 5 && <button type="button" onClick={() => setTodas(!todas)} aria-expanded={todas} className="flex w-full items-center justify-center gap-1 rounded-2xl py-2.5 text-sm font-bold text-primary hover:bg-muted">{todas ? "Ver menos" : `Ver ${resto.length - 5} más`}<ChevronDown className={cn("size-4 transition", todas && "rotate-180")} aria-hidden="true" /></button>}
            </div>
          )}
          {mem.pospuestas.length > 0 && <p className="px-2 text-sm text-muted-foreground">{s(mem.pospuestas.length, "asunto pasó", "asuntos pasaron")} para mañana. <button type="button" onClick={traer} className="font-bold text-primary hover:underline">Traer de vuelta</button></p>}
        </div>
        <EnVivo lista={j.vivo} onVer={onVer} onIr={onIr} />
      </div>

      <section aria-label="Cómo va hoy" className="rounded-3xl border border-border bg-surface px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><p className="text-sm text-muted-foreground">Hoy, comparado con un {dia} normal a esta misma hora</p><button type="button" onClick={() => onIr("numeros")} className="inline-flex min-h-9 items-center gap-1.5 text-sm font-bold text-primary hover:underline">Ver cómo vamos<ArrowRight className="size-4" aria-hidden="true" /></button></div>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
          {HOY.map(([k, t, ir]) => { const l = lectura(j.hoy[k]); return (
            <div key={k}><dt className="text-sm font-semibold"><button type="button" onClick={() => onIr(ir)} className="hover:text-primary hover:underline">{t}</button></dt><dd><span className="text-3xl font-extrabold tabular-nums">{j.hoy[k][0]}</span><span className={cn("block text-xs font-semibold", l.c)}>{l.t}</span></dd></div>
          ); })}
        </dl>
      </section>
    </div>
  );
}
