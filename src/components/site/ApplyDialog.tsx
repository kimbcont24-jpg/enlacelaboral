import { contarHuecos } from "@/lib/cv-huecos";
import { SigueInstagram } from "@/components/site/SigueInstagram";
import { PreguntaSemana } from "@/components/site/PreguntaSemana";
import { GuardarNube } from "@/components/site/GuardarNube";
import { ActivarPerfilRapido } from "@/components/site/EnlaceTalento";
import { AvisosTelefono } from "@/components/site/AvisosTelefono";
import { refrescarPush } from "@/lib/push";
import { anotarAplicacion, nuevaAplicacionId } from "@/lib/mis-aplicaciones";
import { useNube } from "@/lib/nube";
import { EspacioMarca } from "@/components/site/EspacioMarca";
import { Consentimiento } from "@/components/site/Consentimiento";
import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarPlus, CheckCircle2, ChevronDown, Copy, ExternalLink, FileText, Loader2, Mail, MessageCircle, ShieldCheck, X } from "lucide-react";

import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { ContactoDirecto } from "@/components/site/ContactoDirecto";
import { supabase } from "@/integrations/supabase/client";
import { cvCompleto, leerCV, textoCV, type CV } from "@/lib/cv";
import { InsigniaVacante } from "@/components/insignias/InsigniaVacante";
import { insigniasDe, textoInsignias, type Insignia } from "@/lib/insignias";
import { correoAplicacion, enlaceConMensaje, mensajeAplicacion, viaAplicar } from "@/lib/mensajes";
import { usePostulaciones } from "@/lib/postulaciones";
import { responder } from "@/lib/preguntas";
import { medirPaso, viaDeEnlace } from "@/lib/embudo";
import { conLimite, deLaEmpresa, enlaceAplicar, type Vacante } from "@/lib/vacantes";
import { useParecidas } from "@/lib/parecidas";

/** Lo que la persona escribió la última vez: la próxima aplicación ya sale rellena. */
const CLAVE_DATOS = "enlace-aplicante";
type Datos = { nombre: string; contacto: string; correo?: string };
const leerDatos = (): Datos => {
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE_DATOS) ?? "null") as Partial<Datos> | null;
    return { nombre: typeof v?.nombre === "string" ? v.nombre : "", contacto: typeof v?.contacto === "string" ? v.contacto : "", correo: typeof v?.correo === "string" ? v.correo : "" };
  } catch { return { nombre: "", contacto: "" }; }
};
const guardarDatos = (d: Datos) => { try { localStorage.setItem(CLAVE_DATOS, JSON.stringify(d)); } catch { /* sin almacenamiento */ } };

const campo = "w-full rounded-xl border border-border bg-background px-4 py-3.5 text-base outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20";
const botonGrande = "btn-aplicar flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-lg disabled:opacity-70";

type Estado = "listo" | "enviando" | "enviado";
type Entrega = "empresa" | "guardada";

