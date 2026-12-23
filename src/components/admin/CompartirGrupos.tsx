import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, Loader2, Search } from "lucide-react";

import { campo, rotulo, Tarjeta } from "@/components/admin/comun";
import { sinTildes } from "@/lib/buscar";
import { filtrarLanding } from "@/lib/empleos";
import { leerMetricas, type FilaMetrica } from "@/lib/espacios-marcas";
import { TIPOS_GRUPO, todosLosGrupos, type Grupo, type TipoGrupo } from "@/lib/grupos";
import { CANALES, DISENOS, marcaEnlace, type Canal, type Diseno } from "@/lib/grupos-enlace";
import { imagenLanding } from "@/lib/og-meta";
import { CANAL_WHATSAPP, SITIO, useVacantes } from "@/lib/vacantes";

const MINIMO = 3; // con menos vacantes no vale la pena llamar a un grupo
const n = (x: number) => x.toLocaleString("es-DO");
type ConTotal = Grupo & { total: number };

const enlaceDe = (g: Grupo, canal: Canal, diseno: Diseno) => `${SITIO}/empleos/${g.landing.slug}?c=${marcaEnlace(canal, diseno)}`;
/** La vista previa se pide a este mismo sitio (en producción es el dominio). Las provincias tienen un solo diseño. */
const imagenDe = (g: Grupo, diseno: Diseno) => imagenLanding(g.landing.slug, undefined, g.tipo === "provincia" ? 1 : diseno).replace(SITIO, "");
const mensajeDe = (g: ConTotal) => `📢 *${g.titulo}*\n${n(g.total)} vacantes publicadas en los últimos 30 días. Aplica gratis, sin crear cuenta.`;

