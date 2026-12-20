import { useState } from "react";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { Link, useNavigate } from "@tanstack/react-router";
import { Copy, ExternalLink, Megaphone, MoreHorizontal, Pause, Pencil, Play, Plus, RefreshCw, QrCode, Share2, Star, Users, XCircle } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { imprimirCartel } from "@/lib/cartel";
import { JORNADAS, MODALIDADES, prepararDesdeVacante } from "@/lib/flyers";
import { compromisosDe } from "@/lib/inclusion";
import { marcaDe } from "@/lib/motivar-empresas";

import { usePanel } from "@/components/panel/contexto";
import { btnLinea, Titulo, Vacio } from "@/components/panel/comun";
import { Barra } from "@/components/panel/Inicio";
import { ClaridadPill } from "@/components/site/JobCard";
import { diasRestantes } from "@/lib/claridad";
import { ETAPAS, estadoVacante, MAX_DESTACADAS, planActivo } from "@/lib/panel";
import { enlaceWhatsApp, SITIO, type Vacante } from "@/lib/vacantes";

type Filtro = "abiertas" | "revision" | "cerradas";

export function VacantesEmpresa() {
  const p = usePanel();
  const grupo = (v: Vacante): Filtro => { const e = estadoVacante(v).id; return e === "revision" ? "revision" : e === "cerrada" || e === "pausada" || e === "rechazada" ? "cerradas" : "abiertas"; };
  const cuenta = (f: Filtro) => p.vacantes.filter((v) => grupo(v) === f).length;
  // Abre la pestaña que tiene algo: si no hay abiertas, la que está en revisión (recién publicada) se ve de una vez.
  const [elegido, setFiltro] = useState<Filtro | null>(null);
  const filtro: Filtro = elegido ?? ((["abiertas", "revision", "cerradas"] as const).find((f) => cuenta(f) > 0) ?? "abiertas");
  const lista = p.vacantes.filter((v) => grupo(v) === filtro);

  if (!p.vacantes.length) {
    return (<><Titulo titulo="Vacantes" /><Vacio titulo="Publica tu primera vacante gratis" texto="Toma dos minutos. Las personas aplican aquí mismo y te llegan a este panel."><button type="button" onClick={() => p.ir("publicar")} className="btn-aplicar h-12 rounded-xl px-6">Publicar vacante</button></Vacio></>);
  }

  return (
    <>
      <Titulo titulo="Vacantes" sub="Cada vacante se ve 30 días. Renuévala o ciérrala cuando llenes el puesto.">
        <button type="button" onClick={() => p.ir("publicar")} className="btn-aplicar inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm"><Plus className="size-4" /> Nueva</button>
      </Titulo>
      <div className="mb-4 flex gap-2" role="tablist">
        {([["abiertas", "Abiertas"], ["revision", "En revisión"], ["cerradas", "Pausadas y cerradas"]] as const).map(([id, t]) => cuenta(id) > 0 || id === "abiertas" ? (
          <button key={id} type="button" role="tab" aria-selected={filtro === id} onClick={() => setFiltro(id)} className={`inline-flex h-9 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold ${filtro === id ? "border-[#0a2f5c] bg-[#0a2f5c] text-white" : "border-border bg-surface"}`}>{t}<span className={`rounded-full px-1.5 text-xs ${filtro === id ? "bg-white/20" : "bg-muted"}`}>{cuenta(id)}</span></button>
        ) : null)}
      </div>
      {lista.length === 0 && <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No hay vacantes aquí.</p>}
      <ul className="grid gap-4 lg:grid-cols-2">{lista.map((v) => <Tarjeta key={v.id} v={v} />)}</ul>
    </>
  );
}

