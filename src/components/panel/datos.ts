import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { avisarDescarte } from "@/components/panel/AvisoDescarte";
import type { AccionVacante, PanelApi } from "@/components/panel/contexto";
import { supabase } from "@/integrations/supabase/client";
import { enVivo } from "@/integrations/supabase/extras";
import { diasRestantes } from "@/lib/claridad";
import { guardarCierre, type CierreResultado } from "@/lib/contrataciones";
import { todasLasFilas } from "@/lib/paginar";
import { CAMPOS_CANDIDATO, CAMPOS_EMPRESA, etapaDe, primerNombre, type Candidato, type EmpresaPerfil, type Evento } from "@/lib/panel";
import { leerRespuestas } from "@/lib/preguntas";
import type { MotivoRespuesta, Respuestas, ResultadoRespuesta, TipoRespuesta } from "@/lib/respuestas";
import { activarPush, estadoPush, refrescarPush, type EstadoPush } from "@/lib/push";
import { rowToVacante, SELECT, type Vacante, type VacanteRow } from "@/lib/vacantes";
import { cargarVistas, type Vistas } from "@/lib/vistas";

/**
 * Los datos del panel de empresas y todo lo que se puede hacer con ellos (22 dic 2026).
 *
 * Velocidad: lo normal es que entre la persona dueña de la cuenta, así que su empresa, sus vacantes y sus candidatos se
 * piden de una vez, sin hacer fila. Los candidatos llegan en una sola consulta (antes se pedían por grupos de 150 vacantes)
 * y las cuentas con cientos de vacantes cargan 200 y piden más cuando hace falta.
 * Al volver al panel se ve al instante lo último que se cargó, y se actualiza por detrás.
 */

type Solicitud = PanelApi["solicitudes"][number];
type Datos = { yo: PanelApi["yo"]; uid: string; empresa: EmpresaPerfil; vacantes: Vacante[]; total: number; candidatos: Candidato[]; solicitudes: Solicitud[]; vistas: Record<string, Vistas>; respuestas: Respuestas };

export type EstadoPanel = "cargando" | "sin-sesion" | "es-candidato" | "crear" | "error" | "listo";

const PAGINA = 200;
const CADA_MS = 90_000;
/** Lo último que se vio, solo en este navegador y solo mientras no se cierre la pestaña. */
let memoria: Datos | null = null;
// Al salir de la cuenta (desde cualquier página) se olvida.
if (typeof window !== "undefined") supabase.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_OUT") memoria = null; });

const aCandidato = (r: Record<string, unknown>): Candidato => {
  const { vacantes: _, ...c } = r;
  return { ...(c as unknown as Candidato), historial: Array.isArray(r["historial"]) ? (r["historial"] as Evento[]) : [], respuestas: leerRespuestas(r["respuestas"]) };
};
const recientes = (a: Vacante, b: Vacante) => b.creado.localeCompare(a.creado);

async function traerCandidatos(dueno: string): Promise<Candidato[]> {
  const filas = await todasLasFilas<Record<string, unknown>>((a, b) =>
    supabase.from("aplicaciones").select(`${CAMPOS_CANDIDATO},vacantes!inner(owner_id)` as "*").eq("vacantes.owner_id" as "id", dueno)
      .order("created_at", { ascending: false }).order("id").range(a, b) as unknown as PromiseLike<{ data: Record<string, unknown>[] | null; error: unknown }>);
  return filas.map(aCandidato);
}

/** Qué sabe cada candidato: si tiene por dónde enterarse y qué se le ha enviado. Si falla no se inventa nada: queda lo que había. */
async function traerRespuestas(): Promise<Respuestas | null> {
  const { data, error } = await supabase.rpc("respuestas_panel" as never);
  return error || !data ? null : (data as unknown as Respuestas);
}

async function traerVacantes(dueno: string, desde = 0) {
  const { data, count, error } = await supabase.from("vacantes").select(SELECT, { count: "exact" }).eq("owner_id", dueno)
    .order("created_at", { ascending: false }).order("id").range(desde, desde + PAGINA - 1);
  if (error) throw error;
  const filas = (data as unknown as VacanteRow[]).map(rowToVacante);
  return { filas, total: Math.max(count ?? 0, filas.length + desde) };
}

