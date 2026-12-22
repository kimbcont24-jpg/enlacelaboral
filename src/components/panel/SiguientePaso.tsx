import { ShieldCheck } from "lucide-react";

import { btnLinea, hoja } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { marcaDe, pasosPerfil } from "@/lib/motivar-empresas";

/** Lo próximo que le falta al perfil de la empresa. Uno solo, con su porqué: una lista larga no la termina nadie. */
export function SiguientePaso() {
  const p = usePanel();
  const e = p.empresa;
  const pasos = pasosPerfil(e, marcaDe(e.marca), 1).filter((x) => x.id !== "clara");
  const faltan = pasos.filter((x) => !x.ok);
  // Sin verificar, lo primero es lo que acelera la verificación.
  const sigue = !e.verificada ? faltan.find((x) => x.id === "datos") ?? faltan[0] : faltan[0];
  if (e.verificada && !sigue) return null;
  return (
    <section aria-label="Tu empresa" className={`${hoja} p-5`}>
      {!e.verificada && (
        <>
          <h2 className="flex items-center gap-2 font-extrabold"><ShieldCheck className="size-5 text-[#8a6500]" aria-hidden="true" /> Estamos verificando tu empresa</h2>
          <p className="mt-1.5 text-[15px] text-muted-foreground">Confirmamos tu RNC, casi siempre en menos de 24 horas. Mientras tanto puedes publicar: tus vacantes salen cuando terminemos.</p>
        </>
      )}
      {sigue && (
        <div className={e.verificada ? "" : "mt-4 border-t border-border pt-4"}>
          <h2 className="font-extrabold">{sigue.t}</h2>
          <p className="mt-1.5 text-[15px] text-muted-foreground">{sigue.por}</p>
          <div className="mt-3 flex items-center justify-between gap-3">
            <button type="button" onClick={() => p.ir("empresa")} className={btnLinea}>Completar</button>
            <p className="text-sm text-muted-foreground">Tu página: {pasos.length - faltan.length} de {pasos.length}</p>
          </div>
        </div>
      )}
    </section>
  );
}
