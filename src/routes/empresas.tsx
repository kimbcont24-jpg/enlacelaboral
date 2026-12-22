import { MarcasParaEmpresas } from "@/components/site/EspacioMarca";
import { imagenPagina, metaImagen } from "@/lib/og-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Consentimiento } from "@/components/site/Consentimiento";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { COMPROMISOS, revisarDiscriminacion } from "@/lib/inclusion";
import { AvisoExclusion } from "@/components/site/AvisoExclusion";
import { FormFichaConfidencial, InterruptorConfidencial } from "@/components/site/FichaConfidencial";
import { faltaEnFicha, fichaVacia, nombreEnTexto, resumenFicha, type Ficha } from "@/lib/confidencial";
import { ArrowLeft, ArrowRight, Check, Copy, Crown, MapPin, MessageCircle, Plus, ShieldCheck, Sparkles, Upload } from "lucide-react";

import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { EmpresasQueContratan } from "@/components/site/EmpresasQueContratan";
import { EmpresasClarasBanda } from "@/components/site/EmpresasClarasBanda";
import { supabase } from "@/integrations/supabase/client";
import { useControles } from "@/lib/controles";
import { provincias } from "@/lib/data";
import { PLANTILLAS_VACANTE } from "@/lib/plantillas-vacante";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { TALENTO_LISTO_ACTIVO } from "@/lib/talento-listo-flag";
import { VITRINA_ACTIVA } from "@/lib/vitrina-flag";
import { CORREO_INFO, conLimite } from "@/lib/vacantes";

