import { useEffect, useMemo, useState } from "react";
import { BadgeCheck, Briefcase, Clock, GraduationCap, Loader2, MapPin, Search, Send, ShieldCheck, Sparkles, X } from "lucide-react";
import { toast } from "sonner";

import { usePanel } from "@/components/panel/contexto";
import { campoPanel, Persona } from "@/components/panel/comun";
import { supabase } from "@/integrations/supabase/client";
import { buscarEnBanco, solicitarPerfil, textoExperiencia, type PerfilBanco } from "@/lib/banco";
import { areas, provincias } from "@/lib/data";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { estadoVacante, planActivo } from "@/lib/panel";

const LIMITE_GRATIS = 5;
type Sol = { id: string; elegible_id: string; vacante_id: string; estado: string; created_at: string };

const ESTADO: Record<string, { t: string; c: string }> = {
  pendiente: { t: "Solicitado: esperando su sí", c: "bg-[#1d6ff2]/10 text-[#1557c4]" },
  aceptada: { t: "Dijo que sí: ya está en tus Candidatos", c: "bg-success/10 text-success" },
  rechazada: { t: "Por ahora no le interesa", c: "bg-muted text-muted-foreground" },
  vencida: { t: "No respondió a tiempo", c: "bg-muted text-muted-foreground" },
};

/**
 * Banco de Talento de Enlace para empresas verificadas: perfiles sin contacto, ordenados por coincidencia
 * con la vacante elegida. «Pedir perfil» → la persona decide (doble sí) → si acepta, llega a Candidatos.
 */
