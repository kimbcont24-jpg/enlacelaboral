import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Clock, ExternalLink, Loader2, MailCheck, ShieldCheck, XCircle } from "lucide-react";
import { toast } from "sonner";

import { usePanel } from "@/components/panel/contexto";
import { supabase } from "@/integrations/supabase/client";
import { borrarReclamo, leerReclamo, MENSAJE_RECLAMO } from "@/lib/motivar-empresas";

/**
 * «Reclamar mi empresa» con tres llaves (29 nov 2026):
 * 1) quién eres (nombre, cargo, WhatsApp, LinkedIn), 2) qué empresa (RNC de la cuenta) y 3) prueba del vínculo
 * (código al correo con el dominio de la empresa; si no hay, Kim valida por LinkedIn y WhatsApp).
 * La empresa siempre sabe en qué va su solicitud.
 */

type Mio = {
  solicitud: string; slug: string; perfil: string; estado: string; correo_trabajo: string | null; dominio: string | null;
  verificado: boolean; codigo_activo: boolean | null; enviados: number; gracia_hasta: string | null; motivo: string | null;
};

export const CARGOS: [string, string][] = [
  ["dueno", "Dueño(a) o socio(a)"],
  ["gerencia", "Gerencia general"],
  ["gestion_humana", "Gestión Humana / RR.HH."],
  ["reclutamiento", "Reclutamiento y selección"],
  ["otro", "Otro cargo"],
];

const ERRORES: Record<string, string> = {
  ...MENSAJE_RECLAMO,
  persona: "Escribe tu nombre y apellido.",
  cargo: "Elige tu cargo (si es «Otro», escríbelo).",
  telefono: "Escribe un teléfono o WhatsApp válido, con código de área.",
  linkedin: "El enlace de LinkedIn debe ser de un perfil personal (linkedin.com/in/…).",
  correo: "Ese correo no parece válido.",
  declaracion: "Marca la casilla para confirmar que representas a la empresa.",
  ya_tuya: "Ese perfil ya está unido a tu cuenta.",
  limite: "Hiciste varias solicitudes este mes. Escríbenos a info@enlacelaboralrd.com.",
  sesion: "Vuelve a entrar a tu cuenta.",
};

async function pedirCodigo(): Promise<string> {
  const { data: s } = await supabase.auth.getSession();
  const token = s.session?.access_token;
  if (!token) return "sesion";
  try {
    const r = await fetch("/api/reclamo-codigo", { method: "POST", headers: { authorization: `Bearer ${token}` } });
    const j = (await r.json().catch(() => ({}))) as { estado?: string };
    return j.estado ?? (r.ok ? "ok" : "fallo");
  } catch { return "fallo"; }
}

const MSJ_CODIGO: Record<string, string> = {
  ok: "Te enviamos un código de 6 dígitos. Revisa tu correo (y la carpeta de spam).",
  espera: "Espera un minuto antes de pedir otro código.",
  limite: "Ya pediste varios códigos. Te contactaremos por WhatsApp para validar.",
  ya_verificado: "Tu correo ya está confirmado.",
  sin_proveedor: "El envío de correos no está disponible ahora. Te contactaremos por WhatsApp.",
  fallo: "No se pudo enviar el código. Intenta en un momento.",
};

