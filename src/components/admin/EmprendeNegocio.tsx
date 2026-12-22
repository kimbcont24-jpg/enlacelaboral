import { Loader2, MessageCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { GRATIS_HASTA, PRECIO_PRO, categoria, rd } from "@/lib/vitrina";
import { Kpi, Tarjeta } from "./comun";

/** Opiniones por revisar y el dinero de Emprende: interesados, Pro activos, pagos y embudo. */
type Prov = { id: string; nombre_comercial: string; responsable: string; categoria: string; whatsapp: string; estado: string; plan: string; pro_hasta: string | null; interes_pro_at: string | null; vistas: number; contactos: number; fundador: boolean };
type Opinion = { id: string; created_at: string; proveedor_id: string; pedido_id: string; recomienda: boolean; comentario: string | null; mostrar_empresa: boolean; estado: "pendiente" | "publicada" | "oculta" };
type Pago = { id: string; created_at: string; negocio: string; meses: number; monto: number; referencia: string | null; hasta: string };
const boton = "inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-semibold hover:border-primary disabled:opacity-50";
const fecha = (f: string) => new Date(f.length === 10 ? `${f}T12:00:00` : f).toLocaleDateString("es-DO");

export function OpinionesEmprende({ proveedores, pedidos }: { proveedores: { id: string; nombre_comercial: string }[]; pedidos: { id: string; empresa: string }[] }) {
  const [l, setL] = useState<Opinion[] | null>(null);
  useEffect(() => { void supabase.from("emprende_opiniones" as never).select("*").order("created_at", { ascending: false }).limit(300).then(({ data }) => setL((data ?? []) as unknown as Opinion[])); }, []);
  async function marcar(o: Opinion, estado: Opinion["estado"]) {
    const { error } = await supabase.from("emprende_opiniones" as never).update({ estado } as never).eq("id", o.id);
    if (error) { toast.error("No se guardó"); return; }
    setL((x) => (x ?? []).map((y) => (y.id === o.id ? { ...y, estado } : y)));
    toast.success(estado === "publicada" ? "Publicada" : "Oculta");
  }
  if (!l) return <Loader2 className="mx-auto my-10 size-6 animate-spin text-muted-foreground" />;
  return (
    <Tarjeta titulo="Opiniones de empresas" ayuda="Solo opina quien hizo un pedido y eligió a ese proveedor. Publica también las negativas si son respetuosas: eso da confianza. Con una recomendación publicada, el proveedor gana su sello.">
      {l.length === 0 ? <p className="text-sm text-muted-foreground">Todavía no hay opiniones.</p> : <ul className="divide-y divide-border">{l.map((o) => (
        <li key={o.id} className="py-3"><p className="text-sm"><b>{pedidos.find((p) => p.id === o.pedido_id)?.empresa ?? "Empresa"}</b> {o.recomienda ? "recomienda a" : "no recomienda a"} <b>{proveedores.find((p) => p.id === o.proveedor_id)?.nombre_comercial ?? "un proveedor"}</b>{o.mostrar_empresa ? "" : " (sin mostrar su nombre)"}</p>{o.comentario && <p className="mt-1">{o.comentario}</p>}
          <div className="mt-2 flex items-center gap-2">{o.estado !== "publicada" && <button type="button" className={boton} onClick={() => void marcar(o, "publicada")}>Publicar</button>}{o.estado !== "oculta" && <button type="button" className={boton} onClick={() => void marcar(o, "oculta")}>Ocultar</button>}<span className="text-xs text-muted-foreground">{{ pendiente: "Por revisar", publicada: "Publicada", oculta: "Oculta" }[o.estado]}</span></div></li>
      ))}</ul>}
    </Tarjeta>
  );
}

export function DineroEmprende() {
  const [p, setP] = useState<Prov[] | null>(null);
  const [pagos, setPagos] = useState<Pago[]>([]);
  const [ped, setPed] = useState<{ estado: string; resuelto: string | null }[]>([]);
  const [f, setF] = useState({ id: "", meses: "1", monto: String(PRECIO_PRO), referencia: "" });
  const [ocupado, setOcupado] = useState(false);
  const cargar = useCallback(async () => {
    const [a, b, c] = await Promise.all([
      supabase.from("vitrina_proveedores" as never).select("id,nombre_comercial,responsable,categoria,whatsapp,estado,plan,pro_hasta,interes_pro_at,vistas,contactos,fundador").limit(2000),
      supabase.from("emprende_pagos" as never).select("*").order("created_at", { ascending: false }).limit(500),
      supabase.from("vitrina_pedidos" as never).select("estado,resuelto").limit(2000),
    ]);
    if (a.error || b.error) toast.error("No se pudieron leer los datos");
    setP((a.data ?? []) as unknown as Prov[]); setPagos((b.data ?? []) as unknown as Pago[]); setPed((c.data ?? []) as unknown as typeof ped);
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);
  if (!p) return <Loader2 className="mx-auto my-10 size-6 animate-spin text-muted-foreground" />;
  const pub = p.filter((x) => x.estado === "aprobado"), pro = p.filter((x) => x.plan === "pro"), int = p.filter((x) => x.interes_pro_at && x.plan !== "pro");
  const mes = new Date().toISOString().slice(0, 7);
  const cobrado = pagos.filter((x) => x.created_at.slice(0, 7) === mes).reduce((a, x) => a + Number(x.monto), 0);
  const pasos: [string, number][] = [["Fichas publicadas", pub.length], ["Visitas a fichas", p.reduce((a, x) => a + x.vistas, 0)], ["Toques al botón de WhatsApp", p.reduce((a, x) => a + x.contactos, 0)], ["Pedidos", ped.length], ["Pedidos conectados", ped.filter((x) => x.estado !== "nuevo").length], ["Resueltos", ped.filter((x) => x.resuelto === "si").length], ["Les interesa Pro", int.length + pro.length]];
  async function registrar() {
    const x = p!.find((y) => y.id === f.id); const monto = Number(f.monto);
    if (!x || !(monto >= 0) || !window.confirm(`¿Registrar ${rd(monto)} de ${x.nombre_comercial} por ${f.meses} ${f.meses === "1" ? "mes" : "meses"} de Pro?`)) return;
    setOcupado(true);
    const { data, error } = await supabase.rpc("emprende_registrar_pago" as never, { p_proveedor: f.id, p_meses: Number(f.meses), p_monto: monto, p_referencia: f.referencia } as never);
    setOcupado(false);
    if (error) { toast.error("No se registró"); return; }
    toast.success(`Pro activo hasta el ${fecha(String(data))}`); setF({ id: "", meses: "1", monto: String(PRECIO_PRO), referencia: "" }); void cargar();
  }
  const campo = "mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm font-normal";
  return (
    <div className="space-y-4">
      <Tarjeta titulo="El dinero de Emprende" ayuda={`Gratis para todos hasta el ${GRATIS_HASTA}. Pro empieza en abril a ${rd(PRECIO_PRO)} al mes.`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Kpi titulo="Les interesa Pro" valor={int.length} /><Kpi titulo="Si todos pagaran" valor={rd(int.length * PRECIO_PRO)} nota="al mes; es un techo, no una proyección" /><Kpi titulo="Pro activos" valor={pro.length} /><Kpi titulo="Cobrado este mes" valor={rd(cobrado)} tono={cobrado > 0 ? "bien" : "normal"} /></div>
      </Tarjeta>
      <Tarjeta titulo="Del interés al resultado" ayuda="Desde el inicio.">
        <ul className="space-y-1.5 text-sm">{pasos.map(([t, n]) => <li key={t} className="flex justify-between border-b border-border py-1.5"><span>{t}</span><b className="tabular-nums">{n}</b></li>)}</ul>
      </Tarjeta>
      <Tarjeta titulo="Interesados en Pro">
        {int.length === 0 ? <p className="text-sm text-muted-foreground">Nadie todavía. El botón está en «Mi negocio» de cada proveedor.</p> : <ul className="divide-y divide-border">{int.map((x) => <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"><span><b>{x.nombre_comercial}</b> · {categoria(x.categoria).corto}{x.fundador ? " · Fundador" : ""} · {x.vistas} visitas</span><a className={boton} target="_blank" rel="noreferrer" href={`https://wa.me/${x.whatsapp.replace(/\D/g, "").replace(/^(\d{10})$/, "1$1")}`}><MessageCircle className="size-4" /> WhatsApp</a></li>)}</ul>}
      </Tarjeta>
      <Tarjeta titulo="Registrar un pago" ayuda="Activa Pro y lo apaga solo al vencer; te aviso 5 días antes. Para cobrarles a empresas necesitas RNC y comprobante: confirma con tu contador antes del primer cobro.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-semibold">Proveedor<select className={campo} value={f.id} onChange={(e) => setF({ ...f, id: e.target.value })}><option value="">Elige</option>{pub.map((x) => <option key={x.id} value={x.id}>{x.nombre_comercial}</option>)}</select></label>
          <label className="text-sm font-semibold">Meses<select className={campo} value={f.meses} onChange={(e) => setF({ ...f, meses: e.target.value, monto: String(Number(e.target.value) * PRECIO_PRO) })}>{[1, 3, 6, 12].map((m) => <option key={m}>{m}</option>)}</select></label>
          <label className="text-sm font-semibold">Monto (RD$)<input inputMode="decimal" className={campo} value={f.monto} onChange={(e) => setF({ ...f, monto: e.target.value.replace(/[^\d.]/g, "") })} /></label>
          <label className="text-sm font-semibold">Referencia<input className={campo} maxLength={120} value={f.referencia} onChange={(e) => setF({ ...f, referencia: e.target.value })} /></label>
        </div>
        <button type="button" disabled={!f.id || ocupado} onClick={() => void registrar()} className="mt-3 min-h-11 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50">Registrar y activar Pro</button>
        {pagos.length > 0 && <ul className="mt-4 divide-y divide-border text-sm">{pagos.slice(0, 50).map((x) => <li key={x.id} className="flex flex-wrap justify-between gap-2 py-2"><span><b>{x.negocio}</b> · {x.meses} {x.meses === 1 ? "mes" : "meses"}, hasta el {fecha(x.hasta)}{x.referencia ? ` · ${x.referencia}` : ""}</span><span className="tabular-nums">{rd(Number(x.monto))} · {fecha(x.created_at)}</span></li>)}</ul>}
      </Tarjeta>
    </div>
  );
}
