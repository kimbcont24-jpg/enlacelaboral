import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Plus, Save, Trash2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Interruptor, Tarjeta, campo, haceDesde, rotulo } from "@/components/admin/comun";
import { BarraAviso } from "@/components/site/AvisoGlobal";
import { usePanel } from "@/components/admin/Inicio";
import { CONTROLES, MAX_MENSAJES_AVISO, useControles, useGuardarControl, type ClaveControl, type MensajeAviso } from "@/lib/controles";
import { MAX_TARJETAS, elegirPortada, esAliada, portadaPorDefecto, useGuardarPortada, usePortada, type ConfigPortada, type Motivo } from "@/lib/portada";
import { leerMetricas } from "@/lib/espacios-marcas";
import { useVacantes } from "@/lib/vacantes";

const N8N = "https://kimberlycontreras.app.n8n.cloud/workflow/";

type Auto = { clave?: ClaveControl; nombre: string; cuando: string; que: string; ultima: "correo" | "avisos_pedidos" | "renovaciones" | "hojas" | "redes" | "alertas" | null; n8n?: string };

const AUTOMATIZACIONES: Auto[] = [
  { clave: "ctl_avisos_pedidos", nombre: "Aviso de pedidos de CV", cuando: "Cada 15 min, de 7 a. m. a 11 p. m.", que: "Te envía un correo por cada pedido nuevo.", ultima: "avisos_pedidos", n8n: "fA5yCn0pb3ryygjE" },
  { clave: "ctl_renovar", nombre: "Renovar vacantes con un clic", cuando: "Todos los días, 9 a. m.", que: "Avisa a la empresa 5 días antes de que venza su vacante.", ultima: "renovaciones", n8n: "T9Tgx74kr8V0AvxY" },
  { clave: "ctl_hojas", nombre: "Hojas de Google", cuando: "Todos los días, 6:30 a. m.", que: "Actualiza, agrega y cierra vacantes según las hojas conectadas.", ultima: "hojas", n8n: "8hpXDNFr979z33es" },
  { clave: "ctl_redes", nombre: "Compartir en Telegram", cuando: "Cada 30 min", que: "Publica en @enlacelaboral solo las vacantes cuya empresa autorizó compartirlas.", ultima: "redes" },
  { nombre: "Correo → borradores", cuando: "Cada hora", que: "Convierte los correos recibidos en borradores para revisar.", ultima: "correo" },
  { nombre: "Alertas a suscriptores", cuando: "Todos los días: 8:52 a. m. (el sitio, por Resend/Brevo) y 3:47 p. m. (Zoho)", que: "Envía las vacantes nuevas a quienes crearon una alerta: Estado el mismo día; los demás, un resumen cada 2 o 3 días.", ultima: "alertas" },
  { nombre: "Piezas diarias (Instagram y WhatsApp)", cuando: "Todos los días, 7:30 a. m.", que: "Te manda las imágenes y textos de las vacantes nuevas. Solo llega si hubo nuevas.", ultima: null, n8n: "QhRsBPKHTFPyz5sx" },
];

