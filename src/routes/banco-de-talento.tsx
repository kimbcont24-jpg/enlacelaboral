import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Building2, Check, Eye, Handshake, Loader2, MapPin, Pause, Play, RefreshCw, ShieldCheck, Sparkles, ThumbsUp, Trash2, TrendingUp, Users, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { FormBanco, VacantesParaTi } from "@/components/site/FormBanco";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { miFicha, misOportunidades, responderOportunidad, resumenBanco, salirBanco, type MiFicha, type Oportunidad, type ResumenBanco } from "@/lib/banco";
import { useVacantes } from "@/lib/vacantes";
import { seguirBuscando, vigente } from "@/lib/talento-listo";

export const Route = createFileRoute("/banco-de-talento")({
  validateSearch: (s: Record<string, unknown>): { t?: string; o?: string } => ({
    t: typeof s["t"] === "string" ? (s["t"] as string) : undefined,
    o: typeof s["o"] === "string" ? (s["o"] as string).slice(0, 40) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Banco de Talento: que las empresas te busquen a ti | Enlace Laboral" },
      { name: "description", content: "Inscríbete gratis en 1 minuto. Las empresas verificadas de República Dominicana buscan en el Banco de Talento de Enlace Laboral y piden los perfiles que encajan. Tú decides: tu contacto solo se comparte si dices que sí." },
      { property: "og:title", content: "Banco de Talento de Enlace Laboral" },
      { property: "og:description", content: "Gratis. Las empresas verificadas te encuentran y tú decides. Inscríbete en 1 minuto." },
    ],
    links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/banco-de-talento" }],
  }),
  component: Pagina,
});

const BENEFICIOS = [
  { icono: Handshake, t: "Las empresas llegan a ti", d: "Las empresas verificadas buscan en el banco y piden los perfiles que encajan con su vacante. No tienes que estar pendiente de cada anuncio." },
  { icono: ShieldCheck, t: "Doble sí: nada sin tu permiso", d: "La empresa ve tu experiencia, no tu teléfono ni tu correo. Te mostramos la oportunidad y solo si dices que sí le llega tu contacto." },
  { icono: BadgeCheck, t: "Solo empresas verificadas", d: "Revisamos el RNC de cada empresa. Nada de ofertas dudosas ni cobros: nunca pagues por un empleo." },
];

const PASOS = [
  { t: "Te inscribes", d: "1 minuto, con o sin cuenta. Gratis siempre." },
  { t: "Una empresa te pide", d: "Ve tu perfil sin contacto y te solicita para su vacante." },
  { t: "Tú decides", d: "Ves empresa, puesto y salario. Dices sí o no con un toque." },
  { t: "Te contactan", d: "Si dijiste que sí, tu perfil llega directo a la empresa." },
];

