import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Tarjeta, haceDesde } from "@/components/admin/comun";
import { supabase } from "@/integrations/supabase/client";

type E = { id: string; nombre: string; rnc: string; sector: string | null; provincia: string | null; contacto_nombre: string | null; contacto_email: string | null; contacto_telefono: string | null; verificada: boolean; created_at: string; plan: string; plan_hasta: string | null };
type S = { id: string; empresa_id: string; tipo: string; estado: string; created_at: string; vacante_id: string | null; detalle: string | null; vacantes: { titulo: string } | null };

const CORREO_PERSONAL = /@(gmail|hotmail|outlook|live|yahoo|icloud|aol|protonmail|msn)\./i;
const normal = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\b(srl|s\.r\.l|sa|s\.a|eirl|sas|dominicana|rd|group|grupo)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();

/** Ayuda para aprobar un reclamo de perfil: compara nombres, revisa el correo y abre la DGII. */
function RevisionReclamo({ e, detalle }: { e: E | undefined; detalle: string | null }) {
  const [slug, perfil = ""] = (detalle ?? "").split(" · ");
  const a = normal(e?.nombre ?? ""), b = normal(perfil);
  const palabras = b.split(" ").filter((w) => w.length > 2);
  const coincide = !!a && !!b && (a === b || palabras.length > 0 && palabras.every((w) => a.includes(w)));
  const correo = e?.contacto_email ?? "";
  const personal = CORREO_PERSONAL.test(correo);
  const dominio = correo.split("@")[1] ?? "";
  return (
    <div className="mt-2 space-y-1.5 rounded-lg border border-border bg-surface p-3">
      <p><span className="text-muted-foreground">Cuenta registrada como:</span> <b>{e?.nombre ?? "—"}</b> · <span className="text-muted-foreground">Perfil que reclama:</span> <b>{perfil || slug}</b> {coincide ? <span className="ml-1 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-bold text-success">Nombres coinciden</span> : <span className="ml-1 rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-bold text-destructive">⚠ Nombres distintos</span>}</p>
      <p><span className="text-muted-foreground">Correo:</span> <b>{correo || "—"}</b> {personal ? <span className="ml-1 rounded-full bg-[#fff4d6] px-2 py-0.5 text-[11px] font-bold text-[#7a5600]">⚠ Correo personal: pide prueba (correo de la empresa, carta o llamada)</span> : dominio ? <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-bold">Dominio {dominio}: ¿es de la empresa?</span> : null}</p>
      <p><span className="text-muted-foreground">{(e?.rnc ?? "").length === 11 ? "Cédula" : "RNC"}:</span> <b>{e?.rnc ?? "—"}</b> {e && /^\d+$/.test(e.rnc) && <button type="button" onClick={() => { void navigator.clipboard?.writeText(e.rnc); window.open("https://dgii.gov.do/herramientas/consultas/Paginas/RNC.aspx", "_blank", "noopener"); toast.success("Número copiado. Pégalo en la DGII y compara la razón social."); }} className="ml-1 font-semibold text-primary underline">Verificar en DGII</button>}{(e?.rnc ?? "").length === 11 && <span className="ml-1 text-xs text-[#7a5600]">(es una cédula: confirma que esa persona es dueña o representante)</span>}</p>
      <p><a href={`/empresa/${slug}`} target="_blank" rel="noopener noreferrer" className="font-bold text-primary underline">Ver el perfil que reclama</a> · Al aprobar, la cuenta queda verificada y controla ese perfil.</p>
    </div>
  );
}

export function Empresas() {
  const [filas, setFilas] = useState<E[]>([]);
  const [sol, setSol] = useState<S[]>([]);
  const [cargando, setCargando] = useState(true);
  const [ali, setAli] = useState<{ id: string; tipo: string; institucion: string; contacto_nombre: string; contacto_cargo: string | null; correo: string; telefono: string | null; provincia: string | null; interes: string[]; mensaje: string | null; created_at: string }[]>([]);
  const [datos, setDatos] = useState<{ id: string; tipo: string; nombre: string; contacto: string; detalle: string | null; vacante: string | null; cuenta: string | null; created_at: string }[]>([]);
  const [jor, setJor] = useState<{ id: string; titulo: string; fecha: string; lugar: string; provincia: string; empresa_id: string }[]>([]);
  const cargar = useCallback(async () => {
    const [{ data }, { data: s2 }, { data: j2 }, { data: a2 }, { data: d2 }] = await Promise.all([
      supabase.from("empresas").select("*").order("created_at", { ascending: false }).limit(300),
      supabase.from("solicitudes_empresa").select("id,empresa_id,tipo,estado,created_at,vacante_id,detalle,vacantes(titulo)").in("estado", ["nueva", "contactada"]).order("created_at", { ascending: false }).limit(100),
      supabase.from("jornadas").select("id,titulo,fecha,lugar,provincia,empresa_id").eq("estado", "revision").order("fecha").limit(50),
      supabase.from("alianzas").select("*").in("estado", ["nueva", "contactada"]).order("created_at", { ascending: false }).limit(50),
      supabase.from("solicitudes_datos").select("*").eq("estado", "nueva").order("created_at", { ascending: false }).limit(50),
    ]);
    setDatos((d2 ?? []) as typeof datos);
    setAli((a2 ?? []) as typeof ali);
    setJor((j2 ?? []) as typeof jor);
    setFilas((data ?? []) as unknown as E[]);
    setSol((s2 ?? []) as unknown as S[]);
    setCargando(false);
  }, []);

  const darPlan = async (e: E, meses: number, dias = 0) => {
    const hasta = new Date(); hasta.setMonth(hasta.getMonth() + meses); hasta.setDate(hasta.getDate() + dias);
    const cambios = meses || dias ? { plan: "empresa", plan_hasta: hasta.toISOString().slice(0, 10) } : { plan: "gratis", plan_hasta: null };
    const { error } = await supabase.from("empresas").update(cambios).eq("id", e.id);
    if (error) return void toast.error("No se pudo cambiar el plan");
    toast.success(meses || dias ? `${e.nombre}: Plan Empresa hasta ${hasta.toLocaleDateString("es-DO")}` : `${e.nombre}: plan gratis`);
    await cargar();
  };

  const marcar = async (s: S, estado: string) => {
    if (estado === "pagada" && s.tipo === "reclamo") {
      const emp0 = filas.find((x) => x.id === s.empresa_id);
      const perfil = (s.detalle ?? "").split(" · ")[1] ?? (s.detalle ?? "");
      if (!window.confirm(`Antes de aprobar, confirma:\n\n1. En la DGII, el RNC ${emp0?.rnc ?? "—"} pertenece a «${perfil}».\n2. La persona (${emp0?.contacto_email ?? "sin correo"}) trabaja en esa empresa (correo corporativo, llamada o carta).\n\nAl aprobar, la cuenta queda VERIFICADA y controla el perfil público de «${perfil}»: su descripción, logo y respuestas a opiniones.\n\n¿Aprobar?`)) return;
    }
    const { error } = await supabase.from("solicitudes_empresa").update({ estado }).eq("id", s.id);
    if (error) return void toast.error("No se pudo cambiar");
    if (estado === "pagada" && s.tipo === "destacar" && s.vacante_id) await supabase.from("vacantes").update({ destacada: true }).eq("id", s.vacante_id);
    const emp = filas.find((x) => x.id === s.empresa_id);
    if (estado === "pagada" && s.tipo === "plan_empresa" && emp) await darPlan(emp, 1);
    if (estado === "pagada" && s.tipo === "prueba" && emp) await darPlan(emp, 0, 14);
    if (estado === "pagada" && s.tipo === "reclamo" && emp) {
      // Aprobar el reclamo: une el perfil público (slug) a la cuenta y la verifica.
      const slug = (s.detalle ?? "").split(" · ")[0]?.trim() ?? "";
      const { error: e2 } = await supabase.from("empresas").update({ perfil_slug: slug || null, verificada: true } as never).eq("id", emp.id);
      toast[e2 ? "error" : "success"](e2 ? "No se pudo unir el perfil (¿ya lo tiene otra empresa?)" : `${emp.nombre} verificada y unida a /empresa/${slug}`);
    }
    if (estado !== "pagada" || s.tipo === "asistido" || s.tipo === "destacar") toast.success(estado === "pagada" ? (s.tipo === "destacar" ? "Pagada: vacante destacada." : "Marcada como cerrada.") : "Listo");
    await cargar();
  };
  useEffect(() => { void cargar(); }, [cargar]);

  const cambiar = async (e: E) => {
    // Quitar la verificación también suelta el perfil público reclamado, para que la empresa real pueda reclamarlo.
    if (e.verificada && !window.confirm(`¿Quitar la verificación de ${e.nombre}? Si tenía un perfil público reclamado, se suelta.`)) return;
    const { error } = await supabase.from("empresas").update(e.verificada ? ({ verificada: false, perfil_slug: null } as never) : { verificada: true }).eq("id", e.id);
    if (error) return void toast.error("No se pudo cambiar");
    toast.success(e.verificada ? "Verificación quitada" : `${e.nombre} verificada`);
    await cargar();
  };

  if (cargando) return <div className="flex justify-center py-10"><Loader2 className="size-5 animate-spin text-primary" /></div>;
  return (
    <div className="space-y-3">
      <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted-foreground">Verifica una empresa solo cuando hayas confirmado que existe: toca «Verificar en DGII» (copia el número y abre la consulta oficial) y confirma que el nombre coincide. Solo tú puedes cambiar esto: las empresas no pueden verificarse solas.</p>
      {datos.length > 0 && (
        <div className="space-y-2 rounded-2xl border-2 border-destructive/40 bg-surface p-4">
          <p className="font-bold">Pedidos de ayuda, mensajes de contacto y solicitudes de datos ({datos.length})</p>
          <p className="text-xs text-muted-foreground">Respóndele a cada persona a su contacto. Las solicitudes de datos son obligatorias por ley (172-13). Para borrar: Admin → Aplicaciones, busca por el contacto y elimina. Luego marca «Atendida».</p>
          {datos.map((d) => (
            <div key={d.id} className="flex flex-wrap items-start justify-between gap-2 rounded-xl bg-muted/50 p-3 text-sm">
              <div className="min-w-0"><p className="font-bold">{{ ver: "Quiere saber qué datos tenemos", corregir: "Quiere corregir sus datos", borrar: "Quiere que borremos sus datos", otra: "Otra consulta sobre datos", contacto: "Mensaje de contacto", empresa: "Mensaje de una empresa", denuncia: "⚠ Reporte de oferta o empresa sospechosa", acceso: "🛟 Ayuda: no puede entrar a su cuenta", cuenta_equivocada: "🛟 Ayuda: se registró en la cuenta equivocada", ayuda: "🛟 Ayuda: otro problema con su cuenta" }[d.tipo] ?? d.tipo}{d.cuenta && <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-extrabold uppercase ${d.cuenta === "empresa" ? "bg-[#1d6ff2]/10 text-[#1557c4]" : "bg-[#0f7a43]/10 text-[#0f7a43]"}`}>{d.cuenta === "empresa" ? "Empresa" : "Candidato"}</span>}</p><p className="text-muted-foreground">{d.nombre} · {d.contacto} · {haceDesde(d.created_at)}</p>{d.vacante && <p className="mt-1 font-semibold">Vacante: {d.vacante}</p>}{d.detalle && <p className="mt-1 whitespace-pre-wrap">{d.detalle}</p>}</div>
              <Button size="sm" onClick={() => void supabase.from("solicitudes_datos").update({ estado: "atendida" }).eq("id", d.id).then(() => { toast.success("Marcada como atendida"); void cargar(); })}>Atendida</Button>
            </div>
          ))}
        </div>
      )}
      {ali.length > 0 && (
        <div className="space-y-2 rounded-2xl border-2 border-success/40 bg-surface p-4">
          <p className="font-bold">Solicitudes de alianza ({ali.length})</p>
          {ali.map((a) => (
            <div key={a.id} className="flex flex-wrap items-start justify-between gap-2 rounded-xl bg-muted/50 p-3 text-sm">
              <div className="min-w-0"><p className="font-bold">{a.institucion} <span className="font-normal text-muted-foreground">· {a.tipo}{a.provincia ? ` · ${a.provincia}` : ""}</span></p><p className="text-muted-foreground">{a.contacto_nombre}{a.contacto_cargo ? ` (${a.contacto_cargo})` : ""} · {a.correo}{a.telefono ? ` · ${a.telefono}` : ""} · {haceDesde(a.created_at)}</p>{a.interes.length > 0 && <p className="mt-1">{a.interes.join(" · ")}</p>}{a.mensaje && <p className="mt-1 whitespace-pre-wrap">{a.mensaje}</p>}</div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => void supabase.from("alianzas").update({ estado: "contactada" }).eq("id", a.id).then(() => void cargar())}>Ya la contacté</Button>
                <Button size="sm" onClick={() => void supabase.from("alianzas").update({ estado: "activa" }).eq("id", a.id).then(() => { toast.success("Alianza activa"); void cargar(); })}>Activa</Button>
                <Button size="sm" variant="ghost" onClick={() => void supabase.from("alianzas").update({ estado: "descartada" }).eq("id", a.id).then(() => void cargar())}>Descartar</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      {jor.length > 0 && (
        <div className="space-y-2 rounded-2xl border-2 border-[#c27803]/40 bg-surface p-4">
          <p className="font-bold">Jornadas de empleo por aprobar ({jor.length})</p>
          {jor.map((j) => (
            <div key={j.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/50 p-3 text-sm">
              <div className="min-w-0"><p className="font-bold">{j.titulo} · {filas.find((f) => f.id === j.empresa_id)?.nombre ?? "Empresa"}</p><p className="text-muted-foreground">{new Date(j.fecha).toLocaleString("es-DO")} · {j.lugar}, {j.provincia}</p></div>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => void supabase.from("jornadas").update({ estado: "publicada" }).eq("id", j.id).then(() => { toast.success("Jornada publicada"); void cargar(); })}>Aprobar</Button>
                <Button size="sm" variant="ghost" onClick={() => void supabase.from("jornadas").update({ estado: "cancelada" }).eq("id", j.id).then(() => { toast.success("Rechazada"); void cargar(); })}>Rechazar</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      {sol.length > 0 && (
        <div className="space-y-2 rounded-2xl border-2 border-primary/40 bg-surface p-4">
          <p className="font-bold">Pedidos de empresas ({sol.length})</p>
          {sol.map((x) => {
            const e = filas.find((f) => f.id === x.empresa_id);
            return (
              <div key={x.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/50 p-3 text-sm">
                <div className="min-w-0"><p className="font-bold">{x.tipo === "destacar" ? `Destacar: ${x.vacantes?.titulo ?? "vacante"}` : x.tipo === "prueba" ? "Quiere probar Plan Empresa 14 días" : x.tipo === "asistido" ? "Quiere Reclutamiento Asistido" : x.tipo === "reclamo" ? "Reclama su perfil público" : "Quiere el Plan Empresa"} · {e?.nombre ?? "Empresa"}</p><p className="text-muted-foreground">{[e?.contacto_nombre, e?.contacto_telefono, e?.contacto_email].filter(Boolean).join(" · ") || "Sin contacto"} · {haceDesde(x.created_at)}{x.estado === "contactada" ? " · ya contactada" : ""}</p>{x.detalle && <p className="mt-1 whitespace-pre-wrap">{x.detalle}</p>}{x.tipo === "reclamo" && <RevisionReclamo e={e} detalle={x.detalle} />}</div>
                <div className="flex gap-2">
                  {x.estado === "nueva" && <Button size="sm" variant="outline" onClick={() => void marcar(x, "contactada")}>Ya la contacté</Button>}
                  <Button size="sm" onClick={() => void marcar(x, "pagada")}>{x.tipo === "prueba" ? "Activar prueba 14 días" : x.tipo === "asistido" ? "Ya lo acordamos" : x.tipo === "reclamo" ? "Revisé el RNC: aprobar" : "Pagó: activar"}</Button>
                  <Button size="sm" variant="ghost" onClick={() => void marcar(x, "descartada")}>Descartar</Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {filas.length === 0 && <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">Todavía no se ha registrado ninguna empresa con cuenta.</p>}
      {filas.map((e) => (
        <Tarjeta key={e.id}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-bold">{e.nombre} {e.verificada && <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-bold text-success"><BadgeCheck className="size-3.5" aria-hidden="true" /> Verificada</span>}</p>
              <p className="mt-1 text-sm text-muted-foreground">{e.rnc.length === 11 ? "Cédula" : "RNC"} {e.rnc} {/^\d+$/.test(e.rnc) && <button type="button" onClick={() => { void navigator.clipboard?.writeText(e.rnc); window.open("https://dgii.gov.do/herramientas/consultas/Paginas/RNC.aspx", "_blank", "noopener"); toast.success("Número copiado. Pégalo en la DGII."); }} className="ml-1 font-semibold text-primary underline">Verificar en DGII</button>}{e.sector ? ` · ${e.sector}` : ""}{e.provincia ? ` · ${e.provincia}` : ""}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{[e.contacto_nombre, e.contacto_email, e.contacto_telefono].filter(Boolean).join(" · ") || "Sin datos de contacto"} · registrada {haceDesde(e.created_at)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant={e.verificada ? "outline" : "default"} onClick={() => void cambiar(e)}>{e.verificada ? "Quitar verificación" : "Marcar como verificada"}</Button>
              {e.plan === "empresa" ? <Button size="sm" variant="outline" onClick={() => void darPlan(e, 0)}>Plan Empresa{e.plan_hasta ? ` hasta ${e.plan_hasta}` : ""} · quitar</Button> : <Button size="sm" variant="outline" onClick={() => void darPlan(e, 1)}>Dar Plan Empresa 1 mes</Button>}
            </div>
          </div>
        </Tarjeta>
      ))}
    </div>
  );
}