export function CompartirGrupos() {
  const { jobs, cargando, error } = useVacantes();
  const [tipo, setTipo] = useState<TipoGrupo | "todos">("oficio");
  const [busca, setBusca] = useState("");
  const [slug, setSlug] = useState("chofer");
  const [diseno, setDiseno] = useState<Diseno>(1);
  const [canal, setCanal] = useState<Canal>("wa");
  const [editado, setEditado] = useState<Record<string, string>>({});
  const [copiado, setCopiado] = useState<"" | "todo" | "enlace" | "falla">("");
  const [metricas, setMetricas] = useState<FilaMetrica[] | null>(null);
  useEffect(() => { let vivo = true; leerMetricas(30, "canales").then((x) => { if (vivo) setMetricas(x); }, () => undefined); return () => { vivo = false; }; }, []);

  const grupos = useMemo<ConTotal[]>(() => todosLosGrupos().map((g) => ({ ...g, total: filtrarLanding(g.landing, jobs).length })).filter((g) => g.total >= MINIMO).sort((a, b) => b.total - a.total), [jobs]);
  const llegadas = useMemo(() => { const m = new Map<string, number>(); for (const f of metricas ?? []) m.set(f.espacio, (m.get(f.espacio) ?? 0) + f.vistas); return m; }, [metricas]);

  if (error) return <p className="text-muted-foreground">No se pudieron leer las vacantes. Recarga la página.</p>;
  if (cargando || !grupos.length) return <p className="flex items-center gap-2 text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Cargando…</p>;

  const q = sinTildes(busca.trim());
  const lista = grupos.filter((g) => (tipo === "todos" || g.tipo === tipo) && (!q || sinTildes(`${g.nombre} ${g.titulo}`).includes(q)));
  const g = grupos.find((x) => x.landing.slug === slug) ?? grupos[0]!;
  const texto = editado[g.landing.slug] ?? mensajeDe(g);
  const enlace = enlaceDe(g, canal, g.tipo === "provincia" ? 1 : diseno);
  const copiar = async (que: "todo" | "enlace") => {
    try { await navigator.clipboard.writeText(que === "todo" ? `${texto}\n\n${enlace}` : enlace); setCopiado(que); } catch { setCopiado("falla"); }
    setTimeout(() => setCopiado(""), 2500);
  };
  const boton = "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold";
  const conVisitas = [...llegadas].sort((a, b) => b[1] - a[1]).slice(0, 12);

  return (
    <div className="space-y-5">
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Tarjeta titulo="Elige a quién llamar" ayuda="Solo salen los que tienen 3 vacantes o más.">
          <label className="relative block"><span className="sr-only">Buscar un grupo</span><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Chofer, limpieza, Santiago…" className={`${campo} mt-0 pl-9`} /></label>
          <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Tipo de grupo">
            {(["todos", ...Object.keys(TIPOS_GRUPO)] as (TipoGrupo | "todos")[]).map((t) => <button key={t} type="button" aria-pressed={tipo === t} onClick={() => setTipo(t)} className={`min-h-9 rounded-full border px-3 text-sm font-semibold ${tipo === t ? "border-primary bg-primary text-white" : "border-border hover:border-primary"}`}>{t === "todos" ? "Todos" : TIPOS_GRUPO[t]}</button>)}
          </div>
          <ul className="mt-3 max-h-80 space-y-1 overflow-y-auto pr-1 lg:max-h-[34rem]">
            {lista.map((x) => {
              const activo = x.landing.slug === g.landing.slug, v = llegadas.get(x.landing.slug);
              return <li key={x.landing.slug}><button type="button" aria-pressed={activo} onClick={() => setSlug(x.landing.slug)} className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm ${activo ? "bg-secondary font-bold text-primary" : "hover:bg-muted"}`}><span>{x.nombre}{v ? <span className="ml-2 text-xs font-semibold text-success">{n(v)} {v === 1 ? "llegó" : "llegaron"}</span> : null}</span><span className="shrink-0 tabular-nums text-muted-foreground">{n(x.total)}</span></button></li>;
            })}
            {!lista.length && <li className="py-6 text-center text-sm text-muted-foreground">No hay un grupo con ese nombre que tenga 3 vacantes o más.</li>}
          </ul>
        </Tarjeta>

        <Tarjeta titulo={g.titulo}>
          <img key={imagenDe(g, diseno)} src={imagenDe(g, diseno)} width={1200} height={630} alt={`Imagen que saldrá al compartir: ${g.titulo}`} className="aspect-[1200/630] w-full rounded-xl border border-border bg-muted" />
          {g.tipo !== "provincia" && (
            <div className="mt-3 grid grid-cols-4 gap-2" role="group" aria-label="Diseño de la imagen">
              {DISENOS.map((d) => <button key={d.n} type="button" aria-pressed={diseno === d.n} onClick={() => setDiseno(d.n)} className={`rounded-lg border-2 p-0.5 text-xs font-semibold ${diseno === d.n ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:border-border"}`}><img src={imagenDe(g, d.n)} width={1200} height={630} alt="" loading="lazy" className="aspect-[1200/630] w-full rounded-md bg-muted" /><span className="mt-1 block">{d.nombre}</span></button>)}
            </div>
          )}
          <p className={`${rotulo} mt-5`}>¿Dónde lo vas a poner?</p>
          <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Dónde lo vas a poner">
            {(Object.keys(CANALES) as Canal[]).map((c) => <button key={c} type="button" aria-pressed={canal === c} onClick={() => setCanal(c)} className={`min-h-9 rounded-full border px-3 text-sm font-semibold ${canal === c ? "border-primary bg-primary text-white" : "border-border hover:border-primary"}`}>{CANALES[c]}</button>)}
          </div>
          <label className="mt-5 block"><span className={rotulo}>Mensaje</span><textarea rows={3} value={texto} onChange={(e) => setEditado((p) => ({ ...p, [g.landing.slug]: e.target.value }))} className={campo} /></label>
          <p className="mt-2 break-all text-sm font-semibold text-primary">{enlace}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => void copiar("todo")} className={`${boton} bg-primary text-white`}>{copiado === "todo" ? <Check className="size-4" /> : <Copy className="size-4" />}{copiado === "todo" ? "Copiado" : "Copiar mensaje y enlace"}</button>
            <button type="button" onClick={() => void copiar("enlace")} className={`${boton} border border-border hover:border-primary`}>{copiado === "enlace" ? "Copiado" : "Solo el enlace"}</button>
            {canal === "wa" && <a href={CANAL_WHATSAPP} target="_blank" rel="noopener noreferrer" className={`${boton} border border-border hover:border-primary`}>Abrir mi canal</a>}
            <a href={imagenDe(g, diseno)} download={`enlace-${g.landing.slug}.png`} className={`${boton} border border-border hover:border-primary`}><Download className="size-4" /> Imagen</a>
          </div>
          <p role="status" className="mt-2 text-sm text-destructive">{copiado === "falla" ? "No se pudo copiar. Selecciona el enlace y cópialo a mano." : ""}</p>
          <p className="mt-1 text-sm text-muted-foreground">Al pegarlo en WhatsApp, espera a que salga la imagen antes de enviar.</p>
        </Tarjeta>
      </div>

      <Tarjeta titulo="Cuánta gente trajo cada grupo" ayuda="Últimos 30 días. Cuenta solo los enlaces copiados desde aquí, una vez por visita. Tu equipo no cuenta.">
        {!conVisitas.length ? <p className="text-sm text-muted-foreground">{metricas ? "Todavía no hay visitas. Comparte el primero y vuelve en un rato." : "Cargando…"}</p> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead><tr className="border-b border-border text-xs text-muted-foreground"><th scope="col" className="pb-2 text-left">Grupo</th>{(Object.keys(CANALES) as Canal[]).map((c) => <th key={c} scope="col" className="pb-2 pl-3 text-right">{CANALES[c].replace(" de WhatsApp", "")}</th>)}<th scope="col" className="pb-2 pl-3 text-right">Total</th></tr></thead>
            <tbody className="divide-y divide-border">{conVisitas.map(([s, total]) => <tr key={s}><th scope="row" className="py-2 text-left font-semibold">{grupos.find((x) => x.landing.slug === s)?.nombre ?? s}</th>{(Object.keys(CANALES) as Canal[]).map((c) => <td key={c} className="py-2 pl-3 text-right tabular-nums">{n((metricas ?? []).filter((f) => f.espacio === s && f.marca === `canal-${c}`).reduce((a, f) => a + f.vistas, 0))}</td>)}<td className="py-2 pl-3 text-right font-bold tabular-nums">{n(total)}</td></tr>)}</tbody>
          </table></div>
        )}
      </Tarjeta>
    </div>
  );
}
