import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, BadgeCheck, Check, HeartHandshake, Loader2, Lock, PartyPopper, Receipt, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { AnilloIndice, EtiquetaVitrina, MuyProntoVitrina, TarjetaProveedor } from "@/components/vitrina/Comunes";
import { provincias } from "@/lib/data";
import {
  CATEGORIAS, CONSENTIMIENTO_PROVEEDOR, NOMBRE_VITRINA, PIDE_REGISTRO, REGISTROS, SECTORES, TIEMPOS, VITRINA_ACTIVA, indiceDe, inscribir, inscripcionVacia, type Inscripcion, type Proveedor,
} from "@/lib/vitrina";

export const Route = createFileRoute("/emprende/unete")({
  validateSearch: (s: Record<string, unknown>): { vista?: string } => ({ vista: s["vista"] != null ? String(s["vista"]) : undefined }),
  head: () => (VITRINA_ACTIVA
    ? { meta: [{ title: `Crea tu perfil gratis | ${NOMBRE_VITRINA}` }, ...metaImagen(imagenPagina("emprende"), "Contrata a quien emprende"), { name: "description", content: "Si eres independiente o microempresa, muestra lo que haces a las empresas de República Dominicana. Gratis." }], links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/emprende/unete" }] }
    : { meta: [{ title: "Muy pronto | Enlace Laboral" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Unete,
});

const PASOS = ["Tu negocio", "Dónde y cuánto", "Confianza", "Muéstrate"] as const;
const campo = "mt-1 w-full rounded-xl border border-[#e3e6f3] bg-white px-3 py-2.5 text-sm text-[#0a1045] outline-none placeholder:text-[#8289a8] focus:border-[#2f6bff]";
const rotulo = "text-xs font-bold uppercase tracking-wide text-[#5b6283]";

function Opciones({ titulo, lista, valor, cambiar }: { titulo: string; lista: readonly { id: string; nombre: string }[]; valor: string[]; cambiar: (v: string[]) => void }) {
  return (
    <div role="group" aria-label={titulo}>
      <span className={rotulo}>{titulo} <span className="normal-case text-[#5b6283]">(opcional)</span></span>
      <div className="mt-2 flex flex-wrap gap-2">
        {lista.map((x) => {
          const on = valor.includes(x.id);
          return <button key={x.id} type="button" aria-pressed={on} onClick={() => cambiar(on ? valor.filter((y) => y !== x.id) : [...valor, x.id])} className={`rounded-full px-3 py-1.5 text-left text-xs font-bold ${on ? "bg-[#ffb72b] text-[#0a1045]" : "bg-[#e9edfb] hover:bg-[#e9edfb]"}`}>{x.nombre}</button>;
        })}
      </div>
    </div>
  );
}

function Unete() {
  const { vista } = Route.useSearch();
  const visible = VITRINA_ACTIVA || vista === "1";
  const [f, setF] = useState<Inscripcion>(inscripcionVacia);
  const [paso, setPaso] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState<{ slug: string; fundador: boolean; publicada: boolean } | null>(null);
  const set = <K extends keyof Inscripcion>(k: K, v: Inscripcion[K]) => setF((x) => ({ ...x, [k]: v }));

  // Cómo la verá una empresa, mientras la llena.
  const vistaPrevia: Proveedor = useMemo(() => ({
    slug: "vista-previa", nombre_comercial: f.nombre_comercial || "Tu negocio", categoria: f.categoria || "celebraciones",
    servicios: f.servicios || "Lo que haces para las empresas", descripcion: f.descripcion || null, provincia: f.provincia || "Tu provincia",
    cubre_todo_pais: f.cubre_todo_pais, desde_precio: f.desde_precio ? Number(f.desde_precio.replace(/\D/g, "")) || null : null,
    unidad_precio: f.unidad_precio || null, whatsapp: "", instagram: f.instagram || null, web: f.web || null, emite_factura: f.emite_factura,
    inclusivo: f.inclusivo, clientes: f.clientes || null, portafolio: f.portafolio || null, tiempo_respuesta: f.tiempo_respuesta || null,
    sellos: f.inclusivo ? ["inclusivo", "fundador"] : ["fundador"], plan: "gratis", fundador: true, indice: 0, desde: "", ejemplo: false,
    sectores: f.sectores, registros: f.registros, registros_ok: [],
  }), [f]);
  const hoy = indiceDe(vistaPrevia);
  const verificado = indiceDe({ ...vistaPrevia, sellos: [...vistaPrevia.sellos, "verificado", ...(f.tiempo_respuesta === "El mismo día" ? ["responde"] : []), ...(f.emite_factura ? ["factura"] : [])] });
  vistaPrevia.indice = hoy.total;

  const faltan = [
    paso === 0 && (!f.nombre_comercial.trim() || !f.responsable.trim() || !f.categoria || f.servicios.trim().length < 3),
    paso === 1 && !f.provincia,
    paso === 3 && (f.whatsapp.replace(/\D/g, "").length < 10 || !/^\S+@\S+\.\S+$/.test(f.correo.trim()) || !f.acepta_terminos),
  ].some(Boolean);

  async function enviar() {
    setEnviando(true);
    const r = await inscribir(f);
    setEnviando(false);
    if (!r.ok) { toast.error(r.error); return; }
    setListo({ slug: r.slug, fundador: r.fundador, publicada: r.publicada });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (!visible) return <MuyProntoVitrina />;
  return (
    <div className="min-h-screen bg-white text-[#0a1045]">
      <Header />
      {!VITRINA_ACTIVA && <p className="bg-[#e9edfb] px-4 py-2 text-center text-xs font-bold text-[#0a1045]">Vista previa privada · las inscripciones sí se guardan en la base</p>}
      <main className="relative overflow-hidden px-4 pb-20 pt-10 sm:px-6">
        <div className="relative mx-auto max-w-6xl">
          <Link to="/emprende" search={vista === "1" ? { vista } : {}} className="inline-flex items-center gap-1 text-sm font-bold text-[#5b6283] hover:text-[#0a1045]"><ArrowLeft className="size-4" /> Volver a Enlace Emprende</Link>

          {listo ? (
            <div className="mx-auto mt-10 max-w-xl text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-[#2f6bff] text-white"><PartyPopper className="size-8" /></span>
              <h1 className="mt-5 font-display text-3xl font-extrabold md:text-4xl">{listo.publicada ? "¡Tu ficha ya está publicada!" : "¡Recibimos tu inscripción!"}</h1>
              {listo.fundador && <p className="mx-auto mt-3 inline-flex items-center gap-2 rounded-full bg-[#ffb72b] px-4 py-1.5 font-extrabold text-[#0a1045]"><Sparkles className="size-4" /> Eres Proveedor Fundador</p>}
              <p className="mt-4 text-[#0a1045]/85">{listo.publicada ? "Las empresas ya la pueden ver. " : "Vamos a revisarla y te avisamos por correo cuando se publique. "}Te escribimos por WhatsApp para verificar tu identidad. Cuando lo hagamos, llevas el sello de <b className="text-[#0a1045]">Identidad verificada</b> y tu Índice de confianza sube a {verificado.total}.</p>
              <div className="mx-auto mt-8 max-w-sm text-left"><TarjetaProveedor p={{ ...vistaPrevia, indice: verificado.total, sellos: [...vistaPrevia.sellos, "verificado"] }} demo /></div>
              <p className="mt-6 text-sm text-[#5b6283]">Te enviamos por correo tu enlace a Mi negocio, para editar tu ficha y ver tus resultados. Mientras tanto, ten a mano fotos de tus trabajos y, si facturas, tu RNC. Eso te pone por delante.</p>
            </div>
          ) : (
            <div className="mt-6 grid gap-10 lg:grid-cols-[1.15fr_1fr]">
              <div>
                <EtiquetaVitrina texto="Crea tu perfil gratis" />
                <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight md:text-4xl">Que las empresas te encuentren.</h1>
                <p className="mt-2 text-[#5b6283]">Todo gratis hasta el 31 de marzo. 4 pasos, unos 3 minutos. Mientras llenas, ves cómo te verá una empresa.</p>

                <ol className="mt-6 grid grid-cols-4 gap-2">
                  {PASOS.map((t, i) => (
                    <li key={t}>
                      <div className={`h-1.5 rounded-full ${i <= paso ? "bg-[#ffb72b]" : "bg-[#e9edfb]"}`} />
                      <p className={`mt-1.5 text-[11px] font-bold ${i === paso ? "text-[#0a1045]" : "text-[#5b6283]"}`}>{t}</p>
                    </li>
                  ))}
                </ol>

                <div className="mt-6 space-y-4 rounded-[1.75rem] border border-[#e3e6f3] bg-white p-5 md:p-6">
                  {paso === 0 && (
                    <>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block"><span className={rotulo}>Nombre de tu negocio</span><input className={campo} value={f.nombre_comercial} onChange={(e) => set("nombre_comercial", e.target.value)} placeholder="Ej.: Dulces de Ana" maxLength={80} /></label>
                        <label className="block"><span className={rotulo}>Tu nombre</span><input className={campo} value={f.responsable} onChange={(e) => set("responsable", e.target.value)} placeholder="Quién atiende" maxLength={80} /></label>
                      </div>
                      <div>
                        <span className={rotulo}>¿Qué le resuelves a las empresas?</span>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          {CATEGORIAS.map((k) => (
                            <button key={k.id} type="button" onClick={() => set("categoria", k.id)} aria-pressed={f.categoria === k.id}
                              className={`rounded-2xl border p-3 text-left transition ${f.categoria === k.id ? "bg-[#e9edfb]" : "border-[#e3e6f3] hover:bg-[#e9edfb]"}`}
                              style={f.categoria === k.id ? { borderColor: k.color } : undefined}>
                              <p className="text-sm font-extrabold" style={{ color: k.color }}>{k.nombre}</p>
                              <p className="mt-0.5 text-xs text-[#5b6283]">{k.ejemplos}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                      <label className="block"><span className={rotulo}>En una frase, ¿qué haces?</span><input className={campo} value={f.servicios} onChange={(e) => set("servicios", e.target.value)} placeholder="Ej.: Bizcochos personalizados para cumpleaños del personal" maxLength={300} /></label>
                    </>
                  )}

                  {paso === 1 && (
                    <>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block"><span className={rotulo}>Provincia</span>
                          <select className={`${campo} bg-white`} value={f.provincia} onChange={(e) => set("provincia", e.target.value)}>
                            <option value="">Elige</option>{provincias.slice(1).map((p) => <option key={p}>{p}</option>)}
                          </select>
                        </label>
                        <label className="flex items-center gap-2 self-end rounded-xl border border-[#e3e6f3] px-3 py-2.5 text-sm"><input type="checkbox" checked={f.cubre_todo_pais} onChange={(e) => set("cubre_todo_pais", e.target.checked)} /> Llego a todo el país</label>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block"><span className={rotulo}>Desde cuánto cobras (RD$)</span><input className={campo} inputMode="numeric" value={f.desde_precio} onChange={(e) => set("desde_precio", e.target.value.replace(/[^\d]/g, "").slice(0, 8))} placeholder="Ej.: 1500" /></label>
                        <label className="block"><span className={rotulo}>¿Por qué unidad?</span><input className={campo} value={f.unidad_precio} onChange={(e) => set("unidad_precio", e.target.value)} placeholder="por bizcocho, por polo, por taller…" maxLength={40} /></label>
                      </div>
                      <p className="text-xs text-[#5b6283]">Poner un precio de referencia sube tu Índice de confianza: a las empresas les da tranquilidad saber el rango antes de escribirte.</p>
                      <div>
                        <span className={rotulo}>¿Cuándo respondes a una empresa?</span>
                        <div className="mt-2 flex flex-wrap gap-2">{TIEMPOS.map((t) => <button key={t} type="button" onClick={() => set("tiempo_respuesta", t)} className={`rounded-full px-4 py-2 text-sm font-bold ${f.tiempo_respuesta === t ? "bg-[#ffb72b] text-[#0a1045]" : "bg-[#e9edfb] hover:bg-[#e9edfb]"}`}>{t}</button>)}</div>
                      </div>
                    </>
                  )}

                  {paso === 2 && (
                    <>
                      <label className="flex items-start gap-3 rounded-2xl border border-[#e3e6f3] p-4">
                        <input type="checkbox" className="mt-1" checked={f.emite_factura} onChange={(e) => set("emite_factura", e.target.checked)} />
                        <span><span className="inline-flex items-center gap-1.5 font-bold"><Receipt className="size-4 text-[#2f6bff]" /> Puedo emitir factura con comprobante fiscal</span><span className="mt-0.5 block text-sm text-[#5b6283]">Muchas empresas solo pueden pagarle a quien factura. Si no facturas todavía, no pasa nada: te inscribes igual y te explicamos cómo formalizarte.</span></span>
                      </label>
                      <label className="block"><span className={rotulo}>Cédula o RNC <span className="normal-case text-[#5b6283]">(privado)</span></span>
                        <input className={campo} inputMode="numeric" value={f.documento} onChange={(e) => set("documento", e.target.value.replace(/[^\d-]/g, "").slice(0, 13))} placeholder="Solo para verificarte" />
                        <span className="mt-1 inline-flex items-center gap-1 text-xs text-[#5b6283]"><Lock className="size-3" /> Nunca se publica. Solo lo usamos para darte el sello de Identidad verificada.</span>
                      </label>
                      <label className="block"><span className={rotulo}>¿Con qué empresas o sectores has trabajado? <span className="normal-case text-[#5b6283]">(opcional)</span></span><input className={campo} value={f.clientes} onChange={(e) => set("clientes", e.target.value)} placeholder="Ej.: dos call centers y una aseguradora" maxLength={300} /></label>
                      <Opciones titulo="Sectores donde tienes experiencia" lista={SECTORES} valor={f.sectores} cambiar={(v) => set("sectores", v)} />
                      <div className={PIDE_REGISTRO.has(f.categoria) ? "rounded-2xl border border-[#e3e6f3] bg-[#f4f5fb] p-4" : ""}>
                        <Opciones titulo="Registros oficiales que tienes" lista={REGISTROS} valor={f.registros} cambiar={(v) => set("registros", v)} />
                        {f.registros.length > 0 && (
                          <label className="mt-3 block"><span className={rotulo}>Número o nombre registrado <span className="normal-case text-[#5b6283]">(privado)</span></span>
                            <input className={campo} value={f.registro_detalle} onChange={(e) => set("registro_detalle", e.target.value)} placeholder="Ej.: registro No. 0000, a nombre de…" maxLength={200} />
                          </label>
                        )}
                        <p className="mt-2 text-xs text-[#5b6283]">Te pediremos el documento. Hasta que lo revisemos, en tu ficha dirá «declarado»; después, «revisado por Enlace».</p>
                      </div>
                      <label className="flex items-start gap-3 rounded-2xl border border-[#e3e6f3] bg-[#f4f5fb] p-4">
                        <input type="checkbox" className="mt-1" checked={f.inclusivo} onChange={(e) => set("inclusivo", e.target.checked)} />
                        <span><span className="inline-flex items-center gap-1.5 font-bold"><HeartHandshake className="size-4 text-[#2f6bff]" /> Mi emprendimiento es de una persona con discapacidad o neurodivergente</span><span className="mt-0.5 block text-sm text-[#5b6283]">Opcional. Lleva el sello «Compra con impacto» y las empresas que buscan comprar con propósito te encuentran primero. Solo lo marcas si quieres.</span></span>
                      </label>
                    </>
                  )}

                  {paso === 3 && (
                    <>
                      <label className="block"><span className={rotulo}>Cuéntale a la empresa por qué tú <span className="normal-case text-[#5b6283]">(opcional)</span></span><textarea className={`${campo} min-h-24`} value={f.descripcion} onChange={(e) => set("descripcion", e.target.value)} maxLength={600} placeholder="Ej.: Entregamos en tu oficina, hacemos pedidos desde 10 unidades y llevamos 5 años con empresas." /></label>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block"><span className={rotulo}>Instagram</span><input className={campo} value={f.instagram} onChange={(e) => set("instagram", e.target.value)} placeholder="@tunegocio" maxLength={120} /></label>
                        <label className="block"><span className={rotulo}>Página web</span><input className={campo} value={f.web} onChange={(e) => set("web", e.target.value)} placeholder="tunegocio.com" maxLength={200} /></label>
                      </div>
                      <label className="block"><span className={rotulo}>Enlaces a fotos de tus trabajos <span className="normal-case text-[#5b6283]">(opcional)</span></span><input className={campo} value={f.portafolio} onChange={(e) => set("portafolio", e.target.value)} placeholder="Drive, Facebook, Behance… Separa varios con un espacio" maxLength={600} /></label>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block"><span className={rotulo}>WhatsApp del negocio</span><input className={campo} inputMode="tel" value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="809 000 0000" maxLength={20} /></label>
                        <label className="block"><span className={rotulo}>Correo <span className="normal-case text-[#5b6283]">(ahí te llegan los pedidos)</span></span><input className={campo} type="email" value={f.correo} onChange={(e) => set("correo", e.target.value)} placeholder="tucorreo@…" maxLength={120} /></label>
                      </div>
                      <label className="flex items-start gap-3 text-sm text-[#0a1045]/85"><input type="checkbox" className="mt-1" checked={f.acepta_terminos} onChange={(e) => set("acepta_terminos", e.target.checked)} /><span>{CONSENTIMIENTO_PROVEEDOR} Acepto los <Link to="/terminos" className="font-bold underline">términos</Link> y la <Link to="/privacidad" className="font-bold underline">política de privacidad</Link>.</span></label>
                    </>
                  )}

                  <div className="flex items-center justify-between gap-3 pt-2">
                    {paso > 0 ? <button type="button" onClick={() => setPaso(paso - 1)} className="inline-flex h-11 items-center gap-1 rounded-xl px-4 font-bold text-[#0a1045]/85 hover:bg-[#e9edfb]"><ArrowLeft className="size-4" /> Atrás</button> : <span />}
                    {paso < PASOS.length - 1
                      ? <button type="button" disabled={faltan} onClick={() => setPaso(paso + 1)} className="fx-btn pb-btn inline-flex h-11 items-center gap-1 rounded-xl bg-[#ffb72b] px-5 font-extrabold text-[#0a1045] disabled:opacity-40">Siguiente <ArrowRight className="size-4" /></button>
                      : <button type="button" disabled={faltan || enviando} onClick={() => void enviar()} className="fx-btn pb-btn inline-flex h-11 items-center gap-2 rounded-xl bg-[#ffb72b] px-5 font-extrabold text-[#0a1045] disabled:opacity-40">{enviando ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Crear mi perfil</button>}
                  </div>
                </div>
              </div>

              <aside className="lg:sticky lg:top-24 lg:self-start">
                <p className="text-sm font-extrabold uppercase tracking-wider text-[#2f6bff]">Así te verá una empresa</p>
                <div className="mt-3"><TarjetaProveedor p={vistaPrevia} demo /></div>
                <div className="mt-5 rounded-[1.5rem] border border-[#e3e6f3] bg-white p-5">
                  <div className="flex items-center gap-4">
                    <AnilloIndice valor={hoy.total} size={72} />
                    <div>
                      <p className="font-display text-lg font-extrabold">Tu Índice de confianza</p>
                      <p className="text-sm text-[#5b6283]">Cuando te verifiquemos sube a <b className="text-[#2f6bff]">{verificado.total}</b>.</p>
                    </div>
                  </div>
                  <ul className="mt-4 space-y-1.5 text-sm">
                    {verificado.partes.map((x, i) => {
                      const ya = (hoy.partes[i]?.v ?? 0) > 0;
                      return <li key={x.t} className={`flex items-center gap-2 ${ya ? "text-[#0a1045]" : "text-[#5b6283]"}`}>{ya ? <Check className="size-4 text-[#2f6bff]" /> : <BadgeCheck className="size-4" />} {x.t}</li>;
                    })}
                  </ul>
                </div>
              </aside>
            </div>
          )}
        </div>
      </main>
      <div className="bg-background"><Footer /></div>
    </div>
  );
}
