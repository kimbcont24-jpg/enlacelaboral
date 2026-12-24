import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, BellRing, Check, FilePlus2, Loader2, PartyPopper, Plus, Upload, X } from "lucide-react";
import { toast } from "sonner";

import { BotonCopiar, Ficha } from "@/components/plus/Piezas";
import { useMiPerfil } from "@/lib/afinidad";
import { provincias } from "@/lib/data";
import { cvAlcanza, errorPlus, guardarLlave, MINIMO_PARA_VENDER, rd, rpcPlus, VOLVER_PLUS, type IdPlan, type InfoPlus, type Pedido as TPedido } from "@/lib/plus";
import { esActual, PREFS_VACIAS, seleccionar, type Preferencias } from "@/lib/plus-motor";
import type { Vacante } from "@/lib/vacantes";

const PASOS = ["Tu CV", "Lo que buscas", "Tu plan", "Pago"];

export function Pedido({ info, jobs, inicial, pago, onCerrar }: { info: InfoPlus; jobs: Vacante[]; inicial: { plan: IdPlan; codigo?: string; cupon?: string }; pago?: string; onCerrar: () => void }) {
  const cv = useMiPerfil(), listo = cvAlcanza(cv), caja = useRef<HTMLDivElement>(null);
  const [paso, setPaso] = useState(0), [plan, setPlan] = useState<IdPlan>(inicial.plan), [prefs, setPrefs] = useState<Preferencias>(PREFS_VACIAS);
  const [hecho, setHecho] = useState<(TPedido & { correo: string }) | null>(null);
  const tocado = useRef(false), cupon = inicial.cupon ?? "";
  // Empieza con lo que ya dice su CV: puesto, y la empresa donde trabaja hoy para no elegirle vacantes de ahí.
  useEffect(() => {
    if (!cv || tocado.current) return;
    let prov = ""; try { prov = localStorage.getItem("enlace-mi-provincia") ?? ""; } catch { /* sin almacenamiento */ }
    setPrefs({ ...PREFS_VACIAS, puestos: cv.puesto.trim() ? [cv.puesto.trim()] : [], provincias: prov ? [prov] : [], evitar: cv.experiencia.filter((e) => e.empresa.trim() && esActual(e.hasta)).map((e) => e.empresa.trim()).slice(0, 3) });
  }, [cv]);
  const cambiar = (p: Partial<Preferencias>) => { tocado.current = true; setPrefs((x) => ({ ...x, ...p })); };
  const r = useMemo(() => (listo && jobs.length ? seleccionar(cv, prefs, jobs, { max: 3 }) : null), [listo, cv, prefs, jobs]);
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null, o = document.body.style.overflow;
    const t = (e: KeyboardEvent) => { if (e.key === "Escape") onCerrar(); };
    document.addEventListener("keydown", t); document.body.style.overflow = "hidden"; caja.current?.focus();
    return () => { document.removeEventListener("keydown", t); document.body.style.overflow = o; antes?.focus?.(); };
  }, [onCerrar]);
  useEffect(() => { caja.current?.querySelector(".pl-cuerpo")?.scrollTo({ top: 0 }); }, [paso, hecho]);
  const elegido = info.planes.find((p) => p.id === plan) ?? info.planes[0]!;
  const solo = !!inicial.codigo && !hecho;

  return (
    <div className="pl pl-claro pl-velo" onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar(); }}>
      <div ref={caja} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Tu pedido de Enlace Plus" className="pl-panel outline-none">
        <div className="flex items-center gap-4 border-b border-[#e4dcfa] px-5 py-3.5 sm:px-7">
          <div className="min-w-0 flex-1">{solo || hecho ? <p className="font-extrabold">{solo ? "Ya pagué" : "Tu pedido"}</p> : <><p className="text-sm font-extrabold">{paso === 3 && cupon ? "Tus datos" : PASOS[paso]} <span className="font-semibold text-[#625a7d]">· paso {paso + 1} de 4</span></p><div className="mt-2 flex gap-1.5" aria-hidden="true">{PASOS.map((p, i) => <span key={p} className={`pl-paso ${i <= paso ? "es-hecho" : ""}`}><i /></span>)}</div></>}</div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-[#f6f2ff]"><X className="size-5" /></button>
        </div>
        <div className="pl-cuerpo flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7">
          {solo ? <Reportar codigo={inicial.codigo!} info={info} aviso={pago === "revisar" ? "No pudimos confirmar tu pago con PayPal. Si te lo cobraron, escríbenos a info@enlacelaboralrd.com con el código y lo resolvemos." : pago === "cancelado" ? "No se hizo ningún cobro. Puedes intentarlo otra vez o pagar por transferencia." : ""} />
            : hecho ? (hecho.activado ? <Recibido res={{ estado: "pagado" }} existente={hecho.existente} /> : <Pagar p={hecho} info={info} plan={plan} />)
            : paso === 0 ? (listo ? <ConCV nombre={cv.nombre} puesto={cv.puesto} exp={cv.experiencia.filter((e) => e.puesto.trim()).length} plan={plan} cupon={cupon} /> : <SinCV plan={plan} cupon={cupon} />)
            : paso === 1 ? <Busco prefs={prefs} cambiar={cambiar} />
            : paso === 2 ? <Elegir info={info} plan={plan} setPlan={setPlan} r={r} cargando={!jobs.length} cupon={cupon} />
            : <Datos nombre={cv?.nombre ?? ""} correo={cv?.correo ?? ""} tel={cv?.telefono ?? ""} info={info} plan={plan} precio={elegido.precio} cupon={cupon} enviar={async (d) => {
                const res = await rpcPlus<TPedido>("plus_pedir", { p: { ...d, plan, cv, prefs, acepto: true, origen: d.cupon ? "codigo" : "pagina" } });
                if (res.token) guardarLlave(res.token);
                setHecho({ ...res, correo: d.correo });
              }} />}
        </div>
        {!solo && !hecho && paso < 3 && (
          <div className="flex items-center justify-between gap-3 border-t border-[#e4dcfa] px-5 py-3.5 sm:px-7">
            {paso > 0 ? <button type="button" onClick={() => setPaso(paso - 1)} className="pl-btn-claro"><ArrowLeft className="size-4" aria-hidden="true" /> Atrás</button> : <span />}
            {listo && <button type="button" className="pl-btn pl-btn-m" disabled={(paso === 1 && !prefs.puestos.length) || (paso === 2 && (!r || (!cupon && r.total < MINIMO_PARA_VENDER)))} onClick={() => setPaso(paso + 1)}>{paso === 0 ? "Es mi CV, seguir" : paso === 2 ? (cupon ? "Seguir con mi código" : `Seguir con ${rd(elegido.precio)}`) : "Ver mis vacantes"} <ArrowRight className="size-4" aria-hidden="true" /></button>}
          </div>
        )}
      </div>
    </div>
  );
}

