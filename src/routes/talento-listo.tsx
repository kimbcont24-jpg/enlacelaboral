import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight, BadgeCheck, Check, CheckCircle2, ChevronDown, Clock3, Copy, FileCheck2, Handshake, Loader2, Lock,
  MessageCircle, RefreshCcw, ShieldCheck, Sparkles, UserCheck, Users, X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { NIVELES_INFO } from "@/lib/clasificacion";
import { areas, provincias } from "@/lib/data";
import {
  HORAS_PROMESA, PRECIO_OPERATIVA, TALENTO_LISTO_ACTIVO, PRECIO_PROFESIONAL, enlaceTerna, pedidoVacio, rd, solicitarTerna, type PedidoTerna,
} from "@/lib/talento-listo";

export const Route = createFileRoute("/talento-listo")({
  validateSearch: (s: Record<string, unknown>): { o?: string; puesto?: string; vista?: string } => ({
    vista: s["vista"] != null ? String(s["vista"]) : undefined,
    o: typeof s["o"] === "string" ? (s["o"] as string).slice(0, 40) : undefined,
    puesto: typeof s["puesto"] === "string" ? (s["puesto"] as string).slice(0, 120) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Talento Listo: candidatos que ya dijeron que sí, en 72 horas | Enlace Laboral" },
      { name: "description", content: "Dinos qué puesto necesitas y en 72 horas te enviamos de 3 a 5 candidatos de República Dominicana que ya aceptaron tu oportunidad, con su ficha y el porqué encajan. Tu primera terna es gratis." },
      { property: "og:title", content: "Talento Listo · Enlace Laboral" },
      { property: "og:description", content: "Candidatos que ya dijeron que sí, en 72 horas. La primera terna es gratis." },
    ],
    links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/talento-listo" }],
    ...(TALENTO_LISTO_ACTIVO ? {} : { meta: [{ title: "Talento Listo · Muy pronto | Enlace Laboral" }, { name: "robots", content: "noindex, nofollow" }] }),
  }),
  component: TalentoListo,
});

// Ejemplo ilustrativo (personas inventadas) para que la empresa vea lo que recibe.
const EJEMPLO = [
  { n: "Yarisa M.", p: "Recepcionista bilingüe", l: "La Altagracia", e: "3 a 5 años", d: "Inmediata", por: "Inglés fluido y experiencia en hotel todo incluido.", c: "from-[#1d6ff2] to-[#0a2f5c]" },
  { n: "Luis A.", p: "Recepcionista", l: "La Romana · se muda", e: "1 a 3 años", d: "En 15 días", por: "Manejo de Opera PMS y turnos rotativos.", c: "from-[#7c5cff] to-[#3b2a8f]" },
  { n: "Carolina P.", p: "Agente de servicio", l: "La Altagracia", e: "1 a 3 años", d: "Inmediata", por: "Atención al cliente en call center, inglés intermedio alto.", c: "from-[#14b8a6] to-[#0f5f57]" },
];

const PASOS = [
  { I: FileCheck2, t: "Nos dices qué necesitas", d: "Puesto, lugar, salario y lo que no puede faltar. Te toma 2 minutos." },
  { I: Users, t: "Buscamos en el Banco de Talento", d: "Personas que se inscribieron para que las recomendemos y que confirmaron hace poco que siguen buscando." },
  { I: MessageCircle, t: "Les preguntamos si les interesa", d: "Por WhatsApp, con tu oportunidad. Solo pasa a tu terna quien dice que sí." },
  { I: Handshake, t: "Recibes tu terna", d: `En ${HORAS_PROMESA} horas: de 3 a 5 fichas con contacto, disponibilidad y el porqué encajan.` },
];

