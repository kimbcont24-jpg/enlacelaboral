import { useState } from "react";
import { CalendarPlus, Copy, Mail, MessageCircle, Phone, Send } from "lucide-react";
import { toast } from "sonner";

import { btnLinea, btnTexto, btnWhats, btnPrimario, Dialogo } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { canales, telBonito } from "@/lib/cv-texto";
import { cuandoEs, enlaceGoogleCalendar, mensajeSugerido, primerNombre, textoMensaje, type Candidato, type ClavePlantilla, type Etapa } from "@/lib/panel";
import { avisoDe, tieneCanal } from "@/lib/respuestas";

const QUE: Record<ClavePlantilla, string> = {
  recibido: "Saludar", cv: "Pedir su CV", entrevista: "Invitar a entrevista", recordatorio: "Recordar la cita", contratado: "Darle la buena noticia", descartado: "Decirle que no sigue",
};
/** En los botones va corto, para que las cuatro opciones quepan en una línea. */
const CORTO: Partial<Record<ClavePlantilla, string>> = { descartado: "Agradecer", contratado: "Buena noticia" };
const PARA: Record<Etapa, ClavePlantilla[]> = {
  nuevo: ["recibido", "cv", "entrevista", "descartado"],
  revision: ["recibido", "cv", "entrevista", "descartado"],
  entrevista: ["entrevista", "recordatorio", "contratado", "descartado"],
  contratado: ["contratado", "cv"],
  descartado: ["descartado"],
};

/**
 * Escribirle a un candidato sin pensar qué decir: el mensaje ya viene con su nombre, el puesto y la cita.
 * Se ve y se puede cambiar antes de abrir WhatsApp (antes se abría de golpe, sin saber qué iba a salir).
 */
