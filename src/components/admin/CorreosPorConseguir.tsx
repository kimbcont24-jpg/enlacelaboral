/** «Consígueme el correo»: vacantes que no se publicaron porque falta el correo de reclutamiento de la empresa. */
import { useState } from "react";
import { CheckCircle2, ExternalLink, Loader2, MailSearch, Search } from "lucide-react";
import { toast } from "sonner";

import { campo, haceDesde } from "@/components/admin/comun";
import { mensajeError, rpc, useSinCorreo, type SinCorreo } from "@/lib/centro-robots";
import { cn } from "@/lib/utils";

type Pend = SinCorreo["pendientes"][number];
const buscarEn = (e: string) => `https://www.google.com/search?q=${encodeURIComponent(`"${e}" República Dominicana reclutamiento correo vacante`)}`;

export function CorreosPorConseguir() {
  const { data, isError, refetch } = useSinCorreo();
  const [q, setQ] = useState("");
  const [todas, setTodas] = useState(false);
  if (isError) return <p className="rounded-2xl border border-border p-6 text-sm">No se pudo abrir la lista. <button type="button" onClick={() => void refetch()} className="font-bold text-primary hover:underline">Intentar otra vez</button></p>;
  if (!data) return <div className="flex justify-center py-20"><Loader2 className="size-6 animate-spin text-primary" aria-label="Cargando" /></div>;
  const t = q.trim().toLowerCase();
  const lista = data.pendientes.filter((p) => !t || `${p.empresa} ${p.puestos.map((x) => x.puesto).join(" ")}`.toLowerCase().includes(t));
  const total = data.pendientes.reduce((a, p) => a + p.n, 0);
  const descartar = async (p: Pend) => {
    try {
      await rpc("sin_correo_descartar", { p_clave: p.clave, p_empresa: p.empresa }); await refetch();
      toast.success(`${p.empresa} no vuelve a salir aquí.`, { duration: 8000, action: { label: "Deshacer", onClick: () => void rpc("sin_correo_descartar", { p_clave: p.clave, p_empresa: p.empresa, p_deshacer: true }).then(() => refetch()) } });
    } catch (e) { toast.error(mensajeError(e, "No se pudo guardar.")); }
  };
  return (
    <div className="space-y-6">
      <p className="max-w-3xl text-sm text-muted-foreground">{total ? <><strong className="text-foreground">{total} vacantes de {data.pendientes.length} empresas</strong> esperan por un correo de reclutamiento. Escríbelo una vez: el robot lo usa en su próxima vuelta para publicar las que sigan abiertas, y ya no te lo vuelve a pedir.</> : "Cuando un robot encuentre vacantes de una empresa sin correo, saldrán aquí."}</p>
      {data.pendientes.length > 6 && <label className="relative block max-w-md"><span className="sr-only">Buscar</span><Search className="pointer-events-none absolute left-3 top-1/2 mt-0.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar empresa o puesto…" className={cn(campo, "pl-9")} /></label>}
      {!data.pendientes.length && <div className="rounded-2xl border border-dashed border-border p-10 text-center"><MailSearch className="mx-auto size-10 text-success" aria-hidden="true" /><p className="mt-3 text-lg font-extrabold">Ningún correo pendiente</p></div>}
      <ul className="grid gap-3 lg:grid-cols-2">{lista.slice(0, todas || t ? undefined : 20).map((p) => <Empresa key={p.clave} p={p} onListo={() => void refetch()} onDescartar={() => void descartar(p)} />)}</ul>
      {!todas && !t && lista.length > 20 && <button type="button" onClick={() => setTodas(true)} className="font-bold text-primary hover:underline">Ver las {lista.length - 20} restantes</button>}
      {data.conseguidos.length > 0 && (
        <section><h2 className="mb-2 text-base font-extrabold">Correos que ya conseguiste</h2>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">{data.conseguidos.map((c) => (
            <li key={c.clave} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm"><CheckCircle2 className="size-4 text-success" aria-hidden="true" /><strong>{c.empresa}</strong><span className="min-w-0 break-all">{c.correo}</span><span className="text-muted-foreground sm:ml-auto">{c.publicadas ? `${c.publicadas} publicadas` : ""}{c.publicadas && c.esperan ? " · " : ""}{c.esperan ? `${c.esperan} en espera del robot` : ""}{!c.publicadas && !c.esperan ? `guardado ${haceDesde(c.at)}` : ""}</span></li>))}</ul></section>
      )}
    </div>
  );
}

function Empresa({ p, onListo, onDescartar }: { p: Pend; onListo: () => void; onDescartar: () => void }) {
  const [correo, setCorreo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const guardar = async () => {
    setOcupado(true);
    try { await rpc("sin_correo_guardar", { p_clave: p.clave, p_empresa: p.empresa, p_correo: correo }); toast.success(`Correo de ${p.empresa} guardado.`); onListo(); }
    catch (e) { toast.error(mensajeError(e, "No se pudo guardar el correo.")); } finally { setOcupado(false); }
  };
  return (
    <li className="flex flex-col rounded-2xl border border-border bg-surface p-5">
      <div className="flex items-start justify-between gap-3"><h2 className="text-base font-extrabold leading-snug">{p.empresa}</h2><span className="shrink-0 rounded-full bg-[#fff4d6] px-2.5 py-1 text-xs font-bold text-[#6b4a00]">{p.n} {p.n === 1 ? "vacante" : "vacantes"}</span></div>
      <ul className="mt-2 flex-1 space-y-0.5 text-sm text-muted-foreground">{p.puestos.slice(0, 4).map((x, i) => <li key={i}>{x.enlace ? <a href={x.enlace} target="_blank" rel="noopener noreferrer" className="hover:text-primary hover:underline">{x.puesto}</a> : x.puesto}{x.provincia ? `, ${x.provincia}` : ""}</li>)}{p.n > 4 && <li>y {p.n - 4} más</li>}</ul>
      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); void guardar(); }}>
        <label className="min-w-0 flex-1"><span className="sr-only">Correo de {p.empresa}</span><input type="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} placeholder="reclutamiento@empresa.com" autoComplete="off" className={cn(campo, "mt-0")} /></label>
        <button type="submit" disabled={ocupado || !correo.trim()} className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-50">{ocupado ? <Loader2 className="size-4 animate-spin" aria-label="Guardando" /> : "Guardar"}</button>
      </form>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold"><a href={buscarEn(p.empresa)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">Buscarlo en Google <ExternalLink className="size-3.5" aria-hidden="true" /></a><button type="button" onClick={onDescartar} className="text-muted-foreground hover:text-destructive">No me interesa esta empresa</button></div>
    </li>
  );
}
