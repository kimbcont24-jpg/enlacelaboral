import { Link } from "@tanstack/react-router";
import { BarChart3 } from "lucide-react";

import { nombreEmpresa, empresaOculta } from "@/lib/presentar";
import type { Vacante } from "@/lib/vacantes";

const pesos = (n: number) => `RD$${(Math.round(n / 500) * 500 || Math.round(n)).toLocaleString("es-DO")}`;

function percentil(orden: number[], p: number) {
  if (!orden.length) return 0;
  const i = (orden.length - 1) * p;
  const a = Math.floor(i), b = Math.ceil(i);
  return orden[a]! + (orden[b]! - orden[a]!) * (i - a);
}

/** Resumen de datos de la búsqueda: lo que dicen las vacantes reales de los últimos 30 días. Nada estimado. */
export function resumenDatos(lista: Vacante[]) {
  const sueldos = lista.filter((j) => j.salarioMin > 0).map((j) => (j.salarioMax ? (j.salarioMin + j.salarioMax) / 2 : j.salarioMin)).sort((a, b) => a - b);
  const cuenta = (f: (j: Vacante) => string) => {
    const m = new Map<string, number>();
    for (const j of lista) { const k = f(j); if (k) m.set(k, (m.get(k) ?? 0) + 1); }
    return [...m].sort((a, b) => b[1] - a[1]);
  };
  return {
    total: lista.length,
    conSalario: sueldos.length,
    pctSalario: lista.length ? Math.round((sueldos.length / lista.length) * 100) : 0,
    mediana: sueldos.length >= 3 ? percentil(sueldos, 0.5) : 0,
    p25: sueldos.length >= 5 ? percentil(sueldos, 0.25) : 0,
    p75: sueldos.length >= 5 ? percentil(sueldos, 0.75) : 0,
    empresas: cuenta((j) => (empresaOculta(j.empresa) ? "" : nombreEmpresa(j.empresa))).slice(0, 5),
    provincias: cuenta((j) => j.provincia).slice(0, 5),
    pctSinExperiencia: lista.length ? Math.round((lista.filter((j) => j.experiencia === "Sin experiencia").length / lista.length) * 100) : 0,
  };
}

/** Bloque «En números» de las páginas por provincia, área y puesto. Le da a Google y a la persona algo que no está en otra parte. */
export function DatosLanding({ lista, mostrarProvincias }: { lista: Vacante[]; mostrarProvincias: boolean }) {
  if (lista.length < 3) return null;
  const d = resumenDatos(lista);
  const cifras: [string, string, string?][] = [
    [String(d.total), d.total === 1 ? "vacante abierta" : "vacantes abiertas"],
    [`${d.pctSalario}%`, "publican el salario", `${d.conSalario} de ${d.total}`],
    ...(d.mediana ? [[pesos(d.mediana), "sueldo típico al mes", d.p25 ? `La mitad paga entre ${pesos(d.p25)} y ${pesos(d.p75)}` : `Con ${d.conSalario} salarios publicados`] as [string, string, string]] : []),
    ...(d.pctSinExperiencia >= 10 ? [[`${d.pctSinExperiencia}%`, "aceptan sin experiencia"] as [string, string]] : []),
  ];
  return (
    <section aria-labelledby="datos-busqueda" className="mt-6 rounded-3xl border border-border bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="datos-busqueda" className="flex items-center gap-2 text-lg font-extrabold"><BarChart3 className="size-5 text-primary" aria-hidden="true" /> En números</h2>
        <span className="text-xs text-muted-foreground">Vacantes reales publicadas en Enlace, últimos 30 días</span>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cifras.map(([v, t, n]) => (
          // Montos largos (RD$31,000) ocupan todo el ancho en el celular para no salirse del recuadro.
          <div key={t} className={`min-w-0 rounded-2xl bg-secondary/60 p-4 ${v.length > 6 ? "col-span-2 lg:col-span-1" : ""}`}>
            <dd className="font-display text-2xl font-bold tabular-nums text-primary [overflow-wrap:anywhere]">{v}</dd>
            <dt className="mt-0.5 text-sm font-semibold">{t}</dt>
            {n && <p className="mt-1 text-xs text-muted-foreground">{n}</p>}
          </div>
        ))}
      </dl>
      {(d.empresas.length > 0 || (mostrarProvincias && d.provincias.length > 1)) && (
        <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          {d.empresas.length > 0 && <div><p className="font-bold">Quiénes más contratan</p><ul className="mt-1.5 space-y-1 text-muted-foreground">{d.empresas.map(([n, c]) => <li key={n} className="flex justify-between gap-3"><span className="truncate">{n}</span><span className="tabular-nums">{c}</span></li>)}</ul></div>}
          {mostrarProvincias && d.provincias.length > 1 && <div><p className="font-bold">Dónde hay más</p><ul className="mt-1.5 space-y-1 text-muted-foreground">{d.provincias.map(([n, c]) => <li key={n} className="flex justify-between gap-3"><span className="truncate">{n}</span><span className="tabular-nums">{c}</span></li>)}</ul></div>}
        </div>
      )}
      <p className="mt-4 text-xs text-muted-foreground">El sueldo típico es la mediana de los salarios publicados: la mitad paga más y la mitad menos. <Link to="/observatorio" className="font-semibold text-primary underline">Mira el Observatorio Laboral</Link> para todo el país.</p>
    </section>
  );
}
