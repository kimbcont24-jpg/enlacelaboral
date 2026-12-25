import { useState } from "react";
import { MapPin, SlidersHorizontal } from "lucide-react";

import { esClara, NIVELES, nivelDe } from "@/lib/claridad";
import { diaRD, type Vacante } from "@/lib/vacantes";
import { COMPROMISOS, enCamino } from "@/lib/inclusion";
import { palabras, relevancia } from "@/lib/buscar";
import { areas, modalidades, nivelesExperiencia, provincias, rangosSalario, tiposEmpleo } from "@/lib/data";

export type Filtros = { area: string; provincia: string; salarioMin: string; modalidad: string; experiencia: string; tipo: string; fecha: string; conSalario: string; nivel: string; incl?: string; claras?: string };

export const filtrosVacios: Filtros = { area: "", provincia: "", salarioMin: "", modalidad: "", experiencia: "", tipo: "", fecha: "", conSalario: "", nivel: "" };

// «hoy» y «ayer» son días calendario de RD (igual que el pulso de la portada); 3 y 7 son días corridos.
const fechas = [{ value: "hoy", label: "Hoy" }, { value: "ayer", label: "Ayer" }, { value: "3", label: "Últimos 3 días" }, { value: "7", label: "Última semana" }];

function Chip({ activo, onClick, children, className = "" }: { activo: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activo} className={`${className} ${activo ? "shrink-0 whitespace-nowrap rounded-full border border-primary bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground" : "shrink-0 whitespace-nowrap rounded-full border border-border bg-surface px-4 py-2 text-sm font-semibold hover:border-primary hover:text-primary"}`}>
      {children}
    </button>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={value !== "" ? "min-w-0 rounded-full border border-primary bg-primary/10 px-4 py-2 text-sm font-semibold text-primary" : "min-w-0 rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-muted-foreground hover:border-primary/50"}>
      <option value="">{label}</option>
      {options.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
    </select>
  );
}

