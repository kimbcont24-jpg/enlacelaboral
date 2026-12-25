import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";

import { ChipEstado } from "@/components/site/SelloEstado";
import { esVacantePublica } from "@/lib/colecciones";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { BotonGuardar, ChipConsultora, ChipLinkedIn, ClaridadPill, SelloReclutador } from "@/components/site/JobCard";
import { InclusionPills } from "@/components/site/InclusionPills";
import { useApply } from "@/components/site/apply-context";
import { diasRestantes, esNueva, venceTexto } from "@/lib/claridad";
import { viaAplicar } from "@/lib/mensajes";
import type { Vacante } from "@/lib/vacantes";
import { nombreEmpresa } from "@/lib/presentar";
import { ChipCercania } from "@/components/site/CercaDeTi";
import { useAhora } from "@/lib/reloj";

/** Tarjeta compacta para cuadrículas (portada). */
export function VacanteTarjeta({ job, conFecha = false }: { job: Vacante; /** Dice cuándo salió (listado de /vacantes). */ conFecha?: boolean }) {
  const ahora = useAhora();
  const aplicar = useApply();
  const etiqueta = job.modalidad === "Remoto" ? "Desde casa" : job.tipo;
  const conSueldo = job.salarioMin > 0;
  return (
    <article className={`group lift relative flex flex-col overflow-hidden rounded-3xl border bg-surface ${conFecha ? "p-4" : "p-5"} ${job.destacada ? "border-[#e8c22e]/60" : "border-border"}`}>
      {job.destacada && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ffd84d] to-[#ffb020]" />}
      <div className="flex items-start gap-3">
        <EmpresaAvatar nombre={job.empresa} className="size-11 text-lg" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold text-muted-foreground">{nombreEmpresa(job.empresa)}</p>
          <h3 className="mt-0.5 text-[1.05rem] font-extrabold leading-[1.25] tracking-[-0.01em]">
            <Link to="/vacantes/$id" params={{ id: job.id }} className="text-balance after:absolute after:inset-0 after:rounded-3xl group-hover:text-[#1557c4]">{job.titulo}</Link>
          </h3>
        </div>
      </div>
      {/* El sueldo es lo primero que se mira: en verde si lo hay; si no, se dice claro (así se nota quién publica completo). */}
      {conSueldo ? (
        <p className={`${conFecha ? "mt-2.5" : "mt-4"} flex items-baseline gap-1.5`}>
          <span className="font-display text-[1.2rem] font-bold tracking-tight tabular-nums text-success">{job.salario}</span>
          <span className="text-xs font-semibold text-muted-foreground">al mes</span>
        </p>
      ) : (
        <p className={`${conFecha ? "mt-2.5" : "mt-4"} text-sm font-semibold text-muted-foreground/80`}>Sueldo no indicado</p>
      )}
      <p className={`${conFecha ? "mt-1" : "mt-2"} flex items-center gap-1 text-sm text-muted-foreground`}><MapPin className="size-3.5 shrink-0" aria-hidden="true" /> {job.provincia}<ChipCercania job={job} className="ml-1" />{conFecha && <span>· {job.publicado}</span>}</p>
      {/* En el listado, todas las etiquetas van seguidas: la tarjeta queda más baja con lo mismo. */}
      <div className={conFecha ? "mt-2.5 flex flex-wrap items-center gap-1.5" : "contents"}>
      <div className={conFecha ? "contents" : "mt-3 flex flex-wrap items-center gap-1.5"}>
        <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-bold text-primary">{etiqueta}</span>
        {esVacantePublica(job) && <ChipEstado />}
        {job.recluta && <ChipConsultora />}
        {job.reclutador && <SelloReclutador />}
        <ChipLinkedIn job={job} />
        {job.destacada && <span className="rounded-md bg-[#ffd84d] px-2 py-0.5 text-xs font-extrabold text-[#3d2f00]">Destacada</span>}
        {esNueva(job, ahora) && <span className="rounded-md bg-cta px-2 py-0.5 text-xs font-bold text-cta-foreground">Nueva</span>}
        {diasRestantes(job, ahora) <= 5 && <span className="text-xs font-bold text-destructive">{venceTexto(job, ahora)}</span>}
      </div>
      <div className={conFecha ? "contents" : "mt-3 flex flex-wrap items-center gap-1.5"}>
        <ClaridadPill job={job} />
        <InclusionPills categorias={job.categorias} />
        <span className="rounded-full border border-border px-2.5 py-1 text-xs font-semibold text-muted-foreground">{viaAplicar(job).texto}</span>
      </div>
      </div>
      <div className={`relative z-10 mt-auto flex gap-2 ${conFecha ? "pt-3" : "pt-4"}`}>
        {/* Suave en reposo y sólido al pasar por la tarjeta: seis botones azules fuertes competían entre sí. */}
        <button onClick={() => aplicar(job)} className="h-11 flex-1 rounded-xl bg-[#1d6ff2]/10 text-base font-bold text-[#1557c4] ring-1 ring-[#1d6ff2]/25 transition-colors hover:bg-[#1d6ff2] hover:text-white group-hover:bg-[#1d6ff2] group-hover:text-white focus-visible:bg-[#1d6ff2] focus-visible:text-white">Aplicar</button>
        <div className="[&_button]:size-11"><BotonGuardar id={job.id} /></div>
      </div>
    </article>
  );
}

/** La misma forma de la tarjeta mientras llega la de verdad (la espera se siente más corta que con un texto suelto). */
export function TarjetaEspera() {
  return (
    <div aria-hidden="true" className="flex h-full min-h-[16rem] animate-pulse flex-col rounded-3xl border border-border bg-surface p-5">
      <div className="flex gap-3"><div className="size-11 rounded-[30%] bg-secondary" /><div className="flex-1 space-y-2 pt-1"><div className="h-3 w-1/3 rounded bg-secondary" /><div className="h-4 w-4/5 rounded bg-secondary" /></div></div>
      <div className="mt-5 h-4 w-2/5 rounded bg-secondary" /><div className="mt-3 h-3 w-1/4 rounded bg-secondary" />
      <div className="mt-auto h-11 rounded-xl bg-secondary" />
    </div>
  );
}