const irAlCV = (plan: IdPlan, cupon = "") => { try { sessionStorage.setItem(VOLVER_PLUS, cupon ? `${plan}~${cupon}` : plan); } catch { /* sin almacenamiento */ } };
function SinCV({ plan, cupon }: { plan: IdPlan; cupon: string }) {
  return <><h3 className="text-2xl font-extrabold leading-tight">Primero, tu CV</h3><p className="mt-2 leading-relaxed text-[#443a66]">De ahí salen tus vacantes y tus mensajes. Crearlo en Enlace es gratis y queda guardado en este equipo.</p>
    <div className="mt-6 grid gap-3 sm:grid-cols-2"><a href="/cv?h=importar" onClick={() => irAlCV(plan, cupon)} className="pl-ficha hover:border-[#5b2fc7]"><Upload className="size-6 text-[#5b2fc7]" aria-hidden="true" /><span className="mt-3 block text-lg font-extrabold">Subir el que tengo</span><span className="mt-1 block text-sm leading-relaxed text-[#443a66]">En PDF o Word. Se llena solo y tú lo revisas.</span></a><a href="/cv" onClick={() => irAlCV(plan, cupon)} className="pl-ficha hover:border-[#5b2fc7]"><FilePlus2 className="size-6 text-[#5b2fc7]" aria-hidden="true" /><span className="mt-3 block text-lg font-extrabold">Crearlo ahora</span><span className="mt-1 block text-sm leading-relaxed text-[#443a66]">Paso a paso, con ejemplos para tu puesto.</span></a></div>
    <p className="mt-5 text-sm text-[#625a7d]">Al terminar verás un botón para volver aquí.</p></>;
}
function ConCV({ nombre, puesto, exp, plan, cupon }: { nombre: string; puesto: string; exp: number; plan: IdPlan; cupon: string }) {
  return <><h3 className="text-2xl font-extrabold leading-tight">Vamos a trabajar con este CV</h3><div className="pl-ficha mt-5"><p className="text-xl font-extrabold">{nombre}</p><p className="text-[#443a66]">{puesto}</p><p className="mt-3 border-t border-[#ece5ff] pt-3 text-sm text-[#625a7d]">{exp ? `${exp} ${exp === 1 ? "experiencia" : "experiencias"} de trabajo` : "Sin experiencia escrita todavía"}. Está guardado en este equipo.</p></div>
    <p className="mt-5 leading-relaxed text-[#443a66]">Mientras más completo, mejor quedan los mensajes. Sobre todo si dice lo que lograste en cada trabajo. <a href="/cv" onClick={() => irAlCV(plan, cupon)} className="font-bold text-[#5b2fc7] underline underline-offset-4">Revisarlo primero</a></p></>;
}