export function Escribir({ c, clave, onCerrar }: { c: Candidato; clave?: ClavePlantilla; onCerrar: () => void }) {
  const p = usePanel();
  const puesto = p.puesto(c.vacante_id);
  const nombre = primerNombre(c.nombre);
  const texto = (k: ClavePlantilla) => textoMensaje(k, c, puesto, p.empresa.nombre, p.empresa.plantillas);
  const [cual, setCual] = useState<ClavePlantilla>(clave ?? mensajeSugerido(c));
  const [msg, setMsg] = useState(() => texto(clave ?? mensajeSugerido(c)));
  const { tel, correo } = canales(c);
  // Viene de poner la cita: se confirma aquí mismo que quedó agendada.
  const [recien] = useState(() => { const u = c.historial[c.historial.length - 1]; return clave === "entrevista" && u?.tipo === "entrevista" && Date.now() - new Date(u.t).getTime() < 60_000; });
  /** La misma noticia la puede llevar Enlace por correo. Se ve y se confirma en su propia ventana. */
  const porEnlace = cual === c.etapa && ["entrevista", "contratado", "descartado"].includes(cual) && tieneCanal(c, p.respuestas) && !["programada", "enviada"].includes(avisoDe(c, p.respuestas)?.estado ?? "");
  const opciones = [...new Set([...(clave ? [clave] : []), ...PARA[c.etapa]])];

  const elegir = (k: ClavePlantilla) => {
    // Invitar sin fecha no sirve: primero se pone el día y la hora.
    if (k === "entrevista" && !c.entrevista_at) { onCerrar(); p.agendar(c); return; }
    setCual(k);
    setMsg(texto(k));
  };

  const enviar = (por: "WhatsApp" | "Gmail" | "correo") => {
    const asunto = encodeURIComponent(`${puesto} en ${p.empresa.nombre}`);
    const href = por === "WhatsApp" ? `https://wa.me/${tel}?text=${encodeURIComponent(msg)}`
      : por === "Gmail" ? `https://mail.google.com/mail/?view=cm&to=${encodeURIComponent(correo!)}&su=${asunto}&body=${encodeURIComponent(msg)}`
      : `mailto:${correo}?subject=${asunto}&body=${encodeURIComponent(msg)}`;
    if (p.demo) toast(`Con tu cuenta, aquí se abre ${por === "correo" ? "tu correo" : por} con el mensaje listo para enviar.`);
    else if (por === "correo") window.location.href = href;
    else window.open(href, "_blank", "noopener");
    // Escribirle ya dice algo: si estaba por revisar, pasa a donde corresponde.
    const etapa: Etapa = cual === "descartado" ? "descartado" : cual === "contratado" ? "contratado" : c.etapa === "nuevo" ? "revision" : c.etapa;
    void p.actualizar(c, etapa === c.etapa ? {} : { etapa, etapa_at: new Date().toISOString() }, { tipo: "mensaje", texto: `Le escribiste por ${por === "WhatsApp" ? "WhatsApp" : "correo"}: ${QUE[cual].toLowerCase()}` });
    onCerrar();
  };
  const copiar = async (t: string, que: string) => { try { await navigator.clipboard.writeText(t); toast.success(`${que} copiado`); } catch { toast.error("No se pudo copiar"); } };

  return (
    <Dialogo titulo={recien ? `Entrevista agendada con ${nombre}` : `Escribirle a ${nombre}`} sub={recien ? <><strong className="inline-block text-foreground first-letter:uppercase">{cuandoEs(c.entrevista_at!)}</strong><br />Ahora avísale con este mensaje.</> : `Por la vacante de ${puesto}`} onCerrar={onCerrar}>
      {opciones.length > 1 && !recien && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Qué le quieres decir">
          {opciones.map((k) => <button key={k} type="button" aria-pressed={cual === k} onClick={() => elegir(k)} className={`min-h-11 rounded-full border px-3.5 text-[15px] font-semibold ${cual === k ? "border-[#0a2f5c] bg-[#0a2f5c] text-white" : "border-[#14213a]/20 hover:border-[#1d6ff2]"}`}>{CORTO[k] ?? QUE[k]}</button>)}
        </div>
      )}

      <div className="mt-4 rounded-2xl bg-[#e9e2d9] p-3">
        <label className="sr-only" htmlFor="msg-candidato">Mensaje para {nombre}</label>
        <textarea id="msg-candidato" value={msg} onChange={(e) => setMsg(e.target.value)} rows={Math.min(10, Math.max(5, Math.ceil(msg.length / 34) + 1))} maxLength={1500} className="max-h-[42dvh] min-h-32 w-full resize-y [field-sizing:content] rounded-xl rounded-tr-sm border-0 bg-[#d9fdd3] px-4 py-3 text-base leading-relaxed text-[#111b21] outline-none focus:ring-2 focus:ring-[#15803d]" />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">Cámbiale lo que quieras antes de enviarlo.</p>

      <div className="mt-3 grid gap-2">
        {tel && <button type="button" disabled={!msg.trim()} onClick={() => enviar("WhatsApp")} className={`${btnWhats} min-h-12`}><MessageCircle className="size-5" aria-hidden="true" /> Abrir WhatsApp</button>}
        {correo && (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={!msg.trim()} onClick={() => enviar("Gmail")} className={tel ? btnLinea : btnPrimario}><Mail className="size-5" aria-hidden="true" /> Abrir Gmail</button>
            <button type="button" disabled={!msg.trim()} onClick={() => enviar("correo")} className={btnLinea}>Otro correo</button>
          </div>
        )}
        {porEnlace && <button type="button" onClick={() => { onCerrar(); p.responder([c.id]); }} className={`${btnLinea} min-h-12`}><Send className="size-5" aria-hidden="true" /> Que Enlace se lo envíe por correo</button>}
        {!tel && !correo && <p className="rounded-xl bg-destructive/10 p-3 text-[15px] font-semibold text-destructive">El contacto que dejó no parece un teléfono ni un correo: «{c.contacto}». Cópialo y revísalo.</p>}
      </div>
      <div className="-mb-2 mt-1 flex flex-wrap items-center gap-x-5">
        <button type="button" onClick={() => void copiar(msg, "Mensaje")} className={btnTexto}><Copy className="size-4" aria-hidden="true" /> Copiar el mensaje</button>
        {recien && <a href={enlaceGoogleCalendar(c, puesto) ?? "#"} target="_blank" rel="noopener noreferrer" className={btnTexto}><CalendarPlus className="size-4" aria-hidden="true" /> Ponerla en mi Google Calendar</a>}
        {recien ? null : tel ? <a href={`tel:+${tel}`} className={btnTexto}><Phone className="size-4" aria-hidden="true" /> Llamar al {telBonito(tel)}</a> : <button type="button" onClick={() => void copiar(correo ?? c.contacto, "Contacto")} className={btnTexto}>{correo ?? c.contacto}</button>}
      </div>
    </Dialogo>
  );
}
