import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ArrowRight, Baby, Car, CheckCircle2, HandHeart, Home, MapPin, MessageCircle, ShieldCheck, Sparkles, Wrench, Handshake, type LucideIcon } from "lucide-react";

import { Consentimiento } from "@/components/site/Consentimiento";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { JobCard } from "@/components/site/JobCard";
import { supabase } from "@/integrations/supabase/client";
import { provincias } from "@/lib/data";
import { EMPRESA_PARTICULAR, esEnlaceYa, OFICIOS_YA, oficioYa, type OficioYa } from "@/lib/enlace-ya";
import { revisarDiscriminacion } from "@/lib/inclusion";
import { imagenLanding, metaImagen } from "@/lib/og-meta";
import { conLimite, publicadasCompartidas, SITIO, type Vacante } from "@/lib/vacantes";

type Busqueda = { oficio?: OficioYa; provincia?: string };
type Fila = Vacante & { oficio: OficioYa };
const str = (v: unknown, max = 60) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

const TITULO = "Trabajos en casas de familia en RD: niñera, doméstica, cuidado de adultos mayores, chofer | Enlace Directo";
const DESC = "Trabajos que publican familias y particulares en República Dominicana: cuidado de adultos mayores, niñeras, domésticas, choferes y jardineros. Para empezar ya, aplicando por WhatsApp y sin pagar nada.";
const POR_PAGINA = 24;

const ICONO: Record<OficioYa, LucideIcon> = { cuidado: HandHeart, ninos: Baby, hogar: Home, chofer: Car, mantenimiento: Wrench, otros: Sparkles };

export const Route = createFileRoute("/directo")({
  validateSearch: (s: Record<string, unknown>): Busqueda => {
    const o = str(s["oficio"], 20);
    return { oficio: OFICIOS_YA.some((x) => x.id === o) ? (o as OficioYa) : undefined, provincia: str(s["provincia"], 40) };
  },
  loader: async ({ context }) => {
    const todas = await publicadasCompartidas(context.queryClient).catch(() => [] as Vacante[]);
    const filas: Fila[] = todas.filter(esEnlaceYa).map((v) => ({ ...v, oficio: oficioYa(v) }));
    return { filas };
  },
  head: () => ({
    meta: [
      { title: TITULO }, { name: "description", content: DESC },
      { property: "og:title", content: "Enlace Directo · Trabajos con familias y particulares, trato directo" }, { property: "og:description", content: DESC },
      ...metaImagen(imagenLanding("sin-experiencia"), "Trabajos en casas de familia en República Dominicana"),
    ],
    links: [{ rel: "canonical", href: `${SITIO}/directo` }],
  }),
  component: EnlaceYa,
});

const CONSEJOS: { t: string; d: string }[] = [
  { t: "Nadie te cobra por trabajar", d: "Si te piden dinero para la «inscripción», el uniforme o el transporte antes de empezar, no sigas y repórtalo." },
  { t: "Nombre y dirección exacta", d: "Antes de ir, pide por WhatsApp el nombre de quien te contrata y la dirección. Si no te la quieren dar, desconfía." },
  { t: "Avísale a alguien", d: "La primera vez, dile a alguien de confianza a dónde vas y comparte tu ubicación en tiempo real." },
  { t: "Todo claro desde el principio", d: "Pago, horario, días libres y si es con dormida. Mejor por escrito, aunque sea un mensaje de WhatsApp." },
  { t: "Tus papeles son tuyos", d: "Puedes mostrar tu cédula, pero nadie se debe quedar con ella ni con tus documentos originales." },
];