export function Busco({ prefs, cambiar }: { prefs: Preferencias; cambiar: (p: Partial<Preferencias>) => void }) {
  const [otro, setOtro] = useState(""), [evita, setEvita] = useState(""), [todas, setTodas] = useState(false);
  const sumar = () => { const t = otro.trim(); if (t.length >= 3 && prefs.puestos.length < 3 && !prefs.puestos.some((p) => p.toLowerCase() === t.toLowerCase())) { cambiar({ puestos: [...prefs.puestos, t] }); setOtro(""); } };
  const sumarEvita = () => { const t = evita.trim(); if (t.length >= 3 && prefs.evitar.length < 8) { cambiar({ evitar: [...prefs.evitar, t] }); setEvita(""); } };
  const l = provincias.slice(1), ver = todas ? l : [...new Set([...l.slice(0, 8), ...prefs.provincias])];
  const Quitar = ({ t, f }: { t: string; f: () => void }) => <button type="button" onClick={f} aria-label={`Quitar ${t}`} className="pl-chip" aria-pressed="true">{t} <X className="size-4" aria-hidden="true" /></button>;
  return (
    <div className="grid gap-7">
      <Grupo t="¿Qué puestos te sirven?" d="Hasta tres. Agrega otros nombres con los que llaman a tu trabajo."><div className="flex flex-wrap gap-2">{prefs.puestos.map((p) => <Quitar key={p} t={p} f={() => cambiar({ puestos: prefs.puestos.filter((x) => x !== p) })} />)}</div>{prefs.puestos.length < 3 && <div className="mt-2.5 flex gap-2"><input value={otro} onChange={(e) => setOtro(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); sumar(); } }} maxLength={80} aria-label="Otro puesto" placeholder={prefs.puestos.length ? "Otro nombre del puesto" : "Ej.: Auxiliar de almacén"} className="pl-campo" /><button type="button" onClick={sumar} aria-label="Agregar puesto" className="pl-btn-claro"><Plus className="size-5" /></button></div>}</Grupo>
      <Grupo t="¿Dónde puedes trabajar?" d={prefs.provincias.length ? "Sumamos las que te quedan cerca." : "Si no marcas ninguna, buscamos en todo el país."}><div className="flex flex-wrap gap-2">{ver.map((p) => { const on = prefs.provincias.includes(p); return <button key={p} type="button" aria-pressed={on} onClick={() => cambiar({ provincias: on ? prefs.provincias.filter((x) => x !== p) : [...prefs.provincias, p] })} className="pl-chip">{p}</button>; })}{!todas && <button type="button" onClick={() => setTodas(true)} className="pl-chip text-[#5b2fc7]">Ver todas</button>}</div><label className="mt-3 flex items-center gap-2.5 text-[15px] font-semibold"><input type="checkbox" checked={prefs.remoto} onChange={(e) => cambiar({ remoto: e.target.checked })} className="size-5 accent-[#5b2fc7]" /> También me sirve trabajar desde casa</label></Grupo>
      <Grupo t="¿Cuál es lo mínimo que aceptarías al mes?" d="Opcional. Quitamos las que publican menos. Muchas no dicen el salario."><div className="flex max-w-xs items-center gap-2"><span className="font-extrabold">RD$</span><input inputMode="numeric" aria-label="Salario mínimo en pesos" value={prefs.salarioMin ? prefs.salarioMin.toLocaleString("es-DO") : ""} onChange={(e) => { const n = Number(e.target.value.replace(/\D/g, "").slice(0, 7)); cambiar({ salarioMin: n > 0 ? n : null }); }} placeholder="30,000" className="pl-campo" /></div></Grupo>
      <Grupo t="¿Hay empresas donde no quieres aplicar?" d="Por ejemplo, donde trabajas hoy. No te elegiremos nada de ahí."><div className="flex flex-wrap gap-2">{prefs.evitar.map((p) => <Quitar key={p} t={p} f={() => cambiar({ evitar: prefs.evitar.filter((x) => x !== p) })} />)}</div><div className="mt-2.5 flex gap-2"><input value={evita} onChange={(e) => setEvita(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); sumarEvita(); } }} maxLength={80} aria-label="Empresa que quieres evitar" placeholder="Nombre de la empresa" className="pl-campo" /><button type="button" onClick={sumarEvita} aria-label="Agregar empresa" className="pl-btn-claro"><Plus className="size-5" /></button></div></Grupo>
    </div>
  );
}
const Grupo = ({ t, d, children }: { t: string; d: string; children: ReactNode }) => <fieldset className="min-w-0"><legend className="text-lg font-extrabold">{t}</legend><p className="mb-3 mt-0.5 text-sm leading-relaxed text-[#625a7d]">{d}</p>{children}</fieldset>;

