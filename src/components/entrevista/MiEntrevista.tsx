import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Bell, CalendarCheck, CalendarDays, Check, CheckCircle2, Copy, Pencil, Plus, Printer, Send, Trash2 } from "lucide-react";

import { CONSEJOS_DIA } from "@/lib/entrevista";
import { MOLDES, PLANES } from "@/lib/entrevista-preparar";
import { archivoCita, borrarPrep, contar, diasPara, enlaceGoogle, guardarPrep, historiaLista, usePrep, yaPaso, type Prep } from "@/lib/entrevista-prep";
import { contarEntrevista } from "@/lib/entrevista-uso";

/**
 * «Mi entrevista» (25 dic 2026): la cita, lo que toca hacer según los días que faltan y una hoja que se llena sola
 * con lo que la persona practica. La hoja es lo que se lleva: se imprime, se copia o se la manda por WhatsApp.
 */
type Ir = (id: string) => void;
const boton = "fx-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 font-extrabold";
const campo = "mt-1.5 block h-12 w-full min-w-0 rounded-xl border-2 border-transparent bg-white px-3.5 text-base font-normal outline-none focus:border-[#5b3fc4]";

const fechaLarga = (d: string) => { const [a, m, x] = d.split("-").map(Number); const t = new Date(a!, m! - 1, x!).toLocaleDateString("es-DO", { weekday: "long", day: "numeric", month: "long" }); return t[0]!.toUpperCase() + t.slice(1); };
const horaLarga = (h: string) => { const [a, b] = h.split(":").map(Number); return `${a! % 12 || 12}:${String(b).padStart(2, "0")} ${a! < 12 ? "a. m." : "p. m."}`; };
const faltan = (n: number) => (n === 0 ? "Es hoy" : n === 1 ? "Es mañana" : `Faltan ${n} días`);
const planDe = (n: number) => (n <= 0 ? "hoy" : n === 1 ? "manana" : "semana");
const gracias = (p: Prep) => `Buenas tardes, [nombre]. Gracias por la entrevista de hoy para el puesto de ${p.puesto || "[puesto]"}${p.empresa ? ` en ${p.empresa}` : ""}. Me interesó lo que me contó sobre [algo que te dijeron]. Quedo pendiente de los próximos pasos. Saludos, [tu nombre].`;

/** La fecha de hoy solo se conoce en el equipo de la persona: hasta entonces no se dibuja nada que dependa de ella. */
export function useHoy(): Date | null {
  const [h, setH] = useState<Date | null>(null);
  useEffect(() => { setH(new Date()); const t = window.setInterval(() => setH(new Date()), 60_000); return () => window.clearInterval(t); }, []);
  return h;
}
export const cuando = (p: Prep, hoy: Date | null): string | null => {
  if (!hoy || !p.dia || yaPaso(p, hoy)) return null;
  const n = diasPara(p.dia, hoy), en = p.empresa ? ` en ${p.empresa}` : "";
  return n > 1 ? `Faltan ${n} días para tu entrevista${en}` : `Tu entrevista${en} es ${n ? "mañana" : "hoy"}`;
};

