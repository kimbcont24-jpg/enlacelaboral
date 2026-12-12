import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, Banknote, Briefcase, CalendarClock, CheckCircle2, Clock3, Hand, Loader2, Lock, MapPin, MonitorSmartphone, PartyPopper } from "lucide-react";
import { useEffect, useState } from "react";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { responderOportunidad, verOportunidad, type Oportunidad } from "@/lib/talento-listo";

export const Route = createFileRoute("/oportunidad/$token")({
  head: () => ({ meta: [{ title: "Tienes una oportunidad | Enlace Laboral" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Pagina,
});

/**
 * La persona del Banco de Talento responde con un toque si le interesa una oportunidad concreta (doble sí).
 * Psicología: control (decide ella), claridad (ve puesto, lugar y salario antes de decidir) y cero culpa al decir «ahora no».
 */
function Pagina() {
  const { token } = Route.useParams();
  const [o, setO] = useState<Oportunidad | null | undefined>(undefined);
  const [enviando, setEnviando] = useState<"" | "si" | "no">("");
  const [resultado, setResultado] = useState<"" | "si" | "no" | "cerrada" | "error">("");

  useEffect(() => { void verOportunidad(token).then((x) => { setO(x); if (x && (x.estado === "si" || x.estado === "no")) setResultado(x.estado); }); }, [token]);

  const responder = async (si: boolean) => {
    setEnviando(si ? "si" : "no");
    const r = await responderOportunidad(token, si);
    setEnviando("");
    setResultado(r === "si" || r === "no" || r === "cerrada" ? r : "error");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        {o === undefined && <Loader2 className="mx-auto mt-20 size-8 animate-spin text-primary" aria-label="Cargando" />}
        {o === null && <div className="py-20 text-center"><h1 className="text-2xl font-extrabold">Este enlace no es válido</h1><p className="mt-2 text-muted-foreground">Puede que esté incompleto. Si tienes dudas, escríbenos a info@enlacelaboralrd.com.</p></div>}

        {o && !resultado && (
          <>
            <p className="text-center text-sm font-bold text-[#1557c4]">Banco de Talento · Enlace Laboral</p>
            <h1 className="mt-2 text-center font-display text-3xl font-extrabold leading-tight tracking-tight">{o.nombre}, una empresa busca un perfil como el tuyo</h1>
            <p className="mt-3 text-center text-muted-foreground">Mira la oportunidad y dinos si te interesa. Si dices que sí, le enviamos tu perfil y tu contacto. Si no, no compartimos nada.</p>

            <section className="tl-ficha mt-7 overflow-hidden rounded-3xl border border-border bg-surface shadow-sm">
              <div className="bg-gradient-to-br from-[#0a2f5c] to-[#1d6ff2] p-5 text-white">
                <p className="text-xs font-bold uppercase tracking-widest text-[#8EC1FF]">{o.empresa ?? "Empresa confidencial"}</p>
                <h2 className="mt-1 text-2xl font-extrabold">{o.puesto}</h2>
                {o.verificada && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold"><BadgeCheck className="size-3.5" /> Empresa verificada</p>}
              </div>
              <dl className="grid gap-4 p-5 sm:grid-cols-2">
                <Dato I={MapPin} k="Dónde" v={o.provincia} />
                <Dato I={Briefcase} k="Área" v={`${o.area}${o.nivel ? ` · ${o.nivel}` : ""}`} />
                {o.salario && <Dato I={Banknote} k="Salario" v={o.salario} />}
                {o.modalidad && <Dato I={MonitorSmartphone} k="Modalidad" v={o.modalidad} />}
                {o.horario && <Dato I={CalendarClock} k="Horario" v={o.horario} />}
              </dl>
              {o.requisitos && <div className="border-t border-border p-5 text-sm"><p className="font-extrabold">Lo que piden</p><p className="mt-1 whitespace-pre-line text-muted-foreground">{o.requisitos}</p></div>}
            </section>

            {o.terna_estado === "cerrada" || o.terna_estado === "descartada" ? (
              <p className="mt-6 rounded-2xl bg-secondary p-4 text-center text-sm">Esta oportunidad ya se cerró. ¡Gracias! Seguimos pendientes de ti para la próxima.</p>
            ) : (
              <div className="mt-6 grid gap-3">
                <button type="button" disabled={!!enviando} onClick={() => void responder(true)} className="btn-aplicar inline-flex h-14 items-center justify-center gap-2 rounded-2xl text-lg">{enviando === "si" ? <Loader2 className="size-5 animate-spin" /> : <CheckCircle2 className="size-5" />} Sí, me interesa</button>
                <button type="button" disabled={!!enviando} onClick={() => void responder(false)} className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-border font-semibold hover:border-primary">{enviando === "no" ? <Loader2 className="size-4 animate-spin" /> : <Hand className="size-4" />} Ahora no</button>
              </div>
            )}
            <p className="mt-5 flex items-start justify-center gap-2 text-center text-xs text-muted-foreground"><Lock className="mt-0.5 size-3.5 shrink-0" /> Enlace Laboral nunca te cobra por recomendarte ni por conseguir empleo. Si alguien te pide dinero, es estafa.</p>
          </>
        )}

        {resultado === "si" && (
          <div className="py-10 text-center">
            <span className="tl-si mx-auto grid size-20 place-items-center rounded-full bg-[#dcfce7] text-[#166534]"><PartyPopper className="size-10" /></span>
            <h1 className="mt-5 text-3xl font-extrabold">¡Listo! Ya estás en la selección</h1>
            <p className="mx-auto mt-3 max-w-md text-muted-foreground">Alguien de nuestro equipo de reclutadores puede escribirte o llamarte para confirmar cuándo puedes empezar y cuánto aspiras a ganar. Después le presentamos tu perfil a la empresa y, si te escogen, te contactan directamente. Mantén tu WhatsApp a mano y responde rápido: eso causa muy buena impresión.</p>
            <div className="mx-auto mt-7 max-w-md rounded-3xl border border-border bg-surface p-5 text-left">
              <p className="font-extrabold">Mientras tanto, prepárate</p>
              <ul className="mt-3 space-y-2 text-sm">
                <li className="flex gap-2"><Clock3 className="mt-0.5 size-4 shrink-0 text-primary" /> Practica las preguntas más comunes en 10 minutos.</li>
                <li className="flex gap-2"><Briefcase className="mt-0.5 size-4 shrink-0 text-primary" /> Ten tu CV listo en PDF por si te lo piden.</li>
              </ul>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to="/entrevista" className="btn-aplicar inline-flex h-10 items-center rounded-xl px-4 text-sm">Practicar la entrevista</Link>
                <Link to="/cv" className="inline-flex h-10 items-center rounded-xl border border-border px-4 text-sm font-semibold hover:border-primary">Preparar mi CV</Link>
              </div>
            </div>
          </div>
        )}
        {resultado === "no" && (
          <div className="py-16 text-center">
            <CheckCircle2 className="mx-auto size-12 text-success" />
            <h1 className="mt-4 text-2xl font-extrabold">Anotado. No compartimos nada.</h1>
            <p className="mx-auto mt-2 max-w-md text-muted-foreground">Sigues en el Banco de Talento y te tomaremos en cuenta para la próxima oportunidad que encaje contigo.</p>
            <Link to="/vacantes" className="mt-6 inline-flex h-11 items-center rounded-xl border border-border px-5 font-semibold hover:border-primary">Ver vacantes de hoy</Link>
          </div>
        )}
        {resultado === "cerrada" && <p className="py-16 text-center text-muted-foreground">Esta oportunidad ya se cerró. ¡Gracias por responder!</p>}
        {resultado === "error" && <p className="py-16 text-center text-muted-foreground">No pudimos guardar tu respuesta. Intenta otra vez en un momento.</p>}
      </main>
      <Footer />
    </div>
  );
}

function Dato({ I, k, v }: { I: typeof MapPin; k: string; v: string }) {
  return (
    <div className="flex gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#1d6ff2]/10 text-[#1557c4]"><I className="size-5" /></span><div><dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{k}</dt><dd className="font-semibold">{v}</dd></div></div>
  );
}
