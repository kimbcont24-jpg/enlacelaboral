/** Hoy → Cómo vamos: todos los números en un solo lugar (antes, la mitad salía en el inicio y el resto detrás de un botón). */
import { useQuery } from "@tanstack/react-query";
import { Activity, CheckCircle2, Circle, Clock } from "lucide-react";

import { useDiscriminan } from "@/components/admin/Discriminan";
import { usePanel } from "@/components/admin/Inicio";
import { Mando } from "@/components/admin/Mando";
import { Tarjeta, type TabId } from "@/components/admin/comun";
import { supabase } from "@/integrations/supabase/client";

function usePago() {
  return useQuery({
    queryKey: ["pago_config"],
    queryFn: async () => {
      const { data } = await supabase.from("contenido_sitio").select("clave,valor").in("clave", ["pago_datos", "pago_whatsapp"]);
      const m = new Map((data ?? []).map((r) => [r.clave, r.valor]));
      return { datos: (m.get("pago_datos") ?? "").trim().length > 5, whatsapp: (m.get("pago_whatsapp") ?? "").replace(/\D/g, "").length >= 10 };
    },
  });
}

function Lista({ items }: { items: { nombre: string; n: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.n));
  if (!items.length) return <p className="text-sm text-muted-foreground">Sin datos todavía.</p>;
  return (
    <ul className="space-y-2">
      {items.map((i) => (
        <li key={i.nombre} className="text-sm">
          <div className="flex justify-between gap-3"><span className="min-w-0 truncate">{i.nombre}</span><span className="font-bold tabular-nums">{i.n}</span></div>
          <div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${(i.n / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

export function Numeros({ onIr }: { onIr: (t: TabId) => void }) {
  const p = usePanel().data;
  const pago = usePago();
  const disc = useDiscriminan();
  const pctSalario = p && p.vacantes.publicadas ? Math.round(((p.vacantes.publicadas - p.vacantes.sin_salario) / p.vacantes.publicadas) * 100) : 0;
  const listo = p ? [
    { ok: !!pago.data?.datos, texto: "Datos para pagar escritos (banco, cuenta, titular)", ir: "textos" as TabId },
    { ok: !!pago.data?.whatsapp, texto: "WhatsApp para recibir comprobantes", ir: "textos" as TabId },
    { ok: p.vacantes.publicadas >= 15, texto: `15 o más vacantes publicadas (hay ${p.vacantes.publicadas})`, ir: "publicar" as TabId },
    { ok: p.vacantes.publicadas > 0 && pctSalario >= 50, texto: `La mitad o más con salario visible (hoy ${pctSalario}%)`, ir: "vacantes" as TabId },
    { ok: p.reportes.nuevos === 0, texto: "Sin reportes de vacantes pendientes", ir: "reportes" as TabId },
  ] : [];
  const hechos = listo.filter((l) => l.ok).length;

  return (
    <div className="space-y-6">
      <Mando reportes={p?.reportes.nuevos ?? 0} discriminan={disc.malas.length} onIr={onIr} />
      {p && (
      <div className="grid gap-6 md:grid-cols-3">
        <Tarjeta titulo="Vacantes por provincia"><Lista items={p.top_provincias} /></Tarjeta>
        <Tarjeta titulo="De dónde vienen"><Lista items={p.top_fuentes} /></Tarjeta>
        <Tarjeta titulo="Lista para lanzar" ayuda={`${hechos} de ${listo.length} listos · pagos ocultos por ahora`}>
          <ul className="space-y-2">
            {listo.map((l) => (
              <li key={l.texto} className="flex items-start gap-2 text-sm">
                {l.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-label="Listo" /> : <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-label="Pendiente" />}
                <span className="flex-1">{l.texto}</span>
                {!l.ok && <button type="button" onClick={() => onIr(l.ir)} className="shrink-0 text-xs font-bold text-primary hover:underline">Ir</button>}
              </li>
            ))}
          </ul>
        </Tarjeta>
      </div>
      )}
      <p className="flex items-center justify-center gap-1.5 pb-2 text-xs text-muted-foreground"><Activity className="size-3.5" aria-hidden="true" />Se actualiza solo · <Clock className="size-3.5" aria-hidden="true" />hora de República Dominicana · atajo <kbd className="rounded border border-border bg-surface px-1 font-mono">Ctrl K</kbd> para buscar cualquier cosa</p>
    </div>
  );
}
