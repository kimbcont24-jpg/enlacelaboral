import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, MapPin, Search, Send } from "lucide-react";
import { toast } from "sonner";

import { btnLinea, btnPrimario, campoLista, campoPanel, Dialogo, Esqueleto, hoja, Persona, rotulo, Titulo, Vacio } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { YaLosConoces } from "@/components/panel/YaLosConoces";
import { supabase } from "@/integrations/supabase/client";
import type { Talento as Cuenta } from "@/integrations/supabase/types";
import { buscarEnBanco, solicitarPerfil, textoExperiencia, type PerfilBanco } from "@/lib/banco";
import { provincias } from "@/lib/data";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { coincidencia, estadoVacante, planActivo, primerNombre } from "@/lib/panel";
import type { Vacante } from "@/lib/vacantes";

const GRATIS_AL_MES = 5;

/** Una persona que pidió que la encuentren: del Banco de Talento o de quienes guardaron su CV. Para la empresa es lo mismo. */
type Gente = { id: string; de: "banco" | "cv"; nombre: string; puesto: string; lugar: string; ya: boolean; disponible: string; datos: string[]; resumen: string; trabajos: string[]; habilidades: string[]; encaja: number | null };
type Enviada = { quien: string; vacante: string; estado: string; cuando: string };

const partes = (t: string | null | undefined, n: number) => (t ?? "").split(/[,;\n]/).map((x) => x.trim()).filter(Boolean).slice(0, n);
const disponible = (d: string | null | undefined) => ({ ya: /inmediat|ahora|ya\b/i.test(d ?? ""), disponible: !d ? "" : /inmediat/i.test(d) ? "Puede empezar ya" : `Puede empezar ${d.toLowerCase()}` });
const delBanco = (t: PerfilBanco): Gente => ({
  id: t.id, de: "banco", nombre: t.nombre, puesto: t.puesto, lugar: `${t.provincia}${t.movilidad ? ", se mueve a otras zonas" : ""}`, ...disponible(t.disponibilidad),
  datos: [textoExperiencia(t.experiencia) && `${textoExperiencia(t.experiencia)} de experiencia`, t.estudios, t.modalidad && t.modalidad !== "Me da igual" ? t.modalidad : ""].filter((x): x is string => !!x),
  resumen: t.resumen ?? "", trabajos: [], habilidades: partes(t.habilidades, 8), encaja: t.coincide,
});
const deCuenta = (t: Cuenta): Gente => ({
  id: t.id, de: "cv", nombre: t.nombre, puesto: t.puesto || "Abierto a oportunidades", lugar: t.ciudad ?? "", ...disponible(t.disponibilidad),
  datos: [t.educacion[0]?.titulo, t.idiomas?.slice(0, 40), t.licencia && `Licencia ${t.licencia.toLowerCase()}`].filter((x): x is string => !!x),
  resumen: t.resumen ?? "", trabajos: t.experiencia.slice(0, 2).map((x) => `${x.puesto}${x.empresa ? ` en ${x.empresa}` : ""}${x.desde ? ` (${x.desde} a ${x.hasta || "hoy"})` : ""}`), habilidades: partes(t.habilidades, 8), encaja: null,
});

const ESTADO: Record<string, [string, string]> = {
  pendiente: ["Invitada. Esperando su respuesta", "text-[#1557c4]"],
  aceptada: ["Dijo que sí. Ya está en tus candidatos", "text-success"],
  rechazada: ["Por ahora no le interesa", "text-muted-foreground"],
  vencida: ["No respondió a tiempo", "text-muted-foreground"],
};

/** Qué de lo que pide la vacante aparece en su perfil. */
const loQuePides = (t: Gente, v: Vacante | undefined) => (v ? coincidencia([t.puesto, t.resumen, ...t.habilidades, ...t.datos, ...t.trabajos].join(". "), v.requisitos) : null);

/**
 * Buscar talento: la empresa no espera a que apliquen, invita. Primero, la gente que ya aplicó antes a otra vacante suya; después,
 * quienes pidieron que las empresas las encuentren. Doble sí: ve la experiencia sin el contacto; si la persona acepta, llega a Candidatos.
 */
