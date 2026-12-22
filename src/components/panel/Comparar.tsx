import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Copy, FileText, MessageCircle, Minus, MoreHorizontal, Star, UserPlus, X } from "lucide-react";
import { toast } from "sonner";

import { btnLinea, btnPrimario, btnTexto, btnWhats, EtapaPill, Estrellas, fijarFondo, Menu, Persona } from "@/components/panel/comun";
import { usePanel } from "@/components/panel/contexto";
import { leerAplicacion, type Aplicacion } from "@/components/panel/Hoja";
import { nota1 } from "@/lib/evaluacion";
import { imprimirTerna, type FilaTerna } from "@/lib/hojas-imprimir";
import { marcaDe } from "@/lib/motivar-empresas";
import { cuandoEs, etapaDe, evaluacionDe, type Candidato } from "@/lib/panel";
import { textoRespuesta } from "@/lib/preguntas";
import { useAhora } from "@/lib/reloj";

const MAX = 4;
type Reco = { quien: string; razon: string };
const guardada = (vac: string): Reco => { try { return { quien: "", razon: "", ...(JSON.parse(localStorage.getItem(`terna-${vac}`) ?? "{}") as Partial<Reco>) }; } catch { return { quien: "", razon: "" }; } };
/** El último trabajo, corto, para que quepa en una celda. */
const ultimo = (a: Aplicacion) => { const e = a.cv?.experiencia[0]; return e ? `${e.que}${e.cuando ? ` (${e.cuando})` : ""}` : a.cv?.puesto ?? ""; };

/**
 * Finalistas lado a lado: lo que pide la vacante, lo que respondieron y cómo les fue en la entrevista, en las mismas filas.
 * De aquí sale la terna para gerencia (hoja tamaño carta o mensaje de WhatsApp). En celular cada persona es una hoja que se desliza.
 */
