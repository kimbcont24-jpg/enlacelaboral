import { Check, ExternalLink, Loader2, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { TIPOS_CORREO_PLUS } from "@/lib/correo-plus";
import { rd, rpcPlus, type IdPlan } from "@/lib/plus";
import { DISENOS_GRATIS_HASTA, PLUS_ACTIVO } from "@/lib/plus-flag";
import { campo, fechaRD, haceDesde, Interruptor, Kpi, rotulo, Tarjeta } from "./comun";

/** Enlace Plus en el panel (22 dic 2026): lo único que hay que tocar a diario es «Me llegó» cuando alguien paga por transferencia. */
type Config = { ventas_activas: boolean; correos_activos: boolean; por_entrega: number; horas_provisional: number; tasa_usd: number; datos_pago: string; enlaces: Partial<Record<IdPlan, string>> };
type FilaPlan = { id: IdPlan; nombre: string; precio: number; orden: number };
type FilaPedido = { id: string; codigo: string; plan: IdPlan; precio: number; estado: "espera" | "reportado" | "pagado" | "anulado" | "reembolsado"; metodo: string | null; referencia: string | null; reportado_at: string | null; pagado_at: string | null; created_at: string; miembro_id: string | null };
type FilaMiembro = { id: string; nombre: string; correo: string; whatsapp: string; estado: string; plan: string | null; vence: string | null; provisional: boolean; devolver_at: string | null };
type Resumen = { activos: number; por_confirmar: number; devoluciones: number; mes: number; total: number; pedidos30: number; pagados30: number; renovaron: number; recibidas: number; enviadas: number; entrevistas: number; empleos: number; correos_hoy: number; correos_cola: number };
const boton = "inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border px-3.5 text-sm font-semibold hover:border-primary disabled:opacity-50";
const fuerte = "inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50";
const tabla = (t: string) => supabase.from(t as never);

export function Plus() {
  const [c, setC] = useState<Config | null>(null), [planes, setPlanes] = useState<FilaPlan[]>([]), [ped, setPed] = useState<FilaPedido[]>([]), [mi, setMi] = useState<Record<string, FilaMiembro>>({}), [r, setR] = useState<Resumen | null>(null), [error, setError] = useState(false), [ocupado, setOcupado] = useState("");
  const cargar = useCallback(async () => {
    try {
      const [a, b, d, e, f] = await Promise.all([tabla("plus_config").select("*").eq("id", 1).maybeSingle(), tabla("plus_planes").select("*").order("orden"), tabla("plus_pedidos").select("*").order("created_at", { ascending: false }).limit(150), tabla("plus_miembros").select("id,nombre,correo,whatsapp,estado,plan,vence,provisional,devolver_at").order("created_at", { ascending: false }).limit(300), rpcPlus<Resumen>("plus_resumen")]);
      if (a.error || !a.data) throw a.error ?? new Error("sin datos");
      setC(a.data as unknown as Config); setPlanes((b.data ?? []) as unknown as FilaPlan[]); setPed((d.data ?? []) as unknown as FilaPedido[]); setMi(Object.fromEntries(((e.data ?? []) as unknown as FilaMiembro[]).map((x) => [x.id, x]))); setR(f); setError(false);
    } catch { setError(true); }
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);
  const guardar = async (x: Partial<Config>, ok = "Guardado") => { setC((y) => (y ? { ...y, ...x } : y)); const { error: e } = await tabla("plus_config").update(x as never).eq("id", 1); if (e) { toast.error("No se guardó"); void cargar(); } else toast.success(ok); };
  const precio = async (p: FilaPlan, n: number) => { if (!Number.isFinite(n) || n < 50 || n > 10000 || n === p.precio) return; const { error: e } = await tabla("plus_planes").update({ precio: Math.round(n) } as never).eq("id", p.id); if (e) toast.error("No se guardó"); else { toast.success(`${p.nombre}: ${rd(n)}`); void cargar(); } };
  const resolver = async (o: FilaPedido, que: "confirmar" | "anular" | "reembolsar") => { setOcupado(o.id); try { await rpcPlus("plus_resolver", { p_codigo: o.codigo, p_que: que }); toast.success(que === "confirmar" ? "Plan activado. La persona recibe su recibo." : que === "anular" ? "Pedido anulado" : "Marcado como devuelto"); await cargar(); } catch (e) { toast.error(String((e as { message?: string }).message ?? "No se pudo")); } finally { setOcupado(""); } };
  if (error) return <Tarjeta titulo="Enlace Plus" ayuda="La base de datos de Plus todavía no está instalada, o no entraste con la cuenta administradora."><button type="button" onClick={() => void cargar()} className={boton}>Intentar otra vez</button></Tarjeta>;
  if (!c || !r) return <Loader2 className="mx-auto my-10 size-6 animate-spin text-muted-foreground" aria-label="Cargando" />;
  const confirmar = ped.filter((o) => o.estado === "reportado"), devolver = Object.values(mi).filter((m) => m.devolver_at), ultimoPagado = (id: string) => ped.find((o) => o.miembro_id === id && o.estado === "pagado");
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : "—");
  return (
    <div className="space-y-5">
      <Tarjeta titulo="Pagos por confirmar" ayuda={`Mira en tu banco si llegó una transferencia con ese código o esa referencia. ${c.horas_provisional ? "La persona ya entró a su plan mientras tanto." : "La persona entra cuando lo confirmes."}`}>
        {confirmar.length === 0 ? <p className="text-sm text-muted-foreground">No hay ninguno. Los pagos por PayPal se confirman solos.</p> : <ul className="divide-y divide-border">{confirmar.map((o) => { const m = o.miembro_id ? mi[o.miembro_id] : null; return <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="font-bold"><span className="tabular-nums">{o.codigo}</span> · {rd(o.precio)} · {m?.nombre ?? "Sin datos"}</p><p className="text-sm text-muted-foreground">Referencia {o.referencia ?? "—"} · {haceDesde(o.reportado_at)}{m ? ` · ${m.whatsapp}` : ""}</p></div><div className="flex gap-2"><button type="button" disabled={!!ocupado} onClick={() => void resolver(o, "confirmar")} className={fuerte}><Check className="size-4" /> Me llegó</button><button type="button" disabled={!!ocupado} onClick={() => { if (confirm(`¿Anular ${o.codigo}? Se detiene el acceso de esa persona.`)) void resolver(o, "anular"); }} className={boton}><X className="size-4" /> No llegó</button></div></li>; })}</ul>}
      </Tarjeta>
      {devolver.length > 0 && <Tarjeta titulo="Piden su dinero de vuelta" ayuda="Están dentro del plazo. Devuélvelo por donde pagó (transferencia o PayPal) y después márcalo aquí."><ul className="divide-y divide-border">{devolver.map((m) => { const o = ultimoPagado(m.id); return <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-bold">{m.nombre}{o ? ` · ${o.codigo} · ${rd(o.precio)}` : ""}</p><p className="text-sm text-muted-foreground">Lo pidió {haceDesde(m.devolver_at)} · {m.whatsapp} · {m.correo}</p></div>{o && <button type="button" disabled={!!ocupado} onClick={() => { if (confirm(`¿Ya le devolviste ${rd(o.precio)}? Se termina su plan y se le avisa.`)) void resolver(o, "reembolsar"); }} className={boton}><Undo2 className="size-4" /> Ya se lo devolví</button>}</li>; })}</ul></Tarjeta>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi titulo="Entró este mes" valor={rd(r.mes)} nota={`${rd(r.total)} desde el inicio`} tono={r.mes ? "bien" : "normal"} /><Kpi titulo="Personas con plan" valor={r.activos} nota={`${r.renovaron} ${r.renovaron === 1 ? "compró" : "compraron"} más de una vez`} />
        <Kpi titulo="De pedido a pago, 30 días" valor={pct(r.pagados30, r.pedidos30)} nota={`${r.pagados30} de ${r.pedidos30} pedidos`} /><Kpi titulo="Vacantes que sí enviaron" valor={pct(r.enviadas, r.recibidas)} nota={`${r.enviadas} de ${r.recibidas} · ${r.entrevistas} ${r.entrevistas === 1 ? "entrevista" : "entrevistas"} · ${r.empleos} ${r.empleos === 1 ? "empleo" : "empleos"}`} />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Tarjeta titulo="Encendido y apagado">
          <div className="space-y-4">{([["ventas_activas", "Ventas", c.ventas_activas ? "La gente puede hacer pedidos." : "Nadie puede comprar todavía. Tú sí, para probar."], ["correos_activos", "Correos", c.correos_activos ? `Salen solos. Hoy van ${r.correos_hoy}, en cola ${r.correos_cola}.` : `Apagados. En cola ${r.correos_cola}.`]] as const).map(([k, t, d]) => <div key={k} className="flex items-center justify-between gap-4"><div><p className="font-bold">{t}</p><p className="text-sm text-muted-foreground">{d}</p></div><Interruptor activo={c[k]} etiqueta={t} onCambio={(v) => void (async () => {
              if (k === "ventas_activas" && v && !c.datos_pago && !Object.keys(c.enlaces).length) { const x = (await fetch("/api/plus-paypal").then((q) => q.json()).catch(() => null)) as { disponible?: boolean } | null; if (!x?.disponible) { toast.error("Primero escribe abajo dónde te pagan."); return; } }
              await guardar({ [k]: v } as Partial<Config>, v ? `${t}: encendido` : `${t}: apagado`);
            })()} /></div>)}
            <div className="flex items-center justify-between gap-4"><div><p className="font-bold">Entrar mientras confirmo</p><p className="text-sm text-muted-foreground">{c.horas_provisional ? `Quien da su número de referencia usa el plan ${c.horas_provisional} horas antes de que confirmes. Una sola vez por persona.` : "Nadie entra hasta que confirmes la transferencia."}</p></div><Interruptor activo={c.horas_provisional > 0} etiqueta="Entrar mientras confirmo" onCambio={(v) => void guardar({ horas_provisional: v ? 24 : 0 })} /></div></div>
          <p className="mt-4 text-sm text-muted-foreground">{PLUS_ACTIVO ? `La sección ya se ve en el sitio. Los 15 diseños de CV son gratis hasta el ${new Date(`${DISENOS_GRATIS_HASTA}T12:00:00`).toLocaleDateString("es-DO", { day: "numeric", month: "long" })}.` : "La sección todavía no se ve en el menú. Solo se abre con el enlace de vista previa."}</p>
          <div className="mt-3 flex flex-wrap gap-2"><a href="/plus?vista=1" target="_blank" rel="noreferrer" className={boton}>Ver la página <ExternalLink className="size-4" /></a></div>
        </Tarjeta>
        <Tarjeta titulo="Precios" ayuda="Se cambian aquí y en la página al mismo tiempo. Quien ya pagó no se afecta.">
          <div className="grid gap-3 sm:grid-cols-3">{planes.map((p) => <label key={p.id} className="block"><span className={rotulo}>{p.nombre}</span><input key={p.precio} inputMode="numeric" defaultValue={p.precio} onBlur={(e) => void precio(p, Number(e.target.value.replace(/\D/g, "")))} className={campo} /></label>)}</div>
        </Tarjeta>
        <Tarjeta titulo="Dónde te pagan" ayuda="Lo que escribas aquí lo ve quien hace un pedido. Nunca pongas claves.">
          <label className="block"><span className={rotulo}>Datos para transferir</span><textarea key={c.datos_pago} defaultValue={c.datos_pago} maxLength={600} rows={3} placeholder={"Banco · tipo y número de cuenta\nA nombre de…"} onBlur={(e) => { if (e.target.value.trim() !== c.datos_pago) void guardar({ datos_pago: e.target.value.trim() }); }} className={campo} /></label>
          <p className="mt-4 text-sm text-muted-foreground">Si tienes enlaces de pago con tarjeta (AZUL, CardNET u otro), pega uno por plan. Aparece el botón «Pagar con tarjeta».</p>
          <div className="mt-2 grid gap-2">{planes.map((p) => <label key={p.id} className="block"><span className={rotulo}>{p.nombre}</span><input key={c.enlaces[p.id] ?? ""} type="url" defaultValue={c.enlaces[p.id] ?? ""} placeholder="https://" onBlur={(e) => { const v = e.target.value.trim(); if (v === (c.enlaces[p.id] ?? "")) return; if (v && !/^https:\/\//.test(v)) { toast.error("El enlace debe empezar con https://"); return; } const n = { ...c.enlaces }; if (v) n[p.id] = v; else delete n[p.id]; void guardar({ enlaces: n }); }} className={campo} /></label>)}</div>
        </Tarjeta>
        <Tarjeta titulo="Correos que salen solos" ayuda="Toca uno para verlo con datos inventados."><ul className="divide-y divide-border">{TIPOS_CORREO_PLUS.map((t) => <li key={t.id}><a href={`/api/plus-ronda/ejemplo?tipo=${t.id}`} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 py-2.5 hover:text-primary"><span><span className="block font-semibold">{t.nombre}</span><span className="block text-sm text-muted-foreground">{t.cuando}</span></span><ExternalLink className="size-4 shrink-0" /></a></li>)}</ul></Tarjeta>
      </div>
      <Tarjeta titulo="Últimos pedidos">{ped.length === 0 ? <p className="text-sm text-muted-foreground">Todavía no hay.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[40rem] text-left text-sm"><thead className="text-muted-foreground"><tr>{["Código", "Persona", "Plan", "Total", "Estado", "Fecha"].map((h) => <th key={h} className="py-2 pr-4 font-semibold">{h}</th>)}</tr></thead><tbody className="divide-y divide-border">{ped.slice(0, 40).map((o) => <tr key={o.id}><td className="py-2.5 pr-4 font-semibold tabular-nums">{o.codigo}</td><td className="pr-4">{o.miembro_id ? mi[o.miembro_id]?.nombre ?? "—" : "Borró sus datos"}</td><td className="pr-4">{planes.find((p) => p.id === o.plan)?.nombre ?? o.plan}</td><td className="pr-4 tabular-nums">{rd(o.precio)}</td><td className="pr-4">{{ espera: "Sin pagar", reportado: "Por confirmar", pagado: o.metodo === "paypal" ? "Pagado por PayPal" : "Pagado", anulado: "Anulado", reembolsado: "Devuelto" }[o.estado]}</td><td>{fechaRD(o.pagado_at ?? o.created_at)}</td></tr>)}</tbody></table></div>}</Tarjeta>
    </div>
  );
}
