import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, ExternalLink, Loader2, MessageCircle, Pause, Play, Share2 } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { AnilloIndice } from "@/components/vitrina/Comunes";
import { supabase } from "@/integrations/supabase/client";
import { provincias } from "@/lib/data";
import { GRATIS_HASTA, PRECIO_PRO, REGISTROS, SECTORES, TIEMPOS, conVista, indiceDe, nombreRegistro, rd, type Proveedor } from "@/lib/vitrina";

/** Mi negocio (21 dic 2026): el proveedor edita su ficha y ve sus resultados. Entra con el enlace personal de su correo.
 *  El código va después de «#», así no queda en los registros del servidor ni en la analítica. */
export const Route = createFileRoute("/emprende/mi-negocio")({
  head: () => ({ meta: [{ title: "Mi negocio | Enlace Emprende" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: MiNegocio,
});

type Ficha = Omit<Proveedor, "indice" | "desde" | "plan"> & { estado: "pendiente" | "aprobado" | "oculto"; pausado: boolean; interes_pro_at: string | null; registro_detalle: string | null };
type Datos = {
  ficha: Ficha; indice: number; pro: boolean; puesto: number; en_categoria: number;
  dias: { dia: string; vistas: number; contactos: number }[];
  pedidos: { necesita: string; fecha: string; empresa: string; contacto: string; whatsapp: string | null; correo: string | null; provincia: string; para_cuando: string | null; cerrado: boolean; elegido: boolean }[];
};
const campo = "mt-1 w-full rounded-xl border border-[#e3e6f3] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2f6bff]";
const caja = "rounded-3xl border border-[#e3e6f3] bg-white p-5 md:p-6";
const LLAVE = "emprende-mi-negocio";
const rpc = async <T,>(fn: string, args: Record<string, unknown>) => { const { data, error } = await supabase.rpc(fn as never, args as never); if (error) throw error; return data as unknown as T; };

function MiNegocio() {
  const [t, setT] = useState("");
  const [d, setD] = useState<Datos | null | undefined>(undefined);
  useEffect(() => {
    let k = new URLSearchParams(window.location.hash.slice(1)).get("t") ?? "";
    try { if (k) localStorage.setItem(LLAVE, k); else k = localStorage.getItem(LLAVE) ?? ""; } catch { /* sin almacenamiento */ }
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname);
    setT(k);
    if (!k) { setD(null); return; }
    void rpc<Datos | null>("emprende_mi_negocio", { p_token: k }).then(setD).catch(() => setD(null));
  }, []);
  const salir = () => { try { localStorage.removeItem(LLAVE); } catch { /* nada */ } setT(""); setD(null); };
  return (
    <div className="min-h-screen bg-[#f4f5fb] text-[#0a1045]">
      <Header />
      <main className="mx-auto min-h-[60vh] max-w-5xl px-4 py-10 sm:px-6">
        {d === undefined && <Loader2 className="mx-auto my-20 size-6 animate-spin text-[#2f6bff]" />}
        {d === null && <Entrar />}
        {d && <Panel d={d} t={t} setD={setD} salir={salir} />}
      </main>
      <Footer />
    </div>
  );
}

function Entrar() {
  const [c, setC] = useState("");
  const [listo, setListo] = useState(false);
  async function enviar(e: FormEvent) {
    e.preventDefault();
    try { await rpc("emprende_pedir_acceso", { p_correo: c }); setListo(true); } catch { toast.error("No se pudo enviar. Intenta otra vez."); }
  }
  return (
    <div className={`${caja} mx-auto max-w-md`}>
      <h1 className="font-display text-3xl font-extrabold">Mi negocio</h1>
      {listo ? <p role="status" className="mt-3">Si ese correo tiene una ficha, te llegará el enlace para entrar en unos minutos. Los envíos salen de 7 a. m. a 9 p. m.</p> : (
        <form onSubmit={(e) => void enviar(e)}>
          <p className="mt-2 text-[#5b6283]">Entras con el enlace personal que te enviamos por correo. ¿No lo tienes? Te lo mandamos otra vez.</p>
          <label className="mt-4 block text-sm font-bold">Tu correo<input type="email" required value={c} onChange={(e) => setC(e.target.value)} className={campo} /></label>
          <button className="mt-4 min-h-12 w-full rounded-2xl bg-[#ffb72b] font-extrabold">Enviarme el enlace</button>
          <a href={conVista("/emprende/unete", "1")} className="mt-4 block text-center text-sm font-bold text-[#2f6bff]">Todavía no tengo ficha</a>
        </form>
      )}
    </div>
  );
}

function Panel({ d, t, setD, salir }: { d: Datos; t: string; setD: (x: Datos | null) => void; salir: () => void }) {
  const f = d.ficha;
  const [editar, setEditar] = useState(false);
  const vistas = d.dias.reduce((a, x) => a + x.vistas, 0), contactos = d.dias.reduce((a, x) => a + x.contactos, 0);
  const max = Math.max(1, ...d.dias.map((x) => x.vistas));
  const partes = indiceDe(f).partes;
  const COMO: Record<string, string> = {
    "Identidad verificada": "Responde el WhatsApp de Enlace para verificarte.", "Puede facturar": "Marca que emites factura y muéstranos un comprobante.",
    "Muestra su trabajo": "Agrega Instagram, web o enlaces a tus fotos.", "Responde rápido": "Contesta a las empresas el mismo día.",
    "Recomendado por empresas": "Pide a la empresa que responda «¿Te resolvieron?».", "Ficha completa y precio claro": "Pon un precio desde y una descripción de 80 letras o más.",
  };
  const faltan = partes.filter((x) => x.v < x.max).sort((a, b) => (b.max - b.v) - (a.max - a.v));
  const url = `https://enlacelaboralrd.com${conVista(`/emprende/${f.slug}`, "1")}`;
  async function guardar(p: Record<string, unknown>, ok: string) {
    try { const n = await rpc<Datos | null>("emprende_mi_negocio_guardar", { p_token: t, p }); setD(n); toast.success(ok); return true; } catch { toast.error("No se guardó. Revisa los datos."); return false; }
  }
  async function interes() {
    try { await rpc("emprende_interes_pro", { p_token: t }); setD({ ...d, ficha: { ...f, interes_pro_at: new Date().toISOString() } }); toast.success("Listo, te avisaremos"); } catch { toast.error("No se guardó"); }
  }
  async function compartir() {
    try { if (navigator.share) await navigator.share({ title: f.nombre_comercial, text: f.servicios, url }); else { await navigator.clipboard.writeText(url); toast.success("Enlace copiado"); } } catch { /* cerró el menú */ }
  }
  const estado = f.estado === "aprobado" ? (f.pausado ? "En pausa: las empresas no te ven" : "Publicada") : f.estado === "pendiente" ? "En revisión" : "Oculta por Enlace";
  const btn = "inline-flex min-h-11 items-center gap-2 rounded-2xl border border-[#e3e6f3] bg-white px-4 text-sm font-bold hover:border-[#2f6bff]";
  if (editar) return <Editar f={f} volver={() => setEditar(false)} guardar={async (p) => { if (await guardar(p, "Ficha actualizada")) { setEditar(false); window.scrollTo({ top: 0 }); } }} />;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="font-bold text-[#2f6bff]">{estado}</p><h1 className="font-display text-3xl font-extrabold md:text-4xl">{f.nombre_comercial}</h1></div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setEditar(true)} className="min-h-11 rounded-2xl bg-[#ffb72b] px-5 text-sm font-extrabold">Editar mi ficha</button>
          {f.estado === "aprobado" && !f.pausado && <><a href={url} target="_blank" rel="noreferrer" className={btn}><ExternalLink className="size-4" /> Verla</a><button type="button" onClick={() => void compartir()} className={btn}><Share2 className="size-4" /> Compartir</button></>}
          {f.estado === "aprobado" && <button type="button" onClick={() => void guardar({ pausado: !f.pausado }, f.pausado ? "Tu ficha está visible otra vez" : "Tu ficha quedó en pausa")} className={btn}>{f.pausado ? <><Play className="size-4" /> Reactivar</> : <><Pause className="size-4" /> Pausar</>}</button>}
        </div>
      </div>

      <section className={caja}>
        <h2 className="font-display text-xl font-extrabold">Últimos 30 días</h2>
        <dl className="mt-3 grid grid-cols-3 gap-3">{([[vistas, "visitas"], [contactos, "tocaron tu WhatsApp"], [d.pedidos.filter((x) => Date.now() - new Date(x.fecha).getTime() < 30 * 864e5).length, "pedidos"]] as const).map(([n, k]) => <div key={k}><dd className="font-display text-3xl font-extrabold tabular-nums md:text-4xl">{n}</dd><dt className="text-sm text-[#5b6283]">{k}</dt></div>)}</dl>
        {vistas > 0 ? (
          <div className="mt-5"><div className="flex h-24 items-end gap-[3px]" role="img" aria-label={`Visitas por día: ${vistas} en 30 días`}>{d.dias.map((x) => <span key={x.dia} title={`${new Date(`${x.dia}T12:00:00`).toLocaleDateString("es-DO", { day: "numeric", month: "short" })}: ${x.vistas} visitas`} className={`flex-1 rounded-t ${x.vistas ? "bg-[#2f6bff]" : "bg-[#e3e6f3]"}`} style={{ height: `${Math.max(3, (x.vistas / max) * 100)}%` }} />)}</div><p className="mt-2 text-xs text-[#5b6283]">Visitas por día</p></div>
        ) : <p className="mt-4 text-sm text-[#5b6283]">Todavía no hay visitas. Comparte tu ficha en WhatsApp e Instagram para empezar.</p>}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={caja}>
          <div className="flex items-center gap-4"><AnilloIndice valor={d.indice} size={84} /><div><h2 className="font-display text-xl font-extrabold">Índice de confianza</h2>{f.estado === "aprobado" && !f.pausado && d.en_categoria > 1 && <p className="text-sm text-[#5b6283]">Puesto {d.puesto} de {d.en_categoria} en tu categoría</p>}</div></div>
          {faltan.length > 0 && <><p className="mt-5 font-bold">Para subirlo</p><ul className="mt-2 space-y-2">{faltan.slice(0, 4).map((x) => <li key={x.t} className="flex gap-3 text-sm"><b className="w-10 shrink-0 text-[#2f6bff]">+{x.max - x.v}</b><span>{COMO[x.t] ?? x.t}</span></li>)}</ul></>}
        </section>
        <section className={caja}>
          <h2 className="font-display text-xl font-extrabold">{d.pro ? "Tienes Emprende Pro" : "Emprende Pro"}</h2>
          {d.pro ? <p className="mt-2 text-[#5b6283]">Apareces primero en tu categoría. Gracias por apoyar a Enlace.</p> : (
            <>
              <p className="mt-2 text-[#5b6283]">Hoy todo es gratis, hasta el {GRATIS_HASTA}. Desde abril, Pro cuesta {rd(PRECIO_PRO)} al mes y es opcional.</p>
              <ul className="mt-3 space-y-1.5 text-sm">{["Sales primero en tu categoría", "Tu ficha en las redes de Enlace", f.fundador ? "Precio congelado por ser Fundador" : "Sello Pro en tu ficha"].map((x) => <li key={x} className="flex gap-2"><Check className="size-4 shrink-0 text-[#2f6bff]" /> {x}</li>)}</ul>
              {f.interes_pro_at ? <p className="mt-4 font-bold">Te avisaremos antes de que empiece.</p> : <button type="button" onClick={() => void interes()} className={`${btn} mt-4`}>Me interesa, avísenme <ArrowRight className="size-4" /></button>}
              <p className="mt-2 text-xs text-[#5b6283]">No es un compromiso ni se cobra nada.</p>
            </>
          )}
        </section>
      </div>

      <section className={caja}>
        <h2 className="font-display text-xl font-extrabold">Pedidos que te enviamos</h2>
        {d.pedidos.length === 0 ? <p className="mt-2 text-sm text-[#5b6283]">Aún no hay pedidos para ti. Cuando una empresa pida algo de tu categoría y zona, lo verás aquí y te llegará por correo.</p> : (
          <ul className="mt-3 divide-y divide-[#e3e6f3]">{d.pedidos.map((p, i) => (
            <li key={i} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0"><p className="font-bold">{p.necesita}</p><p className="text-sm text-[#5b6283]">{p.empresa} · {p.provincia}{p.para_cuando ? ` · para el ${new Date(`${p.para_cuando}T12:00:00`).toLocaleDateString("es-DO", { day: "numeric", month: "long" })}` : ""}</p>{(p.elegido || p.cerrado) && <p className="text-sm font-bold text-[#2f6bff]">{p.elegido ? "Te eligieron" : "Cerrado"}</p>}</div>
              {!p.cerrado && (p.whatsapp ? <a className={btn} target="_blank" rel="noreferrer" href={`https://wa.me/${p.whatsapp.replace(/\D/g, "").replace(/^(\d{10})$/, "1$1")}?text=${encodeURIComponent(`Hola, ${p.contacto}. Soy de ${f.nombre_comercial}. Te escribo por tu pedido en Enlace Emprende: «${p.necesita.slice(0, 100)}».`)}`}><MessageCircle className="size-4" /> Cotizar</a> : p.correo && <a className={btn} href={`mailto:${p.correo}`}>Cotizar por correo</a>)}</li>
          ))}</ul>
        )}
      </section>
      <button type="button" onClick={salir} className="text-sm font-bold text-[#5b6283] underline">Salir en este dispositivo</button>
    </div>
  );
}

function Editar({ f, volver, guardar }: { f: Ficha; volver: () => void; guardar: (p: Record<string, unknown>) => Promise<void> }) {
  const inicial = useMemo(() => ({ servicios: f.servicios, descripcion: f.descripcion ?? "", provincia: f.provincia, cubre_todo_pais: f.cubre_todo_pais, desde_precio: f.desde_precio?.toString() ?? "", unidad_precio: f.unidad_precio ?? "", whatsapp: f.whatsapp, instagram: f.instagram ?? "", web: f.web ?? "", portafolio: f.portafolio ?? "", clientes: f.clientes ?? "", tiempo_respuesta: f.tiempo_respuesta ?? "", emite_factura: f.emite_factura, sectores: f.sectores ?? [], registros: f.registros ?? [] }), [f]);
  const [x, setX] = useState(inicial);
  const [ocupado, setOcupado] = useState(false);
  const set = <K extends keyof typeof x>(k: K, v: (typeof x)[K]) => setX((y) => ({ ...y, [k]: v }));
  const texto = (k: "servicios" | "unidad_precio" | "whatsapp" | "instagram" | "web" | "portafolio" | "clientes", t: string, max: number) => <label className="block text-sm font-bold">{t}<input className={`${campo} font-normal`} value={x[k]} maxLength={max} onChange={(e) => set(k, e.target.value)} /></label>;
  const chips = (k: "sectores" | "registros", t: string, l: readonly { id: string; nombre: string }[]) => <div role="group" aria-label={t}><p className="text-sm font-bold">{t}</p><div className="mt-2 flex flex-wrap gap-2">{l.map((o) => { const on = x[k].includes(o.id); return <button key={o.id} type="button" aria-pressed={on} onClick={() => set(k, on ? x[k].filter((y) => y !== o.id) : [...x[k], o.id])} className={`rounded-full px-3 py-1.5 text-xs font-bold ${on ? "bg-[#0a1045] text-white" : "bg-[#e9edfb]"}`}>{o.nombre}{k === "registros" && (f.registros_ok ?? []).includes(o.id) ? " · revisado" : ""}</button>; })}</div></div>;
  const ok = x.servicios.trim().length >= 3 && x.whatsapp.replace(/\D/g, "").length >= 10;
  const cambiaWa = x.whatsapp.replace(/\D/g, "").slice(-10) !== f.whatsapp.replace(/\D/g, "").slice(-10) && f.sellos.includes("verificado");
  const pierde = (f.registros_ok ?? []).filter((r) => !x.registros.includes(r));
  return (
    <form className={`${caja} mx-auto max-w-2xl space-y-4`} onSubmit={(e) => { e.preventDefault(); setOcupado(true); void guardar(x).finally(() => setOcupado(false)); }}>
      <h1 className="font-display text-3xl font-extrabold">Editar mi ficha</h1>
      {texto("servicios", "En una frase, ¿qué haces?", 300)}
      <label className="block text-sm font-bold">¿Por qué contratarte? <span className="font-normal text-[#5b6283]">({x.descripcion.length} de 600; con 80 sube tu índice)</span><textarea className={`${campo} min-h-28 font-normal`} value={x.descripcion} maxLength={600} onChange={(e) => set("descripcion", e.target.value)} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-bold">Provincia<select className={`${campo} font-normal`} value={x.provincia} onChange={(e) => set("provincia", e.target.value)}>{provincias.slice(1).map((p) => <option key={p}>{p}</option>)}</select></label>
        <label className="flex items-center gap-2 self-end pb-3 text-sm"><input type="checkbox" checked={x.cubre_todo_pais} onChange={(e) => set("cubre_todo_pais", e.target.checked)} /> Llego a todo el país</label>
        <label className="block text-sm font-bold">Desde cuánto cobras (RD$)<input inputMode="numeric" className={`${campo} font-normal`} value={x.desde_precio} onChange={(e) => set("desde_precio", e.target.value.replace(/\D/g, "").slice(0, 8))} /></label>
        {texto("unidad_precio", "¿Por qué unidad?", 40)}
        {texto("whatsapp", "WhatsApp", 20)}
        <label className="block text-sm font-bold">¿Cuándo respondes?<select className={`${campo} font-normal`} value={x.tiempo_respuesta} onChange={(e) => set("tiempo_respuesta", e.target.value)}><option value="">Elige</option>{TIEMPOS.map((t) => <option key={t}>{t}</option>)}</select></label>
        {texto("instagram", "Instagram", 120)}{texto("web", "Página web", 200)}
      </div>
      {texto("portafolio", "Enlaces a fotos de tus trabajos (separados por un espacio)", 600)}
      {texto("clientes", "Empresas o sectores con los que trabajaste", 300)}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={x.emite_factura} onChange={(e) => set("emite_factura", e.target.checked)} /> Emito factura con comprobante fiscal</label>
      {chips("sectores", "Sectores donde tienes experiencia", SECTORES)}
      {chips("registros", "Registros oficiales que tienes", REGISTROS)}
      {(cambiaWa || pierde.length > 0) && <p role="alert" className="rounded-2xl bg-[#fff4dc] p-4 text-sm">{cambiaWa && "Al cambiar tu WhatsApp pierdes el sello de Identidad verificada hasta que te verifiquemos otra vez. "}{pierde.length > 0 && `Perderás la revisión de: ${pierde.map(nombreRegistro).join(", ")}.`}</p>}
      <div className="flex flex-wrap gap-2"><button disabled={!ok || ocupado} className="min-h-12 rounded-2xl bg-[#ffb72b] px-6 font-extrabold disabled:opacity-40">{ocupado ? "Guardando…" : "Guardar"}</button><button type="button" onClick={volver} className="min-h-12 rounded-2xl px-5 font-bold">Cancelar</button></div>
      <p className="text-xs text-[#5b6283]">Para cambiar el nombre del negocio, el correo o la categoría, escríbenos a info@enlacelaboralrd.com.</p>
    </form>
  );
}
