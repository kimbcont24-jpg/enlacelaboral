import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { FormOpinion } from "@/components/vitrina/FormOpinion";
import { supabase } from "@/integrations/supabase/client";

/** Página personal que llega por correo: contar si le resolvieron, cerrar el pedido o dejar de recibir correos.
 *  Nada cambia al abrirla (los antivirus abren enlaces solos): siempre hay que tocar un botón. */
export const Route = createFileRoute("/emprende/gestion")({
  validateSearch: (s: Record<string, unknown>): { t?: string; que?: string } => ({ t: s["t"] != null ? String(s["t"]) : undefined, que: s["que"] != null ? String(s["que"]) : undefined }),
  head: () => ({ meta: [{ title: "Tu espacio en Enlace Emprende | Enlace Laboral" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Gestion,
});

type Datos =
  | { tipo: "proveedor"; nombre: string; baja: boolean }
  | { tipo: "pedido"; necesita: string; resuelto: "si" | "en_proceso" | "no" | null; cerrado: boolean; opciones: { slug: string; nombre: string; elegido: boolean }[] };

const btn = "inline-flex min-h-12 items-center justify-center rounded-2xl px-5 py-2 font-bold disabled:opacity-50";

function Gestion() {
  const { t, que } = Route.useSearch();
  const [d, setD] = useState<Datos | null | undefined>(undefined);
  const [hecho, setHecho] = useState("");
  const [eligiendo, setEligiendo] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const pedir = async (accion: string, dato?: string, elegido?: string) => {
    const { data, error } = await supabase.rpc("emprende_gestion" as never, { p_token: t ?? "", p_accion: accion, p_dato: dato ?? null, p_elegido: elegido ?? null } as never);
    if (error) throw error;
    return data as unknown as Datos | null;
  };
  useEffect(() => { void pedir("ver").then(setD).catch(() => setD(null)); }, [t]); // eslint-disable-line react-hooks/exhaustive-deps

  async function hacer(accion: string, mensaje: string, dato?: string, elegido?: string) {
    setOcupado(true);
    try { setD(await pedir(accion, dato, elegido)); setHecho(mensaje); setEligiendo(false); } catch { toast.error("No se guardó. Intenta otra vez."); }
    setOcupado(false);
  }

  return (
    <div className="min-h-screen bg-white text-[#0a1045]">
      <Header />
      <main className="mx-auto min-h-[60vh] max-w-xl px-4 py-16">
        {d === undefined && <Loader2 className="mx-auto size-6 animate-spin text-[#2f6bff]" />}
        {d === null && <><h1 className="font-display text-3xl font-extrabold">Este enlace ya no funciona</h1><p className="mt-3 text-[#5b6283]">Escríbenos a info@enlacelaboralrd.com y te ayudamos.</p></>}
        {hecho && <p role="status" className="mb-6 flex items-center gap-2 rounded-2xl bg-[#f4f5fb] p-4 font-bold"><Check className="size-5 shrink-0 text-[#2f6bff]" /> {hecho}</p>}

        {d?.tipo === "proveedor" && (
          <>
            <h1 className="font-display text-3xl font-extrabold">{d.baja ? "No te enviaremos más correos" : "¿Dejar de recibir correos?"}</h1>
            <p className="mt-3 text-[#5b6283]">{d.baja ? `${d.nombre} sigue publicado, pero los pedidos no te llegarán por correo.` : `Si lo haces, los pedidos para ${d.nombre} no te llegarán por correo. Tu ficha sigue publicada.`}</p>
            <button type="button" disabled={ocupado} onClick={() => void hacer(d.baja ? "alta" : "baja", d.baja ? "Listo, volverás a recibir los pedidos." : "Listo, no recibirás más correos.")} className={`${btn} mt-6 bg-[#ffb72b]`}>{d.baja ? "Volver a recibirlos" : "Sí, dejar de recibirlos"}</button>
          </>
        )}

        {d?.tipo === "pedido" && (
          <>
            <h1 className="font-display text-3xl font-extrabold">{que === "baja" ? "Cerrar tu pedido" : "¿Te resolvieron?"}</h1>
            <p className="mt-3 rounded-2xl bg-[#f4f5fb] p-4">{d.necesita}</p>
            {d.cerrado ? <>{d.resuelto === "si" && d.opciones.some((o) => o.elegido) ? <FormOpinion token={t ?? ""} proveedor={d.opciones.find((o) => o.elegido)!} /> : <p className="mt-6 text-[#5b6283]">Este pedido está cerrado.</p>}</> : que === "baja" ? (
              <button type="button" disabled={ocupado} onClick={() => void hacer("baja", "Tu pedido quedó cerrado.")} className={`${btn} mt-6 bg-[#ffb72b]`}>Cerrar el pedido</button>
            ) : eligiendo ? (
              <div className="mt-6">
                <p className="font-bold">¿Con quién trabajaste?</p>
                <div className="mt-3 grid gap-2">
                  {d.opciones.map((o) => <button key={o.slug} type="button" disabled={ocupado} onClick={() => void hacer("resultado", "Gracias. Nos alegra que te resolvieran.", "si", o.slug)} className={`${btn} border border-[#e3e6f3] hover:border-[#2f6bff]`}>{o.nombre}</button>)}
                  <button type="button" disabled={ocupado} onClick={() => void hacer("resultado", "Gracias por contarnos.", "si")} className={`${btn} border border-[#e3e6f3] hover:border-[#2f6bff]`}>Con otra persona</button>
                </div>
              </div>
            ) : (
              <div className="mt-6 grid gap-2 sm:grid-cols-3">
                <button type="button" disabled={ocupado} onClick={() => setEligiendo(true)} className={`${btn} bg-[#ffb72b]`}>Sí</button>
                <button type="button" disabled={ocupado} onClick={() => void hacer("resultado", "Gracias. Lo dejamos en proceso.", "en_proceso")} className={`${btn} border border-[#e3e6f3] hover:border-[#2f6bff]`}>Está en proceso</button>
                <button type="button" disabled={ocupado} onClick={() => void hacer("resultado", "Gracias por avisar. Vamos a buscarte otra opción.", "no")} className={`${btn} border border-[#e3e6f3] hover:border-[#2f6bff]`}>No</button>
              </div>
            )}
          </>
        )}
        <Link to="/" className="mt-10 inline-block text-sm font-bold text-[#2f6bff]">Ir a Enlace Laboral</Link>
      </main>
      <Footer />
    </div>
  );
}