export const Route = createFileRoute("/empresas")({
  head: () => ({ meta: [{ title: "Publica tu vacante gratis en 2 minutos | Enlace Laboral" }, { name: "description", content: "Publica tu vacante gratis en República Dominicana: sube el flyer, llena un formulario corto o envíala por correo. Sin crear cuenta. Con cuenta, manejas a tus candidatos en tu panel." }, ...metaImagen(imagenPagina("empresas"), "Publica tus vacantes gratis. Recibe las aplicaciones en tu correo.")], links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/empresas" }] }),
  component: Empresas,
});

const DUDAS: { p: string; r: ReactNode }[] = [
  { p: "¿Cuánto cuesta?", r: "Nada. Publicar es gratis y no pedimos tarjeta." },
  { p: "¿Tengo que crear una cuenta?", r: "No. Envías la vacante y te avisamos por correo cuando esté publicada. La cuenta es opcional y sirve para manejar a tus candidatos en un panel." },
  { p: "¿Cómo me llegan los candidatos?", r: "Al correo o WhatsApp que pongas en la vacante. Si publicas desde tu cuenta de empresa, llegan a tu panel con su CV." },
  { p: "¿Puedo publicar sin mostrar el nombre de mi empresa?", r: "Sí. En el último paso marca «Publicar como confidencial». Los candidatos no verán el nombre, pero nosotros sí necesitamos confirmarlo para protegerlos de estafas." },
  { p: "¿Qué no se puede pedir en una vacante?", r: (
    <>
      <p>Edad, sexo, foto, estado civil, hijos, religión o «buena presencia». Pide lo que el puesto necesita: experiencia, conocimientos y horario. El formulario te avisa si algo hay que cambiar.</p>
      <p className="mt-3 text-sm">Lo respaldan el Principio VII del Código de Trabajo, el artículo 39 de la Constitución y el Convenio 111 de la OIT, ratificado por el país.</p>
      <Link to="/herramientas/generador-flyers" className="mt-3 inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4">Crea gratis un flyer con lenguaje inclusivo</Link>
    </>
  ) },
];

const PRECIOS = [
  { n: "Gratis", p: "RD$0", u: "siempre", d: "Todo lo que necesitas para publicar y contratar.", b: ["Vacantes sin límite", "Tablero, agenda y mensajes por WhatsApp", "Preguntas de filtro y salario del mercado", "Banco de talento: 5 invitaciones al mes", "Tú y 1 compañero en el panel", "Cartel con QR para tu local"], cta: "Crear cuenta gratis" },
  { n: "Plan Empresa", p: "RD$1,900", u: "al mes", d: "Para quien contrata seguido y quiere llenar puestos más rápido.", b: ["Todo lo de Gratis", "Invitaciones al banco de talento sin límite", "Hasta 10 personas de tu equipo", "Destaca hasta 4 vacantes a la vez, tú mismo", "Primero en el listado y en nuestros canales", "Informe para gerencia (imprimir o PDF)", "Una reclutadora revisa tus vacantes", "Atención directa por WhatsApp"], cta: "Probar 14 días gratis", top: true },
  { n: "Reclutamiento asistido", p: "RD$5,900", u: "por puesto cubierto", d: "Hacemos el proceso por ti y te presentamos a los mejores tres.", b: ["Filtro de candidatos por una reclutadora", "Entrevistas por competencias", "Pagas solo si contratas"], cta: "Pedirlo desde mi panel" },
];

const ASUNTO_CORREO = "Vacante para publicar";
const CUERPO_CORREO = ["Puesto:", "Empresa:", "Ubicación (provincia o remoto):", "Funciones:", "Requisitos:", "Horario:", "Salario (opcional, pero atrae más candidatos):", "Cómo deben aplicar (correo o WhatsApp):", "", "Persona de contacto y teléfono:"].join("\n");
const MAILTO_VACANTE = `mailto:${CORREO_INFO}?subject=${encodeURIComponent(ASUNTO_CORREO)}&body=${encodeURIComponent(CUERPO_CORREO)}`;

const copiarCorreo = () => {
  void navigator.clipboard?.writeText(CORREO_INFO).then(() => toast.success("Correo copiado"), () => toast.error("No se pudo copiar. Escríbelo a mano: " + CORREO_INFO));
};

function Empresas() {
  const controles = useControles();
  const [enviado, setEnviado] = useState(false);
  const plan = "Publicación Gratis";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      {/* 1. Publicar: una pregunta a la vez y, al lado, la vacante armándose en vivo (21 dic 2026) */}
      <header className="hero-dark px-4 pb-14 pt-8 sm:px-6 md:pb-20 md:pt-12">
        <div className="relative mx-auto max-w-6xl">
          <div>
            <h1 className="entra text-balance font-display text-[2.1rem] font-extrabold leading-[1.05] tracking-[-0.03em] sm:text-[2.9rem] lg:text-[3.6rem]">Publica tu vacante <span className="text-[#ffd84d]">gratis</span></h1>
            <p className="entra mt-4 text-lg text-white/90 [animation-delay:80ms] md:text-xl">Dinos qué puesto buscas o sube tu flyer. Sin crear cuenta y sin tarjeta.</p>
          </div>

          <div id="publicar" className="mt-7 scroll-mt-28 md:mt-9">
            {enviado ? (
              <div className="max-w-2xl rounded-3xl bg-surface p-7 text-foreground shadow-[0_40px_80px_-30px_rgba(0,0,0,.7)] sm:p-9">
                <span className="grid size-14 place-items-center rounded-full bg-success text-white"><Check className="size-7" strokeWidth={3} /></span>
                <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight">¡Recibimos tu vacante!</h2>
                <p className="mt-2 text-muted-foreground">La revisamos y te avisamos al correo que indicaste cuando esté publicada.</p>
                <div className="mt-6 rounded-2xl bg-background p-5">
                  <p className="font-extrabold">¿Quieres manejar a tus candidatos en un solo lugar?</p>
                  <p className="mt-1 text-sm text-muted-foreground">Crea tu cuenta gratis: ves los CV, agendas entrevistas y les escribes por WhatsApp. Es opcional.</p>
                  <Link to="/auth" search={{ modo: "registro" }} className="btn-aplicar mt-4 inline-flex min-h-12 items-center rounded-xl px-5 text-sm">Crear cuenta de empresa</Link>
                </div>
                <button type="button" onClick={() => setEnviado(false)} className="mt-5 min-h-11 rounded-xl border border-border px-4 text-sm font-bold hover:border-primary">Enviar otra vacante</button>
              </div>
            ) : !controles.activos.ctl_empresas ? (
              <div className="max-w-2xl rounded-3xl bg-surface p-8 text-foreground">
                <h2 className="text-xl font-bold">Recepción de vacantes en pausa</h2>
                <p className="mt-2 text-sm text-muted-foreground">Por ahora el formulario no está recibiendo vacantes. Envíala por correo a <a href={MAILTO_VACANTE} className="font-bold text-primary underline">{CORREO_INFO}</a> o vuelve en unas horas.</p>
              </div>
            ) : (
              <FormVacante plan={plan} onListo={() => { setEnviado(true); document.getElementById("publicar")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} />
            )}
          </div>

          <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-1 text-[15px] text-white/85">
            <span>¿Prefieres otra vía?</span>
            <a href={MAILTO_VACANTE} className="inline-flex min-h-11 items-center font-bold text-white underline underline-offset-4">Envíala por correo</a>
            <Link to="/auth" className="inline-flex min-h-11 items-center font-bold text-white underline underline-offset-4">Entra a tu panel</Link>
          </p>
        </div>
      </header>

      {/* 1.3 Talento Listo (12 dic 2026): candidatos que ya dijeron que sí, en 72 horas */}
      {TALENTO_LISTO_ACTIVO && <section className="px-4 pt-8 sm:px-6">
        <a href="/talento-listo?o=empresas" className="lift mx-auto flex max-w-6xl flex-wrap items-center gap-4 rounded-3xl bg-[#071A33] p-5 text-white sm:p-6">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#ffd84d] text-[#071A33]"><Sparkles className="size-6" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-bold uppercase tracking-widest text-[#ffd84d]">Nuevo · Talento Listo</span>
            <span className="mt-0.5 block text-lg font-extrabold">¿No quieres esperar aplicaciones? Te enviamos candidatos que ya dijeron que sí, en 72 horas.</span>
            <span className="mt-0.5 block text-sm text-white/75">De 3 a 5 personas con su contacto y el porqué encajan. La primera terna es gratis.</span>
          </span>
          <span className="inline-flex h-11 items-center gap-2 rounded-xl bg-white px-5 text-sm font-extrabold text-[#071A33]">Pedir mi terna <ArrowRight className="size-4" /></span>
        </a>
      </section>}

      {/* Enlace Emprende: aparece sola cuando la sección se abra al público */}
      {VITRINA_ACTIVA && <section className="px-4 pt-8 sm:px-6">
        <a href="/emprende?utm_source=empresas" className="lift mx-auto flex max-w-6xl flex-wrap items-center gap-4 rounded-3xl border border-border bg-white p-5 text-[#0a1045] sm:p-6">
          <span className="min-w-0 flex-1"><span className="block text-lg font-extrabold">¿Tu empresa necesita un proveedor?</span><span className="mt-0.5 block text-sm text-[#5b6283]">Di qué necesitas y te enviamos hasta 3 que encajan. Gratis, en Enlace Emprende.</span></span>
          <span className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#ffb72b] px-5 text-sm font-extrabold">Pedir cotización <ArrowRight className="size-4" /></span>
        </a>
      </section>}

      {/* 1.5 Prueba social: empresas reales con vacantes abiertas */}
      <EmpresasQueContratan />

      {/* 2. Qué pasa después */}
      <section className="bg-surface px-4 py-14 sm:px-6 md:py-20">
        <div className="mx-auto max-w-6xl">
          <h2 className="titulo-seccion max-w-2xl">Tú la envías. Nosotros la revisamos y la publicamos.</h2>
          <ol className="mt-9 grid gap-8 md:grid-cols-3 md:gap-0">
            {[["La envías", "Con el formulario o con el flyer. No necesitas cuenta."], ["La revisamos", "Comprobamos que se entienda bien y que no excluya a nadie."], ["Recibes candidatos", "Te avisamos cuando salga. Queda visible 30 días y las personas aplican directo contigo."]].map(([t, d], i) => (
              <li key={t} className="border-l-4 border-[#ffd84d] pl-5 md:border-l-0 md:border-t-4 md:pl-0 md:pr-10 md:pt-6">
                <h3 className="font-display text-xl font-extrabold tracking-tight text-[#0a2f5c]">{i + 1}. {t}</h3>
                <p className="mt-2 text-[17px] leading-relaxed text-muted-foreground">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 3. El panel (para quien crea cuenta) */}
      <section id="panel" className="hero-dark scroll-mt-20 px-4 py-16 sm:px-6 md:py-20">
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
          <div>
            <h2 className="titulo-seccion">¿Contratas seguido? Ten a tus candidatos en un solo lugar</h2>
            <p className="mt-3 max-w-xl text-lg text-white/85">Con tu cuenta de empresa, que también es gratis:</p>
            <ul className="mt-5 space-y-3 text-[17px]">
              {["Ves cada CV junto a los requisitos de tu vacante", "Agendas entrevistas y quedan en tu calendario", "Escribes por WhatsApp con el mensaje ya listo", "Invitas a personas del Banco de Talento"].map((t) => (
                <li key={t} className="flex gap-3"><Check className="mt-0.5 size-5 shrink-0 text-[#ffd84d]" strokeWidth={3} aria-hidden="true" /> {t}</li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/auth" search={{ modo: "registro" }} className="btn-aplicar inline-flex min-h-12 items-center rounded-2xl px-6 text-base">Crear cuenta de empresa</Link>
              <Link to="/auth" className="inline-flex min-h-12 items-center rounded-2xl border border-white/30 px-6 text-base font-bold text-white hover:bg-white/10">Ya tengo cuenta</Link>
            </div>
          </div>
          <MuestraPanel />
        </div>
      </section>

      {PAGOS_ACTIVOS && (
      <section id="precios" aria-labelledby="t-precios" className="scroll-mt-20 border-t border-border px-4 py-16 sm:px-6 md:py-20">
        <div className="mx-auto max-w-6xl">
          <h2 id="t-precios" className="max-w-2xl text-balance font-display text-2xl font-extrabold tracking-tight md:text-[2rem]">Empieza gratis. Paga solo si quieres llegar más lejos.</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">Sin contrato, sin tarjeta y sin cobros automáticos. Primero lo activamos y después pagas por transferencia.</p>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {PRECIOS.map((x) => (
              <div key={x.n} className={`relative flex flex-col rounded-3xl p-7 ${x.top ? "bg-[#0a2f5c] text-white shadow-2xl lg:-my-3 lg:py-10" : "border border-border bg-surface"}`}>
                {x.top && <span className="absolute -top-3 left-7 inline-flex items-center gap-1 rounded-full bg-[#ffd84d] px-3 py-1 text-xs font-extrabold text-[#3d2f00]"><Crown className="size-3.5" /> 14 días gratis</span>}
                <h3 className="text-lg font-extrabold">{x.n}</h3>
                <p className="mt-3"><span className="font-display text-4xl font-extrabold tracking-tight">{x.p}</span> <span className={`text-sm font-semibold ${x.top ? "text-white/70" : "text-muted-foreground"}`}>{x.u}</span></p>
                <p className={`mt-2 text-sm ${x.top ? "text-white/80" : "text-muted-foreground"}`}>{x.d}</p>
                <ul className="mt-5 space-y-2.5 text-sm">{x.b.map((b) => <li key={b} className="flex gap-2"><Check className={`mt-0.5 size-4 shrink-0 ${x.top ? "text-[#8ec1ff]" : "text-success"}`} />{b}</li>)}</ul>
                <Link to="/auth" search={{ modo: "registro" }} className={`mt-auto pt-7`}><span className={`flex h-12 items-center justify-center rounded-xl text-sm font-bold ${x.top ? "btn-aplicar" : "border border-border hover:border-primary"}`}>{x.cta}</span></Link>
              </div>
            ))}
          </div>
          <p className="mt-8 text-center text-sm text-muted-foreground">¿Solo una vacante urgente? <strong className="text-foreground">Destácala 7 días por RD$500</strong> desde tu panel.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm font-semibold">
            {["Sin contrato ni permanencia", "Pagas después de activarlo", "Si dejas de pagar, sigues en Gratis con todo tu historial"].map((t) => <span key={t} className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-success" /> {t}</span>)}
          </div>
        </div>
      </section>
      )}

      {/* 4. Dudas: lo que frena a una empresa antes de publicar, respondido corto */}
      <section aria-labelledby="t-dudas" className="px-4 py-14 sm:px-6 md:py-20">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,.7fr)_minmax(0,1.3fr)] lg:gap-14">
          <div>
            <h2 id="t-dudas" className="titulo-seccion">Antes de publicar</h2>
            <p className="mt-3 text-muted-foreground">¿Te queda otra duda? Escríbenos a <a href={`mailto:${CORREO_INFO}`} className="break-all font-bold text-primary underline underline-offset-4">{CORREO_INFO}</a></p>
            <button type="button" onClick={copiarCorreo} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-bold hover:border-primary"><Copy className="size-4" aria-hidden="true" /> Copiar correo</button>
          </div>
          <div className="divide-y divide-border border-y border-border">
            {DUDAS.map(({ p, r }) => (
              <details key={p} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-extrabold [&::-webkit-details-marker]:hidden">{p}<Plus className="size-5 shrink-0 text-primary transition-transform group-open:rotate-45" aria-hidden="true" /></summary>
                <div className="max-w-2xl pb-5 leading-relaxed text-muted-foreground">{r}</div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Reconocimiento: el ranking del mes, en franja corta */}
      <div className="px-4 pb-14 sm:px-6"><div className="mx-auto max-w-6xl"><EmpresasClarasBanda variante="compacta" /></div></div>

      <MarcasParaEmpresas />

      {/* 6. Cierre */}
      <section className="hero-dark px-4 py-14 sm:px-6 md:py-20">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <h2 className="max-w-2xl text-balance font-display text-[1.75rem] font-extrabold leading-tight tracking-tight md:text-[2.5rem]">¿Qué puesto necesitas cubrir?</h2>
          <a href="#publicar" className="inline-flex min-h-14 shrink-0 items-center gap-2 rounded-2xl bg-[#ffd84d] px-7 text-lg font-extrabold text-[#0a2f5c] transition hover:bg-[#ffe27a]">Publicar gratis <ArrowRight className="size-5" aria-hidden="true" /></a>
        </div>
      </section>
      <Footer />
    </div>
  );
}

/** Vista de muestra del panel (ilustración con nombres de ejemplo, no datos reales). */
function MuestraPanel() {
  const cols = [
    { t: "Nuevos", c: "#1d6ff2", gente: [["Ana R.", "3/4 requisitos"], ["Luis M.", "2/4 requisitos"]] },
    { t: "Entrevista", c: "#e0a106", gente: [["Carla P.", "Mañana · 10:00 a. m."]] },
    { t: "Contratados", c: "#22c55e", gente: [["José D.", "¡Empieza el lunes!"]] },
  ];
  return (
    <div className="entra relative [animation-delay:200ms]" aria-label="Ejemplo de cómo se ve el panel de empresa" role="img">
      <div className="rounded-[1.75rem] bg-white/10 p-2 shadow-[0_40px_80px_-30px_rgba(0,0,0,.7)] ring-1 ring-white/15 backdrop-blur">
        <div className="rounded-[1.4rem] bg-[#f4f6f9] p-4 text-foreground sm:p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-extrabold">Auxiliar de almacén</p>
            <span className="rounded-full bg-success/12 px-2 py-0.5 text-[11px] font-bold text-success">Activa</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {cols.map((col) => (
              <div key={col.t} className="rounded-xl bg-[#e6eaf1] p-2">
                <p className="flex items-center gap-1.5 px-1 pb-2 text-[11px] font-extrabold"><span className="size-1.5 rounded-full" style={{ backgroundColor: col.c }} />{col.t}</p>
                <div className="space-y-2">
                  {col.gente.map(([n, d]) => (
                    <div key={n} className="rounded-lg bg-white p-2 shadow-[0_1px_2px_rgb(20_33_58/.08)]">
                      <p className="truncate text-xs font-bold">{n}</p>
                      <p className="mt-0.5 truncate text-[10px] text-muted-foreground">{d}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="absolute -bottom-6 -left-3 max-w-[15rem] rounded-2xl bg-white p-3 text-foreground shadow-xl sm:-left-8">
        <div className="ml-auto rounded-xl rounded-tr-sm bg-[#d9fdd3] px-3 py-2 text-[12px] leading-snug text-[#111b21]">Hola Carla, te escribe Almacenes Ejemplo. Queremos invitarte a una entrevista mañana a las 10:00 a. m.</div>
        <p className="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-muted-foreground"><MessageCircle className="size-3 text-[#1fa855]" /> Enviado por WhatsApp desde tu panel</p>
      </div>
    </div>
  );
}

const MAX_LUGARES = 10;
const caja = "mt-1 w-full rounded-xl border border-border bg-surface px-4 py-3 outline-none focus:border-primary";
const rotulo = "text-sm font-bold";

/** Imagen a texto (base64) para guardarla junto al borrador. */
const aBase64 = (b: Blob) => new Promise<string>((ok, mal) => { const fr = new FileReader(); fr.onerror = () => mal(new Error("flyer")); fr.onload = () => ok(String(fr.result).split(",")[1] ?? ""); fr.readAsDataURL(b); });

function FormVacante({ plan, onListo }: { plan: string; onListo: () => void }) {
  const [f, setF] = useState({ empresa: "", contacto: "", correo: "", telefono: "", titulo: "", lugares: [provincias[1] ?? "Distrito Nacional"], detalle: "", trampa: "", redes: false, compromisos: [] as string[] });
  const [enviando, setEnviando] = useState(false);
  /** 1 el puesto · 2 los detalles · 3 tus datos. Una cosa a la vez: lo escrito se conserva al ir y volver. */
  const [paso, setPaso] = useState<1 | 2 | 3>(1);
  const [ejemplo, setEjemplo] = useState(false);
  const [recibirEnCorreo, setRecibirEnCorreo] = useState(false);
  const tituloPaso = useRef<HTMLHeadingElement>(null);
  const detalles = useRef<HTMLTextAreaElement>(null);
  const irA = (n: 1 | 2 | 3) => {
    setPaso(n);
    requestAnimationFrame(() => {
      tituloPaso.current?.focus({ preventScroll: true });
      const caja = document.getElementById("publicar");
      if (caja && caja.getBoundingClientRect().top < 0) caja.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));
  /** Una vacante puede ser para varias provincias: al aprobarla se publica una por cada una. */
  const agregarLugar = (p: string) => setF((x) => (!p || x.lugares.includes(p) || x.lugares.length >= MAX_LUGARES ? x : { ...x, lugares: [...x.lugares, p] }));
  const quitarLugar = (p: string) => setF((x) => (x.lugares.length <= 1 ? x : { ...x, lugares: x.lugares.filter((l) => l !== p) }));
  const cambiarPrincipal = (p: string) => setF((x) => ({ ...x, lugares: [p, ...x.lugares.slice(1).filter((l) => l !== p)] }));
  const [leyendo, setLeyendo] = useState<number | null>(null);
  const [leido, setLeido] = useState<string[] | null>(null);
  const [conFlyer, setConFlyer] = useState(false);
  /** El flyer original (JPEG liviano): viaja con el borrador para que quien revisa compare. */
  const flyer = useRef<Blob | null>(null);
  const [ojo, setOjo] = useState<string | null>(null);
  const entrada = useRef<HTMLInputElement>(null);
  // Vacante confidencial: el nombre real y el correo corporativo van a una ficha privada (datos.confidencial).
  const [conf, setConf] = useState(false);
  const [ficha, setFicha] = useState<Ficha>(fichaVacia);
  const ponFicha = (c: Partial<Ficha>) => setFicha((x) => ({ ...x, ...c }));
  const revelan = conf ? nombreEnTexto(`${f.titulo}\n${f.detalle}`, [ficha.empresa_real, ficha.consultora, f.empresa]) : [];

  /** Lee el flyer en el navegador de la empresa y llena el formulario. */
  const leerFlyer = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return void toast.error("Sube una foto o captura del flyer (JPG o PNG).");
    setLeyendo(0);
    setLeido(null);
    setOjo(null);
    let lector: { cerrar: () => Promise<void> } | null = null;
    try {
      const ocr = await import("@/lib/ocr");
      const { lectura, subir } = await ocr.prepararFoto(file);
      const l = await ocr.crearLector();
      lector = l;
      const r = await ocr.leerFoto(l, lectura, (p) => setLeyendo(Math.round(p * 100)));
      const a = ocr.analizarTexto(r.texto, r.dudosos);
      const b = a.varias[0] ?? a.b;
      const correo = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(b.aplicar || a.texto)?.[0] ?? "";
      const tel = /(?:8[024]9)[\s.-]?\d{3}[\s.-]?\d{4}/.exec(a.texto)?.[0] ?? "";
      const detalle = a.texto.split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
      if (!b.titulo && a.texto.trim().length < 20) throw new Error("vacio");
      if (b.empresa) setFicha((x) => (x.empresa_real ? x : { ...x, empresa_real: b.empresa }));
      setF((x) => ({
        ...x,
        titulo: b.titulo || x.titulo,
        empresa: b.empresa || x.empresa,
        lugares: provincias.slice(1).includes(b.provincia) ? [b.provincia, ...x.lugares.slice(1).filter((l) => l !== b.provincia)] : x.lugares,
        correo: x.correo || correo,
        telefono: x.telefono || tel,
        detalle,
      }));
      setLeido([b.titulo ? "el puesto" : "", b.empresa ? "la empresa" : "", b.provincia ? "la ubicación" : "", correo ? "el correo" : "", detalle ? "los detalles" : ""].filter(Boolean));
      setConFlyer(true);
      flyer.current = subir;
      if (r.dudosos.length) setOjo(`No estamos seguros de haber leído bien «${r.dudosos.join("», «")}». Compáralo letra por letra con tu flyer y corrígelo en los detalles.`);
      else if (!correo && !tel) setOjo("En el flyer no encontramos un correo ni un teléfono para aplicar. Escríbelo en los detalles.");
      else if (correo) setOjo(`Confirma que el correo para aplicar es exactamente «${correo}».`);
      setEjemplo(false);
      toast.success("Leímos tu flyer. Revisa los datos antes de enviar.");
      if (b.titulo) irA(2);
    } catch {
      toast.error("No pudimos leer esa imagen. Prueba con una foto más nítida o llena el formulario a mano.");
    } finally {
      await lector?.cerrar().catch(() => undefined);
      setLeyendo(null);
      if (entrada.current) entrada.current.value = "";
    }
  };

  const partes = partesDe(f.detalle);
  const sinContacto = !partes.find((x) => x.id === "aplicar")!.lista;
  /** Toca lo que falta y te deja el cursor listo para escribirlo. */
  const agregarParte = (rotuloParte: string) => {
    setF((x) => ({ ...x, detalle: `${x.detalle.trimEnd()}${x.detalle.trim() ? "\n\n" : ""}${rotuloParte}: ` }));
    requestAnimationFrame(() => { const t = detalles.current; if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); t.scrollTop = t.scrollHeight; } });
  };
  const usarEjemplo = (t: (typeof PLANTILLAS_VACANTE)[number]) => {
    setF((x) => ({ ...x, titulo: t.puesto, detalle: x.detalle.trim() && !ejemplo ? x.detalle : `${t.descripcion}\n\nRequisitos:\n${t.requisitos.map((r) => `- ${r}`).join("\n")}` }));
    if (!f.detalle.trim() || ejemplo) setEjemplo(true);
    irA(2);
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.trampa) return onListo();
    if (paso === 1) return irA(2);
    if (f.detalle.trim().length < 30) return void toast.error("Cuéntanos un poco más: funciones, requisitos y horario.");
    const malas = revisarDiscriminacion(`${f.titulo}\n${f.detalle}`);
    if (malas.length && paso === 3) irA(2);
    if (malas.length) return void toast.error(`Quita «${malas[0]!.frase}»: ${malas[0]!.motivo} En Enlace Laboral no se publican avisos que discriminan.`);
    if (paso === 2) return irA(3);
    if (conf) {
      const falta = faltaEnFicha(ficha);
      if (falta.length) return void toast.error(`Para publicarla como confidencial falta ${falta[0]}.`);
      if (revelan.length) return void toast.error(`Los detalles dicen «${revelan[0]}». Quítalo para no revelar la empresa.`);
    }
    setEnviando(true);
    // Si el correo del aviso se leyó con un error y es el mismo que la persona escribió, se corrige solo.
    const detalle = conFlyer ? (await import("@/lib/ocr")).corregirConCorreo(f.detalle.trim(), f.correo) : f.detalle.trim();
    const comoAplicar = !conf && sinContacto && recibirEnCorreo ? `Cómo aplicar: envía tu CV a ${f.correo.trim()}` : "";
    const empresaReal = conf ? ficha.empresa_real.trim() : f.empresa.trim();
    const texto = [`Puesto: ${f.titulo.trim()}`, `Empresa: ${empresaReal}`, ...(conf ? ["Publicar como confidencial: sí", ...resumenFicha(ficha).map((l) => `Ficha confidencial: ${l}`)] : []), `Ubicación: ${f.lugares.join(", ")}`, "", detalle, ...(comoAplicar ? ["", comoAplicar] : []), "", `Plan: ${plan}`, f.redes ? "Autoriza compartir en redes: sí" : "Autoriza compartir en redes: no", ...(conFlyer ? ["Enviada con flyer: sí"] : []), f.compromisos.length ? `Compromisos de inclusión: ${f.compromisos.join(", ")}` : ""].filter((l, i, a) => l !== "" || i < a.length - 1).join("\n");
    const datos = conf
      ? { texto, titulo: f.titulo.trim(), empresa: empresaReal, provincia: f.lugares[0], contacto_nombre: ficha.responsable.trim(), contacto_email: ficha.correo_corporativo.trim().toLowerCase(), contacto_telefono: ficha.telefono.trim() || null }
      : { texto, titulo: f.titulo.trim(), empresa: empresaReal, provincia: f.lugares[0], contacto_nombre: f.contacto.trim(), contacto_email: f.correo.trim(), contacto_telefono: f.telefono.trim() || null };
    let error: { message: string } | null = null;
    // Siempre se intenta la base primero. (Antes se saltaba si la lista de vacantes había tardado en este
    // navegador: un celular lento mandaba la vacante al respaldo sin probar la base.)
    let porRespaldo = false;
    const extra = conf ? { datos: { confidencial: { ...ficha, correo_corporativo: ficha.correo_corporativo.trim().toLowerCase() } } } : {};
    const id = crypto.randomUUID?.() ?? null;
    try { error = (await conLimite(supabase.from("borradores").insert({ ...(id ? { id } : {}), origen: "empresa", ...datos, ...extra, fuente: "Publicada por la empresa" }), 12000)).error; }
    catch { error = { message: "tiempo" }; }
    if (error && !error.message.includes("recepcion_pausada")) { porRespaldo = true; error = null; }
    // Si el navegador no pudo guardar, el servidor lo intenta en la misma tabla; solo si la base está caída va al respaldo.
    if (porRespaldo) {
      try {
        const r = await fetch("/api/respaldo-borrador", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(datos) });
        const j = (await r.json()) as { ok?: boolean; error?: string };
        if (!j.ok) { setEnviando(false); return void toast.error(j.error ?? "No se pudo enviar. Intenta otra vez en un momento."); }
      } catch { error = { message: "red" }; }
    }
    setEnviando(false);
    if (error) return void toast.error(error.message.includes("recepcion_pausada") ? "Por ahora no estamos recibiendo vacantes. Vuelve en unas horas." : "No se pudo enviar. Intenta otra vez en un momento.");
    // La vacante ya está guardada: si la copia del flyer falla, no pasa nada.
    if (id && !porRespaldo && conFlyer && flyer.current) {
      try {
        const imagen = await aBase64(flyer.current);
        await conLimite((supabase.rpc as unknown as (f: string, a: object) => PromiseLike<unknown>)("guardar_flyer_borrador", { p_id: id, p_imagen: imagen }), 8000);
      } catch { /* sin copia */ }
    }
    onListo();
  };

  const boton = "btn-aplicar inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl px-6 text-lg disabled:opacity-60";
  const TITULOS = { 1: "¿Qué puesto buscas?", 2: "Cuéntanos del puesto", 3: "¿A quién le avisamos?" } as const;
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,.75fr)] lg:gap-14">
      <form onSubmit={(e) => void enviar(e)} className="rounded-3xl bg-surface p-5 text-foreground shadow-[0_40px_80px_-30px_rgba(0,0,0,.7)] sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex flex-1 gap-1.5" aria-hidden="true">{[1, 2, 3].map((n) => <span key={n} className="h-2 flex-1 overflow-hidden rounded-full bg-secondary"><span className={`block h-full origin-left rounded-full bg-cta transition-transform duration-500 ${n <= paso ? "scale-x-100" : "scale-x-0"}`} /></span>)}</div>
          <p className="text-sm font-bold text-muted-foreground">Paso {paso} de 3</p>
        </div>
        <h2 ref={tituloPaso} tabIndex={-1} className="mt-5 font-display text-[1.45rem] font-extrabold leading-tight tracking-tight outline-none sm:text-[1.8rem]">{TITULOS[paso]}</h2>
        <input id="flyer-entrada" ref={entrada} type="file" accept="image/*" className="hidden" onChange={(e) => void leerFlyer(e.target.files?.[0])} />
        <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.trampa} onChange={set("trampa")} className="hidden" name="sitio_web" />

        {paso === 1 && (
          <div key="p1" className="entra mt-4">
            {conFlyer && !f.titulo.trim() && <p role="status" className="mb-3 rounded-xl bg-[#fff6d1] p-3 text-sm font-semibold text-[#3d2f00]">Leímos tu flyer, pero no encontramos el puesto. Escríbelo aquí y continúa: lo demás ya está guardado.</p>}
            <div className="flex flex-col gap-3 sm:flex-row">
              <input required maxLength={200} aria-label="Puesto" value={f.titulo} onChange={set("titulo")} placeholder="Ej. Cajero/a" className="min-h-14 w-full min-w-0 rounded-2xl border-2 border-border bg-surface px-5 text-lg font-semibold outline-none placeholder:font-normal focus:border-primary sm:flex-[1.6]" />
              <button type="submit" disabled={leyendo !== null} className={boton}>Continuar <ArrowRight className="size-5" aria-hidden="true" /></button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">Empieza con un ejemplo:</span>
              {EJEMPLOS.map((t, i) => <button key={t.puesto} type="button" disabled={leyendo !== null} onClick={() => usarEjemplo(t)} className={`min-h-10 rounded-full border border-border px-3.5 font-semibold transition hover:border-primary hover:text-primary ${i > 1 ? "hidden sm:inline-block" : ""}`}>{t.puesto}</button>)}
            </div>
            <p className="my-5 flex items-center gap-4 text-sm font-semibold text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">o</p>
            <button type="button" disabled={leyendo !== null} onClick={() => entrada.current?.click()} className="flex w-full items-center gap-4 rounded-2xl bg-[#ffd84d] p-4 text-left text-[#0a2f5c] transition hover:bg-[#ffe27a] disabled:cursor-wait sm:p-5">
              <Upload className="size-8 shrink-0" strokeWidth={2.4} aria-hidden="true" />
              <span className="min-w-0 flex-1" aria-live="polite">
                <span className="block text-lg font-extrabold leading-tight">{leyendo !== null ? `Leyendo tu flyer… ${leyendo}%` : "Sube tu flyer"}</span>
                <span className="mt-0.5 block text-[15px] leading-snug">{leyendo !== null ? "Dura unos segundos." : "Lo leemos y llenamos los datos por ti."}</span>
              </span>
            </button>
            <p className="mt-2.5 text-xs leading-snug text-muted-foreground">La imagen se lee en tu dispositivo. Podemos guardar una copia privada, por un máximo de 60 días, solo para confirmar que se leyó bien.</p>
          </div>
        )}

        {paso === 2 && (
          <div key="p2" className="entra mt-4 space-y-4">
            {leido && leido.length > 0 && <p role="status" className="rounded-xl bg-success/10 p-3 text-sm font-semibold text-success">Llenamos {leido.join(", ")}. Compáralo con tu flyer.</p>}
            {ojo && <p role="alert" className="rounded-xl border border-amber-400 bg-amber-50 p-3 text-sm font-semibold text-amber-900">{ojo}</p>}
            {ejemplo && <p role="status" className="rounded-xl bg-secondary p-3 text-sm font-semibold text-primary">Te pusimos un ejemplo. Cambia lo que no sea de tu puesto.</p>}
      <label className="block"><span className={rotulo}>Ubicación</span><select required value={f.lugares[0]} onChange={(e) => cambiarPrincipal(e.target.value)} className={caja}>{provincias.slice(1).map((p) => (<option key={p}>{p}</option>))}</select></label>
      <div className="-mt-2">
        {f.lugares.length > 1 && (
          <ul aria-label="Otras provincias de esta vacante" className="mb-2 flex flex-wrap gap-2">
            {f.lugares.slice(1).map((p) => (
              <li key={p} className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 py-1 pl-3 pr-1 text-sm font-semibold text-primary">
                {p}
                <button type="button" onClick={() => quitarLugar(p)} aria-label={`Quitar ${p}`} className="grid size-6 place-items-center rounded-full text-base leading-none hover:bg-primary/15">×</button>
              </li>
            ))}
          </ul>
        )}
        {f.lugares.length < MAX_LUGARES && (
          <select value="" onChange={(e) => agregarLugar(e.target.value)} aria-label="Agregar otra provincia" className="w-full rounded-xl border border-dashed border-border bg-surface px-4 py-2.5 text-sm font-semibold text-primary outline-none focus:border-primary">
            <option value="">+ ¿También en otra provincia? Agrégala</option>
            {provincias.slice(1).filter((p) => !f.lugares.includes(p)).map((p) => (<option key={p} value={p}>{p}</option>))}
          </select>
        )}
        {f.lugares.length > 1 && <p className="mt-1.5 text-xs text-muted-foreground">Tu vacante saldrá en {f.lugares.length} provincias.</p>}
      </div>
            <div>
              <label htmlFor="detalle-puesto" className={rotulo}>Detalles del puesto</label>
              <textarea id="detalle-puesto" ref={detalles} required rows={7} maxLength={8000} value={f.detalle} onChange={set("detalle")} placeholder="Escríbelo como se lo contarías a alguien: qué va a hacer, qué necesita saber, el horario, el sueldo y a dónde envía su CV." className={caja} />
              <p className="mt-2 text-sm text-muted-foreground" id="ayuda-partes">Toca lo que te falte y te lo agregamos:</p>
              <ul className="mt-2 flex flex-wrap gap-2" aria-labelledby="ayuda-partes">
                {partes.map((x) => <li key={x.id}>{x.lista
                  ? <span className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-success/12 px-3.5 text-sm font-bold text-success"><Check className="size-4" strokeWidth={3} aria-hidden="true" /> {x.t}<span className="sr-only"> (listo)</span></span>
                  : <button type="button" onClick={() => agregarParte(x.t)} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-dashed border-primary/50 px-3.5 text-sm font-bold text-primary hover:bg-primary/5"><Plus className="size-4" aria-hidden="true" /> {x.t}</button>}</li>)}
              </ul>
            </div>
          <AvisoExclusion hallazgos={revisarDiscriminacion(`${f.titulo}\n${f.detalle}`)} />
          </div>
        )}

        {paso === 3 && (
          <div key="p3" className="entra mt-4 space-y-4">
      {conf ? (
        <>
          <FormFichaConfidencial f={ficha} set={ponFicha} caja={caja} />
          {revelan.length > 0 && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm font-semibold text-destructive">Ojo: los detalles dicen «{revelan.join("», «")}». Quítalo para no revelar la empresa.</p>}
        </>
      ) : (
        <>
        <label className="block"><span className={rotulo}>Empresa</span><input required maxLength={200} autoComplete="organization" value={f.empresa} onChange={set("empresa")} placeholder="Nombre de la empresa" className={caja} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className={rotulo}>Tu nombre</span><input required maxLength={200} autoComplete="name" value={f.contacto} onChange={set("contacto")} placeholder="Nombre y apellido" className={caja} /></label>
          <label className="block"><span className={rotulo}>Teléfono <span className="font-normal text-muted-foreground">(opcional)</span></span><input maxLength={40} inputMode="tel" autoComplete="tel" value={f.telefono} onChange={set("telefono")} placeholder="809-000-0000" className={caja} /></label>
        </div>
        <label className="block"><span className={rotulo}>Tu correo</span><input required type="email" maxLength={200} autoComplete="email" value={f.correo} onChange={set("correo")} placeholder="rrhh@empresa.do" className={caja} /></label>
        </>
      )}

      <InterruptorConfidencial activo={conf} onCambio={(v) => { setConf(v); if (v) setFicha((x) => ({ ...x, empresa_real: x.empresa_real || f.empresa, responsable: x.responsable || f.contacto, telefono: x.telefono || f.telefono, correo_corporativo: x.correo_corporativo || f.correo })); }} />
            {!conf && sinContacto && <label className="flex items-start gap-3 rounded-2xl bg-[#fff6d1] p-4 text-[#3d2f00]"><input type="checkbox" checked={recibirEnCorreo} onChange={(e) => setRecibirEnCorreo(e.target.checked)} className="mt-1 size-5 shrink-0" /><span><strong>Recibir los CV en este correo.</strong> Tu vacante no dice a dónde aplicar. Si lo marcas, tu correo saldrá publicado.</span></label>}
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={f.redes} onChange={(e) => setF((x) => ({ ...x, redes: e.target.checked }))} className="mt-1 size-4" /><span>Autorizo que Enlace Laboral comparta esta vacante en sus redes (Telegram, Facebook, Instagram y WhatsApp). Es opcional y gratis.</span></label>
      <details className="rounded-xl border border-border p-3">
        <summary className="cursor-pointer text-sm font-bold">¿Tu vacante es inclusiva? Márcalo aquí <span className="font-normal text-muted-foreground">(opcional)</span>{f.compromisos.length > 0 && <span className="ml-2 rounded-full bg-success/12 px-2 py-0.5 text-xs font-bold text-success">{f.compromisos.length} marcado{f.compromisos.length > 1 ? "s" : ""}</span>}</summary>
        <p className="mt-2 text-xs text-muted-foreground">Las personas podrán encontrar tu vacante con estos filtros.</p>
        <div className="mt-2 grid gap-2">{COMPROMISOS.map((c) => { const on = f.compromisos.includes(c.id); return <label key={c.id} className="flex items-start gap-2 text-sm"><input type="checkbox" checked={on} onChange={() => setF((x) => ({ ...x, compromisos: on ? x.compromisos.filter((y) => y !== c.id) : [...x.compromisos, c.id] }))} className="mt-1 size-4" /><span><strong>{c.t}.</strong> <span className="text-muted-foreground">{c.d}</span></span></label>; })}</div>
      </details>
            <Consentimiento para="empresa" />
          </div>
        )}

        {paso > 1 && (
          <div className="mt-6 flex gap-3">
            <button type="button" onClick={() => irA(paso === 3 ? 2 : 1)} disabled={enviando} className="inline-flex min-h-14 items-center gap-2 rounded-2xl border border-border px-4 font-bold hover:border-primary sm:px-5"><ArrowLeft className="size-5" aria-hidden="true" /><span className="sr-only sm:not-sr-only">Atrás</span></button>
            <button type="submit" disabled={enviando} className={boton}>{paso === 2 ? <>Continuar <ArrowRight className="size-5" aria-hidden="true" /></> : enviando ? "Enviando…" : "Publicar gratis"}</button>
          </div>
        )}
        {paso === 3 && <p className="mt-3 text-center text-sm text-muted-foreground">La revisamos y te avisamos al correo que indiques.</p>}
      </form>

      <VistaPrevia titulo={f.titulo} empresa={conf ? "Empresa confidencial" : f.empresa} lugares={f.lugares} detalle={f.detalle} partes={partes} />
    </div>
  );
}

const EJEMPLOS = PLANTILLAS_VACANTE.filter((t) => /^(?:Cajera|Vendedor|Chofer|Auxiliar de almac)/.test(t.puesto)).slice(0, 4);

/** Lo que un candidato busca en una vacante, y si ya está escrito. Un rótulo vacío («Horario:») no cuenta. */
function partesDe(texto: string) {
  const t = texto.replace(/^[^\S\n]*(?:funciones|requisitos|horario|sueldo|c[óo]mo aplicar)[^\S\n]*:[^\S\n]*$(?!\n[^\S\n]*[-•*\p{L}\d])/gimu, "");
  return [
    { id: "funciones", t: "Funciones", lista: /funciones|responsabilidades|tareas|^\s*[-•*]\s*\p{L}+(?:ar|er|ir)\b/imu.test(t) },
    { id: "requisitos", t: "Requisitos", lista: /requisitos|requerimos|experiencia|bachiller|licenciad|t[ée]cnic|conocimiento/i.test(t) },
    { id: "horario", t: "Horario", lista: /horario|turnos?\b|lunes|jornada|\d\s*(?:a\.?\s?m|p\.?\s?m)\b/i.test(t) },
    { id: "sueldo", t: "Sueldo", lista: /(?:RD\s*\$|US\s*\$|\$)\s*\d|(?:sueldo|salario)[^\n]{0,30}\d/i.test(t) },
    { id: "aplicar", t: "Cómo aplicar", lista: /[\w.+-]+@[\w-]+\.\w+|8[024]9[\s.)-]*\d{3}[\s.-]*\d{4}|https?:\/\/|www\./i.test(t) },
  ];
}

/** La vacante armándose mientras la empresa escribe: así la verán los candidatos. */
function VistaPrevia({ titulo, empresa, lugares, detalle, partes }: { titulo: string; empresa: string; lugares: string[]; detalle: string; partes: ReturnType<typeof partesDe> }) {
  const sueldo = /(?:RD\s*\$|US\s*\$|\$)\s*\d[\d,.]*\d(?:\s*(?:a|-|–)\s*(?:RD\s*\$|US\s*\$|\$)?\s*\d[\d,.]*\d)?/i.exec(detalle)?.[0];
  const listas = partes.filter((x) => x.lista).length;
  const resumen = detalle.split("\n").map((l) => l.replace(/^\s*[-•*]\s*/, "").trim()).find((l) => l.length > 12);
  // El ícono se arma cuando terminan de escribir el nombre: con cada letra cambiaría de siglas y de color.
  const [conIcono, setConIcono] = useState(empresa);
  useEffect(() => { const t = setTimeout(() => setConIcono(empresa), 500); return () => clearTimeout(t); }, [empresa]);
  return (
    <aside aria-label="Vista previa de tu vacante" className={`mx-auto w-full max-w-md lg:sticky lg:top-24 lg:block ${titulo.trim() ? "" : "hidden"}`}>
      <p className="mb-3 font-bold text-white/90">Así la verán los candidatos</p>
      <div className={`overflow-hidden rounded-3xl bg-white text-foreground shadow-[0_40px_80px_-30px_rgba(0,0,0,.7)] transition-transform duration-700 ${titulo.trim() ? "" : "lg:rotate-2"}`}>
        <div className="h-2 bg-[#ffd84d]" aria-hidden="true" />
        <div className="p-6">
          <div className="flex items-start gap-3.5">
            <EmpresaAvatar nombre={conIcono.trim() || "Empresa"} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-muted-foreground">{empresa.trim() || "Tu empresa"}</p>
              <p className={`mt-0.5 line-clamp-3 break-words font-display text-xl font-extrabold leading-tight tracking-tight ${titulo.trim() ? "" : "text-muted-foreground"}`}>{titulo.trim() || "Tu puesto aquí"}</p>
            </div>
          </div>
          {sueldo && <p key={sueldo} className="entra mt-4 font-display text-xl font-bold text-success">{sueldo}</p>}
          <p className="mt-4 flex items-start gap-1.5 text-sm text-foreground/80"><MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" /> {lugares.join(", ")}</p>
          {resumen ? <p className="mt-3 line-clamp-3 break-words text-[15px] leading-relaxed text-muted-foreground">{resumen}</p> : <div className="mt-4 space-y-2" aria-hidden="true"><span className="block h-2.5 rounded-full bg-secondary" /><span className="block h-2.5 w-4/5 rounded-full bg-secondary" /></div>}
          <div aria-hidden="true" className="btn-aplicar mt-5 grid h-12 place-items-center rounded-xl">Aplicar</div>
        </div>
        <div className="border-t border-border bg-background px-6 py-4">
          <p className="text-sm font-bold">{listas === partes.length ? "Tu vacante lo dice todo" : listas === 0 ? "Se va armando mientras escribes" : `Tu vacante ya dice ${listas} de ${partes.length} cosas clave`}</p>
          <div className="mt-2 flex gap-1.5" aria-hidden="true">{partes.map((x, i) => <span key={x.id} className={`h-2 flex-1 rounded-full transition-colors duration-500 ${i < listas ? "bg-success" : "bg-border"}`} />)}</div>
        </div>
      </div>
    </aside>
  );
}
