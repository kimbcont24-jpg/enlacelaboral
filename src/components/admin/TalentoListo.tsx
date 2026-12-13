import { BadgeCheck, Check, ChevronLeft, Copy, ExternalLink, Loader2, Mail, MessageCircle, RefreshCw, Send, Sparkles, UserPlus, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import {
  HORAS_PROMESA, TALENTO_LISTO_ACTIVO, diasDesde, enlaceOportunidad, enlaceSigues, enlaceTerna, experienciaTexto, vigente, waLink,
} from "@/lib/talento-listo";
import { agentePorId, firma, redactarEncaje } from "@/lib/agentes";
import { Kpi, Tarjeta, campo, haceDesde } from "./comun";

/**
 * Talento Listo en el admin (12 dic 2026). Todo lo que Kim necesita para armar una terna en ~10 minutos:
 * sugeridos ordenados por ajuste, mensajes de WhatsApp ya escritos, respuestas que llegan solas y envío a la empresa.
 * Abajo, «¿Sigues buscando?» para mantener el banco vivo. Sin correos: solo enlaces de WhatsApp (gratis).
 */

export type Terna = {
  id: string; created_at: string; token: string; empresa: string; rnc: string | null; contacto_nombre: string; contacto_correo: string | null;
  contacto_whatsapp: string | null; puesto: string; area: string; provincia: string; nivel: string | null; salario: string | null;
  modalidad: string | null; horario: string | null; requisitos: string | null; cantidad: number; tipo: string; confidencial: boolean;
  gratis: boolean; verificada: boolean; estado: "nueva" | "armando" | "enviada" | "cerrada" | "descartada"; enviada_at: string | null; nota_interna: string | null; reclutador: string | null;
  agente?: string | null; bitacora?: { at: string; texto: string; quien?: string; publico?: boolean }[]; seguimientos?: Record<string, string>;
  calificacion?: number | null; comentario?: string | null; repite_de?: string | null;
  extras?: string[]; frecuencia?: string; total_cotizado?: number | null; empresa_id?: string | null;
  auto?: boolean; cobro?: "pendiente" | "facturado" | "pagado" | "cortesia"; cobro_monto?: number | null; cobro_at?: string | null; comprobante?: string | null;
};
export type Persona = {
  id: string; created_at: string; nombre: string; correo: string | null; whatsapp: string | null; provincia: string; area: string; puesto: string;
  nivel: string | null; experiencia: string | null; estudios: string | null; habilidades: string | null; disponibilidad: string | null;
  modalidad: string | null; movilidad: boolean | null; resumen: string | null; estado: string; ultimo_si: string; token: string; sigues_preguntado_at: string | null;
  origen?: string | null;
  salario_esperado?: string | null; turnos?: string[] | null; ingles?: string | null; licencia?: string | null; vehiculo?: boolean | null; otros_puestos?: string | null;
};
export type Invitacion = {
  id: string; terna_id: string; banco_id: string; token: string; estado: "pendiente" | "si" | "no" | "sin_respuesta"; invitado_at: string | null;
  respondio_at: string | null; en_terna: boolean; nota: string | null; puntaje: number | null; resultado: string | null;
  verificado: boolean; expectativa: string | null; disponible_desde: string | null;
  reemplazo_at?: string | null; reemplazo_motivo?: string | null; reemplaza_a?: string | null; auto?: boolean; recordado_at?: string | null;
};

export const ESTADO_TERNA: Record<Terna["estado"], [string, string]> = {
  nueva: ["Nueva", "bg-[#ffd84d] text-[#071A33]"], armando: ["Armando", "bg-[#1d6ff2] text-white"], enviada: ["Enviada", "bg-success text-white"],
  cerrada: ["Cerrada", "bg-muted text-muted-foreground"], descartada: ["Descartada", "bg-muted text-muted-foreground"],
};

const palabras = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9ñ]+/).filter((w) => w.length > 3);

