import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { revisarVacante } from "@/lib/inclusion";
import { publicadasCompartidas } from "@/lib/vacantes";
import { useEffect, useState } from "react";
import { AlertTriangle, BarChart3, CheckCircle2, ChevronDown, Circle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Jornada } from "@/components/admin/Jornada";
import { Tarjeta, type TabId } from "@/components/admin/comun";
import { Mando, saludo, useMiNombre } from "@/components/admin/Mando";
import { supabase } from "@/integrations/supabase/client";
import type { Pulso, RefFicha } from "@/lib/panel-admin";

export type Panel = {
  vacantes: { publicadas: number; por_vencer: number; vencidas: number; cerradas: number; sin_salario: number; destacadas: number; con_redes: number; hoy: number };
  borradores: { pendientes: number; mas_antiguo_horas: number };
  aplicaciones: { total: number; d7: number; d1: number };
  pedidos: { sin_pagar: number; por_entregar: number; entregados: number; cobrado: number };
  alertas: { activas: number; nuevas_7d: number };
  empresas: { total: number; verificadas: number };
  reportes: { nuevos: number; vacantes_con_3: number };
  hojas: { activas: number; con_error: number };
  ultimas: { correo: string | null; avisos_pedidos: string | null; renovaciones: string | null; hojas: string | null; redes: string | null; alertas: string | null };
  serie: { dia: string; vacantes: number; aplicaciones: number }[];
  top_provincias: { nombre: string; n: number }[];
  top_fuentes: { nombre: string; n: number }[];
};

export function usePanel() {
  return useQuery({
    queryKey: ["panel_admin"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("panel_admin");
      if (error) throw error;
      return data as unknown as Panel;
    },
    refetchInterval: 5 * 60_000,
    staleTime: 60_000,
  });
}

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

/** Pedidos de ayuda (acceso, cuenta equivocada) y mensajes de contacto sin atender. */
function useMensajesNuevos() {
  return useQuery({
    queryKey: ["mensajes_nuevos"],
    queryFn: async () => {
      const { data } = await supabase.from("solicitudes_datos").select("tipo").eq("estado", "nueva").limit(200);
      const filas = (data ?? []) as { tipo: string }[];
      return { ayuda: filas.filter((f) => ["acceso", "cuenta_equivocada", "ayuda"].includes(f.tipo)).length, otros: filas.filter((f) => !["acceso", "cuenta_equivocada", "ayuda"].includes(f.tipo)).length };
    },
    refetchInterval: 60_000,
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

type Mala = { id: string; titulo: string; empresa: string; frase: string; motivo: string };
const CLAVE_DISC = "admin-discriminan";
/**
 * Vacantes que piden edad, sexo, foto u otra cosa que discrimina. Revisarlas exige bajar el catálogo completo,
 * así que se hace en segundo plano, con el panel ya listo, y el resultado sirve 6 horas en este dispositivo.
 */
function useDiscriminan() {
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

function VacantesQueDiscriminan({ malas, onCorregir }: { malas: Mala[]; onCorregir: (id: string) => void }) {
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

export function Inicio({ onIr, onVer, uid, pulso, avisos, onAvisos }: { onIr: (t: TabId) => void; onVer: (f: RefFicha) => void; uid: string; pulso: Pulso; avisos: boolean; onAvisos: () => void }) {
  const q = usePanel();
  const pago = usePago();
  const nombre = useMiNombre(uid);
  const disc = useDiscriminan();
  const p = q.data;
  const msj = useMensajesNuevos();
  const pctSalario = p && p.vacantes.publicadas ? Math.round(((p.vacantes.publicadas - p.vacantes.sin_salario) / p.vacantes.publicadas) * 100) : 0;
  const listo = p ? [
    { ok: !!pago.data?.datos, texto: "Datos para pagar escritos (banco, cuenta, titular)", ir: "textos" as TabId },
    { ok: !!pago.data?.whatsapp, texto: "WhatsApp para recibir comprobantes", ir: "textos" as TabId },
    { ok: p.vacantes.publicadas >= 15, texto: `15 o más vacantes publicadas (hay ${p.vacantes.publicadas})`, ir: "publicar" as TabId },
    { ok: p.vacantes.publicadas > 0 && pctSalario >= 50, texto: `La mitad o más con salario visible (hoy ${pctSalario}%)`, ir: "vacantes" as TabId },
    { ok: p.reportes.nuevos === 0, texto: "Sin reportes de vacantes pendientes", ir: "reportes" as TabId },
  ] : [];
  const hechos = listo.filter((l) => l.ok).length;
  // Vista tranquila por defecto; el análisis completo se abre a pedido y se recuerda en este dispositivo.
  const [completo, setCompleto] = useState(false);
  useEffect(() => { try { setCompleto(localStorage.getItem("admin-analisis") === "1"); } catch { /* sin almacenamiento */ } }, []);
  const alternar = () => setCompleto((c) => { const n = !c; try { localStorage.setItem("admin-analisis", n ? "1" : "0"); } catch { /* nada */ } return n; });

  return (
    <div className="space-y-6">
      <Jornada saludo={`${saludo()}${nombre ? `, ${nombre}` : ""}`} panel={p} pulso={pulso} mensajes={msj.data} onIr={onIr} onVer={onVer} />

      <Mando reportes={p?.reportes.nuevos ?? 0} discriminan={disc.malas.length} onIr={onIr} avisos={avisos} onAvisos={onAvisos} completo={completo} />

      <VacantesQueDiscriminan malas={disc.malas} onCorregir={disc.quitar} />

      <div className="flex justify-center">
        <Button variant="outline" onClick={alternar} aria-expanded={completo}>
          <BarChart3 aria-hidden="true" />{completo ? "Ocultar el análisis completo" : "Ver análisis completo"}
          <ChevronDown className={completo ? "rotate-180 transition" : "transition"} aria-hidden="true" />
        </Button>
      </div>
      {!completo && <p className="-mt-4 text-center text-xs text-muted-foreground">Metas de la semana, robots, mercado por área, horas de tu audiencia, comunidad y más.</p>}

      {completo && p && (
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
    </div>
  );
}
