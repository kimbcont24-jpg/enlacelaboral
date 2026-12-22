import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";

import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { SimboloEstado } from "@/components/site/SelloEstado";
import { GRUPOS_ESTADO, type InstitucionEstado } from "@/lib/estado";

const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const PRIMERAS = 24;

/** Todas las instituciones del Estado, con buscador y por tipo. Las que tienen vacantes abiertas salen primero. */
export function InstitucionesEstado({ lista }: { lista: InstitucionEstado[] }) {
  const [q, setQ] = useState("");
  const [grupo, setGrupo] = useState("");
  const [todas, setTodas] = useState(false);
  const cuenta = useMemo(() => { const m = new Map<string, number>(); for (const i of lista) m.set(i.grupo, (m.get(i.grupo) ?? 0) + 1); return m; }, [lista]);
  const filtradas = useMemo(() => lista.filter((i) => (!grupo || i.grupo === grupo) && (!q.trim() || norm(i.nombre).includes(norm(q.trim())))), [lista, grupo, q]);
  const conVacantes = useMemo(() => lista.filter((i) => i.n > 0).length, [lista]);
  if (!lista.length) return null;
  const recorta = !todas && !q.trim() && !grupo && filtradas.length > PRIMERAS;
  const chip = (activo: boolean) => `inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ring-1 transition-colors ${activo ? "bg-[#0a2f5c] text-white ring-[#0a2f5c]" : "bg-background ring-border hover:ring-[#0a2f5c]/50"}`;

  return (
    <section id="instituciones" aria-labelledby="t-instituciones" className="mt-14 scroll-mt-24 rounded-3xl border border-border bg-surface p-5 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#0a2f5c] text-[#ffd84d]"><SimboloEstado className="size-8" /></span>
          <div>
            <h2 id="t-instituciones" className="text-2xl font-extrabold tracking-tight sm:text-3xl">Todas las instituciones del Estado</h2>
            <p className="mt-1 text-muted-foreground">{lista.length} instituciones públicas. {conVacantes === 0 ? "Hoy ninguna tiene vacantes abiertas en Enlace." : conVacantes === 1 ? "1 tiene vacantes abiertas hoy y sale primero." : `${conVacantes} tienen vacantes abiertas hoy y salen primero.`}</p>
          </div>
        </div>
        <label className="relative w-full sm:w-72">
          <span className="sr-only">Buscar institución</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar institución o siglas" className="h-11 w-full rounded-xl border border-border bg-background pl-10 pr-4 text-base outline-none focus-visible:ring-2 focus-visible:ring-[#1d6ff2] sm:text-sm" />
        </label>
      </div>

      <div className="-mx-5 mt-5 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Tipo de institución">
        <button type="button" aria-pressed={!grupo} onClick={() => setGrupo("")} className={chip(!grupo)}>Todas <span className="text-xs opacity-70">{lista.length}</span></button>
        {GRUPOS_ESTADO.filter((g) => cuenta.get(g.id)).map((g) => (
          <button key={g.id} type="button" aria-pressed={grupo === g.id} onClick={() => setGrupo(grupo === g.id ? "" : g.id)} className={chip(grupo === g.id)}>{g.t} <span className="text-xs opacity-70">{cuenta.get(g.id)}</span></button>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">{filtradas.length} instituciones</p>
      {filtradas.length > 0 ? (
        <ul className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {/* Las que no se muestran al inicio siguen en la página (ocultas) para que Google las encuentre. */}
          {filtradas.map((i, k) => (
            <li key={i.slug} className={recorta && k >= PRIMERAS ? "hidden" : "min-w-0"}>
              <Link to="/empresa/$id" params={{ id: i.slug }} className={`group flex h-full items-center gap-3 rounded-2xl border p-3 transition-colors hover:border-[#1d6ff2]/50 ${i.n > 0 ? "border-[#0a2f5c]/25 bg-[#eef5ff]" : "border-border bg-background"}`}>
                <EmpresaAvatar nombre={i.nombre} estado className="size-11 text-lg" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-[15px] font-bold leading-snug group-hover:text-[#1557c4]">{i.nombre}</span>
                  <span className={`mt-0.5 block text-xs ${i.n > 0 ? "font-bold text-[#0f7a43]" : "text-muted-foreground"}`}>{i.n === 0 ? "Sin vacantes abiertas hoy" : i.n === 1 ? "1 vacante abierta" : `${i.n} vacantes abiertas`}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 rounded-2xl bg-background p-5 text-sm text-muted-foreground">No encontramos una institución con ese nombre. Prueba con las siglas o con otra palabra.</p>
      )}
      {recorta && (
        <div className="mt-6 text-center">
          <button type="button" onClick={() => setTodas(true)} className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#0a2f5c] px-6 font-extrabold text-white hover:bg-[#0d3b73]">Ver las {filtradas.length} instituciones <ChevronDown className="size-4" aria-hidden="true" /></button>
        </div>
      )}
      <p className="mt-5 text-xs text-muted-foreground">El distintivo del edificio es de Enlace Laboral para reconocer empleos públicos. Enlace Laboral es una plataforma privada y no representa al Estado.</p>
    </section>
  );
}
