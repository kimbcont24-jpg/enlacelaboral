import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Loader2, RefreshCw } from "lucide-react";

import { Kpi, Tarjeta, campo, fechaRD, rotulo } from "@/components/admin/comun";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

/**
 * Correos enviados (12 dic 2026): en un solo lugar lo que sale por Brevo, Resend y Zoho.
 * Datos: public.correos_admin (registro privado.correos_log + códigos de acceso + aplicaciones entregadas).
 * Para ver si lo abrieron o le dieron clic, cada canal tiene su propio registro (botones de arriba).
 */
type Fila = { at: string; canal: string; tipo: string; destinatario: string; asunto: string | null; n: number };
type Datos = {
  hoy: Record<string, number>;
  codigos_hoy: number;
  aplicaciones_hoy: number;
  fila: { activas: number; nunca: number; mas_4_dias: number };
  filas: Fila[];
};

const COLOR: Record<string, string> = {
  brevo: "bg-[#0b996e]/12 text-[#0b7a58] ring-[#0b996e]/30",
  resend: "bg-[#111]/8 text-foreground ring-foreground/20",
  "resend/brevo": "bg-[#0b996e]/8 text-foreground ring-foreground/15",
  zoho: "bg-[#e42527]/10 text-[#b81d1f] ring-[#e42527]/30",
  "aplicación": "bg-primary/10 text-primary ring-primary/25",
};
const NOMBRE: Record<string, string> = { brevo: "Brevo", resend: "Resend", zoho: "Zoho", "resend/brevo": "Resend o Brevo", "aplicación": "Resend o Zoho" };
const ENLACES = [
  { t: "Brevo: abiertos y clics", u: "https://app.brevo.com/transactional/email/logs" },
  { t: "Resend: entregas", u: "https://resend.com/emails" },
  { t: "Zoho: Enviados de info@", u: "https://mail.zoho.com/zm/#mail/folder/sent" },
];