function Pagina() {
  const { t, o } = Route.useSearch();
  const [ficha, setFicha] = useState<MiFicha | null | undefined>(undefined);
  const [resumen, setResumen] = useState<ResumenBanco | null>(null);
  const { jobs } = useVacantes();

  useEffect(() => { void miFicha(t).then(setFicha); void resumenBanco().then(setResumen); }, [t]);

  // Demanda real de hoy: áreas con más vacantes publicadas ahora mismo.
  const demanda = useMemo(() => {
    const m = new Map<string, number>();
    jobs.forEach((j) => j.area && m.set(j.area, (m.get(j.area) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [jobs]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <header className="hero-dark px-4 pb-12 pt-10 sm:px-6 md:pt-14">
        <div className="relative mx-auto max-w-5xl">
          <p className="text-sm font-bold text-[#ffd84d]">Gratis · 1 minuto · Tú decides</p>
          <h1 className="mt-1 max-w-3xl text-balance font-display text-[2.1rem] font-extrabold leading-[1.05] tracking-tight md:text-[3.2rem]">Que las empresas te busquen a ti</h1>
          <p className="mt-3 max-w-2xl text-lg text-white/85">El Banco de Talento de Enlace Laboral conecta tu perfil con empresas verificadas que están contratando. Ellas te encuentran, tú decides.</p>
          <div className="mt-6 grid max-w-3xl grid-cols-3 gap-2 sm:gap-3">
            <Dato valor={jobs.length ? jobs.length.toLocaleString("es-DO") : "…"} t="vacantes abiertas hoy" />
            <Dato valor={resumen && resumen.total >= 25 ? resumen.total.toLocaleString("es-DO") : "Nuevo"} t={resumen && resumen.total >= 25 ? "personas en el banco" : "sé de los primeros"} />
            <Dato valor="RD$0" t="para ti, siempre" />
          </div>
        </div>
      </header>

      <main className="px-4 pb-20 pt-8 sm:px-6">
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1fr_1.15fr]">
          <section className="order-2 space-y-6 lg:order-1">
            {demanda.length > 0 && (
              <div className="rounded-2xl border border-border bg-surface p-5">
                <p className="flex items-center gap-2 font-extrabold"><TrendingUp className="size-5 text-[#1557c4]" /> Lo que más buscan las empresas hoy</p>
                <ul className="mt-3 space-y-2">
                  {demanda.map(([a, n]) => (
                    <li key={a}>
                      <div className="flex justify-between text-sm"><span className="font-semibold">{a}</span><span className="tabular-nums text-muted-foreground">{n} vacantes</span></div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-[#1d6ff2]" style={{ width: `${(n / demanda[0][1]) * 100}%` }} /></div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl border border-border bg-surface p-5">
              <p className="font-extrabold">Así funciona el doble sí</p>
              <ol className="mt-4 grid gap-3 sm:grid-cols-2">
                {PASOS.map((p, i) => (
                  <li key={p.t} className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#ffd84d] text-sm font-extrabold text-[#071A33]">{i + 1}</span><span><b className="block text-sm">{p.t}</b><span className="text-sm text-muted-foreground">{p.d}</span></span></li>
                ))}
              </ol>
            </div>

            <div className="grid gap-3">
              {BENEFICIOS.map((b) => (
                <div key={b.t} className="flex gap-3 rounded-2xl border border-border bg-surface p-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#1d6ff2]/10 text-[#1557c4]"><b.icono className="size-5" /></span>
                  <div><p className="font-extrabold">{b.t}</p><p className="text-sm text-muted-foreground">{b.d}</p></div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted-foreground">
              <p className="font-extrabold text-foreground">Lo que nunca hacemos</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>Cobrarte por recomendarte o por conseguirte empleo.</li>
                <li>Darle tu teléfono o tu correo a una empresa sin tu sí.</li>
                <li>Pedirte cédula, foto, edad, estado civil o religión.</li>
              </ul>
            </div>
            <a href="/talento-listo?o=banco" className="lift block rounded-2xl bg-[#071A33] p-5 text-white">
              <p className="text-xs font-bold uppercase tracking-widest text-[#ffd84d]">¿Eres empresa?</p>
              <p className="mt-1 font-extrabold">Pide candidatos listos en 72 horas</p>
              <p className="mt-1 text-sm text-white/75">Te enviamos de 3 a 5 personas de este banco que ya dijeron que sí a tu oportunidad. La primera terna es gratis. →</p>
            </a>
          </section>

          <section className="order-1 lg:order-2">
            <div className="rounded-3xl border border-border bg-surface p-5 shadow-sm sm:p-7 lg:sticky lg:top-24">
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

function Dato({ valor, t }: { valor: string; t: string }) {
  return (
    <div className="rounded-2xl bg-white/10 p-3 backdrop-blur sm:p-4">
      <p className="font-display text-xl font-extrabold tabular-nums sm:text-3xl">{valor}</p>
      <p className="text-xs text-white/75 sm:text-sm">{t}</p>
    </div>
  );
}

const pesos = (n: number) => `RD$${n.toLocaleString("es-DO")}`;

function MiInscripcion({ ficha, onCambio }: { ficha: MiFicha; onCambio: (f: MiFicha | null) => void }) {
  const [ocupado, setOcupado] = useState("");
  const [ops, setOps] = useState<Oportunidad[] | null>(null);
  const cargar = () => void misOportunidades(ficha.token).then(setOps);
  useEffect(cargar, [ficha.token]); // eslint-disable-line react-hooks/exhaustive-deps

  const accion = async (a: "ocultar" | "activar" | "borrar") => {
    if (a === "borrar" && !window.confirm("¿Borrar tu inscripción? Se eliminan todos tus datos del Banco de Talento. No se puede deshacer.")) return;
    setOcupado(a);
    const ok = await salirBanco(ficha.token, a);
    setOcupado("");
    if (!ok) return void toast.error("No se pudo. Intenta otra vez.");
    if (a === "borrar") { toast.success("Listo. Borramos tus datos del Banco de Talento."); return onCambio(null); }
    onCambio({ ...ficha, estado: a === "ocultar" ? "oculto" : "activo" });
    toast.success(a === "ocultar" ? "Pausamos tu inscripción. Ninguna empresa te verá hasta que la actives." : "¡Activa otra vez! Las empresas pueden encontrarte.");
  };

  const responder = async (o: Oportunidad, si: boolean) => {
    setOcupado(o.id);
    const r = await responderOportunidad(ficha.token, o.id, si);
    setOcupado("");
    if (r === "aceptada") toast.success(`¡Listo! ${o.empresa} ya tiene tu perfil y tu contacto. Mucho éxito.`);
    else if (r === "rechazada") toast.success("Entendido. No compartimos nada con esa empresa.");
    else if (r === "vencida") toast.error("Esa vacante ya se cerró. Seguiremos tomándote en cuenta.");
    else toast.error("No se pudo responder. Intenta otra vez.");
    cargar();
  };

  const activo = ficha.estado === "activo";
  const pendientes = ops?.filter((o) => o.estado === "pendiente") ?? [];
  const pasadas = ops?.filter((o) => o.estado !== "pendiente") ?? [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-[#1557c4]">Tu lugar en el Banco de Talento</p>
        <h2 className="mt-1 text-2xl font-extrabold">{ficha.nombre.split(" ")[0]}, {activo ? "las empresas pueden encontrarte" : "tu inscripción está en pausa"}</h2>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground"><span className="font-semibold text-foreground">{ficha.puesto}</span> · {ficha.area} · <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" />{ficha.provincia}</span></p>
      </div>

      {activo && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-secondary/60 p-3"><p className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><Eye className="size-3.5" /> Te consideramos</p><p className="mt-1 text-2xl font-extrabold">{ficha.considerado ?? 0} <span className="text-sm font-semibold text-muted-foreground">{(ficha.considerado ?? 0) === 1 ? "vez" : "veces"}</span></p></div>
          <div className="rounded-2xl bg-secondary/60 p-3"><p className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"><ThumbsUp className="size-3.5" /> Dijiste que sí</p><p className="mt-1 text-2xl font-extrabold">{ficha.interesado ?? 0}</p></div>
        </div>
      )}
      {activo && ficha.ultimo_si && !vigente(ficha.ultimo_si) && (
        <div className="rounded-2xl border border-[#ffd84d] bg-[#fff8db] p-4 text-sm text-[#5c4300]">
          <p className="font-bold">¿Sigues buscando? Confírmalo para que te sigamos recomendando.</p>
          <button type="button" disabled={!!ocupado} onClick={async () => { setOcupado("sigo"); const r = await seguirBuscando(ficha.token, "sigo"); setOcupado(""); if (r === "error" || r === "no_existe") return void toast.error("No se pudo. Intenta otra vez."); onCambio({ ...ficha, ultimo_si: new Date().toISOString() }); toast.success("¡Listo! Te seguimos tomando en cuenta."); }} className="btn-aplicar mt-3 inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm">{ocupado === "sigo" ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} Sí, sigo buscando</button>
        </div>
      )}

      {ops === null ? <Loader2 className="size-5 animate-spin text-primary" /> : pendientes.length > 0 ? (
        <div className="space-y-3">
          {pendientes.map((o) => (
            <div key={o.id} className="overflow-hidden rounded-2xl border-2 border-[#1d6ff2]">
              <p className="flex items-center gap-2 bg-[#1d6ff2] px-4 py-2 text-sm font-bold text-white"><Sparkles className="size-4" /> Una empresa quiere tu perfil</p>
              <div className="p-4">
                <p className="text-lg font-extrabold leading-tight">{o.titulo}</p>
                <p className="inline-flex items-center gap-1 text-sm font-semibold"><Building2 className="size-4 text-[#1557c4]" />{o.empresa}{o.verificada && <BadgeCheck className="size-4 text-success" aria-label="Empresa verificada" />}</p>
                <p className="text-sm text-muted-foreground">{o.provincia}{o.modalidad ? ` · ${o.modalidad}` : ""}{o.salario_min ? ` · ${pesos(o.salario_min)}${o.salario_max ? ` – ${pesos(o.salario_max)}` : ""}` : ""}</p>
                {o.mensaje && <p className="mt-2 rounded-xl bg-secondary/70 p-3 text-sm">«{o.mensaje}»</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" disabled={!!ocupado} onClick={() => void responder(o, true)} className="btn-aplicar inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm">{ocupado === o.id ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} Sí, me interesa</button>
                  <a href={`/vacantes/${o.vacante_id}`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold hover:border-primary">Ver la vacante</a>
                  <button type="button" disabled={!!ocupado} onClick={() => void responder(o, false)} className="inline-flex h-11 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:text-foreground"><X className="size-4" /> No, gracias</button>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">Si dices que sí, le enviamos tu perfil con tu WhatsApp o correo. Nunca pagues por un empleo.</p>
              </div>
            </div>
          ))}
        </div>
      ) : activo ? (
        <p className="flex items-start gap-2 rounded-2xl bg-success/10 p-4 text-sm"><Users className="mt-0.5 size-4 shrink-0 text-success" /> Tu perfil está activo. Cuando una empresa verificada te pida, la oportunidad aparece aquí. Guarda tu enlace privado o vuelve desde este mismo teléfono.</p>
      ) : null}

      {pasadas.length > 0 && (
        <ul className="space-y-1 text-sm">
          {pasadas.slice(0, 5).map((o) => <li key={o.id} className="flex justify-between gap-2"><span className="truncate">{o.titulo} · {o.empresa}</span><span className={o.estado === "aceptada" ? "font-semibold text-success" : "text-muted-foreground"}>{o.estado === "aceptada" ? "Dijiste que sí" : o.estado === "rechazada" ? "No te interesó" : "Cerró"}</span></li>)}
        </ul>
      )}

      <VacantesParaTi ficha={ficha} />

      <div className="flex flex-wrap gap-2 border-t border-border pt-4">
        {activo
          ? <button type="button" disabled={!!ocupado} onClick={() => void accion("ocultar")} className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold hover:border-primary">{ocupado === "ocultar" ? <Loader2 className="size-4 animate-spin" /> : <Pause className="size-4" />} Pausar</button>
          : <button type="button" disabled={!!ocupado} onClick={() => void accion("activar")} className="btn-aplicar inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm">{ocupado === "activar" ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />} Activar otra vez</button>}
        <button type="button" disabled={!!ocupado} onClick={() => void accion("borrar")} className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:text-destructive">{ocupado === "borrar" ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />} Borrar mis datos</button>
        <a href="/insignias" className="inline-flex h-10 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-[#1557c4]">Destaca con una insignia <ArrowRight className="size-4" /></a>
      </div>
    </div>
  );
}