export function Comparar({ ids, onCambiar, onCerrar }: { ids: string[]; onCambiar: (ids: string[]) => void; onCerrar: () => void }) {
  const p = usePanel();
  const ahora = useAhora();
  const caja = useRef<HTMLDivElement>(null);
  const xs = ids.map((id) => p.candidatos.find((c) => c.id === id)).filter((c): c is Candidato => !!c).slice(0, MAX);
  const vac = xs[0]?.vacante_id ?? "";
  const v = p.vacante(vac);
  const [reco, setReco] = useState<Reco>(() => guardada(vac));
  const leidas = useMemo(() => new Map(xs.map((c) => [c.id, leerAplicacion(c, p.vacante(c.vacante_id))])), [xs, p]);
  const evals = xs.map((c) => evaluacionDe(c));
  const otros = p.candidatos.filter((c) => c.vacante_id === vac && !ids.includes(c.id) && ["revision", "entrevista", "nuevo"].includes(c.etapa)).sort((a, b) => (b.puntaje ?? 0) - (a.puntaje ?? 0) || b.etapa.localeCompare(a.etapa)).slice(0, 8);

  useEffect(() => { if (vac && !p.demo) try { localStorage.setItem(`terna-${vac}`, JSON.stringify(reco)); } catch { /* sin almacenamiento */ } }, [reco, vac, p.demo]);
  useEffect(() => {
    toast.dismiss();
    const foco = document.activeElement as HTMLElement | null, soltar = fijarFondo();
    caja.current?.focus({ preventScroll: true });
    const f = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector('[role="menu"]')) onCerrar(); };
    document.addEventListener("keydown", f);
    return () => { soltar(); document.removeEventListener("keydown", f); foco?.focus?.({ preventScroll: true }); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (!xs.length) onCerrar(); }, [xs.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // Las mismas filas para todos: requisitos, preguntas de la vacante, competencias de la guía y lo demás.
  const requisitos = [...new Set(xs.flatMap((c) => { const k = leidas.get(c.id)?.k; return k ? [...k.ok, ...k.falta] : []; }))].slice(0, 10);
  const preguntas = [...new Map(xs.flatMap((c) => (c.respuestas ?? []).map((r) => [r.id, r.texto] as const))).entries()];
  const competencias = [...new Set(evals.flatMap((e) => e?.respuestas.filter((r) => r.n).map((r) => r.c) ?? []))];
  const mejor = Math.max(0, ...evals.map((e) => e?.media ?? 0));
  const elegida = xs.findIndex((c) => c.id === reco.quien);

  const grupos: { t: string; filas: (FilaTerna & { ver?: (c: Candidato, i: number) => React.ReactNode })[] }[] = [
    { t: "Entrevista", filas: [
      { t: "Resultado", celdas: evals.map((e) => ({ nota: e?.media ?? null })), ver: (c, i) => { const e = evals[i]; return e ? <span className={`text-[1.7rem] font-extrabold leading-none tracking-tight ${e.media === mejor ? "text-[#5b21b6]" : ""}`}>{nota1(e.media)} <span className="text-sm font-semibold text-muted-foreground">de 5</span></span> : <button type="button" onClick={() => { onCerrar(); p.entrevistar(c); }} className="min-h-9 text-left font-bold text-[#5b21b6] underline-offset-4 hover:underline">{c.entrevista_at && new Date(c.entrevista_at).getTime() > ahora ? `Tiene cita ${cuandoEs(c.entrevista_at, ahora)}` : "Hacer la entrevista con guía"}</button>; } },
      ...competencias.map((k) => ({ t: k, celdas: evals.map((e) => ({ texto: String(e?.respuestas.find((r) => r.c === k)?.n ?? 0) })), ver: (_: Candidato, i: number) => { const n = evals[i]?.respuestas.find((r) => r.c === k)?.n ?? 0; return n ? <span className="flex items-center gap-2.5"><span className="flex flex-1 gap-1" aria-hidden="true">{[1, 2, 3, 4, 5].map((x) => <span key={x} className={`h-2 flex-1 rounded-full ${x <= n ? "bg-[#7c3aed]" : "bg-[#14213a]/10"}`} />)}</span><span className="text-sm font-bold tabular-nums">{n}<span className="sr-only"> de 5</span></span></span> : <Nada />; } })),
    ] },
    { t: "Lo que pide la vacante", filas: requisitos.map((r) => ({ t: r, celdas: xs.map((c) => { const k = leidas.get(c.id)?.k; return { si: k ? k.ok.includes(r) : null, texto: k ? (k.ok.includes(r) ? "Lo menciona" : "No lo menciona") : undefined }; }) })) },
    { t: "Lo que respondieron", filas: preguntas.map(([id, t]) => ({ t, celdas: xs.map((c) => { const r = (c.respuestas ?? []).find((x) => x.id === id); return r ? { si: r.ok !== false, texto: textoRespuesta(r) } : { si: null }; }) })) },
    { t: "Quién es", filas: [
      { t: "Último trabajo", celdas: xs.map((c) => ({ texto: ultimo(leidas.get(c.id)!) || undefined })) },
      { t: "Formación", celdas: xs.map((c) => ({ texto: leidas.get(c.id)!.cv?.formacion.slice(0, 2).join("\n") || undefined })) },
      ...(xs.some((c) => c.nota) ? [{ t: "Nota del equipo", celdas: xs.map((c) => ({ texto: c.nota ?? undefined })) }] : []),
      ...(evals.some((e) => e?.opinion) ? [{ t: "Impresión en la entrevista", celdas: evals.map((e) => ({ texto: e?.opinion })) }] : []),
    ] },
  ];
  const conFilas = grupos.filter((g) => g.filas.length);
  const puesto = p.puesto(vac);

  const imprimir = () => {
    const ok = imprimirTerna({
      puesto, empresa: v?.confidencial ? "Empresa confidencial" : p.empresa.nombre, logo: marcaDe(p.empresa.marca).logo,
      detalle: [v?.provincia, v?.modalidad, v?.salario].filter(Boolean).join(", "), personas: xs.map((c) => c.nombre), grupos: conFilas,
      elegida: elegida >= 0 ? elegida : null, razon: reco.razon.trim(), quien: p.yo.dueno ? p.empresa.contacto_nombre ?? "" : p.yo.correo,
    });
    if (!ok) toast.error("Permite las ventanas emergentes para ver la hoja.");
  };
  const resumen = () => [
    `*Finalistas para ${puesto}*`, "",
    ...xs.map((c, i) => { const a = leidas.get(c.id)!, e = evals[i]; return `${i + 1}. *${c.nombre}*\n${[a.k && `Cumple ${a.k.ok.length} de ${a.k.total} requisitos`, e && `entrevista ${nota1(e.media)} de 5`].filter(Boolean).join(", ") || "Por entrevistar"}${ultimo(a) ? `\n${ultimo(a)}` : ""}\n`; }),
    ...(elegida >= 0 ? [`Recomiendo a *${xs[elegida]!.nombre}*${reco.razon.trim() ? `: ${reco.razon.trim()}` : "."}`] : []),
  ].join("\n").trim();
  const copiar = async () => { try { await navigator.clipboard.writeText(resumen().replace(/\*/g, "")); toast.success("Copiado. Pégalo donde quieras."); } catch { toast.error("No se pudo copiar"); } };

  const quitar = (id: string) => (xs.length <= 1 ? onCerrar() : onCambiar(ids.filter((x) => x !== id)));
  const decidir = (c: Candidato) => c.etapa === "contratado" ? <p className="flex min-h-11 items-center justify-center gap-1.5 font-bold text-success"><Check className="size-5" strokeWidth={3} aria-hidden="true" /> Contratado</p>
    : c.etapa === "entrevista" || evaluacionDe(c) ? <button type="button" onClick={() => void p.mover(c, "contratado")} className={`${btnWhats} w-full`}>Contratar</button>
    : <button type="button" onClick={() => p.agendar(c)} className={`${btnPrimario} w-full`}>Invitar a entrevista</button>;

  const cabecera = (c: Candidato) => (
    <div className="flex items-start gap-3">
      <Persona nombre={c.nombre} />
      <div className="min-w-0 flex-1"><p className="line-clamp-2 text-pretty text-[17px] font-extrabold leading-snug" title={c.nombre}>{c.nombre}</p><p className="mt-0.5 flex flex-wrap items-center gap-2"><EtapaPill etapa={c.etapa} /><Estrellas valor={c.puntaje} /></p></div>
      <button type="button" onClick={() => quitar(c.id)} aria-label={`Quitar a ${c.nombre} de la comparación`} title="Quitar" className="-mr-2 -mt-1.5 grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="size-4" /></button>
    </div>
  );
  const recomendar = (c: Candidato) => {
    const mia = c.id === reco.quien;
    return (
      <>
        <button type="button" aria-pressed={mia} onClick={() => setReco((r) => ({ ...r, quien: mia ? "" : c.id }))} className={`inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border text-[15px] font-bold transition-colors ${mia ? "border-[#1d6ff2] bg-[#1d6ff2] text-white" : "border-[#14213a]/18 bg-surface hover:border-[#1d6ff2] hover:text-[#1557c4]"}`}><Star className={`size-4 ${mia ? "fill-current" : ""}`} aria-hidden="true" /> {mia ? "Es tu recomendación" : "Recomendar"}</button>
        {mia && <textarea aria-label={`Por qué recomiendas a ${c.nombre}`} value={reco.razon} onChange={(e) => setReco((r) => ({ ...r, razon: e.target.value }))} rows={2} maxLength={700} placeholder="¿Por qué? Sale en la terna y en el resumen." className="mt-2 block max-h-48 min-h-[4.4rem] w-full resize-none rounded-xl border border-[#1d6ff2]/40 bg-surface px-3.5 py-2.5 text-[15px] leading-snug outline-none [field-sizing:content] focus:border-[#1d6ff2] focus:ring-2 focus:ring-[#1d6ff2]/20" />}
      </>
    );
  };
  const sumar = otros.map((c) => ({ t: c.nombre, d: etapaDe(c.etapa).corto, f: () => onCambiar([...ids, c.id]) }));
  const lado = (c: Candidato) => (c.id === reco.quien ? "border-x-[#1d6ff2] bg-[#eef4ff]" : "border-x-border bg-surface");

  return (
    <div ref={caja} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Comparar finalistas de ${puesto}`} className="vista-entra fixed inset-0 z-[70] overflow-y-auto bg-background outline-none">
      <div className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-[82rem] items-center gap-2 px-3 sm:gap-3 sm:px-6">
          <button type="button" onClick={onCerrar} aria-label="Volver" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted"><ArrowLeft className="size-6" /></button>
          <div className="min-w-0 flex-1"><h2 className="truncate text-[17px] font-extrabold leading-tight"><span className="max-sm:hidden">Comparar finalistas</span><span className="sm:hidden">Finalistas</span></h2><p className="truncate text-sm text-muted-foreground">{puesto}</p></div>
          {xs.length < MAX && sumar.length > 0 && <Menu etiqueta="Sumar a otra persona" claseBoton={`${btnLinea} max-sm:!px-3`} boton={<><UserPlus className="size-5" aria-hidden="true" /> <span className="max-md:hidden">Sumar a alguien</span></>} grupos={[sumar]} />}
          <a href={`https://wa.me/?text=${encodeURIComponent(resumen())}`} target="_blank" rel="noopener noreferrer" className={`${btnLinea} max-lg:hidden`}><MessageCircle className="size-5 text-[#15803d]" aria-hidden="true" /> Enviar resumen</a>
          <button type="button" onClick={imprimir} className={btnPrimario}><FileText className="size-5" aria-hidden="true" /> <span className="max-sm:hidden">Terna para gerencia</span><span className="sm:hidden">Terna</span></button>
          <Menu etiqueta="Más opciones" claseBoton="grid size-11 place-items-center rounded-xl hover:bg-[#14213a]/[0.06]" boton={<MoreHorizontal className="size-6" aria-hidden="true" />} grupos={[[{ t: "Copiar el resumen", d: "Para un correo o un chat", I: Copy, f: () => void copiar() }, { t: "Enviar el resumen por WhatsApp", I: MessageCircle, href: `https://wa.me/?text=${encodeURIComponent(resumen())}` }]]} />
        </div>
      </div>

      <div className="mx-auto max-w-[82rem] px-4 py-5 sm:px-6">
        {/* Computadora: una tabla de verdad, con los nombres siempre a la vista. */}
        <div className="max-lg:hidden">
          <table className="w-full table-fixed border-separate border-spacing-x-2.5 border-spacing-y-0 text-[15px]">
            <colgroup><col className="w-[13.5rem]" />{xs.map((c) => <col key={c.id} />)}</colgroup>
            <thead>
              <tr>
                <th scope="col" className="sticky top-16 z-20 bg-background"><span className="sr-only">Qué se compara</span></th>
                {xs.map((c) => <th key={c.id} scope="col" className={`sticky top-16 z-20 rounded-t-2xl border border-b-0 p-4 pb-3 text-left font-normal before:absolute before:-inset-x-px before:-top-px before:-z-10 before:h-5 before:bg-background after:absolute after:inset-0 after:-z-10 after:rounded-t-[0.95rem] after:bg-inherit ${c.id === reco.quien ? "border-[#1d6ff2] bg-[#eef4ff]" : "border-border bg-surface"}`}>{cabecera(c)}</th>)}
              </tr>
            </thead>
            <tbody>
              <tr><th scope="row" className="pr-4 pt-2.5 text-left align-top text-[15px] font-extrabold">¿A quién recomiendas?</th>{xs.map((c) => <td key={c.id} className={`border-x px-4 pb-1 align-top ${lado(c)}`}>{recomendar(c)}</td>)}</tr>
              {conFilas.map((g) => [
                <tr key={g.t}><th scope="colgroup" className="pb-2 pr-4 pt-6 text-left text-[15px] font-extrabold">{g.t}</th>{xs.map((c) => <td key={c.id} className={`border-x ${lado(c)}`} />)}</tr>,
                ...g.filas.map((f) => (
                  <tr key={`${g.t}-${f.t}`}>
                    <th scope="row" className="border-t border-[#14213a]/10 py-2.5 pr-4 text-left align-top font-normal text-muted-foreground">{f.t}</th>
                    {xs.map((c, i) => <td key={c.id} className={`border-x border-t border-t-[#14213a]/10 px-4 py-2.5 align-top ${lado(c)}`}>{f.ver ? f.ver(c, i) : <Celda c={f.celdas[i]!} />}</td>)}
                  </tr>
                )),
              ])}
              <tr><td className="pt-4" />{xs.map((c) => <td key={c.id} className={`rounded-b-2xl border border-t-0 px-4 pb-2 pt-4 ${c.id === reco.quien ? "border-[#1d6ff2] bg-[#eef4ff]" : "border-border bg-surface"}`}>{decidir(c)}<button type="button" onClick={() => { onCerrar(); p.abrir(c.id); }} className={`${btnTexto} w-full justify-center`}>Ver su ficha</button></td>)}</tr>
            </tbody>
          </table>
        </div>

        {/* Celular: una hoja por persona, se pasan con el dedo. */}
        <ul className="relative -mx-4 flex snap-x snap-mandatory items-start gap-3 overflow-x-auto px-4 pb-4 [scrollbar-width:none] lg:hidden">
          {xs.map((c, i) => (
            <li key={c.id} className={`w-[86%] shrink-0 snap-center rounded-2xl border p-4 text-[15px] sm:w-[24rem] ${c.id === reco.quien ? "border-[#1d6ff2] bg-[#eef4ff]" : "border-border bg-surface"}`}>
              {cabecera(c)}
              <div className="mt-3">{recomendar(c)}</div>
              {conFilas.map((g) => <section key={g.t} className="mt-5"><h3 className="font-extrabold">{g.t}</h3><dl className="mt-1">{g.filas.map((f) => <div key={f.t} className="border-t border-[#14213a]/10 py-2"><dt className="text-sm text-muted-foreground">{f.t}</dt><dd className="mt-0.5">{f.ver ? f.ver(c, i) : <Celda c={f.celdas[i]!} />}</dd></div>)}</dl></section>)}
              <div className="mt-4">{decidir(c)}<button type="button" onClick={() => { onCerrar(); p.abrir(c.id); }} className={`${btnTexto} w-full justify-center`}>Ver su ficha</button></div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const Nada = () => <span className="text-muted-foreground">Sin datos</span>;
function Celda({ c }: { c: FilaTerna["celdas"][number] }) {
  if (c.si !== undefined) {
    if (c.si === null) return <Nada />;
    return c.si ? <span className="inline-flex items-start gap-2 font-semibold text-success"><Check className="mt-0.5 size-4 shrink-0" strokeWidth={3} aria-hidden="true" />{c.texto ?? "Sí"}</span>
      : <span className="inline-flex items-start gap-2 text-muted-foreground"><Minus className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{c.texto ?? "No lo menciona"}</span>;
  }
  return c.texto ? <span className="whitespace-pre-line text-pretty">{c.texto}</span> : <Nada />;
}