export default function MiEntrevista({ ir, puesto, fichas, lista, sinRepetir }: { ir: Ir; puesto: string; fichas: (valor: string, onCambio: (id: string) => void) => ReactNode; lista: ReactNode; /** Dentro de la práctica con Nexa no hace falta mandar otra vez a la práctica. */ sinRepetir?: boolean }) {
  const p = usePrep(), hoy = useHoy();
  const [k, setK] = useState("manana");
  const [editar, setEditar] = useState(false);
  const paso = !!hoy && yaPaso(p, hoy), dias = hoy && p.dia && !paso ? diasPara(p.dia, hoy) : null;
  useEffect(() => { if (dias !== null) setK(planDe(dias)); }, [dias]);
  // Con una cita guardada manda su puesto; sin cita, el que la persona escogió arriba.
  const con: Prep = { ...p, puesto: (p.dia ? p.puesto || puesto : puesto || p.puesto) || undefined };
  return (
    <>
      {hoy && paso && !editar ? <Despues p={con} dias={-diasPara(p.dia!, hoy)} onOtra={() => { guardarPrep({ dia: undefined, hora: undefined, empresa: undefined, lugar: undefined, pide: undefined }); setEditar(true); }} />
        : dias !== null && !editar ? <Cita p={con} dias={dias} onEditar={() => setEditar(true)} />
        : <Fecha p={{ ...p, puesto: puesto || p.puesto }} hoy={hoy} onListo={() => setEditar(false)} />}

      {!paso && <section className="mt-9">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-balance text-2xl font-extrabold tracking-tight md:text-3xl">{k === "hoy" ? "Qué hacer ahora" : k === "manana" ? "Qué hacer hoy" : "Qué hacer estos días"}</h2>
          {fichas(k, setK)}
        </div>
        {PLANES.map((x) => (
          <div key={x.id} role="tabpanel" id={`plan-p-${x.id}`} aria-labelledby={`plan-t-${x.id}`} hidden={x.id !== k} className="ent-sale mt-2"><p className="text-lg text-muted-foreground">{x.nota}</p><ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {x.pasos.map((s, i) => {
              const va = s.a && !(sinRepetir && (s.a === "nexa" || s.a.startsWith("decir:")));
              const dentro = <><span className="text-3xl font-extrabold tabular-nums text-[#5b3fc4]">{i + 1}</span><span className="min-w-0 flex-1"><span className="block text-lg font-extrabold leading-snug">{s.t}</span><span className="mt-1 block text-[15px] leading-snug text-[#3b4a63]">{s.d}</span>{va && <span className="mt-2 inline-flex items-center gap-1 text-[15px] font-bold text-[#5b3fc4]">Hacerlo ahora <ArrowRight className="size-4" aria-hidden="true" /></span>}</span></>;
              const caja = "flex h-full w-full items-start gap-4 rounded-2xl p-5 text-left text-[#0a2f5c] sm:flex-col sm:gap-2";
              return <li key={s.t}>{va ? <button type="button" onClick={() => ir(s.a!)} className={`${caja} bg-[#ece6ff] transition hover:-translate-y-0.5 hover:bg-[#e0d6ff]`}>{dentro}</button> : <div className={`${caja} bg-[#f6f3ff]`}>{dentro}</div>}</li>;
            })}
          </ol></div>
        ))}
      </section>}

      <Hoja p={con} ir={ir} />
      {!paso && <>
        {lista}
        <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl bg-[#dff5e8] p-5 text-[#0a2f5c]">
          <CalendarCheck className="size-7 shrink-0 text-[#0f7a43]" aria-hidden="true" />
          <p className="min-w-[14rem] flex-1 leading-snug"><b className="block text-lg">Cuando salgas</b>Da las gracias ese mismo día. Si en 5 días no responden, en <Link to="/guardadas" search={{ ver: "postulaciones" } as never} className="font-bold underline">Mis aplicaciones</Link> tienes el mensaje de seguimiento.</p>
          <Copia texto={gracias(con)} etiqueta="Copiar mensaje de gracias" />
        </div>
      </>}
    </>
  );
}

/* ---------- La cita ---------- */
function Fecha({ p, hoy, onListo }: { p: Prep; hoy: Date | null; onListo: () => void }) {
  const [dia, setDia] = useState(p.dia ?? ""), [hora, setHora] = useState(p.hora ?? ""), [empresa, setEmpresa] = useState(p.empresa ?? ""), [lugar, setLugar] = useState(p.lugar ?? "");
  // Lo guardado llega un momento después de dibujar la página.
  useEffect(() => { setDia(p.dia ?? ""); setHora(p.hora ?? ""); setEmpresa(p.empresa ?? ""); setLugar(p.lugar ?? ""); }, [p.dia, p.hora, p.empresa, p.lugar]);
  const tarde = !!dia && !!hoy && diasPara(dia, hoy) < 0;
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!dia || tarde) return; guardarPrep({ dia, hora: hora || undefined, empresa: empresa.trim().slice(0, 100) || undefined, lugar: lugar.trim().slice(0, 160) || undefined, puesto: p.puesto }); onListo(); }} className="rounded-3xl bg-[#ece6ff] p-5 text-[#0a2f5c] sm:p-7">
      <h2 className="text-balance text-2xl font-extrabold tracking-tight md:text-3xl">¿Cuándo es tu entrevista?</h2>
      <p className="mt-1.5 text-lg">Ponle fecha y te digo qué hacer cada día.</p>
      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-[1fr_.8fr_1.2fr_1.4fr_auto] lg:items-end">
        <label className="min-w-0 text-[15px] font-bold">Día<input type="date" required value={dia} onChange={(e) => setDia(e.target.value)} aria-invalid={tarde} aria-describedby={tarde ? "cita-tarde" : undefined} className={campo} /></label>
        <label className="min-w-0 text-[15px] font-bold">Hora<input type="time" value={hora} onChange={(e) => setHora(e.target.value)} className={campo} /></label>
        <label className="col-span-2 min-w-0 text-[15px] font-bold lg:col-span-1">Empresa<input value={empresa} onChange={(e) => setEmpresa(e.target.value)} maxLength={100} autoComplete="off" placeholder="Si la sabes" className={campo} /></label>
        <label className="col-span-2 min-w-0 text-[15px] font-bold lg:col-span-1">Lugar o enlace<input value={lugar} onChange={(e) => setLugar(e.target.value)} maxLength={160} autoComplete="off" placeholder="Dirección o videollamada" className={campo} /></label>
        <button type="submit" className={`${boton} col-span-2 bg-[#ffd84d] lg:col-span-1`}>Guardar</button>
      </div>
      {tarde && <p id="cita-tarde" role="alert" className="mt-3 font-bold text-[#a3261a]">Ese día ya pasó. Revisa la fecha.</p>}
    </form>
  );
}

