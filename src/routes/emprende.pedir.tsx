import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, Check, Loader2, MessageCircle, Send, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { EtiquetaVitrina, MuyProntoVitrina } from "@/components/vitrina/Comunes";
import { provincias } from "@/lib/data";
import { CATEGORIAS, CONSENTIMIENTO_PEDIDO, NOMBRE_VITRINA, REGISTROS, SECTORES, VITRINA_ACTIVA, categoria, pedidoVacio, pedir, proximosMomentos, type Pedido } from "@/lib/vitrina";

export const Route = createFileRoute("/emprende/pedir")({
  validateSearch: (s: Record<string, unknown>): { vista?: string; c?: string; o?: string } => ({
    vista: s["vista"] != null ? String(s["vista"]) : undefined,
    c: typeof s["c"] === "string" ? (s["c"] as string).slice(0, 30) : undefined,
    o: typeof s["o"] === "string" ? (s["o"] as string).slice(0, 60) : undefined,
  }),
  head: () => (VITRINA_ACTIVA
    ? { meta: [{ title: `Pide cotización a proveedores dominicanos | ${NOMBRE_VITRINA}` }, ...metaImagen(imagenPagina("emprende"), "Contrata a quien emprende"), { name: "description", content: "Dinos qué necesita tu empresa, cuánto y para cuándo. Te conectamos con hasta 3 proveedores de República Dominicana. Gratis." }], links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/emprende/pedir" }] }
    : { meta: [{ title: "Muy pronto | Enlace Laboral" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Pedir,
});

const campo = "mt-1 w-full rounded-xl border border-[#e3e6f3] bg-white px-3 py-2.5 text-sm text-[#0a1045] outline-none placeholder:text-[#8289a8] focus:border-[#2f6bff]";
const rotulo = "text-xs font-bold uppercase tracking-wide text-[#5b6283]";

function Pedir() {
  const { vista, c, o } = Route.useSearch();
  const visible = VITRINA_ACTIVA || vista === "1";
  const [f, setF] = useState<Pedido>({ ...pedidoVacio, categoria: CATEGORIAS.some((k) => k.id === c) ? c! : "", ocasion: o ?? "" });
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);
  const set = <K extends keyof Pedido>(k: K, v: Pedido[K]) => setF((x) => ({ ...x, [k]: v }));
  const ok = f.empresa.trim().length > 1 && f.contacto.trim().length > 1 && f.categoria && f.necesita.trim().length >= 5 && f.provincia
    && (f.whatsapp.replace(/\D/g, "").length >= 10 || /\S+@\S+\.\S+/.test(f.correo)) && f.acepta_terminos;

  async function enviar() {
    setEnviando(true);
    const r = await pedir(f);
    setEnviando(false);
    if (!r.ok) { toast.error(r.error); return; }
    setListo(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (!visible) return <MuyProntoVitrina />;
  const k = f.categoria ? categoria(f.categoria) : null;
  return (
    <div className="min-h-screen bg-white text-[#0a1045]">
      <Header />
      {!VITRINA_ACTIVA && <p className="bg-[#e9edfb] px-4 py-2 text-center text-xs font-bold text-[#0a1045]">Vista previa privada · los pedidos sí se guardan en la base</p>}
      <main className="relative overflow-hidden px-4 pb-20 pt-10 sm:px-6">
        <div className="relative mx-auto max-w-5xl">
          <Link to="/emprende" search={vista === "1" ? { vista } : {}} className="inline-flex items-center gap-1 text-sm font-bold text-[#5b6283] hover:text-[#0a1045]"><ArrowLeft className="size-4" /> Volver a Enlace Emprende</Link>
          {listo ? (
            <div className="mx-auto mt-12 max-w-xl text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-[#2f6bff] text-white"><Check className="size-8" /></span>
              <h1 className="mt-5 font-display text-3xl font-extrabold md:text-4xl">Recibimos tu pedido</h1>
              <p className="mt-3 text-[#0a1045]/85">Ya estamos buscando proveedores de {k?.nombre.toLowerCase() ?? "Enlace Emprende"} que encajen con lo que pediste. Te enviamos hasta 3 {f.correo ? "por correo" : "por WhatsApp"}.</p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link to="/emprende" search={vista === "1" ? { vista } : {}} className="inline-flex h-12 items-center rounded-2xl bg-[#ffb72b] px-6 font-extrabold text-[#0a1045]">Ver Enlace Emprende</Link>
                <Link to="/empresas" className="inline-flex h-12 items-center rounded-2xl border border-[#e3e6f3] px-5 font-bold hover:bg-[#e9edfb]">Publicar una vacante</Link>
              </div>
            </div>
          ) : (
            <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_340px]">
              <div>
                <EtiquetaVitrina texto="Gratis para empresas" />
                <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight md:text-4xl">¿Qué necesita tu empresa?</h1>
                <p className="mt-2 text-[#5b6283]">Como publicar una vacante, pero para proveedores. Te conectamos con hasta 3 que encajan.</p>

                <div className="mt-6 space-y-4 rounded-[1.75rem] border border-[#e3e6f3] bg-white p-5 md:p-6">
                  <div>
                    <span className={rotulo}>Categoría</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {CATEGORIAS.map((x) => (
                        <button key={x.id} type="button" onClick={() => set("categoria", x.id)} aria-pressed={f.categoria === x.id}
                          className="rounded-full border px-3 py-1.5 text-sm font-bold transition"
                          style={f.categoria === x.id ? { background: x.color, color: "#ffffff", borderColor: x.color } : { borderColor: `${x.color}55`, color: x.color }}>{x.corto}</button>
                      ))}
                    </div>
                  </div>
                  <label className="block"><span className={rotulo}>Lo que necesitas</span><textarea className={`${campo} min-h-24`} value={f.necesita} onChange={(e) => set("necesita", e.target.value)} maxLength={600} placeholder={k ? `Ej.: ${k.ejemplos.split(",")[0]} para…` : "Ej.: 80 bizcochitos para el cumpleaños del mes, entregados en la oficina"} /></label>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <label className="block"><span className={rotulo}>Cantidad</span><input className={campo} value={f.cantidad} onChange={(e) => set("cantidad", e.target.value)} placeholder="Ej.: 80 personas" maxLength={60} /></label>
                    <label className="block"><span className={rotulo}>Para cuándo</span><input className={campo} type="date" value={f.para_cuando} onChange={(e) => set("para_cuando", e.target.value)} /></label>
                    <label className="block"><span className={rotulo}>Presupuesto <span className="normal-case text-[#5b6283]">(opcional)</span></span><input className={campo} value={f.presupuesto} onChange={(e) => set("presupuesto", e.target.value)} placeholder="Ej.: RD$15,000" maxLength={60} /></label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block"><span className={rotulo}>Provincia</span>
                      <select className={`${campo} bg-white`} value={f.provincia} onChange={(e) => set("provincia", e.target.value)}>
                        <option value="">Elige</option>{provincias.slice(1).map((p) => <option key={p}>{p}</option>)}
                      </select>
                    </label>
                    <label className="block"><span className={rotulo}>Ocasión <span className="normal-case text-[#5b6283]">(opcional)</span></span><input className={campo} value={f.ocasion} onChange={(e) => set("ocasion", e.target.value)} placeholder="Ej.: Día de las Madres" maxLength={60} /></label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block"><span className={rotulo}>Con experiencia en <span className="normal-case text-[#5b6283]">(opcional)</span></span>
                      <select className={`${campo} bg-white`} value={f.sector} onChange={(e) => set("sector", e.target.value)}>
                        <option value="">Cualquier sector</option>{SECTORES.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                      </select>
                    </label>
                    <label className="block"><span className={rotulo}>Registro que debe tener <span className="normal-case text-[#5b6283]">(opcional)</span></span>
                      <select className={`${campo} bg-white`} value={f.registro} onChange={(e) => set("registro", e.target.value)}>
                        <option value="">Ninguno en especial</option>{REGISTROS.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                      </select>
                    </label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block"><span className={rotulo}>Empresa</span><input className={campo} value={f.empresa} onChange={(e) => set("empresa", e.target.value)} maxLength={120} /></label>
                    <label className="block"><span className={rotulo}>Tu nombre</span><input className={campo} value={f.contacto} onChange={(e) => set("contacto", e.target.value)} maxLength={80} /></label>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block"><span className={rotulo}>WhatsApp</span><input className={campo} inputMode="tel" value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} placeholder="809 000 0000" maxLength={20} /></label>
                    <label className="block"><span className={rotulo}>Correo <span className="normal-case text-[#5b6283]">(ahí te llegan los proveedores)</span></span><input className={campo} type="email" value={f.correo} onChange={(e) => set("correo", e.target.value)} placeholder="tu@empresa.com" maxLength={120} /></label>
                  </div>
                  <label className="flex items-start gap-3 text-sm text-[#0a1045]/85"><input type="checkbox" className="mt-1" checked={f.acepta_terminos} onChange={(e) => set("acepta_terminos", e.target.checked)} /><span>{CONSENTIMIENTO_PEDIDO} Acepto los <Link to="/terminos" className="font-bold underline">términos</Link> y la <Link to="/privacidad" className="font-bold underline">política de privacidad</Link>.</span></label>
                  <button type="button" disabled={!ok || enviando} onClick={() => void enviar()} className="fx-btn pb-btn inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#ffb72b] font-extrabold text-[#0a1045] disabled:opacity-40 sm:w-auto sm:px-7">
                    {enviando ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Enviar pedido
                  </button>
                </div>
              </div>

              <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
                <div className="rounded-[1.5rem] border border-[#e3e6f3] bg-white p-5">
                  <p className="font-display text-lg font-extrabold">Qué pasa después</p>
                  <ol className="mt-3 space-y-3 text-sm text-[#0a1045]/85">
                    <li className="flex gap-2"><Users className="mt-0.5 size-4 shrink-0 text-[#2f6bff]" /> Escogemos hasta 3 proveedores de tu categoría y zona, empezando por los de mayor Índice de confianza.</li>
                    <li className="flex gap-2"><MessageCircle className="mt-0.5 size-4 shrink-0 text-[#2f6bff]" /> Te los enviamos con su ficha y su contacto apenas los encontremos.</li>
                    <li className="flex gap-2"><CalendarDays className="mt-0.5 size-4 shrink-0 text-[#2f6bff]" /> Tú decides con quién trabajar. Sin compromiso y gratis.</li>
                  </ol>
                </div>
                <div className="rounded-[1.5rem] border border-[#e3e6f3] bg-[#f4f5fb] p-5">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#2f6bff]">Lo que viene</p>
                  <ul className="mt-2 space-y-1.5 text-sm text-[#0a1045]/85">{proximosMomentos().map((m) => <li key={m.momento}>• {m.momento}</li>)}</ul>
                  <p className="mt-2 text-xs text-[#5b6283]">Pide con tiempo: en temporada los buenos proveedores se llenan.</p>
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