function EnlaceYa() {
  const { filas } = Route.useLoaderData();
  const s = Route.useSearch();
  const ir = useNavigate({ from: "/directo" });
  const [ver, setVer] = useState(POR_PAGINA);

  const lista = useMemo(
    () => filas.filter((f) => (!s.oficio || f.oficio === s.oficio) && (!s.provincia || f.provincia === s.provincia)),
    [filas, s.oficio, s.provincia],
  );
  const cuenta = (o: OficioYa) => filas.filter((f) => f.oficio === o && (!s.provincia || f.provincia === s.provincia)).length;
  const provs = useMemo(() => [...new Set(filas.map((f) => f.provincia).filter(Boolean))].sort(), [filas]);

  return (
    <>
      <Header />
      <main id="contenido">
        <section className="hero-dark pb-14 pt-10 lg:pb-20 lg:pt-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <p className="inline-flex items-center gap-2 rounded-full bg-[#ffd84d] px-3 py-1 text-sm font-extrabold text-[#0a2f5c]"><Handshake className="size-4" aria-hidden="true" /> Enlace Directo</p>
            <h1 className="mt-4 max-w-3xl text-balance text-4xl font-extrabold leading-[1.05] text-white sm:text-5xl">Trabajos con familias y particulares, trato directo.</h1>
            <p className="mt-4 max-w-2xl text-lg text-white/80">Familias y personas que contratan sin empresa en el medio: cuidar a un adulto mayor, una niñera, ayuda en la casa, un chofer o un jardinero. Aplicas por WhatsApp y no pagas nada.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#trabajos" className="inline-flex items-center gap-2 rounded-2xl bg-[#ffd84d] px-5 py-3 font-extrabold text-[#0a2f5c] hover:brightness-95">Ver {filas.length} {filas.length === 1 ? "trabajo" : "trabajos"} <ArrowRight className="size-4" aria-hidden="true" /></a>
              <a href="#publicar" className="inline-flex items-center gap-2 rounded-2xl border border-white/40 px-5 py-3 font-bold text-white hover:bg-white/10">Necesito a alguien en mi casa</a>
            </div>
            <ul className="mt-8 grid max-w-3xl gap-2 text-sm text-white/85 sm:grid-cols-3">
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#7ee2a8]" aria-hidden="true" /> Confirmamos el contacto de quien publica.</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#7ee2a8]" aria-hidden="true" /> Su nombre y dirección no salen en público.</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#7ee2a8]" aria-hidden="true" /> Sin avisos que discriminen.</li>
            </ul>
          </div>
        </section>

        <section id="trabajos" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-12 sm:px-6">
          <h2 className="text-2xl font-extrabold sm:text-3xl">¿Qué sabes hacer?</h2>
          <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filtrar por oficio">
            <button type="button" onClick={() => { setVer(POR_PAGINA); void ir({ search: (x) => ({ ...x, oficio: undefined }), resetScroll: false }); }} aria-pressed={!s.oficio}
              className={`rounded-full border px-4 py-2 text-sm font-bold ${!s.oficio ? "border-[#0a2f5c] bg-[#0a2f5c] text-white" : "border-border bg-surface hover:border-[#0a2f5c]/40"}`}>Todos</button>
            {OFICIOS_YA.map((o) => {
              const I = ICONO[o.id]; const n = cuenta(o.id); const activo = s.oficio === o.id;
              return (
                <button key={o.id} type="button" title={o.ejemplo} aria-pressed={activo} onClick={() => { setVer(POR_PAGINA); void ir({ search: (x) => ({ ...x, oficio: activo ? undefined : o.id }), resetScroll: false }); }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-bold ${activo ? "border-[#0a2f5c] bg-[#0a2f5c] text-white" : "border-border bg-surface hover:border-[#0a2f5c]/40"}`}>
                  <I className="size-4" aria-hidden="true" /> {o.nombre} <span className={activo ? "text-white/70" : "text-muted-foreground"}>{n}</span>
                </button>
              );
            })}
          </div>
          <label className="mt-4 inline-flex items-center gap-2 text-sm font-semibold">
            <MapPin className="size-4 text-muted-foreground" aria-hidden="true" /> Provincia
            <select value={s.provincia ?? ""} onChange={(e) => { setVer(POR_PAGINA); void ir({ search: (x) => ({ ...x, provincia: e.target.value || undefined }), resetScroll: false }); }} className="rounded-xl border border-border bg-surface px-3 py-2">
              <option value="">Todas</option>
              {provs.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </label>

          {lista.length ? (
            <>
              <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {lista.slice(0, ver).map((v) => <JobCard key={v.id} job={v} />)}
              </div>
              {lista.length > ver && (
                <button type="button" onClick={() => setVer((n) => n + POR_PAGINA)} className="mx-auto mt-6 block rounded-2xl border border-border px-5 py-3 font-bold hover:bg-secondary">Ver más ({lista.length - ver})</button>
              )}
            </>
          ) : (
            <div className="mt-6 rounded-3xl bg-secondary/70 p-6">
              <p className="font-extrabold">Ahora mismo no hay trabajos de este tipo{s.provincia ? ` en ${s.provincia}` : ""}.</p>
              <p className="mt-1 text-sm text-muted-foreground">Salen y se llenan rápido. Vuelve pronto o mira todas las <Link to="/vacantes" className="font-semibold text-primary underline">vacantes de empresas</Link>.</p>
            </div>
          )}
        </section>

        <section className="bg-secondary/60 py-12" aria-labelledby="seguro-ya">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 id="seguro-ya" className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl"><ShieldCheck className="size-7 text-primary" aria-hidden="true" /> Para trabajar seguro en una casa</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">Trabajar en un hogar es trabajo de verdad. Estas cinco cosas te cuidan desde el primer mensaje.</p>
            <ol className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-5">
              {CONSEJOS.map((c, i) => (
                <li key={c.t} className="rounded-3xl border border-border bg-surface p-5">
                  <span className="grid size-8 place-items-center rounded-full bg-[#ffd84d] text-sm font-extrabold text-[#0a2f5c]">{i + 1}</span>
                  <p className="mt-3 font-extrabold">{c.t}</p>
                  <p className="mt-1 text-sm text-foreground/80">{c.d}</p>
                </li>
              ))}
            </ol>
            <p className="mt-5 text-sm">¿Algo no te cuadra? <Link to="/herramientas/verificar-oferta" className="font-semibold text-primary underline">Revisa la oferta con el verificador de estafas</Link>.</p>
          </div>
        </section>

        <FormularioHogar />
      </main>
      <Footer />
    </>
  );
}

function FormularioHogar() {
  const [f, setF] = useState({ oficio: "cuidado" as OficioYa, titulo: "", provincia: provincias[1] ?? "Distrito Nacional", zona: "", detalle: "", pago: "", dormida: "no", nombre: "", whatsapp: "", correo: "", trampa: "" });
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.trampa) return setListo(true);
    if (f.titulo.trim().length < 3) return void toast.error("Escribe qué persona buscas (por ejemplo: Niñera, Cuidador/a de adulto mayor).");
    if (f.detalle.trim().length < 30) return void toast.error("Cuéntanos un poco más: qué hará, el horario y los días.");
    const tel = f.whatsapp.replace(/\D/g, "");
    if (!/^1?8[024]9\d{7}$/.test(tel)) return void toast.error("Escribe un WhatsApp dominicano válido (809, 829 u 849).");
    const malas = revisarDiscriminacion(`${f.titulo}\n${f.detalle}`);
    if (malas.length) return void toast.error(`Quita «${malas[0]!.frase}»: ${malas[0]!.motivo} En Enlace Laboral no se publican avisos que discriminan.`);
    const oficio = OFICIOS_YA.find((o) => o.id === f.oficio)?.nombre ?? "";
    const texto = [
      "Enlace Directo: aviso de un hogar particular. Confirmar el WhatsApp antes de publicar. Publicar con empresa «Hogar particular (confidencial)» y aplicar por WhatsApp.",
      `Puesto: ${f.titulo.trim()}`, `Oficio: ${oficio}`, `Empresa: ${EMPRESA_PARTICULAR}`, `Ubicación: ${f.provincia}${f.zona.trim() ? ` (${f.zona.trim()})` : ""}`,
      `Con dormida: ${f.dormida === "si" ? "sí" : f.dormida === "aveces" ? "algunos días" : "no"}`, f.pago.trim() ? `Pago: ${f.pago.trim()}` : "Pago: a conversar",
      "", f.detalle.trim(), "", `Aplicar: WhatsApp ${f.whatsapp.trim()}`,
    ].join("\n");
    setEnviando(true);
    let error: { message: string } | null = null;
    try {
      error = (await conLimite(supabase.from("borradores").insert({
        origen: "empresa", texto, titulo: f.titulo.trim(), empresa: EMPRESA_PARTICULAR, provincia: f.provincia,
        contacto_nombre: f.nombre.trim() || null, contacto_email: f.correo.trim().toLowerCase() || null, contacto_telefono: f.whatsapp.trim(), fuente: "Enlace Directo (hogar particular)",
      }), 12000)).error;
    } catch { error = { message: "tiempo" }; }
    setEnviando(false);
    if (error) return void toast.error(error.message.includes("recepcion_pausada") ? "Por ahora no estamos recibiendo avisos. Vuelve en unas horas." : "No se pudo enviar. Intenta otra vez en un momento.");
    setListo(true);
  };

  const campo = "mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2.5";
  return (
    <section id="publicar" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-14 sm:px-6" aria-labelledby="publicar-ya">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-[#ffd84d]/30 px-3 py-1 text-sm font-extrabold text-[#0a2f5c]"><Handshake className="size-4" aria-hidden="true" /> Para familias</p>
          <h2 id="publicar-ya" className="mt-3 text-3xl font-extrabold">¿Necesitas a alguien en tu casa?</h2>
          <p className="mt-3 text-foreground/80">Publica gratis sin crear cuenta. Te escribimos por WhatsApp para confirmar tu número y la publicamos. Tu nombre y tu dirección no salen en la página: la gente te escribe al WhatsApp que nos dejes.</p>
          <ul className="mt-5 space-y-2 text-sm">
            <li className="flex gap-2"><MessageCircle className="size-4 shrink-0 text-[#25d366]" aria-hidden="true" /> Recibes los interesados directo en tu WhatsApp.</li>
            <li className="flex gap-2"><ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden="true" /> No se publican avisos que pidan edad, sexo, color de piel o religión.</li>
            <li className="flex gap-2"><CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden="true" /> ¿Eres empresa? Usa <Link to="/empresas" className="font-semibold text-primary underline">Publica tu vacante</Link>.</li>
          </ul>
        </div>
        {listo ? (
          <div role="status" className="rounded-3xl border border-border bg-surface p-6">
            <p className="text-xl font-extrabold">¡Recibido!</p>
            <p className="mt-2 text-foreground/80">Te vamos a escribir al WhatsApp que nos dejaste para confirmar y publicar tu aviso. Normalmente sale el mismo día.</p>
          </div>
        ) : (
          <form onSubmit={enviar} className="grid gap-4 rounded-3xl border border-border bg-surface p-5 sm:grid-cols-2 sm:p-6">
            <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.trampa} onChange={set("trampa")} className="hidden" name="sitio_web" />
            <label className="text-sm font-semibold">Tipo de trabajo
              <select value={f.oficio} onChange={set("oficio")} className={campo}>{OFICIOS_YA.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}</select>
            </label>
            <label className="text-sm font-semibold">¿A quién buscas?
              <input required value={f.titulo} onChange={set("titulo")} maxLength={90} placeholder="Ej.: Cuidador/a de adulto mayor" className={campo} />
            </label>
            <label className="text-sm font-semibold">Provincia
              <select value={f.provincia} onChange={set("provincia")} className={campo}>{provincias.slice(1).map((p) => <option key={p}>{p}</option>)}</select>
            </label>
            <label className="text-sm font-semibold">Sector o zona <span className="font-normal text-muted-foreground">(sin la dirección)</span>
              <input value={f.zona} onChange={set("zona")} maxLength={60} placeholder="Ej.: Los Prados" className={campo} />
            </label>
            <label className="text-sm font-semibold sm:col-span-2">¿Qué hará, en qué horario y qué días?
              <textarea required value={f.detalle} onChange={set("detalle")} rows={4} maxLength={1500} placeholder="Ej.: Cuidar a mi mamá de 80 años, darle sus medicinas y acompañarla. De lunes a viernes, de 7 a. m. a 7 p. m." className={campo} />
            </label>
            <label className="text-sm font-semibold">Pago <span className="font-normal text-muted-foreground">(opcional, pero se llena más rápido)</span>
              <input value={f.pago} onChange={set("pago")} maxLength={60} placeholder="Ej.: RD$18,000 al mes" className={campo} />
            </label>
            <label className="text-sm font-semibold">¿Con dormida?
              <select value={f.dormida} onChange={set("dormida")} className={campo}><option value="no">No</option><option value="si">Sí</option><option value="aveces">Algunos días</option></select>
            </label>
            <label className="text-sm font-semibold">Tu nombre <span className="font-normal text-muted-foreground">(no se publica)</span>
              <input value={f.nombre} onChange={set("nombre")} maxLength={80} autoComplete="name" className={campo} />
            </label>
            <label className="text-sm font-semibold">WhatsApp para recibir interesados
              <input required value={f.whatsapp} onChange={set("whatsapp")} inputMode="tel" autoComplete="tel" placeholder="809-000-0000" className={campo} />
            </label>
            <label className="text-sm font-semibold sm:col-span-2">Correo <span className="font-normal text-muted-foreground">(opcional)</span>
              <input type="email" value={f.correo} onChange={set("correo")} maxLength={120} autoComplete="email" className={campo} />
            </label>
            <div className="sm:col-span-2"><Consentimiento para="empresa" /></div>
            <button type="submit" disabled={enviando} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0a2f5c] px-5 py-3 font-extrabold text-white hover:bg-[#0a2f5c]/90 disabled:opacity-60 sm:col-span-2">
              <Handshake className="size-4" aria-hidden="true" /> {enviando ? "Enviando…" : "Publicar mi aviso gratis"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