function Tarjeta({ v }: { v: Vacante }) {
  const p = usePanel();
  const [menu, setMenu] = useState(false);
  const e = estadoVacante(v);
  const suyos = p.candidatos.filter((c) => c.vacante_id === v.id);
  const nuevos = suyos.filter((c) => c.etapa === "nuevo").length;
  const dias = diasRestantes(v);
  const vistas = p.vistas[v.id];
  const pro = planActivo(p.empresa);
  const pedida = p.solicitudes.some((s) => s.tipo === "destacar" && s.vacante_id === v.id && (s.estado === "nueva" || s.estado === "contactada"));
  const [cambiando, setCambiando] = useState(false);
  const navegar = useNavigate();

  // Abre el generador de flyers con los datos de esta vacante y el QR apuntando a ella.
  const crearFlyer = () => {
    const marca = marcaDe(p.empresa.marca);
    prepararDesdeVacante({
      vacante: v.titulo,
      logoUrl: marca.logo,
      fotoUrl: marca.fotos?.[0],
      datos: {
        empresa: p.empresa.nombre,
        puesto: v.titulo,
        ubicacion: v.provincia,
        modalidad: MODALIDADES.includes(v.modalidad) ? v.modalidad : "",
        jornada: JORNADAS.includes(v.tipo) ? v.tipo : "",
        salMin: v.salarioMin > 0 ? String(v.salarioMin) : "",
        salMax: v.salarioMax && v.salarioMax > v.salarioMin ? String(v.salarioMax) : "",
        periodo: "al mes",
        requisitos: v.requisitos.map((r) => r.trim()).filter(Boolean).slice(0, 5),
        beneficios: (marca.beneficios ?? []).slice(0, 4),
        compromisos: compromisosDe(v.categorias).map((c) => c.id),
        enlace: `${SITIO}/vacantes/${v.id}?utm_source=flyer`,
      },
    });
    void navegar({ to: "/herramientas/generador-flyers" });
  };

  // Con el plan, la empresa destaca o quita el destacado al momento (la base de datos limita a 4 a la vez).
  const destacar = async (si: boolean) => {
    if (si && p.vacantes.filter((x) => x.destacada && estadoVacante(x).id === "activa").length >= MAX_DESTACADAS) return void toast.error(`Ya tienes ${MAX_DESTACADAS} destacadas. Quita una para destacar esta.`);
    setCambiando(true);
    const { data, error } = await supabase.from("vacantes").update({ destacada: si }).eq("id", v.id).select("destacada").maybeSingle();
    setCambiando(false);
    if (error || !data || data.destacada !== si) return void toast.error("No se pudo cambiar. Intenta otra vez.");
    toast.success(si ? "Destacada: ya sale primero en el listado." : "Quitamos el destacado.");
    await p.recargar();
  };

  return (
    <li className="flex flex-col rounded-2xl border border-border bg-surface">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5"><span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${e.tono}`}>{e.label}</span>{v.destacada && <span className="rounded-full bg-[#ffd84d] px-2 py-0.5 text-[11px] font-extrabold text-[#3d2f00]">Destacada</span>}<ClaridadPill job={v} /></div>
            <h3 className="mt-2 text-lg font-extrabold leading-snug">{v.titulo}</h3>
            {v.confidencial && <p className="mt-1 text-xs font-bold text-[#0a2f5c]">Confidencial · los candidatos no ven tu nombre{v.confidencial.verificada ? " · Identidad verificada" : v.estado === "revision" ? " · la estamos verificando" : ""}</p>}
            <p className="mt-0.5 text-sm text-muted-foreground">{v.provincia} · {v.salario || "Sin salario"}</p>
          </div>
          <div className="relative">
            <button type="button" onClick={() => setMenu((x) => !x)} aria-label="Más acciones" aria-expanded={menu} className="grid size-9 place-items-center rounded-lg hover:bg-muted"><MoreHorizontal className="size-5" /></button>
            {menu && (
              <>
                <button type="button" aria-hidden="true" tabIndex={-1} onClick={() => setMenu(false)} className="fixed inset-0 z-10 cursor-default" />
                <div className="absolute right-0 z-20 mt-1 w-56 overflow-hidden rounded-xl border border-border bg-surface py-1 shadow-xl" role="menu">
                  {[
                    { t: "Editar", I: Pencil, f: () => p.editarVacante(v) },
                    { t: "Duplicar como nueva", I: Copy, f: () => p.editarVacante(v, true) },
                    e.id === "activa" ? { t: "Cartel con QR para imprimir", I: QrCode, f: () => void imprimirCartel(v, p.empresa.nombre).then((ok) => { if (!ok) toast.error("Permite las ventanas emergentes para ver el cartel."); }) } : null,
                    e.id === "activa" ? { t: "Crear flyer para redes", I: Megaphone, f: crearFlyer } : null,
                    e.id === "activa" ? { t: "Pausar", I: Pause, f: () => void p.accionVacante(v, "pausar") } : null,
                    e.id === "pausada" || e.id === "cerrada" ? { t: "Volver a publicar", I: Play, f: () => void p.accionVacante(v, "reactivar") } : null,
                    e.id !== "cerrada" ? { t: "Cerrar (ya la llené)", I: XCircle, f: () => void p.accionVacante(v, "cerrar") } : null,
                  ].filter((x): x is { t: string; I: typeof Pencil; f: () => void } => !!x).map((x) => (
                    <button key={x.t} type="button" role="menuitem" onClick={() => { setMenu(false); x.f(); }} className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm hover:bg-secondary"><x.I className="size-4 text-muted-foreground" /> {x.t}</button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2 text-center">
          <div className="rounded-xl bg-background py-2.5" title="Personas que han abierto esta vacante desde que se publicó. Este número nunca se reinicia."><p className="text-xl font-extrabold tabular-nums">{(vistas?.siempre ?? 0).toLocaleString("es-DO")}</p><p className="text-[11px] text-muted-foreground">la vieron</p>{(vistas?.total ?? 0) > 0 && <p className="mx-auto mt-1 w-fit rounded-full bg-success/10 px-1.5 text-[10.5px] font-bold tabular-nums text-success">+{vistas!.total} este mes</p>}</div>
          <div className="rounded-xl bg-background py-2.5"><p className="text-xl font-extrabold tabular-nums">{suyos.length}</p><p className="text-[11px] text-muted-foreground">aplicaron</p></div>
          <div className="rounded-xl bg-background py-2.5"><p className="text-xl font-extrabold tabular-nums">{suyos.filter((c) => c.etapa === "entrevista").length}</p><p className="text-[11px] text-muted-foreground">en entrevista</p></div>
          <div className="rounded-xl bg-background py-2.5"><p className={`text-xl font-extrabold tabular-nums ${e.id === "activa" && dias <= 5 ? "text-destructive" : ""}`}>{e.id === "activa" ? dias : "—"}</p><p className="text-[11px] text-muted-foreground">días visible</p></div>
        </div>
        {suyos.length > 0 && (
          <div className="mt-3 flex items-center gap-3"><Barra candidatos={suyos} /><span className="text-xs text-muted-foreground">{ETAPAS.filter((x) => suyos.some((c) => c.etapa === x.id)).map((x) => `${suyos.filter((c) => c.etapa === x.id).length} ${x.corto.toLowerCase()}`).join(" · ")}</span></div>
        )}
        {e.id === "activa" && (vistas?.siempre ?? 0) >= 10 && <p className="mt-3 text-xs text-muted-foreground">{Math.round((suyos.length / vistas!.siempre) * 100)}% de quienes la vieron aplicaron{vistas!.semana ? ` · ${vistas!.semana} ${vistas!.semana === 1 ? "persona la vio" : "personas la vieron"} esta semana` : ""}.{suyos.length / vistas!.siempre < 0.05 ? (v.salario ? " Requisitos cortos y claros suelen subir este número." : " Poner el salario suele subir este número.") : ""}</p>}
        {e.id === "revision" && <p className="mt-3 rounded-xl bg-[#c27803]/10 p-3 text-sm text-[#8a5200]">La estamos revisando. Sale publicada en cuanto la aprobemos{p.empresa.verificada ? "" : " (mientras verificamos tu empresa, revisamos cada vacante antes de publicarla)"}.</p>}
        {e.id === "rechazada" && <p className="mt-3 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">Esta vacante no se publicó porque no cumple las reglas de Enlace Laboral (por ejemplo, avisos de agencias o consultoras de reclutamiento). Si crees que es un error, escríbenos a <a className="font-bold underline" href="mailto:info@enlacelaboralrd.com">info@enlacelaboralrd.com</a>.</p>}
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border px-5 py-3.5">
        <button type="button" onClick={() => p.ir("candidatos", { vacante: v.id, etapa: "" })} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0a2f5c] px-4 text-sm font-bold text-white"><Users className="size-4" /> Ver candidatos{nuevos > 0 && <span className="rounded-full bg-[#1d6ff2] px-1.5 text-xs">{nuevos}</span>}</button>
        {(e.id === "vencida" || (e.id === "activa" && dias <= 5)) && <button type="button" onClick={() => void p.accionVacante(v, "renovar")} className={`${btnLinea} border-[#1d6ff2] text-[#1557c4]`}><RefreshCw className="size-4" /> Renovar</button>}
        {e.id === "activa" && (pro ? (
          <button type="button" disabled={cambiando} onClick={() => void destacar(!v.destacada)} className={`${btnLinea} ${v.destacada ? "border-[#e0b400] bg-[#ffd84d]/20 text-[#6b5000]" : "border-[#e0b400] text-[#6b5000]"}`}><Star className={`size-4 ${v.destacada ? "fill-current" : ""}`} /> {v.destacada ? "Quitar destacado" : "Destacar"}</button>
        ) : PAGOS_ACTIVOS && !v.destacada && (pedida ? <span className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#ffd84d]/20 px-3 text-sm font-semibold text-[#6b5000]"><Star className="size-4" /> Destacado pedido</span>
          : <button type="button" onClick={() => void p.pedir("destacar", v.id)} className={`${btnLinea} border-[#e0b400] text-[#6b5000]`} title="Sale primero 7 días y la compartimos en nuestros canales. Pagas cuando esté activa."><Star className="size-4" /> Destacar · RD$500</button>))}
        {e.id === "activa" && <a href={enlaceWhatsApp(v)} target="_blank" rel="noopener noreferrer" className={btnLinea}><Share2 className="size-4" /> Compartir</a>}
        {e.id === "activa" && <Link to="/vacantes/$id" params={{ id: v.id }} target="_blank" className={btnLinea} aria-label="Ver como candidato"><ExternalLink className="size-4" /></Link>}
      </div>
    </li>
  );
}
