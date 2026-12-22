import { useState } from "react";
import { Upload } from "lucide-react";

import { btnPrimario, hoja } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { MuestraHoja } from "@/components/panel/MuestraHoja";
import { SiguientePaso } from "@/components/panel/SiguientePaso";
import { guardarAMedias, leerAMedias } from "@/lib/borrador-vacante";
import { PLANTILLAS_VACANTE } from "@/lib/plantillas-vacante";

/** Empresa recién llegada: una sola pregunta. Lo que escriba aquí ya está puesto al abrir el formulario. */
export function PrimeraVacante({ saludo, nombre }: { saludo: string; nombre: string }) {
  const p = usePanel();
  const [medias] = useState(() => leerAMedias(p.empresa.id));
  const [titulo, setTitulo] = useState(medias?.b.titulo ?? "");
  const empezar = (t: string) => {
    if (t.trim() && t.trim() !== medias?.b.titulo) guardarAMedias(p.empresa.id, { b: { ...(medias?.b ?? {}), titulo: t.trim() }, paso: medias?.paso ?? 1 });
    p.ir("publicar");
  };
  return (
    <>
      <p className="text-[15px] text-muted-foreground">{saludo}{nombre && `, ${nombre}`}. Tu panel está listo.</p>
      <h1 className="mt-0.5 text-balance font-display text-[1.55rem] font-extrabold leading-tight tracking-tight sm:text-[2.1rem]">¿Qué puesto necesitas cubrir?</h1>
      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
        <div className={`${hoja} p-5 sm:p-7`}>
          <form onSubmit={(e) => { e.preventDefault(); empezar(titulo); }} className="flex flex-col gap-3 sm:flex-row">
            <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} aria-label="Puesto" placeholder="Ej.: Cajera" className="min-h-14 w-full min-w-0 rounded-2xl border-2 border-[#14213a]/20 bg-surface px-5 text-lg font-semibold outline-none placeholder:font-normal focus:border-[#1d6ff2]" />
            <button type="submit" className={`${btnPrimario} min-h-14 rounded-2xl px-8 text-lg`}>{medias ? "Seguir" : "Empezar"}</button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">{PLANTILLAS_VACANTE.slice(0, 5).map((t) => <button key={t.puesto} type="button" onClick={() => empezar(t.puesto)} className="min-h-10 rounded-full border border-[#14213a]/20 px-3.5 text-[15px] font-semibold hover:border-[#1d6ff2] hover:text-[#1557c4]">{t.puesto}</button>)}</div>
          <button type="button" onClick={() => p.ir("publicar")} className="mt-6 flex w-full items-center gap-4 rounded-2xl bg-[#ffd84d] p-4 text-left text-[#0a2f5c] transition-colors hover:bg-[#ffe27a] sm:p-5">
            <Upload className="size-8 shrink-0" strokeWidth={2.4} aria-hidden="true" />
            <span><span className="block text-lg font-extrabold leading-tight">¿Ya tienes el flyer?</span><span className="mt-0.5 block text-[15px]">Súbelo y llenamos los datos por ti.</span></span>
          </button>
          <p className="mt-5 text-[15px] text-muted-foreground">Publicar es gratis y toma dos minutos.</p>
        </div>
        <SiguientePaso />
      </div>

      <section aria-labelledby="t-muestra" className="mt-10 overflow-hidden rounded-[1.75rem] bg-[#0a2f5c] text-white">
        <div className="grid items-center gap-x-12 gap-y-10 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:px-14 lg:py-12">
          <div>
            <h2 id="t-muestra" className="text-balance text-2xl font-extrabold leading-tight tracking-tight sm:text-[1.75rem]">Así te llega cada persona que aplica</h2>
            <p className="mt-3 max-w-md text-white/85">Con su experiencia, lo que le preguntaste y su contacto. La persona aplica sin crear cuenta; tú decides y le escribes por WhatsApp desde aquí.</p>
            <a href="/panel?demo=1" target="_blank" rel="noopener" className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-white px-6 font-bold text-[#0a2f5c] transition-colors hover:bg-[#dbe8fd]">Probar con un ejemplo</a>
          </div>
          <MuestraHoja />
        </div>
      </section>
    </>
  );
}
