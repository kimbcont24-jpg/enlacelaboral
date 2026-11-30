import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { revisarVacante } from "@/lib/inclusion";
import { useVacantes } from "@/lib/vacantes";
import { useEffect, useState } from "react";
import { AlertTriangle, BarChart3, CheckCircle2, ChevronDown, Circle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tarjeta, type TabId } from "@/components/admin/comun";
import { Mando } from "@/components/admin/Mando";
import { supabase } from "@/integrations/supabase/client";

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
    refetchInterval: 60_000,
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

type Aviso = { nivel: "mal" | "ojo" | "info"; texto: string; ir: TabId; boton: string };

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

function avisos_(p: Panel, m?: { ayuda: number; otros: number }): Aviso[] {
  const a: Aviso[] = [];
  if (m && m.ayuda > 0) a.push({ nivel: "mal", texto: `${m.ayuda} persona${m.ayuda === 1 ? "" : "s"} pidió ayuda para entrar o con su cuenta`, ir: "empresas", boton: "Responder" });
  if (m && m.otros > 0) a.push({ nivel: "ojo", texto: `${m.otros} mensaje${m.otros === 1 ? "" : "s"} de contacto o solicitud${m.otros === 1 ? "" : "es"} de datos sin atender`, ir: "empresas", boton: "Ver" });
  if (p.reportes.nuevos > 0) a.push({ nivel: p.reportes.vacantes_con_3 > 0 ? "mal" : "ojo", texto: `${p.reportes.nuevos} reporte${p.reportes.nuevos === 1 ? "" : "s"} de vacantes sin revisar${p.reportes.vacantes_con_3 > 0 ? ` (${p.reportes.vacantes_con_3} vacante${p.reportes.vacantes_con_3 === 1 ? "" : "s"} con 3 o más)` : ""}`, ir: "reportes", boton: "Revisar" });
  if (p.pedidos.por_entregar > 0) a.push({ nivel: "ojo", texto: `${p.pedidos.por_entregar} pedido${p.pedidos.por_entregar === 1 ? "" : "s"} pagado${p.pedidos.por_entregar === 1 ? "" : "s"} por entregar (la promesa es en menos de 24 horas)`, ir: "pedidos", boton: "Ver pedidos" });
  if (p.pedidos.sin_pagar > 0) a.push({ nivel: "info", texto: `${p.pedidos.sin_pagar} pedido${p.pedidos.sin_pagar === 1 ? "" : "s"} esperando que lleguen el pago`, ir: "pedidos", boton: "Ver pedidos" });
  if (p.borradores.pendientes > 0) a.push({ nivel: p.borradores.mas_antiguo_horas >= 24 ? "mal" : "ojo", texto: `${p.borradores.pendientes} borrador${p.borradores.pendientes === 1 ? "" : "es"} por revisar${p.borradores.mas_antiguo_horas >= 1 ? ` (el más viejo lleva ${p.borradores.mas_antiguo_horas} h)` : ""}`, ir: "borradores", boton: "Revisar" });
  const sinVerificar = p.empresas.total - p.empresas.verificadas;
  if (sinVerificar > 0) a.push({ nivel: "ojo", texto: `${sinVerificar} empresa${sinVerificar === 1 ? "" : "s"} con cuenta esperando verificación (sus vacantes quedan en revisión hasta entonces)`, ir: "empresas", boton: "Verificar" });
  if (p.vacantes.por_vencer > 0) a.push({ nivel: "ojo", texto: `${p.vacantes.por_vencer} vacante${p.vacantes.por_vencer === 1 ? "" : "s"} vence${p.vacantes.por_vencer === 1 ? "" : "n"} en 5 días o menos`, ir: "vacantes", boton: "Ver vacantes" });
  if (p.hojas.con_error > 0) a.push({ nivel: "mal", texto: `${p.hojas.con_error} hoja${p.hojas.con_error === 1 ? "" : "s"} de Google con error en la última sincronización`, ir: "masiva", boton: "Ver hojas" });
  return a;
}

const colorNivel = { mal: "border-destructive/40 bg-destructive/5", ojo: "border-[#e0b100]/50 bg-[#fff8dc]", info: "border-border bg-surface" } as const;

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

/** Vacantes publicadas que piden edad, sexo, foto u otra cosa que discrimina: hay que corregirlas. */
function VacantesQueDiscriminan() {
  const { jobs, cargando } = useVacantes();
  if (cargando) return null;
  const malas = jobs.map((j) => ({ j, h: revisarVacante(j) })).filter((x) => x.h.length > 0);
  if (!malas.length) return null;
  return (
    <section role="alert" className="rounded-2xl border-2 border-destructive/40 bg-destructive/5 p-5">
      <h2 className="flex items-center gap-2 text-base font-extrabold text-destructive"><AlertTriangle className="size-5" aria-hidden="true" /> {malas.length} {malas.length === 1 ? "vacante publicada discrimina" : "vacantes publicadas discriminan"}</h2>
      <p className="mt-1 text-sm text-muted-foreground">Piden edad, sexo, foto u otra cosa que no está permitida en Enlace Laboral. Ábrela, quita esa parte y guarda. Si es de una empresa registrada, pídele que la corrija.</p>
      <ul className="mt-3 space-y-2">
        {malas.slice(0, 15).map(({ j, h }) => (
          <li key={j.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2 text-sm">
            <span className="min-w-0"><strong>{j.titulo}</strong> · {j.empresa} — <span className="text-destructive">«{h[0]!.frase}»</span> {h[0]!.motivo}</span>
            <Link to="/admin" search={{ editar: j.id }} className="font-bold text-primary hover:underline">Corregir</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Inicio({ onIr, uid, avisos, onAvisos }: { onIr: (t: TabId) => void; uid: string; avisos: boolean; onAvisos: () => void }) {
  const q = usePanel();
  const pago = usePago();
  const { jobs, cargando } = useVacantes();
  const discriminan = cargando ? 0 : jobs.filter((j) => revisarVacante(j).length > 0).length;
  const p = q.data;
  const msj = useMensajesNuevos();
  const lista = p ? avisos_(p, msj.data) : [];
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
      {p && lista.length > 0 && (
        <section aria-label="Requiere tu atención" className="rounded-2xl border border-border bg-surface p-4">
          <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide"><AlertTriangle className="size-4 text-destructive" aria-hidden="true" />Requiere tu atención ({lista.length})</h2>
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {lista.map((a) => (
              <li key={a.texto} className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${colorNivel[a.nivel]}`}>
                <p className="flex items-start gap-2 text-sm font-semibold">{a.nivel !== "info" && <AlertTriangle className={`mt-0.5 size-4 shrink-0 ${a.nivel === "mal" ? "text-destructive" : "text-[#9a6b00]"}`} aria-hidden="true" />}{a.texto}</p>
                <Button size="sm" variant="outline" onClick={() => onIr(a.ir)}>{a.boton}</Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Mando uid={uid} reportes={p?.reportes.nuevos ?? 0} discriminan={discriminan} onIr={onIr} avisos={avisos} onAvisos={onAvisos} completo={completo} />

      <VacantesQueDiscriminan />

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
