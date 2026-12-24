import { Link } from "@tanstack/react-router";
import { Check, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

import { MOTIVO, apuntarEmpresa, esCopia, medirSalarios } from "@/lib/salario-aportes";

const campo = "mt-1.5 h-12 w-full rounded-xl border border-[#0a2f5c]/20 bg-white px-3 text-base text-[#14213a] outline-none focus:ring-4 focus:ring-[#1d6ff2]/40";

/** Antesala del servicio para empresas: mide el interés antes de construirlo. No promete fecha ni precio. */
export function ListaEmpresas() {
  const [f, setF] = useState({ empresa: "", nombre: "", correo: "", puesto: "" });
  const [acepta, setAcepta] = useState(false);
  const [estado, setEstado] = useState<"" | "enviando" | "listo">("");
  const [aviso, setAviso] = useState("");
  const [copia, setCopia] = useState(false);
  useEffect(() => setCopia(esCopia()), []);
  const pon = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((a) => ({ ...a, [k]: e.target.value }));
  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.empresa.trim().length < 2 || f.nombre.trim().length < 2) return setAviso(MOTIVO["faltan"]!);
    if (!/^\S+@\S+\.\S{2,}$/.test(f.correo.trim())) return setAviso(MOTIVO["correo"]!);
    if (!acepta) return setAviso(MOTIVO["permiso"]!);
    setEstado("enviando"); setAviso("");
    const r = await apuntarEmpresa(f);
    if (r.ok) { medirSalarios("sueldo_empresa"); setEstado("listo"); } else { setEstado(""); setAviso(MOTIVO[r.motivo ?? "conexion"] ?? MOTIVO["conexion"]!); }
  };
  return (
    <section id="empresas" aria-labelledby="empresas-t" className="scroll-mt-24 rounded-3xl bg-[#ffd84d] p-6 text-[#0a2f5c] md:p-10">
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div>
          <h2 id="empresas-t" className="text-balance text-3xl font-extrabold tracking-tight md:text-4xl">¿Tu oferta es competitiva?</h2>
          <p className="mt-3 text-lg">Estamos preparando un informe para empresas: tu oferta frente al mercado, por puesto y provincia, y lo que esperan los candidatos.</p>
          <figure className="mt-6 rounded-2xl bg-white p-5">
            <figcaption className="text-sm font-bold text-[#556275]">Ejemplo con datos inventados</figcaption>
            <div className="mt-9 px-1" role="img" aria-label="Ejemplo: tu oferta de RD$28,000 queda por debajo del sueldo típico de RD$33,000">
              <div className="relative h-3 rounded-full bg-[#e3ebf6]"><span className="absolute inset-y-0 left-[30%] w-[45%] rounded-full bg-[#8ebcff]" /><span className="absolute -top-7 left-[34%] -translate-x-1/2 whitespace-nowrap text-sm font-extrabold">Tu oferta</span><span className="absolute -top-1.5 left-[34%] h-6 w-2 -translate-x-1/2 rounded-full bg-[#0a2f5c]" /><span className="absolute -top-1.5 left-[55%] h-6 w-2 -translate-x-1/2 rounded-full bg-[#ffc61a]" /><span className="absolute left-[55%] top-5 -translate-x-1/2 whitespace-nowrap text-sm font-extrabold">Mercado</span></div>
            </div>
            <p className="mt-10 text-[15px]">Tu oferta está RD$5,000 por debajo del sueldo típico del puesto.</p>
          </figure>
          <p className="mt-4 text-sm">Nunca mostrará nombres de otras empresas ni sueldos de una persona.</p>
        </div>
        {estado === "listo" ? (
          <div className="grid place-items-center rounded-2xl bg-white p-8 text-center" aria-live="polite"><div><span className="mx-auto grid size-14 place-items-center rounded-full bg-[#0a2f5c] text-white"><Check className="size-7" aria-hidden="true" /></span><p className="mt-4 text-2xl font-extrabold">Ya estás en la lista</p><p className="mt-2">Te escribimos cuando esté listo.</p>{copia && <p className="mt-2 text-sm">Página de prueba: no se guardó nada.</p>}</div></div>
        ) : (
          <form onSubmit={(e) => void enviar(e)} noValidate className="grid content-start gap-4">
            <p className="text-lg font-extrabold">Entérate primero</p>
            <label className="text-sm font-bold">Empresa<input value={f.empresa} onChange={pon("empresa")} maxLength={90} autoComplete="organization" className={campo} /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-bold">Tu nombre<input value={f.nombre} onChange={pon("nombre")} maxLength={70} autoComplete="name" className={campo} /></label>
              <label className="text-sm font-bold">Correo de trabajo<input type="email" value={f.correo} onChange={pon("correo")} maxLength={120} autoComplete="email" className={campo} /></label>
            </div>
            <label className="text-sm font-bold">¿Qué puesto quieres comparar? (opcional)<input value={f.puesto} onChange={pon("puesto")} maxLength={70} autoComplete="off" className={campo} /></label>
            <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#0a2f5c]" /><span>Acepto que Enlace Laboral guarde estos datos para avisarme de este informe. <Link to="/privacidad" hash="sueldos" className="font-semibold underline">Privacidad</Link></span></label>
            {aviso && <p role="alert" className="rounded-lg bg-white px-3 py-2 text-sm font-bold text-[#a11]">{aviso}</p>}
            <button type="submit" disabled={estado === "enviando"} className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-[#0a2f5c] px-6 text-lg font-extrabold text-white hover:bg-[#123f78] disabled:opacity-60">{estado === "enviando" && <Loader2 className="size-5 animate-spin" aria-hidden="true" />} Apuntar mi empresa</button>
            <p className="text-sm">¿Buscas personal ahora? <Link to="/empresas" className="font-extrabold underline">Publica tu vacante gratis</Link></p>
          </form>
        )}
      </div>
    </section>
  );
}
