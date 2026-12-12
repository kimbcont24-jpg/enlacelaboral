import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2, Pause, PartyPopper, Search } from "lucide-react";
import { useState } from "react";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { seguirBuscando } from "@/lib/talento-listo";

export const Route = createFileRoute("/sigues/$token")({
  head: () => ({ meta: [{ title: "¿Sigues buscando empleo? | Enlace Laboral" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Sigues,
});

/** «¿Sigues buscando?» cada 30 días: un toque mantiene vivo el Banco de Talento (lo que se le promete a las empresas). */
function Sigues() {
  const { token } = Route.useParams();
  const [estado, setEstado] = useState<"" | "enviando" | "sigo" | "consegui" | "pausa" | "error">("");
  const [nombre, setNombre] = useState("");

  const responder = async (a: "sigo" | "consegui" | "pausa") => {
    setEstado("enviando");
    const r = await seguirBuscando(token, a);
    if (r === "error" || r === "no_existe" || r === "accion") return setEstado("error");
    setNombre(r === "ok" ? "" : r);
    setEstado(a);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="mx-auto max-w-lg px-6 py-16 text-center">
        {estado === "" && (
          <>
            <p className="text-sm font-bold text-[#1557c4]">Banco de Talento · Enlace Laboral</p>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">¿Sigues buscando empleo?</h1>
            <p className="mt-3 text-muted-foreground">Solo recomendamos a las empresas a personas que confirmaron hace poco. Un toque y quedas al día por 30 días más.</p>
            <div className="mt-8 grid gap-3">
              <button type="button" onClick={() => void responder("sigo")} className="btn-aplicar inline-flex h-14 items-center justify-center gap-2 rounded-2xl text-lg"><Search className="size-5" /> Sí, sigo buscando</button>
              <button type="button" onClick={() => void responder("consegui")} className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-border font-semibold hover:border-success"><PartyPopper className="size-4" /> Ya conseguí empleo</button>
              <button type="button" onClick={() => void responder("pausa")} className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-muted-foreground hover:text-foreground"><Pause className="size-4" /> Pausar por ahora</button>
            </div>
          </>
        )}
        {estado === "enviando" && <Loader2 className="mx-auto size-8 animate-spin text-primary" aria-label="Guardando" />}
        {estado === "sigo" && (<><span className="tl-si mx-auto grid size-16 place-items-center rounded-full bg-[#dcfce7] text-[#166534]"><CheckCircle2 className="size-9" /></span><h1 className="mt-4 text-2xl font-extrabold">¡Perfecto{nombre ? `, ${nombre}` : ""}! Seguimos pendientes de ti</h1><p className="mt-2 text-muted-foreground">Cuando una empresa busque un perfil como el tuyo, te escribimos para preguntarte si te interesa.</p><Link to="/vacantes" className="btn-aplicar mt-6 inline-flex h-11 items-center rounded-xl px-5">Ver vacantes de hoy</Link></>)}
        {estado === "consegui" && (<><span className="tl-si mx-auto grid size-16 place-items-center rounded-full bg-[#fff3c4] text-[#7a5a00]"><PartyPopper className="size-9" /></span><h1 className="mt-4 text-2xl font-extrabold">¡Felicidades{nombre ? `, ${nombre}` : ""}!</h1><p className="mt-2 text-muted-foreground">Nos alegra muchísimo. Te sacamos de las recomendaciones para no molestarte. ¿Nos cuentas cómo lo lograste? Tu historia inspira a otras personas.</p><Link to="/consegui-empleo" className="btn-aplicar mt-6 inline-flex h-11 items-center rounded-xl px-5">Contar mi historia</Link></>)}
        {estado === "pausa" && (<><CheckCircle2 className="mx-auto size-12 text-success" /><h1 className="mt-4 text-2xl font-extrabold">Pausado</h1><p className="mt-2 text-muted-foreground">No te recomendaremos hasta que vuelvas a activarte desde tu enlace del Banco de Talento.</p></>)}
        {estado === "error" && (<><h1 className="text-2xl font-extrabold">Este enlace no es válido</h1><p className="mt-2 text-muted-foreground">Puede que tu inscripción se haya borrado. Puedes <Link to="/banco-de-talento" className="font-bold text-primary">inscribirte otra vez</Link>.</p></>)}
      </main>
      <Footer />
    </div>
  );
}
