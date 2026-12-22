import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, MapPin, Search, Send } from "lucide-react";
import { toast } from "sonner";

import { btnLinea, btnPrimario, campoLista, campoPanel, Dialogo, Esqueleto, hoja, Persona, rotulo, Titulo, Vacio } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { supabase } from "@/integrations/supabase/client";
import type { Talento as Cuenta } from "@/integrations/supabase/types";
import { buscarEnBanco, solicitarPerfil, textoExperiencia, type PerfilBanco } from "@/lib/banco";
import { provincias } from "@/lib/data";
import { PAGOS_ACTIVOS } from "@/lib/pagos";
import { estadoVacante, planActivo, primerNombre } from "@/lib/panel";

const GRATIS_AL_MES = 5;

/** Una persona que pidió que la encuentren: del Banco de Talento o de quienes guardaron su CV. Para la empresa es lo mismo. */
type Gente = { id: string; de: "banco" | "cv"; nombre: string; puesto: string; lugar: string; datos: string[]; resumen: string; trabajos: string[]; habilidades: string[]; encaja: number | null };
type Enviada = { quien: string; vacante: string; estado: string; cuando: string };

const partes = (t: string | null | undefined, n: number) => (t ?? "").split(/[,;\n]/).map((x) => x.trim()).filter(Boolean).slice(0, n);
const delBanco = (t: PerfilBanco): Gente => ({
  id: t.id, de: "banco", nombre: t.nombre, puesto: t.puesto, lugar: `${t.provincia}${t.movilidad ? " (se mueve a otras zonas)" : ""}`,
  datos: [textoExperiencia(t.experiencia), t.estudios, t.disponibilidad && `Disponible: ${t.disponibilidad.toLowerCase()}`, t.modalidad && t.modalidad !== "Me da igual" ? t.modalidad : ""].filter((x): x is string => !!x),
  resumen: t.resumen ?? "", trabajos: [], habilidades: partes(t.habilidades, 6), encaja: t.coincide,
});
const deCuenta = (t: Cuenta): Gente => ({
  id: t.id, de: "cv", nombre: t.nombre, puesto: t.puesto || "Abierto a oportunidades", lugar: t.ciudad ?? "",
  datos: [t.educacion[0]?.titulo, t.idiomas?.slice(0, 40), t.licencia && `Licencia ${t.licencia}`, t.disponibilidad && `Disponible: ${t.disponibilidad.toLowerCase()}`].filter((x): x is string => !!x),
  resumen: t.resumen ?? "", trabajos: t.experiencia.slice(0, 2).map((x) => `${x.puesto}${x.empresa ? ` en ${x.empresa}` : ""}${x.desde ? ` (${x.desde} a ${x.hasta || "hoy"})` : ""}`), habilidades: partes(t.habilidades, 6), encaja: null,
});

const ESTADO: Record<string, [string, string]> = {
  pendiente: ["Invitación enviada. Esperando su respuesta.", "text-[#1557c4]"],
  aceptada: ["Dijo que sí. Ya está en tus candidatos.", "text-success"],
  rechazada: ["Por ahora no le interesa.", "text-muted-foreground"],
  vencida: ["No respondió a tiempo.", "text-muted-foreground"],
};