function Elegir({ info, plan, setPlan, r, cargando, cupon }: { info: InfoPlus; plan: IdPlan; setPlan: (p: IdPlan) => void; r: ReturnType<typeof seleccionar> | null; cargando: boolean; cupon: string }) {
  if (!r) return <p className="flex items-center gap-3 py-10 text-lg font-bold"><Loader2 className="size-5 animate-spin" aria-hidden="true" /> {cargando ? "Revisando las vacantes de hoy…" : "Buscando…"}</p>;
  if (!cupon && r.total < MINIMO_PARA_VENDER) return (
    <><h3 className="text-2xl font-extrabold leading-tight">{r.total === 0 ? "Hoy no hay vacantes para lo que buscas" : r.total === 1 ? "Hoy solo hay una vacante para ti" : `Hoy solo hay ${r.total} vacantes para ti`}</h3><p className="mt-2 leading-relaxed text-[#443a66]">Con tan pocas no te conviene pagar. {r.total ? "Míralas, que aplicar es gratis. " : ""}Prueba con otro nombre del puesto o suma una provincia. También puedes dejar una alerta gratis y te escribimos cuando aparezcan.</p><div className="pl-lista mt-5">{r.elegidas.map((x) => <a key={x.job.id} href={`/vacantes/${x.job.id}`} target="_blank" rel="noreferrer" className="block"><Ficha x={x} razones={1} /></a>)}</div><a href="/vacantes" className="pl-btn-claro mt-5"><BellRing className="size-4" aria-hidden="true" /> Crear una alerta gratis</a></>
  );
  return (
    <><h3 className="text-2xl font-extrabold leading-tight">{r.total === 1 ? "Hoy hay una vacante para ti" : `Hoy hay ${r.total} vacantes para ti`}</h3><p className="mt-1.5 text-[#443a66]">{r.elegidas.length > 2 ? "Estas son tres de las que más se parecen a tu CV." : "Seguimos buscando todos los días mientras dure tu plan."}</p>
      <div className="pl-lista mt-4">{r.elegidas.map((x) => <Ficha key={x.job.id} x={x} />)}</div>
      {cupon ? <p className="mt-7 rounded-2xl bg-[#f6f2ff] p-4 leading-relaxed">Tu código <strong>{cupon}</strong> activa el plan. No pagas nada.</p> : <fieldset className="mt-7"><legend className="text-lg font-extrabold">Elige tu plan</legend><div className="mt-3 grid gap-2.5">{info.planes.map((p) => <label key={p.id} className={`flex cursor-pointer items-center gap-3.5 rounded-2xl border-2 p-4 ${plan === p.id ? "border-[#5b2fc7] bg-[#f6f2ff]" : "border-[#e4dcfa]"}`}><input type="radio" name="plan" checked={plan === p.id} onChange={() => setPlan(p.id)} className="size-5 accent-[#5b2fc7]" /><span className="min-w-0 flex-1"><span className="block font-extrabold">{p.nombre}</span><span className="block text-sm leading-snug text-[#443a66]">{p.entregas === 1 ? `Una selección de ${info.por_entrega} vacantes y tu kit` : `${info.por_entrega} vacantes nuevas cada semana y tu kit`}</span></span><strong className="text-lg">{rd(p.precio)}</strong></label>)}</div></fieldset>}</>
  );
}

