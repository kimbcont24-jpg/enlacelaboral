import { useMemo, useState } from "react";
import { BadgeCheck, CircleCheckBig, Copy, Loader2, MessageCircle, Megaphone } from "lucide-react";
import { toast } from "sonner";

import { campo, Kpi, rotulo, Tarjeta } from "@/components/admin/comun";
import { claveEmpresa, CLASES, empresasDeHoy, VIAS_TXT, type Clase, type Empresa, type Pieza } from "@/lib/disenos-panel";
import { fraseDeHoy, mensajeParaEmpresa, rondaEmpresas } from "@/lib/frases-compartir";
import { CANALES, type Canal } from "@/lib/grupos-enlace";
import { haceCuanto, marcarCompartido, type Historia } from "@/lib/grupos-panel";
import { SITIO } from "@/lib/vacantes";

/** Motor de promoción de empresas (24 dic 2026): quién es quién, a quién promocionar hoy y qué mandarle a cada una. */
const n = (x: number) => x.toLocaleString("es-DO");
const pastilla = (on: boolean) => `min-h-9 rounded-full border px-3 text-sm font-semibold ${on ? "border-primary bg-primary text-white" : "border-border bg-surface hover:border-primary"}`;
const boton = "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-bold";
const linea = `${boton} border border-border hover:border-primary`;
async function copiar(texto: string, listo: string) { try { await navigator.clipboard.writeText(texto); toast.success(listo); } catch { toast.error("No se pudo copiar. Ábrela y copia el texto a mano."); } }
async function marcar(e: Empresa, canal: Canal, luego: () => void) { try { await marcarCompartido(`e-${e.slug}`, canal); toast.success(`Anotado: ${e.nombre}, ${CANALES[canal]}.`); luego(); } catch { toast.error("No se pudo anotar. Prueba otra vez."); } }

