import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Briefcase, Building2, ChevronRight, KeyRound, LifeBuoy, Loader2, MailQuestion, MessageCircle, Repeat2, UserRound } from "lucide-react";

import { Consentimiento } from "@/components/site/Consentimiento";
import { supabase } from "@/integrations/supabase/client";
import { CORREO_EMPRESAS, CORREO_INFO } from "@/lib/vacantes";

export type TipoCuentaAcceso = "empresa" | "candidato";

/**
 * Selector grande y visible de tipo de cuenta, arriba de /auth (empresa) y /cuenta (candidato).
 * Kim (29 nov): «debe quedar súper claro qué es cuenta de empresa y qué es de candidato».
 */
export function SelectorTipoCuenta({ actual }: { actual: TipoCuentaAcceso }) {
  const op = [
    { k: "candidato" as const, I: UserRound, t: "Busco empleo", d: "Cuenta de candidato · sin contraseña", color: "#0f7a43" },
    { k: "empresa" as const, I: Building2, t: "Voy a contratar", d: "Cuenta de empresa · con RNC o cédula", color: "#1d6ff2" },
  ];
  return (
    <nav aria-label="Tipo de cuenta" className="grid grid-cols-2 gap-2">
      {op.map((o) => {
        const si = o.k === actual;
        const contenido = (
          <>
            <span className="grid size-9 shrink-0 place-items-center rounded-xl text-white" style={{ background: si ? o.color : "var(--muted-foreground)" }}><o.I className="size-5" aria-hidden="true" /></span>
            <span className="min-w-0 text-left">
              <span className="block text-sm font-extrabold leading-tight">{o.t}</span>
              <span className="mt-0.5 block text-[11px] leading-tight text-muted-foreground">{o.d}</span>
            </span>
          </>
        );
        const base = "flex items-center gap-2.5 rounded-2xl border-2 p-2.5 transition-all";
        return si ? (
          <div key={o.k} aria-current="page" className={`${base} bg-surface shadow-sm`} style={{ borderColor: o.color }}>{contenido}</div>
        ) : (
          o.k === "empresa"
            ? <Link key={o.k} to="/auth" search={{ modo: "registro" }} className={`${base} border-border opacity-75 hover:border-foreground/30 hover:opacity-100`}>{contenido}</Link>
            : <Link key={o.k} to="/cuenta" className={`${base} border-border opacity-75 hover:border-foreground/30 hover:opacity-100`}>{contenido}</Link>
        );
      })}
    </nav>
  );
}