export function CorreosEnviados() {
  const [dias, setDias] = useState(7);
  const [canal, setCanal] = useState("");
  const [tipo, setTipo] = useState("");
  const [q, setQ] = useState("");

  const consulta = useQuery({
    queryKey: ["correos-admin", dias],
    refetchInterval: 60_000,
    queryFn: async (): Promise<Datos> => {
      const { data, error } = await supabase.rpc("correos_admin" as never, { p_dias: dias } as never);
      if (error) throw error;
      return data as unknown as Datos;
    },
  });

  const d = consulta.data;
  const filas = useMemo(() => {
    const texto = q.trim().toLowerCase();
    return (d?.filas ?? []).filter((f) =>
      (!canal || f.canal === canal) && (!tipo || f.tipo === tipo) &&
      (!texto || f.destinatario.toLowerCase().includes(texto) || (f.asunto ?? "").toLowerCase().includes(texto)));
  }, [d, canal, tipo, q]);
  const canales = useMemo(() => [...new Set((d?.filas ?? []).map((f) => f.canal))], [d]);
  const tipos = useMemo(() => [...new Set((d?.filas ?? []).map((f) => f.tipo))], [d]);
  const hoy = d?.hoy ?? {};

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Correos enviados</h1>
          <p className="mt-1 text-sm text-muted-foreground">Todo lo que sale por Brevo, Resend y Zoho, en un solo lugar. Se actualiza solo cada minuto.</p>
        </div>
        <button type="button" onClick={() => void consulta.refetch()} className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-semibold hover:border-primary">
          <RefreshCw className={cn("size-4", consulta.isFetching && "animate-spin")} aria-hidden="true" /> Actualizar
        </button>
      </div>

      {consulta.isLoading ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>
      ) : consulta.error ? (
        <p className="text-sm font-semibold text-destructive">No pude cargar los correos. Vuelve a intentar en un momento.</p>
      ) : d && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Kpi titulo="Brevo hoy" valor={(hoy["brevo"] ?? 0) + (hoy["resend/brevo"] ?? 0)} nota="Tope 200 al día" />
            <Kpi titulo="Resend hoy" valor={(hoy["resend"] ?? 0) + d.codigos_hoy} nota={`${d.codigos_hoy} códigos de acceso`} />
            <Kpi titulo="Zoho hoy" valor={hoy["zoho"] ?? 0} nota="Refuerzo de las 3:47 p. m." />
            <Kpi titulo="Aplicaciones entregadas hoy" valor={d.aplicaciones_hoy} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Kpi titulo="Personas con alerta" valor={d.fila.activas} />
            <Kpi titulo="Todavía sin recibir" valor={d.fila.nunca} nota="No ha salido una vacante que coincida" tono={d.fila.nunca > 40 ? "ojo" : "normal"} />
            <Kpi titulo="Esperando más de 4 días" valor={d.fila.mas_4_dias} tono={d.fila.mas_4_dias > 10 ? "mal" : d.fila.mas_4_dias > 0 ? "ojo" : "bien"} nota={d.fila.mas_4_dias === 0 ? "Todo al día" : "Les toca en la próxima corrida"} />
          </div>

          <Tarjeta titulo="¿Lo abrieron? ¿Le dieron clic?" ayuda="Eso lo guarda cada canal. Ábrelos aquí (entra con tu cuenta).">
            <div className="flex flex-wrap gap-2">
              {ENLACES.map((e) => (
                <a key={e.u} href={e.u} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-semibold hover:border-primary">
                  {e.t} <ExternalLink className="size-3.5" aria-hidden="true" />
                </a>
              ))}
            </div>
          </Tarjeta>

          <Tarjeta>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <label><span className={rotulo}>Buscar</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Correo o asunto" className={campo} /></label>
              <label><span className={rotulo}>Canal</span>
                <select value={canal} onChange={(e) => setCanal(e.target.value)} className={campo}>
                  <option value="">Todos</option>{canales.map((c) => <option key={c} value={c}>{NOMBRE[c] ?? c}</option>)}
                </select></label>
              <label><span className={rotulo}>Tipo</span>
                <select value={tipo} onChange={(e) => setTipo(e.target.value)} className={campo}>
                  <option value="">Todos</option>{tipos.map((t) => <option key={t} value={t}>{t}</option>)}
                </select></label>
              <label><span className={rotulo}>Período</span>
                <select value={dias} onChange={(e) => setDias(Number(e.target.value))} className={campo}>
                  <option value={1}>Últimas 24 horas</option><option value={7}>Últimos 7 días</option><option value={30}>Últimos 30 días</option>
                </select></label>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{filas.length.toLocaleString("es-DO")} {filas.length === 1 ? "correo" : "correos"}</p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead><tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3">Fecha</th><th className="py-2 pr-3">Canal</th><th className="py-2 pr-3">Tipo</th><th className="py-2 pr-3">Para</th><th className="py-2">Asunto</th>
                </tr></thead>
                <tbody>
                  {filas.slice(0, 500).map((f, i) => (
                    <tr key={`${f.at}-${f.destinatario}-${i}`} className="border-b border-border/60 align-top">
                      <td className="whitespace-nowrap py-2 pr-3 tabular-nums text-muted-foreground">{fechaRD(f.at)}</td>
                      <td className="py-2 pr-3"><span className={cn("inline-block rounded-full px-2 py-0.5 text-xs font-bold ring-1", COLOR[f.canal] ?? "bg-muted ring-border")}>{NOMBRE[f.canal] ?? f.canal}</span></td>
                      <td className="py-2 pr-3">{f.tipo}{f.n > 1 ? ` (${f.n})` : ""}</td>
                      <td className="max-w-[220px] truncate py-2 pr-3" title={f.destinatario}>{f.destinatario}</td>
                      <td className="py-2">{f.asunto ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filas.length > 500 && <p className="mt-2 text-xs text-muted-foreground">Se muestran los 500 más recientes. Usa los filtros para ver otros.</p>}
              {!filas.length && <p className="py-6 text-center text-sm text-muted-foreground">No hay correos con esos filtros.</p>}
            </div>
          </Tarjeta>
        </>
      )}
    </div>
  );
}
