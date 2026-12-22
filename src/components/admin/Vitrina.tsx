import { Copy, ExternalLink, Eye, EyeOff, Loader2, MessageCircle, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { SELLOS, VITRINA_ACTIVA, categoria, indiceDe, nombreRegistro, nombreSector } from "@/lib/vitrina";
import { CorreosEmprende, LanzamientoEmprende, RadarEmprende } from "./EmprendeSistema";
import { DineroEmprende, OpinionesEmprende } from "./EmprendeNegocio";
import { enlaceMiNegocio } from "@/lib/correo-emprende";
import { Kpi, Tarjeta } from "./comun";

type Fila = {
  id: string; created_at: string; slug: string; nombre_comercial: string; responsable: string; categoria: string; servicios: string; descripcion: string | null;
  provincia: string; cubre_todo_pais: boolean; desde_precio: number | null; unidad_precio: string | null; whatsapp: string; correo: string | null;
  instagram: string | null; web: string | null; documento: string | null; emite_factura: boolean; inclusivo: boolean; clientes: string | null;
  portafolio: string | null; tiempo_respuesta: string | null; estado: "pendiente" | "aprobado" | "oculto"; sellos: string[]; plan: "gratis" | "pro";
  token: string; pausado: boolean; pro_hasta: string | null;
  fundador: boolean; nota_admin: string | null; vistas: number; contactos: number;
  sectores: string[]; registros: string[]; registros_ok: string[]; registro_detalle: string | null;
};
type PedidoFila = {
  id: string; created_at: string; empresa: string; contacto: string; correo: string | null; whatsapp: string | null; categoria: string; necesita: string;
  cantidad: string | null; para_cuando: string | null; provincia: string; presupuesto: string | null; ocasion: string | null; sector: string | null; registro: string | null; estado: "nuevo" | "conectado" | "cerrado"; nota_admin: string | null; resuelto: "si" | "en_proceso" | "no" | null;
};
type Conexion = { pedido_id: string; proveedor_id: string; elegido: boolean };

const wa = (n: string, t: string) => { let d = n.replace(/\D/g, ""); if (d.length === 10) d = `1${d}`; return `https://wa.me/${d}?text=${encodeURIComponent(t)}`; };

export function Vitrina() {
  const [filas, setFilas] = useState<Fila[] | null>(null);
  const [pedidos, setPedidos] = useState<PedidoFila[]>([]);
  const [ver, setVer] = useState<"pendiente" | "aprobado" | "oculto" | "pedidos" | "radar" | "correos" | "lanzar" | "opiniones" | "dinero">("radar");
  const [conex, setConex] = useState<Conexion[]>([]);
  const [porEscribir, setPorEscribir] = useState(0);

  const cargar = useCallback(async () => {
    const [a, b, k] = await Promise.all([
      supabase.from("vitrina_proveedores" as never).select("*").order("created_at", { ascending: false }).limit(2000),
      supabase.from("vitrina_pedidos" as never).select("*").order("created_at", { ascending: false }).limit(500),
      supabase.from("emprende_conexiones" as never).select("pedido_id,proveedor_id,elegido").limit(5000),
    ]);
    if (a.error) toast.error("No se pudo leer Enlace Emprende");
    setFilas((a.data ?? []) as unknown as Fila[]);
    setConex((k.data ?? []) as unknown as Conexion[]);
    setPedidos((b.data ?? []) as unknown as PedidoFila[]);
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  async function cambiar(f: Fila, cambio: Partial<Fila>) {
    const { error } = await supabase.from("vitrina_proveedores" as never).update({ ...cambio, updated_at: new Date().toISOString() } as never).eq("id", f.id);
    if (error) { toast.error("No se guardó"); return; }
    setFilas((l) => (l ?? []).map((x) => (x.id === f.id ? { ...x, ...cambio } : x)));
  }
  async function estadoPedido(p: PedidoFila, estado: PedidoFila["estado"]) {
    const { error } = await supabase.from("vitrina_pedidos" as never).update({ estado } as never).eq("id", p.id);
    if (error) { toast.error("No se guardó"); return; }
    setPedidos((l) => l.map((x) => (x.id === p.id ? { ...x, estado } : x)));
  }

  async function conectar(p: PedidoFila) {
    const { data, error } = await supabase.rpc("emprende_conectar_ahora" as never, { p_pedido: p.id } as never);
    if (error) { toast.error("No se pudo conectar"); return; }
    toast.success(Number(data) ? `Conectado con ${Number(data)}` : "No hay más proveedores que cumplan");
    void cargar();
  }

  if (!filas) return <div className="grid place-items-center py-20"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>;
  const n = (e: Fila["estado"]) => filas.filter((f) => f.estado === e).length;
  const lista = !["pendiente", "aprobado", "oculto"].includes(ver) ? [] : filas.filter((f) => f.estado === ver);
  const preview = `${typeof window !== "undefined" ? window.location.origin : ""}/emprende?vista=1`;

  return (
    <div className="space-y-5">
      <Tarjeta titulo="Enlace Emprende" ayuda={VITRINA_ACTIVA ? "Pública." : "Oculta al público. Lo que llegue por la vista previa sí se guarda. Para abrirla, dile a Claude «lanza Emprende»."}>
        <div className="grid gap-3 sm:grid-cols-4">
          <Kpi titulo="Por aprobar" valor={n("pendiente")} />
          <Kpi titulo="Publicados" valor={n("aprobado")} />
          <Kpi titulo="Fundadores" valor={filas.filter((f) => f.fundador).length} />
          <Kpi titulo="Pedidos nuevos" valor={pedidos.filter((p) => p.estado === "nuevo").length} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={preview} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-semibold hover:border-primary"><ExternalLink className="size-4" /> Ver vista previa</a>
          <button type="button" onClick={() => { void navigator.clipboard.writeText(`${preview.replace("/emprende?", "/emprende/unete?")}`); toast.success("Enlace de inscripción copiado (vista previa)"); }} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-semibold hover:border-primary"><Copy className="size-4" /> Copiar enlace para inscribir proveedores</button>
          <button type="button" onClick={() => void cargar()} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-semibold hover:border-primary"><RefreshCw className="size-4" /> Actualizar</button>
        </div>
      </Tarjeta>

      <div className="flex flex-wrap gap-2">
        {([["radar", `Radar de LinkedIn (${porEscribir})`], ["pedidos", `Pedidos de empresas (${pedidos.length})`], ["pendiente", `Por aprobar (${n("pendiente")})`], ["aprobado", `Publicados (${n("aprobado")})`], ["oculto", `Ocultos (${n("oculto")})`], ["opiniones", "Opiniones"], ["dinero", "Dinero"], ["correos", "Correos y ajustes"], ["lanzar", "Lanzamiento"]] as const).map(([id, t]) => (
          <button key={id} type="button" onClick={() => setVer(id)} className={`rounded-full px-4 py-2 text-sm font-bold ${ver === id ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70"}`}>{t}</button>
        ))}
      </div>

      <div hidden={ver !== "radar"}><RadarEmprende onCambio={setPorEscribir} /></div>
      {ver === "opiniones" && <OpinionesEmprende proveedores={filas} pedidos={pedidos} />}
      {ver === "dinero" && <DineroEmprende />}
      {ver === "correos" && <CorreosEmprende />}
      {ver === "lanzar" && <LanzamientoEmprende publicados={n("aprobado")} pedidos={pedidos.length} />}

      {["pendiente", "aprobado", "oculto"].includes(ver) && (lista.length === 0 ? <p className="text-sm text-muted-foreground">Nada aquí todavía.</p> : lista.map((f) => {
        const cat = categoria(f.categoria);
        const ind = indiceDe({ ...f, desde_precio: f.desde_precio });
        return (
          <Tarjeta key={f.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase" style={{ color: cat.color }}>{cat.nombre}{f.fundador ? " · Fundador" : ""}</p>
                <p className="text-lg font-extrabold">{f.nombre_comercial} <span className="text-sm font-normal text-muted-foreground">· {f.responsable}</span></p>
                <p className="text-sm text-muted-foreground">{f.provincia}{f.cubre_todo_pais ? " · todo el país" : ""} · {new Date(f.created_at).toLocaleDateString("es-DO")} · Índice {ind.total} · {f.vistas} vistas · {f.contactos} contactos{f.pausado ? " · En pausa" : ""}{f.plan === "pro" && f.pro_hasta ? ` · Pro hasta ${new Date(`${f.pro_hasta}T12:00:00`).toLocaleDateString("es-DO")}` : ""}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {f.estado !== "aprobado" && <button type="button" onClick={() => void cambiar(f, { estado: "aprobado" })} className="inline-flex h-9 items-center gap-1 rounded-xl bg-emerald-600 px-3 text-sm font-bold text-white"><Eye className="size-4" /> Aprobar</button>}
                {f.estado !== "oculto" && <button type="button" onClick={() => void cambiar(f, { estado: "oculto" })} className="inline-flex h-9 items-center gap-1 rounded-xl border border-border px-3 text-sm font-bold"><EyeOff className="size-4" /> Ocultar</button>}
                <a href={wa(f.whatsapp, `Hola, ${f.responsable.split(" ")[0]}. Te escribimos de Enlace Laboral por tu perfil «${f.nombre_comercial}». Para darte el sello de Identidad verificada, ¿nos confirmas unos datos?`)} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1 rounded-xl border border-border px-3 text-sm font-bold"><MessageCircle className="size-4" /> WhatsApp</a>
                <button type="button" title="Es personal: envíalo solo al dueño" onClick={() => { void navigator.clipboard.writeText(enlaceMiNegocio(f.token)); toast.success("Enlace de Mi negocio copiado"); }} className="inline-flex h-9 items-center gap-1 rounded-xl border border-border px-3 text-sm font-bold"><Copy className="size-4" /> Su enlace</button>
              </div>
            </div>
            <p className="mt-3 text-sm">{f.servicios}</p>
            {f.descripcion && <p className="mt-1 text-sm text-muted-foreground">{f.descripcion}</p>}
            <p className="mt-2 text-xs text-muted-foreground">
              {[f.desde_precio != null && `Desde RD$${f.desde_precio.toLocaleString("es-DO")} ${f.unidad_precio ?? ""}`, f.tiempo_respuesta && `Responde ${f.tiempo_respuesta.toLowerCase()}`,
                f.emite_factura && "Dice que factura", f.inclusivo && "Marcó emprendimiento inclusivo", f.documento && `Doc.: ${f.documento}`, f.correo, f.instagram, f.web, f.clientes && `Clientes: ${f.clientes}`, f.sectores.length > 0 && `Sectores: ${f.sectores.map(nombreSector).join(", ")}`].filter(Boolean).join(" · ")}
            </p>
            {f.registros.length > 0 && (
              <div className="mt-3 rounded-xl border border-border p-3">
                <p className="text-xs font-bold">Registros que dice tener{f.registro_detalle ? ` · ${f.registro_detalle}` : ""}</p>
                <p className="text-xs text-muted-foreground">Toca uno solo cuando hayas visto el documento. El sello «Registro oficial revisado» se pone y se quita solo.</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {f.registros.map((r) => {
                    const on = f.registros_ok.includes(r);
                    const ok = on ? f.registros_ok.filter((x) => x !== r) : [...f.registros_ok, r];
                    const otros = f.sellos.filter((x) => x !== "registro");
                    return <button key={r} type="button" aria-pressed={on} onClick={() => void cambiar(f, { registros_ok: ok, sellos: ok.length ? ["registro", ...otros] : otros })} className={`rounded-full border px-2.5 py-1 text-xs font-bold ${on ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-border text-muted-foreground"}`}>{on ? "✓ Revisado: " : "Sin revisar: "}{nombreRegistro(r)}</button>;
                  })}
                </div>
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {SELLOS.filter((s) => s.id !== "pro" && s.id !== "registro").map((s) => {
                const on = f.sellos.includes(s.id);
                return (
                  <button key={s.id} type="button" title={s.que} onClick={() => void cambiar(f, { sellos: on ? f.sellos.filter((x) => x !== s.id) : [...f.sellos, s.id] })}
                    className={`rounded-full border px-2.5 py-1 text-xs font-bold ${on ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}>{on ? "✓ " : ""}{s.nombre}</button>
                );
              })}
            </div>
          </Tarjeta>
        );
      }))}

      {ver === "pedidos" && (pedidos.length === 0 ? <p className="text-sm text-muted-foreground">Todavía no hay pedidos.</p> : pedidos.map((p) => {
        const cat = categoria(p.categoria);
        const unidos = conex.filter((c) => c.pedido_id === p.id);
        const candidatos = unidos.length ? filas.filter((f) => unidos.some((c) => c.proveedor_id === f.id)) : filas.filter((f) => f.estado === "aprobado" && f.categoria === p.categoria && (f.provincia === p.provincia || f.cubre_todo_pais)
          && (!p.registro || f.registros_ok.includes(p.registro)))
          .sort((a, b) => Number(!!p.sector && b.sectores.includes(p.sector)) - Number(!!p.sector && a.sectores.includes(p.sector)) || indiceDe(b).total - indiceDe(a).total).slice(0, 3);
        const fichas = candidatos.map((f) => `• ${f.nombre_comercial}: ${window.location.origin}/emprende/${f.slug}${VITRINA_ACTIVA ? "" : "?vista=1"}`).join("\n");
        const msg = `Hola, ${p.contacto.split(" ")[0]}. Te escribimos de Enlace Emprende por tu pedido: «${p.necesita.slice(0, 120)}». ${candidatos.length ? `Estos proveedores encajan:\n${fichas}` : "Estamos buscando el proveedor indicado y te escribimos pronto."}`;
        return (
          <Tarjeta key={p.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase" style={{ color: cat.color }}>{cat.nombre}{p.ocasion ? ` · ${p.ocasion}` : ""}</p>
                <p className="font-extrabold">{p.empresa} <span className="text-sm font-normal text-muted-foreground">· {p.contacto}</span></p>
                <p className="text-sm text-muted-foreground">{p.provincia} · {new Date(p.created_at).toLocaleDateString("es-DO")}{p.para_cuando ? ` · para el ${new Date(`${p.para_cuando}T12:00:00`).toLocaleDateString("es-DO")}` : ""}{p.cantidad ? ` · ${p.cantidad}` : ""}{p.presupuesto ? ` · ${p.presupuesto}` : ""}</p>
              </div>
              <select value={p.estado} onChange={(e) => void estadoPedido(p, e.target.value as PedidoFila["estado"])} className="h-9 rounded-xl border border-border bg-background px-2 text-sm">
                <option value="nuevo">Nuevo</option><option value="conectado">Conectado</option><option value="cerrado">Cerrado</option>
              </select>
            </div>
            <p className="mt-2 text-sm">{p.necesita}</p>
            {(p.sector || p.registro) && <p className="mt-1 text-xs font-semibold">{[p.sector && `Experiencia en: ${nombreSector(p.sector)}`, p.registro && `Debe tener: ${nombreRegistro(p.registro)}`].filter(Boolean).join(" · ")}</p>}
            <p className="mt-2 text-xs text-muted-foreground">{[p.whatsapp, p.correo].filter(Boolean).join(" · ")}</p>
            <p className="mt-3 text-xs font-bold uppercase text-muted-foreground">{unidos.length ? "Conectado con" : "Proveedores que encajan"} ({candidatos.length})</p>
            <p className="text-sm">{candidatos.map((f) => f.nombre_comercial + (unidos.some((c) => c.proveedor_id === f.id && c.elegido) ? " (lo eligieron)" : "")).join(", ") || "Ninguno aprobado todavía que cumpla con esto."}</p>
            {p.resuelto && <p className="mt-2 text-sm font-bold">{{ si: "La empresa dice que le resolvieron.", en_proceso: "La empresa dice que está en proceso.", no: "La empresa dice que no le resolvieron." }[p.resuelto]}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {p.estado !== "cerrado" && unidos.length < 3 && <button type="button" onClick={() => void conectar(p)} className="inline-flex h-9 items-center gap-1 rounded-xl border border-border px-3 text-sm font-bold"><RefreshCw className="size-4" /> Buscar proveedores ahora</button>}
              {p.whatsapp && <a href={wa(p.whatsapp, msg)} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1 rounded-xl bg-emerald-600 px-3 text-sm font-bold text-white"><MessageCircle className="size-4" /> Enviar por WhatsApp</a>}
              <button type="button" onClick={() => { void navigator.clipboard.writeText(msg); toast.success("Mensaje copiado"); }} className="inline-flex h-9 items-center gap-1 rounded-xl border border-border px-3 text-sm font-bold"><Copy className="size-4" /> Copiar mensaje</button>
            </div>
          </Tarjeta>
        );
      }))}
    </div>
  );
}
