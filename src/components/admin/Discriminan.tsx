/** Vacantes publicadas que discriminan: «Mi día» avisa cuántas hay y se corrigen en Por revisar → Reportes. */
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AlertTriangle } from "lucide-react";

import { revisarVacante } from "@/lib/inclusion";
import { publicadasCompartidas } from "@/lib/vacantes";

type Mala = { id: string; titulo: string; empresa: string; frase: string; motivo: string };
const CLAVE_DISC = "admin-discriminan";
/**
 * Vacantes que piden edad, sexo, foto u otra cosa que discrimina. Revisarlas exige bajar el catálogo completo,
 * así que se hace en segundo plano, con el panel ya listo, y el resultado sirve 6 horas en este dispositivo.
 */
export function useDiscriminan() {
  const [malas, setMalas] = useState<Mala[]>([]);
  const [leido, setLeido] = useState(false);
  const qc = useQueryClient();
  useEffect(() => {
    try { const c = JSON.parse(localStorage.getItem(CLAVE_DISC) ?? "null") as { t: number; l: Mala[] } | null; if (c && Date.now() - c.t < 6 * 36e5) { setMalas(c.l); setLeido(true); return; } } catch { /* sin almacenamiento */ }
    let vivo = true;
    const t = setTimeout(() => void publicadasCompartidas(qc).then((jobs) => {
      if (!vivo) return;
      const l = jobs.flatMap((j) => { const h = revisarVacante(j)[0]; return h ? [{ id: j.id, titulo: j.titulo, empresa: j.empresa, frase: h.frase, motivo: h.motivo }] : []; });
      setMalas(l); setLeido(true);
      try { localStorage.setItem(CLAVE_DISC, JSON.stringify({ t: Date.now(), l })); } catch { /* nada */ }
    }).catch(() => undefined), 4000);
    return () => { vivo = false; clearTimeout(t); };
  }, [qc]);
  const quitar = (id: string) => setMalas((m) => { const l = m.filter((x) => x.id !== id); try { localStorage.setItem(CLAVE_DISC, JSON.stringify({ t: Date.now(), l })); } catch { /* nada */ } return l; });
  return { malas, leido, quitar };
}

export function VacantesQueDiscriminan({ malas, onCorregir }: { malas: Mala[]; onCorregir: (id: string) => void }) {
  if (!malas.length) return null;
  return (
    <section role="alert" className="rounded-3xl border border-destructive/40 bg-destructive/5 p-5">
      <h2 className="flex items-center gap-2 text-base font-extrabold text-destructive"><AlertTriangle className="size-5" aria-hidden="true" /> {malas.length} {malas.length === 1 ? "vacante publicada discrimina" : "vacantes publicadas discriminan"}</h2>
      <p className="mt-1 text-sm text-muted-foreground">Piden edad, sexo, foto u otra cosa que no está permitida en Enlace Laboral. Ábrela, quita esa parte y guarda. Si es de una empresa registrada, pídele que la corrija.</p>
      <ul className="mt-3 space-y-2">
        {malas.slice(0, 15).map((j) => (
          <li key={j.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2 text-sm">
            <span className="min-w-0"><strong>{j.titulo}</strong> · {j.empresa}: <span className="text-destructive">«{j.frase}»</span> {j.motivo}</span>
            <Link to="/admin" search={{ editar: j.id }} onClick={() => onCorregir(j.id)} className="font-bold text-primary hover:underline">Corregir</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Ya conectada, para ponerla donde haga falta. */
export function AlertaDiscriminan() {
  const { malas, quitar } = useDiscriminan();
  return <VacantesQueDiscriminan malas={malas} onCorregir={quitar} />;
}
