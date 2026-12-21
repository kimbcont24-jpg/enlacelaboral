import { ArrowRight, Check, Loader2, Lock, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { BANCO_ALERTAS, BANCO_CONSENTIMIENTO, enlacePrivado, fichaVacia, inscribirBanco, leerTokenBanco } from "@/lib/banco";
import { leerCV } from "@/lib/cv";
import { areas, provincias } from "@/lib/data";

const PROVINCIAS = provincias.filter((p) => p !== "Toda República Dominicana" && p !== "Remoto desde RD");
const campo = "mt-1 w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/50 focus:border-[#ffd84d]";
const esCorreo = (s: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.trim());

/**
 * Banco de Talento en un toque, justo después de aplicar (21 dic 2026).
 * Es el momento de más impulso: la persona ya dio su nombre y su contacto, y sabemos el puesto, el área
 * y el lugar por la vacante. Solo pedimos lo que falte y el permiso (sin el permiso no se guarda nada).
 */
export function BancoUnToque({ nombre: n0, contacto: c0, puesto: p0, area: a0, provincia: v0, className = "" }: {
  nombre: string; contacto: string; puesto: string; area: string; provincia: string; className?: string;
}) {
  const [token, setToken] = useState<string | null>(null);
  const [nombre, setNombre] = useState(n0);
  const [contacto, setContacto] = useState(c0);
  const [puesto, setPuesto] = useState(p0);
  const [area, setArea] = useState(areas.includes(a0) && a0 !== "Otros" ? a0 : "");
  const [provincia, setProvincia] = useState(PROVINCIAS.includes(v0) ? v0 : "");
  const [alertas, setAlertas] = useState(true);
  const [verPermiso, setVerPermiso] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [listo, setListo] = useState("");
  const [ya, setYa] = useState(false);

  useEffect(() => {
    setToken(leerTokenBanco());
    const cv = leerCV();
    if (cv) {
      setNombre((x) => x || cv.nombre);
      setContacto((x) => x || cv.telefono || cv.correo);
    }
  }, []);

  // Ya está en el banco desde este teléfono: no estorbamos.
  if (token === null || (token && !listo)) return null;

  // Lo que ya sabemos no se vuelve a pedir; solo se muestra lo que falta.
  const [faltaNombre, faltaContacto, faltaArea, faltaProvincia] = [!n0.trim(), !c0.trim(), !(areas.includes(a0) && a0 !== "Otros"), !PROVINCIAS.includes(v0)];

  if (listo) {
    return (
      <div className={`overflow-hidden rounded-3xl bg-[#0a2f5c] p-5 text-left text-white ${className}`}>
        <p className="flex items-center gap-2 text-lg font-extrabold"><span className="grid size-9 place-items-center rounded-full bg-[#5dcaa5] text-[#063b2c]"><Check className="size-5" /></span> ¡Listo! Ya estás en el Banco de Talento</p>
        <p className="mt-2 text-sm text-white/80">Cuando una empresa verificada pida tu perfil, te avisamos y tú decides si dices que sí. Tu teléfono no se ve.</p>
        <a href={`${enlacePrivado(listo)}&o=aplicar-1toque`} className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-[#ffd84d] px-5 text-sm font-bold text-[#071A33] transition hover:gap-3">Haz tu perfil más fuerte (1 minuto) <ArrowRight className="size-4" /></a>
        <p className="mt-2 text-xs text-white/60">Con experiencia, horario y salario esperado te recomendamos mejor. Es opcional.</p>
      </div>
    );
  }

  if (ya) {
    return (
      <div className={`rounded-3xl bg-[#0a2f5c] p-5 text-left text-white ${className}`}>
        <p className="font-extrabold">Ese WhatsApp o correo ya está en el banco</p>
        <p className="mt-1 text-sm text-white/80">Ya formas parte. Para cambiar tus datos, abre el enlace privado que te dimos al inscribirte.</p>
      </div>
    );
  }

  const entrar = async () => {
    const c = contacto.trim();
    if (nombre.trim().length < 2) return void toast.error("Escribe tu nombre.");
    if (!c) return void toast.error("Deja tu WhatsApp o tu correo para avisarte.");
    if (!esCorreo(c) && c.replace(/\D/g, "").length < 10) return void toast.error("Revisa tu WhatsApp: 10 dígitos, ej. 809 555 1234.");
    if (!puesto.trim()) return void toast.error("Escribe el puesto que buscas.");
    if (!area) return void toast.error("Elige tu área.");
    if (!provincia) return void toast.error("Elige dónde vives.");
    setEnviando(true);
    const correo = esCorreo(c) ? c : "";
    const r = await inscribirBanco({ ...fichaVacia, nombre: nombre.trim(), whatsapp: correo ? "" : c, correo, puesto: puesto.trim(), area, provincia }, alertas, "aplicar-1toque");
    setEnviando(false);
    if (r.ok) { setListo(r.token); window.dispatchEvent(new Event("nexa:celebrar")); return; }
    if (r.motivo === "ya_inscrito" || r.motivo === "contacto_usado") return void setYa(true);
    toast.error("No se pudo guardar. Intenta otra vez en un momento.");
  };

  return (
    <div className={`relative overflow-hidden rounded-3xl bg-[#0a2f5c] p-5 text-left text-white sm:p-6 ${className}`}>
      <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-[#1d6ff2]/40 blur-2xl" />
      <span className="relative inline-flex items-center gap-1.5 rounded-full bg-[#8fc1ff] px-3 py-1 text-xs font-bold text-[#0a2f5c]"><Sparkles className="size-3.5" /> Paso 2 de 2 · opcional</span>
      <p className="relative mt-3 font-display text-xl font-extrabold leading-tight sm:text-2xl">Ya aplicaste a 1 empresa. ¿Y si te encuentran otras?</p>
      <p className="relative mt-1.5 text-sm text-white/80">Usamos lo que acabas de llenar. Entras gratis al Banco de Talento: las empresas verificadas piden tu perfil y tú decides.</p>

      <div className="relative mt-4 grid gap-3 sm:grid-cols-2">
        {faltaNombre && <label className="block text-sm font-semibold">Tu nombre<input className={campo} value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="name" placeholder="Ej.: María Pérez" /></label>}
        {faltaContacto && <label className="block text-sm font-semibold">WhatsApp o correo<input className={campo} value={contacto} onChange={(e) => setContacto(e.target.value)} placeholder="809 555 1234" autoComplete="tel" /></label>}
        <label className="block text-sm font-semibold">Puesto que buscas<input className={campo} value={puesto} onChange={(e) => setPuesto(e.target.value)} maxLength={120} /></label>
        {faltaArea && <label className="block text-sm font-semibold">Área<select className={campo} value={area} onChange={(e) => setArea(e.target.value)}><option value="" className="text-black">Elige…</option>{areas.map((a) => <option key={a} className="text-black">{a}</option>)}</select></label>}
        {faltaProvincia && <label className="block text-sm font-semibold">¿Dónde vives?<select className={campo} value={provincia} onChange={(e) => setProvincia(e.target.value)}><option value="" className="text-black">Elige…</option>{PROVINCIAS.map((p) => <option key={p} className="text-black">{p}</option>)}</select></label>}
      </div>
      {!faltaNombre && !faltaContacto && <p className="relative mt-2 text-xs text-white/70">Con tus datos: <b className="text-white">{nombre}</b> · {contacto}{!faltaArea ? ` · ${area}` : ""}{!faltaProvincia ? ` · ${provincia}` : ""}</p>}

      <div className="relative mt-4 flex flex-wrap gap-2 text-xs font-semibold">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5"><Lock className="size-3.5" /> Tu teléfono no se ve</span>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5"><ShieldCheck className="size-3.5" /> Solo empresas verificadas</span>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5"><Check className="size-3.5" /> Gratis siempre</span>
      </div>

      <label className="relative mt-4 flex cursor-pointer items-start gap-2.5 text-xs text-white/80"><input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-[#ffd84d]" checked={alertas} onChange={(e) => setAlertas(e.target.checked)} /> {BANCO_ALERTAS}</label>

      <button type="button" disabled={enviando} onClick={() => void entrar()} className="relative mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#ffd84d] text-base font-bold text-[#071A33] transition hover:gap-3 disabled:opacity-70 sm:w-auto sm:px-6">
        {enviando ? <Loader2 className="size-5 animate-spin" /> : null} Acepto y quiero que me busquen <ArrowRight className="size-5" />
      </button>
      <p className="relative mt-2 text-xs text-white/60">
        Al tocar el botón das tu permiso para entrar al banco.{" "}
        <button type="button" onClick={() => setVerPermiso((v) => !v)} className="font-semibold text-white underline">{verPermiso ? "Ocultar" : "Leer el permiso completo"}</button>
        {verPermiso && <span className="mt-2 block rounded-xl bg-white/10 p-3 text-white/80">{BANCO_CONSENTIMIENTO} <a href="/privacidad#banco" target="_blank" className="font-bold underline">Cómo cuidamos tus datos</a>.</span>}
      </p>
    </div>
  );
}
