import { useRef, useState } from "react";
import { toast } from "sonner";

import { btnLinea, btnPrimario, btnTexto, Dialogo, hoja, Subtitulo } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { supabase } from "@/integrations/supabase/client";
import { PLANTILLAS, textoMensaje, VARIABLES, type ClavePlantilla } from "@/lib/panel";

const DATO: Record<(typeof VARIABLES)[number], string> = { "{nombre}": "Nombre", "{puesto}": "Puesto", "{empresa}": "Tu empresa", "{fecha}": "Fecha", "{hora}": "Hora", "{lugar}": "Lugar" };
const conCita = (c: ClavePlantilla) => c === "entrevista" || c === "recordatorio";
/** «10:00 a. m.» en una sola línea en la vista previa. */
const sinCortar = (x: string) => x.replace(/(\d)\s([ap])\.\s?m\./g, "$1\u00a0$2.\u00a0m.");
const EJEMPLO = { nombre: "María Pérez", entrevista_at: (() => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(10, 0, 0, 0); return d.toISOString(); })(), entrevista_lugar: "Av. Abraham Lincoln #45, 3er piso" };

/** Los mensajes que salen al escribirle a alguien. Se cambian una vez y quedan así para todos. */
export function Mensajes() {
  const p = usePanel();
  const [cual, setCual] = useState<ClavePlantilla | null>(null);
  const puesto = p.vacantes[0]?.titulo ?? "Auxiliar de almacén";
  return (
    <>
      <Subtitulo titulo="Mensajes a candidatos" sub="Cuando tocas «Escribirle», el mensaje ya sale con el nombre de la persona, el puesto y la cita. Aquí los pones a tu manera." />
      <ul className={`${hoja} divide-y divide-border`}>
        {PLANTILLAS.map((x) => {
          const propio = !!p.empresa.plantillas[x.clave]?.trim();
          return (
            <li key={x.clave} className="grid gap-x-6 gap-y-3 p-5 sm:grid-cols-[15rem_minmax(0,1fr)_auto] sm:items-start">
              <div><h3 className="font-extrabold">{x.titulo}</h3><p className="text-[15px] text-muted-foreground">{x.cuando}{propio && ". Lo cambiaste tú"}</p></div>
              <p className="whitespace-pre-line rounded-2xl rounded-tr-sm bg-[#d9fdd3] px-4 py-2.5 text-[15px] leading-relaxed text-[#111b21]">{sinCortar(textoMensaje(x.clave, EJEMPLO, puesto, p.empresa.nombre, p.empresa.plantillas))}</p>
              <button type="button" onClick={() => setCual(x.clave)} className={btnLinea}>Cambiar</button>
            </li>
          );
        })}
      </ul>
      {cual && <Editar key={cual} clave={cual} puesto={puesto} onCerrar={() => setCual(null)} />}
    </>
  );
}

function Editar({ clave, puesto, onCerrar }: { clave: ClavePlantilla; puesto: string; onCerrar: () => void }) {
  const p = usePanel();
  const original = PLANTILLAS.find((x) => x.clave === clave)!;
  const [texto, setTexto] = useState(p.empresa.plantillas[clave]?.trim() || original.texto);
  const [guardando, setGuardando] = useState(false);
  const caja = useRef<HTMLTextAreaElement>(null);
  const poner = (v: string) => {
    const i = caja.current?.selectionStart ?? texto.length, f = caja.current?.selectionEnd ?? texto.length;
    setTexto(texto.slice(0, i) + v + texto.slice(f));
    requestAnimationFrame(() => { caja.current?.focus(); caja.current?.setSelectionRange(i + v.length, i + v.length); });
  };
  const guardar = async () => {
    setGuardando(true);
    // Solo se guarda lo que cambió; lo demás sigue el mensaje de Enlace.
    const propias = { ...p.empresa.plantillas };
    if (!texto.trim() || texto.trim() === original.texto) delete propias[clave]; else propias[clave] = texto.trim();
    const { error } = await supabase.from("empresas").update({ plantillas: propias }).eq("id", p.empresa.id);
    setGuardando(false);
    if (error) return void toast.error("No se pudo guardar. Intenta otra vez.");
    p.setEmpresa({ ...p.empresa, plantillas: propias });
    toast.success("Mensaje guardado. Se usa desde ahora.");
    onCerrar();
  };
  return (
    <Dialogo titulo={original.titulo} sub={original.cuando} onCerrar={onCerrar}>
      <textarea ref={caja} value={texto} onChange={(e) => setTexto(e.target.value)} rows={6} maxLength={900} aria-label="Texto del mensaje" className="w-full resize-y rounded-xl border border-[#14213a]/20 bg-surface px-4 py-3 text-base leading-relaxed outline-none focus:border-[#1d6ff2] focus:ring-2 focus:ring-[#1d6ff2]/20" />
      <p className="mt-2 text-[15px] text-muted-foreground">Toca para poner un dato que cambia con cada persona:</p>
      <div className="mt-1.5 flex flex-wrap gap-2">{VARIABLES.filter((v) => conCita(clave) || !["{fecha}", "{hora}", "{lugar}"].includes(v)).map((v) => <button key={v} type="button" onClick={() => poner(v)} className="min-h-10 rounded-full bg-secondary px-3.5 text-[15px] font-semibold text-[#1557c4] hover:bg-[#1d6ff2]/15">{DATO[v]}</button>)}</div>
      <p className="mt-5 text-[15px] font-bold">Así le llega a María</p>
      <p className="mt-1.5 whitespace-pre-line rounded-2xl rounded-tr-sm bg-[#d9fdd3] px-4 py-3 text-[15px] leading-relaxed text-[#111b21]">{sinCortar(textoMensaje(clave, EJEMPLO, puesto, p.empresa.nombre, { [clave]: texto }))}</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" disabled={guardando} onClick={() => void guardar()} className={`${btnPrimario} min-h-12 px-8`}>{guardando ? "Guardando…" : "Guardar"}</button>
        {texto !== original.texto && <button type="button" onClick={() => setTexto(original.texto)} className={btnTexto}>Volver al mensaje de Enlace</button>}
      </div>
    </Dialogo>
  );
}
