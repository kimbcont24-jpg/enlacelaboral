import { Link } from "@tanstack/react-router";
import { useMemo, useState, type ComponentType } from "react";
import { ChevronDown, MapPin, Search } from "lucide-react";

import { slug } from "@/lib/empleos";

/**
 * «Ver todas las empresas del sector» (Enlace Turismo, Enlace Industria…): directorio completo con buscador.
 * Las registradas (aliadas) salen primero, con el sello dorado; las demás con el sello del sector.
 */
export type EmpresaSector = { nombre: string; n: number; polo: string; aliado: boolean };

const norm = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function DirectorioSector({ empresas, nombrePolo, Sello, aliadoTexto, sector, boton, colorSello = "dorado" }: {
  empresas: EmpresaSector[];
  nombrePolo: (id: string) => string | undefined;
  Sello: ComponentType<{ className?: string; aliado?: boolean }>;
  aliadoTexto: string;
  sector: string;
  /** Texto del botón; por defecto «Ver todas las empresas de {sector}». */
  boton?: string;
  /** Color del sello de aliada, como se nombra en el texto. */
  colorSello?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const [q, setQ] = useState("");
  const [solo, setSolo] = useState(false);
  const ordenadas = useMemo(() => [...empresas].sort((a, b) => Number(b.aliado) - Number(a.aliado) || b.n - a.n || a.nombre.localeCompare(b.nombre, "es")), [empresas]);
  const aliadas = useMemo(() => empresas.filter((e) => e.aliado).length, [empresas]);
  const lista = useMemo(() => ordenadas.filter((e) => (!solo || e.aliado) && (!q.trim() || norm(e.nombre).includes(norm(q.trim())))), [ordenadas, solo, q]);

  return (
    <div className="mt-8">
      <div className="flex justify-center">
        <button type="button" aria-expanded={abierto} aria-controls="directorio-sector" onClick={() => setAbierto((x) => !x)} className="fx-btn inline-flex h-12 items-center gap-2.5 rounded-xl bg-[#0a2f5c] px-6 font-extrabold text-white shadow-[0_14px_30px_-14px_rgba(10,47,92,.8)]">
          {abierto ? "Ocultar el directorio" : (boton ?? `Ver todas las empresas de ${sector}`)}
          <span className="rounded-full bg-[#ffd84d] px-2.5 py-0.5 text-sm text-[#0a2f5c]">{empresas.length}</span>
          <ChevronDown className={`size-4 transition-transform duration-300 ${abierto ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
      </div>

      {abierto && (
        <div id="directorio-sector" className="dir-abre mt-6 rounded-3xl border border-border bg-surface p-5 shadow-[0_24px_60px_-40px_rgba(10,47,92,.6)] md:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h3 className="text-2xl font-extrabold tracking-tight">Todas las empresas de {sector}</h3>
              <p className="mt-1 text-sm text-muted-foreground">Las que tienen el sello {colorSello} de <b className="text-foreground">{aliadoTexto}</b> registraron su cuenta en Enlace o nos envían sus vacantes directo.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative">
                <span className="sr-only">Buscar empresa</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar empresa…" className="h-11 w-60 rounded-full border border-border bg-background pl-9 pr-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#1d6ff2]" />
              </label>
              {aliadas > 0 && (
                <button type="button" aria-pressed={solo} onClick={() => setSolo((x) => !x)} className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-bold ring-1 transition ${solo ? "bg-[#ffd84d] text-[#0a2f5c] ring-[#ffd84d]" : "bg-background ring-border hover:ring-[#0a2f5c]/40"}`}>
                  Solo aliadas <b className="opacity-60">{aliadas}</b>
                </button>
              )}
            </div>
          </div>

          <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">{lista.length === 1 ? "1 empresa" : `${lista.length} empresas`}</p>
          {lista.length > 0 ? (
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {lista.map((e) => (
                <li key={e.nombre}>
                  <Link to="/empresa/$id" params={{ id: slug(e.nombre) }} className={`group flex h-full items-center gap-3 rounded-2xl border p-3 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-22px_rgba(10,47,92,.6)] ${e.aliado ? "border-[#ffd84d] bg-[#fffbea]" : "border-border bg-background"}`}>
                    <Sello aliado={e.aliado} className="size-12 shrink-0 transition-transform duration-500 group-hover:rotate-[20deg]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-extrabold group-hover:text-[#1557c4]">{e.nombre}</span>
                      <span className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground"><MapPin className="size-3 shrink-0" aria-hidden="true" />{nombrePolo(e.polo)} · {e.n === 0 ? "Sin vacantes abiertas hoy" : e.n === 1 ? "1 vacante" : `${e.n} vacantes`}</span>
                      {e.aliado && <span className="mt-1 inline-block rounded-full bg-[#ffd84d] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0a2f5c]">{aliadoTexto}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 rounded-2xl bg-background p-5 text-sm text-muted-foreground">No encontramos empresas con ese nombre en {sector}.</p>
          )}
        </div>
      )}
    </div>
  );
}
