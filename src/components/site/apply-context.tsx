import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { medirPaso } from "@/lib/embudo";
import type { Vacante } from "@/lib/vacantes";

// La ventana de «Aplicar» (con su CV, contacto directo, guardar en la nube, etc.) ya no viaja en el
// arranque de cada página: se baja sola en un momento libre después de cargar, así que al tocar
// «Aplicar» ya está lista y se ve igual que antes.
const cargarDialogo = () => import("@/components/site/ApplyDialog");
const ApplyDialog = lazy(() => cargarDialogo().then((m) => ({ default: m.ApplyDialog })));

const ApplyContext = createContext<(job: Vacante) => void>(() => {});

export function useApply() {
  return useContext(ApplyContext);
}

export function ApplyProvider({ children }: { children: ReactNode }) {
  const [job, setJob] = useState<Vacante | null>(null);
  const [usado, setUsado] = useState(false);
  const abrir = useCallback((j: Vacante | null) => {
    if (j) { setUsado(true); medirPaso("aplicar_abrir"); }
    setJob(j);
  }, []);

  useEffect(() => {
    let cancelado = false;
    const precargar = () => { if (!cancelado) void cargarDialogo().catch(() => {}); };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    const temporizador = window.setTimeout(() => {
      if (w.requestIdleCallback) w.requestIdleCallback(precargar, { timeout: 4000 });
      else precargar();
    }, 2500);
    return () => { cancelado = true; window.clearTimeout(temporizador); };
  }, []);

  return (
    <ApplyContext.Provider value={abrir}>
      {children}
      {usado && (
        <Suspense fallback={null}>
          <ApplyDialog job={job} onClose={() => setJob(null)} onCambiar={abrir} />
        </Suspense>
      )}
    </ApplyContext.Provider>
  );
}
