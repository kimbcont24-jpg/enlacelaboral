import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ExternalLink, MessageSquareQuote, ShieldCheck, Star } from "lucide-react";
import { toast } from "sonner";

import { Calificaciones } from "@/components/empresa/Calificaciones";
import { Estrellas } from "@/components/empresa/Estrellas";
import { btnPrimario, btnTexto, Esqueleto, hoja, Subtitulo as Titulo } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { supabase } from "@/integrations/supabase/client";
import { TIPOS, cargarOpiniones, mesAno, type Opinion } from "@/lib/opiniones";

/** Panel de empresa: lo que opinan de ella y responder en público (solo empresas verificadas). */
export function OpinionesEmpresa() {
  const p = usePanel();
  const { data: slug, isLoading } = useQuery({
    queryKey: ["mi-empresa-slug"],
    queryFn: async () => {
      const { data } = await supabase.rpc("mi_empresa_slug" as never);
      return (data as string | null) ?? null;
    },
  });
  const { data: datos } = useQuery({ queryKey: ["opiniones", slug], enabled: !!slug, queryFn: () => cargarOpiniones(slug!) });

  if (isLoading) return <Esqueleto filas={2} />;
  if (!slug) return (
    <div>
      <Titulo titulo="Opiniones de tu empresa" sub="Lo que dicen quienes aplicaron o trabajaron con ustedes." />
      <p className={`${hoja} flex gap-3 p-5 text-[15px]`}><ShieldCheck className="size-5 shrink-0 text-[#1557c4]" /> {p.empresa.verificada ? "Tu página todavía no está unida a las opiniones. Escríbenos a info@enlacelaboralrd.com y la unimos." : "Cuando verifiquemos tu empresa (RNC y contacto real), aquí verás las opiniones publicadas y podrás responderlas en público. Completa tus datos en «Página y datos» para que sea más rápido."}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <Titulo titulo="Opiniones de tu empresa" sub="Responder con respeto y rapidez mejora tu imagen ante los candidatos.">
        <a href={p.demo ? "/empresas-claras" : `/empresa/${slug}`} target="_blank" rel="noreferrer" className={btnTexto}>Ver mi página <ExternalLink className="size-4" aria-hidden="true" /></a>
      </Titulo>
      {datos && datos.opiniones.length === 0 && (
        <p className="flex gap-3 rounded-2xl border border-dashed border-[#14213a]/20 p-5 text-[15px] text-muted-foreground"><Star className="size-5 shrink-0 text-[#f5a700]" /> Todavía no hay opiniones publicadas. Cuando alguien opine y lo aprobemos, aparecerá aquí para que puedas responder.</p>
      )}
      <ul className="space-y-4">
        {(datos?.opiniones ?? []).map((o) => <Responder key={o.id} o={o} slug={slug} />)}
      </ul>
      {datos && datos.opiniones.length > 0 && (
        <div className="rounded-3xl border border-border bg-surface p-6"><Calificaciones datos={datos} nombre="tu empresa" onOpinar={() => toast("Las empresas no pueden calificarse a sí mismas.")} /></div>
      )}
    </div>
  );
}

function Responder({ o, slug }: { o: Opinion; slug: string }) {
  const qc = useQueryClient();
  const [texto, setTexto] = useState(o.respuesta ?? "");
  const [abierto, setAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);

  async function guardar() {
    setGuardando(true);
    const { error } = await supabase.rpc("responder_opinion" as never, { p_id: o.id, p_texto: texto } as never);
    setGuardando(false);
    if (error) { toast.error(error.message.startsWith("Podrás responder") ? error.message : "No se pudo guardar la respuesta.", error.message.startsWith("Podrás responder") ? { description: "Son 72 horas de espera después de unir el perfil, para que la empresa real pueda avisarnos si algo no cuadra." } : undefined); return; }
    toast.success(texto.trim() ? "Respuesta publicada" : "Respuesta quitada");
    setAbierto(false);
    void qc.invalidateQueries({ queryKey: ["opiniones", slug] });
  }

  return (
    <li className={`${hoja} p-5`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Estrellas valor={o.estrellas} />
        <span className="text-[15px] text-muted-foreground">{TIPOS[o.tipo].corto}, {mesAno(o.fecha)}</span>
      </div>
      {o.titulo && <p className="mt-2 font-bold">{o.titulo}</p>}
      {o.positivo && <p className="mt-1 text-[15px]"><b className="text-[#0f7a43]">Lo bueno:</b> {o.positivo}</p>}
      {o.mejorar && <p className="mt-1 text-[15px]"><b className="text-[#b45309]">Por mejorar:</b> {o.mejorar}</p>}
      {o.respuesta && !abierto && (
        <div className="mt-3 rounded-xl bg-secondary p-4 text-[15px]"><p className="flex items-center gap-1.5 font-bold"><MessageSquareQuote className="size-4 text-[#1557c4]" /> Tu respuesta</p><p className="mt-1">{o.respuesta}</p></div>
      )}
      {abierto ? (
        <div className="mt-3">
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={600} rows={3} className="w-full rounded-xl border border-[#14213a]/20 bg-surface px-3.5 py-3 text-base outline-none focus:border-[#1d6ff2] focus:ring-2 focus:ring-[#1d6ff2]/20" placeholder="Agradece, explica qué están mejorando y evita discutir. Se publica con el nombre de tu empresa." />
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={() => void guardar()} disabled={guardando} className={btnPrimario}>{guardando ? "Guardando…" : "Publicar respuesta"}</button>
            <button type="button" onClick={() => setAbierto(false)} className="min-h-11 px-3 text-[15px] font-semibold text-muted-foreground hover:text-foreground">Cancelar</button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setAbierto(true)} className={`${btnTexto} mt-1`}>{o.respuesta ? "Editar respuesta" : "Responder en público"}</button>
      )}
    </li>
  );
}
