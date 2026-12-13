import { BellRing, Bot, CheckCircle2, ChevronRight, Clock3, Coins, Loader2, Mail, MessageCircle, Receipt, SkipForward, Smartphone, Trophy, Wand2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { ajuste, msjInvitacion, type Invitacion, type Persona, type Terna } from "@/components/admin/TalentoListo";
import { supabase } from "@/integrations/supabase/client";
import { AGENTES, agentePorId, type Agente } from "@/lib/agentes";
import { activarPush, estadoPush, type EstadoPush } from "@/lib/push";
import { rd, waLink } from "@/lib/talento-listo";

/**
 * Funciones del Centro de Talento (13 dic 2026): avisos al celular del equipo, el agente que arma la lista,
 * la cola para enviar invitaciones por WhatsApp una tras otra, la caja (cobros) y el rendimiento de cada agente.
 * Todo esto lo ve solo el equipo de Enlace.
 */

/* ── Avisos al celular ─────────────────────────────────────────────────────── */
export function BotonAvisosCelular() {
  const [estado, setEstado] = useState<EstadoPush | "error" | null>(null);
  const [cuantos, setCuantos] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const leer = async () => {
    setEstado(await estadoPush());
    const { data } = await supabase.rpc("equipo_tiene_push" as never);
    setCuantos(Number(data ?? 0));
  };
  useEffect(() => { void leer(); }, []);
  const activar = async () => {
    setOcupado(true);
    const r = await activarPush();
    setOcupado(false);
    if (r === "activo") toast.success("Listo: te llegarán los avisos del Centro a este teléfono o computadora.");
    else if (r === "iphone_instalar") toast.info("En iPhone: abre el sitio en Safari, toca Compartir › «Agregar a inicio» y activa los avisos desde ahí.");
    else if (r === "bloqueado") toast.error("Los avisos están bloqueados en este navegador. Actívalos en la configuración del sitio.");
    else if (r === "no_soporta") toast.error("Este navegador no recibe avisos. Prueba con Chrome en tu celular.");
    else toast.error("No se pudo activar. Intenta de nuevo.");
    void leer();
  };
  const activo = estado === "activo";
  return (
    <button type="button" onClick={() => void activar()} disabled={ocupado} title={cuantos ? `${cuantos} equipo(s) del equipo reciben avisos` : "Ningún teléfono del equipo recibe avisos todavía"}
      className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold ${activo ? "bg-[#16a34a] text-white" : "bg-[#ffd84d] text-[#071A33]"}`}>
      {ocupado ? <Loader2 className="size-3.5 animate-spin" /> : activo ? <BellRing className="size-3.5" /> : <Smartphone className="size-3.5" />}
      {activo ? `Avisos al celular${cuantos > 1 ? ` · ${cuantos}` : ""}` : "Avísame en el celular"}
    </button>
  );
}

/* ── El agente arma la lista + cola de WhatsApp ───────────────────────────── */
export function ArmarLista({ t, banco, invs, ag, onCambio }: { t: Terna; banco: Persona[]; invs: Invitacion[]; ag: Agente; onCambio: () => void }) {
  const [ocupado, setOcupado] = useState(false);
  const [cola, setCola] = useState(false);
  const invitadosIds = new Set(invs.map((i) => i.banco_id));
  const activas = invs.filter((i) => i.estado === "pendiente" || i.estado === "si").length;
  const falta = Math.max(0, t.cantidad * 2 - activas);
  const propuesta = useMemo(() => banco
    .filter((p) => p.estado === "activo" && !invitadosIds.has(p.id))
    .map((p) => ({ p, ...ajuste(p, t) }))
    .filter((x) => x.puntos >= 25)
    .sort((a, b) => Number(a.razones.some((r) => r.startsWith("⚠"))) - Number(b.razones.some((r) => r.startsWith("⚠"))) || b.puntos - a.puntos)
    .slice(0, falta), [banco, invs, t]); // eslint-disable-line react-hooks/exhaustive-deps
  const sinEnviar = invs.filter((i) => i.estado === "pendiente" && !i.invitado_at).length;

  const armar = async () => {
    if (!propuesta.length) return void toast.info(falta ? "No hay más personas del Banco que encajen. Lanza un llamado en redes desde «De dónde salen los candidatos»." : "Ya hay suficientes invitaciones para este pedido.");
    setOcupado(true);
    const { error } = await supabase.from("terna_invitaciones" as never).insert(propuesta.map((x) => ({ terna_id: t.id, banco_id: x.p.id, puntaje: x.puntos })) as never);
    if (!error && t.estado === "nueva") await supabase.from("ternas" as never).update({ estado: "armando", updated_at: new Date().toISOString() } as never).eq("id", t.id);
    if (!error) void supabase.rpc("terna_evento" as never, { p_id: t.id, p_texto: `Le presentamos tu oportunidad a ${propuesta.length} ${propuesta.length === 1 ? "persona" : "personas"} del Banco de Talento.`, p_publico: true, p_quien: ag.nombre } as never);
    setOcupado(false);
    if (error) return void toast.error("No se pudieron crear las invitaciones.");
    toast.success(`${ag.nombre} escogió a ${propuesta.length}. Ahora envíales la invitación.`);
    onCambio();
    setCola(true);
  };

  return (
    <div className="rounded-3xl border-2 border-[var(--c-acento)] bg-[var(--c-card2)] p-4">
      <p className="flex items-center gap-2 font-extrabold"><Wand2 className="size-5 text-[var(--c-acento)]" /> {ag.nombre} arma la lista</p>
      <p className="mt-1 text-sm text-[var(--c-suave)]">
        Para entregar {t.cantidad}, conviene invitar a unas {t.cantidad * 2}. Hay {activas} invitaciones activas.
        {falta ? <> {ag.nombre} propone a <b className="text-[var(--c-texto)]">{propuesta.length}</b> {propuesta.length === 1 ? "persona" : "personas"} del Banco, las que mejor encajan primero.</> : " Ya alcanza."}
      </p>
      {propuesta.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {propuesta.slice(0, 12).map((x) => (
            <li key={x.p.id} title={x.razones.join(" · ")} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${x.razones.some((r) => r.startsWith("⚠")) ? "bg-[var(--c-amar-bg)] text-[var(--c-amar)]" : "bg-[var(--c-hundido)]"}`}>
              {x.p.nombre.split(" ")[0]} · {x.puntos}
            </li>
          ))}
          {propuesta.length > 12 && <li className="px-2 py-1 text-xs text-[var(--c-tenue)]">+{propuesta.length - 12}</li>}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={ocupado || !falta} onClick={() => void armar()} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--c-inv)] px-4 text-sm font-bold text-[var(--c-inv-t)] disabled:opacity-40">
          {ocupado ? <Loader2 className="size-4 animate-spin" /> : <Bot className="size-4" />} Invitar a {propuesta.length || 0}
        </button>
        {sinEnviar > 0 && (
          <button type="button" onClick={() => setCola(true)} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#25D366] px-4 text-sm font-bold text-white">
            <MessageCircle className="size-4" /> Enviar por WhatsApp ({sinEnviar})
          </button>
        )}
      </div>
      {cola && <ColaWhatsApp t={t} banco={banco} invs={invs} ag={ag} onCambio={onCambio} onCerrar={() => setCola(false)} />}
    </div>
  );
}