function Datos({ nombre, correo, tel, info, plan, precio, cupon, enviar }: { nombre: string; correo: string; tel: string; info: InfoPlus; plan: IdPlan; precio: number; cupon: string; enviar: (d: { nombre: string; correo: string; whatsapp: string; cupon: string }) => Promise<void> }) {
  const [n, setN] = useState(nombre), [c, setC] = useState(correo), [w, setW] = useState(tel), [ok, setOk] = useState(false), [ocupado, setOcupado] = useState(false), [cod, setCod] = useState(cupon), [conCodigo, setConCodigo] = useState(!!cupon);
  async function mandar(e: FormEvent) { e.preventDefault(); setOcupado(true); try { await enviar({ nombre: n.trim(), correo: c.trim(), whatsapp: w.trim(), cupon: cod.trim() }); } catch (x) { toast.error(errorPlus(x)); } finally { setOcupado(false); } }
  return (
    <form onSubmit={(e) => void mandar(e)}><h3 className="text-2xl font-extrabold leading-tight">¿A dónde te lo enviamos?</h3>
      <div className="mt-5 grid gap-4"><Campo t="Tu nombre"><input required minLength={2} maxLength={120} autoComplete="name" value={n} onChange={(e) => setN(e.target.value)} className="pl-campo" /></Campo><div className="grid gap-4 sm:grid-cols-2"><Campo t="Correo"><input required type="email" maxLength={160} autoComplete="email" value={c} onChange={(e) => setC(e.target.value)} className="pl-campo" /></Campo><Campo t="WhatsApp"><input required type="tel" inputMode="tel" maxLength={20} autoComplete="tel" value={w} onChange={(e) => setW(e.target.value)} placeholder="809 555 0142" className="pl-campo" /></Campo></div>{conCodigo ? <Campo t="Tu código"><input maxLength={24} autoCapitalize="characters" spellCheck={false} value={cod} onChange={(e) => setCod(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))} className="pl-campo tracking-wide" /></Campo> : <button type="button" onClick={() => setConCodigo(true)} className="justify-self-start text-sm font-bold text-[#5b2fc7] underline underline-offset-4">Tengo un código</button>}</div>
      <label className="mt-5 flex gap-3 rounded-2xl bg-[#f6f2ff] p-4 text-[15px] leading-relaxed"><input type="checkbox" required checked={ok} onChange={(e) => setOk(e.target.checked)} className="mt-1 size-5 shrink-0 accent-[#5b2fc7]" /><span>Acepto los <a href="/terminos?plus=1#plus" target="_blank" rel="noreferrer" className="font-bold underline underline-offset-4">términos</a> y la <a href="/privacidad?plus=1#plus" target="_blank" rel="noreferrer" className="font-bold underline underline-offset-4">política de privacidad</a>. Autorizo a Enlace a guardar mi CV para elegir mis vacantes y quiero empezar a recibirlas de una vez. Sé que {cod.trim() ? "" : `tengo ${info.garantia} días hábiles para arrepentirme y que `}esto no me asegura un empleo.</span></label>
      <button disabled={ocupado || !ok} className="pl-btn pl-btn-m mt-5 w-full text-lg">{ocupado ? <Loader2 className="size-5 animate-spin" aria-label="Enviando" /> : cod.trim() ? <>Activar mi plan</> : <>Hacer mi pedido por {rd(precio)}</>}</button>
      <p className="mt-3 text-center text-sm text-[#625a7d]">{cod.trim() ? "Con tu código no pagas nada." : `${info.planes.find((p) => p.id === plan)?.nombre}. Un solo pago, no se renueva. Todavía no se cobra nada.`}</p></form>
  );
}
const Campo = ({ t, children }: { t: string; children: ReactNode }) => <label className="block text-sm font-extrabold">{t}<span className="mt-1.5 block font-normal">{children}</span></label>;