const PREGUNTAS = [
  { q: "¿De dónde salen los candidatos?", a: "Del Banco de Talento de Enlace Laboral: personas que se inscribieron, con su permiso, para que las recomendemos a empresas verificadas. Cada 30 días les preguntamos si siguen buscando, así que no recibes gente que ya consiguió trabajo." },
  { q: "¿Por qué dicen que ya aceptaron?", a: "Antes de enviarte a alguien, le escribimos con tu oportunidad (puesto, lugar y salario si lo compartes). Solo entra a tu terna quien responde que le interesa. Por eso su contacto viene incluido." },
  { q: "¿Y si ninguno me sirve?", a: "Nos dices por qué y armamos otra terna sin costo, una vez. Si no tenemos el perfil, te lo decimos con honestidad en vez de enviarte personas que no encajan." },
  { q: "¿Puedo pedir la terna sin decir el nombre de la empresa?", a: "Sí. Marca «confidencial» y a los candidatos les decimos solo el sector, el lugar y las condiciones. Nosotros sí necesitamos saber quiénes son para verificarlos." },
  { q: "¿Qué pasa con los datos de los candidatos?", a: "Te los compartimos solo para este proceso de selección. No se pueden usar para otra cosa ni pasar a terceros (Ley 172-13 de protección de datos)." },
  { q: "¿Cuánto cuesta?", a: `La primera terna es gratis. Después: ${rd(PRECIO_OPERATIVA)} para puestos operativos, de servicio o de apoyo, y ${rd(PRECIO_PROFESIONAL)} para puestos técnicos o profesionales. Nunca le cobramos nada a los candidatos.` },
];

