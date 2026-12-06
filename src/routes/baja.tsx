import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { supabase } from "@/integrations/supabase/client";
import { FormConseguiEmpleo } from "@/components/site/ConseguiEmpleo";
import { MOTIVOS_BAJA, guardarMotivoBaja, type MotivoBaja } from "@/lib/contrataciones";

export const Route = createFileRoute("/baja")({
  validateSearch: (s: Record<string, unknown>): { t?: string } => ({ t: typeof s["t"] === "string" ? (s["t"] as string) : undefined }),
  head: () => ({ meta: [{ title: "Dejar de recibir alertas | Enlace Laboral" }, { name: "robots", content: "noindex" }] }),
  component: Baja,
});

function Baja() {
  const { t } = Route.useSearch();
  const [estado, setEstado] = useState<"cargando" | "ok" | "no">("cargando");
  const [motivo, setMotivo] = useState<MotivoBaja | null>(null);
  const elegir = (m: MotivoBaja) => { setMotivo(m); if (t) void guardarMotivoBaja(t, m); };
  useEffect(() => {
    if (!t) return setEstado("no");
    void supabase.rpc("baja_alerta", { p_token: t }).then(({ data, error }) => setEstado(!error && data === "ok" ? "ok" : "no"));
  }, [t]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        {estado === "cargando" && <Loader2 className="mx-auto size-6 animate-spin text-primary" />}
        {estado === "ok" && (
          <>
            <h1 className="text-2xl font-extrabold">Listo, ya no recibirás esta alerta</h1>
            <p className="mt-3 text-muted-foreground">Si cambias de idea, puedes crear una nueva alerta cuando quieras.</p>
          </>
        )}
        {estado === "no" && (
          <>
            <h1 className="text-2xl font-extrabold">Esta alerta ya estaba desactivada</h1>
            <p className="mt-3 text-muted-foreground">No tienes que hacer nada más.</p>
          </>
        )}
        {estado !== "cargando" && t && !motivo && (
          <section className="mt-8 rounded-2xl border border-border bg-surface p-5 text-left">
            <h2 className="font-extrabold">¿Nos cuentas por qué? <span className="font-normal text-muted-foreground">(un toque, opcional)</span></h2>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {MOTIVOS_BAJA.map((m) => (
                <button key={m.v} type="button" onClick={() => elegir(m.v)} className={`rounded-xl border px-4 py-3 text-left text-sm font-bold ${m.v === "empleo" ? "border-success/40 bg-success/[0.07] text-success" : "border-border bg-background"}`}>{m.t}</button>
              ))}
            </div>
          </section>
        )}
        {motivo === "empleo" && (
          <section className="mt-8 rounded-2xl border border-border bg-surface p-5 text-left">
            <h2 className="text-lg font-extrabold">¡Qué buena noticia!</h2>
            <p className="mb-4 mt-1 text-sm text-muted-foreground">Cuéntanos dónde, así sabemos qué empresas sí contratan.</p>
            <FormConseguiEmpleo momento="baja_alerta" compacto />
          </section>
        )}
        {motivo && motivo !== "empleo" && <p className="mt-8 rounded-2xl bg-secondary p-4 text-sm font-semibold">Gracias por decirnos. Lo tomamos en cuenta para mejorar.</p>}
        {motivo !== "empleo" && <Link to="/vacantes" className="mt-8 inline-block rounded-xl bg-primary px-6 py-3 font-bold text-primary-foreground">Ver empleos</Link>}
      </main>
      <Footer />
    </div>
  );
}