export function Talento() {
  const p = usePanel();
  const pro = planActivo(p.empresa);
  const abiertas = useMemo(() => p.vacantes.filter((v) => estadoVacante(v).id === "activa"), [p.vacantes]);
  const [vac, setVac] = useState(abiertas[0]?.id ?? "");
  const [q, setQ] = useState("");
  const [prov, setProv] = useState("");
  const [lista, setLista] = useState<Gente[] | null>(null);
  const [enviadas, setEnviadas] = useState<Enviada[]>([]);
  const [invitar, setInvitar] = useState<Gente | null>(null);
  const turno = useRef(0);

  const buscar = useCallback(async (o: { q: string; prov: string; vac: string }) => {
    const mio = ++turno.current;
    setLista(null);
    const [banco, cuentas] = await Promise.all([buscarEnBanco(o.q, o.prov, "", o.vac), supabase.rpc("talento_buscar", { p_q: o.q.trim() || null, p_provincia: o.prov || null })]);
    if (mio !== turno.current) return;
    if (banco.error && cuentas.error) { toast.error("No se pudo buscar. Revisa tu internet e intenta otra vez."); setLista([]); return; }
    setLista([...(banco.data ?? []).map(delBanco), ...((cuentas.data ?? []) as Cuenta[]).map(deCuenta)]);
  }, []);
  // Busca sola al dejar de escribir: no hace falta un botón.
  const pausa = useRef(0);
  const escribirBusqueda = (t: string) => { setQ(t); window.clearTimeout(pausa.current); pausa.current = window.setTimeout(() => void buscar({ q: t, prov, vac }), 450); };
  useEffect(() => () => window.clearTimeout(pausa.current), []);
  const cargarEnviadas = useCallback(async () => {
    const [a, b] = await Promise.all([
      supabase.from("banco_solicitudes" as never).select("elegible_id,vacante_id,estado,created_at").order("created_at", { ascending: false }).limit(300),
      supabase.from("invitaciones").select("candidato_id,vacante_id,estado,created_at").eq("owner_id", p.uid).order("created_at", { ascending: false }).limit(300),
    ]);
    setEnviadas([
      ...((a.data ?? []) as unknown as { elegible_id: string; vacante_id: string; estado: string; created_at: string }[]).map((x) => ({ quien: x.elegible_id, vacante: x.vacante_id, estado: x.estado, cuando: x.created_at })),
      ...((b.data ?? []) as unknown as { candidato_id: string; vacante_id: string; estado: string; created_at: string }[]).map((x) => ({ quien: x.candidato_id, vacante: x.vacante_id, estado: x.estado, cuando: x.created_at })),
    ]);
  }, [p.uid]);
  useEffect(() => { if (p.empresa.verificada) { void buscar({ q: "", prov: "", vac }); void cargarEnviadas(); } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const v = p.vacante(vac);
  // Primero quien más se parece a lo que pide la vacante.
  const gente = useMemo(() => {
    const peso = (t: Gente, k: ReturnType<typeof loQuePides>) => (t.encaja ?? 0) * 0.6 + (k ? (k.ok.length / k.total) * 40 : 0) + (t.ya ? 3 : 0);
    return (lista ?? []).map((t) => ({ t, k: loQuePides(t, v) })).sort((a, b) => (v ? peso(b.t, b.k) - peso(a.t, a.k) : 0));
  }, [lista, v]);

  const titulo = <Titulo titulo="Buscar talento" sub="No esperes a que apliquen. Invita a quien encaja: si dice que sí, te llega a Candidatos con su contacto." />;
  if (!p.empresa.verificada) {
    return (
      <>
        {titulo}
        {v && <div className="mb-6"><YaLosConoces v={v} /></div>}
        <Vacio titulo="Se abre cuando verifiquemos tu empresa" texto="Para cuidar a estas personas, solo las empresas verificadas ven sus perfiles. Casi siempre toma menos de 24 horas, y es más rápido si completas tu sector, provincia y teléfono."><button type="button" onClick={() => p.ir("empresa")} className={btnPrimario}>Completar mis datos</button></Vacio>
      </>
    );
  }

  const mes = new Date(); mes.setDate(1); mes.setHours(0, 0, 0, 0);
  const usadas = enviadas.filter((e) => new Date(e.cuando) >= mes).length;
  const quedan = Math.max(0, GRATIS_AL_MES - usadas);
  const agotadas = !pro && quedan === 0;

  return (
    <>
      {titulo}
      <form role="search" onSubmit={(e) => { e.preventDefault(); void buscar({ q, prov, vac }); }} className="grid grid-cols-2 gap-3 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.2fr)_14rem]">
        <label className="block min-w-0"><span className={rotulo}>Para qué vacante</span><select value={vac} onChange={(e) => { setVac(e.target.value); void buscar({ q, prov, vac: e.target.value }); }} className={campoLista}><option value="">Solo estoy mirando</option>{abiertas.map((x) => <option key={x.id} value={x.id}>{x.titulo}</option>)}</select></label>
        <label className="order-first col-span-2 block min-w-0 lg:order-none lg:col-span-1"><span className={rotulo}>Puesto o habilidad</span><span className="relative block"><Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input type="search" enterKeyHint="search" value={q} onChange={(e) => escribirBusqueda(e.target.value)} placeholder="Cajera, Excel, chofer" className={`${campoPanel} pl-11`} /></span></label>
        <label className="block min-w-0"><span className={rotulo}>Provincia</span><select value={prov} onChange={(e) => { setProv(e.target.value); void buscar({ q, prov: e.target.value, vac }); }} className={campoLista}><option value="">Todo el país</option>{provincias.filter((x) => x !== "Toda República Dominicana" && x !== "Remoto desde RD").map((x) => <option key={x}>{x}</option>)}</select></label>
      </form>

      {v && !q && !prov && <div className="mt-6"><YaLosConoces v={v} /></div>}

      <div className="mb-3 mt-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <h2 className="text-xl font-extrabold">{lista === null ? "Buscando" : gente.length === 0 ? "Personas que quieren que las encuentren" : gente.length === 1 ? "1 persona quiere que la encuentren" : `${gente.length} personas quieren que las encuentren`}</h2>
        <p className="text-[15px]">
          {pro ? "Tienes invitaciones sin límite con tu plan." : agotadas ? <><strong>Usaste tus {GRATIS_AL_MES} invitaciones de este mes.</strong> El día 1 tienes {GRATIS_AL_MES} más.{PAGOS_ACTIVOS && <> <button type="button" onClick={() => p.ir("planes")} className="font-bold text-[#1557c4] hover:underline">Ver el plan sin límite</button></>}</> : <>Te quedan <strong>{quedan} de {GRATIS_AL_MES}</strong> invitaciones este mes.</>}
        </p>
      </div>
      {lista === null ? <Esqueleto filas={3} />
        : gente.length === 0 ? <Vacio titulo={q || prov ? "Nadie coincide con esa búsqueda" : "Todavía no hay perfiles para mostrarte"} texto={q || prov ? "Prueba con una palabra más general, como «ventas», o quita la provincia." : "Cada día se apuntan personas nuevas. Mientras tanto, comparte tu vacante para que llegue a más gente."}>{(q || prov) && <button type="button" onClick={() => { setQ(""); setProv(""); void buscar({ q: "", prov: "", vac }); }} className={btnLinea}>Ver todos los perfiles</button>}</Vacio>
        : (
          <ul className="grid gap-4 lg:grid-cols-2">
            {gente.map(({ t, k }) => {
              const env = enviadas.find((e) => e.quien === t.id && (!vac || e.vacante === vac)) ?? enviadas.find((e) => e.quien === t.id);
              const est = env ? ESTADO[env.estado] ?? ESTADO["pendiente"]! : null;
              const nota = t.encaja ?? (k ? Math.round((k.ok.length / k.total) * 100) : null);
              const encaja = (clase: string) => (v && nota !== null && nota >= 40 ? <span className={`inline-block shrink-0 rounded-full px-2.5 py-1 text-[13px] font-bold ${nota >= 70 ? "bg-[#d5f0e0] text-[#0b5c33]" : "bg-[#eef1f6] text-[#46547a]"} ${clase}`}>{nota >= 70 ? "Encaja muy bien" : "Encaja en parte"}</span> : null);
              return (
                <li key={`${t.de}-${t.id}`} className={`${hoja} flex flex-col p-5`}>
                  <div className="flex items-start gap-3.5">
                    <Persona nombre={t.nombre} className="size-12 text-base" />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-extrabold leading-snug">{t.nombre}</h3>
                      <p className="text-[15px] font-semibold text-foreground/85">{t.puesto}</p>
                      {t.lugar && <p className="mt-0.5 flex items-start gap-1.5 text-[15px] text-muted-foreground"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{t.lugar}</p>}
                      {encaja("mt-2 sm:hidden")}
                    </div>
                    {encaja("max-sm:hidden")}
                  </div>
                  {t.resumen && <p className="mt-3 text-pretty text-[15px] leading-snug">{t.resumen}</p>}
                  {t.trabajos.length > 0 && <ul className="mt-2.5 space-y-1 text-[15px]">{t.trabajos.map((x) => <li key={x} className="border-l-2 border-[#1d6ff2]/35 pl-3">{x}</li>)}</ul>}
                  {k && k.ok.length > 0 && <div className="mt-3 text-[15px]"><p className="text-sm font-bold text-muted-foreground">De lo que pides, menciona</p><ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1">{k.ok.map((r) => <li key={r} className="flex items-start gap-1.5 font-semibold"><Check className="mt-0.5 size-4 shrink-0 text-success" strokeWidth={3} aria-hidden="true" />{r}</li>)}</ul></div>}
                  <p className="mt-3 text-sm text-muted-foreground">{[...t.datos, ...(k?.ok.length ? [] : t.habilidades.slice(0, 5))].join(", ")}</p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-4">
                    {est ? <p className={`flex min-h-11 items-center text-[15px] font-bold ${est[1]}`}><span>{est[0]}{env?.vacante && env.vacante !== vac && <span className="block text-sm font-normal text-muted-foreground">Para {p.puesto(env.vacante)}</span>}</span></p> : (
                      <>
                        <p className={`text-[15px] ${t.ya ? "font-bold text-success" : "text-muted-foreground"}`}>{t.disponible}</p>
                        <button type="button" disabled={agotadas} onClick={() => (abiertas.length ? setInvitar(t) : toast("Primero publica una vacante: la persona necesita saber a qué la invitas.", { action: { label: "Publicar", onClick: () => p.ir("publicar") } }))} aria-label={`Invitar a ${t.nombre}`} className={`${btnPrimario} px-6`}><Send className="size-5" aria-hidden="true" /> Invitar</button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      {invitar && <Invitar t={invitar} vacInicial={vac || abiertas[0]?.id || ""} onCerrar={() => setInvitar(null)} onListo={() => { setInvitar(null); void cargarEnviadas(); }} />}
    </>
  );
}

function Invitar({ t, vacInicial, onCerrar, onListo }: { t: Gente; vacInicial: string; onCerrar: () => void; onListo: () => void }) {
  const p = usePanel();
  const abiertas = p.vacantes.filter((v) => estadoVacante(v).id === "activa");
  const nombre = primerNombre(t.nombre);
  const [vac, setVac] = useState(vacInicial);
  const [msg, setMsg] = useState(`Hola ${nombre}, vimos tu perfil en Enlace Laboral y creemos que encajas en esta vacante. Nos encantaría conocerte.`);
  const [enviando, setEnviando] = useState(false);
  const enviar = async () => {
    setEnviando(true);
    const error = t.de === "banco" ? await solicitarPerfil(t.id, vac, msg) : (await supabase.rpc("invitar_candidato", { p_candidato: t.id, p_vacante: vac, p_mensaje: msg })).error?.message ?? null;
    setEnviando(false);
    if (error) return void toast.error(/limite/.test(error) ? "Usaste tus invitaciones gratis de este mes." : /duplicate|unique/.test(error) ? "Ya invitaste a esta persona a esa vacante." : /no_disponible/.test(error) ? "Esta persona pausó su perfil." : /sin_verificar/.test(error) ? "Primero verificamos tu empresa; luego puedes invitar." : "No se pudo enviar. Intenta otra vez.");
    toast.success(`Invitación enviada a ${nombre}`, { description: "Si dice que sí, llega a tus candidatos." });
    onListo();
  };
  return (
    <Dialogo titulo={`Invitar a ${nombre}`} sub={t.puesto} onCerrar={onCerrar}>
      <label className="block"><span className={rotulo}>A qué vacante</span><select value={vac} onChange={(e) => setVac(e.target.value)} className={campoLista}>{abiertas.map((v) => <option key={v.id} value={v.id}>{v.titulo}</option>)}</select></label>
      <label className="mt-4 block"><span className={rotulo}>Tu mensaje</span><textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={4} maxLength={600} className={`${campoPanel} !h-auto py-3 leading-relaxed`} /></label>
      <p className="mt-2 text-sm text-muted-foreground">{nombre} ve tu empresa, la vacante, el sueldo y tu mensaje. Su contacto te llega solo si dice que sí.</p>
      <button type="button" disabled={!vac || enviando} onClick={() => void enviar()} className={`${btnPrimario} mt-5 min-h-12 w-full`}>{enviando ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" aria-hidden="true" />} Enviar invitación</button>
    </Dialogo>
  );
}