/** Sello que se repite en el título del formulario para que nadie se confunda de cuenta. */
export function SelloCuenta({ para }: { para: TipoCuentaAcceso }) {
  const e = para === "empresa";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider ${e ? "bg-[#1d6ff2]/10 text-[#1557c4]" : "bg-[#0f7a43]/10 text-[#0f7a43]"}`}>
      {e ? <Briefcase className="size-3.5" aria-hidden="true" /> : <UserRound className="size-3.5" aria-hidden="true" />}
      {e ? "Cuenta de empresa" : "Cuenta de candidato"}
    </span>
  );
}

type Motivo = "acceso" | "cuenta_equivocada" | "ayuda";
type Vista = "menu" | "sinclave" | "correo" | Motivo | "hecho";

/**
 * «¿Problemas para entrar?»: atajos (olvidé mi contraseña, no me llega el correo, me equivoqué de cuenta)
 * y un formulario corto que llega a Admin → Empresas › Mensajes y al aviso del Inicio (tabla solicitudes_datos).
 */
export function AyudaAcceso({ para, correo = "", onOlvido }: { para: TipoCuentaAcceso; correo?: string; onOlvido?: () => void }) {
  const [abierto, setAbierto] = useState(false);
  const [vista, setVista] = useState<Vista>("menu");
  const empresa = para === "empresa";

  const opciones: { I: typeof KeyRound; t: string; d: string; ir: () => void }[] = [
    empresa
      ? { I: KeyRound, t: "Olvidé mi contraseña", d: "Te enviamos un enlace para crear una nueva.", ir: () => { setAbierto(false); onOlvido?.(); } }
      : { I: KeyRound, t: "No recuerdo mi contraseña", d: "La cuenta de candidato no usa contraseña.", ir: () => setVista("sinclave") },
    { I: MailQuestion, t: empresa ? "No me llega el correo de confirmación" : "No me llega el código", d: "Qué revisar y cómo pedirnos ayuda.", ir: () => setVista("correo") },
    { I: Repeat2, t: empresa ? "Creé una cuenta de candidato y soy empresa" : "Creé una cuenta de empresa y busco empleo", d: "Te ayudamos a pasarte a la cuenta correcta.", ir: () => setVista("cuenta_equivocada") },
    { I: MessageCircle, t: "Otro problema con mi cuenta", d: "Escríbenos y te respondemos nosotros.", ir: () => setVista("ayuda") },
  ];

  if (!abierto) {
    return (
      <button type="button" onClick={() => { setAbierto(true); setVista("menu"); }} className="mx-auto mt-6 flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm font-bold text-foreground shadow-sm hover:border-primary">
        <LifeBuoy className="size-4 text-primary" aria-hidden="true" /> ¿Problemas para entrar? Te ayudamos
      </button>
    );
  }

  const volver = <button type="button" onClick={() => setVista("menu")} className="mb-3 inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground"><ArrowLeft className="size-3.5" /> Otras opciones</button>;

  return (
    <section aria-label="Ayuda para entrar" className="fx-paso mt-6 rounded-2xl border border-border bg-surface p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-extrabold"><LifeBuoy className="size-5 text-primary" aria-hidden="true" /> Centro de ayuda</p>
        <button type="button" onClick={() => setAbierto(false)} className="text-xs font-bold text-muted-foreground hover:text-foreground">Cerrar</button>
      </div>

      {vista === "menu" && (
        <ul className="space-y-2">
          {opciones.map((o) => (
            <li key={o.t}>
              <button type="button" onClick={o.ir} className="flex w-full items-center gap-3 rounded-xl border border-border p-3 text-left hover:border-primary hover:bg-secondary/50">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><o.I className="size-5" aria-hidden="true" /></span>
                <span className="min-w-0 flex-1"><span className="block text-sm font-bold">{o.t}</span><span className="block text-xs text-muted-foreground">{o.d}</span></span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </li>
          ))}
          <li className="pt-1 text-center text-xs text-muted-foreground">También puedes escribir a <a href={`mailto:${empresa ? CORREO_EMPRESAS : CORREO_INFO}`} className="font-semibold text-primary hover:underline">{empresa ? CORREO_EMPRESAS : CORREO_INFO}</a></li>
        </ul>
      )}

      {vista === "sinclave" && (
        <div className="text-sm">
          {volver}
          <p className="font-bold">La cuenta de candidato no tiene contraseña.</p>
          <p className="mt-1 text-muted-foreground">Escribe tu correo arriba y toca «Enviarme el código». Te llega un correo de Enlace Laboral RD con un botón y un código para entrar. Es igual si ya tenías cuenta.</p>
          <p className="mt-3 text-muted-foreground">¿Te pidieron contraseña? Seguro estabas en la página de empresas. Si eres empresa, <Link to="/auth" search={{}} className="font-semibold text-primary hover:underline">entra aquí</Link>.</p>
          <button type="button" onClick={() => setVista("acceso")} className="mt-3 font-bold text-primary hover:underline">Aun así no puedo entrar → escribirles</button>
        </div>
      )}

      {vista === "correo" && (
        <div className="text-sm">
          {volver}
          <ol className="list-decimal space-y-1.5 pl-5 text-muted-foreground">
            <li>Espera hasta 5 minutos: a veces tarda.</li>
            <li>Busca en «Spam», «Promociones» o «Correo no deseado» un correo de <b className="text-foreground">Enlace Laboral RD</b>.</li>
            <li>Revisa que el correo esté bien escrito (por ejemplo, gmail.com y no gmial.com).</li>
            <li>Toca «Reenviar el correo» una sola vez y espera un minuto.</li>
          </ol>
          <button type="button" onClick={() => setVista("acceso")} className="mt-3 font-bold text-primary hover:underline">Ya hice todo y no llega → escribirles</button>
        </div>
      )}

      {(vista === "acceso" || vista === "cuenta_equivocada" || vista === "ayuda") && (
        <>{volver}<Formulario motivo={vista} para={para} correo={correo} onListo={() => setVista("hecho")} /></>
      )}

      {vista === "hecho" && (
        <div className="rounded-xl bg-success/10 p-4 text-sm">
          <p className="font-bold text-success">Recibido. Ya nos llegó tu mensaje.</p>
          <p className="mt-1 text-muted-foreground">Una persona del equipo te responde al correo o WhatsApp que dejaste, normalmente en menos de 24 horas laborables. Nunca te vamos a pedir tu contraseña ni dinero.</p>
        </div>
      )}
    </section>
  );
}

function Formulario({ motivo, para, correo, onListo }: { motivo: Motivo; para: TipoCuentaAcceso; correo: string; onListo: () => void }) {
  const [nombre, setNombre] = useState("");
  const [contacto, setContacto] = useState(correo.trim());
  const [detalle, setDetalle] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titulo = { acceso: "No puedo entrar a mi cuenta", cuenta_equivocada: "Me registré en la cuenta equivocada", ayuda: "Otro problema con mi cuenta" }[motivo];
  const pista = {
    acceso: "Ej.: no me llega el correo, el enlace dice que venció, me dice que el correo ya tiene cuenta…",
    cuenta_equivocada: para === "empresa" ? "Ej.: mi correo quedó como candidato y necesito publicar vacantes para mi empresa." : "Ej.: creé una cuenta de empresa por error y lo que quiero es buscar empleo.",
    ayuda: "Cuéntanos qué pasó y en qué pantalla.",
  }[motivo];
  const caja = "mt-1 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm font-normal outline-none focus:border-primary";

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null);
    if (nombre.trim().length < 2) return setError("Escribe tu nombre.");
    if (contacto.trim().length < 5) return setError("Escribe tu correo o WhatsApp para poder responderte.");
    if (detalle.trim().length < 10) return setError("Cuéntanos un poco más (al menos una línea).");
    setEnviando(true);
    const pagina = typeof window !== "undefined" ? window.location.pathname + window.location.search : "";
    const { error: err } = await supabase.from("solicitudes_datos").insert({
      tipo: motivo, cuenta: para, nombre: nombre.trim(), contacto: contacto.trim(),
      detalle: `${detalle.trim()}\n\n— Enviado desde ${pagina || "acceso"}${correo.trim() && correo.trim() !== contacto.trim() ? ` · correo escrito en el formulario: ${correo.trim()}` : ""}`.slice(0, 2000),
    });
    setEnviando(false);
    if (err) return setError(err.message.includes("tráfico") ? err.message.replace(/^.*?(Mucho tráfico)/, "$1") : "No se pudo enviar. Revisa tu internet e intenta otra vez.");
    onListo();
  };

  return (
    <form onSubmit={(e) => void enviar(e)} noValidate className="space-y-3">
      <p className="font-bold">{titulo}</p>
      <label className="block text-xs font-bold">Tu nombre<input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={150} autoComplete="name" className={caja} /></label>
      <label className="block text-xs font-bold">Correo o WhatsApp donde te respondemos<input value={contacto} onChange={(e) => setContacto(e.target.value)} maxLength={200} autoComplete="email" className={caja} /></label>
      <label className="block text-xs font-bold">¿Qué pasó?<textarea value={detalle} onChange={(e) => setDetalle(e.target.value)} rows={3} maxLength={1700} placeholder={pista} className={caja} /></label>
      <p className="text-[11px] text-muted-foreground">No escribas tu contraseña aquí. Nunca te la vamos a pedir.</p>
      <Consentimiento para="aliado" />
      {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}
      <button type="submit" disabled={enviando} className="fx-btn flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1d6ff2] to-[#1557c4] text-sm font-bold text-white disabled:opacity-70">{enviando && <Loader2 className="size-4 animate-spin" />} Enviar al equipo de Enlace</button>
    </form>
  );
}