/** El pedido ya existe: cómo pagarlo. */
function Pagar({ p, info, plan }: { p: TPedido & { correo: string }; info: InfoPlus; plan: IdPlan }) {
  const [pp, setPp] = useState(false), [yendo, setYendo] = useState(false), [fin, setFin] = useState<Resultado | null>(null), enlace = p.enlace ?? info.enlaces[plan];
  useEffect(() => { void fetch("/api/plus-paypal").then((r) => (r.ok ? r.json() : null)).then((x: { disponible?: boolean } | null) => setPp(!!x?.disponible)).catch(() => undefined); }, []);
  async function paypal() {
    setYendo(true);
    try { const r = await fetch("/api/plus-paypal", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ codigo: p.codigo }) }); const x = (await r.json()) as { url?: string }; if (!x.url) throw new Error("paypal"); window.location.href = x.url; } catch { setYendo(false); toast.error("PayPal no respondió. Intenta otra vez o paga por transferencia."); }
  }
  if (fin) return <Recibido res={fin} existente={p.existente} />;
  return (
    <><h3 className="text-2xl font-extrabold leading-tight">Tu pedido está hecho. Falta el pago</h3>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#1c1140] p-5 text-white"><div><p className="text-sm text-white/75">Código de tu pedido</p><p className="font-display text-3xl font-extrabold tracking-wide">{p.codigo}</p></div><div className="text-right"><p className="text-sm text-white/75">{p.plan}</p><p className="text-2xl font-extrabold">{rd(p.precio)}</p></div></div>
      {(pp || enlace) && <div className="mt-5 grid gap-2.5">{pp && <button type="button" disabled={yendo} onClick={() => void paypal()} className="pl-btn w-full text-lg">{yendo ? <Loader2 className="size-5 animate-spin" aria-label="Abriendo PayPal" /> : `Pagar con PayPal (US$${(p.precio / info.tasa).toFixed(2)})`}</button>}{enlace && <a href={enlace} target="_blank" rel="noreferrer" className="pl-btn w-full text-lg">Pagar con tarjeta</a>}</div>}
      {p.datos_pago ? <div className="mt-6"><p className="text-lg font-extrabold">{pp || enlace ? "O por transferencia" : "Paga por transferencia"}</p><div className="mt-2.5 rounded-2xl border border-[#e4dcfa] p-4"><p className="whitespace-pre-wrap leading-relaxed">{p.datos_pago}</p><p className="mt-3 border-t border-[#ece5ff] pt-3 text-[15px] leading-relaxed">En el concepto escribe <strong>{p.codigo}</strong>.</p><div className="mt-3 flex flex-wrap gap-2"><BotonCopiar texto={p.datos_pago}>Copiar cuenta</BotonCopiar><BotonCopiar texto={p.codigo}>Copiar código</BotonCopiar></div></div></div> : !pp && !enlace && <p className="mt-5 rounded-2xl bg-[#fff6d6] p-4 leading-relaxed">Te enviamos los datos para pagar a {p.correo}.</p>}
      <div className="mt-7 border-t border-[#e4dcfa] pt-6"><Reportar codigo={p.codigo} correo={p.correo} info={info} onListo={setFin} /></div></>
  );
}