export function ApplyDialog({ job, onClose, onCambiar }: { job: Vacante | null; onClose: () => void; onCambiar: (j: Vacante) => void }) {
  const [estado, setEstado] = useState<Estado>("listo");
  const [nombre, setNombre] = useState("");
  const [contacto, setContacto] = useState("");
  const [correoAviso, setCorreoAviso] = useState("");
  const nube = useNube();
  const conCuenta = !!nube.correo && !nube.empresa;
  /** Solo las vacantes que la empresa maneja en su panel generan avisos de etapa: ahí sí podemos prometerlo. */
  const conAvisos = job?.fuente === "Publicada por la empresa";
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cv, setCv] = useState<CV | null>(null);
  const [insignias, setInsignias] = useState<Insignia[]>([]);
  const [incluirCv, setIncluirCv] = useState(true);
  const [texto, setTexto] = useState("");
  const [editado, setEditado] = useState(false);
  const [copiado, setCopiado] = useState<"" | "mensaje" | "cv">("");
  const [entrega, setEntrega] = useState<Entrega>("guardada");
  const [resp, setResp] = useState<Record<string, string>>({});
  const { registrar, yaAplico } = usePostulaciones();
  // «También puedes aplicar a…»: unas pocas de la misma área o provincia. Si la lista ya está en memoria sale de ahí;
  // si no, el servidor manda solo esas (antes abrir esta ventana bajaba la lista completa).
  const { otras } = useParecidas(job);

  // Cada vez que se abre una vacante: pantalla limpia y datos recordados.
  useEffect(() => {
    if (!job) return;
    setEstado("listo"); setError(null); setEditado(false); setCopiado(""); setMensaje(""); setResp({});
    const g = leerCV();
    const completo = cvCompleto(g);
    setCv(completo ? g : null);
    setInsignias(insigniasDe(g));
    const d = leerDatos();
    setNombre(d.nombre || (completo ? g.nombre : ""));
    setContacto(d.contacto || (completo ? g.telefono || g.correo : ""));
    setCorreoAviso(d.correo || g?.correo || "");
  }, [job]);

  useEffect(() => {
    if (!job) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = antes; };
  }, [job, onClose]);

  // Al aplicar, Nexa celebra con la persona (confeti y una palabra de ánimo).
  useEffect(() => {
    if (estado === "enviado") window.dispatchEvent(new Event("nexa:celebrar"));
  }, [estado]);

  // El mensaje se arma solo con el nombre y el CV, hasta que la persona lo edite.
  useEffect(() => {
    if (job && !editado) setTexto(viaAplicar(job).clave === "correo" ? correoAplicacion(job, cv, { nombre, contacto }).cuerpo : mensajeAplicacion(job, nombre, cv));
  }, [job, nombre, contacto, cv, editado]);

  const parecidas = useMemo(() => {
    if (!job) return [];
    return otras.filter((j) => !yaAplico(j.id)).slice(0, 3);
  }, [otras, job, yaAplico]);

  if (!job) return null;

  const via = viaAplicar(job);
  const ya = yaAplico(job.id);
  const conEmpresa = job.empresa && job.empresa !== "Empresa no indicada";
  // Por correo sí cabe el CV completo en el mensaje; por WhatsApp se copia aparte.
  const textoFinal = via.clave === "correo" && cv && incluirCv ? `${texto}\n\n— Resumen de mi CV —\n${textoCV(cv)}` : texto;
  const enlace = enlaceConMensaje(job, textoFinal, via.clave === "correo" ? correoAplicacion(job, cv, { nombre, contacto }).asunto : undefined) ?? enlaceAplicar(job.aplicar);

  const copiar = async (que: "mensaje" | "cv") => {
    try {
      await navigator.clipboard.writeText(que === "cv" && cv ? textoCV(cv) : texto);
      setCopiado(que);
      setTimeout(() => setCopiado(""), 2200);
    } catch { /* sin portapapeles */ }
  };

  const contactoEsCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contacto.trim());
  const correoValido = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(correoAviso.trim());
  /** Correo al que avisamos: el de su cuenta, el que puso como contacto o el opcional. */
  const correoParaAvisos = !conAvisos ? "" : conCuenta ? nube.correo! : contactoEsCorreo ? contacto.trim() : correoValido ? correoAviso.trim() : "";
  const recordar = () => { if (nombre.trim() || contacto.trim()) guardarDatos({ nombre: nombre.trim(), contacto: contacto.trim(), correo: correoValido ? correoAviso.trim() : "" }); };

  // Abrir WhatsApp / correo / sitio: la vacante queda anotada y se muestra el siguiente paso.
  const alAbrir = () => {
    recordar();
    medirPaso("aplicar_salida", { via: via.clave === "sitio" && enlace ? viaDeEnlace(enlace.href) : via.clave, lugar: "ventana" });
    registrar(job, via.texto);
    setEstado("enviado");
  };

  const marcarAplicada = () => {
    registrar(job, "Instrucciones de la empresa");
    setEstado("enviado");
  };

  const preguntas = job.preguntas ?? [];
  const enviarFormulario = async () => {
    const falta = preguntas.find((q) => !(resp[q.id] ?? "").trim());
    if (falta) { medirPaso("aplicar_error", { via: via.clave, motivo: "pregunta sin responder" }); setError(`Responde: «${falta.texto}»`); return; }
    if (correoAviso.trim() && !correoValido && !contactoEsCorreo && !conCuenta) { medirPaso("aplicar_error", { via: via.clave, motivo: "correo mal escrito" }); setError("Revisa tu correo: parece que le falta algo (ej: nombre@gmail.com). O déjalo vacío."); return; }
    setEstado("enviando");
    setError(null);
    // Las insignias viajan siempre con la aplicación, aunque la persona no incluya su CV o todavía no lo haya hecho.
    const soloInsignias = cv && incluirCv ? "" : textoInsignias(insignias).trim();
    const cuerpo = [mensaje.trim(), soloInsignias, cv && incluirCv ? `--- CV ---\n${textoCV(cv)}` : ""].filter(Boolean).join("\n\n");
    const idAplicacion = nuevaAplicacionId();
    const fila = { id: idAplicacion, vacante_id: job.id, nombre: nombre.trim(), contacto: contacto.trim(), mensaje: cuerpo || null, ...(preguntas.length ? { respuestas: responder(preguntas, resp) } : {}), ...(conAvisos && !contactoEsCorreo && !conCuenta && correoValido ? { correo_aviso: correoAviso.trim() } : {}) };
    // Si la base principal (Lovable) no contesta, la aplicación se guarda en el respaldo (Supabase propio).
    const deNegocio = /Ya aplicaste|Demasiadas|Mucho tráfico|ya no recibe|demasiado larga|Faltan/;
    let err: { message: string } | null = null;
    // Siempre se intenta la base primero; el respaldo solo entra si este envío falló.
    let porRespaldo = false;
    let llegoRespaldo = false;
    try { err = (await conLimite(supabase.from("aplicaciones").insert(fila as never), 12000)).error; }
    catch { err = { message: "tiempo" }; }
    if (err && !deNegocio.test(err.message)) { porRespaldo = true; err = null; }
    if (porRespaldo) {
      try {
        const r = await fetch("/api/respaldo-aplicar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...fila, mensaje: cuerpo }) });
        const j = (await r.json()) as { ok?: boolean; enviado?: boolean; error?: string };
        if (j.ok) llegoRespaldo = j.enviado === true; else err = { message: j.error ?? "error" };
      } catch { err = { message: "red" }; }
    }
    if (err) {
      medirPaso("aplicar_error", { via: via.clave, motivo: /Ya aplicaste/.test(err.message) ? "ya había aplicado" : /ya no recibe/.test(err.message) ? "vacante cerrada" : /demasiado larga/.test(err.message) ? "mensaje muy largo" : /Demasiadas|Mucho tráfico/.test(err.message) ? "límite de envíos" : "falla técnica" });
      setError(/Ya aplicaste|Demasiadas|Mucho tráfico|ya no recibe|demasiado larga/.test(err.message) ? err.message.replace("Aplicación demasiado larga", "Tu mensaje es demasiado largo. Acórtalo un poco.") : "No pudimos enviar tus datos. Revisa tu internet e intenta de nuevo.");
      setEstado("listo");
      return;
    }
    recordar();
    medirPaso("aplicar_enviada", { via: via.clave });
    anotarAplicacion(idAplicacion);
    if (porRespaldo) {
      registrar(job, via.clave === "correo" ? "Aplicación desde Enlace Laboral" : "Formulario de Enlace Laboral");
      setEntrega(llegoRespaldo ? "empresa" : "guardada");
      setEstado("enviado");
      return;
    }
    void refrescarPush().catch(() => undefined);
    registrar(job, via.clave === "correo" ? "Aplicación desde Enlace Laboral" : "Formulario de Enlace Laboral");
    // Con correo de la empresa, además se lo mandamos desde aquí.
    let llego = false;
    if (via.clave === "correo") {
      try {
        const r = await fetch("/api/aplicar", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: idAplicacion, vacante_id: job.id, nombre: nombre.trim(), contacto: contacto.trim(), mensaje: cuerpo, respuestas: fila.respuestas }) });
        llego = r.ok && ((await r.json()) as { enviado?: boolean }).enviado === true;
      } catch { llego = false; }
    }
    setEntrega(llego ? "empresa" : "guardada");
    setEstado("enviado");
  };

  const IconoVia = via.clave === "whatsapp" ? MessageCircle : via.clave === "correo" ? Mail : via.clave === "formulario" ? FileText : ExternalLink;

  const formulario = (
    <form
      className="space-y-3"
      onInvalidCapture={(e) => {
        // El navegador avisa una vez por cada campo que falta: se cuenta solo el primero de cada intento.
        const campoFalta = e.target as HTMLInputElement;
        if (e.currentTarget.querySelector("input:invalid") === campoFalta) medirPaso("aplicar_error", { via: via.clave, motivo: campoFalta.name === "consentimiento" ? "sin autorizar sus datos" : campoFalta.type === "email" ? "correo mal escrito" : "faltan datos" });
      }}
      onSubmit={(e) => { e.preventDefault(); void enviarFormulario(); }}
    >
      <p className="text-sm text-muted-foreground">{via.clave === "correo" ? "Deja tus datos y te preparamos el correo para la empresa. Sin cuenta, sin costo." : "Deja tus datos y los hacemos llegar a la empresa. Sin cuenta, sin costo."}</p>
      <input required value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" placeholder="Tu nombre completo" aria-label="Tu nombre completo" className={campo} />
      <input required value={contacto} onChange={(e) => setContacto(e.target.value)} autoComplete="tel" placeholder="Tu WhatsApp o correo" aria-label="Tu WhatsApp o correo" className={campo} />
      {!conAvisos ? null : conCuenta ? (
        <p className="flex items-center gap-2 rounded-xl bg-[#1d6ff2]/[0.06] px-4 py-2.5 text-sm text-[#1557c4]"><Mail className="size-4 shrink-0" aria-hidden="true" /> Si la empresa te responde por Enlace Laboral, te llega a {nube.correo}.</p>
      ) : !contactoEsCorreo && (
        <label className="block rounded-xl bg-[#1d6ff2]/[0.06] p-3">
          <span className="flex items-center gap-1.5 text-sm font-bold text-[#0a2f5c]"><Mail className="size-4" aria-hidden="true" /> ¿A qué correo te responden? <span className="font-normal text-muted-foreground">(opcional)</span></span>
          <input type="email" value={correoAviso} onChange={(e) => setCorreoAviso(e.target.value)} autoComplete="email" inputMode="email" placeholder="Tu correo" aria-label="Tu correo para avisarte" className={`${campo} mt-2 bg-surface py-3`} />
          <span className="mt-1.5 block text-xs text-muted-foreground">Solo lo usamos para enviarte la respuesta de la empresa, sea que te llame a entrevista o que siga con otra persona.</span>
        </label>
      )}
      {preguntas.length > 0 && (
        <fieldset className="space-y-3 rounded-2xl border border-border p-4">
          <legend className="px-1 text-sm font-bold">La empresa pregunta</legend>
          {preguntas.map((q) => (
            <div key={q.id}>
              <p className="text-sm font-semibold">{q.texto}</p>
              {q.tipo === "si_no" ? (
                <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label={q.texto}>
                  {(["si", "no"] as const).map((v) => <button key={v} type="button" role="radio" aria-checked={resp[q.id] === v} onClick={() => setResp((r) => ({ ...r, [q.id]: v }))} className={`h-11 rounded-xl border text-sm font-bold transition-colors ${resp[q.id] === v ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:border-primary"}`}>{v === "si" ? "Sí" : "No"}</button>)}
                </div>
              ) : <input value={resp[q.id] ?? ""} onChange={(e) => setResp((r) => ({ ...r, [q.id]: e.target.value }))} maxLength={300} aria-label={q.texto} placeholder="Tu respuesta" className={`${campo} mt-2 py-3`} />}
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Responde con la verdad: así llegas a los puestos que sí son para ti.</p>
        </fieldset>
      )}
      {cv ? (
        <label className="flex items-start gap-2.5 rounded-xl bg-secondary px-4 py-3 text-sm"><input type="checkbox" checked={incluirCv} onChange={(e) => setIncluirCv(e.target.checked)} className="mt-0.5 size-4 accent-[var(--cta)]" /> <span>Incluir mi CV ({cv.nombre}). <Link to="/cv" onClick={onClose} className="font-semibold text-primary underline">Editarlo</Link>{incluirCv && contarHuecos(cv) > 0 && <span className="mt-1 block font-semibold text-[#8a5200]">Tu CV todavía tiene datos entre [corchetes]. Complétalos antes de enviarlo.</span>}</span></label>
      ) : <SinCv />}
      <details className="group text-sm">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 py-1 font-semibold text-primary">Agregar un mensaje <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
        <textarea value={mensaje} onChange={(e) => setMensaje(e.target.value)} rows={3} placeholder="Cuéntanos brevemente tu experiencia" aria-label="Mensaje" className={`${campo} mt-2`} />
      </details>
      <Consentimiento para="candidato" />
      {error && <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
      <button type="submit" disabled={estado === "enviando"} className={botonGrande}>
        {estado === "enviando" ? (<><Loader2 className="size-5 animate-spin" aria-hidden="true" /> Enviando…</>) : via.clave === "correo" ? "Enviar mi aplicación" : "Enviar mis datos"}
      </button>
      <p className="text-center text-xs text-muted-foreground">Al enviar, compartes tu nombre, contacto{insignias.length ? ", CV e insignias" : " y CV"} con {conEmpresa ? job.empresa : "la empresa"}.</p>
    </form>
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-foreground/60 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={`Aplicar a ${job.titulo}`} onClick={onClose}>
      <div className="entra max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[1.75rem] border border-border bg-surface px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3 shadow-[var(--shadow-lift)] sm:rounded-3xl sm:px-6 sm:pb-6 sm:pt-6" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-border sm:hidden" aria-hidden="true" />

        <div className="flex items-start gap-3">
          <EmpresaAvatar nombre={job.empresa} className="size-12 text-xl" />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-extrabold leading-tight sm:text-xl">{job.titulo}</h2>
            <p className="mt-0.5 truncate text-sm text-muted-foreground">{conEmpresa ? `${job.empresa} · ` : ""}{job.provincia}</p>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="grid size-10 shrink-0 place-items-center rounded-full border border-border text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
        </div>

        {estado === "enviado" ? (
          <Enviado job={job} via={via.clave} entrega={entrega} parecidas={parecidas} onClose={onClose} onAplicar={onCambiar} enlace={enlace} correo={correoParaAvisos} nombre={nombre} contacto={contacto} />
        ) : (
          <div className="mt-5 space-y-4">
            {/* ---------- WhatsApp o correo: un nombre y un botón ---------- */}
            {via.clave === "whatsapp" && enlace && (
              <>
                <p className="text-sm text-muted-foreground">
                  Te abrimos el chat de la empresa con el mensaje ya escrito. Solo tocas enviar.
                </p>
                <label className="block text-sm font-semibold">
                  Tu nombre <span className="font-normal text-muted-foreground">(opcional)</span>
                  <input value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" placeholder="Ej: María Pérez" className={`${campo} mt-1.5 font-normal`} />
                </label>
                <a href={enlace.href} target="_blank" rel="noopener noreferrer" onClick={alAbrir} className={botonGrande}>
                  <IconoVia className="size-5" aria-hidden="true" /> {enlace.label}
                </a>
                <details className="group rounded-xl bg-secondary/70 px-4 py-3 text-sm">
                  <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
                    Ver o cambiar el mensaje <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <textarea value={texto} onChange={(e) => { setTexto(e.target.value); setEditado(true); }} rows={5} className={`${campo} mt-3 text-sm`} aria-label="Mensaje para la empresa" />
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <button type="button" onClick={() => void copiar("mensaje")} className="inline-flex items-center gap-1.5 py-1 text-xs font-semibold text-primary hover:underline"><Copy className="size-3.5" aria-hidden="true" /> {copiado === "mensaje" ? "¡Copiado!" : "Copiar mensaje"}</button>
                    {cv && via.clave === "whatsapp" && <button type="button" onClick={() => void copiar("cv")} className="inline-flex items-center gap-1.5 py-1 text-xs font-semibold text-primary hover:underline"><Copy className="size-3.5" aria-hidden="true" /> {copiado === "cv" ? "¡Copiado!" : "Copiar mi CV"}</button>}
                  </div>
                </details>
                {!cv && <SinCv />}
              </>
            )}

            {/* ---------- Sitio de la empresa ---------- */}
            {via.clave === "sitio" && enlace && (
              <>
                <p className="text-sm text-muted-foreground">Esta empresa recibe candidatos en su propio sitio. Te llevamos directo; tu postulación queda anotada aquí para que le des seguimiento.</p>
                <a href={enlace.href} target="_blank" rel="noopener noreferrer" onClick={alAbrir} className={botonGrande}>
                  <ExternalLink className="size-5" aria-hidden="true" /> Ir al sitio de la empresa
                </a>
                {cv ? (
                  <button type="button" onClick={() => void copiar("cv")} className="flex w-full items-center justify-center gap-2 rounded-xl border border-border py-3 text-sm font-semibold hover:bg-secondary">
                    <Copy className="size-4" aria-hidden="true" /> {copiado === "cv" ? "¡CV copiado! Pégalo en su formulario" : "Copiar mi CV para pegarlo allá"}
                  </button>
                ) : <SinCv />}
              </>
            )}

            {/* ---------- Instrucciones sin enlace ---------- */}
            {via.clave === "instrucciones" && (
              <>
                <div className="rounded-2xl bg-secondary p-4 text-sm">
                  <p className="font-bold">Así aplica la empresa</p>
                  <p className="mt-1.5 whitespace-pre-line text-foreground/85 [overflow-wrap:anywhere]">{job.aplicar}</p>
                </div>
                <button type="button" onClick={marcarAplicada} className={botonGrande}><CheckCircle2 className="size-5" aria-hidden="true" /> Ya apliqué, anótala</button>
              </>
            )}

            {/* ---------- Correo: el contacto directo va primero; el formulario queda como opción ---------- */}
            {via.clave === "correo" && (
              <>
                <ContactoDirecto job={job} compacto alUsar={() => registrar(job, "Correo directo a la empresa")} />
                <details className="group rounded-xl border border-border px-4 py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold text-muted-foreground">
                    O usa el formulario de Enlace Laboral <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <div className="mt-3">{formulario}</div>
                </details>
              </>
            )}

            {/* ---------- Formulario de Enlace Laboral ---------- */}
            {via.clave === "formulario" && formulario}

            {ya && estado === "listo" && (
              <p className="rounded-xl bg-success/10 px-4 py-2.5 text-sm text-success">Ya aplicaste a esta vacante. <Link to="/guardadas" search={{ ver: "postulaciones" }} onClick={onClose} className="font-bold underline">Ver mis postulaciones</Link></p>
            )}

            <p className="flex items-start gap-2 text-xs leading-snug text-muted-foreground">
              <ShieldCheck className="mt-px size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{deLaEmpresa(job) ? "Vacante publicada por la empresa." : `Vacante compartida por Enlace Laboral${job.fuente && job.fuente !== "Enlace Laboral" && job.fuente !== "Carga masiva" ? `. Fuente: ${job.fuente}` : ""}.`} Nunca pagues dinero para ser contratado.</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function SinCv() {
  return <p className="text-sm text-muted-foreground">¿No tienes CV? <Link to="/cv" className="font-semibold text-primary underline">Hazlo gratis en 5 minutos</Link> y la próxima vez se incluye solo.</p>;
}

/**
 * Refuerzo después de aplicar. Buscar empleo desgasta: reconocer el esfuerzo (sin cifras inventadas)
 * y decir qué pasa después quita la incertidumbre del «¿y ahora qué?».
 * El recordatorio va al calendario del celular para que no dependa de acordarse.
 */
function Refuerzo({ job }: { job: Vacante }) {
  const { lista } = usePostulaciones();
  const semana = lista.filter((p) => Date.now() - new Date(p.fecha).getTime() < 7 * 864e5).length;
  const dia = new Date(Date.now() + 5 * 864e5);
  const f = (d: Date) => d.toISOString().slice(0, 10).replace(/-/g, "");
  const fin = new Date(dia.getTime() + 864e5);
  const cal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`Seguimiento: ${job.titulo}`)}&dates=${f(dia)}/${f(fin)}&details=${encodeURIComponent(`Si no te han respondido, escribe un mensaje corto de seguimiento. Lo tienes listo en ${typeof window !== "undefined" ? window.location.origin : "https://enlacelaboralrd.com"}/guardadas?ver=postulaciones`)}`;
  return (
    <div className="mt-4 rounded-xl bg-surface/80 px-4 py-3 text-left text-sm">
      <p className="font-bold text-foreground">{semana >= 2 ? `Ya diste el paso. Esta semana llevas ${semana} postulaciones, y cada una cuenta.` : "Ya diste el paso, y eso es lo más difícil."}</p>
      <p className="mt-1 text-muted-foreground">Las empresas suelen tardar unos días en responder. Si en 5 días no sabes nada, en <span className="font-semibold text-foreground">Mi búsqueda</span> te tenemos listo un mensaje de seguimiento.</p>
      <a href={cal} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"><CalendarPlus className="size-4" aria-hidden="true" /> Recuérdamelo en 5 días</a>
    </div>
  );
}

/** Pantalla final: confirma, y deja a un toque la siguiente vacante. */
function Enviado({ job, via, entrega, parecidas, onClose, onAplicar, enlace, correo, nombre, contacto }: { job: Vacante; via: string; entrega: Entrega; parecidas: Vacante[]; onClose: () => void; onAplicar: (j: Vacante) => void; enlace: { href: string; label: string } | null; correo: string; nombre: string; contacto: string }) {
  const porEnlace = (via === "formulario" || via === "correo") && job.fuente === "Publicada por la empresa";
  const externo = via === "whatsapp" || via === "sitio";
  return (
    <div className="mt-5">
      <div className="rounded-2xl border border-success/30 bg-success/10 p-5 text-center">
        <CheckCircle2 className="mx-auto size-11 text-success" aria-hidden="true" />
        <p className="mt-3 text-lg font-extrabold">{externo ? "¡Vas por buen camino!" : via === "correo" && entrega === "empresa" ? "¡Aplicación enviada!" : "¡Recibimos tus datos!"}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {via === "whatsapp" && "Envía el mensaje en WhatsApp y listo. "}
          {via === "sitio" && "Termina tu solicitud en el sitio de la empresa. "}
          {via === "formulario" && "Si hay avances, te contactan por el medio que dejaste. "}
          {via === "correo" && entrega === "empresa" && `Le llegó a ${job.empresa !== "Empresa no indicada" ? job.empresa : "la empresa"}; si les interesa, te contactan por el medio que dejaste. `}
          {via === "correo" && entrega === "guardada" && "Guardamos tus datos. Para asegurar que le lleguen, envíalos también por correo con un toque. "}
          Quedó anotada en <Link to="/guardadas" search={{ ver: "postulaciones" }} onClick={onClose} className="font-semibold text-primary underline">Mi búsqueda</Link>.
        </p>
        <Refuerzo job={job} />
        {externo && enlace && <a href={enlace.href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-xs font-semibold text-primary hover:underline">¿No se abrió? Toca aquí</a>}
        {via === "correo" && entrega === "guardada" && enlace && <a href={enlace.href} target="_blank" rel="noopener noreferrer" className="btn-aplicar mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-base"><Mail className="size-5" aria-hidden="true" /> Enviar también por correo</a>}
        {porEnlace && correo && <p className="mt-3 text-sm font-semibold text-[#1557c4]">Si la empresa te responde por Enlace Laboral, te llega a {correo}.</p>}
        {porEnlace && <AvisosTelefono compacto className="mt-4" />}
        <GuardarNube compacto seguimiento={porEnlace} correoInicial={correo} className="mt-4 text-left" />
      </div>

      <ActivarPerfilRapido className="mt-4" datos={{ nombre, contacto: contacto || correo, puesto: job.titulo, area: job.area, provincia: job.provincia }} />

      <SigueInstagram variante="aplicar" className="mt-4" />

      <PreguntaSemana variante="aplicar" className="mt-4" />

      <InsigniaVacante job={job} lugar="enviada" onIr={onClose} className="mt-4" />

      <EspacioMarca espacio="aplicacion" area={job.area} className="mt-5" />

      {parecidas.length > 0 && (
        <div className="mt-5">
          <p className="text-sm font-bold">Aplica a otra mientras estás aquí</p>
          <ul className="mt-2 divide-y divide-border overflow-hidden rounded-2xl border border-border">
            {parecidas.map((j) => (
              <li key={j.id} className="flex items-center gap-3 p-3">
                <EmpresaAvatar nombre={j.empresa} className="size-10 text-base" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{j.titulo}</p>
                  <p className="truncate text-xs text-muted-foreground">{j.empresa !== "Empresa no indicada" ? `${j.empresa} · ` : ""}{j.provincia}</p>
                </div>
                <button onClick={() => onAplicar(j)} className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-secondary px-3 py-2 text-sm font-bold text-primary hover:bg-primary hover:text-primary-foreground">Aplicar <ArrowRight className="size-3.5" aria-hidden="true" /></button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button onClick={onClose} className="mt-5 w-full rounded-xl border border-border py-3 text-sm font-semibold hover:bg-secondary">Seguir viendo vacantes</button>
      <span className="sr-only">{job.titulo}</span>
    </div>
  );
}
