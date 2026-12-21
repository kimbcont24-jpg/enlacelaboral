import { ArrowRight, Briefcase, Check, Copy, Loader2, MapPin, MessageCircle, ShieldCheck } from "lucide-react";
import { AvisosBanco } from "@/components/site/AvisosBanco";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  BANCO_ALERTAS, BANCO_CONSENTIMIENTO, DISPONIBILIDAD, ESTUDIOS, EXPERIENCIAS, INGLES, LICENCIAS, MODALIDAD, SALARIOS, TURNOS,
  enlacePrivado, fichaVacia, inscribirBanco, vacantesQueEncajan, type FichaBanco,
} from "@/lib/banco";
import { useVacantes } from "@/lib/vacantes";
import { NIVELES_INFO } from "@/lib/clasificacion";
import { leerCV } from "@/lib/cv";
import { areas, provincias } from "@/lib/data";

const campo = "mt-1 w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm outline-none focus:border-primary";
const rotulo = "text-sm font-semibold";
const chip = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm font-semibold transition ${on ? "border-[#1d6ff2] bg-[#1d6ff2] text-white" : "border-border hover:border-[#1d6ff2]"}`;

/** Inscripción al Banco de Talento, en dos pasos cortos. Lo esencial primero; el resto suma puntos. */
export function FormBanco({ origen, onListo, areaInicial = "" }: { origen: string; onListo?: (token: string) => void; areaInicial?: string }) {
  // Si llega desde una tarjeta del listado con área (?a=), el área ya viene marcada.
  const [f, setF] = useState<FichaBanco>(() => ({ ...fichaVacia, area: areas.includes(areaInicial) ? areaInicial : "" }));
  const [paso, setPaso] = useState<1 | 2>(1);
  const [acepta, setAcepta] = useState(false);
  const [alertas, setAlertas] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [token, setToken] = useState("");
  const [ya, setYa] = useState(false);
  const set = <K extends keyof FichaBanco>(k: K, v: FichaBanco[K]) => setF((x) => ({ ...x, [k]: v }));

  // Si ya armó su CV en Enlace, se rellena solo.
  useEffect(() => {
    const cv = leerCV();
    if (!cv) return;
    setF((x) => ({
      ...x,
      nombre: x.nombre || cv.nombre, puesto: x.puesto || cv.puesto, correo: x.correo || cv.correo,
      whatsapp: x.whatsapp || cv.telefono, habilidades: x.habilidades || cv.habilidades,
      resumen: x.resumen || cv.resumen, linkedin: x.linkedin || cv.linkedin, disponibilidad: x.disponibilidad,
    }));
  }, []);

  const puntos = [f.experiencia, f.estudios, f.nivel, f.habilidades, f.disponibilidad, f.modalidad, f.resumen, f.salario_esperado, f.turnos.length ? "x" : "", f.ingles, f.licencia].filter(Boolean).length;
  const fuerza = Math.round(((5 + puntos) / 16) * 100);
  const alternarTurno = (t: string) => set("turnos", f.turnos.includes(t) ? f.turnos.filter((x) => x !== t) : [...f.turnos, t]);

  const seguir = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.nombre.trim().length < 2) return void toast.error("Escribe tu nombre.");
    if (!f.whatsapp.trim() && !f.correo.trim()) return void toast.error("Deja tu WhatsApp o tu correo.");
    if (f.whatsapp.trim() && f.whatsapp.replace(/\D/g, "").length < 10) return void toast.error("Revisa tu WhatsApp: 10 dígitos, ej. 809 555 1234.");
    if (f.correo.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.correo.trim())) return void toast.error("Revisa tu correo.");
    if (!f.puesto.trim()) return void toast.error("Escribe el puesto que buscas.");
    if (!f.area) return void toast.error("Elige tu área.");
    if (!f.provincia) return void toast.error("Elige dónde vives.");
    setPaso(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acepta) return void toast.error("Para entrar al banco necesitamos tu permiso (la casilla de abajo).");
    setEnviando(true);
    const r = await inscribirBanco(f, alertas, origen);
    setEnviando(false);
    if (r.ok) { setToken(r.token); onListo?.(r.token); return; }
    if (r.motivo === "ya_inscrito" || r.motivo === "contacto_usado") return void setYa(true);
    toast.error("No se pudo guardar. Intenta otra vez en un momento.");
  };

  if (ya) {
    return (
      <div className="text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-success/12 text-success"><Check className="size-7" /></span>
        <h2 className="mt-3 text-xl font-extrabold">Ese WhatsApp o correo ya está en el banco</h2>
        <p className="mt-2 text-sm text-muted-foreground">Ya formas parte. Para cambiar tus datos, abre el enlace privado que te dimos al inscribirte o entra con tu cuenta. ¿No lo tienes? Escríbenos a <a className="font-bold text-[#1557c4] underline" href="mailto:info@enlacelaboralrd.com">info@enlacelaboralrd.com</a>.</p>
      </div>
    );
  }

  if (token) return <Listo token={token} ficha={f} />;

  if (paso === 1) {
    return (
      <form onSubmit={seguir} className="space-y-4">
        <p className="text-xs font-bold uppercase tracking-wide text-[#1557c4]">Paso 1 de 2 · 1 minuto</p>
        <label className="block"><span className={rotulo}>Nombre y apellido</span><input className={campo} value={f.nombre} onChange={(e) => set("nombre", e.target.value)} autoComplete="name" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className={rotulo}>WhatsApp</span><input className={campo} value={f.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} inputMode="tel" placeholder="809 555 1234" autoComplete="tel" /></label>
          <label className="block"><span className={rotulo}>Correo <span className="font-normal text-muted-foreground">(opcional si dejas WhatsApp)</span></span><input className={campo} value={f.correo} onChange={(e) => set("correo", e.target.value)} type="email" autoComplete="email" /></label>
        </div>
        <label className="block"><span className={rotulo}>¿Qué puesto buscas?</span><input className={campo} value={f.puesto} onChange={(e) => set("puesto", e.target.value)} placeholder="Ej.: Auxiliar contable, cajera, desarrollador web" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className={rotulo}>Área</span>
            <select className={campo} value={f.area} onChange={(e) => set("area", e.target.value)}><option value="">Elige…</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
          <label className="block"><span className={rotulo}>¿Dónde vives?</span>
            <select className={campo} value={f.provincia} onChange={(e) => set("provincia", e.target.value)}><option value="">Elige…</option>{provincias.filter((p) => p !== "Toda República Dominicana" && p !== "Remoto desde RD").map((p) => <option key={p}>{p}</option>)}</select></label>
        </div>
        <button type="submit" className="btn-aplicar inline-flex h-12 w-full items-center justify-center rounded-xl text-base">Seguir</button>
        <p className="flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" /> Tu teléfono y tu correo nunca se muestran a las empresas.</p>
      </form>
    );
  }

  return (
    <form onSubmit={enviar} className="space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-[#1557c4]">Paso 2 de 2 · Haz tu perfil más fuerte</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-[#1d6ff2] transition-all" style={{ width: `${fuerza}%` }} /></div>
        <p className="mt-1 text-xs text-muted-foreground">Fuerza de tu perfil: {fuerza} %. Mientras más completo, más fácil es recomendarte.</p>
      </div>

      <div><span className={rotulo}>Experiencia en lo que buscas</span>
        <div className="mt-2 flex flex-wrap gap-2">{EXPERIENCIAS.map((x) => <button type="button" key={x.v} className={chip(f.experiencia === x.v)} onClick={() => set("experiencia", f.experiencia === x.v ? "" : x.v)}>{x.t}</button>)}</div></div>

      <div><span className={rotulo}>Nivel del puesto</span>
        <div className="mt-2 flex flex-wrap gap-2">{NIVELES_INFO.map((x) => <button type="button" key={x.nivel} className={chip(f.nivel === x.nivel)} onClick={() => set("nivel", f.nivel === x.nivel ? "" : x.nivel)}>{x.nivel}</button>)}</div></div>

      <div><span className={rotulo}>Estudios</span>
        <div className="mt-2 flex flex-wrap gap-2">{ESTUDIOS.map((x) => <button type="button" key={x} className={chip(f.estudios === x)} onClick={() => set("estudios", f.estudios === x ? "" : x)}>{x}</button>)}</div></div>

      <div className="rounded-2xl border-2 border-[#1d6ff2]/25 bg-[#f0f6ff] p-4 dark:bg-[#0c2347]">
        <p className="text-sm font-extrabold text-[#1557c4]">Para que te recomendemos al puesto correcto</p>
        <p className="text-xs text-muted-foreground">Tu salario esperado no aparece en tu perfil: solo se lo decimos a una empresa cuando tú dices que sí a su oportunidad, y nos ayuda a no ofrecerte algo que no te conviene.</p>
        <div className="mt-3"><span className={rotulo}>¿Cuánto aspiras a ganar al mes?</span>
          <div className="mt-2 flex flex-wrap gap-2">{SALARIOS.map((x) => <button type="button" key={x} className={chip(f.salario_esperado === x)} onClick={() => set("salario_esperado", f.salario_esperado === x ? "" : x)}>{x}</button>)}</div></div>
        <div className="mt-4"><span className={rotulo}>¿En qué horarios puedes trabajar? <span className="font-normal text-muted-foreground">(marca todos los que apliquen)</span></span>
          <div className="mt-2 flex flex-wrap gap-2">{TURNOS.map((x) => <button type="button" key={x} aria-pressed={f.turnos.includes(x)} className={chip(f.turnos.includes(x))} onClick={() => alternarTurno(x)}>{x}</button>)}</div></div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><span className={rotulo}>¿Hablas inglés?</span>
            <div className="mt-2 flex flex-wrap gap-2">{INGLES.map((x) => <button type="button" key={x} className={chip(f.ingles === x)} onClick={() => set("ingles", f.ingles === x ? "" : x)}>{x}</button>)}</div></div>
          <div><span className={rotulo}>Licencia de conducir</span>
            <div className="mt-2 flex flex-wrap gap-2">{LICENCIAS.map((x) => <button type="button" key={x} className={chip(f.licencia === x)} onClick={() => set("licencia", f.licencia === x ? "" : x)}>{x}</button>)}</div>
            {f.licencia && f.licencia !== "No tengo" && (
              <div className="mt-2 flex items-center gap-2 text-sm">¿Vehículo propio?
                <button type="button" className={chip(f.vehiculo === true)} onClick={() => set("vehiculo", f.vehiculo === true ? null : true)}>Sí</button>
                <button type="button" className={chip(f.vehiculo === false)} onClick={() => set("vehiculo", f.vehiculo === false ? null : false)}>No</button>
              </div>
            )}</div>
        </div>
        <label className="mt-4 block"><span className={rotulo}>¿Qué otros puestos aceptarías? <span className="font-normal text-muted-foreground">(opcional)</span></span>
          <input className={campo} value={f.otros_puestos} onChange={(e) => set("otros_puestos", e.target.value)} placeholder="Ej.: cajera, recepcionista, ventas" maxLength={200} /></label>
      </div>

      <label className="block"><span className={rotulo}>Lo que sabes hacer bien</span>
        <textarea className={`${campo} min-h-20`} value={f.habilidades} onChange={(e) => set("habilidades", e.target.value)} placeholder="Ej.: Excel avanzado, servicio al cliente, inglés conversacional, licencia de conducir" maxLength={400} /></label>

      <div className="grid gap-4 sm:grid-cols-2">
        <div><span className={rotulo}>¿Cuándo puedes empezar?</span>
          <div className="mt-2 flex flex-wrap gap-2">{DISPONIBILIDAD.map((x) => <button type="button" key={x} className={chip(f.disponibilidad === x)} onClick={() => set("disponibilidad", f.disponibilidad === x ? "" : x)}>{x}</button>)}</div></div>
        <div><span className={rotulo}>Modalidad</span>
          <div className="mt-2 flex flex-wrap gap-2">{MODALIDAD.map((x) => <button type="button" key={x} className={chip(f.modalidad === x)} onClick={() => set("modalidad", f.modalidad === x ? "" : x)}>{x}</button>)}</div></div>
      </div>

      <div><span className={rotulo}>¿Puedes trabajar en otra provincia?</span>
        <div className="mt-2 flex gap-2"><button type="button" className={chip(f.movilidad === true)} onClick={() => set("movilidad", f.movilidad === true ? null : true)}>Sí</button><button type="button" className={chip(f.movilidad === false)} onClick={() => set("movilidad", f.movilidad === false ? null : false)}>No</button></div></div>

      <label className="block"><span className={rotulo}>Cuéntale a la empresa quién eres <span className="font-normal text-muted-foreground">(opcional)</span></span>
        <textarea className={`${campo} min-h-20`} value={f.resumen} onChange={(e) => set("resumen", e.target.value)} placeholder="2 o 3 líneas: qué has hecho y qué te gustaría lograr." maxLength={500} /></label>

      <label className="block"><span className={rotulo}>LinkedIn <span className="font-normal text-muted-foreground">(opcional)</span></span>
        <input className={campo} value={f.linkedin} onChange={(e) => set("linkedin", e.target.value)} placeholder="linkedin.com/in/…" /></label>

      <div className="space-y-3 rounded-2xl border border-border bg-secondary/40 p-4">
        <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" className="mt-1 size-4 shrink-0 accent-[#1d6ff2]" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} /><span>{BANCO_CONSENTIMIENTO} <a href="/privacidad#banco" target="_blank" className="font-bold text-[#1557c4] underline">Cómo cuidamos tus datos</a>.</span></label>
        <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" className="mt-1 size-4 shrink-0 accent-[#1d6ff2]" checked={alertas} onChange={(e) => setAlertas(e.target.checked)} /><span>{BANCO_ALERTAS} <span className="text-muted-foreground">(opcional)</span></span></label>
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={() => setPaso(1)} className="inline-flex h-12 items-center rounded-xl border border-border px-4 text-sm font-semibold hover:border-primary">Atrás</button>
        <button type="submit" disabled={enviando} className="btn-aplicar inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl text-base">{enviando ? <Loader2 className="size-5 animate-spin" /> : <Check className="size-5" />} Entrar al Banco de Talento</button>
      </div>
      <p className="text-xs text-muted-foreground">Es gratis y siempre lo será para ti. Enlace Laboral nunca te va a cobrar por recomendarte ni por conseguirte empleo.</p>
    </form>
  );
}

function Listo({ token, ficha }: { token: string; ficha: FichaBanco }) {
  const enlace = enlacePrivado(token);
  const invitar = `¡Entré al Banco de Talento de Enlace Laboral! Es gratis: te recomiendan a empresas verificadas y tu contacto no se muestra. Inscríbete en 1 minuto: https://enlacelaboralrd.com/banco-de-talento?o=amigo`;
  return (
    <div className="text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-success/12 text-success"><Check className="size-8" /></span>
      <h2 className="mt-3 text-2xl font-extrabold">¡Ya eres parte del Banco de Talento!</h2>
      <p className="mt-2 text-muted-foreground">Las empresas verificadas ya pueden encontrar tu perfil (sin tu contacto). Cuando una te pida, lo verás en tu enlace privado y te avisamos por WhatsApp. Tú decides siempre.</p>
      <AvisosBanco token={token} />
      <div className="mt-5 rounded-2xl border border-border bg-secondary/40 p-4 text-left">
        <p className="text-sm font-bold">Guarda tu enlace privado</p>
        <p className="text-xs text-muted-foreground">Con él puedes ver, pausar o borrar tu inscripción. No lo compartas.</p>
        <div className="mt-2 flex gap-2">
          <input readOnly value={enlace} className="min-w-0 flex-1 rounded-xl border border-input bg-background px-3 py-2 text-xs" onFocus={(e) => e.currentTarget.select()} />
          <button type="button" onClick={() => { void navigator.clipboard?.writeText(enlace); toast.success("Enlace copiado."); }} className="inline-flex items-center gap-1 rounded-xl border border-border px-3 text-sm font-semibold hover:border-primary"><Copy className="size-4" /> Copiar</button>
        </div>
      </div>
      <a href={`https://wa.me/?text=${encodeURIComponent(invitar)}`} target="_blank" rel="noreferrer" className="mt-5 inline-flex h-12 items-center gap-2 rounded-xl bg-[#25D366] px-5 text-sm font-bold text-white hover:opacity-90"><MessageCircle className="size-5" /> Invita a alguien que esté buscando</a>
      <div className="mt-6 text-left"><VacantesParaTi ficha={ficha} titulo="Mientras una empresa te pide, aplica a estas" /></div>
    </div>
  );
}