function FilaInterruptor({ clave, titulo, ayuda, extra }: { clave: ClaveControl; titulo: string; ayuda: string; extra?: React.ReactNode }) {
  const { activos } = useControles();
  const guardar = useGuardarControl();
  const [pidiendo, setPidiendo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const activo = activos[clave];

  const poner = async (v: boolean) => {
    setGuardando(true);
    const ok = await guardar(clave, v ? "on" : "off");
    setGuardando(false);
    setPidiendo(false);
    if (ok) toast.success(v ? `${titulo}: encendido` : `${titulo}: en pausa`); else toast.error("No se pudo guardar el cambio");
  };

  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{titulo} <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${activo ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>{activo ? "Encendido" : "En pausa"}</span></p>
        <p className="mt-0.5 text-sm text-muted-foreground">{ayuda}</p>
        {extra}
      </div>
      {pidiendo ? (
        <div className="flex items-center gap-2 text-sm">
          <span className="font-semibold">¿Pausar?</span>
          <Button size="sm" variant="destructive" disabled={guardando} onClick={() => void poner(false)}>Sí, pausar</Button>
          <Button size="sm" variant="outline" onClick={() => setPidiendo(false)}>No</Button>
        </div>
      ) : (
        <Interruptor activo={activo} etiqueta={titulo} deshabilitado={guardando} onCambio={(v) => (v ? void poner(true) : setPidiendo(true))} />
      )}
    </div>
  );
}

const mensajeVacio: MensajeAviso = { texto: "", etiqueta: "", enlace: "", boton: "" };
const ETIQUETAS = ["NUEVO", "OFERTA", "GRATIS", "HOY", "ÚLTIMOS DÍAS", "IMPORTANTE"];

function AvisoSitio() {
  const { aviso } = useControles();
  const guardar = useGuardarControl();
  const [mensajes, setMensajes] = useState<MensajeAviso[]>([{ ...mensajeVacio }]);
  const [tipo, setTipo] = useState<"info" | "alerta">("alerta");
  const [visible, setVisible] = useState(false);
  const [hasta, setHasta] = useState("");
  const [vivos, setVivos] = useState(true);
  const [listo, setListo] = useState(false);
  useEffect(() => {
    if (!listo && (aviso.mensajes.length || aviso.visible)) {
      setMensajes(aviso.mensajes.length ? aviso.mensajes.map((m) => ({ ...m })) : [{ ...mensajeVacio }]);
      setTipo(aviso.tipo); setVisible(aviso.visible); setHasta(aviso.hasta); setVivos(aviso.vivos); setListo(true);
    }
  }, [aviso, listo]);

  const cambiar = (n: number, campoM: keyof MensajeAviso, valor: string) => setMensajes((ms) => ms.map((m, k) => (k === n ? { ...m, [campoM]: valor } : m)));
  const mover = (n: number, d: -1 | 1) => setMensajes((ms) => { const c = [...ms]; const k = n + d; if (k < 0 || k >= c.length) return ms; [c[n], c[k]] = [c[k], c[n]]; return c; });
  const llenos = mensajes.filter((m) => m.texto.trim().length >= 3).map((m) => ({ texto: m.texto.trim().slice(0, 200), etiqueta: m.etiqueta.trim().slice(0, 14), enlace: m.enlace.trim().slice(0, 300), boton: m.boton.trim().slice(0, 24) }));

  const aplicar = async (mostrar: boolean) => {
    if (mostrar && !llenos.length && !vivos) return void toast.error("Escribe al menos un mensaje o enciende los mensajes vivos.");
    const malo = llenos.find((m) => m.enlace && !/^(\/|https?:\/\/)/i.test(m.enlace));
    if (mostrar && malo) return void toast.error(`El enlace «${malo.enlace}» debe empezar con / (página del sitio) o con https://`);
    const r = await Promise.all([
      guardar("aviso_mensajes", JSON.stringify(llenos)),
      guardar("aviso_texto", llenos[0]?.texto ?? ""),
      guardar("aviso_tipo", tipo),
      guardar("aviso_hasta", hasta),
      guardar("aviso_vivos", vivos ? "on" : "off"),
      guardar("ctl_aviso", mostrar ? "on" : "off"),
    ]);
    if (r.every(Boolean)) { setVisible(mostrar); toast.success(mostrar ? "Aviso publicado en todo el sitio" : "Aviso quitado"); } else toast.error("No se pudo guardar el aviso");
  };

  return (
    <Tarjeta titulo="Aviso para todo el sitio" ayuda="La barra de arriba de todas las páginas. Tus mensajes salen mezclados con los vivos, que el sitio escribe solo con los números del momento. Para resaltar algo, ponlo entre **dos asteriscos**.">
      <div className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3">
        <div><p className="font-semibold">Mensajes vivos</p><p className="mt-0.5 text-sm text-muted-foreground">Vacantes de hoy, primer empleo, sueldos, trabajo desde casa, CV y más. Cambian cada día y según la página. Guarda para aplicar el cambio.</p></div>
        <Interruptor activo={vivos} etiqueta="Mensajes vivos" onCambio={setVivos} />
      </div>
      <div className="space-y-3">
        {mensajes.map((m, n) => (
          <div key={n} className="rounded-xl border border-border bg-muted/30 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Mensaje {n + 1}</p>
              <div className="flex items-center gap-1">
                <Button size="sm" variant="ghost" disabled={n === 0} onClick={() => mover(n, -1)} aria-label="Subir"><ArrowUp /></Button>
                <Button size="sm" variant="ghost" disabled={n === mensajes.length - 1} onClick={() => mover(n, 1)} aria-label="Bajar"><ArrowDown /></Button>
                {mensajes.length > 1 && <Button size="sm" variant="ghost" onClick={() => setMensajes((ms) => ms.filter((_, k) => k !== n))} aria-label="Quitar mensaje"><Trash2 /></Button>}
              </div>
            </div>
            <label className="block"><span className={rotulo}>Texto (máximo 200 letras)</span><input className={campo} maxLength={200} value={m.texto} onChange={(e) => cambiar(n, "texto", e.target.value)} placeholder="Ej. Publica tu vacante gratis y llega a miles de candidatos" /></label>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              <label className="block"><span className={rotulo}>Etiqueta (opcional)</span><input className={campo} maxLength={14} list="etiquetas-aviso" value={m.etiqueta} onChange={(e) => cambiar(n, "etiqueta", e.target.value.toUpperCase())} placeholder="NUEVO" /></label>
              <label className="block"><span className={rotulo}>Enlace del botón (opcional)</span><input className={campo} maxLength={300} value={m.enlace} onChange={(e) => cambiar(n, "enlace", e.target.value)} placeholder="/empresas o https://…" /></label>
              <label className="block"><span className={rotulo}>Texto del botón</span><input className={campo} maxLength={24} value={m.boton} onChange={(e) => cambiar(n, "boton", e.target.value)} placeholder="Ver más" disabled={!m.enlace.trim()} /></label>
            </div>
          </div>
        ))}
        <datalist id="etiquetas-aviso">{ETIQUETAS.map((e) => <option key={e} value={e} />)}</datalist>
        {mensajes.length < MAX_MENSAJES_AVISO && <Button variant="outline" size="sm" onClick={() => setMensajes((ms) => [...ms, { ...mensajeVacio }])}><Plus /> Agregar otro mensaje</Button>}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block"><span className={rotulo}>Estilo</span><select className={campo} value={tipo} onChange={(e) => setTipo(e.target.value as "info" | "alerta")}><option value="alerta">Amarillo (llama la atención)</option><option value="info">Azul (informativo)</option></select></label>
        <label className="block"><span className={rotulo}>Se quita solo el (opcional)</span><input type="date" className={campo} value={hasta} onChange={(e) => setHasta(e.target.value)} /></label>
      </div>
      {hasta && <p className="mt-1 text-xs text-muted-foreground">Tus mensajes dejan de verse al terminar ese día; los vivos siguen. Bórralo si quieres que se queden hasta que los quites tú.</p>}

      {llenos.length > 0 && (
        <div className="mt-4">
          <p className={rotulo}>Así se ve (en vivo)</p>
          <div className="overflow-hidden rounded-xl border border-border"><BarraAviso mensajes={llenos} tipo={tipo} vistaPrevia /></div>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button onClick={() => void aplicar(true)}><Save /> {visible ? "Guardar cambios" : "Publicar aviso"}</Button>
        {visible && <Button variant="outline" onClick={() => void aplicar(false)}>Quitar aviso</Button>}
        <span className="text-sm text-muted-foreground">{visible ? "Ahora se ve en el sitio." : "Ahora no se ve."}</span>
      </div>
      <ResultadosAviso />
    </Tarjeta>
  );
}

/** Qué mensajes funcionan: cuántas visitas lo vieron y cuántas lo tocaron en 30 días. */
function ResultadosAviso() {
  const { data } = useQuery({ queryKey: ["aviso-resultados"], queryFn: () => leerMetricas(30, "avisos"), staleTime: 60_000, retry: false });
  if (!data?.length) return <p className="mt-4 text-sm text-muted-foreground">Aquí verás qué mensajes toca más la gente, en cuanto haya visitas contadas.</p>;
  const suma = new Map<string, { v: number; c: number }>();
  for (const f of data) { const s = suma.get(f.espacio) ?? { v: 0, c: 0 }; s.v += f.vistas; s.c += f.clics; suma.set(f.espacio, s); }
  const filas = [...suma].sort((a, b) => b[1].c - a[1].c || b[1].v - a[1].v);
  return (
    <div className="mt-5">
      <p className={rotulo}>Qué mensajes funcionan (últimos 30 días)</p>
      <table className="mt-1 w-full text-sm">
        <thead><tr className="border-b border-border text-left text-muted-foreground"><th className="py-1.5 font-semibold">Mensaje</th><th className="py-1.5 text-right font-semibold">Lo vieron</th><th className="py-1.5 text-right font-semibold">Lo tocaron</th><th className="py-1.5 text-right font-semibold">%</th></tr></thead>
        <tbody>{filas.map(([id, s]) => <tr key={id} className="border-b border-border/60"><td className="py-1.5">{id.startsWith("kim-") ? `Tuyo: ${id.slice(4).replace(/-/g, " ")}…` : id.replace(/-/g, " ")}</td><td className="py-1.5 text-right tabular-nums">{s.v}</td><td className="py-1.5 text-right tabular-nums">{s.c}</td><td className="py-1.5 text-right tabular-nums">{s.v ? `${((s.c / s.v) * 100).toFixed(1)}%` : "–"}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

function PortadaVacantes() {
  const { config, aliadasAMano, cargando } = usePortada();
  const guardarPortada = useGuardarPortada();
  const { jobs } = useVacantes();
  const [minimo, setMinimo] = useState(String(portadaPorDefecto.minimo));
  const [buscar, setBuscar] = useState("");
  const [guardando, setGuardando] = useState(false);
  useEffect(() => { if (!cargando) setMinimo(String(config.minimo)); }, [cargando, config.minimo]);

  const guardar = async (c: ConfigPortada, aviso: string) => {
    setGuardando(true);
    const ok = await guardarPortada(c);
    setGuardando(false);
    if (ok) toast.success(aviso); else toast.error("No se pudo guardar el cambio");
  };

  const porId = new Map(jobs.map((j) => [j.id, j]));
  const ahora = elegirPortada(jobs, config, aliadasAMano);
  const aliadasQueCalifican = jobs.filter((j) => esAliada(j, aliadasAMano) && j.salarioMin >= config.minimo).length;
  const q = buscar.trim().toLowerCase();
  const encontradas = q.length < 2 ? [] : jobs.filter((j) => !config.fijas.includes(j.id) && `${j.titulo} ${j.empresa}`.toLowerCase().includes(q)).slice(0, 8);
  const llenas = config.fijas.length >= MAX_TARJETAS;
  const etiqueta: Record<Motivo, string> = { fija: "Fijada por ti", aliada: "Aliada con buen salario", relleno: "Relleno automático" };

  return (
    <Tarjeta titulo="Vacantes al inicio de la página" ayuda="Las 3 tarjetas grandes al lado del buscador. Primero salen las que fijes aquí; después, si el automático está encendido, las de empresas aliadas con salario desde el mínimo.">
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Subir solas las aliadas que pagan bien <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${config.auto ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>{config.auto ? "Encendido" : "Apagado"}</span></p>
            <p className="mt-0.5 text-sm text-muted-foreground">Cuando una empresa aliada publica (o nos envía) una vacante con salario desde el mínimo, sube sola al inicio. Hoy califican <strong>{aliadasQueCalifican}</strong>.</p>
          </div>
          <Interruptor activo={config.auto} etiqueta="Subir aliadas al inicio" deshabilitado={guardando} onCambio={(v) => void guardar({ ...config, auto: v }, v ? "Automático encendido" : "Automático apagado: solo salen las fijadas y las de siempre")} />
        </div>

        <div className="flex flex-wrap items-end gap-2">
          <label className="block w-48"><span className={rotulo}>Salario mínimo (RD$)</span><input className={campo} inputMode="numeric" value={minimo} onChange={(e) => setMinimo(e.target.value.replace(/\D/g, ""))} /></label>
          <Button variant="outline" disabled={guardando || !Number(minimo) || Number(minimo) === config.minimo} onClick={() => void guardar({ ...config, minimo: Number(minimo) }, `Mínimo guardado: RD$${Number(minimo).toLocaleString("es-DO")}`)}><Save /> Guardar mínimo</Button>
        </div>

        <div>
          <p className={rotulo}>Fijadas por ti ({config.fijas.length} de {MAX_TARJETAS})</p>
          {config.fijas.length === 0 && <p className="mt-1 text-sm text-muted-foreground">No has fijado ninguna. Búscala abajo y tócala para ponerla al inicio.</p>}
          <ul className="mt-2 space-y-2">
            {config.fijas.map((id, i) => {
              const j = porId.get(id);
              return (
                <li key={id} className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-sm">
                  <span className="min-w-0"><strong>{i + 1}.</strong> {j ? <>{j.titulo} · <span className="text-muted-foreground">{j.empresa}{j.salario ? ` · ${j.salario}` : ""}</span></> : <span className="text-muted-foreground">Ya no está publicada (no se muestra)</span>}</span>
                  <span className="flex shrink-0 gap-1">
                    {i > 0 && <Button size="sm" variant="ghost" disabled={guardando} onClick={() => { const f = [...config.fijas]; [f[i - 1], f[i]] = [f[i]!, f[i - 1]!]; void guardar({ ...config, fijas: f }, "Orden guardado"); }}>Subir</Button>}
                    <Button size="sm" variant="outline" disabled={guardando} onClick={() => void guardar({ ...config, fijas: config.fijas.filter((x) => x !== id) }, "Quitada del inicio")}>Quitar</Button>
                  </span>
                </li>
              );
            })}
          </ul>
          <label className="mt-3 block"><span className={rotulo}>Buscar vacante para fijar</span><input className={campo} value={buscar} disabled={llenas} onChange={(e) => setBuscar(e.target.value)} placeholder={llenas ? "Ya tienes 3 fijadas: quita una para poner otra" : "Puesto o empresa…"} /></label>
          {encontradas.length > 0 && (
            <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
              {encontradas.map((j) => (
                <li key={j.id}>
                  <button className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-muted" disabled={guardando} onClick={() => { setBuscar(""); void guardar({ ...config, fijas: [...config.fijas, j.id] }, "Fijada al inicio"); }}>
                    <span className="min-w-0">{j.titulo} · <span className="text-muted-foreground">{j.empresa}{j.salario ? ` · ${j.salario}` : ""}</span></span>
                    <span className="shrink-0 font-semibold text-primary">Fijar</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <p className={rotulo}>Así se ve ahora</p>
          <ol className="mt-2 space-y-1 text-sm">
            {ahora.map(({ job, motivo }, i) => (
              <li key={job.id}><strong>{i + 1}.</strong> {job.titulo} · <span className="text-muted-foreground">{job.empresa}{job.salario ? ` · ${job.salario}` : ""}</span> <span className={`ml-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${motivo === "relleno" ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"}`}>{etiqueta[motivo]}</span></li>
            ))}
          </ol>
          <a href="/" target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Ver el inicio <ExternalLink className="size-3" /></a>
        </div>
      </div>
    </Tarjeta>
  );
}

export function Control() {
  const panel = usePanel();
  const u = panel.data?.ultimas;
  return (
    <div className="space-y-6">
      <Tarjeta titulo="Recepción" ayuda="Decide si el sitio acepta vacantes y pedidos. Se aplica en el servidor, no solo en la pantalla.">
        <div className="space-y-5">
          {CONTROLES.filter((c) => c.clave === "ctl_empresas" || c.clave === "ctl_pedidos").map((c) => (<FilaInterruptor key={c.clave} clave={c.clave} titulo={c.titulo} ayuda={c.ayuda} />))}
        </div>
      </Tarjeta>

      <PortadaVacantes />

      <Tarjeta titulo="Automatizaciones" ayuda="Pausar una no la borra: sigue corriendo, pero el sitio no le entrega trabajo hasta que la vuelvas a encender. Todos los demás robots están en Hoy → Centro de robots.">
        <div className="space-y-5 divide-y divide-border">
          {AUTOMATIZACIONES.map((a, i) => (
            <div key={a.nombre} className={i ? "pt-5" : ""}>
              {a.clave ? (
                <FilaInterruptor
                  clave={a.clave}
                  titulo={a.nombre}
                  ayuda={`${a.que} ${a.cuando.replace(/\.$/, "")}.`}
                  extra={<p className="mt-1 text-xs text-muted-foreground">Última actividad: <strong>{a.ultima ? haceDesde(u?.[a.ultima]) : "—"}</strong>{a.n8n && <> · <a href={N8N + a.n8n} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-primary hover:underline">Abrir en n8n <ExternalLink className="size-3" /></a></>}</p>}
                />
              ) : (
                <div>
                  <p className="font-semibold">{a.nombre}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{a.que} {a.cuando.replace(/\.$/, "")}.</p>
                  <p className="mt-1 text-xs text-muted-foreground">Última actividad: <strong>{a.ultima ? haceDesde(u?.[a.ultima]) : "—"}</strong>{a.n8n && <> · <a href={N8N + a.n8n} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-primary hover:underline">Abrir en n8n <ExternalLink className="size-3" /></a></>}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </Tarjeta>

      <AvisoSitio />
    </div>
  );
}
