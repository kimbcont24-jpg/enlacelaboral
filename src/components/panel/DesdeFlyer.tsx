import { useEffect, useRef, useState } from "react";
import { ClipboardPaste, Upload } from "lucide-react";
import { toast } from "sonner";

import { btnPrimario, btnTexto } from "@/components/panel/comun";
import type { Borrador } from "@/lib/extraer";
import type { Lector } from "@/lib/ocr";

export type Leido = { b: Borrador; dudas: (keyof Borrador)[]; avisos: string[]; varias: Borrador[]; foto: { blob: Blob; url: string } | null };

/**
 * La empresa sube la foto del anuncio que ya usa en WhatsApp o Instagram (o pega el texto) y el formulario se llena solo.
 * La lectura corre en su celular o computadora: la foto no sale de ahí hasta que publica. El lector se descarga solo si se usa.
 */
export function DesdeFlyer({ onLeido }: { onLeido: (l: Leido) => void }) {
  const [progreso, setProgreso] = useState<number | null>(null);
  const [pegando, setPegando] = useState(false);
  const [texto, setTexto] = useState("");
  const [encima, setEncima] = useState(false);
  const lector = useRef<Lector | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => { void lector.current?.cerrar(); }, []);

  const entregar = async (crudo: string, dudosos: string[], foto: Leido["foto"]) => {
    const { analizarTexto } = await import("@/lib/ocr");
    const a = analizarTexto(crudo, dudosos);
    if (a.texto.replace(/\s/g, "").length < 25 || !a.b.titulo) {
      toast.error(foto ? "No pudimos leer bien el flyer. Prueba con una foto más clara o pega el texto." : "No encontramos el puesto en ese texto. Revisa que esté completo.");
      return false;
    }
    onLeido({ b: a.b, dudas: a.dudas, avisos: a.avisos.filter((x) => !/empresa|cómo aplicar/i.test(x)), varias: a.varias, foto });
    return true;
  };

  const leer = async (file: File) => {
    if (!file.type.startsWith("image/")) return void toast.error("Sube una foto o captura del flyer (JPG o PNG).");
    if (file.size > 15 * 1024 * 1024) return void toast.error("La imagen pesa mucho. Prueba con una captura de pantalla.");
    setProgreso(0);
    try {
      const { crearLector, leerFoto, prepararFoto } = await import("@/lib/ocr");
      const { lectura, subir } = await prepararFoto(file);
      lector.current ??= await crearLector();
      const r = await leerFoto(lector.current, lectura, (n) => setProgreso(Math.round(n * 100)));
      await entregar(r.texto, r.dudosos, { blob: subir, url: URL.createObjectURL(subir) });
    } catch {
      toast.error("No pudimos leer la imagen. Prueba otra vez o pega el texto.");
    } finally { setProgreso(null); }
  };

  return (
    <div>
      <button type="button" disabled={progreso !== null} onClick={() => input.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setEncima(true); }} onDragLeave={() => setEncima(false)}
        onDrop={(e) => { e.preventDefault(); setEncima(false); const f = e.dataTransfer.files[0]; if (f) void leer(f); }}
        className={`flex w-full items-center gap-4 rounded-2xl p-4 text-left text-[#0a2f5c] transition-colors disabled:cursor-wait sm:p-5 ${encima ? "bg-[#ffe27a] ring-4 ring-[#1d6ff2]" : "bg-[#ffd84d] hover:bg-[#ffe27a]"}`}>
        <Upload className="size-8 shrink-0" strokeWidth={2.4} aria-hidden="true" />
        <span className="min-w-0 flex-1" aria-live="polite">
          <span className="block text-lg font-extrabold leading-tight">{progreso !== null ? `Leyendo tu flyer… ${progreso}%` : "Sube tu flyer"}</span>
          <span className="mt-0.5 block text-[15px] leading-snug">{progreso !== null ? "Dura unos segundos." : "Lo leemos y llenamos los datos por ti."}</span>
          {progreso !== null && <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[#0a2f5c]/15"><span className="block h-full rounded-full bg-[#0a2f5c] transition-[width]" style={{ width: `${Math.max(5, progreso)}%` }} /></span>}
        </span>
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void leer(f); }} />
      {pegando ? (
        <div className="mt-4">
          <label htmlFor="pegar" className="text-[15px] font-bold">Pega aquí el mensaje que mandas por WhatsApp o Instagram</label>
          <textarea id="pegar" value={texto} onChange={(e) => setTexto(e.target.value)} rows={6} maxLength={6000} autoFocus className="mt-1.5 w-full rounded-xl border border-[#14213a]/20 bg-surface px-3.5 py-3 text-base outline-none focus:border-[#1d6ff2] focus:ring-2 focus:ring-[#1d6ff2]/20" />
          <div className="mt-2 flex gap-2">
            <button type="button" disabled={texto.trim().length < 30} onClick={() => void entregar(texto, [], null).then((ok) => { if (ok) { setTexto(""); setPegando(false); } })} className={btnPrimario}>Llenar los datos</button>
            <button type="button" onClick={() => setPegando(false)} className="min-h-11 px-3 text-[15px] font-semibold text-muted-foreground hover:text-foreground">Cancelar</button>
          </div>
        </div>
      ) : <button type="button" onClick={() => setPegando(true)} className={`${btnTexto} mt-1`}><ClipboardPaste className="size-4" aria-hidden="true" /> Prefiero pegar el texto</button>}
    </div>
  );
}