export function FiltrosRapidos({ value, onChange, className = "" }: { value: Filtros; onChange: (f: Filtros) => void; className?: string }) {
  const set = (k: keyof Filtros) => (v: string) => onChange({ ...value, [k]: v });
  const hayFiltros = Object.values(value).some((v) => v !== "");
  const [mas, setMas] = useState(false);
  const activos = [value.area, value.provincia, value.salarioMin, value.tipo, value.fecha, value.nivel, value.incl, value.claras].filter(Boolean).length;
  // Tableta y computadora: área y lugar van en el buscador, y los atajos se ven encendidos; aquí se cuenta lo que queda guardado en «Más filtros».
  const guardados = [value.salarioMin, value.modalidad !== "Remoto" && value.modalidad, value.nivel !== "Primer empleo" && value.nivel, value.experiencia, value.tipo, value.fecha !== "hoy" && value.fecha !== "ayer" && value.fecha, value.incl].filter(Boolean).length;
  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <div className="-mx-4 flex items-center justify-start gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 md:mx-0 md:px-0 lg:gap-1.5 lg:pb-0 xl:gap-2 [&::-webkit-scrollbar]:hidden" role="group" aria-label="Atajos">
        {/* Celular: «Filtros» y la ubicación abren la misma línea de los atajos, para que la primera vacante quede a la vista. */}
        <button type="button" onClick={() => setMas((m) => !m)} aria-expanded={mas} className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-semibold md:hidden ${mas || activos ? "border-primary bg-primary/10 text-primary" : "border-border bg-surface"}`}>
          <SlidersHorizontal className="size-4" aria-hidden="true" /> Filtros{activos ? ` (${activos})` : ""}
        </button>
        <span className="relative inline-flex shrink-0 md:hidden">
          <MapPin className={`pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 ${value.provincia ? "text-primary" : "text-muted-foreground"}`} aria-hidden="true" />
          <select aria-label="Ubicación" value={value.provincia} onChange={(e) => set("provincia")(e.target.value)} className={`max-w-[10rem] truncate rounded-full border py-2 pl-9 pr-2 text-sm font-semibold ${value.provincia ? "border-primary bg-primary/10 text-primary" : "border-border bg-surface"}`}>
            <option value="">Todo el país</option>
            {provincias.slice(1).map((p) => (<option key={p} value={p}>{p}</option>))}
          </select>
        </span>
        <button type="button" onClick={() => setMas((m) => !m)} aria-expanded={mas} className={`hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-bold md:inline-flex ${mas || guardados ? "border-primary bg-primary/10 text-primary" : "border-border bg-surface hover:border-primary hover:text-primary"}`}>
          <SlidersHorizontal className="size-4" aria-hidden="true" /> {mas ? "Menos filtros" : "Más filtros"}{guardados ? ` (${guardados})` : ""}
        </button>
        {hayFiltros && <button type="button" onClick={() => onChange(filtrosVacios)} className="hidden shrink-0 px-0 py-2 text-sm font-semibold text-primary hover:underline md:block">Limpiar</button>}
        <Chip activo={value.fecha === "hoy"} onClick={() => set("fecha")(value.fecha === "hoy" ? "" : "hoy")}>Publicadas hoy</Chip>
        <Chip activo={value.fecha === "ayer"} onClick={() => set("fecha")(value.fecha === "ayer" ? "" : "ayer")}>Ayer</Chip>
        <Chip activo={value.claras === "si"} onClick={() => set("claras")(value.claras === "si" ? "" : "si")}><span className="lg:max-[1279px]:hidden">Vacantes claras</span><span className="hidden lg:max-[1279px]:inline">Claras</span> 6/6</Chip>
        <Chip activo={value.conSalario === "si"} onClick={() => set("conSalario")(value.conSalario === "si" ? "" : "si")}>Con salario<span className="lg:hidden"> visible</span></Chip>
        <Chip activo={value.nivel === "Primer empleo"} onClick={() => set("nivel")(value.nivel === "Primer empleo" ? "" : "Primer empleo")}>Primer empleo</Chip>
        <Chip className="lg:max-[1199px]:hidden" activo={value.incl === "discapacidad"} onClick={() => set("incl")(value.incl === "discapacidad" ? "" : "discapacidad")}><span className="lg:hidden">Inclusiva d</span><span className="hidden lg:inline">D</span>iscapacidad</Chip>
        <Chip className="lg:max-[1199px]:hidden" activo={value.incl === "neurodivergencia"} onClick={() => set("incl")(value.incl === "neurodivergencia" ? "" : "neurodivergencia")}>Neurodiversidad</Chip>
        <Chip activo={value.modalidad === "Remoto"} onClick={() => set("modalidad")(value.modalidad === "Remoto" ? "" : "Remoto")}>Desde casa</Chip>
      </div>
      <div className={`${mas ? "flex" : "hidden"} flex-wrap items-center justify-start gap-2 md:rounded-2xl md:border md:border-border md:bg-surface md:p-3`}>
      {/* Área y ubicación: en tableta y computadora están en el buscador. */}
      <span className="contents md:hidden"><Select label="Área" value={value.area} onChange={set("area")} options={areas.map((a) => ({ value: a, label: a }))} /></span>
      <Select label="Salario" value={value.salarioMin} onChange={set("salarioMin")} options={[...(value.salarioMin && !rangosSalario.some((r) => String(r.min) === value.salarioMin) ? [{ value: value.salarioMin, label: Number(value.salarioMin) <= 1000 ? "Dicen el sueldo" : `Desde RD$${Number(value.salarioMin).toLocaleString("es-DO")}` }] : []), ...rangosSalario.map((r) => ({ value: String(r.min), label: r.label }))]} />
      <Select label="Modalidad" value={value.modalidad} onChange={set("modalidad")} options={modalidades.map((m) => ({ value: m, label: m }))} />
      <Select label="Nivel del puesto" value={value.nivel} onChange={set("nivel")} options={NIVELES.map((n) => ({ value: n, label: n }))} />
      <Select label="Experiencia" value={value.experiencia} onChange={set("experiencia")} options={nivelesExperiencia.map((n) => ({ value: n, label: n }))} />
      <Select label="Tipo de empleo" value={value.tipo} onChange={set("tipo")} options={tiposEmpleo.map((t) => ({ value: t, label: t }))} />
      <Select label="Inclusión" value={value.incl ?? ""} onChange={set("incl")} options={[{ value: "todas", label: "Cualquier compromiso de inclusión" }, ...COMPROMISOS.map((c) => ({ value: c.id, label: c.t }))]} />
      <Select label="Fecha de publicación" value={value.fecha} onChange={set("fecha")} options={fechas} />
      {hayFiltros && (<button type="button" onClick={() => onChange(filtrosVacios)} className="md:hidden rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground hover:text-primary hover:underline">Limpiar filtros</button>)}
      </div>
    </div>
  );
}

export function filtrarJobs<T extends { area: string; provincia: string; modalidad: string; experiencia: string; tipo: string; salarioMin: number; titulo: string; empresa: string; categorias: string[]; creado: string; descripcion?: string; requisitos?: string[] }>(jobs: T[], f: Filtros, q = "") {
  const ps = palabras(q);
  return jobs.filter((j) => {
    if (ps.length && relevancia(j, ps) === 0) return false;
    if (f.area && j.area !== f.area) return false;
    if (f.provincia && j.provincia !== f.provincia) return false;
    if (f.modalidad && j.modalidad !== f.modalidad) return false;
    if (f.experiencia && j.experiencia !== f.experiencia) return false;
    // «Primer empleo» es un atajo (sin experiencia, pasantías o marcada así), no un nivel del puesto.
    if (f.nivel === "Primer empleo") { if (j.experiencia !== "Sin experiencia" && !j.categorias.includes("incl:primer-empleo") && nivelDe(j) !== "Pasantía") return false; }
    else if (f.nivel && nivelDe(j) !== f.nivel) return false;
    if (f.tipo && j.tipo !== f.tipo) return false;
    if (f.salarioMin && j.salarioMin < Number(f.salarioMin)) return false;
    if (f.conSalario && j.salarioMin <= 0) return false;
    if (f.claras && !esClara(j as unknown as Vacante)) return false;
    if (f.incl && !(f.incl === "todas" ? j.categorias.some((c) => c.startsWith("incl:")) : enCamino(j, f.incl))) return false;
    if (f.fecha === "hoy" || f.fecha === "ayer") { if (diaRD(j.creado) !== diaRD(Date.now() - (f.fecha === "ayer" ? 864e5 : 0))) return false; }
    else if (f.fecha && Date.now() - new Date(j.creado).getTime() > Number(f.fecha) * 864e5) return false;
    return true;
  });
}
