import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, Handshake, Loader2, Pause, Play, ShieldCheck, Trash2, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { FormBanco } from "@/components/site/FormBanco";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { miFicha, salirBanco, totalBanco, type MiFicha } from "@/lib/banco";

export const Route = createFileRoute("/banco-de-talento")({
  validateSearch: (s: Record<string, unknown>): { t?: string; o?: string } => ({
    t: typeof s["t"] === "string" ? (s["t"] as string) : undefined,
    o: typeof s["o"] === "string" ? (s["o"] as string).slice(0, 40) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Banco de Talento: deja que las empresas te encuentren | Enlace Laboral" },
      { name: "description", content: "Inscríbete gratis en 1 minuto. Enlace Laboral recomienda tu perfil a empresas verificadas de República Dominicana. Tu teléfono y tu correo no se muestran: tú decides a qué oportunidad dices que sí." },
      { property: "og:title", content: "Banco de Talento de Enlace Laboral" },
      { property: "og:description", content: "Gratis. Te recomendamos a empresas verificadas y tú decides. Inscríbete en 1 minuto." },
    ],
    links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/banco-de-talento" }],
  }),
  component: Pagina,
});

const BENEFICIOS = [
  { icono: Handshake, t: "Te recomendamos nosotros", d: "Cuando una empresa verificada busca un perfil como el tuyo, te tomamos en cuenta sin que tengas que estar pendiente de cada vacante." },
  { icono: ShieldCheck, t: "Tu contacto, protegido", d: "Las empresas ven tu experiencia, no tu teléfono ni tu correo. Solo los compartimos cuando tú dices que sí a una oportunidad." },
  { icono: BadgeCheck, t: "Solo empresas verificadas", d: "Revisamos el RNC de cada empresa. Nada de ofertas dudosas ni cobros: nunca pagues por un empleo." },
];

const PASOS = [
  "Te inscribes en 1 minuto, con o sin cuenta.",
  "Una empresa verificada busca un perfil como el tuyo.",
  "Te escribimos con la oportunidad: puesto, empresa y salario cuando lo hay.",
  "Si te interesa, dices que sí y le pasamos tu perfil completo. Si no, nada pasa.",
];

function Pagina() {
  const { t, o } = Route.useSearch();
  const [ficha, setFicha] = useState<MiFicha | null | undefined>(undefined);
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => { void miFicha(t).then(setFicha); void totalBanco().then(setTotal); }, [t]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <header className="hero-dark px-4 pb-10 pt-10 sm:px-6 md:pt-14">
        <div className="relative mx-auto max-w-3xl">
          <p className="text-sm font-bold text-[#ffd84d]">Gratis · 1 minuto · Tú decides</p>
          <h1 className="mt-1 font-display text-[2rem] font-extrabold leading-tight tracking-tight md:text-[2.8rem]">Deja que las empresas te encuentren</h1>
          <p className="mt-3 max-w-2xl text-white/85">Entra al Banco de Talento de Enlace Laboral. Recomendamos tu perfil a empresas verificadas que están contratando, y tú decides a qué oportunidad le dices que sí.</p>
          {total !== null && total >= 25 && (
            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold"><Users className="size-4" /> {total.toLocaleString("es-DO")} personas ya forman parte</p>
          )}
        </div>
      </header>

      <main className="px-4 pb-20 pt-8 sm:px-6">
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1fr_1.1fr]">
          <section className="order-2 space-y-6 lg:order-1">
            <div className="grid gap-3">
              {BENEFICIOS.map((b) => (
                <div key={b.t} className="flex gap-3 rounded-2xl border border-border bg-surface p-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#1d6ff2]/10 text-[#1557c4]"><b.icono className="size-5" /></span>
                  <div><p className="font-extrabold">{b.t}</p><p className="text-sm text-muted-foreground">{b.d}</p></div>
                </div>
              ))}
            </div>
            <div className="rounded-2xl border border-border bg-surface p-5">
              <p className="font-extrabold">Así funciona</p>
              <ol className="mt-3 space-y-2">
                {PASOS.map((p, i) => (
                  <li key={p} className="flex gap-3 text-sm"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#ffd84d] text-xs font-extrabold text-[#071A33]">{i + 1}</span>{p}</li>
                ))}
              </ol>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted-foreground">
              <p className="font-extrabold text-foreground">Lo que nunca hacemos</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Cobrarte por recomendarte o por conseguirte empleo.</li>
                <li>Darle tu teléfono o tu correo a una empresa sin tu permiso.</li>
                <li>Pedirte cédula, foto, edad, estado civil o religión.</li>
              </ul>
            </div>
          </section>

          <section className="order-1 lg:order-2">
            <div className="rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-7">
              {ficha === undefined ? <Loader2 className="mx-auto size-6 animate-spin text-primary" />
                : ficha ? <MiInscripcion ficha={ficha} onCambio={setFicha} />
                : <FormBanco origen={o ?? "pagina"} />}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function MiInscripcion({ ficha, onCambio }: { ficha: MiFicha; onCambio: (f: MiFicha | null) => void }) {
  const [ocupado, setOcupado] = useState("");
  const accion = async (a: "ocultar" | "activar" | "borrar") => {
    if (a === "borrar" && !window.confirm("¿Borrar tu inscripción? Se eliminan todos tus datos del Banco de Talento. No se puede deshacer.")) return;
    setOcupado(a);
    const ok = await salirBanco(ficha.token, a);
    setOcupado("");
    if (!ok) return void toast.error("No se pudo. Intenta otra vez.");
    if (a === "borrar") { toast.success("Listo. Borramos tus datos del Banco de Talento."); return onCambio(null); }
    onCambio({ ...ficha, estado: a === "ocultar" ? "oculto" : "activo" });
    toast.success(a === "ocultar" ? "Pausamos tu inscripción. No te recomendaremos hasta que la actives." : "¡Activa otra vez! Te tomamos en cuenta de nuevo.");
  };
  const activo = ficha.estado === "activo";
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-[#1557c4]">Tu inscripción</p>
      <h2 className="mt-1 text-2xl font-extrabold">{ficha.nombre.split(" ")[0]}, {activo ? "estás en el Banco de Talento" : "tu inscripción está en pausa"}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{ficha.puesto} · {ficha.area} · {ficha.provincia}. Desde el {new Date(ficha.creado).toLocaleDateString("es-DO", { day: "numeric", month: "long", year: "numeric" })}.</p>
      <p className="mt-3 text-sm">{activo ? "Cuando una empresa verificada busque un perfil como el tuyo, te escribimos para preguntarte si te interesa." : "Mientras esté en pausa no te recomendamos a ninguna empresa."}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {activo
          ? <button type="button" disabled={!!ocupado} onClick={() => void accion("ocultar")} className="inline-flex h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold hover:border-primary">{ocupado === "ocultar" ? <Loader2 className="size-4 animate-spin" /> : <Pause className="size-4" />} Pausar</button>
          : <button type="button" disabled={!!ocupado} onClick={() => void accion("activar")} className="btn-aplicar inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm">{ocupado === "activar" ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} Activar otra vez</button>}
        <button type="button" disabled={!!ocupado} onClick={() => void accion("borrar")} className="inline-flex h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:text-destructive">{ocupado === "borrar" ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />} Borrar mis datos</button>
      </div>
      <p className="mt-5 text-xs text-muted-foreground">¿Cambió tu búsqueda? Borra tu inscripción y vuelve a hacerla con tus datos nuevos, o escríbenos a info@enlacelaboralrd.com.</p>
    </div>
  );
}
