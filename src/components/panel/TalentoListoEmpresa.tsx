import { ArrowRight, BadgeCheck, Clock3, Gift, Loader2, PhoneCall, Repeat, Send, Sparkles, Star, UserCheck, Zap } from "lucide-react";
import { FotoAgente } from "@/components/site/FotoAgente";
import { useEffect, useState } from "react";

import { usePanel } from "@/components/panel/contexto";
import { Titulo } from "@/components/panel/comun";
import { agentePorId } from "@/lib/agentes";
import { GRATIS_HASTA, TALENTO_LISTO_ACTIVO, misPedidosTL, nombreExtra, plazoDe, rd, type PedidoEmpresa } from "@/lib/talento-listo";

/**
 * Talento Listo dentro del panel de la empresa (12 dic 2026).
 * Lo que ve la EMPRESA: sus pedidos, en qué va cada uno y el enlace a su lista. Nunca ve el Centro, los agentes por dentro
 * ni datos de candidatos que no dijeron que sí. El Centro de Talento es solo del equipo de Enlace.
 */

const ESTADO: Record<PedidoEmpresa["estado"], { t: string; c: string }> = {
  nueva: { t: "Recibido", c: "bg-[#fef3c7] text-[#92400e]" },
  armando: { t: "Buscando candidatos", c: "bg-[#dbeafe] text-[#1e40af]" },
  enviada: { t: "Lista entregada", c: "bg-[#dcfce7] text-[#166534]" },
  cerrada: { t: "Cerrado", c: "bg-secondary text-muted-foreground" },
  descartada: { t: "No procede", c: "bg-secondary text-muted-foreground" },
};

export const enlacePedirTL = (o = "panel") => `/talento-listo?o=${o}${TALENTO_LISTO_ACTIVO ? "" : "&vista=1"}#precios`;