/** Qué relación tiene la empresa con Enlace, en palabras. */
export function EtiquetasEmpresa({ e, trajo = 0 }: { e: Empresa; trajo?: number }) {
  const et: [string, string][] = [];
  if (e.aliada) et.push(["Aliada", "bg-[#ffc83d] text-[#0a2f5c]"]);
  else if (e.porVerificar) et.push(["Cuenta por verificar", "bg-[#fff6db] text-[#6b4a00]"]);
  if (e.vias.length) et.push([VIAS_TXT[(["cuenta", "formulario", "envio"] as const).find((v) => e.vias.includes(v))!], "bg-success/12 text-success"]);
  if (e.consultora) et.push(["Consultora", "bg-muted text-foreground"]);
  if (e.sector === "publico") et.push(["Del Estado", "bg-[#0a2f5c] text-white"]);
  if (e.nuevas) et.push([`${n(e.nuevas)} ${e.nuevas === 1 ? "nueva" : "nuevas"}`, "bg-primary/10 text-primary"]);
  if (trajo) et.push([`Trajo ${n(trajo)}`, "bg-primary text-white"]);
  if (!et.length) return null;
  return <span className="mt-1.5 flex flex-wrap gap-1">{et.map(([t, c]) => <span key={t} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${c}`}>{t === "Aliada" && <BadgeCheck className="size-3" aria-hidden="true" />}{t}</span>)}</span>;
}

export function MotorEmpresas({ lista, clasificadas, cargando, clase, elegir, canal, historia, piezas, abrir, alMarcar }: { lista: Empresa[]; clasificadas: boolean; cargando: boolean; clase: Clase | "todas"; elegir: (c: Clase | "todas") => void; canal: Canal; historia: Map<string, Historia>; piezas: Pieza[]; abrir: (e: Empresa) => void; alMarcar: () => void }) {
  const cuenta = useMemo(() => new Map(CLASES.map((c) => [c.id, lista.filter(c.es).length])), [lista]);
  const hoy = useMemo(() => empresasDeHoy(lista, historia), [lista, historia]);
  const [ocupada, setOcupada] = useState("");
  if (cargando) return <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Clasificando las empresas…</p>;
  if (!clasificadas) return <p role="alert" className="rounded-xl bg-[#fff6db] p-3 text-sm font-semibold text-[#6b4a00]">No se pudo leer quiénes son aliadas. Recarga la página. Mientras tanto, abajo están todas sin clasificar.</p>;

  const de = (s: string) => historia.get(claveEmpresa(s));
  const mejor = lista.map((e) => [e, de(e.slug)?.llegaron ?? 0] as const).sort((a, b) => b[1] - a[1])[0];
  const piezaDe = (e: Empresa) => { const suyas = piezas.filter((p) => p.emp?.slug === e.slug); return suyas.find((p) => p.modelo === (e.aliada ? 3 : 2)) ?? suyas[0]; };
  const c = CLASES.find((x) => x.id === clase);
  const conVacantes = c ? lista.filter((e) => c.es(e) && e.total > 0) : [];
  // La misma dirección que lleva cada tarjeta: con el diseño de aliada cuando le toca.
  const ronda = c?.ronda && conVacantes.length > 1 ? rondaEmpresas(c.ronda, conVacantes.map((e) => ({ nombre: e.nombre, total: e.total, enlace: piezaDe(e)?.enlace(canal) ?? `${SITIO}/empresa/${e.slug}` })), canal) : "";

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi titulo="Aliadas" valor={n(cuenta.get("aliadas")!)} nota="Con cuenta verificada" tono="bien" onClick={() => elegir("aliadas")} />
        <Kpi titulo="Publican directo" valor={n(cuenta.get("directo")!)} nota="Nos dieron sus vacantes" onClick={() => elegir("directo")} />
        <Kpi titulo="Por despertar" valor={n(cuenta.get("despertar")!)} nota="Confiaron, hoy sin vacantes" tono={cuenta.get("despertar") ? "ojo" : "normal"} onClick={() => elegir("despertar")} />
        <Kpi titulo="La que más trajo" valor={<span className="text-xl leading-tight">{mejor?.[1] ? mejor[0].nombre : "—"}</span>} nota={mejor?.[1] ? `${n(mejor[1])} visitas en 90 días` : "Empieza a contar hoy"} />
      </div>

      {hoy.length > 0 && (
        <Tarjeta titulo="Promociona hoy" ayuda="Tres que ya confían en Enlace y una que atrae público. Al marcarlas, pasan 7 días antes de repetirse.">
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {hoy.map(({ e, motivo }) => { const p = piezaDe(e); return p && (
              <li key={e.slug} className="flex min-w-0 flex-col rounded-xl border border-border p-2">
                <button type="button" onClick={() => abrir(e)} className="group block w-full flex-1 text-left">
                  <img src={p.mini} width={480} height={252} alt="" loading="lazy" decoding="async" className="aspect-[480/252] w-full rounded-lg bg-muted" />
                  <span className="mt-2 block text-sm font-bold leading-tight group-hover:text-primary">{e.nombre}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{motivo}</span>
                </button>
                <button type="button" onClick={() => void copiar(fraseDeHoy(p.frases(canal, p.enlace(canal)), e.slug).texto, "Mensaje copiado. Pégalo y comparte.")} className={`${boton} mt-2 w-full bg-primary text-white`}><Copy className="size-4" aria-hidden="true" /> Copiar con frase</button>
                <button type="button" disabled={ocupada === e.slug} onClick={() => { setOcupada(e.slug); void marcar(e, canal, alMarcar).finally(() => setOcupada("")); }} className={`${boton} mt-1.5 w-full bg-[#ffc83d] text-[#0a2f5c] disabled:opacity-60`}><CircleCheckBig className="size-4" aria-hidden="true" /> Ya la compartí</button>
              </li>); })}
          </ul>
        </Tarjeta>
      )}

      <section>
        <h2 className="text-base font-extrabold">¿Qué empresas quieres ver?</h2>
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Clase de empresa">
          <button type="button" aria-pressed={clase === "todas"} onClick={() => elegir("todas")} className={pastilla(clase === "todas")}>Todas ({n(lista.length)})</button>
          {CLASES.filter((x) => cuenta.get(x.id)).map((x) => <button key={x.id} type="button" aria-pressed={clase === x.id} onClick={() => elegir(x.id)} className={pastilla(clase === x.id)}>{x.nombre} ({n(cuenta.get(x.id)!)})</button>)}
        </div>
        {c && <p className="mt-2 text-sm text-muted-foreground">{c.que}</p>}
      </section>

      {ronda && <Ronda key={`${clase}-${canal}`} texto={ronda} canal={canal} cuantas={Math.min(5, conVacantes.length)} />}
    </div>
  );
}