/**
 * Buscar talento: la empresa no espera a que apliquen, invita. Una sola lista (antes eran dos pestañas que nadie entendía).
 * Doble sí: ve la experiencia sin el contacto; si la persona acepta, llega a Candidatos con su teléfono o correo.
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

  const titulo = <Titulo titulo="Buscar talento" sub="Personas que pidieron que las empresas las encuentren. Invita a quien te guste: si dice que sí, te llega a Candidatos con su contacto." />;
  if (!p.empresa.verificada) {
    return (
      <>
        {titulo}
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
        <label className="block min-w-0"><span className={rotulo}>Para qué vacante</span><select value={vac} onChange={(e) => { setVac(e.target.value); void buscar({ q, prov, vac: e.target.value }); }} className={campoLista}><option value="">Solo estoy mirando</option>{abiertas.map((v) => <option key={v.id} value={v.id}>{v.titulo}</option>)}</select></label>
        <label className="order-first col-span-2 block min-w-0 lg:order-none lg:col-span-1"><span className={rotulo}>Puesto o habilidad</span><span className="relative block"><Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input type="search" enterKeyHint="search" value={q} onChange={(e) => escribirBusqueda(e.target.value)} placeholder="Cajera, Excel, chofer" className={`${campoPanel} pl-11`} /></span></label>
        <label className="block min-w-0"><span className={rotulo}>Provincia</span><select value={prov} onChange={(e) => { setProv(e.target.value); void buscar({ q, prov: e.target.value, vac }); }} className={campoLista}><option value="">Todo el país</option>{provincias.filter((x) => x !== "Toda República Dominicana" && x !== "Remoto desde RD").map((x) => <option key={x}>{x}</option>)}</select></label>
      </form>

      <p className="mt-4 text-[15px]">
        {pro ? "Tienes invitaciones sin límite con tu plan." : agotadas ? <><strong>Usaste tus {GRATIS_AL_MES} invitaciones de este mes.</strong> El día 1 tienes {GRATIS_AL_MES} más.{PAGOS_ACTIVOS && <> <button type="button" onClick={() => p.ir("planes")} className="font-bold text-[#1557c4] hover:underline">Ver el plan sin límite</button></>}</> : <>Te quedan <strong>{quedan} de {GRATIS_AL_MES}</strong> invitaciones gratis este mes.</>}
      </p>

      <div className="mt-4">
        {lista === null ? <Esqueleto filas={3} />
          : lista.length === 0 ? <Vacio titulo={q || prov ? "Nadie coincide con esa búsqueda" : "Todavía no hay perfiles para mostrarte"} texto={q || prov ? "Prueba con una palabra más general, como «ventas», o quita la provincia." : "Cada día se apuntan personas nuevas. Mientras tanto, compartir tu vacante es lo que más gente trae."}>{(q || prov) && <button type="button" onClick={() => { setQ(""); setProv(""); void buscar({ q: "", prov: "", vac }); }} className={btnLinea}>Ver todos los perfiles</button>}</Vacio>
          : (
            <ul className={`${hoja} divide-y divide-border`}>
              {lista.map((t) => {
                const env = enviadas.find((e) => e.quien === t.id && (!vac || e.vacante === vac)) ?? enviadas.find((e) => e.quien === t.id);
                const est = env ? ESTADO[env.estado] ?? ESTADO["pendiente"]! : null;
                return (
                  <li key={`${t.de}-${t.id}`} className="grid gap-x-6 gap-y-4 p-5 lg:grid-cols-[minmax(0,1fr)_13rem] lg:items-center">
                    <div className="flex min-w-0 items-start gap-4">
                      <Persona nombre={t.nombre} className="size-12 text-base" />
                      <div className="min-w-0 flex-1">
                        <h2 className="text-lg font-extrabold leading-snug">{t.nombre}</h2>
                        <p className="font-semibold text-foreground/85">{t.puesto}</p>
                        {t.lugar && <p className="mt-0.5 flex items-center gap-1.5 text-[15px] text-muted-foreground"><MapPin className="size-4 shrink-0" aria-hidden="true" />{t.lugar}</p>}
                        {t.datos.length > 0 && <p className="mt-1.5 text-[15px]">{t.datos.join(". ")}.</p>}
                        {t.trabajos.length > 0 && <ul className="mt-1.5 space-y-0.5 text-[15px]">{t.trabajos.map((x) => <li key={x}>{x}</li>)}</ul>}
                        {t.resumen && <p className="mt-1.5 line-clamp-2 text-[15px] text-muted-foreground">{t.resumen}</p>}
                        {t.habilidades.length > 0 && <p className="mt-2 flex flex-wrap gap-1.5">{t.habilidades.map((h) => <span key={h} className="rounded-full bg-secondary px-2.5 py-1 text-sm">{h}</span>)}</p>}
                      </div>
                    </div>
                    <div>
                      {t.encaja !== null && t.encaja >= 40 && !est && <p className={`mb-2 text-[15px] font-bold lg:text-center ${t.encaja >= 70 ? "text-success" : "text-foreground/80"}`}>{t.encaja >= 70 ? "Encaja muy bien" : "Encaja en parte"} <span className="font-normal text-muted-foreground">({t.encaja}%)</span></p>}
                      {est ? <p className={`text-[15px] font-semibold lg:text-center ${est[1]}`}>{est[0]}{env?.vacante && env.vacante !== vac && <span className="block font-normal text-muted-foreground">{p.puesto(env.vacante)}</span>}</p>
                        : <button type="button" disabled={agotadas} onClick={() => (abiertas.length ? setInvitar(t) : toast("Primero publica una vacante: la persona necesita saber a qué la invitas.", { action: { label: "Publicar", onClick: () => p.ir("publicar") } }))} className={`${btnPrimario} w-full`}><Send className="size-5" aria-hidden="true" /> Invitar</button>}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
      </div>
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