function TalentoListo() {
  const { o, puesto, vista } = Route.useSearch();
  if (!TALENTO_LISTO_ACTIVO && vista !== "1") return <MuyPronto />;
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      {/* ── Portada ─────────────────────────────────────────────────────────── */}
      <header className="hero-dark px-4 pb-16 pt-10 sm:px-6 md:pb-20 md:pt-16">
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div className="entra">
            <p className="inline-flex items-center gap-2 rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#071A33]"><Sparkles className="size-3.5" /> Nuevo · Talento Listo</p>
            <h1 className="mt-4 font-display text-[2.2rem] font-extrabold leading-[1.05] tracking-tight md:text-[3.4rem]">
              Candidatos que ya dijeron <span className="tl-subrayado">que sí</span>, en {HORAS_PROMESA} horas.
            </h1>
            <p className="mt-4 max-w-xl text-lg text-white/85">No publiques y te sientes a esperar. Dinos qué puesto necesitas y te enviamos de 3 a 5 personas que ya aceptaron tu oportunidad, con su ficha y el porqué encajan.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#pedir" className="btn-aplicar inline-flex h-12 items-center gap-2 rounded-2xl px-6 text-base">Pide tu terna gratis <ArrowRight className="size-4" /></a>
              <a href="#como" className="inline-flex h-12 items-center rounded-2xl border border-white/30 px-5 font-semibold text-white hover:bg-white/10">Cómo funciona</a>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/80">
              <li className="inline-flex items-center gap-1.5"><Check className="size-4 text-[#ffd84d]" /> Primera terna gratis</li>
              <li className="inline-flex items-center gap-1.5"><Check className="size-4 text-[#ffd84d]" /> Con su contacto incluido</li>
              <li className="inline-flex items-center gap-1.5"><Check className="size-4 text-[#ffd84d]" /> Garantía de reemplazo</li>
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md" aria-label="Ejemplo de terna">
            <div className="absolute -inset-6 rounded-[2.5rem] bg-[#1d6ff2]/25 blur-3xl" aria-hidden="true" />
            <div className="relative rounded-[1.75rem] border border-white/15 bg-white/[0.07] p-4 backdrop-blur-md">
              <div className="flex items-center justify-between px-1 pb-3">
                <p className="text-xs font-bold uppercase tracking-widest text-[#8EC1FF]">Tu terna · Recepcionista</p>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#22c55e]/15 px-2 py-0.5 text-[11px] font-bold text-[#86efac]"><Clock3 className="size-3" /> 41 h</span>
              </div>
              <div className="space-y-3">
                {EJEMPLO.map((c, i) => (
                  <div key={c.n} className="tl-ficha rounded-2xl bg-white p-3.5 text-[#0f172a] shadow-xl" style={{ animationDelay: `${0.25 + i * 0.35}s` }}>
                    <div className="flex items-start gap-3">
                      <span className={`grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${c.c} text-sm font-extrabold text-white`}>{c.n.split(" ").map((x) => x[0]).join("")}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate font-extrabold">{c.n}</p>
                          <span className="tl-si inline-flex shrink-0 items-center gap-1 rounded-full bg-[#dcfce7] px-2 py-0.5 text-[11px] font-extrabold text-[#166534]" style={{ animationDelay: `${0.7 + i * 0.35}s` }}><Check className="size-3" /> Dijo que sí</span>
                        </div>
                        <p className="text-xs text-[#5b6b82]">{c.p} · {c.l}</p>
                        <p className="mt-1.5 text-[13px] leading-snug"><b className="text-[#1557c4]">Por qué encaja:</b> {c.por}</p>
                        <p className="mt-1 text-[11px] text-[#5b6b82]">{c.e} · Disponible: {c.d}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-center text-[11px] text-white/60">Ejemplo ilustrativo con personas inventadas.</p>
            </div>
          </div>
        </div>
      </header>

      {/* ── Cifras de la promesa ───────────────────────────────────────────── */}
      <section className="border-b border-border bg-surface px-4 py-8 sm:px-6">
        <div className="mx-auto grid max-w-5xl gap-6 text-center sm:grid-cols-3">
          {[
            [`${HORAS_PROMESA} h`, "para recibir tu terna"],
            ["3 a 5", "personas por terna"],
            ["100 %", "aceptaron tu oportunidad antes de llegarte"],
          ].map(([n, t]) => (
            <div key={t}><p className="font-display text-4xl font-extrabold tracking-tight text-[#0a2f5c] dark:text-white">{n}</p><p className="mt-1 text-sm text-muted-foreground">{t}</p></div>
          ))}
        </div>
      </section>

      <main className="px-4 sm:px-6">
        {/* ── Cómo funciona ───────────────────────────────────────────────── */}
        <section id="como" className="mx-auto max-w-6xl scroll-mt-24 py-16">
          <p className="eyebrow">Cómo funciona</p>
          <h2 className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight md:text-4xl">Tú pides. Nosotros buscamos, preguntamos y filtramos.</h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-4">
            {PASOS.map((p, i) => (
              <li key={p.t} className="lift relative rounded-3xl border border-border bg-surface p-5">
                <span className="absolute -top-3 left-5 grid size-7 place-items-center rounded-full bg-[#ffd84d] text-xs font-extrabold text-[#071A33]">{i + 1}</span>
                <span className="grid size-12 place-items-center rounded-2xl bg-[#1d6ff2]/10 text-[#1557c4]"><p.I className="size-6" /></span>
                <p className="mt-4 text-lg font-extrabold leading-tight">{p.t}</p>
                <p className="mt-2 text-sm text-muted-foreground">{p.d}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* ── Por qué es distinto ─────────────────────────────────────────── */}
        <section className="mx-auto max-w-6xl pb-16">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-3xl border border-border bg-surface p-6">
              <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">Publicar y esperar</p>
              <ul className="mt-4 space-y-3 text-[15px]">
                {["Te llegan decenas de CV y muchos no leyeron los requisitos.", "No sabes quién sigue disponible.", "Pasas días llamando a gente que ya no busca.", "Nadie te dice por qué alguien encaja."].map((t) => (
                  <li key={t} className="flex gap-2.5"><X className="mt-0.5 size-5 shrink-0 text-destructive" />{t}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl border-2 border-[#1d6ff2] bg-gradient-to-br from-[#f0f6ff] to-white p-6 dark:from-[#0c2347] dark:to-surface">
              <p className="text-sm font-bold uppercase tracking-wide text-[#1557c4]">Talento Listo</p>
              <ul className="mt-4 space-y-3 text-[15px]">
                {["Recibes de 3 a 5 personas escogidas para tu puesto.", "Todas confirmaron que siguen buscando.", "Todas dijeron que sí a tu oportunidad.", "Cada ficha trae el porqué encaja, con criterio de psicología organizacional."].map((t) => (
                  <li key={t} className="flex gap-2.5"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />{t}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ── Precios ─────────────────────────────────────────────────────── */}
        <section className="mx-auto max-w-6xl pb-16">
          <p className="eyebrow">Precio claro</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">Pruébalo sin pagar. Después, un precio por terna.</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <Precio titulo="Tu primera terna" precio="Gratis" nota="Para que compruebes la calidad" destacado puntos={["De 3 a 5 candidatos", `Entrega en ${HORAS_PROMESA} horas`, "Garantía de reemplazo"]} />
            <Precio titulo="Terna operativa" precio={rd(PRECIO_OPERATIVA)} nota="Por terna · más ITBIS" puntos={["Servicio, ventas, almacén, producción, hotelería, call center", "De 3 a 5 candidatos", "Garantía de reemplazo"]} />
            <Precio titulo="Terna profesional" precio={rd(PRECIO_PROFESIONAL)} nota="Por terna · más ITBIS" puntos={["Técnicos, profesionales y supervisores", "De 3 a 5 candidatos", "Garantía de reemplazo"]} />
          </div>
          <p className="mt-4 flex items-start gap-2 text-sm text-muted-foreground"><RefreshCcw className="mt-0.5 size-4 shrink-0" /> <span><b className="text-foreground">Garantía:</b> si ninguna persona de tu terna te sirve, nos dices por qué y armamos otra sin costo, una vez.</span></p>
        </section>

        {/* ── Compromisos ─────────────────────────────────────────────────── */}
        <section className="mx-auto max-w-6xl pb-16">
          <div className="grid gap-4 rounded-3xl bg-[#071A33] p-6 text-white md:grid-cols-3 md:p-8">
            {[
              { I: Lock, t: "Datos con permiso", d: "Cada persona aceptó estar en el banco y dijo que sí a tu oportunidad. Nada se comparte sin ese sí." },
              { I: BadgeCheck, t: "Solo empresas verificadas", d: "Revisamos el RNC antes de enviar candidatos. Así cuidamos a las personas y a tu marca." },
              { I: ShieldCheck, t: "El candidato nunca paga", d: "Ni por inscribirse, ni por ser recomendado, ni por conseguir el empleo." },
            ].map((c) => (
              <div key={c.t} className="flex gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white/10 text-[#ffd84d]"><c.I className="size-5" /></span><div><p className="font-extrabold">{c.t}</p><p className="mt-1 text-sm text-white/75">{c.d}</p></div></div>
            ))}
          </div>
        </section>

        {/* ── Formulario ──────────────────────────────────────────────────── */}
        <section id="pedir" className="mx-auto max-w-3xl scroll-mt-24 pb-16">
          <div className="rounded-[2rem] border border-border bg-surface p-5 shadow-sm sm:p-8">
            <FormTerna origen={o ?? "pagina"} puestoInicial={puesto ?? ""} />
          </div>
        </section>

        {/* ── Preguntas ───────────────────────────────────────────────────── */}
        <section className="mx-auto max-w-3xl pb-20">
          <h2 className="text-2xl font-extrabold tracking-tight">Preguntas frecuentes</h2>
          <div className="mt-5 divide-y divide-border rounded-3xl border border-border bg-surface">
            {PREGUNTAS.map((p) => (
              <details key={p.q} className="group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold">{p.q}<ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180" /></summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{p.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-muted-foreground">¿Buscas empleo? <Link to="/banco-de-talento" search={{ o: "talento-listo" }} className="font-bold text-primary hover:underline">Entra al Banco de Talento</Link> y deja que las empresas te encuentren.</p>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function Precio({ titulo, precio, nota, puntos, destacado }: { titulo: string; precio: string; nota: string; puntos: string[]; destacado?: boolean }) {
  return (
    <div className={`lift relative rounded-3xl border p-6 ${destacado ? "border-2 border-[#1d6ff2] bg-gradient-to-b from-[#f0f6ff] to-white dark:from-[#0c2347] dark:to-surface" : "border-border bg-surface"}`}>
      {destacado && <span className="absolute -top-3 right-5 rounded-full bg-[#ffd84d] px-3 py-1 text-[11px] font-extrabold uppercase text-[#071A33]">Empieza aquí</span>}
      <p className="font-bold">{titulo}</p>
      <p className="mt-2 font-display text-4xl font-extrabold tracking-tight">{precio}</p>
      <p className="text-xs text-muted-foreground">{nota}</p>
      <ul className="mt-4 space-y-2 text-sm">{puntos.map((p) => <li key={p} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-success" />{p}</li>)}</ul>
    </div>
  );
}

const campo = "mt-1 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary";
const rotulo = "text-sm font-semibold";
const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm font-semibold transition ${on ? "border-[#1d6ff2] bg-[#1d6ff2] text-white" : "border-border hover:border-[#1d6ff2]"}`;

function FormTerna({ origen, puestoInicial }: { origen: string; puestoInicial: string }) {
  const [f, setF] = useState<PedidoTerna>({ ...pedidoVacio, puesto: puestoInicial });
  const [acepta, setAcepta] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [token, setToken] = useState("");
  const set = <K extends keyof PedidoTerna>(k: K, v: PedidoTerna[K]) => setF((x) => ({ ...x, [k]: v }));

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.puesto.trim().length < 2) return void toast.error("Escribe el puesto que necesitas cubrir.");
    if (!f.area) return void toast.error("Elige el área del puesto.");
    if (!f.provincia) return void toast.error("Elige dónde es el trabajo.");
    if (f.empresa.trim().length < 2) return void toast.error("Escribe el nombre de la empresa.");
    if (f.contacto.trim().length < 2) return void toast.error("Escribe tu nombre.");
    if (!f.whatsapp.trim() && !f.correo.trim()) return void toast.error("Déjanos un WhatsApp o un correo para enviarte la terna.");
    if (f.whatsapp.trim() && f.whatsapp.replace(/\D/g, "").length < 10) return void toast.error("Revisa el WhatsApp: 10 dígitos, ej. 809 555 1234.");
    if (f.correo.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.correo.trim())) return void toast.error("Revisa el correo.");
    if (!acepta) return void toast.error("Marca la casilla de uso de datos para continuar.");
    setEnviando(true);
    const r = await solicitarTerna(f, origen);
    setEnviando(false);
    if (!r.ok) return void toast.error(r.error);
    setToken(r.token);
    try { localStorage.setItem("enlace-terna-ultima", r.token); } catch { /* nada */ }
    document.getElementById("pedir")?.scrollIntoView({ behavior: "smooth" });
  };

  if (token) {
    const enlace = enlaceTerna(token);
    return (
      <div className="text-center">
        <span className="tl-si mx-auto grid size-16 place-items-center rounded-full bg-[#dcfce7] text-[#166534]"><CheckCircle2 className="size-9" /></span>
        <h2 className="mt-4 text-2xl font-extrabold">¡Recibido! Ya empezamos a buscar.</h2>
        <p className="mx-auto mt-2 max-w-md text-muted-foreground">En las próximas {HORAS_PROMESA} horas te escribimos con tu terna para <b className="text-foreground">{f.puesto}</b>. Mientras, puedes ver el avance en este enlace privado:</p>
        <div className="mx-auto mt-5 flex max-w-md items-center gap-2 rounded-2xl border border-border bg-background p-2 pl-4 text-left">
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">{enlace.replace("https://", "")}</span>
          <button type="button" onClick={() => { void navigator.clipboard?.writeText(enlace); toast.success("Enlace copiado."); }} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-secondary px-3 text-sm font-bold"><Copy className="size-4" /> Copiar</button>
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Link to="/terna/$token" params={{ token }} className="btn-aplicar inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm">Ver el avance <ArrowRight className="size-4" /></Link>
          <a href={`https://wa.me/?text=${encodeURIComponent(`Mi terna de Talento Listo (Enlace Laboral): ${enlace}`)}`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold hover:border-primary"><MessageCircle className="size-4" /> Guardarlo en mi WhatsApp</a>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void enviar(e)} noValidate>
      <p className="eyebrow">Pide tu terna</p>
      <h2 className="mt-1 text-2xl font-extrabold tracking-tight md:text-3xl">¿A quién necesitas?</h2>
      <p className="mt-1 text-sm text-muted-foreground">La primera es gratis. Mientras más claro el pedido, mejor la terna.</p>

      <fieldset className="mt-6 grid gap-4 sm:grid-cols-2">
        <legend className="sr-only">El puesto</legend>
        <label className="sm:col-span-2"><span className={rotulo}>Puesto *</span><input className={campo} value={f.puesto} onChange={(e) => set("puesto", e.target.value)} placeholder="Ej.: Cajera, Recepcionista bilingüe, Técnico de refrigeración" maxLength={120} /></label>
        <label><span className={rotulo}>Área *</span><select className={campo} value={f.area} onChange={(e) => set("area", e.target.value)}><option value="">Elige…</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
        <label><span className={rotulo}>¿Dónde es el trabajo? *</span><select className={campo} value={f.provincia} onChange={(e) => set("provincia", e.target.value)}><option value="">Elige…</option>{provincias.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label><span className={rotulo}>Nivel</span><select className={campo} value={f.nivel} onChange={(e) => set("nivel", e.target.value)}><option value="">Sin indicar</option>{NIVELES_INFO.map((n) => <option key={n.nivel}>{n.nivel}</option>)}</select></label>
        <label><span className={rotulo}>Salario</span><input className={campo} value={f.salario} onChange={(e) => set("salario", e.target.value)} placeholder="Ej.: RD$28,000 + incentivos" maxLength={80} /></label>
        <label><span className={rotulo}>Modalidad</span><select className={campo} value={f.modalidad} onChange={(e) => set("modalidad", e.target.value)}><option value="">Sin indicar</option>{["Presencial", "Híbrido", "Remoto"].map((m) => <option key={m}>{m}</option>)}</select></label>
        <label><span className={rotulo}>Horario</span><input className={campo} value={f.horario} onChange={(e) => set("horario", e.target.value)} placeholder="Ej.: Lunes a sábado, turnos rotativos" maxLength={120} /></label>
        <label className="sm:col-span-2"><span className={rotulo}>Lo que no puede faltar</span><textarea className={`${campo} min-h-24`} value={f.requisitos} onChange={(e) => set("requisitos", e.target.value)} placeholder="Ej.: inglés conversacional, licencia de conducir, experiencia en caja" maxLength={800} /></label>
      </fieldset>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div><p className={rotulo}>Tipo de puesto</p><div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className={chip(f.tipo === "operativa")} onClick={() => set("tipo", "operativa")}>Operativo o de servicio</button>
          <button type="button" className={chip(f.tipo === "profesional")} onClick={() => set("tipo", "profesional")}>Técnico o profesional</button>
        </div></div>
        <div><p className={rotulo}>¿Cuántas personas en la terna?</p><div className="mt-2 flex gap-2">{[3, 4, 5].map((n) => <button key={n} type="button" className={chip(f.cantidad === n)} onClick={() => set("cantidad", n)}>{n}</button>)}</div></div>
      </div>

      <fieldset className="mt-7 grid gap-4 border-t border-border pt-6 sm:grid-cols-2">
        <legend className="sr-only">La empresa</legend>
        <label><span className={rotulo}>Empresa *</span><input className={campo} value={f.empresa} onChange={(e) => set("empresa", e.target.value)} autoComplete="organization" maxLength={140} /></label>
        <label><span className={rotulo}>RNC</span><input className={campo} value={f.rnc} onChange={(e) => set("rnc", e.target.value)} inputMode="numeric" placeholder="Para verificarla más rápido" maxLength={20} /></label>
        <label><span className={rotulo}>Tu nombre *</span><input className={campo} value={f.contacto} onChange={(e) => set("contacto", e.target.value)} autoComplete="name" maxLength={120} /></label>
        <label><span className={rotulo}>WhatsApp</span><input className={campo} value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} inputMode="tel" autoComplete="tel" placeholder="809 555 1234" /></label>
        <label className="sm:col-span-2"><span className={rotulo}>Correo</span><input className={campo} type="email" value={f.correo} onChange={(e) => set("correo", e.target.value)} autoComplete="email" placeholder="seleccion@empresa.com" /></label>
        <label className="flex items-start gap-3 text-sm sm:col-span-2"><input type="checkbox" className="mt-1 size-4 accent-[#1d6ff2]" checked={f.confidencial} onChange={(e) => set("confidencial", e.target.checked)} /><span><b>Confidencial:</b> a los candidatos no les decimos el nombre de la empresa, solo el sector y las condiciones.</span></label>
      </fieldset>

      <label className="mt-5 flex items-start gap-3 rounded-2xl bg-secondary/60 p-4 text-sm">
        <input type="checkbox" className="mt-1 size-4 accent-[#1d6ff2]" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
        <span>Autorizo a Enlace Laboral a usar estos datos para preparar mi terna y contactarme. Me comprometo a usar los datos de los candidatos solo para este proceso de selección, sin compartirlos con terceros (Ley 172-13). <Link to="/privacidad" className="font-semibold text-primary hover:underline">Privacidad</Link></span>
      </label>

      <button type="submit" disabled={enviando} className="btn-aplicar mt-6 inline-flex h-13 w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-base disabled:opacity-70">
        {enviando ? <Loader2 className="size-5 animate-spin" /> : <UserCheck className="size-5" />} Pedir mi terna
      </button>
      <p className="mt-3 text-center text-xs text-muted-foreground">Te respondemos en {HORAS_PROMESA} horas o menos. Sin tarjeta, sin contrato.</p>
    </form>
  );
}

/** Mientras Talento Listo está apagado (se lanza en enero 2027): la página no se ofrece al público. */
function MuyPronto() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="hero-dark px-4 py-24 text-center sm:px-6">
        <div className="relative mx-auto max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#071A33]"><Sparkles className="size-3.5" /> Muy pronto</p>
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight md:text-4xl">Estamos preparando algo para las empresas</h1>
          <p className="mt-3 text-white/80">Mientras tanto, publica tus vacantes gratis y recibe las aplicaciones en tu correo o en tu panel.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/empresas" className="btn-aplicar inline-flex h-12 items-center gap-2 rounded-2xl px-6">Publicar una vacante <ArrowRight className="size-4" /></Link>
            <Link to="/banco-de-talento" className="inline-flex h-12 items-center rounded-2xl border border-white/30 px-5 font-semibold text-white hover:bg-white/10">Buscas empleo</Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