export function BancoEmpresa() {
  const p = usePanel();
  const pro = planActivo(p.empresa);
  const abiertas = useMemo(() => p.vacantes.filter((v) => estadoVacante(v).id === "activa"), [p.vacantes]);
  const [vac, setVac] = useState(abiertas[0]?.id ?? "");
  const [q, setQ] = useState("");
  const [area, setArea] = useState("");
  const [prov, setProv] = useState("");
  const [lista, setLista] = useState<PerfilBanco[] | null>(null);
  const [sols, setSols] = useState<Sol[]>([]);
  const [usadasInv, setUsadasInv] = useState(0);
  const [pedir, setPedir] = useState<PerfilBanco | null>(null);

  const inicioMes = new Date(); inicioMes.setDate(1); inicioMes.setHours(0, 0, 0, 0);
  const usadas = usadasInv + sols.filter((s) => new Date(s.created_at) >= inicioMes).length;
  const quedan = Math.max(0, LIMITE_GRATIS - usadas);

  const buscar = async (o: { q?: string; area?: string; prov?: string; vac?: string } = {}) => {
    setLista(null);
    const { data, error } = await buscarEnBanco(o.q ?? q, o.prov ?? prov, o.area ?? area, o.vac ?? vac);
    if (error) { toast.error("No se pudo buscar. Intenta otra vez."); setLista([]); return; }
    setLista(data ?? []);
  };
  const cargarSols = async () => {
    const [{ data }, { count }] = await Promise.all([
      supabase.from("banco_solicitudes" as never).select("id,elegible_id,vacante_id,estado,created_at").order("created_at", { ascending: false }).limit(300),
      supabase.from("invitaciones").select("id", { count: "exact", head: true }).eq("owner_id", p.uid).gte("created_at", inicioMes.toISOString()),
    ]);
    setSols((data ?? []) as unknown as Sol[]);
    setUsadasInv(count ?? 0);
  };
  useEffect(() => { void buscar(); void cargarSols(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const aceptaron = sols.filter((s) => s.estado === "aceptada").length;
  const solDe = (id: string) => sols.find((s) => s.elegible_id === id && (!vac || s.vacante_id === vac)) ?? sols.find((s) => s.elegible_id === id);

  return (
    <>
      <section className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="flex items-start gap-3 rounded-2xl bg-[#0a2f5c] p-4 text-white sm:col-span-2">
          <Sparkles className="mt-0.5 size-5 shrink-0 text-[#ffd84d]" />
          <p className="text-sm text-white/85"><strong className="text-white">Doble sí:</strong> elige tu vacante y verás primero a quienes más encajan. Pide los perfiles que te gusten: cada persona ve tu empresa, el puesto y el salario, y si dice que sí, llega a tus Candidatos con su contacto.</p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4 text-sm">
          {pro ? <p><strong>Solicitudes sin límite</strong> con tu plan.</p> : <p><strong className="text-lg tabular-nums">{quedan}</strong> de {LIMITE_GRATIS} solicitudes o invitaciones gratis este mes.{PAGOS_ACTIVOS && <> <button type="button" onClick={() => p.ir("planes")} className="font-bold text-[#1557c4]">Sin límite con el plan</button></>}</p>}
          {sols.length > 0 && <p className="mt-1 text-muted-foreground">Pediste {sols.length} · {aceptaron} {aceptaron === 1 ? "dijo" : "dijeron"} que sí</p>}
        </div>
      </section>

      <form onSubmit={(e) => { e.preventDefault(); void buscar(); }} className="mb-5 space-y-2">
        <label className="block"><span className="mb-1 block text-sm font-bold">Para qué vacante buscas</span>
          <select value={vac} onChange={(e) => { setVac(e.target.value); void buscar({ vac: e.target.value }); }} className={campoPanel}>
            <option value="">Sin vacante (solo explorar)</option>
            {abiertas.map((v) => <option key={v.id} value={v.id}>{v.titulo}</option>)}
          </select>
        </label>
        <div className="grid gap-2 sm:grid-cols-[1fr_12rem_12rem_auto]">
          <label className="relative">
            <span className="sr-only">Puesto o habilidad</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Puesto o habilidad" className={`${campoPanel} pl-9`} />
          </label>
          <select value={area} onChange={(e) => { setArea(e.target.value); void buscar({ area: e.target.value }); }} aria-label="Área" className={campoPanel}><option value="">Todas las áreas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select>
          <select value={prov} onChange={(e) => { setProv(e.target.value); void buscar({ prov: e.target.value }); }} aria-label="Provincia" className={campoPanel}><option value="">Todo el país</option>{provincias.filter((x) => x !== "Toda República Dominicana" && x !== "Remoto desde RD").map((x) => <option key={x}>{x}</option>)}</select>
          <button type="submit" className="h-11 rounded-xl bg-[#0a2f5c] px-5 text-sm font-bold text-white">Buscar</button>
        </div>
      </form>

      {lista === null ? <div className="grid place-items-center py-16"><Loader2 className="size-6 animate-spin text-[#1d6ff2]" /></div>
        : lista.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-10 text-center">
            <p className="font-extrabold">{q || area || prov ? "Nadie coincide con esa búsqueda todavía" : "El Banco de Talento se está llenando"}</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">Cada día se inscriben nuevas personas. Vuelve pronto o prueba con menos filtros.</p>
          </div>
        ) : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {lista.map((t) => {
              const s = solDe(t.id);
              const est = s ? ESTADO[s.estado] : null;
              return (
                <li key={t.id} className="flex flex-col rounded-2xl border border-border bg-surface p-5">
                  <div className="flex items-start gap-3">
                    <Persona nombre={t.nombre} />
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold">{t.nombre}</p>
                      <p className="truncate text-sm font-semibold text-[#1557c4]">{t.puesto}</p>
                      <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><MapPin className="size-3" />{t.provincia}{t.movilidad ? " · se mueve" : ""}</span><span>{t.area}{t.nivel ? ` · ${t.nivel}` : ""}</span></p>
                    </div>
                    {t.coincide !== null && <Coincide n={t.coincide} />}
                  </div>
                  {t.resumen && <p className="mt-3 line-clamp-3 text-sm text-foreground/85">{t.resumen}</p>}
                  <div className="mt-3 flex flex-wrap gap-1.5 text-[12px]">
                    {t.experiencia && <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-1"><Briefcase className="size-3" />{textoExperiencia(t.experiencia)}</span>}
                    {t.estudios && <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-1"><GraduationCap className="size-3" />{t.estudios}</span>}
                    {t.disponibilidad && <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-1"><Clock className="size-3" />{t.disponibilidad}</span>}
                    {t.modalidad && <span className="rounded-full bg-secondary px-2 py-1">{t.modalidad}</span>}
                    {t.habilidades?.split(/[,;\n]/).map((h) => h.trim()).filter(Boolean).slice(0, 4).map((h) => <span key={h} className="rounded-full border border-border px-2 py-1">{h}</span>)}
                  </div>
                  <div className="mt-auto pt-4">
                    {est ? <p className={`rounded-xl px-3 py-2.5 text-sm font-semibold ${est.c}`}>{est.t}</p>
                      : <button type="button" onClick={() => (abiertas.length ? setPedir(t) : toast.error("Publica una vacante primero para poder pedir perfiles."))} disabled={!pro && quedan === 0} className="btn-aplicar inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm disabled:opacity-50"><Send className="size-4" /> Pedir este perfil</button>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

      {pedir && <Pedir t={pedir} vacInicial={vac || abiertas[0]?.id || ""} onCerrar={() => setPedir(null)} onListo={() => { setPedir(null); void cargarSols(); }} />}
    </>
  );
}

function Coincide({ n }: { n: number }) {
  const color = n >= 70 ? "#15803d" : n >= 45 ? "#1557c4" : "#6b7280";
  return (
    <span className="grid size-14 shrink-0 place-items-center rounded-full text-center" style={{ background: `conic-gradient(${color} ${n * 3.6}deg, rgba(0,0,0,0.07) 0)` }} title="Coincidencia con tu vacante (orientativa)">
      <span className="grid size-11 place-items-center rounded-full bg-surface text-[13px] font-extrabold leading-none" style={{ color }}>{n}%</span>
    </span>
  );
}

function Pedir({ t, vacInicial, onCerrar, onListo }: { t: PerfilBanco; vacInicial: string; onCerrar: () => void; onListo: () => void }) {
  const p = usePanel();
  const abiertas = p.vacantes.filter((v) => estadoVacante(v).id === "activa");
  const [vac, setVac] = useState(vacInicial);
  const nombre = t.nombre.split(" ")[0];
  const [msg, setMsg] = useState(`Hola ${nombre}, vimos tu perfil en el Banco de Talento de Enlace Laboral y creemos que encajas en esta vacante. Nos encantaría conocerte.`);
  const [enviando, setEnviando] = useState(false);
  const enviar = async () => {
    setEnviando(true);
    const e = await solicitarPerfil(t.id, vac, msg);
    setEnviando(false);
    if (e) return void toast.error(e.includes("limite") ? "Usaste tus 5 solicitudes gratis de este mes." : e.includes("duplicate") || e.includes("unique") ? "Ya pediste este perfil para esa vacante." : e.includes("no_disponible") ? "Esta persona pausó su inscripción." : "No se pudo enviar. Intenta otra vez.");
    toast.success(`Listo. ${nombre} verá tu solicitud. Si dice que sí, llega a tus Candidatos.`);
    onListo();
  };
  return (
    <div className="fixed inset-0 z-[80] grid place-items-end sm:place-items-center" role="dialog" aria-modal="true" aria-label={`Pedir el perfil de ${t.nombre}`}>
      <button type="button" tabIndex={-1} aria-label="Cerrar" onClick={onCerrar} className="absolute inset-0 bg-[#0a1a33]/55" />
      <div className="relative w-full max-w-lg rounded-t-3xl bg-surface p-6 shadow-2xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-sm text-muted-foreground">Pedir perfil del Banco de Talento</p><h2 className="text-xl font-extrabold">{t.nombre} · {t.puesto}</h2></div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid size-9 place-items-center rounded-lg hover:bg-muted"><X className="size-5" /></button>
        </div>
        <label className="mt-4 block"><span className="mb-1 block text-sm font-bold">Para qué vacante</span>
          <select value={vac} onChange={(e) => setVac(e.target.value)} className={campoPanel}>{abiertas.map((v) => <option key={v.id} value={v.id}>{v.titulo}</option>)}</select>
        </label>
        <label className="mt-3 block"><span className="mb-1 block text-sm font-bold">Tu mensaje</span>
          <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={4} maxLength={600} className={`${campoPanel} h-auto py-3`} />
        </label>
        <p className="mt-2 flex items-start gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-success" /> {nombre} verá tu empresa <BadgeCheck className="inline size-3.5 text-success" />, la vacante, el salario y tu mensaje. Su contacto te llega solo si dice que sí.</p>
        <button type="button" disabled={!vac || enviando} onClick={() => void enviar()} className="btn-aplicar mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl">{enviando ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Pedir perfil</button>
      </div>
    </div>
  );
}