/** Vacantes de las que hay candidatos pero que quedaron fuera de la primera página (cuentas muy grandes). */
async function completarVacantes(filas: Vacante[], candidatos: Candidato[]): Promise<Vacante[]> {
  const hay = new Set(filas.map((v) => v.id));
  const faltan = [...new Set(candidatos.map((c) => c.vacante_id))].filter((id) => !hay.has(id));
  const grupos = Array.from({ length: Math.ceil(faltan.length / 100) }, (_, i) => faltan.slice(i * 100, i * 100 + 100));
  const extra = await Promise.all(grupos.map(async (ids) => ((await supabase.from("vacantes").select(SELECT).in("id", ids)).data ?? []) as unknown as VacanteRow[]));
  return [...filas, ...extra.flat().map(rowToVacante)].sort(recientes);
}

async function traerTodo(dueno: string) {
  const [e, v, candidatos, s] = await Promise.all([
    supabase.from("empresas").select(CAMPOS_EMPRESA).eq("owner_id", dueno).limit(1).maybeSingle(),
    traerVacantes(dueno),
    traerCandidatos(dueno),
    supabase.from("solicitudes_empresa").select("tipo,vacante_id,estado,detalle").eq("owner_id", dueno).order("created_at", { ascending: false }).limit(100),
  ]);
  if (e.error) throw e.error;
  const fila = e.data as unknown as (EmpresaPerfil & { plantillas: unknown }) | null;
  return {
    empresa: fila ? { ...fila, plantillas: (fila.plantillas ?? {}) as EmpresaPerfil["plantillas"] } : null,
    vacantes: await completarVacantes(v.filas, candidatos),
    total: v.total,
    candidatos,
    solicitudes: (s.data ?? []) as unknown as Solicitud[],
  };
}

/** El error dice de quién es el problema: antes todo se culpaba al internet y nadie avisaba que el panel estaba roto. */
const avisarError = (error: { code?: string; message?: string } | null, que = "guardar el cambio") => {
  if (error?.code === "42501") toast.error(`No pudimos ${que}. No es tu internet: es un problema de Enlace.`, { description: "Escríbenos a info@enlacelaboralrd.com y lo resolvemos.", duration: 10_000 });
  else toast.error(`No se pudo ${que}. Revisa tu internet e intenta otra vez.`);
};

