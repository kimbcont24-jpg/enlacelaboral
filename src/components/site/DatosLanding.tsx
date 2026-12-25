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

/** Los datos de la búsqueda en una sola franja fina, dentro del encabezado de /empleos/… (24 dic 2026: antes era un bloque grande). */
export function DatosLanding({ d, mostrarProvincias }: { d: ReturnType<typeof resumenDatos>; mostrarProvincias: boolean }) {
  if (d.total < 3) return null;
  const donde = mostrarProvincias && d.provincias.length > 1 ? d.provincias.slice(0, 3).map(([n]) => n.replace(/\s*\(.*?\)/, "")) : [];
  const datos: [string, string, string?][] = [
    ...(d.mediana ? [["Sueldo típico", `${pesos(d.mediana)} al mes`, `Mediana de ${d.conSalario} salarios publicados${d.p25 ? `. La mitad paga entre ${pesos(d.p25)} y ${pesos(d.p75)}` : ""}`] as [string, string, string]] : []),
    ...(donde.length ? [["Dónde hay más", donde.join(", ")] as [string, string]] : []),
    ...(d.empresas.length ? [["Más contratan", d.empresas.slice(0, 3).map(([n]) => n).join(", ")] as [string, string]] : []),
  ];
  if (!datos.length) return null;
  return <dl className="emp-datos" aria-label="Datos de estas vacantes, últimos 30 días">{datos.map(([t, v, nota]) => <div key={t} title={nota}><dt>{t}</dt><dd>{v}</dd></div>)}</dl>;
}