type Resultado = { estado: string; provisional?: boolean; horas?: number };
function Recibido({ res, existente }: { res: Resultado; existente?: boolean }) {
  return <div role="status" className="py-4 text-center"><PartyPopper className="mx-auto size-10 text-[#5b2fc7]" aria-hidden="true" /><p className="mt-3 text-3xl font-extrabold leading-tight">{res.provisional ? "Ya puedes entrar" : res.estado === "pagado" ? "Tu plan ya está activo" : "Recibido"}</p><p className="mx-auto mt-2 max-w-md text-lg leading-relaxed text-[#443a66]">{res.provisional ? `Tu selección se está armando y la tendrás en unos minutos. Confirmamos el pago en las próximas ${res.horas} horas.` : res.estado === "pagado" ? (existente ? "Entra con el enlace que te llegó por correo." : "Tu primera selección se está armando y la tendrás en unos minutos.") : "Te avisamos por correo cuando confirmemos el pago."}</p>{!existente && <a href="/plus/mi-plan" className="pl-btn pl-btn-m mt-6 text-lg">Entrar a mi plan <ArrowRight className="size-5" aria-hidden="true" /></a>}</div>;
}
function Reportar({ codigo, correo = "", info, aviso = "", onListo }: { codigo: string; correo?: string; info: InfoPlus; aviso?: string; onListo?: (r: Resultado) => void }) {
  const [c, setC] = useState(correo), [ref, setRef] = useState(""), [ocupado, setOcupado] = useState(false), [res, setRes] = useState<Resultado | null>(null);
  async function mandar(e: FormEvent) { e.preventDefault(); setOcupado(true); try { const x = await rpcPlus<Resultado>("plus_reportar", { p_codigo: codigo, p_correo: c, p_metodo: "transferencia", p_referencia: ref }); setRes(x); onListo?.(x); } catch (x) { toast.error(errorPlus(x)); } finally { setOcupado(false); } }
  if (res) return <Recibido res={res} />;
  return (
    <form onSubmit={(e) => void mandar(e)}>{aviso && <p role="alert" className="mb-5 rounded-2xl bg-[#fff6d6] p-4 leading-relaxed">{aviso}</p>}<p className="text-lg font-extrabold">¿Ya hiciste la transferencia?</p><p className="mt-1 text-[15px] leading-relaxed text-[#443a66]">Escribe el número de referencia que te dio el banco{info.provisional ? " y entras de una vez" : ""}. {correo ? "" : `Pedido ${codigo}.`}</p>
      <div className="mt-3 grid gap-3">{!correo && <input required type="email" value={c} onChange={(e) => setC(e.target.value)} aria-label="Correo con el que hiciste el pedido" placeholder="Correo con el que hiciste el pedido" className="pl-campo" />}<div className="flex flex-wrap gap-2.5"><input required minLength={3} maxLength={80} value={ref} onChange={(e) => setRef(e.target.value)} aria-label="Número de referencia" placeholder="Número de referencia" className="pl-campo min-w-0 flex-1 basis-52" /><button disabled={ocupado} className="pl-btn pl-btn-m">{ocupado ? <Loader2 className="size-5 animate-spin" aria-label="Enviando" /> : <><Check className="size-4" aria-hidden="true" /> Ya pagué</>}</button></div></div></form>
  );
}
