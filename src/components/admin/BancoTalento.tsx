import { Copy, Loader2, MessageCircle, RefreshCw, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { BANCO_META, EXPERIENCIAS, enlacePrivado } from "@/lib/banco";
import { areas, provincias } from "@/lib/data";
import { Kpi, Tarjeta, campo } from "./comun";

type Fila = {
  id: string; created_at: string; nombre: string; correo: string | null; whatsapp: string | null; provincia: string; area: string;
  puesto: string; nivel: string | null; experiencia: string | null; estudios: string | null; habilidades: string | null;
  disponibilidad: string | null; modalidad: string | null; movilidad: boolean | null; resumen: string | null; linkedin: string | null;
  origen: string | null; acepta_alertas: boolean; estado: "activo" | "oculto" | "colocado"; user_id: string | null; token: string;
};

type Solicitud = {
  id: string; created_at: string; estado: string; avisada_at: string | null; mensaje: string | null;
  banco_elegibles: { nombre: string; whatsapp: string | null; correo: string | null; token: string } | null;
  vacantes: { titulo: string; provincia: string } | null; empresas: { nombre: string } | null;
};

const avisoOportunidad = (s: Solicitud) =>
  `Hola, ${s.banco_elegibles?.nombre.split(" ")[0] ?? ""}. Te escribimos de Enlace Laboral: ${s.empresas?.nombre ?? "una empresa verificada"} pidió tu perfil del Banco de Talento para «${s.vacantes?.titulo ?? "una vacante"}». Mira la oportunidad y dinos SÍ o NO con un toque aquí: ${enlacePrivado(s.banco_elegibles?.token ?? "")} . Si no te interesa, no compartimos nada.`;

const exp = (v: string | null) => EXPERIENCIAS.find((x) => x.v === v)?.t ?? "";

/** Perfil para enviar a una empresa: SIN nombre completo, teléfono ni correo (el contacto va solo con el sí). */
function perfilAnonimo(f: Fila) {
  const inicial = f.nombre.trim().split(/\s+/);
  return [
    `Perfil Enlace Laboral · ${inicial[0]} ${inicial[1] ? `${inicial[1][0]}.` : ""}`,
    `Puesto: ${f.puesto} (${f.area}${f.nivel ? ` · ${f.nivel}` : ""})`,
    `Vive en: ${f.provincia}${f.movilidad ? " · puede trabajar en otra provincia" : ""}`,
    exp(f.experiencia) && `Experiencia: ${exp(f.experiencia)}`,
    f.estudios && `Estudios: ${f.estudios}`,
    f.habilidades && `Habilidades: ${f.habilidades}`,
    f.disponibilidad && `Disponibilidad: ${f.disponibilidad}`,
    f.modalidad && `Modalidad: ${f.modalidad}`,
    f.resumen && `\n${f.resumen}`,
  ].filter(Boolean).join("\n");
}

const preguntaSi = (f: Fila) =>
  `Hola, ${f.nombre.split(" ")[0]}. Te escribimos de Enlace Laboral porque estás en nuestro Banco de Talento. Una empresa verificada busca: [PUESTO] en [LUGAR], salario [SALARIO]. ¿Te interesa que le pasemos tu perfil y tu contacto? Responde SÍ o NO. Si no te interesa, no compartimos nada. Tu enlace privado: ${enlacePrivado(f.token)}`;

export function BancoTalento() {
  const [filas, setFilas] = useState<Fila[] | null>(null);
  const [visibles, setVisibles] = useState(0);
  const [q, setQ] = useState("");
  const [area, setArea] = useState("");
  const [prov, setProv] = useState("");
  const [estado, setEstado] = useState("activo");
  const [abierta, setAbierta] = useState("");
  const [sols, setSols] = useState<Solicitud[]>([]);

  const cargar = useCallback(async () => {
    setFilas(null);
    const [{ data, error }, { count }] = await Promise.all([
      supabase.from("banco_elegibles" as never).select("*").order("created_at", { ascending: false }).limit(5000),
      supabase.from("candidatos").select("user_id", { count: "exact", head: true }).eq("visible", true),
    ]);
    const { data: s } = await supabase.from("banco_solicitudes" as never).select("id,created_at,estado,avisada_at,mensaje,banco_elegibles(nombre,whatsapp,correo,token),vacantes(titulo,provincia),empresas(nombre)").order("created_at", { ascending: false }).limit(300);
    setSols((s ?? []) as unknown as Solicitud[]);
    if (error) { toast.error("No se pudo cargar el banco."); setFilas([]); return; }
    setFilas((data ?? []) as unknown as Fila[]);
    setVisibles(count ?? 0);
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  const activos = filas?.filter((f) => f.estado === "activo").length ?? 0;
  const total = activos + visibles;
  const semana = filas?.filter((f) => Date.now() - new Date(f.created_at).getTime() < 7 * 864e5).length ?? 0;
  const diasEnero = Math.max(1, Math.ceil((new Date("2027-01-31T23:59:00-04:00").getTime() - Date.now()) / 864e5));
  const porDia = Math.max(0, Math.ceil((BANCO_META - total) / diasEnero));

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (filas ?? []).filter((f) => (!estado || f.estado === estado) && (!area || f.area === area) && (!prov || f.provincia === prov)
      && (!t || `${f.nombre} ${f.puesto} ${f.habilidades ?? ""} ${f.resumen ?? ""}`.toLowerCase().includes(t)));
  }, [filas, q, area, prov, estado]);

  const porArea = useMemo(() => {
    const m = new Map<string, number>();
    (filas ?? []).filter((f) => f.estado === "activo").forEach((f) => m.set(f.area, (m.get(f.area) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [filas]);

  const porOrigen = useMemo(() => {
    const m = new Map<string, number>();
    (filas ?? []).forEach((f) => m.set(f.origen ?? "pagina", (m.get(f.origen ?? "pagina") ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [filas]);

  const cambiarEstado = async (f: Fila, e: Fila["estado"]) => {
    const { error } = await supabase.from("banco_elegibles" as never).update({ estado: e, updated_at: new Date().toISOString() } as never).eq("id", f.id);
    if (error) return void toast.error("No se pudo cambiar.");
    setFilas((x) => x?.map((y) => (y.id === f.id ? { ...y, estado: e } : y)) ?? null);
  };

  const copiar = (txt: string, msg: string) => { void navigator.clipboard?.writeText(txt); toast.success(msg); };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-4">
        <Kpi titulo="En el banco hoy" valor={filas ? total.toLocaleString("es-DO") : "…"} nota={`${activos} inscritos + ${visibles} con perfil visible`} tono={total >= BANCO_META ? "bien" : "normal"} />
        <Kpi titulo="Meta enero" valor={`${Math.min(100, Math.round((total / BANCO_META) * 100))} %`} nota={`Faltan ${Math.max(0, BANCO_META - total)} · ${porDia} por día`} tono={total >= BANCO_META ? "bien" : "ojo"} />
        <Kpi titulo="Últimos 7 días" valor={semana} />
        <Kpi titulo="Piden alertas" valor={filas?.filter((f) => f.acepta_alertas).length ?? "…"} />
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-[#1d6ff2]" style={{ width: `${Math.min(100, (total / BANCO_META) * 100)}%` }} /></div>

      <Tarjeta titulo="Solicitudes de empresas (doble sí)" ayuda="Cuando una empresa verificada pide un perfil, la persona lo ve en su enlace privado y responde sí o no. Si no ha entrado, avísale por WhatsApp con un toque: el mensaje ya trae su enlace.">
        <div className="mb-3 grid grid-cols-3 gap-2 text-center text-sm">
          <div className="rounded-xl bg-secondary p-2"><p className="text-xl font-extrabold">{sols.filter((x) => x.estado === "pendiente").length}</p><p className="text-xs text-muted-foreground">Esperando su sí</p></div>
          <div className="rounded-xl bg-success/10 p-2"><p className="text-xl font-extrabold text-success">{sols.filter((x) => x.estado === "aceptada").length}</p><p className="text-xs text-muted-foreground">Conexiones hechas</p></div>
          <div className="rounded-xl bg-secondary p-2"><p className="text-xl font-extrabold">{sols.length ? Math.round((sols.filter((x) => x.estado === "aceptada").length / sols.length) * 100) : 0}%</p><p className="text-xs text-muted-foreground">Dicen que sí</p></div>
        </div>
        {sols.length === 0 ? <p className="text-sm text-muted-foreground">Todavía ninguna empresa ha pedido perfiles.</p> : (
          <ul className="divide-y divide-border text-sm">
            {sols.slice(0, 40).map((x) => (
              <li key={x.id} className="flex flex-wrap items-center gap-2 py-2">
                <span className="min-w-0 flex-1"><b>{x.banco_elegibles?.nombre ?? "—"}</b> · {x.vacantes?.titulo} <span className="text-muted-foreground">({x.empresas?.nombre}) · {new Date(x.created_at).toLocaleDateString("es-DO")}</span></span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${x.estado === "aceptada" ? "bg-success/12 text-success" : x.estado === "pendiente" ? "bg-[#1d6ff2]/10 text-[#1557c4]" : "bg-muted text-muted-foreground"}`}>{x.estado === "pendiente" ? (x.avisada_at ? "Avisada" : "Pendiente") : x.estado === "aceptada" ? "Dijo que sí" : x.estado === "rechazada" ? "Dijo que no" : "Vencida"}</span>
                {x.estado === "pendiente" && x.banco_elegibles?.whatsapp && (
                  <a href={`https://wa.me/${x.banco_elegibles.whatsapp}?text=${encodeURIComponent(avisoOportunidad(x))}`} target="_blank" rel="noreferrer"
                    onClick={() => { void supabase.from("banco_solicitudes" as never).update({ avisada_at: new Date().toISOString() } as never).eq("id", x.id); setSols((l) => l.map((y) => (y.id === x.id ? { ...y, avisada_at: new Date().toISOString() } : y))); }}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#25D366] px-2.5 text-xs font-bold text-white"><MessageCircle className="size-3.5" /> Avisarle</a>
                )}
                {x.estado === "pendiente" && !x.banco_elegibles?.whatsapp && x.banco_elegibles?.correo && (
                  <button type="button" onClick={() => copiar(avisoOportunidad(x), "Mensaje copiado. Envíalo a " + x.banco_elegibles?.correo)} className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-xs font-semibold"><Copy className="size-3.5" /> Copiar aviso</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>

      <div className="grid gap-4 md:grid-cols-2">
        <Tarjeta titulo="Por área (activos)">{porArea.length ? <ul className="space-y-1 text-sm">{porArea.map(([a, n]) => <li key={a} className="flex justify-between"><span>{a}</span><b>{n}</b></li>)}</ul> : <p className="text-sm text-muted-foreground">Todavía nadie.</p>}</Tarjeta>
        <Tarjeta titulo="De dónde llegan" ayuda="Usa ?o=instagram, ?o=whatsapp, ?o=linkedin en el enlace para saber qué canal funciona.">{porOrigen.length ? <ul className="space-y-1 text-sm">{porOrigen.map(([a, n]) => <li key={a} className="flex justify-between"><span>{a}</span><b>{n}</b></li>)}</ul> : <p className="text-sm text-muted-foreground">Todavía nadie.</p>}</Tarjeta>
      </div>

      <Tarjeta titulo="Buscar perfiles" ayuda="Para una empresa: copia el perfil sin contacto y envíaselo. Antes de darle el contacto, pregúntale a la persona por WhatsApp si le interesa (el botón ya trae el mensaje).">
        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto]">
          <label className="relative"><Search className="absolute left-3 top-1/2 mt-0.5 size-4 -translate-y-1/2 text-muted-foreground" /><input className={`${campo} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Puesto, habilidad, nombre…" /></label>
          <select className={campo} value={area} onChange={(e) => setArea(e.target.value)}><option value="">Todas las áreas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select>
          <select className={campo} value={prov} onChange={(e) => setProv(e.target.value)}><option value="">Todas las provincias</option>{provincias.map((p) => <option key={p}>{p}</option>)}</select>
          <select className={campo} value={estado} onChange={(e) => setEstado(e.target.value)}><option value="activo">Activos</option><option value="oculto">En pausa</option><option value="colocado">Consiguieron empleo</option><option value="">Todos</option></select>
          <button type="button" onClick={() => void cargar()} className="mt-1 inline-flex items-center justify-center rounded-xl border border-border px-3 hover:border-primary" aria-label="Recargar"><RefreshCw className="size-4" /></button>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">{filas ? `${lista.length} perfiles` : ""}</p>
        {!filas ? <Loader2 className="mx-auto mt-4 size-6 animate-spin text-primary" /> : (
          <ul className="mt-2 divide-y divide-border">
            {lista.slice(0, 200).map((f) => (
              <li key={f.id} className="py-3">
                <button type="button" onClick={() => setAbierta(abierta === f.id ? "" : f.id)} className="w-full text-left">
                  <p className="font-bold">{f.nombre} <span className="font-normal text-muted-foreground">· {f.puesto}</span></p>
                  <p className="text-xs text-muted-foreground">{f.area} · {f.provincia}{f.experiencia ? ` · ${exp(f.experiencia)}` : ""} · {new Date(f.created_at).toLocaleDateString("es-DO")}{f.user_id ? " · con cuenta" : ""}</p>
                </button>
                {abierta === f.id && (
                  <div className="mt-2 space-y-2 rounded-xl bg-secondary/50 p-3 text-sm">
                    <pre className="whitespace-pre-wrap font-sans text-sm">{perfilAnonimo(f)}</pre>
                    <p className="text-xs text-muted-foreground">Contacto (solo para ti): {f.whatsapp ?? "—"} · {f.correo ?? "—"}{f.linkedin ? ` · ${f.linkedin}` : ""}</p>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => copiar(perfilAnonimo(f), "Perfil sin contacto copiado.")} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-semibold hover:border-primary"><Copy className="size-3.5" /> Copiar perfil para la empresa</button>
                      {f.whatsapp && <a href={`https://wa.me/${f.whatsapp}?text=${encodeURIComponent(preguntaSi(f))}`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#25D366] px-3 text-xs font-bold text-white"><MessageCircle className="size-3.5" /> Preguntarle si le interesa</a>}
                      {f.estado !== "colocado" && <button type="button" onClick={() => void cambiarEstado(f, "colocado")} className="inline-flex h-9 items-center rounded-lg border border-border bg-background px-3 text-xs font-semibold hover:border-success">Consiguió empleo</button>}
                      {f.estado === "colocado" && <button type="button" onClick={() => void cambiarEstado(f, "activo")} className="inline-flex h-9 items-center rounded-lg border border-border bg-background px-3 text-xs font-semibold hover:border-primary">Volver a activo</button>}
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}