/** Números en pesos dentro de un texto («RD$25,000 + incentivos», «20,000 a 30,000») → [mínimo, máximo]. */
export function rangoPesos(t: string | null | undefined): [number, number] | null {
  if (!t) return null;
  const n = [...t.replace(/\./g, "").matchAll(/(\d{1,3}(?:,\d{3})+|\d{4,6}|\d{2,3}\s*mil)/gi)]
    .map((m) => (/mil/i.test(m[0]) ? parseInt(m[0], 10) * 1000 : parseInt(m[0].replace(/,/g, ""), 10))).filter((x) => x >= 5000 && x <= 900000);
  if (!n.length) return /hasta/i.test(t) ? null : null;
  if (/hasta/i.test(t)) return [0, Math.max(...n)];
  if (/m[aá]s de/i.test(t)) return [Math.min(...n), 9e9];
  return [Math.min(...n), Math.max(...n)];
}
const pide = (t: Terna, re: RegExp) => re.test(`${t.puesto} ${t.requisitos ?? ""} ${t.horario ?? ""}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""));

/**
 * Ajuste 0–100 entre una persona del banco y el pedido, como lo haría un reclutador, y siempre explicable:
 * área, lugar, puesto (y otros puestos que acepta), salario esperado frente al ofrecido, horarios, inglés, licencia,
 * nivel, vigencia y disponibilidad. Lo que no cuadra también se dice (con «⚠»), para no presentar a quien no conviene.
 */
export function ajuste(p: Persona, t: Terna): { puntos: number; razones: string[] } {
  let s = 0; const r: string[] = [];
  if (p.area === t.area) { s += 25; r.push("misma área"); }
  if (p.provincia === t.provincia) { s += 18; r.push("vive en la provincia"); } else if (p.movilidad) { s += 8; r.push("puede moverse"); } else { s -= 5; r.push("⚠ vive en otra provincia"); }
  const pt = new Set(palabras(`${t.puesto} ${t.requisitos ?? ""}`));
  const unicas = [...new Set(palabras(`${p.puesto} ${p.otros_puestos ?? ""} ${p.habilidades ?? ""} ${p.resumen ?? ""}`).filter((w) => pt.has(w)))];
  if (unicas.length) { s += Math.min(18, unicas.length * 6); r.push(`coincide: ${unicas.slice(0, 3).join(", ")}`); }
  // Salario: lo que aspira contra lo que ofrecen.
  const ofrece = rangoPesos(t.salario), aspira = rangoPesos(p.salario_esperado);
  if (ofrece && aspira) {
    if (aspira[0] <= ofrece[1]) { s += 10; r.push("el salario le conviene"); } else { s -= 12; r.push("⚠ aspira a más de lo que ofrecen"); }
  }
  // Horarios.
  const turnos = p.turnos ?? [];
  const necesita = [pide(t, /noche|nocturn|madrugada/) && "Nocturno", pide(t, /rotativ|turnos/) && "Rotativo", pide(t, /fin(es)? de semana|sabado|domingo/) && "Fines de semana", pide(t, /medio tiempo|part.?time/) && "Medio tiempo"].filter(Boolean) as string[];
  if (necesita.length && turnos.length) {
    const ok = necesita.filter((x) => turnos.includes(x));
    if (ok.length === necesita.length) { s += 8; r.push(`acepta ${ok.join(" y ").toLowerCase()}`); } else { s -= 8; r.push(`⚠ no marcó ${necesita.filter((x) => !turnos.includes(x)).join(" ni ").toLowerCase()}`); }
  }
  // Inglés.
  if (pide(t, /ingles|bilingue|english|call center/)) {
    if (p.ingles === "Avanzado o bilingüe" || p.ingles === "Intermedio") { s += 10; r.push(`inglés ${p.ingles.toLowerCase()}`); }
    else if (p.ingles === "No" || p.ingles === "Básico") { s -= 10; r.push("⚠ inglés insuficiente"); }
  }
  // Licencia.
  if (pide(t, /chofer|conductor|licencia|mensajer|motoris|repartidor|delivery/)) {
    if (p.licencia && p.licencia !== "No tengo") { s += 10; r.push(`licencia de ${p.licencia.toLowerCase()}${p.vehiculo ? " y vehículo" : ""}`); }
    else if (p.licencia === "No tengo") { s -= 15; r.push("⚠ sin licencia"); }
  }
  if (vigente(p.ultimo_si)) { s += 6; r.push("confirmó hace poco"); }
  if (p.disponibilidad === "Inmediata") { s += 5; r.push("disponible ya"); }
  if (t.nivel && p.nivel === t.nivel) { s += 5; r.push("mismo nivel"); }
  return { puntos: Math.max(0, Math.min(100, s)), razones: r };
}

export const msjInvitacion = (p: Persona, t: Terna, inv: Invitacion) => {
  const ag = agentePorId(t.agente);
  const n = p.nombre.split(" ")[0]!;
  const cuerpo = `Una empresa${t.confidencial ? "" : ` (${t.empresa})`} busca *${t.puesto}* en ${t.provincia}${t.salario ? `, salario ${t.salario}` : ""}.\n\n¿Te interesa? Mira los detalles y responde con un toque aquí:\n${enlaceOportunidad(inv.token)}\n\nSi no te interesa, no compartimos nada. Nunca te cobramos.`;
  return ag
    ? `${ag.saludo(n)} Te escribe ${ag.nombre}, ${ag.rol.toLowerCase()} virtual del equipo de reclutadores de Enlace Laboral, porque estás en nuestro Banco de Talento.\n\n${cuerpo}\n\n${firma(ag)}`
    : `Hola, ${n}. Te escribe el equipo de reclutadores de Enlace Laboral porque estás en nuestro Banco de Talento.\n\n${cuerpo}`;
};

export const msjEmpresa = (t: Terna, n: number) => {
  const ag = agentePorId(t.agente);
  return `Hola, ${t.contacto_nombre.split(" ")[0]}. Le escribe Enlace Laboral: sus candidatos de Talento Listo para *${t.puesto}* están listos. Son ${n} ${n === 1 ? "persona que ya dijo" : "personas que ya dijeron"} que sí a su oportunidad, confirmadas por nuestro equipo, con su contacto, expectativa salarial y el porqué encajan:\n\n${enlaceTerna(t.token)}\n\nLe recomendamos escribirles hoy. Si alguien ya no está disponible, nos avisa y lo reemplazamos sin costo (15 días).${t.reclutador ? `\n\n${t.reclutador} · Equipo de reclutadores de Enlace Laboral` : ""}${ag ? `${t.reclutador ? "" : "\n"}\nCon el apoyo de ${ag.nombre}, ${ag.rol.toLowerCase()} virtual.` : ""}`;
};

export const msjSigues = (p: Persona) =>
  `Hola, ${p.nombre.split(" ")[0]}. Te escribe Enlace Laboral. Estás en nuestro Banco de Talento como ${p.puesto}. ¿Sigues buscando empleo? Responde con un toque aquí y te seguimos tomando en cuenta:\n${enlaceSigues(p.token)}`;

export function TalentoListo({ onCambio }: { onCambio?: () => void }) {
  const [ternas, setTernas] = useState<Terna[] | null>(null);
  const [banco, setBanco] = useState<Persona[]>([]);
  const [invs, setInvs] = useState<Invitacion[]>([]);
  const [abierta, setAbierta] = useState<string>("");

  const cargar = useCallback(async () => {
    const [t, b, i] = await Promise.all([
      supabase.from("ternas" as never).select("*").order("created_at", { ascending: false }).limit(300),
      supabase.from("banco_elegibles" as never).select("id,created_at,nombre,correo,whatsapp,provincia,area,puesto,nivel,experiencia,estudios,habilidades,disponibilidad,modalidad,movilidad,resumen,estado,ultimo_si,token,sigues_preguntado_at,salario_esperado,turnos,ingles,licencia,vehiculo,otros_puestos,origen").limit(5000),
      supabase.from("terna_invitaciones" as never).select("*").order("created_at").limit(5000),
    ]);
    if (t.error) { toast.error("No se pudieron cargar las ternas."); setTernas([]); return; }
    setTernas((t.data ?? []) as unknown as Terna[]);
    setBanco((b.data ?? []) as unknown as Persona[]);
    setInvs((i.data ?? []) as unknown as Invitacion[]);
  }, []);
  useEffect(() => { void cargar(); const x = setInterval(() => void cargar(), 60_000); return () => clearInterval(x); }, [cargar]);

  const activos = banco.filter((p) => p.estado === "activo");
  const vivos = activos.filter((p) => vigente(p.ultimo_si)).length;
  const porConfirmar = activos.filter((p) => !vigente(p.ultimo_si) && (!p.sigues_preguntado_at || diasDesde(p.sigues_preguntado_at) > 7));
  const nuevas = ternas?.filter((t) => t.estado === "nueva").length ?? 0;
  const enCurso = ternas?.filter((t) => t.estado === "armando").length ?? 0;
  const contratados = invs.filter((i) => i.resultado === "contratado").length;
  const respondidas = invs.filter((i) => i.invitado_at && i.respondio_at).length;
  const invitadas = invs.filter((i) => i.invitado_at).length;
  const tasaSi = invitadas ? Math.round((invs.filter((i) => i.estado === "si").length / invitadas) * 100) : null;

  const terna = ternas?.find((t) => t.id === abierta);
  if (terna) return <DetalleTerna t={terna} banco={banco} invs={invs.filter((i) => i.terna_id === terna.id)} onVolver={() => setAbierta("")} onCambio={() => { void cargar(); onCambio?.(); }} />;

  return (
    <div className="space-y-5">
      {!TALENTO_LISTO_ACTIVO && (
        <p className="rounded-2xl border border-[#ffd84d] bg-[#fff8db] p-4 text-sm text-[#5c4300]"><b>Oculto al público hasta enero.</b> La página muestra «Muy pronto» y no aparece en el sitio ni en los correos. Tú puedes verla completa en <a href="/talento-listo?vista=1" target="_blank" rel="noreferrer" className="font-bold underline">/talento-listo?vista=1</a> y todo este panel funciona para ir preparando. Para lanzarlo se cambia <code>TALENTO_LISTO_ACTIVO</code> a <code>true</code> en <code>src/lib/talento-listo-flag.ts</code>.</p>
      )}
      <a href="/centro-talento" className="flex flex-wrap items-center gap-3 rounded-2xl bg-[#050f22] p-4 text-white hover:opacity-95">
        <span className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-[#a78bfa] to-[#6d28d9]"><Sparkles className="size-5" /></span>
        <span className="min-w-0 flex-1"><b className="block">Abrir el Centro de Talento Listo</b><span className="text-sm text-white/70">Tus agentes de reclutamiento, el tablero de pedidos, lo que toca hoy y el seguimiento de 15 días.</span></span>
        <ExternalLink className="size-4" />
      </a>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Kpi titulo="Banco vivo" valor={vivos} nota={`de ${activos.length} activos · confirmaron en 30 días`} tono={vivos ? "bien" : "ojo"} />
        <Kpi titulo="Por confirmar" valor={porConfirmar.length} nota="Preguntar «¿sigues buscando?»" tono={porConfirmar.length ? "ojo" : "normal"} />
        <Kpi titulo="Ternas nuevas" valor={nuevas} tono={nuevas ? "ojo" : "normal"} />
        <Kpi titulo="Armando" valor={enCurso} />
        <Kpi titulo="Dicen que sí" valor={tasaSi === null ? "—" : `${tasaSi} %`} nota={`${respondidas} de ${invitadas} respondieron`} />
        <Kpi titulo="Contrataciones" valor={contratados} tono={contratados ? "bien" : "normal"} nota="Meta enero: 3" />
      </div>

      <Tarjeta titulo="Pedidos de Talento Listo" ayuda={`Promesa: terna en ${HORAS_PROMESA} horas. Abre un pedido para ver los sugeridos del banco, invitar por WhatsApp y enviarla.`}>
        <div className="flex justify-end"><button type="button" onClick={() => void cargar()} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold hover:border-primary"><RefreshCw className="size-3.5" /> Recargar</button></div>
        {!ternas ? <Loader2 className="mx-auto mt-4 size-6 animate-spin text-primary" /> : !ternas.length ? (
          <p className="mt-2 text-sm text-muted-foreground">Todavía no hay pedidos. Comparte <a href="/talento-listo" target="_blank" rel="noreferrer" className="font-semibold text-primary">enlacelaboralrd.com/talento-listo</a> con las empresas que ya reciben aplicaciones de Enlace.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {ternas.map((t) => {
              const mias = invs.filter((i) => i.terna_id === t.id);
              const horas = Math.floor((Date.now() - new Date(t.created_at).getTime()) / 36e5);
              const tarde = (t.estado === "nueva" || t.estado === "armando") && horas >= HORAS_PROMESA - 12;
              return (
                <li key={t.id}>
                  <button type="button" onClick={() => setAbierta(t.id)} className="flex w-full flex-wrap items-center gap-3 py-3 text-left hover:bg-secondary/40">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${ESTADO_TERNA[t.estado][1]}`}>{ESTADO_TERNA[t.estado][0]}</span>
                    <span className="min-w-0 flex-1"><b>{t.puesto}</b> <span className="text-muted-foreground">· {t.empresa} · {t.provincia}</span></span>
                    <span className="text-xs text-muted-foreground">{mias.filter((i) => i.en_terna).length}/{t.cantidad} en lista · {mias.filter((i) => i.estado === "si").length} sí · {mias.filter((i) => i.invitado_at).length} invitados</span>
                    <span className={`text-xs font-semibold ${tarde ? "text-destructive" : "text-muted-foreground"}`}>{haceDesde(t.created_at)}{tarde ? " · ¡se acaba el plazo!" : ""}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Tarjeta>

      <Tarjeta titulo="¿Sigues buscando?" ayuda="Personas activas que no confirman hace más de 30 días. Un toque abre WhatsApp con el mensaje y su enlace. Así el banco que ofrecemos está vivo de verdad.">
        {!porConfirmar.length ? <p className="text-sm text-muted-foreground">Todo al día. Nadie por confirmar.</p> : (
          <ul className="divide-y divide-border">
            {porConfirmar.slice(0, 60).map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                <span className="min-w-0 flex-1"><b>{p.nombre}</b> <span className="text-muted-foreground">· {p.puesto} · confirmó {haceDesde(p.ultimo_si)}</span></span>
                {p.whatsapp ? (
                  <a href={waLink(p.whatsapp, msjSigues(p))} target="_blank" rel="noreferrer" onClick={() => void supabase.from("banco_elegibles" as never).update({ sigues_preguntado_at: new Date().toISOString() } as never).eq("id", p.id).then(() => setBanco((x) => x.map((y) => (y.id === p.id ? { ...y, sigues_preguntado_at: new Date().toISOString() } : y))))} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#25D366] px-3 text-xs font-bold text-white"><MessageCircle className="size-3.5" /> Preguntar</a>
                ) : p.correo ? (
                  <a href={`mailto:${p.correo}?subject=${encodeURIComponent("¿Sigues buscando empleo? · Enlace Laboral")}&body=${encodeURIComponent(msjSigues(p))}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold"><Mail className="size-3.5" /> Correo</a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  );
}

export function DetalleTerna({ t, banco, invs, onVolver, onCambio }: { t: Terna; banco: Persona[]; invs: Invitacion[]; onVolver: () => void; onCambio: () => void }) {
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [notas, setNotas] = useState<Record<string, string>>({});
  const [ocupado, setOcupado] = useState("");
  const [q, setQ] = useState("");
  const porId = useMemo(() => new Map(banco.map((p) => [p.id, p])), [banco]);
  const yaInvitados = new Set(invs.map((i) => i.banco_id));

  const sugeridos = useMemo(() => {
    const txt = q.trim().toLowerCase();
    return banco
      .filter((p) => p.estado === "activo" && !yaInvitados.has(p.id) && (!txt || `${p.nombre} ${p.puesto} ${p.habilidades ?? ""}`.toLowerCase().includes(txt)))
      .map((p) => ({ p, ...ajuste(p, t) }))
      .filter((x) => txt || x.puntos >= 25)
      .sort((a, b) => b.puntos - a.puntos)
      .slice(0, 40);
  }, [banco, t, q, invs]); // eslint-disable-line react-hooks/exhaustive-deps

  const actualizarTerna = async (cambios: Partial<Terna>) => {
    const { error } = await supabase.from("ternas" as never).update({ ...cambios, updated_at: new Date().toISOString() } as never).eq("id", t.id);
    if (error) { toast.error("No se pudo guardar."); return false; }
    onCambio(); return true;
  };

  /** Evento en la línea de tiempo del pedido. Público = lo ve la empresa en su enlace. */
  const evento = (texto: string, publico = true) => void supabase.rpc("terna_evento" as never, { p_id: t.id, p_texto: texto, p_publico: publico, p_quien: agentePorId(t.agente)?.nombre ?? "Equipo" } as never);
  // Reemplazos que pidió la empresa y que todavía no tienen a nadie nuevo.
  const pendientesReemplazo = invs.filter((i) => i.reemplazo_at && !invs.some((x) => x.reemplaza_a === i.id));

  const invitar = async () => {
    if (!sel.size) return void toast.error("Marca al menos una persona.");
    setOcupado("invitar");
    const filas = [...sel].map((id) => ({ terna_id: t.id, banco_id: id, puntaje: ajuste(porId.get(id)!, t).puntos }));
    const { error } = await supabase.from("terna_invitaciones" as never).insert(filas as never);
    setOcupado("");
    if (error) return void toast.error("No se pudieron crear las invitaciones.");
    if (t.estado === "nueva") await actualizarTerna({ estado: "armando" });
    evento(`Le presentamos tu oportunidad a ${filas.length} ${filas.length === 1 ? "persona" : "personas"} del Banco de Talento.`);
    setSel(new Set());
    toast.success("Listo. Ahora toca «Enviar por WhatsApp» en cada persona.");
    onCambio();
  };

  const marcarInv = async (inv: Invitacion, cambios: Partial<Invitacion>) => {
    const { error } = await supabase.from("terna_invitaciones" as never).update(cambios as never).eq("id", inv.id);
    if (error) return void toast.error("No se pudo guardar.");
    onCambio();
  };

  const enTerna = invs.filter((i) => i.estado === "si" && i.en_terna);
  const enviar = async () => {
    if (!enTerna.length) return void toast.error("Incluye en la terna al menos a una persona que dijo que sí.");
    if (!t.verificada && !window.confirm("La empresa todavía no está marcada como verificada. ¿Enviar de todos modos?")) return;
    setOcupado("enviar");
    const ok = await actualizarTerna({ estado: "enviada", enviada_at: new Date().toISOString() });
    if (ok) evento(`Te entregamos tu lista: ${enTerna.length} ${enTerna.length === 1 ? "persona confirmada" : "personas confirmadas"}. Empieza el acompañamiento de 15 días.`);
    setOcupado("");
    if (ok) toast.success("Terna enviada. Ahora avísale a la empresa con el botón de WhatsApp o correo.");
  };

  const fila = (k: string, v: string | null) => v ? <p><span className="text-muted-foreground">{k}:</span> {v}</p> : null;

  return (
    <div className="space-y-5">
      <button type="button" onClick={onVolver} className="inline-flex items-center gap-1 text-sm font-semibold text-primary"><ChevronLeft className="size-4" /> Todas las ternas</button>

      <Tarjeta>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${ESTADO_TERNA[t.estado][1]}`}>{ESTADO_TERNA[t.estado][0]}</span>
            {t.gratis && <span className="ml-2 rounded-full bg-[#ffd84d] px-2.5 py-0.5 text-[11px] font-extrabold text-[#071A33]">Primera · gratis</span>}
            <h2 className="mt-2 text-2xl font-extrabold">{t.puesto}</h2>
            <p className="text-sm text-muted-foreground">{t.empresa}{t.rnc ? ` · RNC ${t.rnc}` : ""} · {t.area} · {t.provincia} · {t.cantidad} personas · {t.tipo}{t.confidencial ? " · confidencial" : ""}</p>
          </div>
          <a href={enlaceTerna(t.token)} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold hover:border-primary"><ExternalLink className="size-3.5" /> Ver como la empresa</a>
        </div>
        <div className="mt-4 grid gap-4 text-sm md:grid-cols-2">
          <div className="space-y-1">{fila("Nivel", t.nivel)}{fila("Salario", t.salario)}{fila("Modalidad", t.modalidad)}{fila("Horario", t.horario)}{fila("Lo que no puede faltar", t.requisitos)}</div>
          <div className="space-y-1">
            <p><span className="text-muted-foreground">Contacto:</span> {t.contacto_nombre}</p>
            {t.contacto_whatsapp && <p><a href={`https://wa.me/${t.contacto_whatsapp}`} target="_blank" rel="noreferrer" className="font-semibold text-primary">WhatsApp {t.contacto_whatsapp}</a></p>}
            {t.contacto_correo && <p><a href={`mailto:${t.contacto_correo}`} className="font-semibold text-primary">{t.contacto_correo}</a></p>}
            <p className="text-muted-foreground">Pedido {haceDesde(t.created_at)}</p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
          <label className="text-sm"><span className="font-semibold">Reclutador asignado</span> <span className="text-muted-foreground">(lo ve la empresa)</span><input className={campo} defaultValue={t.reclutador ?? ""} placeholder="Ej.: Equipo Enlace · Kimberly" maxLength={80} onBlur={(e) => { const v = e.target.value.trim(); if (v !== (t.reclutador ?? "")) { void actualizarTerna({ reclutador: v || null }); if (v) evento(`${v} es tu reclutador asignado.`); } }} /></label>
          <label className="text-sm"><span className="font-semibold">Nota interna</span> <span className="text-muted-foreground">(solo tú)</span><input className={campo} defaultValue={t.nota_interna ?? ""} placeholder="Ej.: llamé el lunes; quiere gente de SDE" maxLength={400} onBlur={(e) => { const v = e.target.value.trim(); if (v !== (t.nota_interna ?? "")) void actualizarTerna({ nota_interna: v || null }); }} /></label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
          <button type="button" onClick={() => { void actualizarTerna({ verificada: !t.verificada }); if (!t.verificada) evento("Verificamos tu empresa."); }} className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold ${t.verificada ? "border-success bg-success text-white" : "border-border hover:border-success"}`}><BadgeCheck className="size-3.5" /> {t.verificada ? "Empresa verificada" : "Marcar verificada (RNC revisado)"}</button>
          {t.estado !== "descartada" && t.estado !== "enviada" && <button type="button" onClick={() => void actualizarTerna({ estado: "descartada" })} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-muted-foreground hover:text-destructive"><X className="size-3.5" /> Descartar pedido</button>}
          {t.estado === "enviada" && <button type="button" onClick={() => void actualizarTerna({ estado: "cerrada" })} className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-xs font-semibold">Cerrar (proceso terminado)</button>}
        </div>
      </Tarjeta>

      <Tarjeta titulo={`Invitados (${invs.length}) · pedido: ${t.cantidad} candidatos`} ayuda="1) Toca «Enviar por WhatsApp». 2) Su respuesta llega sola (se recarga cada minuto). 3) A quien dijo que sí: llámala o escríbele 3 minutos (interés, cuándo empieza, cuánto aspira, cómo llega), marca «hablé con la persona», anota y escribe por qué encaja. 4) Inclúyela en la lista.">
        {!invs.length ? <p className="text-sm text-muted-foreground">Todavía no invitas a nadie. Escoge abajo de los sugeridos.</p> : (
          <ul className="divide-y divide-border">
            {invs.map((inv) => {
              const p = porId.get(inv.banco_id);
              if (!p) return null;
              const chipE = { pendiente: inv.invitado_at ? ["Esperando respuesta", "bg-secondary"] : ["Sin enviar", "bg-[#fff3c4] text-[#7a5a00]"], si: ["Dijo que sí", "bg-[#dcfce7] text-[#166534]"], no: ["Dijo que no", "bg-muted text-muted-foreground"], sin_respuesta: ["Sin respuesta", "bg-muted text-muted-foreground"] }[inv.estado];
              return (
                <li key={inv.id} className="py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 flex-1"><b>{p.nombre}</b> <span className="text-sm text-muted-foreground">· {p.puesto} · {p.provincia}{p.experiencia ? ` · ${experienciaTexto(p.experiencia)}` : ""}{inv.puntaje != null ? ` · ajuste ${inv.puntaje}` : ""}</span></span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${chipE[1]}`}>{chipE[0]}</span>
                    {inv.reemplazo_at && <span className="rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-[11px] font-bold text-[#991b1b]" title={inv.reemplazo_motivo ?? ""}>La empresa pidió reemplazo{inv.reemplazo_motivo ? `: ${inv.reemplazo_motivo}` : ""}</span>}
                    {inv.reemplaza_a && <span className="rounded-full bg-[#ede9fe] px-2.5 py-0.5 text-[11px] font-bold text-[#5b21b6]">Reemplazo</span>}
                    {inv.estado === "pendiente" && (p.whatsapp ? (
                      <a href={waLink(p.whatsapp, msjInvitacion(p, t, inv))} target="_blank" rel="noreferrer" onClick={() => { if (!inv.invitado_at) void marcarInv(inv, { invitado_at: new Date().toISOString() }); }} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#25D366] px-3 text-xs font-bold text-white"><MessageCircle className="size-3.5" /> {inv.invitado_at ? "Recordar" : "Enviar por WhatsApp"}</a>
                    ) : p.correo ? (
                      <a href={`mailto:${p.correo}?subject=${encodeURIComponent(`Oportunidad: ${t.puesto} · Enlace Laboral`)}&body=${encodeURIComponent(msjInvitacion(p, t, inv))}`} onClick={() => { if (!inv.invitado_at) void marcarInv(inv, { invitado_at: new Date().toISOString() }); }} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold"><Mail className="size-3.5" /> Enviar por correo</a>
                    ) : null)}
                    {inv.estado === "pendiente" && inv.invitado_at && <button type="button" onClick={() => void marcarInv(inv, { estado: "sin_respuesta" })} className="h-9 rounded-lg px-2 text-xs font-semibold text-muted-foreground hover:text-foreground">No respondió</button>}
                    {inv.estado === "pendiente" && <button type="button" onClick={() => { void navigator.clipboard?.writeText(enlaceOportunidad(inv.token)); toast.success("Enlace copiado."); }} className="h-9 rounded-lg px-2 text-muted-foreground hover:text-foreground" aria-label="Copiar enlace"><Copy className="size-3.5" /></button>}
                  </div>
                  {inv.estado === "si" && (
                    <div className="mt-2 grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-[auto_1fr_1fr]">
                      <button type="button" onClick={() => void marcarInv(inv, { verificado: !inv.verificado })} className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-bold ${inv.verificado ? "border-[#1e40af] bg-[#1e40af] text-white" : "border-border hover:border-[#1e40af]"}`}><Check className="size-3.5" /> {inv.verificado ? "Hablé con la persona" : "Marcar: hablé con la persona"}</button>
                      <input className={`${campo} mt-0`} defaultValue={inv.expectativa ?? ""} placeholder="Aspira a ganar (ej. RD$25,000)" maxLength={60} onBlur={(e) => { const v = e.target.value.trim(); if (v !== (inv.expectativa ?? "")) void marcarInv(inv, { expectativa: v || null }); }} />
                      <input className={`${campo} mt-0`} defaultValue={inv.disponible_desde ?? ""} placeholder="Puede empezar (ej. inmediato, 15 días)" maxLength={60} onBlur={(e) => { const v = e.target.value.trim(); if (v !== (inv.disponible_desde ?? "")) void marcarInv(inv, { disponible_desde: v || null }); }} />
                    </div>
                  )}
                  {inv.estado === "si" && (
                    <div className="mt-2 grid gap-2 rounded-xl bg-secondary/50 p-3 sm:grid-cols-[1fr_auto]">
                      <textarea className={`${campo} mt-0 min-h-16`} placeholder="Por qué encaja (lo ve la empresa). Ej.: 3 años en recepción de hotel, inglés fluido, vive a 10 minutos." value={notas[inv.id] ?? inv.nota ?? ""} onChange={(e) => setNotas((x) => ({ ...x, [inv.id]: e.target.value }))} onBlur={() => { const v = (notas[inv.id] ?? "").trim(); if (notas[inv.id] !== undefined && v !== (inv.nota ?? "")) void marcarInv(inv, { nota: v || null }); }} maxLength={600} />
                      <div className="flex flex-col gap-2">
                      <button type="button" onClick={() => { const texto = redactarEncaje(p, t, inv, ajuste(p, t).razones); setNotas((x) => ({ ...x, [inv.id]: texto })); void marcarInv(inv, { nota: texto }); }} className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#a78bfa] bg-[#f5f3ff] px-3 text-xs font-bold text-[#6d28d9]"><Sparkles className="size-3.5" /> {agentePorId(t.agente)?.nombre ?? "El agente"} lo redacta</button>
                      <button type="button" onClick={() => {
                        const entra = !inv.en_terna;
                        const reemplaza = entra && (t.estado === "enviada" || t.estado === "cerrada") ? pendientesReemplazo[0]?.id ?? null : inv.reemplaza_a ?? null;
                        void marcarInv(inv, { en_terna: entra, nota: (notas[inv.id] ?? inv.nota ?? "").trim() || null, reemplaza_a: entra ? reemplaza : null });
                        if (entra && reemplaza) evento("Llegó tu reemplazo: hay una persona nueva confirmada en tu lista.");
                      }} className={`inline-flex h-10 items-center justify-center gap-1.5 self-start rounded-lg border px-3 text-xs font-bold ${inv.en_terna ? "border-success bg-success text-white" : "border-border bg-background hover:border-success"}`}>{inv.en_terna ? <><Check className="size-3.5" /> En la lista</> : "Incluir en la lista"}</button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {(t.estado === "armando" || t.estado === "nueva") && invs.some((i) => i.estado === "si") && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-[#1d6ff2] p-4">
            <p className="flex-1 text-sm"><b>{enTerna.length} de {t.cantidad}</b> personas en la lista · {enTerna.filter((i) => i.verificado).length} confirmadas por llamada. {enTerna.length < t.cantidad ? "Puedes enviarla así o invitar a más." : "¡Completa!"}</p>
            <button type="button" disabled={ocupado === "enviar"} onClick={() => void enviar()} className="btn-aplicar inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm">{ocupado === "enviar" ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Enviar terna a la empresa</button>
          </div>
        )}
        {(t.estado === "enviada" || t.estado === "cerrada") && (
          <div className="mt-4 rounded-2xl bg-[#dcfce7] p-4 text-sm text-[#14532d]">
            <p className="font-extrabold">Terna enviada {t.enviada_at ? haceDesde(t.enviada_at) : ""}. Avísale a la empresa:</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {t.contacto_whatsapp && <a href={waLink(t.contacto_whatsapp, msjEmpresa(t, enTerna.length))} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#25D366] px-3 text-xs font-bold text-white"><MessageCircle className="size-3.5" /> WhatsApp a la empresa</a>}
              {t.contacto_correo && <a href={`mailto:${t.contacto_correo}?subject=${encodeURIComponent(`Su terna de Talento Listo: ${t.puesto}`)}&body=${encodeURIComponent(msjEmpresa(t, enTerna.length).replace(/\*/g, ""))}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#166534]/30 bg-white px-3 text-xs font-semibold"><Mail className="size-3.5" /> Correo a la empresa</a>}
              <button type="button" onClick={() => { void navigator.clipboard?.writeText(enlaceTerna(t.token)); toast.success("Enlace copiado."); }} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#166534]/30 bg-white px-3 text-xs font-semibold"><Copy className="size-3.5" /> Copiar enlace</button>
            </div>
          </div>
        )}
      </Tarjeta>

      {pendientesReemplazo.length > 0 && <p className="rounded-2xl border-2 border-[#ef4444] bg-[#fef2f2] p-4 text-sm text-[#7f1d1d]"><b>La empresa pidió {pendientesReemplazo.length} {pendientesReemplazo.length === 1 ? "reemplazo" : "reemplazos"}.</b> Invita abajo, confirma por llamada y toca «Incluir en la lista»: entra como reemplazo y la empresa lo ve al instante.</p>}
      {((t.estado !== "enviada" && t.estado !== "cerrada" && t.estado !== "descartada") || pendientesReemplazo.length > 0) && (
        <Tarjeta titulo="Sugeridos del Banco de Talento" ayuda={`Ordenados por ajuste al pedido: área, lugar, puesto, salario esperado, horarios, inglés, licencia, si confirmó hace poco y disponibilidad. Lo que no cuadra sale en naranja. Para ${t.cantidad} candidatos invita a unas ${t.cantidad * 2} personas: no todos responden.`}>
          <input className={campo} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, puesto o habilidad (muestra todo el banco)" />
          {!sugeridos.length ? <p className="mt-3 text-sm text-muted-foreground">No hay personas que encajen en el banco. Idea: lanza un llamado en redes para este puesto con el enlace enlacelaboralrd.com/banco-de-talento?o=llamado y vuelve aquí.</p> : (
            <ul className="mt-3 divide-y divide-border">
              {sugeridos.map(({ p, puntos, razones }) => (
                <li key={p.id}>
                  <label className="flex cursor-pointer items-start gap-3 py-3">
                    <input type="checkbox" className="mt-1 size-4 accent-[#1d6ff2]" checked={sel.has(p.id)} onChange={(e) => setSel((x) => { const n = new Set(x); if (e.target.checked) n.add(p.id); else n.delete(p.id); return n; })} />
                    <span className={`grid size-10 shrink-0 place-items-center rounded-xl text-sm font-extrabold ${puntos >= 70 ? "bg-success text-white" : puntos >= 45 ? "bg-[#1d6ff2] text-white" : "bg-secondary"}`}>{puntos}</span>
                    <span className="min-w-0 flex-1 text-sm">
                      <b>{p.nombre}</b> <span className="text-muted-foreground">· {p.puesto} · {p.area} · {p.provincia}{p.experiencia ? ` · ${experienciaTexto(p.experiencia)}` : ""}</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground"><Sparkles className="mr-1 inline size-3 text-primary" />{razones.filter((x) => !x.startsWith("⚠")).join(" · ") || "poco en común"}{!p.whatsapp ? " · sin WhatsApp (solo correo)" : ""}</span>
                      {razones.some((x) => x.startsWith("⚠")) && <span className="mt-0.5 block text-xs font-semibold text-[#b45309]">{razones.filter((x) => x.startsWith("⚠")).join(" · ")}</span>}
                      {(p.salario_esperado || p.turnos?.length || (p.ingles && p.ingles !== "No") || (p.licencia && p.licencia !== "No tengo")) && (
                        <span className="mt-1 flex flex-wrap gap-1 text-[11px]">
                          {p.salario_esperado && <span className="rounded-full bg-secondary px-2 py-0.5">Aspira {p.salario_esperado}</span>}
                          {p.turnos?.map((x) => <span key={x} className="rounded-full bg-secondary px-2 py-0.5">{x}</span>)}
                          {p.ingles && p.ingles !== "No" && <span className="rounded-full bg-secondary px-2 py-0.5">Inglés {p.ingles.toLowerCase()}</span>}
                          {p.licencia && p.licencia !== "No tengo" && <span className="rounded-full bg-secondary px-2 py-0.5">Licencia {p.licencia.toLowerCase()}</span>}
                        </span>
                      )}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <div className="sticky bottom-3 mt-3 flex justify-end">
            <button type="button" disabled={!sel.size || ocupado === "invitar"} onClick={() => void invitar()} className="btn-aplicar inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm shadow-lg disabled:opacity-50">{ocupado === "invitar" ? <Loader2 className="size-4 animate-spin" /> : <UserPlus className="size-4" />} Invitar a {sel.size || ""} {sel.size === 1 ? "persona" : "personas"}</button>
          </div>
        </Tarjeta>
      )}
    </div>
  );
}
