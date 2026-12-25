import { InclusionPills } from "@/components/site/InclusionPills";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, Bookmark, Briefcase, Clock, MapPin, Monitor } from "lucide-react";

import { ChipEstado } from "@/components/site/SelloEstado";
import { esVacantePublica } from "@/lib/colecciones";
import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { AdminAcciones } from "@/components/site/AdminAcciones";
import { useApply } from "@/components/site/apply-context";
import { claridad, diasRestantes, esNueva, nivelDe, venceTexto, verificacion } from "@/lib/claridad";
import { useGuardados } from "@/lib/guardados";
import { viaAplicar } from "@/lib/mensajes";
import { usePostulaciones } from "@/lib/postulaciones";
import { esDeLinkedIn, type Vacante } from "@/lib/vacantes";
import { ParaTiChip, useAfinidad } from "@/lib/afinidad";
import { lema, nombreEmpresa } from "@/lib/presentar";
import { ChipCercania } from "@/components/site/CercaDeTi";
import { useAhora } from "@/lib/reloj";

export function ClaridadPill({ job, className = "" }: { job: Vacante; className?: string }) {
  const c = claridad(job);
  if (c.puntos === c.total) return <SelloClara className={className} />;
  // Medida neutra («5 de 6 datos»), no un juicio («claridad media»): informa sin castigar y deja que el sello 6/6 resalte.
  const tono = c.nivel === "Alta" ? "bg-success/10 text-success" : "bg-secondary text-muted-foreground";
  const falta = c.falta.length ? `Falta: ${c.falta.join(", ").toLowerCase()}.` : "";
  return (
    <span title={`${c.puntos} de ${c.total} datos clave. ${falta} Pregúntalo antes de la entrevista.`} aria-label={`${c.puntos} de ${c.total} datos clave. ${falta}`} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${tono} ${className}`}>
      <span aria-hidden="true" className="flex gap-0.5">{Array.from({ length: c.total }, (_, i) => <span key={i} className={`h-2.5 w-1 rounded-full ${i < c.puntos ? "bg-current" : "bg-current opacity-20"}`} />)}</span>
      {c.puntos} de {c.total} datos
    </span>
  );
}

/** Sello para las vacantes 6/6. Dice que la información está completa, no que la empresa sea buena. */
export function SelloClara({ className = "", grande = false }: { className?: string; grande?: boolean }) {
  return (
    <span title="Vacante clara: trae salario, empresa, requisitos, funciones, cómo aplicar y fuente (6 de 6). Mide la información, no la empresa." className={`inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0a7a4b] to-[#12a05f] font-extrabold text-white shadow-[0_2px_8px_-2px_rgb(18_160_95/0.5)] ${grande ? "px-3.5 py-1.5 text-sm" : "px-2.5 py-1 text-xs"} ${className}`}>
      <BadgeCheck className={grande ? "size-4" : "size-3.5"} aria-hidden="true" /> Vacante clara 6/6
    </span>
  );
}

/** Sello para las vacantes tomadas de LinkedIn Empleos: se ve de inmediato que no son publicaciones directas en Enlace y que se aplica allá. */
export function ChipLinkedIn({ job, className = "", grande = false }: { job: Pick<Vacante, "fuente" | "fuenteUrl" | "aplicar">; className?: string; grande?: boolean }) {
  if (!esDeLinkedIn(job)) return null;
  return (
    <span title="Vacante tomada de LinkedIn Empleos. Se aplica en LinkedIn, fuera de Enlace Laboral." className={`inline-flex items-center gap-1 rounded-full bg-[#0a66c2] font-extrabold text-white ${grande ? "px-3 py-1 text-xs" : "px-2 py-0.5 text-[11px]"} ${className}`}>
      <span aria-hidden="true" className={`grid place-items-center rounded-[3px] bg-white font-black leading-none text-[#0a66c2] ${grande ? "size-4 text-[11px]" : "size-3.5 text-[10px]"}`}>in</span> De LinkedIn
    </span>
  );
}

/**
 * Quien recluta por su cuenta (21 dic 2026). Dice solo lo que se comprobó: que la vacante sale de su perfil profesional
 * de LinkedIn, enlazado en Fuente. No se muestra su nombre.
 */
export function SelloReclutador({ oscuro = false, className = "" }: { oscuro?: boolean; className?: string }) {
  return (
    <span title="Reclutador verificado: comprobamos que la vacante sale de su perfil profesional de LinkedIn. El enlace está en Fuente. No es una recomendación." className={`inline-flex items-center gap-1 rounded-full text-xs font-extrabold ${oscuro ? "bg-[#7ee2a8]/15 px-2.5 py-0.5 text-[#7ee2a8]" : "bg-[#eafaf1] px-2 py-0.5 text-[#0b5a32]"} ${className}`}>
      <BadgeCheck className="size-3.5" aria-hidden="true" /> Reclutador verificado
    </span>
  );
}

