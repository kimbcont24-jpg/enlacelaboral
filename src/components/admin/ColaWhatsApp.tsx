/** Cola de WhatsApp: un mensaje a la vez, ya escrito. Nada sale solo: Kim lo abre y toca enviar. */
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, Copy, Loader2, MessageCircle, SkipForward } from "lucide-react";
import { toast } from "sonner";

import { campo, haceDesde, type TabId } from "@/components/admin/comun";
import { mensajeError, rpc, useCola, type Cola } from "@/lib/centro-robots";
import { mensajeCandidatos, whatsapp } from "@/lib/panel-admin";
import { cn } from "@/lib/utils";

type Item = { clave: string; quien: string; porque: string; telefono: string | null; correo: string | null; texto: string; tipo: string };
const nombreDe = (n: string | null) => (n ?? "").trim().split(/\s+/)[0] ?? "";
function armar(c: Cola): Item[] {
  return [
    ...c.borradores.map((b) => {
      const t = b.titulos.filter(Boolean) as string[], uno = t.length === 1;
      return { clave: b.clave, tipo: "Confirmar vacante", quien: b.nombre || "Contacto", telefono: b.telefono, correo: null, porque: `Destraba ${uno ? "1 vacante" : `${t.length} vacantes`}. ${b.duda ?? ""}`.trim(),
        texto: `Hola${nombreDe(b.nombre) ? `, ${nombreDe(b.nombre)}` : ""}. Le escribimos de Enlace Laboral RD por ${uno ? "la vacante que nos envió" : "las vacantes que nos envió"}: ${t.join(", ")}. Antes de ${uno ? "publicarla" : "publicarlas"} necesitamos confirmar qué empresa o negocio contrata. Si prefiere que salga como confidencial, el nombre no se publica: solo lo usamos para verificar. ¿Nos lo puede confirmar? Gracias.` };
    }),
    ...c.empresas.map((e) => ({ clave: e.clave, tipo: "Candidatos sin respuesta", quien: e.nombre, telefono: e.telefono, correo: e.correo, porque: `${e.n} ${e.n === 1 ? "candidato espera" : "candidatos esperan"}; el más antiguo, ${haceDesde(e.desde)}.${e.ultimo ? ` Le escribiste ${haceDesde(e.ultimo)}.` : ""}`, texto: mensajeCandidatos(e) })),
  ];
}