export function EstadoReclamo() {
  const p = usePanel();
  const [mio, setMio] = useState<Mio | null | undefined>(undefined);
  const local = leerReclamo();
  const cargar = useCallback(async () => {
    const { data } = await supabase.rpc("reclamo_mio" as never);
    setMio((data as Mio | null) ?? null);
  }, []);
  useEffect(() => { void cargar(); }, [cargar, p.solicitudes.length]);

  if (mio === undefined) return null;
  const pendiente = mio && (mio.estado === "nueva" || mio.estado === "contactada");
  // Llegó desde «Reclamar mi empresa» en un perfil y no tiene otra solicitud abierta: se piden los datos.
  if (local && !pendiente && !(mio?.estado === "pagada" && mio.slug === local.slug)) {
    if (!p.yo.dueno) {
      return <p className="mb-5 rounded-2xl border border-border bg-surface p-4 text-sm">Para reclamar el perfil de <b>{local.nombre || "tu empresa"}</b>, entra con la cuenta principal de la empresa (la persona que la registró).</p>;
    }
    return <FormReclamo slug={local.slug} perfil={local.nombre} onListo={() => { borrarReclamo(); void cargar(); void p.recargar(); }} onCancelar={() => { borrarReclamo(); setMio((m) => (m === undefined ? null : m)); void cargar(); }} />;
  }
  if (!mio) return null;
  const perfil = mio.perfil || mio.slug;

  if (mio.estado === "pagada") {
    const gracia = mio.gracia_hasta && new Date(mio.gracia_hasta) > new Date() ? new Date(mio.gracia_hasta) : null;
    return (
      <p className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border border-success/30 bg-success/8 p-4 text-sm">
        <BadgeCheck className="size-5 shrink-0 text-success" aria-hidden="true" />
        <span className="min-w-0 flex-1"><b>El perfil de {perfil} ya está unido a tu cuenta.</b> Lo que pongas en «Mi empresa» sale en tu página pública.{gracia ? ` Podrás responder opiniones desde el ${gracia.toLocaleString("es-DO", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })} (72 horas de seguridad).` : " Ya puedes responder las opiniones."}</span>
        <a href={`/empresa/${mio.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-[#1557c4]">Ver mi perfil <ExternalLink className="size-3.5" /></a>
      </p>
    );
  }
  if (mio.estado === "descartada") {
    return (
      <p className="mb-5 flex items-start gap-2 rounded-2xl border border-border bg-surface p-4 text-sm">
        <XCircle className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span>No pudimos confirmar que esta cuenta representa a <b>{perfil}</b>, así que el perfil no se unió.{mio.motivo ? <> Motivo: {mio.motivo}.</> : null} Si trabajas ahí, escríbenos desde el correo de la empresa a <a href="mailto:info@enlacelaboralrd.com" className="font-bold text-[#1557c4]">info@enlacelaboralrd.com</a> y lo revisamos.</span>
      </p>
    );
  }
  return (
    <div className="mb-5 space-y-3 rounded-2xl border border-[#c27803]/30 bg-[#c27803]/8 p-4 text-sm">
      <p className="flex items-start gap-2">
        <Clock className="mt-0.5 size-5 shrink-0 text-[#8a5200]" aria-hidden="true" />
        <span><b>Estamos revisando tu solicitud para el perfil de {perfil}.</b> Confirmamos tu RNC en la DGII y que trabajas en la empresa. {mio.verificado ? "Tu correo de la empresa ya está confirmado: eso acelera la revisión." : "Es posible que te escribamos por WhatsApp para validar algún dato."} Mientras tanto puedes publicar vacantes con normalidad.</span>
      </p>
      {mio.correo_trabajo && !mio.verificado && <Codigo correo={mio.correo_trabajo} activo={!!mio.codigo_activo} enviados={mio.enviados} onListo={() => void cargar()} />}
    </div>
  );
}

function Codigo({ correo, activo, enviados, onListo }: { correo: string; activo: boolean; enviados: number; onListo: () => void }) {
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState<"" | "enviar" | "verificar">("");
  const enviar = async () => {
    setOcupado("enviar");
    const k = await pedirCodigo();
    setOcupado("");
    (k === "ok" ? toast.success : toast.info)(MSJ_CODIGO[k] ?? MSJ_CODIGO["fallo"]!);
    if (k === "ok") onListo();
  };
  const verificar = async () => {
    setOcupado("verificar");
    const { data } = await supabase.rpc("reclamo_verificar_codigo" as never, { p_codigo: codigo } as never);
    setOcupado("");
    const k = String(data ?? "");
    if (k === "ok") { toast.success("Correo confirmado. Ya casi: revisamos y te avisamos aquí."); onListo(); return; }
    toast.error({ mal: "Ese código no es. Revísalo e intenta otra vez.", vencido: "El código venció. Pide uno nuevo.", intentos: "Demasiados intentos. Pide un código nuevo.", sin_codigo: "Primero pide el código." }[k] ?? "No se pudo confirmar.");
  };
  return (
    <div className="rounded-xl border border-border bg-white p-3">
      <p className="flex items-center gap-2 font-bold"><MailCheck className="size-4 text-[#1d6ff2]" /> Confirma tu correo de la empresa: {correo}</p>
      <p className="mt-1 text-xs text-muted-foreground">Te enviamos un código de 6 dígitos. Con eso probamos que trabajas ahí y la revisión es más rápida.</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {(activo || enviados > 0) && (
          <>
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))} placeholder="000000" aria-label="Código de 6 dígitos" className="h-10 w-32 rounded-lg border border-border px-3 text-center font-mono text-lg tracking-widest outline-none focus:border-primary" />
            <button type="button" disabled={codigo.length !== 6 || !!ocupado} onClick={() => void verificar()} className="btn-aplicar inline-flex h-10 items-center gap-1.5 rounded-lg px-4 text-sm disabled:opacity-50">{ocupado === "verificar" && <Loader2 className="size-4 animate-spin" />} Confirmar</button>
          </>
        )}
        <button type="button" disabled={!!ocupado} onClick={() => void enviar()} className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border px-4 text-sm font-bold hover:bg-secondary">{ocupado === "enviar" && <Loader2 className="size-4 animate-spin" />} {enviados > 0 ? "Enviar otro código" : "Enviarme el código"}</button>
      </div>
    </div>
  );
}

function FormReclamo({ slug, perfil, onListo, onCancelar }: { slug: string; perfil: string; onListo: () => void; onCancelar: () => void }) {
  const p = usePanel();
  const [f, setF] = useState({ persona: p.empresa.contacto_nombre ?? "", cargo: "", cargo_otro: "", telefono: p.empresa.contacto_telefono ?? "", linkedin: "", correo: "", declara: false });
  const [enviando, setEnviando] = useState(false);
  const caja = "mt-1 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 font-normal outline-none focus:border-primary";
  const personal = /@(gmail|hotmail|outlook|live|yahoo|icloud|aol|protonmail|msn)\./i.test(f.correo);
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.declara) return void toast.error(ERRORES["declaracion"]);
    setEnviando(true);
    const { data, error } = await supabase.rpc("reclamar_perfil" as never, {
      p_slug: slug, p_persona: f.persona, p_cargo: f.cargo, p_cargo_otro: f.cargo === "otro" ? f.cargo_otro : null,
      p_telefono: f.telefono, p_linkedin: f.linkedin || null, p_correo_trabajo: f.correo || null, p_declara: f.declara,
    } as never);
    const r = (data ?? {}) as { estado?: string; codigo?: boolean };
    if (error || r.estado !== "ok") {
      setEnviando(false);
      return void toast.error(ERRORES[r.estado ?? ""] ?? "No se pudo enviar. Intenta otra vez.");
    }
    if (r.codigo) {
      const k = await pedirCodigo();
      toast.success("Solicitud enviada", { description: k === "ok" ? MSJ_CODIGO["ok"] : "La revisamos y te avisamos aquí.", duration: 9000 });
    } else {
      toast.success("Solicitud enviada", { description: "La revisamos con tu RNC y tus datos de contacto. Puede que te escribamos por WhatsApp.", duration: 9000 });
    }
    setEnviando(false);
    onListo();
  };
  return (
    <form onSubmit={(e) => void enviar(e)} className="mb-5 space-y-3 rounded-2xl border-2 border-[#1d6ff2]/30 bg-surface p-5 text-sm">
      <div className="flex items-start gap-2">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-[#1d6ff2]" aria-hidden="true" />
        <div>
          <p className="font-display text-lg font-bold leading-tight">Reclamar el perfil de {perfil || "tu empresa"}</p>
          <p className="mt-1 text-muted-foreground">Para proteger a la empresa y a los candidatos, solo unimos el perfil a quien la representa: dueños, gerencia, Gestión Humana o reclutamiento. Revisamos cada solicitud a mano.</p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block font-bold">Tu nombre y apellido<input required minLength={3} maxLength={120} value={f.persona} onChange={(e) => setF({ ...f, persona: e.target.value })} className={caja} autoComplete="name" /></label>
        <label className="block font-bold">Tu cargo en la empresa
          <select required value={f.cargo} onChange={(e) => setF({ ...f, cargo: e.target.value })} className={caja}>
            <option value="" disabled>Elige…</option>
            {CARGOS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        {f.cargo === "otro" && <label className="block font-bold sm:col-span-2">¿Cuál es tu cargo?<input required minLength={3} maxLength={80} value={f.cargo_otro} onChange={(e) => setF({ ...f, cargo_otro: e.target.value })} className={caja} /><span className="mt-1 block text-xs font-normal text-[#7a5600]">Con otro cargo te pediremos una autorización de Gestión Humana o de la gerencia.</span></label>}
        <label className="block font-bold">Teléfono o WhatsApp<input required inputMode="tel" maxLength={20} value={f.telefono} onChange={(e) => setF({ ...f, telefono: e.target.value })} placeholder="809 555 1234" className={caja} autoComplete="tel" /></label>
        <label className="block font-bold">Tu perfil de LinkedIn <span className="font-normal text-muted-foreground">(recomendado)</span><input maxLength={200} value={f.linkedin} onChange={(e) => setF({ ...f, linkedin: e.target.value })} placeholder="linkedin.com/in/tu-nombre" className={caja} /></label>
        <label className="block font-bold sm:col-span-2">Tu correo de la empresa <span className="font-normal text-muted-foreground">(si tienes)</span>
          <input type="email" maxLength={150} value={f.correo} onChange={(e) => setF({ ...f, correo: e.target.value.trim() })} placeholder="nombre@tuempresa.com" className={caja} autoComplete="email" />
          <span className={`mt-1 block text-xs font-normal ${personal ? "text-[#7a5600]" : "text-muted-foreground"}`}>{personal ? "Un correo personal (Gmail, Hotmail…) no prueba el vínculo; no pasa nada: te validamos por LinkedIn y WhatsApp." : "Si es del dominio de tu empresa, te enviamos un código de 6 dígitos y la revisión es más rápida."}</span>
        </label>
      </div>
      <label className="flex items-start gap-2 rounded-xl bg-muted/50 p-3">
        <input type="checkbox" checked={f.declara} onChange={(e) => setF({ ...f, declara: e.target.checked })} className="mt-0.5 size-4 accent-[#1d6ff2]" />
        <span>Declaro que trabajo en <b>{perfil || "esta empresa"}</b>, que estoy autorizado(a) a manejar su perfil y que los datos son reales. Sé que Enlace puede contactarme o contactar a la empresa para confirmarlo y quitar el acceso si no es así.</span>
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button type="submit" disabled={enviando} className="btn-aplicar inline-flex h-11 items-center gap-2 rounded-full px-6">{enviando && <Loader2 className="size-4 animate-spin" />} Enviar solicitud</button>
        <button type="button" onClick={onCancelar} className="h-11 rounded-full px-4 font-bold text-muted-foreground hover:bg-secondary">Ahora no</button>
      </div>
    </form>
  );
}