function ColaWhatsApp({ t, banco, invs, ag, onCambio, onCerrar }: { t: Terna; banco: Persona[]; invs: Invitacion[]; ag: Agente; onCambio: () => void; onCerrar: () => void }) {
  const porId = useMemo(() => new Map(banco.map((p) => [p.id, p])), [banco]);
  // La fila se fija al abrir: así no salta mientras se marcan enviadas.
  const [fila] = useState(() => invs.filter((i) => i.estado === "pendiente" && !i.invitado_at && porId.has(i.banco_id)).sort((a, b) => (b.puntaje ?? 0) - (a.puntaje ?? 0)));
  const [k, setK] = useState(0);
  const [hechas, setHechas] = useState(0);
  const inv = fila[k];
  const p = inv ? porId.get(inv.banco_id) : undefined;
  const [texto, setTexto] = useState("");
  useEffect(() => { if (p && inv) setTexto(msjInvitacion(p, t, inv)); }, [k]); // eslint-disable-line react-hooks/exhaustive-deps

  const marcar = async () => {
    if (!inv) return;
    await supabase.from("terna_invitaciones" as never).update({ invitado_at: new Date().toISOString() } as never).eq("id", inv.id);
    setHechas((x) => x + 1); setK((x) => x + 1);
  };
  const cerrar = () => { onCambio(); onCerrar(); };
  const razones = p ? ajuste(p, t).razones : [];

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Enviar invitaciones por WhatsApp">
      <div className="w-full max-w-lg rounded-3xl border border-[var(--c-borde)] bg-[var(--c-card)] p-5 text-[var(--c-texto)] shadow-2xl">
        <div className="flex items-center justify-between">
          <p className="font-extrabold">Invitaciones de {ag.nombre} · {t.puesto}</p>
          <button type="button" onClick={cerrar} className="grid size-9 place-items-center rounded-xl bg-[var(--c-hundido)]" aria-label="Cerrar"><X className="size-4" /></button>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--c-hundido)]"><div className="h-full rounded-full bg-[#25D366] transition-all" style={{ width: `${fila.length ? (k / fila.length) * 100 : 100}%` }} /></div>
        <p className="mt-1 text-xs text-[var(--c-suave)]">{Math.min(k, fila.length)} de {fila.length} · {hechas} enviadas</p>

        {!inv || !p ? (
          <div className="py-8 text-center">
            <CheckCircle2 className="mx-auto size-12 text-[#16a34a]" />
            <p className="mt-3 text-lg font-extrabold">¡Listo! {hechas} invitaciones enviadas</p>
            <p className="mt-1 text-sm text-[var(--c-suave)]">Cuando alguien diga que sí, te avisamos. Las respuestas aparecen en el pedido.</p>
            <button type="button" onClick={cerrar} className="mt-5 h-11 rounded-xl bg-[var(--c-inv)] px-5 font-bold text-[var(--c-inv-t)]">Volver al pedido</button>
          </div>
        ) : (
          <>
            <div className="mt-4 rounded-2xl bg-[var(--c-hundido)] p-4">
              <p className="text-lg font-extrabold">{p.nombre}</p>
              <p className="text-sm text-[var(--c-suave)]">{p.puesto} · {p.provincia} · ajuste {inv.puntaje ?? ajuste(p, t).puntos}</p>
              <p className="mt-2 text-xs text-[var(--c-suave)]">{razones.filter((r) => !r.startsWith("⚠")).join(" · ")}</p>
              {razones.some((r) => r.startsWith("⚠")) && <p className="mt-1 text-xs font-semibold text-[var(--c-amar)]">{razones.filter((r) => r.startsWith("⚠")).join(" · ")}</p>}
            </div>
            <label className="mt-3 block text-xs font-bold text-[var(--c-suave)]">Mensaje (puedes ajustarlo)
              <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={7} className="mt-1 w-full rounded-2xl border border-[var(--c-borde)] bg-[var(--c-card2)] p-3 text-sm font-normal text-[var(--c-texto)] outline-none focus:border-[var(--c-acento)]" />
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              {p.whatsapp ? (
                <a href={waLink(p.whatsapp, texto)} target="_blank" rel="noreferrer" onClick={() => void marcar()} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 font-bold text-white">
                  <MessageCircle className="size-4" /> Abrir WhatsApp y seguir <ChevronRight className="size-4" />
                </a>
              ) : p.correo ? (
                <a href={`mailto:${p.correo}?subject=${encodeURIComponent(`Oportunidad: ${t.puesto} · Enlace Laboral`)}&body=${encodeURIComponent(texto)}`} onClick={() => void marcar()} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--c-inv)] px-4 font-bold text-[var(--c-inv-t)]">
                  <Mail className="size-4" /> Enviar por correo y seguir
                </a>
              ) : null}
              <button type="button" onClick={() => setK((x) => x + 1)} className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[var(--c-hundido)] px-4 text-sm font-semibold"><SkipForward className="size-4" /> Saltar</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ── Caja: lo que deja Talento Listo ──────────────────────────────────────── */
const mesDe = (iso: string | null | undefined) => (iso ? iso.slice(0, 7) : "");
export function CajaTalento({ ternas }: { ternas: Terna[] }) {
  const mes = new Date().toISOString().slice(0, 7);
  const vivas = ternas.filter((t) => t.estado !== "descartada");
  const cotizadoMes = vivas.filter((t) => mesDe(t.created_at) === mes).reduce((a, t) => a + (t.total_cotizado ?? 0), 0);
  const cobradoMes = ternas.filter((t) => t.cobro === "pagado" && mesDe(t.cobro_at) === mes).reduce((a, t) => a + (t.cobro_monto ?? t.total_cotizado ?? 0), 0);
  const porCobrar = vivas.filter((t) => (t.estado === "enviada" || t.estado === "cerrada") && (t.cobro === "pendiente" || t.cobro === "facturado") && !t.gratis);
  const montoPorCobrar = porCobrar.reduce((a, t) => a + (t.cobro_monto ?? t.total_cotizado ?? 0), 0);
  const mensual = vivas.filter((t) => t.frecuencia === "mensual" && t.estado !== "cerrada").reduce((a, t) => a + (t.total_cotizado ?? 0), 0);
  const total = ternas.filter((t) => t.cobro === "pagado").reduce((a, t) => a + (t.cobro_monto ?? 0), 0);
  const fila = [
    { t: "Cotizado este mes", v: rd(cotizadoMes), n: "lo que pidieron las empresas", I: Receipt },
    { t: "Cobrado este mes", v: rd(cobradoMes), n: `${rd(total)} en total`, I: Coins },
    { t: "Por cobrar", v: rd(montoPorCobrar), n: `${porCobrar.length} pedido${porCobrar.length === 1 ? "" : "s"} entregado${porCobrar.length === 1 ? "" : "s"}`, I: Clock3 },
    { t: "Ingreso fijo mensual", v: rd(mensual), n: "planes que se repiten cada mes", I: Trophy },
  ];
  return (
    <section className="rounded-3xl border border-[var(--c-borde)] bg-[var(--c-card)] p-5">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-[var(--c-acento)]">Caja</p>
      <h2 className="mt-1 text-2xl font-extrabold">Lo que deja Talento Listo</h2>
      <p className="mt-1 text-sm text-[var(--c-suave)]">Montos sin ITBIS. El cobro de cada pedido lo marcas en el pedido (pendiente, facturado, pagado o cortesía). Los candidatos nunca pagan.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {fila.map((x) => (
          <div key={x.t} className="rounded-2xl bg-[var(--c-hundido)] p-4">
            <p className="flex items-center gap-2 text-xs font-bold text-[var(--c-suave)]"><x.I className="size-4 text-[var(--c-acento)]" /> {x.t}</p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">{x.v}</p>
            <p className="text-[11px] text-[var(--c-tenue)]">{x.n}</p>
          </div>
        ))}
      </div>
      {porCobrar.length > 0 && (
        <ul className="mt-4 space-y-1.5">
          {porCobrar.slice(0, 6).map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-2 rounded-xl bg-[var(--c-card2)] px-3 py-2 text-sm">
              <span className="min-w-0 truncate"><b>{t.empresa}</b> · {t.puesto}</span>
              <span className="shrink-0 text-xs font-bold">{rd(t.cobro_monto ?? t.total_cotizado ?? 0)} · {t.cobro === "facturado" ? "facturado" : "sin facturar"}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ── Rendimiento de cada agente ───────────────────────────────────────────── */
export function RendimientoAgentes({ ternas, invs }: { ternas: Terna[]; invs: Invitacion[] }) {
  const filas = AGENTES.map((ag) => {
    const suyas = ternas.filter((t) => t.agente === ag.id && t.estado !== "descartada");
    const ids = new Set(suyas.map((t) => t.id));
    const mias = invs.filter((i) => ids.has(i.terna_id));
    const invitados = mias.filter((i) => i.invitado_at).length;
    const respondieron = mias.filter((i) => i.respondio_at).length;
    const si = mias.filter((i) => i.estado === "si").length;
    const entregados = mias.filter((i) => i.en_terna).length;
    const contratados = mias.filter((i) => i.resultado === "contratado").length;
    const entregas = suyas.filter((t) => t.enviada_at);
    const horas = entregas.length ? Math.round(entregas.reduce((a, t) => a + (new Date(t.enviada_at!).getTime() - new Date(t.created_at).getTime()) / 36e5, 0) / entregas.length) : null;
    const notas = suyas.filter((t) => t.calificacion);
    const estrellas = notas.length ? (notas.reduce((a, t) => a + (t.calificacion ?? 0), 0) / notas.length).toFixed(1) : null;
    return { ag, pedidos: suyas.length, invitados, respondieron, si, entregados, contratados, horas, estrellas };
  });
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : "—");
  return (
    <section className="rounded-3xl border border-[var(--c-borde)] bg-[var(--c-card)] p-5">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-[var(--c-acento)]">Rendimiento</p>
      <h2 className="mt-1 text-2xl font-extrabold">Cómo le va a cada agente</h2>
      <p className="mt-1 text-sm text-[var(--c-suave)]">Del Banco a la contratación: a cuántos invitaron, cuántos respondieron y dijeron que sí, cuántos llegaron a la lista y cuántos contrataron. Sirve para ver dónde se traba el proceso.</p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead><tr className="text-left text-xs text-[var(--c-suave)]">
            <th className="py-2 font-bold">Agente</th><th className="font-bold">Pedidos</th><th className="font-bold">Invitados</th><th className="font-bold">Responden</th><th className="font-bold">Dicen sí</th><th className="font-bold">En listas</th><th className="font-bold">Contratados</th><th className="font-bold">Entrega promedio</th><th className="font-bold">Estrellas</th>
          </tr></thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.ag.id} className="border-t border-[var(--c-borde)]">
                <td className="py-2.5"><span className="inline-flex items-center gap-2 font-bold"><span className="size-3 rounded-full" style={{ background: f.ag.de }} />{f.ag.nombre}</span></td>
                <td>{f.pedidos}</td><td>{f.invitados}</td><td>{pct(f.respondieron, f.invitados)}</td><td>{pct(f.si, f.invitados)}</td>
                <td>{f.entregados}</td><td className="font-bold">{f.contratados}</td><td>{f.horas === null ? "—" : `${f.horas} h`}</td><td>{f.estrellas ? `★ ${f.estrellas}` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export const agenteDe = (t: Terna) => agentePorId(t.agente) ?? AGENTES[2]!;

/* ── Piloto automático ────────────────────────────────────────────────────── */
type EstadoPiloto = { ultimo: string | null; hoy: { vencidas: number; recordatorios: number; invitadas: number; avisos: number }; auto_hoy: number; push_banco: number };
export function PilotoAutomatico({ onCambio }: { onCambio: () => void }) {
  const [e, setE] = useState<EstadoPiloto | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const leer = async () => { const { data } = await supabase.rpc("tl_piloto_estado" as never); setE((data ?? null) as EstadoPiloto | null); };
  useEffect(() => { void leer(); }, []);
  const correr = async () => {
    setOcupado(true);
    const { data, error } = await supabase.rpc("tl_piloto_ahora" as never);
    setOcupado(false);
    if (error) return void toast.error("No se pudo correr el piloto.");
    const r = data as { invitadas: number; recordatorios: number; vencidas: number; avisos: number };
    toast.success(`Piloto: ${r.invitadas} invitadas, ${r.recordatorios} recordatorios, ${r.vencidas} liberadas, ${r.avisos} avisos para ti.`);
    void leer(); onCambio();
  };
  const hace = e?.ultimo ? Math.max(0, Math.round((Date.now() - new Date(e.ultimo).getTime()) / 6e4)) : null;
  const cosas = [
    { v: e?.hoy.invitadas ?? 0, t: "personas invitadas solo" },
    { v: e?.hoy.recordatorios ?? 0, t: "recordatorios enviados" },
    { v: e?.hoy.vencidas ?? 0, t: "lugares liberados (72 h sin respuesta)" },
    { v: e?.hoy.avisos ?? 0, t: "avisos para ti" },
  ];
  return (
    <section className="relative overflow-hidden rounded-3xl border border-[var(--c-borde)] p-5" style={{ background: "linear-gradient(135deg, color-mix(in srgb, #16a34a 14%, var(--c-card)), var(--c-card) 60%)" }}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-[#16a34a]"><span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#16a34a] opacity-60" /><span className="relative inline-flex size-2.5 rounded-full bg-[#16a34a]" /></span> Piloto automático encendido</p>
          <h2 className="mt-1 text-2xl font-extrabold">Talento Listo trabaja solo</h2>
          <p className="mt-1 text-sm text-[var(--c-suave)]">Cada hora, aunque no tengas el Centro abierto: invita a quienes mejor encajan cuando la empresa está verificada, avisa al celular a quien lo activó, recuerda a las 24 h, libera a quien no responde en 72 h e invita a otra persona, y mete en la lista a quien dice que sí. Te avisa a ti solo cuando hace falta una persona.</p>
        </div>
        <button type="button" disabled={ocupado} onClick={() => void correr()} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#16a34a] px-4 text-sm font-bold text-white disabled:opacity-50">
          {ocupado ? <Loader2 className="size-4 animate-spin" /> : <Bot className="size-4" />} Correr ahora
        </button>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {cosas.map((c) => (
          <div key={c.t} className="rounded-2xl bg-[var(--c-hundido)] p-3"><p className="font-display text-2xl font-extrabold tabular-nums">{c.v}</p><p className="text-xs text-[var(--c-suave)]">{c.t} hoy</p></div>
        ))}
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_auto] lg:items-center">
        <div className="rounded-2xl border border-dashed border-[var(--c-borde)] p-3 text-sm">
          <p className="font-extrabold">Tu parte (lo único que necesita una persona)</p>
          <ol className="mt-1 grid gap-x-6 gap-y-0.5 text-[var(--c-suave)] sm:grid-cols-2">
            <li>1. Verificar el RNC de las empresas nuevas.</li>
            <li>2. Enviar por WhatsApp a quien no tiene avisos (la cola lo hace en segundos).</li>
            <li>3. Llamar a quien dijo que sí y marcar «Hablé con la persona».</li>
            <li>4. Entregar la lista y marcar el cobro.</li>
          </ol>
        </div>
        <p className="text-xs text-[var(--c-tenue)]">{hace === null ? "Primera vuelta en menos de una hora." : `Última vuelta hace ${hace < 60 ? `${hace} min` : `${Math.round(hace / 60)} h`}.`}<br />{e?.push_banco ?? 0} personas del Banco reciben oportunidades al celular.</p>
      </div>
    </section>
  );
}
