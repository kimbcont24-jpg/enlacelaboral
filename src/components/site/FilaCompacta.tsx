import { Link } from "@tanstack/react-router";
import { BadgeCheck, MapPin } from "lucide-react";

import { useApply } from "@/components/site/apply-context";
import { ChipCercania } from "@/components/site/CercaDeTi";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { BotonGuardar, ChipConsultora, ChipLinkedIn, SelloReclutador } from "@/components/site/JobCard";
import { ChipEstado } from "@/components/site/SelloEstado";
import { ParaTiChip, useAfinidad } from "@/lib/afinidad";
import { diasRestantes, esClara, esNueva, venceTexto } from "@/lib/claridad";
import { esVacantePublica } from "@/lib/colecciones";
import { usePostulaciones } from "@/lib/postulaciones";
import { nombreEmpresa } from "@/lib/presentar";
import { useAhora } from "@/lib/reloj";
import type { Vacante } from "@/lib/vacantes";

const COLUMNAS = "lg:grid lg:grid-cols-[minmax(0,1fr)_10.5rem_9rem_5.25rem_8.75rem] lg:items-center lg:gap-4 xl:grid-cols-[minmax(0,1fr)_12.5rem_12rem_6.5rem_9.5rem] xl:gap-5";

/** Los títulos de las columnas (solo computadora). */
export function CabezaCompacta() {
  return (
    <div aria-hidden="true" className={`hidden border-b border-border bg-secondary/50 px-5 py-2.5 text-[13px] font-bold text-muted-foreground ${COLUMNAS}`}>
      <span>Puesto y empresa</span><span>Sueldo al mes</span><span>Dónde</span><span>Publicada</span><span />
    </div>
  );
}

/** Una vacante por línea, para revisar muchas rápido y comparar sueldos. En el celular, dos o tres líneas cortas. */
export function FilaCompacta({ job }: { job: Vacante }) {
  const ahora = useAhora();
  const aplicar = useApply();
  const { yaAplico } = usePostulaciones();
  const afin = useAfinidad(job);
  const conSueldo = job.salarioMin > 0;
  const modalidad = job.modalidad === "Remoto" ? "Desde casa" : job.modalidad;
  const pronto = diasRestantes(job, ahora) <= 5;
  return (
    <article className={`group relative px-4 py-3 transition-colors hover:bg-[#1d6ff2]/[0.04] lg:px-5 ${COLUMNAS}`}>
      {job.destacada && <span aria-hidden="true" className="absolute inset-y-2.5 left-0 w-1 rounded-r-full bg-[#ffd84d]" />}
      <div className="flex min-w-0 items-start gap-3 lg:items-center">
        <EmpresaAvatar nombre={job.empresa} className="size-10 text-base" />
        <div className="min-w-0 flex-1 pr-11 lg:pr-0">
          <h3 className="text-[15px] font-extrabold leading-snug">
            <Link to="/vacantes/$id" params={{ id: job.id }} className="after:absolute after:inset-0 group-hover:text-[#1557c4]">{job.titulo}</Link>
          </h3>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="max-w-full truncate text-sm text-muted-foreground">{job.particular ? "Hogar particular" : nombreEmpresa(job.empresa)}</p>
            {esVacantePublica(job) && <ChipEstado />}
            {job.recluta && <ChipConsultora />}
            {job.reclutador && <SelloReclutador />}
            <ChipLinkedIn job={job} />
            {job.destacada && <span className="rounded-full bg-[#ffd84d] px-2 py-0.5 text-[11px] font-extrabold text-[#3d2f00]">Destacada</span>}
            {esClara(job) && <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0a7a4b]"><BadgeCheck className="size-3.5" aria-hidden="true" /> Clara 6/6</span>}
            {yaAplico(job.id) && <span className="rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-bold text-success">Ya aplicaste</span>}
            <ParaTiChip r={afin} />
          </div>
        </div>
      </div>
      <p className={`mt-1.5 pl-[3.25rem] text-[15px] lg:mt-0 lg:pl-0 ${conSueldo ? "font-extrabold tabular-nums text-success lg:text-sm xl:text-[15px]" : "text-muted-foreground lg:text-sm"}`}>{conSueldo ? <>{job.salario}<span className="text-xs font-semibold text-muted-foreground lg:hidden"> al mes</span></> : <><span className="lg:hidden">Sueldo no indicado</span><span className="hidden lg:inline">No indicado</span></>}</p>
      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 pl-[3.25rem] text-[13px] text-muted-foreground lg:mt-0 lg:block lg:pl-0 lg:text-sm">
        <span className="inline-flex items-center gap-1"><MapPin className="size-3.5 shrink-0" aria-hidden="true" /> {job.provincia}<ChipCercania job={job} className="ml-1" /></span>
        <span className="lg:block lg:pl-[1.125rem] lg:text-[13px]">{modalidad}</span>
        <span className={`lg:hidden ${esNueva(job, ahora) ? "font-bold text-[#1557c4]" : ""}`}>{job.publicado}</span>
        {pronto && <span className="font-bold text-destructive lg:hidden">{venceTexto(job, ahora)}</span>}
      </div>
      <div className="hidden text-[13px] text-muted-foreground lg:block">
        <span className={esNueva(job, ahora) ? "font-bold text-[#1557c4]" : ""}>{job.publicado}</span>
        {pronto && <span className="block font-bold text-destructive">{venceTexto(job, ahora)}</span>}
      </div>
      {/* En el celular solo se guarda: tocar la línea abre la vacante, y ahí se aplica. */}
      <div className="absolute right-3 top-3 z-10 flex items-center justify-end gap-2 lg:relative lg:inset-auto">
        <button type="button" onClick={() => aplicar(job)} aria-label={`Aplicar a ${job.titulo}`} data-aplicar className="hidden h-10 rounded-xl bg-[#1d6ff2]/10 px-4 xl:px-5 text-sm font-bold text-[#1557c4] ring-1 ring-[#1d6ff2]/25 transition-colors hover:bg-[#1d6ff2] hover:text-white focus-visible:bg-[#1d6ff2] focus-visible:text-white lg:block">Aplicar</button>
        <BotonGuardar id={job.id} />
      </div>
    </article>
  );
}