function Cita({ p, dias, onEditar }: { p: Prep; dias: number; onEditar: () => void }) {
  const [avisos, setAvisos] = useState(false);
  const bajar = () => { const u = URL.createObjectURL(new Blob([archivoCita(p)], { type: "text/calendar;charset=utf-8" })), a = document.createElement("a"); a.href = u; a.download = "mi-entrevista.ics"; a.click(); window.setTimeout(() => URL.revokeObjectURL(u), 5000); };
  return (
    <section aria-label="Tu entrevista" className="ent-sale rounded-3xl bg-[#0a2f5c] p-5 text-white sm:p-7">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
        <p className="text-4xl font-extrabold leading-none tracking-tight text-[#ffd84d] sm:text-5xl">{faltan(dias)}</p>
        <div className="min-w-[13rem] flex-1 leading-snug">
          <p className="text-lg font-extrabold sm:text-xl">{[p.puesto, p.empresa].filter(Boolean).join(" · ") || "Tu entrevista"}</p>
          <p className="mt-0.5 text-white/85">{fechaLarga(p.dia!)}{p.hora ? `, ${horaLarga(p.hora)}` : ""}</p>
          {p.lugar && <p className="mt-0.5 break-words text-white/85">{/^https?:\/\//i.test(p.lugar) ? <a href={p.lugar} target="_blank" rel="noopener noreferrer" className="underline">Enlace de la videollamada</a> : p.lugar}</p>}
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" aria-expanded={avisos} aria-controls="cita-avisos" onClick={() => setAvisos((v) => !v)} className={`${boton} bg-white text-[#0a2f5c]`}><Bell className="size-5" aria-hidden="true" /> Recordármela</button>
          <button type="button" onClick={onEditar} aria-label="Cambiar la fecha" className="grid size-12 place-items-center rounded-xl bg-white/10 hover:bg-white/20"><Pencil className="size-5" /></button>
        </div>
      </div>
      <div id="cita-avisos" hidden={!avisos} className="ent-sale mt-5 border-t border-white/15 pt-5">
        <div className="flex flex-wrap gap-2.5">
          <a href={enlaceGoogle(p)} target="_blank" rel="noopener noreferrer" className={`${boton} bg-white/10 hover:bg-white/20`}><CalendarDays className="size-5" aria-hidden="true" /> Google Calendar</a>
          <button type="button" onClick={bajar} className={`${boton} bg-white/10 hover:bg-white/20`}><CalendarDays className="size-5" aria-hidden="true" /> iPhone u otro calendario</button>
        </div>
        <p className="mt-3 text-sm text-white/80">El segundo ya trae dos avisos: el día antes y dos horas antes. En Google Calendar, el aviso es el que uses siempre.</p>
      </div>
    </section>
  );
}

function Despues({ p, dias, onOtra }: { p: Prep; dias: number; onOtra: () => void }) {
  return (
    <section className="ent-sale rounded-3xl bg-[#dff5e8] p-5 text-[#0a2f5c] sm:p-7">
      <h2 className="text-balance text-2xl font-extrabold tracking-tight md:text-3xl">Ya pasó tu entrevista{p.empresa ? ` en ${p.empresa}` : ""}</h2>
      <p className="mt-2 max-w-2xl text-lg leading-relaxed">{dias < 4 ? "Si no has dado las gracias, todavía estás a tiempo." : "¿No te han respondido? Es normal escribir y preguntar cómo va el proceso."} Tus historias y tus respuestas siguen aquí para la próxima.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        {dias < 4 ? <Copia texto={gracias(p)} etiqueta="Copiar mensaje de gracias" /> : <Link to="/guardadas" search={{ ver: "postulaciones" } as never} className="inline-flex min-h-11 items-center rounded-xl bg-white px-4 text-sm font-bold">Ver mensaje de seguimiento</Link>}
        <Link to="/consegui-empleo" className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white px-4 text-sm font-bold">Me dieron el empleo</Link>
        <button type="button" onClick={onOtra} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#0a2f5c] px-4 text-sm font-bold text-white"><Plus className="size-4" aria-hidden="true" /> Preparar otra</button>
      </div>
    </section>
  );
}

/* ---------- La hoja ---------- */
function Hoja({ p, ir }: { p: Prep; ir: Ir }) {
  const [copiada, setCopiada] = useState(false), [seguro, setSeguro] = useState(false);
  const pres = p.dichas["g1"], otras = Object.entries(p.dichas).filter(([id, d]) => !["g1", "g7", "g10", "g13", "g14", "g15"].includes(id) && d.t).sort((a, b) => Number(b[1].ok) - Number(a[1].ok)).slice(0, 3).map(([, d]) => d);
  const hist = MOLDES.filter((m) => historiaLista(p.historias[m.id])), cita = p.dia ? `${fechaLarga(p.dia)}${p.hora ? `, ${horaLarga(p.hora)}` : ""}` : "";
  const partes: { t: string; ok: boolean; vacio: string; a: string; boton: string; panel: ReactNode; texto: string }[] = [
    { t: "Mi presentación", ok: !!pres?.t, vacio: "Un minuto sobre ti. Casi siempre es lo primero que piden.", a: "decir:g1", boton: "Practicarla", panel: <p>{pres?.t}</p>, texto: pres?.t ?? "" },
    { t: "Mis historias", ok: hist.length > 0, vacio: "Con dos o tres respondes casi todo.", a: "historias", boton: "Escribir una", panel: <ul className="space-y-3">{hist.map((m) => <li key={m.id}><b>{m.t}.</b> {contar(p.historias[m.id])}</li>)}</ul>, texto: hist.map((m) => `${m.t}: ${contar(p.historias[m.id])}`).join("\n") },
    { t: "Respuestas practicadas", ok: otras.length > 0, vacio: "Practica con Nexa y las mejores quedan aquí.", a: "nexa", boton: "Practicar", panel: <ul className="space-y-3">{otras.map((d) => <li key={d.p}><b>{d.p}</b> {d.t}</li>)}</ul>, texto: otras.map((d) => `${d.p}\n${d.t}`).join("\n\n") },
    { t: "Cuánto voy a pedir", ok: !!p.salario, vacio: "Llega con tu número pensado.", a: "salario", boton: "Calcularlo", panel: <p className="text-xl font-extrabold">{p.salario}</p>, texto: p.salario ?? "" },
    { t: "Lo que voy a preguntar", ok: p.preguntas.length > 0, vacio: "Escoge dos para cuando digan «¿tienes preguntas?».", a: "tuyas", boton: "Escogerlas", panel: <ul className="list-disc space-y-1.5 pl-5">{p.preguntas.map((x) => <li key={x}>{x}</li>)}</ul>, texto: p.preguntas.map((x) => `- ${x}`).join("\n") },
  ];
  const n = partes.filter((x) => x.ok).length, completo = [`Mi hoja para la entrevista`, [p.puesto, p.empresa].filter(Boolean).join(" · "), cita, p.lugar ?? "", "", ...partes.filter((x) => x.ok).flatMap((x) => [x.t.toUpperCase(), x.texto, ""])].filter((x, i, l) => x || l[i - 1]).join("\n").trim();
  const copiar = async () => { try { await navigator.clipboard.writeText(completo); setCopiada(true); contarEntrevista("copio"); window.setTimeout(() => setCopiada(false), 2000); } catch { window.prompt("Copia tu hoja", completo); } };
  // Se imprime una copia puesta al final del documento: así no salen páginas en blanco del resto del sitio.
  const imprimir = () => {
    const h = document.querySelector(".hoja-ent"); if (!h) return;
    const copia = h.cloneNode(true) as HTMLElement, raiz = document.documentElement; copia.classList.add("hoja-copia");
    const quitar = () => { copia.remove(); raiz.removeAttribute("data-imprime-hoja"); window.removeEventListener("afterprint", quitar); };
    document.body.append(copia); raiz.setAttribute("data-imprime-hoja", ""); window.addEventListener("afterprint", quitar); window.print();
  };
  const menor = "inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-bold";
  return (
    <section className="mt-10" aria-labelledby="hoja-t">
      <div className="hoja-ent overflow-hidden rounded-3xl border-2 border-[#d9ccff] bg-white text-[#0a2f5c]">
        <header className="bg-[#d9ccff] px-5 py-5 sm:px-8 sm:py-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 id="hoja-t" className="text-balance text-2xl font-extrabold tracking-tight md:text-3xl">Mi hoja para la entrevista</h2>
            <p className="hoja-no font-bold tabular-nums" aria-live="polite">{n === partes.length ? "Completa" : `${n} de ${partes.length} listas`}</p>
          </div>
          <p className="mt-1 text-[#3a3266]">{[p.puesto, p.empresa, cita].filter(Boolean).join(" · ") || "Se llena sola con lo que practicas. Léela cinco minutos antes de entrar."}</p>
          <div className="hoja-no mt-4 grid grid-cols-5 gap-1.5" aria-hidden="true">{partes.map((x) => <span key={x.t} className={`h-2 rounded-full transition-colors duration-500 ${x.ok ? "bg-[#5b3fc4]" : "bg-white/70"}`} />)}</div>
        </header>
        <ol>
          {partes.map((x) => (
            <li key={x.t} className={`grid gap-x-6 gap-y-2 border-b border-[#ece6ff] px-5 py-5 last:border-0 sm:grid-cols-[13rem_minmax(0,1fr)] sm:px-8 ${x.ok ? "" : "hoja-no sm:items-center"}`}>
              <h3 className="flex items-start gap-2 text-lg font-extrabold leading-snug">{x.ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#0f7a43]" aria-hidden="true" /> : <span aria-hidden="true" className="mt-0.5 size-5 shrink-0 rounded-full border-2 border-[#b9a5f5]" />}<span>{x.t}</span></h3>
              {x.ok ? <div className="min-w-0 break-words leading-relaxed">{x.panel}<button type="button" onClick={() => ir(x.a)} className="hoja-no -ml-1 mt-1 min-h-11 px-1 text-[15px] font-bold text-[#5b3fc4] hover:underline">{x.a === "historias" ? "Ver mis historias" : x.a === "nexa" ? "Practicar más" : x.a.startsWith("decir:") ? "Decirla otra vez" : "Cambiar"}</button></div>
                : <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2.5"><p className="min-w-[12rem] flex-1 text-[#3b4a63]">{x.vacio}</p><button type="button" onClick={() => ir(x.a)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-[#ece6ff] px-4 font-bold hover:bg-[#e0d6ff]">{x.boton} <ArrowRight className="size-4" aria-hidden="true" /></button></div>}
            </li>
          ))}
        </ol>
        <p className="hoja-si border-t border-[#ece6ff] px-8 py-4 text-sm font-semibold">{CONSEJOS_DIA.join(" · ")}<span className="mt-2 block font-normal">Hecha en enlacelaboralrd.com/entrevista</span></p>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        {n > 0 && <>
          <button type="button" onClick={imprimir} className={`${menor} fx-btn bg-[#0a2f5c] text-white`}><Printer className="size-4" aria-hidden="true" /> Imprimir o guardar en PDF</button>
          <a href={`https://wa.me/?text=${encodeURIComponent(completo.slice(0, 3500))}`} target="_blank" rel="noopener noreferrer" className={`${menor} bg-[#ece6ff] text-[#0a2f5c] hover:bg-[#e0d6ff]`}><Send className="size-4" aria-hidden="true" /> Enviármela por WhatsApp</a>
          <button type="button" onClick={() => void copiar()} className={`${menor} bg-[#ece6ff] text-[#0a2f5c] hover:bg-[#e0d6ff]`}>{copiada ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />} {copiada ? "Copiada" : "Copiar"}</button>
        </>}
        <p className="text-sm text-muted-foreground">Se guarda solo en este equipo.</p>
        {(n > 0 || p.dia) && (seguro
          ? <span className="flex items-center gap-1 text-sm font-bold" role="group" aria-label="Confirmar">¿Borrar tu hoja, tus historias y tu fecha? <button type="button" onClick={() => { borrarPrep(); setSeguro(false); }} className="min-h-11 px-2 text-[#a3261a] underline">Sí, borrar</button><button type="button" onClick={() => setSeguro(false)} className="min-h-11 px-2 underline">No</button></span>
          : <button type="button" onClick={() => setSeguro(true)} className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-bold text-muted-foreground hover:underline"><Trash2 className="size-4" aria-hidden="true" /> Borrar todo</button>)}
      </div>
    </section>
  );
}

function Copia({ texto, etiqueta }: { texto: string; etiqueta: string }) {
  const [ok, setOk] = useState(false);
  return <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(texto); setOk(true); contarEntrevista("copio"); window.setTimeout(() => setOk(false), 2000); } catch { window.prompt("Copia el texto", texto); } }} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white px-4 text-sm font-bold">{ok ? <Check className="size-4 text-[#0f7a43]" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />} {ok ? "Copiado" : etiqueta}</button>;
}