export function useDatosPanel({ demo, alLlegar }: { demo: boolean; alLlegar: (nuevos: Candidato[]) => void }) {
  const qc = useQueryClient();
  const guardada = demo ? null : memoria;
  const [estado, setEstado] = useState<EstadoPanel>(guardada ? "listo" : "cargando");
  const [datos, setDatos] = useState<Datos | null>(guardada);
  const [idSesion, setIdSesion] = useState("");
  const [avisos, setAvisos] = useState<EstadoPush | null>(null);
  const actual = useRef<Datos | null>(datos);
  actual.current = datos;
  const llego = useRef(alLlegar);
  llego.current = alLlegar;
  const ultima = useRef(0);

  const poner = useCallback((f: (d: Datos) => Datos) => setDatos((d) => {
    if (!d) return d;
    const n = f(d);
    actual.current = n;
    if (!demo) memoria = n;
    return n;
  }), [demo]);

  /* ───── Carga ───── */

  const cargar = useCallback(async () => {
    try {
      let id: string, correo: string, tipo: string | undefined;
      if (demo) {
        ({ id, correo } = (await import("@/lib/panel-demo")).SESION_DEMO);
        tipo = "empresa";
      } else {
        const { data } = await supabase.auth.getSession();
        if (!data.session) { memoria = null; setEstado("sin-sesion"); return; }
        id = data.session.user.id;
        correo = data.session.user.email ?? "";
        tipo = (data.session.user.user_metadata as { tipo?: string } | undefined)?.tipo;
        // En esta computadora entró otra cuenta: lo de la anterior no se enseña ni un segundo.
        if (memoria && memoria.yo.id !== id) { memoria = null; setDatos(null); setEstado("cargando"); }
      }
      setIdSesion(id);
      const [{ data: d1 }, propio] = await Promise.all([supabase.rpc("mi_dueno"), traerTodo(id)]);
      let dueno = d1 as string | null;
      if (!dueno) {
        // Quizás la invitaron a un equipo con su correo: al aceptar, el panel trabaja con los datos del dueño.
        await supabase.rpc("equipo_aceptar");
        dueno = ((await supabase.rpc("mi_dueno")).data as string | null) ?? id;
      }
      const t = dueno === id ? propio : await traerTodo(dueno);
      if (!t.empresa) {
        // Candidatos con cuenta (guardaron su CV) no tienen panel: van a su búsqueda.
        // Quien se registró como empresa o equipo se queda y termina sus datos (aunque tenga ficha de candidato).
        if (tipo !== "empresa" && tipo !== "equipo") {
          const { count } = await supabase.from("candidatos").select("user_id", { count: "exact", head: true }).eq("user_id", id);
          if (count) { setEstado("es-candidato"); return; }
        }
        setEstado("crear");
        return;
      }
      const d: Datos = { yo: { id, correo, dueno: dueno === id }, uid: dueno, ...t, empresa: t.empresa, vistas: actual.current?.vistas ?? {}, respuestas: actual.current?.respuestas ?? {} };
      if (!demo) memoria = d;
      actual.current = d;
      ultima.current = Date.now();
      setDatos(d);
      setEstado("listo");
      // Las vistas no detienen nada: llegan un momento después.
      void cargarVistas().then((vistas) => poner((x) => ({ ...x, vistas })));
      void traerRespuestas().then((respuestas) => { if (respuestas) poner((x) => ({ ...x, respuestas })); });
    } catch {
      // Sin conexión: si ya había algo en pantalla se queda; si no, se ofrece reintentar (nunca «publica tu primera vacante»).
      setEstado((e) => (e === "listo" ? e : "error"));
    }
  }, [demo, poner]);

  useEffect(() => {
    let vivo = true;
    let apagar: (() => void) | undefined;
    void (async () => {
      // Demo: primero se cierra el paso a la base de datos y después se pide todo.
      // Lo que otras páginas dejaron guardado de una empresa no se mezcla con la otra, ni al entrar ni al salir.
      const olvidar = () => qc.removeQueries({ predicate: (q) => q.queryKey[0] !== "vacantes" });
      if (demo) { const d = await import("@/lib/panel-demo"); if (!vivo) return; olvidar(); const fin = d.encenderDemo(); apagar = () => { fin(); olvidar(); }; }
      await cargar();
    })();
    void estadoPush().then((e) => {
      if (!vivo) return;
      setAvisos(e);
      // Si este dispositivo ya recibía avisos (por ejemplo, de cuando aplicaba a empleos), se unen a la cuenta de la empresa.
      if (e === "activo" && !demo) void refrescarPush().catch(() => undefined);
    });
    return () => { vivo = false; apagar?.(); };
  }, [cargar, demo, qc]);

  const refrescar = useCallback(async () => {
    const d = actual.current;
    if (!d || document.visibilityState !== "visible" || Date.now() - ultima.current < 20_000) return;
    ultima.current = Date.now();
    try {
      const [candidatos, respuestas] = await Promise.all([traerCandidatos(d.uid), traerRespuestas()]);
      const antes = new Set((actual.current?.candidatos ?? []).map((c) => c.id));
      const vacantes = await completarVacantes(actual.current?.vacantes ?? [], candidatos);
      poner((x) => ({ ...x, candidatos, vacantes, respuestas: respuestas ?? x.respuestas }));
      const nuevos = candidatos.filter((c) => !antes.has(c.id));
      if (nuevos.length) llego.current(nuevos);
    } catch { /* sin conexión: se intenta en la próxima vuelta */ }
  }, [poner]);

  // Llegan solos: en vivo cuando se puede, y una revisión cada minuto y medio por si acaso.
  const uid = datos?.uid;
  useEffect(() => {
    if (!uid || demo) return;
    let quitar: (() => void) | undefined, fuera = false;
    // La librería de avisos en vivo se baja solo aquí; si no llega, queda la revisión de cada minuto y medio.
    void enVivo().then((rt) => {
      if (fuera) return;
      const canal = rt.channel(`panel-${uid}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "aplicaciones" }, (pl) => {
      const c = aCandidato(pl.new as Record<string, unknown>);
      const d = actual.current;
      if (!d || !d.vacantes.some((v) => v.id === c.vacante_id) || d.candidatos.some((x) => x.id === c.id)) return;
      poner((x) => ({ ...x, candidatos: [c, ...x.candidatos] }));
      llego.current([c]);
      }).subscribe();
      quitar = () => void rt.removeChannel(canal);
    }).catch(() => {});
    const t = window.setInterval(() => void refrescar(), CADA_MS);
    const volver = () => void refrescar();
    document.addEventListener("visibilitychange", volver);
    return () => { fuera = true; quitar?.(); window.clearInterval(t); document.removeEventListener("visibilitychange", volver); };
  }, [uid, demo, poner, refrescar]);

  const recargar = useCallback(async () => {
    const d = actual.current;
    if (!d) return;
    try {
      const t = await traerTodo(d.uid);
      if (!t.empresa) return;
      const ids = new Set(t.vacantes.map((v) => v.id));
      poner((x) => ({ ...x, ...t, empresa: t.empresa!, vacantes: x.vacantes.length > PAGINA ? [...t.vacantes, ...x.vacantes.filter((v) => !ids.has(v.id))].sort(recientes) : t.vacantes }));
    } catch { toast.error("No se pudo actualizar. Revisa tu internet."); }
  }, [poner]);

  const cargarMas = useCallback(async () => {
    const d = actual.current;
    if (!d) return;
    try {
      const { filas, total } = await traerVacantes(d.uid, d.vacantes.length);
      poner((x) => { const ids = new Set(x.vacantes.map((v) => v.id)); return { ...x, total, vacantes: [...x.vacantes, ...filas.filter((v) => !ids.has(v.id))].sort(recientes) }; });
    } catch { toast.error("No se pudieron cargar más vacantes. Revisa tu internet."); }
  }, [poner]);

  /* ───── Candidatos ───── */

  const colas = useRef(new Map<string, Promise<unknown>>());
  const actualizar = useCallback<PanelApi["actualizar"]>(async (c, cambios, evento) => {
    const d = actual.current;
    const antes = d?.candidatos.find((x) => x.id === c.id) ?? c;
    const completo: Partial<Candidato> = { ...cambios };
    if (evento) completo.historial = [...(cambios.historial ?? antes.historial), { t: new Date().toISOString(), ...evento, ...(d?.yo.dueno === false ? { por: d.yo.correo.split("@")[0] } : {}) }].slice(-200);
    // Dos cambios seguidos a la misma persona (una nota y una decisión) se guardan en orden: el último no borra al anterior.
    const cambiar = (n: Candidato) => poner((x) => ({ ...x, candidatos: x.candidatos.map((y) => (y.id === c.id ? n : y)) }));
    cambiar({ ...antes, ...completo });
    const turno = (colas.current.get(c.id) ?? Promise.resolve()).then(() => supabase.from("aplicaciones").update(completo as never).eq("id", c.id));
    colas.current.set(c.id, turno.catch(() => undefined));
    const { error } = await turno;
    if (error) { cambiar(antes); avisarError(error); return false; }
    // La base cancela sola lo que estaba por salir si la decisión o la cita cambian: aquí se refleja igual.
    if ("etapa" in cambios || "entrevista_at" in cambios) poner((x) => {
      const r = x.respuestas[c.id];
      if (!r?.avisos) return x;
      const etapa = cambios.etapa ?? antes.etapa, otraCita = "entrevista_at" in cambios && cambios.entrevista_at !== antes.entrevista_at;
      const avisos = Object.fromEntries(Object.entries(r.avisos).filter(([t, a]) => !(t !== etapa && a.estado === "programada") && !(t === "entrevista" && otraCita)));
      return { ...x, respuestas: { ...x.respuestas, [c.id]: { ...r, avisos } } };
    });
    return true;
  }, [poner]);

  const anotarMotivo = useCallback((ids: string[], motivo: string) => {
    for (const id of ids) { const c = actual.current?.candidatos.find((x) => x.id === id); if (c?.etapa === "descartado") void actualizar(c, {}, { tipo: "motivo", texto: `Motivo: ${motivo.toLowerCase()}`, motivo }); }
  }, [actualizar]);

  const mover = useCallback(async (c: Candidato, etapa: Candidato["etapa"], o: { silencioso?: boolean; motivo?: string; escribir?: (c: Candidato) => void } = {}): Promise<boolean> => {
    const antes = actual.current?.candidatos.find((x) => x.id === c.id) ?? c;
    if (antes.etapa === etapa) return true;
    const e = etapaDe(etapa);
    const ok = await actualizar(antes, { etapa, etapa_at: new Date().toISOString() }, { tipo: "etapa", texto: `Pasó a «${e.label}»${o.motivo ? `: ${o.motivo.toLowerCase()}` : ""}`, ...(o.motivo ? { motivo: o.motivo } : {}) });
    if (!ok || o.silencioso) return ok;
    const nombre = primerNombre(antes.nombre);
    const deshacer = () => void actualizar(antes, { etapa: antes.etapa, etapa_at: antes.etapa_at, historial: antes.historial });
    // Mover a alguien de paso no le envía nada (22 dic 2026): el aviso lo dice, deja apuntar por qué y se puede deshacer.
    if (etapa === "descartado") {
      avisarDescarte({ titulo: `Descartaste a ${nombre}`, detalle: "No le enviamos nada.", motivo: o.motivo, deshacer, anotar: (motivo) => anotarMotivo([c.id], motivo) });
      return true;
    }
    // En celular el aviso lleva un solo botón, para no tapar a la persona que sigue.
    const puedeEscribir = o.escribir && etapa !== "nuevo" && window.innerWidth >= 1024;
    toast.success(etapa === "nuevo" ? `${nombre} volvió a «Por revisar»` : `${nombre} está en «${e.label}»`, {
      duration: 7000,
      ...(puedeEscribir
        ? { action: { label: "Escribirle", onClick: () => o.escribir!({ ...antes, etapa }) }, cancel: { label: "Deshacer", onClick: deshacer } }
        : { action: { label: "Deshacer", onClick: deshacer } }),
    });
    return true;
  }, [actualizar, anotarMotivo]);

  const moverVarios = useCallback<PanelApi["moverVarios"]>(async (cs, etapa, motivo, silencioso) => {
    const antes = cs.map((c) => actual.current?.candidatos.find((x) => x.id === c.id) ?? c).filter((c) => c.etapa !== etapa);
    const bien: Candidato[] = [];
    // De diez en diez: cien personas no son cien pedidos a la vez.
    for (let i = 0; i < antes.length; i += 10) {
      const ok = await Promise.all(antes.slice(i, i + 10).map(async (c) => ((await mover(c, etapa, { silencioso: true, motivo })) ? c : null)));
      bien.push(...ok.filter((c): c is Candidato => !!c));
      if (ok.every((x) => !x)) break; // no se está pudiendo guardar: no se insiste con el resto
    }
    if (!bien.length || silencioso) return bien.length;
    const deshacer = () => { for (const c of bien) void actualizar(c, { etapa: c.etapa, etapa_at: c.etapa_at, historial: c.historial }); };
    if (etapa === "descartado") {
      const n = bien.length;
      avisarDescarte({ titulo: `Descartaste a ${n === 1 ? "1 persona" : `${n} personas`}`, detalle: `No ${n === 1 ? "le" : "les"} enviamos nada.`, motivo, deshacer, anotar: (m) => anotarMotivo(bien.map((c) => c.id), m) });
    } else toast.success(`${bien.length === 1 ? "1 persona pasó" : `${bien.length} personas pasaron`} a «${etapaDe(etapa).label}»`, { duration: 9000, action: { label: "Deshacer", onClick: deshacer } });
    return bien.length;
  }, [mover, actualizar, anotarMotivo]);

  /* ───── Responderles ───── */

  /** Suma el hecho al historial que se ve en pantalla (en la base ya quedó) y pone al día qué sabe cada persona. */
  const anotarRespuesta = useCallback((ids: string[], evento: Evento | undefined, avisos: (id: string, r: Respuestas[string] | undefined) => Respuestas[string]) => {
    const van = new Set(ids);
    poner((x) => ({
      ...x,
      candidatos: evento ? x.candidatos.map((c) => (van.has(c.id) ? { ...c, historial: [...c.historial, evento] } : c)) : x.candidatos,
      respuestas: { ...x.respuestas, ...Object.fromEntries(ids.map((id) => [id, avisos(id, x.respuestas[id])])) },
    }));
  }, [poner]);

  /** Con `probar` solo dice a quién le llegaría y a qué hora. Sin él, queda confirmado y sale a esa hora. */
  const enviarRespuestas = useCallback<PanelApi["enviarRespuestas"]>(async (ids: string[], tipo: TipoRespuesta, motivo?: MotivoRespuesta, probar = false) => {
    // Primero termina de guardarse lo que esté en camino (acaba de descartar o de poner la cita).
    await Promise.all(ids.map((id) => colas.current.get(id)));
    const { data, error } = await supabase.rpc("responder_candidatos" as never, { p_ids: ids, p_tipo: tipo, p_motivo: motivo ?? null, p_probar: probar } as never);
    if (error || !data) { if (!probar) avisarError(error, "programar la respuesta"); return null; }
    const r = data as unknown as ResultadoRespuesta & { evento?: Evento };
    if (!probar) {
      const cuando = new Map(r.programadas.map((x) => [x.id, x.cuando]));
      anotarRespuesta([...cuando.keys()], r.evento, (id, antes) => ({ ...antes, avisos: { ...antes?.avisos, [tipo]: { estado: "programada", cuando: cuando.get(id)! } } }));
    }
    return r;
  }, [anotarRespuesta]);

  const cancelarRespuestas = useCallback<PanelApi["cancelarRespuestas"]>(async (ids) => {
    const { data, error } = await supabase.rpc("cancelar_respuestas" as never, { p_ids: ids } as never);
    if (error || !data) { avisarError(error, "cancelar el envío"); return false; }
    const { canceladas, evento } = data as unknown as { canceladas: string[]; evento?: Evento };
    anotarRespuesta(canceladas, evento, (_, antes) => ({ ...antes, avisos: Object.fromEntries(Object.entries(antes?.avisos ?? {}).filter(([, a]) => a.estado !== "programada")) }));
    if (canceladas.length) toast.success(canceladas.length === 1 ? "Cancelado. No le enviamos nada." : `Cancelado. No les enviamos nada a las ${canceladas.length}.`);
    else { toast.error("Ya no se pudo cancelar: está saliendo."); void traerRespuestas().then((respuestas) => { if (respuestas) poner((x) => ({ ...x, respuestas })); }); }
    return canceladas.length > 0;
  }, [anotarRespuesta, poner]);

  /* ───── Vacantes ───── */

  const accionVacante = useCallback(async (v: Vacante, a: AccionVacante, cierre?: { resultado: CierreResultado; cuantos: number }) => {
    const vencida = diasRestantes(v) <= 0;
    const cambios = a === "pausar" ? { estado: "pausada" } : a === "cerrar" ? { estado: "cerrada" } : a === "renovar" || vencida ? { estado: "publicada", created_at: new Date().toISOString() } : { estado: "publicada" };
    const { data, error } = await supabase.from("vacantes").update(cambios).eq("id", v.id).select(SELECT).single();
    if (error || !data) return void avisarError(error, "cambiar la vacante");
    const n = rowToVacante(data as unknown as VacanteRow);
    if (a === "cerrar" && cierre) await guardarCierre(v.id, cierre.resultado, cierre.cuantos);
    poner((x) => ({ ...x, vacantes: x.vacantes.map((y) => (y.id === v.id ? n : y)).sort(recientes) }));
    if (n.estado === "rechazada") return void toast.error("No se pudo publicar: no cumple las reglas de Enlace Laboral.", { description: "Si crees que es un error, escríbenos a info@enlacelaboralrd.com.", duration: 10_000 });
    toast.success(n.estado === "revision" ? "Enviada a revisión. Sale publicada cuando la aprobemos."
      : a === "pausar" ? "Pausada. Ya no se ve en la página."
      : a === "cerrar" ? (cierre?.resultado === "no_cubierta" ? "Cerrada. Cuando quieras, vuelve a publicarla." : "Cerrada. ¡Felicidades por la contratación!")
      : a === "renovar" ? "Renovada. Se ve 30 días más." : "Publicada otra vez.");
    await qc.invalidateQueries({ queryKey: ["vacantes"] });
  }, [poner, qc]);

  const pedir = useCallback<PanelApi["pedir"]>(async (tipo, vacanteId, detalle) => {
    const d = actual.current;
    if (!d) return false;
    const { error } = await supabase.from("solicitudes_empresa").insert({ empresa_id: d.empresa.id, owner_id: d.uid, tipo, vacante_id: vacanteId ?? null, detalle: detalle?.trim().slice(0, 500) || null });
    if (error) { avisarError(error, "enviar la solicitud"); return false; }
    poner((x) => ({ ...x, solicitudes: [{ tipo, vacante_id: vacanteId ?? null, estado: "nueva" }, ...x.solicitudes] }));
    toast.success({ destacar: "Pedido recibido. Te escribimos hoy para activarlo. Pagas solo cuando esté activo.", prueba: "¡Listo! Activamos tu prueba de 14 días y te avisamos. No pagas nada.", asistido: "Recibido. Te escribimos para conocer el puesto. Pagas solo si contratas.", plan_empresa: "Solicitud recibida. Te escribimos para activar tu plan." }[tipo]);
    return true;
  }, [poner]);

  /* ───── Avisos ───── */

  const pedirAvisos = useCallback(async () => {
    if (demo) return void toast("En tu panel, este botón activa los avisos en tu celular o computadora.");
    const r = await activarPush();
    setAvisos(r === "error" ? "inactivo" : r);
    if (r === "activo") toast.success("Listo. Te avisamos en este dispositivo cuando alguien aplique.");
    else if (r === "iphone_instalar") toast("En iPhone, primero pon Enlace en tu pantalla de inicio.", { description: "Toca el botón Compartir de Safari y luego «Agregar a inicio». Abre Enlace desde ahí y activa los avisos.", duration: 14_000 });
    else if (r === "bloqueado") toast.error("Tu navegador tiene bloqueados los avisos de Enlace.", { description: "Toca el candado que está al lado de la dirección, permite las notificaciones y vuelve a intentar.", duration: 12_000 });
    else if (r === "no_soporta") toast.error("Este navegador no permite avisos. Prueba con Chrome o Edge.");
    else if (r === "error") toast.error("No se pudieron activar. Intenta otra vez.");
  }, [demo]);

  const setEmpresa = useCallback((empresa: EmpresaPerfil) => poner((x) => ({ ...x, empresa })), [poner]);
  /** Cuenta sin datos de empresa: al guardarlos se carga el panel. */
  const alCrear = useCallback(() => { setEstado("cargando"); void cargar(); }, [cargar]);
  const salir = useCallback(async () => { memoria = null; if (!demo) await supabase.auth.signOut(); }, [demo]);

  return { estado, datos, idSesion, avisos, reintentar: () => { setEstado("cargando"); void cargar(); }, alCrear, salir, recargar, cargarMas, actualizar, mover, moverVarios, enviarRespuestas, cancelarRespuestas, accionVacante, pedir, pedirAvisos, setEmpresa };
}