/** Vacante que publica una consultora de reclutamiento, para sí o para un cliente. */
export function ChipConsultora({ className = "" }: { className?: string }) {
  return <span title="La gestiona una consultora que recluta para otras empresas." className={`inline-flex items-center rounded-full bg-[#efe7ff] px-2 py-0.5 text-xs font-extrabold text-[#4b2a94] ${className}`}>Consultora</span>;
}

export function BotonGuardar({ id, grande = false }: { id: string; grande?: boolean }) {
  const { guardada, alternar } = useGuardados();
  const si = guardada(id);
  return (
    <button
      type="button"
      onClick={() => alternar(id)}
      aria-pressed={si}
      aria-label={si ? "Quitar de guardadas" : "Guardar vacante"}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border font-semibold transition-colors ${grande ? "h-11 w-full text-sm" : "size-10"} ${si ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:border-primary hover:text-primary"}`}
    >
      <Bookmark className={`size-4 ${si ? "fill-current" : ""}`} aria-hidden="true" />
      {grande && (si ? "Guardada" : "Guardar")}
    </button>
  );
}

/** «Verificada hace 2 días»: solo si se comprobó en la última semana (en la ficha se ve siempre, con su detalle). */
function Verificada({ job }: { job: Vacante }) {
  const v = verificacion(job, useAhora());
  if (!v.fresca) return null;
  return <span title={v.quien} className="inline-flex items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-bold text-success"><BadgeCheck className="size-3.5" aria-hidden="true" />{v.corto}</span>;
}

export function JobCard({ job }: { job: Vacante }) {
  const ahora = useAhora();
  const aplicar = useApply();
  const nueva = esNueva(job, ahora);
  const afin = useAfinidad(job);
  const pronto = diasRestantes(job, ahora) <= 5;
  const conSueldo = job.salarioMin > 0;
  const via = viaAplicar(job);
  const { yaAplico } = usePostulaciones();
  const resumen = lema(job, 150);
  const publica = esVacantePublica(job);
  return (
    <article className={`group relative overflow-hidden rounded-3xl border bg-surface p-5 transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-[#1d6ff2]/40 hover:shadow-[var(--shadow-lift)] ${job.destacada ? "border-[#e8c22e]/60" : "border-border"}`}>
      {job.destacada && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#ffd84d] to-[#ffb020]" />}
      <div className="flex items-start gap-3.5">
        <EmpresaAvatar nombre={job.empresa} className="size-12 text-xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-muted-foreground">{job.particular ? "Hogar particular" : nombreEmpresa(job.empresa)}</p>
          <h3 className="mt-0.5 text-[1.15rem] font-extrabold leading-[1.25] tracking-[-0.01em]">
            <Link to="/vacantes/$id" params={{ id: job.id }} className="text-balance after:absolute after:inset-0 after:rounded-3xl group-hover:text-[#1557c4]">{job.titulo}</Link>
          </h3>
        </div>
      </div>

      {(publica || job.destacada || nueva || yaAplico(job.id) || esDeLinkedIn(job) || job.recluta || job.reclutador) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {publica && <ChipEstado />}
          {job.recluta && <ChipConsultora />}
          {job.reclutador && <SelloReclutador />}
          <ChipLinkedIn job={job} />
          {job.destacada && <span className="rounded-full bg-[#ffd84d] px-2.5 py-0.5 text-[11px] font-extrabold text-[#3d2f00]">Destacada</span>}
          {nueva && <span className="rounded-full bg-cta px-2.5 py-0.5 text-[11px] font-bold text-cta-foreground">Nueva</span>}
          {yaAplico(job.id) && <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-[11px] font-bold text-success">Ya aplicaste</span>}
          <ParaTiChip r={afin} className="text-[11px]" />
        </div>
      )}

      {conSueldo && (
        <p className="mt-3.5 flex items-baseline gap-1.5">
          <span className="font-display text-[1.3rem] font-bold tracking-tight tabular-nums text-success">{job.salario}</span>
          <span className="text-xs font-semibold text-muted-foreground">al mes</span>
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-foreground/75">
        <span className="inline-flex items-center gap-1.5"><MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /> {job.provincia}<ChipCercania job={job} /></span>
        <span className="inline-flex items-center gap-1.5"><Monitor className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /> {job.modalidad === "Remoto" ? "Desde casa" : job.modalidad}</span>
        <span className="inline-flex items-center gap-1.5"><Briefcase className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /> {job.tipo}</span>
      </div>

      {resumen && <p className="mt-3 line-clamp-2 text-[15px] leading-relaxed text-muted-foreground">{resumen}</p>}

      <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
        <Verificada job={job} />
        <ClaridadPill job={job} />
        <InclusionPills categorias={job.categorias} />
        <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary">{nivelDe(job)}</span>
        <span className="rounded-full border border-border px-2.5 py-1 text-xs font-semibold text-muted-foreground">{via.texto}</span>
      </div>

      <div className="relative z-10 mt-4 flex items-center gap-2 border-t border-border pt-4">
        <button onClick={() => aplicar(job)} className="btn-aplicar h-11 flex-1 rounded-xl px-5 text-base sm:max-w-[14rem]">Aplicar</button>
        <Link to="/vacantes/$id" params={{ id: job.id }} className="hidden h-11 items-center rounded-xl border border-border px-4 text-sm font-semibold hover:border-primary hover:text-primary sm:inline-flex">Ver detalles</Link>
        <div className="[&_button]:size-11"><BotonGuardar id={job.id} /></div>
        <span className="ml-auto flex shrink-0 flex-col items-end text-right text-xs leading-tight text-muted-foreground">
          <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden="true" /> {job.publicado}</span>
          <span className={pronto ? "mt-0.5 font-bold text-destructive" : "mt-0.5"}>{venceTexto(job, ahora)}</span>
        </span>
      </div>
      <div className="relative z-10"><AdminAcciones job={job} /></div>
    </article>
  );
}

/** La misma vacante en una tarjeta fina, para las listas largas (/empleos/… y /vacantes en el celular): lo que decide si se abre, y nada más. */
export function JobCardFina({ job, sinLugar = false }: { job: Vacante; sinLugar?: boolean }) {
  const ahora = useAhora();
  const aplicar = useApply();
  const { yaAplico } = usePostulaciones();
  const afin = useAfinidad(job);
  const c = claridad(job);
  const punto = <span aria-hidden="true" className="text-border max-sm:hidden">•</span>;
  return (
    <article className={`group relative rounded-2xl border bg-surface px-4 py-3.5 transition-[border-color,box-shadow] duration-200 hover:border-[#1d6ff2]/50 hover:shadow-[var(--shadow-lift)] ${job.destacada ? "border-[#e8c22e]/70" : "border-border"}`}>
      <div className="flex items-start gap-3.5 sm:items-center">
        <EmpresaAvatar nombre={job.empresa} className="size-11 text-lg" />
        <div className="min-w-0 flex-1">
          <h3 className="text-[1.05rem] font-extrabold leading-snug tracking-[-0.01em]">
            <Link to="/vacantes/$id" params={{ id: job.id }} className="after:absolute after:inset-0 after:rounded-2xl group-hover:text-[#1557c4]">{job.titulo}</Link>
          </h3>
          <p className="truncate text-sm font-medium text-muted-foreground">{job.particular ? "Hogar particular" : nombreEmpresa(job.empresa)}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm text-foreground/75 sm:gap-x-2">
            {job.salarioMin > 0 && <><b className="font-extrabold tabular-nums text-success">{job.salario}</b>{punto}</>}
            {!sinLugar && <><span>{job.provincia.replace(/\s*\(.*?\)/, "")}</span><ChipCercania job={job} />{punto}</>}
            {/* En el celular «Presencial» se sobreentiende: solo se dice lo distinto. */}
            <span className={job.modalidad === "Presencial" ? "max-sm:hidden" : ""}>{job.modalidad === "Remoto" ? "Desde casa" : job.modalidad}</span>{punto}
            <span className={esNueva(job, ahora) ? "font-bold text-[#1557c4]" : "text-muted-foreground"}>{job.publicado}</span>
            {diasRestantes(job, ahora) <= 5 && <span className="font-bold text-destructive">{venceTexto(job, ahora)}</span>}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 empty:hidden">
            {esVacantePublica(job) && <ChipEstado />}
            {job.recluta && <ChipConsultora />}
            {job.reclutador && <SelloReclutador />}
            <ChipLinkedIn job={job} />
            {job.destacada && <span className="rounded-full bg-[#ffd84d] px-2 py-0.5 text-[11px] font-extrabold text-[#3d2f00]">Destacada</span>}
            {c.puntos === c.total && <SelloClara />}
            <InclusionPills categorias={job.categorias} />
            {yaAplico(job.id) && <span className="rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-bold text-success">Ya aplicaste</span>}
            <ParaTiChip r={afin} className="text-[11px]" />
          </div>
        </div>
        <div className="relative z-10 flex shrink-0 flex-col-reverse items-end gap-2 sm:flex-row sm:items-center">
          <span className="[&_button]:size-11"><BotonGuardar id={job.id} /></span>
          <button type="button" onClick={() => aplicar(job)} aria-label={`Aplicar a ${job.titulo}`} className="btn-aplicar h-11 rounded-xl px-4 text-sm sm:px-6">Aplicar</button>
        </div>
      </div>
      <div className="relative z-10"><AdminAcciones job={job} /></div>
    </article>
  );
}