/** Vacantes abiertas hoy que encajan con la ficha (área, puesto y lugar). Conecta el banco con lo que ya hay en la página. */
export function VacantesParaTi({ ficha, titulo = "Vacantes que encajan contigo hoy" }: { ficha: { area: string; provincia: string; puesto: string }; titulo?: string }) {
  const { jobs, cargando } = useVacantes();
  if (cargando) return null;
  const lista = vacantesQueEncajan(jobs, ficha);
  if (!lista.length) return null;
  const pesos = (n: number) => `RD$${n.toLocaleString("es-DO")}`;
  return (
    <div>
      <p className="flex items-center justify-between gap-2"><span className="font-extrabold">{titulo}</span><span className="rounded-full bg-[#1d6ff2]/10 px-2.5 py-0.5 text-xs font-bold text-[#1557c4]">{lista.length}</span></p>
      <ul className="mt-2 divide-y divide-border rounded-2xl border border-border">
        {lista.slice(0, 5).map((j) => (
          <li key={j.id}><a href={`/vacantes/${j.id}`} className="flex items-center gap-3 p-3 hover:bg-secondary/50">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary"><Briefcase className="size-4 text-[#1557c4]" /></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{j.titulo}</span><span className="flex items-center gap-1 truncate text-xs text-muted-foreground">{j.empresa} · <MapPin className="size-3" />{j.provincia}{j.salarioMin > 0 ? ` · ${pesos(j.salarioMin)}` : ""}</span></span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
          </a></li>
        ))}
      </ul>
      {lista.length > 5 && <a href={`/vacantes?area=${encodeURIComponent(ficha.area)}`} className="mt-2 inline-block text-sm font-bold text-[#1557c4] underline">Ver las {lista.length}</a>}
    </div>
  );
}
