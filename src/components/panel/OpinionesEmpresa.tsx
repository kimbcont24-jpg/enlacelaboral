import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Copy, ExternalLink, MessageCircle, MessageSquareQuote, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Estrellas } from "@/components/empresa/Estrellas";
import { btnLinea, btnPrimario, btnTexto, Esqueleto, hoja, Persona, Subtitulo as Titulo } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIAS, TIPOS, cargarOpiniones, mesAno, type Opinion, type OpinionesEmpresa as Datos, type TipoOpinion } from "@/lib/opiniones";
import { primerNombre, telefono, type Candidato } from "@/lib/panel";
import { SITIO } from "@/lib/vacantes";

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
  const { data: datos, error } = useQuery({ queryKey: ["opiniones", slug], enabled: !!slug, queryFn: () => cargarOpiniones(slug!) });

  if (isLoading || (slug && !datos && !error)) return <Esqueleto filas={2} />;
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
        <section className={`${hoja} grid gap-x-10 gap-y-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_20rem]`} aria-label="Todavía no hay opiniones">
          <div>
            <h3 className="text-xl font-extrabold">Todavía nadie ha opinado de {p.empresa.nombre}</h3>
            <p className="mt-2 max-w-xl text-[15px] text-muted-foreground">Quien aplicó contigo puede contar cómo lo trataron. Revisamos cada opinión antes de publicarla y aquí la respondes en público. Nunca sale el nombre de la persona.</p>
          </div>
          <div><p className="text-[15px] font-bold">Lo que califican de tu proceso</p><ul className="mt-1.5 space-y-1 text-[15px] text-muted-foreground">{CATEGORIAS.proceso.map((c) => <li key={c.k} className="flex items-center justify-between gap-3">{c.t}<Estrellas valor={0} /></li>)}</ul></div>
        </section>
      )}
      {datos && datos.opiniones.length > 0 && <Resumen datos={datos} />}
      <ul className="grid items-start gap-4 lg:grid-cols-2">
        {(datos?.opiniones ?? []).map((o) => <Responder key={o.id} o={o} slug={slug} />)}
      </ul>
      <PedirOpinion slug={slug} />
    </div>
  );
}

/** Cómo te ven, en una línea por tipo de opinión. El promedio sale en tu página desde cinco opiniones: antes no sería justo para nadie. */
function Resumen({ datos }: { datos: Datos }) {
  const sinResponder = datos.opiniones.filter((o) => !o.respuesta).length;
  const tipos = (["proceso", "trabajo"] as TipoOpinion[]).filter((t) => datos.resumen[t].total > 0);
  return (
    <section aria-label="Cómo te ven" className={`${hoja} divide-y divide-border`}>
      {tipos.map((t) => {
        const r = datos.resumen[t];
        const cats = r.categorias ? CATEGORIAS[t].filter((c) => r.categorias![c.k] != null) : [];
        return (
          <div key={t} className="flex flex-wrap items-center gap-x-8 gap-y-3 p-5">
            <div className="min-w-52"><p className="font-extrabold">{TIPOS[t].titulo}</p><p className="text-[15px] text-muted-foreground">{r.total === 1 ? "1 opinión" : `${r.total} opiniones`}{r.recomienda != null && `, ${Math.round(r.recomienda)}% lo recomienda`}</p></div>
            {r.promedio != null ? <p className="flex items-center gap-2.5"><span className="text-3xl font-extrabold leading-none tracking-tight">{r.promedio.toFixed(1)}</span><Estrellas valor={r.promedio} size={20} /></p> : <p className="max-w-md text-[15px] text-muted-foreground">El promedio sale en tu página cuando haya 5. {5 - r.total === 1 ? "Falta 1" : `Faltan ${Math.max(1, 5 - r.total)}`}.</p>}
            {cats.length > 0 && <ul className="flex flex-1 flex-wrap gap-x-6 gap-y-1 text-[15px]">{cats.map((c) => <li key={c.k}>{c.t} <strong>{Number(r.categorias![c.k]).toFixed(1)}</strong></li>)}</ul>}
          </div>
        );
      })}
      {sinResponder > 0 && <p className="px-5 py-3.5 text-[15px]"><strong>{sinResponder === 1 ? "1 opinión espera tu respuesta." : `${sinResponder} opiniones esperan tu respuesta.`}</strong> <span className="text-muted-foreground">Agradece y cuenta qué vas a mejorar.</span></p>}
    </section>
  );
}

/** A quién pedírsela: gente que de verdad pasó por el proceso, haya quedado o no. */
function PedirOpinion({ slug }: { slug: string }) {
  const p = usePanel();
  const url = `${SITIO}/empresa/${slug}#calificaciones`;
  const marca = "Le pediste su opinión";
  const xs = p.candidatos.filter((c) => (c.etapa === "contratado" || (!!c.entrevista_at && new Date(c.entrevista_at).getTime() < Date.now()))).slice(0, 4);
  const copiar = async () => { try { await navigator.clipboard.writeText(url); toast.success("Enlace copiado"); } catch { toast.error("No se pudo copiar"); } };
  const pedir = (c: Candidato) => {
    const tel = telefono(c.contacto), texto = `Hola ${primerNombre(c.nombre)}, te escribe ${p.empresa.nombre}. Pasaste por nuestro proceso para ${p.puesto(c.vacante_id)} y nos ayudaría saber cómo te fue, lo bueno y lo que podemos mejorar. Tu nombre no sale: ${url}`;
    if (p.demo) toast(`Con tu cuenta, aquí se abre ${tel ? "WhatsApp" : "tu correo"} con el mensaje listo para enviar.`);
    else if (tel) window.open(`https://wa.me/${tel}?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
    else window.location.href = `mailto:${c.contacto}?subject=${encodeURIComponent(`¿Cómo te fue con ${p.empresa.nombre}?`)}&body=${encodeURIComponent(texto)}`;
    void p.actualizar(c, {}, { tipo: "mensaje", texto: marca });
  };
  return (
    <section aria-label="Pedir una opinión" className={`${hoja} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3"><div className="max-w-xl"><h3 className="text-lg font-extrabold">Pídele su opinión a quien pasó por tu proceso</h3><p className="mt-1 text-[15px] text-muted-foreground">También a quien no quedó: cómo lo trataste es lo que otros quieren saber antes de aplicar.</p></div><button type="button" onClick={() => void copiar()} className={btnLinea}><Copy className="size-5" aria-hidden="true" /> Copiar el enlace</button></div>
      {xs.length > 0 && <ul className="mt-3 divide-y divide-border">{xs.map((c) => <li key={c.id} className="flex items-center gap-x-3 py-3"><button type="button" onClick={() => p.abrir(c.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left"><Persona nombre={c.nombre} /><span className="min-w-0"><span className="block truncate font-bold">{c.nombre}</span><span className="block truncate text-sm text-muted-foreground">{c.etapa === "contratado" ? "Quedó en" : "Pasó por la entrevista de"} {p.puesto(c.vacante_id)}</span></span></button>{c.historial.some((h) => h.texto === marca) ? <span className="text-[15px] font-semibold text-muted-foreground">Ya se la pediste</span> : <button type="button" onClick={() => pedir(c)} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-[15px] font-bold text-[#15803d] hover:bg-[#15803d]/10"><MessageCircle className="size-5 max-sm:hidden" aria-hidden="true" /> Pedírsela</button>}</li>)}</ul>}
    </section>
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