function Ronda({ texto, canal, cuantas }: { texto: string; canal: Canal; cuantas: number }) {
  const [t, setT] = useState(texto);
  const wa = canal === "wa" || canal === "es" || canal === "gr";
  return (
    <Tarjeta titulo="Promociónalas juntas" ayuda={`Un solo mensaje con ${cuantas} de esta clase. Mañana salen otras.`}>
      <label className="block"><span className={rotulo}>Mensaje listo (puedes cambiarlo)</span><textarea rows={8} value={t} onChange={(e) => setT(e.target.value)} className={campo} /></label>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => void copiar(t, "Mensaje copiado. Pégalo y comparte.")} className={`${boton} bg-primary text-white`}><Copy className="size-4" aria-hidden="true" /> Copiar mensaje</button>
        {wa && <a href={`https://wa.me/?text=${encodeURIComponent(t)}`} target="_blank" rel="noopener noreferrer" className={linea}><MessageCircle className="size-4" aria-hidden="true" /> Enviar por WhatsApp</a>}
      </div>
    </Tarjeta>
  );
}

/** Dentro de cada empresa: anotar que se compartió y el mensaje para que ella misma lo comparta. */
export function ParaLaEmpresa({ e, canal, h, alMarcar }: { e: Empresa; canal: Canal; h: Historia | undefined; alMarcar: () => void }) {
  const relacion = e.aliada || e.porVerificar ? "aliada" : e.vias.length ? "directo" : "ninguna";
  const [t, setT] = useState(() => mensajeParaEmpresa(e.nombre, e.total, `${SITIO}/empresa/${e.slug}`, relacion, e.persona));
  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-border pt-4">
        <button type="button" onClick={() => void marcar(e, canal, alMarcar)} className={`${boton} bg-[#ffc83d] text-[#0a2f5c]`}><CircleCheckBig className="size-4" aria-hidden="true" /> Ya la compartí</button>
        <p className="min-w-0 flex-1 basis-48 text-sm text-muted-foreground">{haceCuanto(h?.ultimo ?? "")}{h?.llegaron ? ` · trajo ${n(h.llegaron)} visitas` : ""}.</p>
      </div>
      <div className="mt-4 rounded-xl bg-muted p-4">
        <p className="flex items-center gap-2 font-extrabold"><Megaphone className="size-4 text-primary" aria-hidden="true" /> {relacion === "ninguna" ? "Invítala a sumarse" : e.total ? "Pídele que lo comparta" : "Invítala a publicar otra vez"}</p>
        <p className="mt-1 text-sm text-muted-foreground">Mensaje para la empresa. No sale solo: lo envías tú.{e.telefono ? "" : " No tenemos su WhatsApp: cópialo y mándalo por donde le hables."}</p>
        <label className="mt-2 block"><span className="sr-only">Mensaje para {e.nombre}</span><textarea rows={8} value={t} onChange={(x) => setT(x.target.value)} className={campo} /></label>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => void copiar(t, "Mensaje copiado.")} className={`${linea} bg-surface`}><Copy className="size-4" aria-hidden="true" /> Copiar</button>
          {e.telefono && <a href={`https://wa.me/${e.telefono}?text=${encodeURIComponent(t)}`} target="_blank" rel="noopener noreferrer" className={`${boton} bg-[#128c43] text-white`}><MessageCircle className="size-4" aria-hidden="true" /> Escribirle por WhatsApp</a>}
        </div>
      </div>
    </>
  );
}