export function ColaWhatsApp({ onIr }: { onIr: (t: TabId) => void }) {
  const { data, isError, refetch } = useCola();
  const [i, setI] = useState(0); const [texto, setTexto] = useState(""); const [abierto, setAbierto] = useState(false); const [ocupado, setOcupado] = useState(false);
  const lista = data ? armar(data) : [];
  const con = lista.filter((x) => whatsapp(x.telefono)), sin = lista.filter((x) => !whatsapp(x.telefono));
  const actual = con[Math.min(i, con.length - 1)];
  useEffect(() => { setTexto(actual?.texto ?? ""); setAbierto(false); }, [actual?.clave]); // eslint-disable-line react-hooks/exhaustive-deps
  if (isError) return <p className="rounded-2xl border border-border p-6 text-sm">No se pudo abrir la cola. <button type="button" onClick={() => void refetch()} className="font-bold text-primary hover:underline">Intentar otra vez</button></p>;
  if (!data) return <div className="flex justify-center py-20"><Loader2 className="size-6 animate-spin text-primary" aria-label="Cargando" /></div>;
  const marcar = async (clave: string, estado: "enviado" | "saltado") => {
    setOcupado(true);
    try {
      await rpc("cola_marcar", { p_clave: clave, p_estado: estado }); setI(0); await refetch();
      toast.success(estado === "enviado" ? "Anotado. Va el siguiente." : "Lo dejamos para mañana.", { action: { label: "Deshacer", onClick: () => void rpc("cola_marcar", { p_clave: clave, p_estado: "deshacer" }).then(() => refetch()) } });
    } catch (e) { toast.error(mensajeError(e, "No se pudo guardar.")); } finally { setOcupado(false); }
  };
  const copiar = async (t: string) => { try { await navigator.clipboard.writeText(t); toast.success("Mensaje copiado."); } catch { toast.error("No se pudo copiar."); } };
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">Nada se envía solo. WhatsApp se abre con el mensaje escrito y tú tocas enviar.{data.enviados_hoy ? ` Hoy llevas ${data.enviados_hoy}.` : ""}</p>
      {actual ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <article className="rounded-3xl border border-border bg-surface p-6" aria-live="polite">
            <p className="text-sm font-bold text-primary">{actual.tipo}</p>
            <h2 className="mt-1 text-2xl font-extrabold leading-tight">{actual.quien}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{actual.porque}</p>
            <label className="mt-4 block text-sm font-semibold">Mensaje<textarea rows={7} value={texto} onChange={(e) => setTexto(e.target.value)} className={cn(campo, "leading-relaxed")} /></label>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={whatsapp(actual.telefono, texto)!} target="_blank" rel="noopener noreferrer" onClick={() => setAbierto(true)} className={cn("inline-flex min-h-12 items-center gap-2 rounded-xl px-5 text-sm font-bold", abierto ? "border border-border" : "bg-[#15803d] text-white")}><MessageCircle className="size-4" aria-hidden="true" />{abierto ? "Abrir otra vez" : "Abrir WhatsApp"}</a>
              {abierto && <button type="button" disabled={ocupado} onClick={() => void marcar(actual.clave, "enviado")} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#15803d] px-5 text-sm font-bold text-white disabled:opacity-50"><CheckCircle2 className="size-4" aria-hidden="true" />Ya lo envié, siguiente</button>}
              <button type="button" disabled={ocupado} onClick={() => void marcar(actual.clave, "saltado")} className="inline-flex min-h-12 items-center gap-2 rounded-xl px-4 text-sm font-bold hover:bg-muted disabled:opacity-50"><SkipForward className="size-4" aria-hidden="true" />Mañana</button>
            </div>
          </article>
          <section><h2 className="mb-2 text-base font-extrabold">En la cola <span className="font-semibold text-muted-foreground">{con.length}</span></h2>
            <ol className="overflow-hidden divide-y divide-border rounded-2xl border border-border bg-surface">{con.map((x, k) => <li key={x.clave}><button type="button" aria-current={x.clave === actual.clave} onClick={() => setI(k)} className={cn("w-full px-4 py-3 text-left text-sm hover:bg-muted", x.clave === actual.clave && "bg-primary/10")}><strong className="block">{x.quien}</strong><span className="text-muted-foreground">{x.tipo}</span></button></li>)}</ol></section>
        </div>
      ) : <div className="rounded-2xl border border-dashed border-border p-10 text-center"><CheckCircle2 className="mx-auto size-10 text-success" aria-hidden="true" /><p className="mt-3 text-lg font-extrabold">No queda nadie por escribir</p><p className="mt-1 text-sm text-muted-foreground">Una empresa vuelve a salir a los 7 días si sigue sin responder a sus candidatos.</p></div>}
      {sin.length > 0 && <section><h2 className="mb-2 text-base font-extrabold">Sin teléfono</h2><ul className="divide-y divide-border rounded-2xl border border-border bg-surface">{sin.map((x) => <li key={x.clave} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm"><div className="min-w-0 flex-1 basis-56"><strong>{x.quien}</strong><p className="text-muted-foreground">{x.porque}</p>{x.correo && <p className="break-all">{x.correo}</p>}</div><button type="button" onClick={() => void copiar(x.texto)} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border px-3 font-bold hover:border-primary"><Copy className="size-4" aria-hidden="true" />Copiar mensaje</button><button type="button" disabled={ocupado} onClick={() => void marcar(x.clave, "enviado")} className="min-h-10 rounded-xl px-3 font-bold text-primary hover:bg-muted">Ya le escribí</button></li>)}</ul></section>}
      {data.reclutadores > 0 && <button type="button" onClick={() => onIr("avisosrec")} className="flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-4 text-left text-sm hover:border-primary"><span><strong>{data.reclutadores} reclutadores por avisar en LinkedIn.</strong> <span className="text-muted-foreground">Esos van por LinkedIn, en su propia lista.</span></span><ArrowRight className="size-4 text-primary" aria-hidden="true" /></button>}
    </div>
  );
}