export function TalentoListoEmpresa() {
  const p = usePanel();
  const [lista, setLista] = useState<PedidoEmpresa[] | null>(null);
  useEffect(() => { void misPedidosTL().then(setLista); }, []);
  const enCurso = lista?.filter((x) => x.estado === "nueva" || x.estado === "armando") ?? [];
  const primerPedido = lista !== null && !lista.some((x) => x.estado !== "descartada");

  return (
    <>
      <Titulo titulo="Talento Listo" sub="Candidatos que ya dijeron que sí a tu oportunidad, buscados y confirmados por nuestro equipo de reclutadores." />

      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#071a3d] via-[#0a2f5c] to-[#1557c4] p-6 text-white">
        <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-[#ffd84d]/20 blur-[80px]" />
        <div className="relative grid gap-5 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[#ffd84d] px-2.5 py-0.5 text-xs font-extrabold uppercase text-[#071A33]"><Sparkles className="size-3.5" /> Equipo de reclutadores</p>
            <h2 className="mt-3 text-2xl font-extrabold leading-tight md:text-3xl">Pide 5, 10 o hasta 30 candidatos listos en 72 horas.</h2>
            <p className="mt-2 max-w-xl text-sm text-white/80">Buscamos en el Banco de Talento de Enlace, hablamos con cada persona y te entregamos solo a quienes dijeron que sí, con su expectativa salarial y cuándo pueden empezar.</p>
            {primerPedido && <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-sm font-bold text-[#ffd84d]"><Gift className="size-4" /> Tu primer pedido trae {GRATIS_HASTA.operativa} candidatos gratis</p>}
          </div>
          <a href={enlacePedirTL()} className="fx-btn btn-aplicar inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-6 text-base">Pedir candidatos listos <ArrowRight className="size-4" /></a>
        </div>
      </div>

      {!p.empresa.verificada && (
        <p className="mt-4 rounded-2xl border border-[#fde68a] bg-[#fffbeb] p-4 text-sm text-[#92400e]"><b>Tu empresa está en revisión.</b> Puedes pedir desde ya: verificamos tu RNC antes de entregarte candidatos, para proteger a las personas del banco.</p>
      )}

      <h3 className="mt-8 flex items-center justify-between text-lg font-extrabold">Mis pedidos {enCurso.length > 0 && <span className="rounded-full bg-[#1d6ff2] px-2.5 py-0.5 text-xs font-bold text-white">{enCurso.length} en curso</span>}</h3>
      {lista === null ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>
      ) : !lista.length ? (
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {[
            { I: Send, t: "1 · Pides", d: "Puesto, lugar y cuántas personas. No pagas nada al pedir." },
            { I: PhoneCall, t: "2 · Confirmamos", d: "Tu reclutador habla con cada persona: le interesa y puede empezar." },
            { I: UserCheck, t: "3 · Recibes y contratas", d: "En 72 horas tienes tu lista con contacto directo, aquí y en tu enlace." },
          ].map((x) => (
            <div key={x.t} className="rounded-2xl border border-border bg-surface p-4">
              <x.I className="size-5 text-[#1d6ff2]" />
              <p className="mt-2 font-extrabold">{x.t}</p>
              <p className="mt-1 text-sm text-muted-foreground">{x.d}</p>
            </div>
          ))}
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {lista.map((x) => {
            const ag = agentePorId(x.agente);
            const e = ESTADO[x.estado];
            const listos = x.estado === "enviada" || x.estado === "cerrada" ? x.entregados : Math.min(x.interesados, x.cantidad);
            const horas = Math.max(0, plazoDe(x) - Math.floor((Date.now() - new Date(x.creada).getTime()) / 36e5));
            return (
              <li key={x.token} className="rounded-2xl border border-border bg-surface p-4 transition hover:border-[#1d6ff2]">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-lg font-extrabold leading-tight">{x.puesto}</p>
                    <p className="text-sm text-muted-foreground">{x.cantidad} candidatos · {x.provincia} · pedido el {new Date(x.creada).toLocaleDateString("es-DO", { day: "numeric", month: "short" })}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${e.c}`}>{e.t}</span>
                </div>
                <div className="mt-3">
                  <div className="flex justify-between text-xs font-semibold text-muted-foreground"><span>{x.estado === "enviada" || x.estado === "cerrada" ? "Entregados" : "Ya dijeron que sí"}</span><span>{listos} de {x.cantidad}</span></div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-[#1d6ff2] transition-all" style={{ width: `${Math.min(100, (listos / x.cantidad) * 100)}%` }} /></div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                  {(x.estado === "nueva" || x.estado === "armando") && <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 font-semibold"><Clock3 className="size-3" /> {horas ? `Faltan ${horas} h` : "Entrega hoy"}</span>}
                  {x.verificada ? <span className="inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2 py-0.5 font-semibold text-[#166534]"><BadgeCheck className="size-3" /> Verificada</span> : <span className="rounded-full bg-[#fef3c7] px-2 py-0.5 font-semibold text-[#92400e]">RNC en revisión</span>}
                  {x.frecuencia === "mensual" && <span className="inline-flex items-center gap-1 rounded-full bg-[#dcfce7] px-2 py-0.5 font-semibold text-[#166534]"><Repeat className="size-3" /> Cada mes</span>}
                  {x.extras?.map((id) => <span key={id} className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 font-semibold">{id === "urgente" && <Zap className="size-3" />}{id === "urgente" ? "Exprés 48 h" : nombreExtra(id)}</span>)}
                  {x.gratis && <span className="rounded-full bg-[#ffd84d] px-2 py-0.5 font-bold text-[#071A33]">Primer pedido</span>}
                  {x.total_cotizado ? <span className="rounded-full bg-secondary px-2 py-0.5 font-semibold">Cotizado {rd(x.total_cotizado)} + ITBIS</span> : null}
                  {x.calificacion ? <span className="inline-flex items-center gap-0.5 rounded-full bg-secondary px-2 py-0.5 font-semibold text-[#b45309]"><Star className="size-3 fill-current" /> {x.calificacion}</span> : null}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <p className="flex items-center gap-2 text-xs text-muted-foreground">{ag && <FotoAgente ag={ag} px={30} sinInsignia />}<span>{x.reclutador ? <>Tu reclutador: <b className="text-foreground">{x.reclutador}</b>{ag ? ` · con ${ag.nombre}, agente virtual de ${ag.sector.split(",")[0]!.toLowerCase()}` : ""}</> : ag ? <>Lo lleva el equipo con <b className="text-foreground">{ag.nombre}</b>, agente virtual de {ag.sector.split(",")[0]!.toLowerCase()}</> : "Tu equipo de reclutadores ya tiene tu pedido."}</span></p>
                  <a href={`/terna/${x.token}`} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#071A33] px-4 text-sm font-bold text-white hover:opacity-90">{x.estado === "enviada" || x.estado === "cerrada" ? "Ver mis candidatos" : "Ver el avance"} <ArrowRight className="size-4" /></a>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
