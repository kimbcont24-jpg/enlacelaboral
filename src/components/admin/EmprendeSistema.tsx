import { Copy, ExternalLink, Loader2, Send, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { TIPOS_CORREO } from "@/lib/correo-emprende";
import { VITRINA_ACTIVA, categoria, conVista, nombreRegistro, nombreSector } from "@/lib/vitrina";
import { Kpi, Tarjeta } from "./comun";

/** Sistema automático de Enlace Emprende (21 dic 2026): radar de LinkedIn, correos, interruptores y lanzamiento. */
const SITIO = "https://enlacelaboralrd.com";
const boton = "inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-semibold hover:border-primary disabled:opacity-50";
const fuerte = "inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50";

export type CasoRadar = { id: string; created_at: string; enlace: string; tipo: "pide" | "ofrece"; categoria: string; sector: string | null; registro: string | null; resumen: string; estado: "pendiente" | "enviado" | "descartado"; enviado_at: string | null };
const hoyRD = (f: string | null) => !!f && new Date(new Date(f).getTime() - 4 * 3600e3).toISOString().slice(0, 10) === new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10);

/** Tres versiones de cada mensaje para no repetir siempre el mismo. */
export function textoRadar(c: Pick<CasoRadar, "tipo" | "categoria">, v: number) {
  const cat = c.categoria === "especializados" ? "seguridad en el trabajo, ingeniería y certificaciones" : categoria(c.categoria).nombre.toLowerCase();
  const u = SITIO + conVista(c.tipo === "pide" ? `/emprende/pedir?c=${c.categoria}` : "/emprende/unete", "1");
  const pide = [
    `Hola. En Enlace Emprende puedes publicar este pedido gratis y te ayudamos a encontrar hasta 3 proveedores de ${cat}. Se llena en unos minutos: ${u}`,
    `Hola. Vi que buscas proveedor. Estamos reuniendo proveedores de ${cat} en Enlace Emprende. Si dejas tu pedido aquí, te enviamos los que encajen, sin costo: ${u}`,
    `Hola. Si todavía estás buscando, en Enlace Emprende puedes decir qué necesitas y para cuándo, y te avisamos cuando haya proveedores que encajen. Es gratis para empresas: ${u}`,
  ];
  const ofrece = [
    `Hola. Vi lo que ofreces. En Enlace Emprende las empresas publican lo que necesitan y se lo enviamos a proveedores de ${cat}. Crear tu ficha es gratis: ${u}`,
    `Hola. Estamos reuniendo proveedores de ${cat} para empresas dominicanas en Enlace Emprende. Los primeros 100 llevan el sello de Fundador. Te inscribes gratis aquí: ${u}`,
    `Hola. Tu servicio puede interesarles a las empresas que usan Enlace Laboral. Crea tu ficha gratis en Enlace Emprende y te avisamos cuando haya un pedido para ti: ${u}`,
  ];
  return (c.tipo === "pide" ? pide : ofrece)[v % 3]!;
}

