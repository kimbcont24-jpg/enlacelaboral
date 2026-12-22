import { useState } from "react";
import { Building2, Phone, Video } from "lucide-react";
import { toast } from "sonner";

import { btnPrimario, campoPanel, Dialogo, rotulo } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { primerNombre, type Candidato } from "@/lib/panel";

const MODOS = [
  { id: "presencial", t: "En persona", I: Building2, campo: "Dirección", ej: "Av. 27 de Febrero #100, 2do piso. Preguntar por Ana." },
  { id: "llamada", t: "Llamada", I: Phone, campo: "", ej: "" },
  { id: "video", t: "Videollamada", I: Video, campo: "Enlace de la videollamada", ej: "Pega el enlace de Meet, Zoom o Teams" },
] as const;
type Modo = (typeof MODOS)[number]["id"];

/** Feriados con fecha fija que la ley no corre al lunes: ese día nadie entrevista. */
const LIBRES = ["01-01", "01-21", "02-27", "09-24", "12-25"];
const dos = (n: number) => String(n).padStart(2, "0");
const local = (d: Date) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
const HORAS = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00"];
const horaTexto = (h: string) => new Date(`2026-01-01T${h}`).toLocaleTimeString("es-DO", { hour: "numeric", minute: "2-digit" });

/** Día, hora y lugar en una sola pantalla. Al guardar se abre el mensaje con la invitación ya escrita. */
export function Agendar({ c, onCerrar }: { c: Candidato; onCerrar: () => void }) {
  const p = usePanel();
  const nombre = primerNombre(c.nombre);
  // Los próximos cinco días laborables, para no abrir el calendario.
  const [dias] = useState(() => Array.from({ length: 11 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; }).filter((d, i) => d.getDay() !== 0 && !LIBRES.includes(local(d).slice(5)) && !(i === 0 && d.getHours() >= 16)).slice(0, 5));
  const inicial = c.entrevista_at ? new Date(c.entrevista_at) : null;
  const [fecha, setFecha] = useState(inicial ? local(inicial) : local(dias.find((d) => local(d) !== local(new Date())) ?? new Date()));
  const [hora, setHora] = useState(inicial ? `${dos(inicial.getHours())}:${dos(inicial.getMinutes())}` : "10:00");
  const [modo, setModo] = useState<Modo>(() => (c.entrevista_lugar?.startsWith("Llamada") ? "llamada" : /https?:\/\//.test(c.entrevista_lugar ?? "") ? "video" : "presencial"));
  const guardado = (m: Modo) => { try { return localStorage.getItem(m === "video" ? "panel-video" : "panel-lugar") ?? ""; } catch { return ""; } };
  // Recuerda el último lugar para no escribir la dirección cada vez.
  const [lugar, setLugar] = useState(() => (c.entrevista_lugar ?? "").replace(/^Llamada telefónica$/, "").replace(/^Videollamada: /, "") || guardado(modo === "video" ? "video" : "presencial"));
  const [guardando, setGuardando] = useState(false);
  const cuando = new Date(`${fecha}T${hora}`);
  const paso = !Number.isNaN(cuando.getTime()) && cuando.getTime() < Date.now();

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (Number.isNaN(cuando.getTime())) return;
    if (paso) return void toast.error("Esa hora ya pasó. Elige otra.");
    if (modo === "video" && !/^https?:\/\/\S+\.\S+/.test(lugar.trim())) return void toast.error("Pega el enlace de la videollamada. Empieza con https://");
    setGuardando(true);
    const donde = modo === "llamada" ? "Llamada telefónica" : modo === "video" ? `Videollamada: ${lugar.trim()}` : lugar.trim();
    if (modo !== "llamada" && lugar.trim() && !p.demo) { try { localStorage.setItem(modo === "video" ? "panel-video" : "panel-lugar", lugar.trim()); } catch { /* sin almacenamiento */ } }
    const cita = { etapa: "entrevista" as const, etapa_at: c.etapa === "entrevista" ? c.etapa_at : new Date().toISOString(), entrevista_at: cuando.toISOString(), entrevista_lugar: donde || null };
    const ok = await p.actualizar(c, cita, { tipo: "entrevista", texto: `Entrevista: ${cuando.toLocaleString("es-DO", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" })}` });
    setGuardando(false);
    if (!ok) return;
    onCerrar();
    p.escribir({ ...c, ...cita }, "entrevista");
  };

  const elegida = MODOS.find((m) => m.id === modo)!;
  const opcion = (si: boolean) => `rounded-xl border px-3 text-center transition-colors ${si ? "border-[#1d6ff2] bg-[#1d6ff2]/10 text-[#1557c4]" : "border-[#14213a]/20 hover:border-[#1d6ff2]"}`;
  return (
    <Dialogo titulo={c.entrevista_at ? `Cambiar la entrevista de ${nombre}` : `Invitar a ${nombre} a entrevista`} sub={p.puesto(c.vacante_id)} onCerrar={onCerrar}>
      <form onSubmit={(e) => void guardar(e)} className="space-y-5">
        <fieldset>
          <legend className={rotulo}>Qué día</legend>
          <div className="grid grid-cols-5 gap-2">
            {dias.map((d) => { const v = local(d); return <button key={v} type="button" aria-pressed={fecha === v} onClick={() => setFecha(v)} className={`${opcion(fecha === v)} min-h-14 px-1 py-1.5`}><span className="block text-sm">{local(new Date()) === v ? "hoy" : d.toLocaleDateString("es-DO", { weekday: "short" }).replace(".", "")}</span><span className="block text-lg font-extrabold leading-tight tabular-nums">{d.getDate()}</span></button>; })}
          </div>
          <label className="mt-2 flex items-center gap-3 text-[15px]"><span className="shrink-0 text-muted-foreground">Otro día</span><input type="date" required value={fecha} min={local(new Date())} onChange={(e) => setFecha(e.target.value)} className={campoPanel} /></label>
        </fieldset>
        <fieldset>
          <legend className={rotulo}>A qué hora</legend>
          <div className="grid grid-cols-3 gap-2">
            {HORAS.map((h) => <button key={h} type="button" aria-pressed={hora === h} onClick={() => setHora(h)} className={`${opcion(hora === h)} min-h-11 px-1 text-sm font-bold`}>{horaTexto(h)}</button>)}
          </div>
          <label className="mt-2 flex items-center gap-3 text-[15px]"><span className="shrink-0 text-muted-foreground">Otra hora</span><input type="time" required value={hora} step={300} onChange={(e) => setHora(e.target.value)} className={campoPanel} /></label>
          {paso && <p role="alert" className="mt-1.5 text-sm font-semibold text-destructive">Esa hora ya pasó.</p>}
        </fieldset>
        <fieldset>
          <legend className={rotulo}>Cómo será</legend>
          <div className="grid grid-cols-3 gap-2">
            {MODOS.map(({ id, t, I }) => <button key={id} type="button" aria-pressed={modo === id} onClick={() => { setModo(id); if (id !== "llamada") setLugar((l) => (l && (id === "video") === /^https?:/.test(l) ? l : guardado(id))); }} className={`${opcion(modo === id)} flex min-h-16 flex-col items-center justify-center gap-1 text-[15px] font-bold`}><I className="size-5" aria-hidden="true" />{t}</button>)}
          </div>
          {modo !== "llamada" && <input value={lugar} onChange={(e) => setLugar(e.target.value)} maxLength={260} placeholder={elegida.ej} aria-label={elegida.campo} className={`${campoPanel} mt-2`} />}
        </fieldset>
        <button type="submit" disabled={guardando} className={`${btnPrimario} min-h-12 w-full`}>{guardando ? "Guardando…" : c.entrevista_at ? "Guardar el cambio y avisarle" : "Agendar y escribirle"}</button>
      </form>
    </Dialogo>
  );
}
