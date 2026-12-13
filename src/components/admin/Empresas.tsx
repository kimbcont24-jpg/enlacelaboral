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

type R = { solicitud_id: string; slug: string; perfil_nombre: string; persona_nombre: string; cargo: string; cargo_otro: string | null; telefono: string; linkedin: string | null; correo_cuenta: string | null; correo_trabajo: string | null; dominio_origen: string | null; correo_verificado_at: string | null; codigos_enviados: number };
const CARGO: Record<string, string> = { dueno: "Dueño(a) o socio(a)", gerencia: "Gerencia general", gestion_humana: "Gestión Humana", reclutamiento: "Reclutamiento" };

/**
 * Revisión de un reclamo de perfil (29 nov 2026, «tres llaves»): quién es, qué empresa y prueba del vínculo.
 * No se puede aprobar sin marcar la lista; la base guarda quién aprobó, cuándo y qué se revisó.
 */
function RevisionReclamo({ e, s, r, onHecho }: { e: E | undefined; s: S; r: R | undefined; onHecho: () => void }) {
  const [slug0, perfil0 = ""] = (s.detalle ?? "").split(" · ");
  const slug = r?.slug ?? slug0 ?? "", perfil = r?.perfil_nombre ?? perfil0;
  const [l, setL] = useState({ rnc: false, persona: false, vinculo: false });
  const [nota, setNota] = useState("");
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const a = normal(e?.nombre ?? ""), b = normal(perfil);
  const palabras = b.split(" ").filter((w) => w.length > 2);
  const coincide = !!a && !!b && (a === b || palabras.length > 0 && palabras.every((w) => a.includes(w)));
  const correo = r?.correo_trabajo ?? e?.contacto_email ?? "";
  const personal = !r?.correo_trabajo && CORREO_PERSONAL.test(e?.contacto_email ?? "");
  const tel = r?.telefono ?? "";
  const wa = `https://wa.me/${tel}?text=${encodeURIComponent(`Hola, ${r?.persona_nombre ?? ""}. Le escribe Kimberly, de Enlace Laboral RD. Recibimos su solicitud para manejar el perfil de ${perfil} en enlacelaboralrd.com. Para confirmarla, ¿podría enviarnos una foto de su carnet de empleado o una carta de la empresa que la autorice? Gracias.`)}`;
  const buscarLi = `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(`${r?.persona_nombre ?? ""} ${perfil}`)}`;
  const chip = (ok: boolean, t: string, alerta = false) => <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${ok ? "bg-success/10 text-success" : alerta ? "bg-destructive/10 text-destructive" : "bg-[#fff4d6] text-[#7a5600]"}`}>{t}</span>;
  const otro = r?.cargo === "otro";

  const aprobar = async () => {
    if (!window.confirm(`Al aprobar, la cuenta «${e?.nombre ?? ""}» queda VERIFICADA y controla el perfil público de «${perfil}»: descripción, logo y (en 72 h) respuestas a opiniones. Se avisa al correo público de la empresa.\n\n¿Aprobar?`)) return;
    setOcupado(true);
    const { data, error } = await supabase.rpc("aprobar_reclamo" as never, { p_solicitud: s.id, p_revision: { ...l, nota: nota.trim() || null } } as never);
    const k = (data ?? {}) as { estado?: string; avisos?: number };
    setOcupado(false);
    if (error || k.estado !== "ok") return void toast.error({ lista: "Marca los tres puntos de la lista.", ya_reclamada: "Ese perfil ya lo tiene otra empresa.", no_pendiente: "Esta solicitud ya se resolvió.", sin_datos: "Esta solicitud es del sistema viejo, sin datos de la persona: descártala y pide que reclame de nuevo." }[k.estado ?? ""] ?? "No se pudo aprobar.");
    if (k.avisos) void fetch("/api/reclamo-avisos", { method: "POST" }).catch(() => undefined);
    toast.success(`${e?.nombre ?? "Empresa"} verificada y unida a /empresa/${slug}`, { description: k.avisos ? `Avisamos a ${k.avisos} correo${k.avisos === 1 ? "" : "s"} público${k.avisos === 1 ? "" : "s"} de la empresa.` : "No había correo público de la empresa para avisar." });
    onHecho();
  };
  const rechazar = async () => {
    setOcupado(true);
    const { data, error } = await supabase.rpc("rechazar_reclamo" as never, { p_solicitud: s.id, p_motivo: motivo.trim() || null } as never);
    setOcupado(false);
    if (error || data !== "ok") return void toast.error("No se pudo rechazar.");
    toast.success("Reclamo no aprobado. La empresa lo ve en su panel.");
    onHecho();
  };

  return (
    <div className="mt-2 w-full space-y-2 rounded-lg border border-border bg-surface p-3">
      {!r && <p className="font-bold text-destructive">Solicitud del sistema viejo (sin datos de la persona). Descártala: la empresa puede reclamar de nuevo con el formulario.</p>}
      <p className="font-bold">1 · Qué empresa</p>
      <p><span className="text-muted-foreground">Cuenta:</span> <b>{e?.nombre ?? "—"}</b> · <span className="text-muted-foreground">Perfil:</span> <b>{perfil || slug}</b> {coincide ? chip(true, "Nombres coinciden") : chip(false, "⚠ Nombres distintos", true)} · <a href={`/empresa/${slug}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">ver perfil</a></p>
      <p><span className="text-muted-foreground">{(e?.rnc ?? "").length === 11 ? "Cédula" : "RNC"}:</span> <b>{e?.rnc ?? "—"}</b> {e && /^\d+$/.test(e.rnc) && <button type="button" onClick={() => { void navigator.clipboard?.writeText(e.rnc); window.open("https://dgii.gov.do/herramientas/consultas/Paginas/RNC.aspx", "_blank", "noopener"); toast.success("Número copiado. Pégalo en la DGII y compara la razón social."); }} className="ml-1 font-semibold text-primary underline">Verificar en DGII</button>}{(e?.rnc ?? "").length === 11 && <span className="ml-1 text-xs text-[#7a5600]">(cédula: confirma que es la dueña o representante)</span>}</p>
      {r && <>
        <p className="pt-1 font-bold">2 · Quién es</p>
        <p><b>{r.persona_nombre}</b> · {otro ? <>{r.cargo_otro} {chip(false, "Otro cargo: pide autorización escrita")}</> : <>{CARGO[r.cargo] ?? r.cargo} {chip(true, "Cargo autorizado")}</>}</p>
        <p className="flex flex-wrap gap-x-3 gap-y-1">
          <a href={wa} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#0f7a43] underline">WhatsApp +{tel}</a>
          {r.linkedin ? <a href={r.linkedin} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">Su LinkedIn</a> : <span className="text-[#7a5600]">No dio LinkedIn</span>}
          <a href={buscarLi} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">Buscarla en LinkedIn</a>
          {r.correo_cuenta && <span className="text-muted-foreground">Cuenta: {r.correo_cuenta}</span>}
        </p>
        <p className="pt-1 font-bold">3 · Prueba del vínculo</p>
        <p>{r.correo_trabajo ? <>Correo de la empresa: <b>{r.correo_trabajo}</b> {r.correo_verificado_at ? chip(true, "✓ Código confirmado") : chip(false, r.codigos_enviados ? "Código enviado, sin confirmar" : "Sin confirmar")} {r.dominio_origen === "sitio_web" ? chip(true, "Dominio = su sitio web") : r.dominio_origen === "vacantes" ? chip(true, "Dominio = correo de sus vacantes") : chip(false, "Dominio no confirmado: ¿es de la empresa?")}</> : <>{personal || !correo ? chip(false, "Sin correo de la empresa: valida por LinkedIn y WhatsApp") : <>Correo: <b>{correo}</b></>}</>}</p>
      </>}
      <div className="mt-2 space-y-1.5 rounded-lg bg-muted/60 p-2.5">
        <p className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">Antes de aprobar (obligatorio)</p>
        <label className="flex items-start gap-2"><input type="checkbox" checked={l.rnc} onChange={(x) => setL({ ...l, rnc: x.target.checked })} className="mt-0.5" /> En la DGII, el RNC está activo y su razón social es «{perfil || "la empresa del perfil"}» (o su nombre comercial).</label>
        <label className="flex items-start gap-2"><input type="checkbox" checked={l.persona} onChange={(x) => setL({ ...l, persona: x.target.checked })} className="mt-0.5" /> La persona existe y trabaja ahí en ese cargo (LinkedIn, WhatsApp o llamada).{otro && " Tengo la autorización escrita de Gestión Humana o gerencia."}</label>
        <label className="flex items-start gap-2"><input type="checkbox" checked={l.vinculo} onChange={(x) => setL({ ...l, vinculo: x.target.checked })} className="mt-0.5" /> Tengo una prueba del vínculo: código confirmado en el correo de la empresa, carta o carnet, o la confirmé por WhatsApp/llamada.</label>
        <input value={nota} onChange={(x) => setNota(x.target.value)} maxLength={300} placeholder="Nota para la constancia (ej.: hablé con ella por WhatsApp, envió carnet)" className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-sm" />
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <Button size="sm" disabled={ocupado || !r || !(l.rnc && l.persona && l.vinculo)} onClick={() => void aprobar()}>Aprobar y unir el perfil</Button>
        <input value={motivo} onChange={(x) => setMotivo(x.target.value)} maxLength={200} placeholder="Motivo si no se aprueba (lo verá la empresa)" className="min-w-[14rem] flex-1 rounded-md border border-border bg-background px-2.5 py-1.5 text-sm" />
        <Button size="sm" variant="outline" disabled={ocupado} onClick={() => void rechazar()}>No aprobar</Button>
      </div>
    </div>
  );
}

export function Empresas() {
  const [filas, setFilas] = useState<E[]>([]);
  const [sol, setSol] = useState<S[]>([]);
  const [recl, setRecl] = useState<R[]>([]);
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
    const ids = ((s2 ?? []) as unknown as S[]).filter((x) => x.tipo === "reclamo").map((x) => x.id);
    if (ids.length) {
      const { data: r2 } = await supabase.from("reclamos_perfil" as never).select("solicitud_id,slug,perfil_nombre,persona_nombre,cargo,cargo_otro,telefono,linkedin,correo_cuenta,correo_trabajo,dominio_origen,correo_verificado_at,codigos_enviados").in("solicitud_id", ids);
      setRecl((r2 ?? []) as unknown as R[]);
    } else setRecl([]);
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
    const { error } = await supabase.from("solicitudes_empresa").update({ estado }).eq("id", s.id);
    if (error) return void toast.error("No se pudo cambiar");
    if (estado === "pagada" && s.tipo === "destacar" && s.vacante_id) await supabase.from("vacantes").update({ destacada: true, destacada_hasta: new Date(Date.now() + 7 * 864e5).toISOString() }).eq("id", s.vacante_id);
    const emp = filas.find((x) => x.id === s.empresa_id);
    if (estado === "pagada" && s.tipo === "plan_empresa" && emp) await darPlan(emp, 1);
    if (estado === "pagada" && s.tipo === "prueba" && emp) await darPlan(emp, 0, 14);
    if (estado !== "pagada" || s.tipo === "asistido" || s.tipo === "destacar") toast.success(estado === "pagada" ? (s.tipo === "destacar" ? "Pagada: vacante destacada por 7 días." : "Marcada como cerrada.") : "Listo");
    await cargar();
  };
  useEffect(() => { void cargar(); }, [cargar]);

  const cambiar = async (e: E) => {
    // Quitar la verificación también suelta el perfil público reclamado, para que la empresa real pueda reclamarlo.
    if (e.verificada && !window.confirm(`¿Quitar la verificación de ${e.nombre}? Si tenía un perfil público reclamado, se suelta.`)) return;
    const { error } = await supabase.from("empresas").update(e.verificada ? ({ verificada: false, perfil_slug: null } as never) : { verificada: true }).eq("id", e.id);
    if (error) return void toast.error("No se pudo cambiar");
    if (!e.verificada) {
      const { data: d } = await supabase.from("empresas").select("perfil_slug").eq("id", e.id).maybeSingle();
      const ps = (d as { perfil_slug?: string | null } | null)?.perfil_slug;
      if (ps) toast.success(`${e.nombre} verificada`, { description: `Su página pública: /empresa/${ps}` });
      else toast.warning(`${e.nombre} verificada, pero NO se unió a ningún perfil`, { description: "Su nombre coincide con un perfil que ya existe en Enlace (vacantes u opiniones de esa empresa). Para unirlo, debe reclamarlo con el formulario y pruebas.", duration: 12000 });
    } else toast.success("Verificación quitada");
    await cargar();
  };

  if (cargando) return <div className="flex justify-center py-10"><Loader2 className="size-5 animate-spin text-primary" /></div>;
  return (
    <div className="space-y-3">
      <p className="rounded-xl border border-border bg-surface p-4 text-sm text-muted-foreground">Verifica una empresa solo cuando hayas confirmado que existe: toca «Verificar en DGII» (copia el número y abre la consulta oficial) y confirma que el nombre coincide. Solo tú puedes cambiar esto: las empresas no pueden verificarse solas. Verificar <b>no</b> le da el perfil de otra empresa con el mismo nombre: eso solo pasa al aprobar un reclamo.</p>
      {datos.length > 0 && (
        <div className="space-y-2 rounded-2xl border-2 border-destructive/40 bg-surface p-4">
          <p className="font-bold">Pedidos de ayuda, mensajes de contacto y solicitudes de datos ({datos.length})</p>
          <p className="text-xs text-muted-foreground">Respóndele a cada persona a su contacto. Las solicitudes de datos son obligatorias por ley (172-13). Para borrar: Admin → Aplicaciones, busca por el contacto y elimina. Luego marca «Atendida».</p>
          {datos.map((d) => (
            <div key={d.id} className="flex flex-wrap items-start justify-between gap-2 rounded-xl bg-muted/50 p-3 text-sm">
              <div className="min-w-0"><p className="font-bold">{{ ver: "Quiere saber qué datos tenemos", corregir: "Quiere corregir sus datos", borrar: "Quiere que borremos sus datos", otra: "Otra consulta sobre datos", contacto: "Mensaje de contacto", empresa: "Mensaje de una empresa", denuncia: "⚠ Reporte de oferta o empresa sospechosa", perfil: "🚩 Dicen que un perfil de empresa no lo maneja la empresa real", retiro: "🧾 La empresa o el reclutador pide corregir o retirar una vacante o sus datos (responder en 48 h)", retirar_permiso: "Quiere retirar su permiso", revision_humana: "Pide que una persona revise su caso", acceso: "🛟 Ayuda: no puede entrar a su cuenta", cuenta_equivocada: "🛟 Ayuda: se registró en la cuenta equivocada", ayuda: "🛟 Ayuda: otro problema con su cuenta" }[d.tipo] ?? d.tipo}{d.cuenta && <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-extrabold uppercase ${d.cuenta === "empresa" ? "bg-[#1d6ff2]/10 text-[#1557c4]" : "bg-[#0f7a43]/10 text-[#0f7a43]"}`}>{d.cuenta === "empresa" ? "Empresa" : "Candidato"}</span>}</p><p className="text-muted-foreground">{d.nombre} · {d.contacto} · {haceDesde(d.created_at)}</p>{d.vacante && <p className="mt-1 font-semibold">Vacante: {d.vacante}</p>}{d.detalle && <p className="mt-1 whitespace-pre-wrap">{d.detalle}</p>}</div>
              <div className="flex flex-wrap gap-2">
                {["ver", "borrar", "retiro", "retirar_permiso"].includes(d.tipo) && <BotonesDatos contacto={d.contacto} />}
                <Button size="sm" onClick={() => void supabase.from("solicitudes_datos").update({ estado: "atendida" }).eq("id", d.id).then(() => { toast.success("Marcada como atendida"); void cargar(); })}>Atendida</Button>
              </div>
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
                <div className="min-w-0"><p className="font-bold">{x.tipo === "destacar" ? `Destacar: ${x.vacantes?.titulo ?? "vacante"}` : x.tipo === "prueba" ? "Quiere probar Plan Empresa 14 días" : x.tipo === "asistido" ? "Quiere Reclutamiento Asistido" : x.tipo === "reclamo" ? "Reclama su perfil público" : "Quiere el Plan Empresa"} · {e?.nombre ?? "Empresa"}</p><p className="text-muted-foreground">{[e?.contacto_nombre, e?.contacto_telefono, e?.contacto_email].filter(Boolean).join(" · ") || "Sin contacto"} · {haceDesde(x.created_at)}{x.estado === "contactada" ? " · ya contactada" : ""}</p>{x.detalle && <p className="mt-1 whitespace-pre-wrap">{x.detalle}</p>}{x.tipo === "reclamo" && <RevisionReclamo e={e} s={x} r={recl.find((r) => r.solicitud_id === x.id)} onHecho={() => void cargar()} />}</div>
                {x.tipo === "reclamo" ? (x.estado === "nueva" && <Button size="sm" variant="outline" onClick={() => void marcar(x, "contactada")}>Ya la contacté</Button>) : <div className="flex gap-2">
                  {x.estado === "nueva" && <Button size="sm" variant="outline" onClick={() => void marcar(x, "contactada")}>Ya la contacté</Button>}
                  <Button size="sm" onClick={() => void marcar(x, "pagada")}>{x.tipo === "prueba" ? "Activar prueba 14 días" : x.tipo === "asistido" ? "Ya lo acordamos" : "Pagó: activar"}</Button>
                  <Button size="sm" variant="ghost" onClick={() => void marcar(x, "descartada")}>Descartar</Button>
                </div>}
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

/** Ver o borrar todo lo que Enlace tiene de una persona (por correo o teléfono). Ley 172-13. */
const NOMBRES_TABLA: Record<string, string> = { aplicaciones: "aplicaciones", respaldo_aplicaciones: "copias de aplicaciones", inscripciones_jornada: "inscripciones a jornadas", alertas: "alertas de empleo", banco_elegibles: "Banco de Talento", prospectos: "contactos de empresa (correos de invitación)", consentimientos: "permisos guardados" };
function BotonesDatos({ contacto }: { contacto: string }) {
  const [res, setRes] = useState<string | null>(null);
  const llamar = async (borrar: boolean) => {
    if (borrar && !window.confirm(`¿Borrar los datos de ${contacto}? Se quitan de aplicaciones, Banco, alertas y jornadas, y no se le vuelve a escribir. No se puede deshacer.`)) return;
    const { data, error } = await (supabase.rpc as unknown as (f: string, a: Record<string, unknown>) => Promise<{ data: { encontrado: Record<string, number>; borrado: boolean } | null; error: { message: string } | null }>)("datos_persona", { p_contacto: contacto, p_borrar: borrar });
    if (error || !data) return void toast.error(error?.message ?? "No se pudo");
    const partes = Object.entries(data.encontrado).map(([t, n]) => `${n} en ${NOMBRES_TABLA[t] ?? t}`);
    const texto = partes.length ? partes.join(" · ") : "No hay datos con ese correo o teléfono.";
    setRes((data.borrado ? "Borrado: " : "Encontrado: ") + texto);
    if (data.borrado) toast.success("Datos borrados. Avísale a la persona y marca la solicitud como atendida.");
  };
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => void llamar(false)}>Ver sus datos</Button>
        <Button size="sm" variant="destructive" onClick={() => void llamar(true)}>Borrar sus datos</Button>
      </div>
      {res && <p className="max-w-xs text-right text-xs text-muted-foreground">{res}</p>}
    </div>
  );
}