export function RadarEmprende({ onCambio }: { onCambio?: (n: number) => void }) {
  const [l, setL] = useState<CasoRadar[] | null>(null);
  const [ver, setVer] = useState<CasoRadar["estado"]>("pendiente");
  const [version, setVersion] = useState<Record<string, number>>({});
  const cargar = useCallback(async () => {
    const { data, error } = await supabase.from("emprende_radar" as never).select("*").order("created_at", { ascending: false }).limit(500);
    if (error) toast.error("No se pudo leer el radar");
    setL((data ?? []) as unknown as CasoRadar[]);
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);
  useEffect(() => { if (l) onCambio?.(l.filter((x) => x.estado === "pendiente").length); }, [l, onCambio]);
  async function marcar(c: CasoRadar, estado: CasoRadar["estado"]) {
    const cambio = { estado, enviado_at: estado === "enviado" ? new Date().toISOString() : null };
    const { error } = await supabase.from("emprende_radar" as never).update(cambio as never).eq("id", c.id);
    if (error) { toast.error("No se guardó"); return; }
    setL((x) => (x ?? []).map((y) => (y.id === c.id ? { ...y, ...cambio } : y)));
  }
  if (!l) return <Loader2 className="mx-auto my-10 size-6 animate-spin text-muted-foreground" />;
  const hoy = l.filter((x) => x.estado === "enviado" && hoyRD(x.enviado_at)).length;
  const lista = l.filter((x) => x.estado === ver);
  return (
    <div className="space-y-4">
      <Tarjeta titulo="Personas que piden u ofrecen servicios en LinkedIn" ayuda="Se llena solo. Toca «Copiar y abrir LinkedIn», pega el mensaje y envíalo. LinkedIn no permite que un robot escriba por ti.">
        <div className="grid gap-3 sm:grid-cols-3">
          <Kpi titulo="Por escribir" valor={l.filter((x) => x.estado === "pendiente").length} />
          <Kpi titulo="Enviados hoy" valor={`${hoy} de 10`} tono={hoy >= 10 ? "bien" : "normal"} nota={hoy >= 10 ? "Ya cumpliste por hoy" : undefined} />
          <Kpi titulo="Enviados en 30 días" valor={l.filter((x) => x.estado === "enviado").length} />
        </div>
      </Tarjeta>
      <div className="flex flex-wrap gap-2">{([["pendiente", "Por escribir"], ["enviado", "Enviados"], ["descartado", "Descartados"]] as const).map(([id, t]) => <button key={id} type="button" aria-pressed={ver === id} onClick={() => setVer(id)} className={`rounded-full px-4 py-2 text-sm font-bold ${ver === id ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{t}</button>)}</div>
      {lista.length === 0 && <p className="text-sm text-muted-foreground">Nada aquí por ahora.</p>}
      {lista.map((c, i) => {
        const v = version[c.id] ?? i;
        const texto = textoRadar(c, v);
        return (
          <Tarjeta key={c.id}>
            <p className="text-xs font-bold text-primary">{c.tipo === "pide" ? "Pide un servicio" : "Ofrece un servicio"} · {categoria(c.categoria).corto}</p>
            <p className="mt-1 text-lg font-extrabold">{c.resumen}</p>
            <p className="text-sm text-muted-foreground">{[c.sector && nombreSector(c.sector), c.registro && nombreRegistro(c.registro), `Detectado el ${new Date(c.created_at).toLocaleDateString("es-DO")}`].filter(Boolean).join(" · ")}</p>
            <p className="mt-3 whitespace-pre-wrap break-words rounded-xl bg-muted p-3 text-sm">{texto}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className={fuerte} onClick={() => { window.open(c.enlace, "_blank", "noopener"); void navigator.clipboard.writeText(texto).then(() => toast.success("Mensaje copiado")); }}><Copy className="size-4" /> Copiar y abrir LinkedIn</button>
              {c.estado !== "enviado" && <button type="button" className={boton} onClick={() => void marcar(c, "enviado")}><Send className="size-4" /> Ya lo envié</button>}
              <button type="button" className={boton} onClick={() => setVersion((x) => ({ ...x, [c.id]: v + 1 }))}>Otro texto</button>
              {c.estado === "pendiente" ? <button type="button" className={boton} onClick={() => void marcar(c, "descartado")}><Trash2 className="size-4" /> Descartar</button> : <button type="button" className={boton} onClick={() => void marcar(c, "pendiente")}>Volver a pendientes</button>}
            </div>
          </Tarjeta>
        );
      })}
    </div>
  );
}

type Config = { correos_activos: boolean; auto_publicar: boolean; auto_conectar: boolean; tope_diario: number };
type Correo = { id: string; created_at: string; tipo: string; destinatario: string; estado: string; enviado_at: string | null };
const ESTADO: Record<string, string> = { pendiente: "En espera", enviando: "Saliendo", enviado: "Enviado", error: "Falló", omitido: "No se envió" };

export function CorreosEmprende() {
  const [c, setC] = useState<Config | null>(null);
  const [l, setL] = useState<Correo[]>([]);
  const cargar = useCallback(async () => {
    const [a, b] = await Promise.all([
      supabase.from("emprende_config" as never).select("*").eq("id", 1).single(),
      supabase.from("emprende_correos" as never).select("id,created_at,tipo,destinatario,estado,enviado_at").order("created_at", { ascending: false }).limit(200),
    ]);
    if (a.error) toast.error("No se pudieron leer los ajustes"); else setC(a.data as unknown as Config);
    setL((b.data ?? []) as unknown as Correo[]);
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);
  async function cambiar(k: Partial<Config>) {
    const { error } = await supabase.from("emprende_config" as never).update(k as never).eq("id", 1);
    if (error) { toast.error("No se guardó"); return; }
    setC((x) => (x ? { ...x, ...k } : x)); toast.success("Guardado");
  }
  if (!c) return <Loader2 className="mx-auto my-10 size-6 animate-spin text-muted-foreground" />;
  const espera = l.filter((x) => x.estado === "pendiente").length;
  const Interruptor = ({ k, t, ayuda }: { k: "correos_activos" | "auto_publicar" | "auto_conectar"; t: string; ayuda: string }) => (
    <div className="flex items-center justify-between gap-4 border-t border-border py-3 first:border-0">
      <div><p className="font-bold">{t}</p><p className="text-sm text-muted-foreground">{ayuda}</p></div>
      <button type="button" role="switch" aria-checked={c[k]} aria-label={t} onClick={() => {
        if (k === "correos_activos" && !c.correos_activos && !window.confirm(espera ? `Hay ${espera} correos en espera. Al encender, empiezan a salir. ¿Encender?` : "¿Encender los correos automáticos?")) return;
        void cambiar({ [k]: !c[k] });
      }} className={`relative h-7 w-12 shrink-0 rounded-full transition ${c[k] ? "bg-primary" : "bg-muted-foreground/40"}`}><span className={`absolute top-1 size-5 rounded-full bg-white transition-all ${c[k] ? "left-6" : "left-1"}`} /></button>
    </div>
  );
  return (
    <div className="space-y-4">
      <Tarjeta titulo="Lo que hace solo">
        <Interruptor k="correos_activos" t="Correos automáticos" ayuda={c.correos_activos ? `Encendidos. Salen de 7 a. m. a 9 p. m., hasta ${c.tope_diario} al día.` : "Apagados. Se van guardando, pero no sale ninguno."} />
        <Interruptor k="auto_publicar" t="Publicar fichas completas" ayuda="Salen sin sellos. Las incompletas o dudosas esperan tu aprobación." />
        <Interruptor k="auto_conectar" t="Conectar pedidos con proveedores" ayuda="Busca cada 10 minutos y envía hasta 3 por pedido." />
      </Tarjeta>
      <Tarjeta titulo="Así se ven los correos" ayuda="Con datos inventados. «Enviarme» te lo manda a tu correo, aunque los automáticos estén apagados.">
        <ul className="grid gap-2 sm:grid-cols-2">{TIPOS_CORREO.map((t) => <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 text-sm"><span><b className="block">{t.nombre}</b><span className="text-muted-foreground">{t.cuando}</span></span><span className="flex gap-2"><a href={`/api/emprende-correos/ejemplo?tipo=${t.id}`} target="_blank" rel="noreferrer" className={boton}><ExternalLink className="size-4" /> Ver</a><button type="button" className={boton} onClick={() => void supabase.rpc("emprende_prueba_correo" as never, { p_tipo: t.id } as never).then(({ error }) => (error ? toast.error("No se pudo enviar") : toast.success("En camino a tu correo")))}><Send className="size-4" /> Enviarme</button></span></li>)}</ul>
      </Tarjeta>
      <Tarjeta titulo="Historial" ayuda={`${espera} en espera · ${l.filter((x) => x.estado === "enviado").length} enviados · ${l.filter((x) => x.estado === "error").length} con fallo`}>
        {l.length === 0 ? <p className="text-sm text-muted-foreground">Todavía no hay correos.</p> : (
          <ul className="divide-y divide-border text-sm">{l.slice(0, 60).map((x) => <li key={x.id} className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2"><span className="min-w-0 break-all"><b>{TIPOS_CORREO.find((t) => t.id === x.tipo)?.nombre ?? x.tipo}</b> · {x.destinatario}</span><span className="text-muted-foreground">{ESTADO[x.estado] ?? x.estado} · {new Date(x.enviado_at ?? x.created_at).toLocaleString("es-DO", { dateStyle: "short", timeStyle: "short" })}</span></li>)}</ul>
        )}
      </Tarjeta>
    </div>
  );
}

const PROMO = [
  { t: "LinkedIn", x: "¿Tu empresa necesita un proveedor y terminas preguntando en LinkedIn?\n\nEn Enlace Emprende dices qué necesitas, cuánto y para cuándo, y te enviamos hasta 3 proveedores que encajan. Es gratis para las empresas.\n\n¿Ofreces servicios a empresas? Crea tu ficha gratis. Los primeros 100 llevan el sello de Proveedor fundador.\n\nenlacelaboralrd.com/emprende\n\n#Emprendimiento #Proveedores #GestiónHumana #RepúblicaDominicana" },
  { t: "Instagram", x: "¿Les vendes a empresas? 👀\n\nUniformes, comida, talleres, fotos, mantenimiento, seguridad en el trabajo… En Enlace Emprende las empresas dicen qué necesitan y te avisamos si encajas.\n\nTu ficha es gratis. Los primeros 100 llevan el sello de Proveedor fundador.\n\nEnlace en la bio: enlacelaboralrd.com/emprende\n\n#EmprendedoresRD #EnlaceEmprende #NegociosRD" },
  { t: "WhatsApp", x: "*Nuevo: Enlace Emprende*\n\n• Si tu empresa necesita un proveedor, haz tu pedido y te enviamos hasta 3. Gratis.\n• Si ofreces servicios a empresas, crea tu ficha gratis.\n\nenlacelaboralrd.com/emprende" },
];

export function LanzamientoEmprende({ publicados, pedidos }: { publicados: number; pedidos: number }) {
  const [n, setN] = useState<number | null>(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { void supabase.rpc("emprende_invitar_empresas" as never, { p_enviar: false } as never).then(({ data }) => setN(Number(data ?? 0))); }, []);
  async function invitar() {
    if (!window.confirm(`Se enviará el correo de lanzamiento a ${n} empresas con cuenta en Enlace. ¿Enviar?`)) return;
    setOcupado(true);
    const { data, error } = await supabase.rpc("emprende_invitar_empresas" as never, { p_enviar: true } as never);
    setOcupado(false);
    if (error) toast.error("No se pudo preparar el envío"); else toast.success(`${Number(data)} correos en espera de salir`);
  }
  return (
    <div className="space-y-4">
      <Tarjeta titulo="Cómo vamos para el lanzamiento" ayuda="Plan: abrir el martes 5 de enero. Todo gratis hasta el 31 de marzo.">
        <div className="grid gap-3 sm:grid-cols-3"><Kpi titulo="Proveedores publicados" valor={`${publicados} de 30`} tono={publicados >= 30 ? "bien" : "normal"} /><Kpi titulo="Pedidos" valor={pedidos} /><Kpi titulo="La sección" valor={VITRINA_ACTIVA ? "Pública" : "Oculta"} /></div>
      </Tarjeta>
      <Tarjeta titulo="Textos para anunciarla" ayuda={VITRINA_ACTIVA ? undefined : "Publícalos cuando la sección esté abierta: hoy ese enlace muestra «Muy pronto»."}>
        <div className="grid gap-3 lg:grid-cols-3">{PROMO.map((x) => <div key={x.t} className="flex flex-col rounded-xl border border-border p-3"><p className="font-bold">{x.t}</p><p className="mt-2 flex-1 whitespace-pre-wrap break-words text-sm">{x.x}</p><button type="button" className={`${boton} mt-3 justify-center`} onClick={() => void navigator.clipboard.writeText(x.x).then(() => toast.success("Texto copiado"))}><Copy className="size-4" /> Copiar</button></div>)}</div>
      </Tarjeta>
      <Tarjeta titulo="Correo a las empresas con cuenta" ayuda={`${n ?? "…"} empresas. No incluye a quien pidió no recibir correos.`}>
        <button type="button" className={fuerte} disabled={!VITRINA_ACTIVA || ocupado || !n} onClick={() => void invitar()}><Send className="size-4" /> Enviar a las empresas</button>
        {!VITRINA_ACTIVA && <p className="mt-2 text-sm text-muted-foreground">Se habilita cuando la sección esté abierta.</p>}
      </Tarjeta>
    </div>
  );
}
