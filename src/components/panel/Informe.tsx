import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Crown, Lock, Minus, Printer } from "lucide-react";

import { btnPrimario, campoLista, hoja, Subtitulo } from "@/components/panel/comun";
import { usePanel, type PanelApi } from "@/components/panel/contexto";
import { Franja, puntosDe } from "@/components/panel/Franja";
import { diasRestantes } from "@/lib/claridad";
import { marcaDe } from "@/lib/motivar-empresas";
import { diasDesde, estadoVacante, evaluacionDe, horasRespuesta, motivoDe, textoHoras, type Candidato } from "@/lib/panel";
import { puede } from "@/lib/plan-panel";
import { useAhora } from "@/lib/reloj";

const DIA = 864e5;
const n = (x: number) => x.toLocaleString("es-DO");
const personas = (x: number) => (x === 1 ? "1 persona" : `${n(x)} personas`);
const enRango = (t: string | null | undefined, a: number, b: number) => { if (!t) return false; const x = new Date(t).getTime(); return x >= a && x < b; };
/** Cuándo se hizo algo por primera vez con esa persona. */
const primero = (c: Candidato) => c.historial.find((h) => h.tipo !== "comentario")?.t ?? (c.etapa !== "nuevo" ? c.etapa_at : null);

type Medida = { vistas: number; aplicaron: Candidato[]; revisados: number; entrevistas: number; contratados: Candidato[]; horas: number | null; descartes: Candidato[] };
/** Lo que pasó entre dos fechas. Cuenta hechos del periodo: una contratación de hoy vale hoy, aunque la persona aplicara hace dos meses. */
function medir(p: PanelApi, vac: string, a: number, b: number): Medida {
  const cs = vac ? p.candidatos.filter((c) => c.vacante_id === vac) : p.candidatos;
  const vs = vac ? [p.vistas[vac]] : Object.values(p.vistas);
  const revisados = cs.filter((c) => enRango(primero(c), a, b));
  return {
    vistas: vs.reduce((s, v) => s + Object.entries(v?.porDia ?? {}).filter(([d]) => enRango(`${d}T16:00:00Z`, a, b)).reduce((x, [, y]) => x + y, 0), 0),
    aplicaron: cs.filter((c) => enRango(c.created_at, a, b)),
    revisados: revisados.length,
    entrevistas: cs.filter((c) => enRango(c.entrevista_at, a, Math.min(b, Date.now()))).length,
    contratados: cs.filter((c) => c.etapa === "contratado" && enRango(c.etapa_at, a, b)),
    horas: horasRespuesta(revisados),
    descartes: cs.filter((c) => c.etapa === "descartado" && enRango(c.etapa_at, a, b)),
  };
}

/**
 * Informe para gerencia: empieza por una frase que se entiende sola, compara con el periodo anterior y termina en lo que toca hacer.
 * Se imprime o se guarda en PDF tal como se ve.
 */
export function Informe() {
  const p = usePanel();
  const ahora = useAhora();
  const abierto = puede(p.empresa, "informe");
  const [dias, setDias] = useState(30);
  const [vac, setVac] = useState("");
  const desde = ahora - dias * DIA;
  const m = useMemo(() => medir(p, vac, desde, ahora + 6e4), [p, vac, desde, ahora]);
  const antes = useMemo(() => medir(p, vac, desde - dias * DIA, desde), [p, vac, desde, dias]);
  const puntos = useMemo(() => puntosDe({ desde: desde + DIA, hasta: ahora, porDia: (vac ? [p.vistas[vac]] : Object.values(p.vistas)).map((v) => v?.porDia ?? {}), fechas: m.aplicaron.map((c) => c.created_at), semana: dias > 30 }), [p.vistas, vac, desde, ahora, m.aplicaron, dias]);
  const conHistoria = antes.aplicaron.length + antes.vistas > 0;
  const logo = marcaDe(p.empresa.marca).logo;
  const elegida = vac ? p.vacante(vac) : undefined;

  /* La frase */
  const partes = [m.aplicaron.length === 1 ? "aplicó 1 persona" : `aplicaron ${personas(m.aplicaron.length)}`, m.entrevistas ? `entrevistaste a ${n(m.entrevistas)}` : "", m.contratados.length ? `contrataste a ${n(m.contratados.length)}` : ""].filter(Boolean);
  const frase = m.aplicaron.length + m.entrevistas + m.contratados.length === 0 ? "Sin movimiento en este periodo" : `${partes.length > 1 ? `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}` : partes[0]}`;
  const dif = m.aplicaron.length - antes.aplicaron.length;
  const cola = !conHistoria ? "" : dif === 0 ? `Aplicó la misma cantidad que en los ${dias} días anteriores.` : `${dif > 0 ? `Son ${n(dif)} más` : `Son ${n(-dif)} menos`} que en los ${dias} días anteriores.`;

  /* Frente al periodo anterior */
  const filas: { t: string; a: string; b: string; d: number | null; bueno: 1 | -1 }[] = [
    { t: "Veces que abrieron tus vacantes", a: n(m.vistas), b: n(antes.vistas), d: m.vistas - antes.vistas, bueno: 1 },
    { t: "Personas que aplicaron", a: n(m.aplicaron.length), b: n(antes.aplicaron.length), d: dif, bueno: 1 },
    { t: "Personas que revisaste", a: n(m.revisados), b: n(antes.revisados), d: m.revisados - antes.revisados, bueno: 1 },
    { t: "Entrevistas hechas", a: n(m.entrevistas), b: n(antes.entrevistas), d: m.entrevistas - antes.entrevistas, bueno: 1 },
    { t: "Contrataciones", a: n(m.contratados.length), b: n(antes.contratados.length), d: m.contratados.length - antes.contratados.length, bueno: 1 },
    { t: "Lo que tardas en responder", a: m.horas === null ? "Sin datos" : textoHoras(m.horas), b: antes.horas === null ? "Sin datos" : textoHoras(antes.horas), d: m.horas === null || antes.horas === null ? null : Math.round(m.horas - antes.horas), bueno: -1 },
  ];

  /* Por qué no siguen */
  const motivos = [...m.descartes.reduce((mm, c) => { const k = motivoDe(c) ?? ""; return mm.set(k, (mm.get(k) ?? 0) + 1); }, new Map<string, number>())].filter(([k]) => k).sort((a, b) => b[1] - a[1]);
  const sinMotivo = m.descartes.length - motivos.reduce((a, [, x]) => a + x, 0);

  /* Por vacante */
  const porVacante = (vac ? p.vacantes.filter((v) => v.id === vac) : p.vacantes).map((v) => ({ v, x: medir(p, v.id, desde, ahora + 6e4), esperan: p.candidatos.filter((c) => c.vacante_id === v.id && c.etapa === "nuevo").length })).filter(({ x, esperan }) => x.aplicaron.length || x.vistas || x.contratados.length || esperan).sort((a, b) => b.x.aplicaron.length - a.x.aplicaron.length);

  /* Lo que toca */
  const suyos = vac ? p.candidatos.filter((c) => c.vacante_id === vac) : p.candidatos;
  const abiertas = (vac ? p.vacantes.filter((v) => v.id === vac) : p.vacantes).filter((v) => estadoVacante(v).id === "activa");
  const esperan = suyos.filter((c) => c.etapa === "nuevo"), interesan = suyos.filter((c) => c.etapa === "revision" && !c.entrevista_at);
  const vieja = esperan.length ? Math.max(...esperan.map((c) => diasDesde(c.created_at))) : 0;
  const sinSueldo = abiertas.filter((v) => v.salarioMin <= 0), porVencer = abiertas.filter((v) => diasRestantes(v, ahora) <= 5);
  const porDecidir = abiertas.map((v) => ({ v, cs: suyos.filter((c) => c.vacante_id === v.id && ["revision", "entrevista"].includes(c.etapa) && evaluacionDe(c)) })).filter((x) => x.cs.length > 1);
  const pasos: { t: string; d: string; b: string; f: () => void }[] = [
    ...(esperan.length ? [{ t: `Responder a ${personas(esperan.length)}`, d: vieja > 0 ? `La que más espera aplicó hace ${vieja === 1 ? "1 día" : `${vieja} días`}.` : "Todas aplicaron hoy.", b: "Revisar", f: () => p.ir("candidatos", { etapa: "nuevo", vacante: vac }) }] : []),
    ...porDecidir.slice(0, 1).map(({ v, cs }) => ({ t: `Elegir a quién contratar para ${v.titulo}`, d: `Ya entrevistaste a ${cs.length} finalistas. Ponlos lado a lado y prepara la terna.`, b: "Comparar", f: () => p.comparar(cs.slice(0, 4).map((c) => c.id)) })),
    ...(interesan.length ? [{ t: `Agendar entrevista a ${personas(interesan.length)}`, d: "Te interesan y todavía no tienen fecha.", b: "Ver quiénes", f: () => p.ir("candidatos", { etapa: "revision", vacante: vac }) }] : []),
    ...(porVencer.length ? [{ t: `Renovar ${porVencer.length === 1 ? `«${porVencer[0]!.titulo}»` : `${porVencer.length} vacantes`}`, d: porVencer.length === 1 ? "Está por dejar de verse en la página." : "Están por dejar de verse en la página.", b: "Ver", f: () => (porVencer.length === 1 ? p.ir("vacantes", { vacante: porVencer[0]!.id, etapa: "" }) : p.ir("vacantes")) }] : []),
    ...(sinSueldo.length ? [{ t: `Publicar el sueldo ${sinSueldo.length === 1 ? `de «${sinSueldo[0]!.titulo}»` : `en ${sinSueldo.length} vacantes`}`, d: "Es lo primero que la gente quiere saber antes de aplicar.", b: "Agregar", f: () => p.editarVacante(sinSueldo[0]!, { campo: "sueldo" }) }] : []),
  ].slice(0, 4);

  const contenido = (
    <article className={`${hoja} mx-auto max-w-5xl px-5 py-7 sm:px-10 sm:py-10 pnl-informe print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none`}>
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b-[3px] border-[#0a2f5c] pb-4">
        <div className="flex items-center gap-3.5">{logo && <img src={logo} alt="" className="size-12 object-contain" />}<div><p className="text-lg font-extrabold leading-tight">{p.empresa.nombre}</p><p className="text-[15px] text-muted-foreground">Informe de reclutamiento{elegida ? `: ${elegida.titulo}` : ""}</p></div></div>
        <p className="text-[15px] text-muted-foreground">Del {new Date(desde + DIA).toLocaleDateString("es-DO", { day: "numeric", month: "long" })} al {new Date(ahora).toLocaleDateString("es-DO", { day: "numeric", month: "long", year: "numeric" })}</p>
      </header>

      <p className="mt-7 max-w-3xl text-balance text-[1.7rem] font-extrabold leading-[1.18] tracking-tight first-letter:uppercase sm:text-[2.15rem] print:text-[1.6rem]">{frase}.</p>
      {(cola || m.contratados.length > 0) && <p className="mt-2 text-[17px] text-muted-foreground">{[cola, m.contratados.length ? `Contrataste a ${m.contratados.map((c) => c.nombre).slice(0, 3).join(", ")}${m.contratados.length > 3 ? ` y ${m.contratados.length - 3} más` : ""}.` : ""].filter(Boolean).join(" ")}</p>}

      {m.vistas > 0 && <section className="mt-8 break-inside-avoid" aria-label="Cuánta gente llegó"><Franja puntos={puntos} por={dias > 30 ? "semana" : "día"} /></section>}

      <section className="mt-9 break-inside-avoid" aria-label="Frente al periodo anterior">
        <h3 className="text-lg font-extrabold">Cómo van frente a los {dias} días anteriores</h3>
        <table className="mt-2 w-full text-[15px]">
          <thead><tr className="border-b border-border text-sm text-muted-foreground"><th className="py-2 text-left font-semibold">Qué se mide</th><th className="py-2 text-right font-semibold">Ahora</th><th className="py-2 pl-3 text-right font-semibold sm:pl-4">Antes</th><th className="py-2 pl-3 text-right font-semibold sm:w-44">Cambio</th></tr></thead>
          <tbody>{filas.map((f) => <tr key={f.t} className="border-b border-border last:border-0"><td className="py-2.5 pr-3">{f.t}</td><td className="whitespace-nowrap py-2.5 text-right text-lg font-extrabold tabular-nums">{f.a}</td><td className="whitespace-nowrap py-2.5 pl-3 text-right tabular-nums text-muted-foreground sm:pl-4">{f.b}</td><td className="py-2.5 pl-3 text-right"><Cambio d={conHistoria ? f.d : null} bueno={f.bueno} horas={f.bueno === -1} /></td></tr>)}</tbody>
        </table>
      </section>

      {porVacante.length > 0 && (
        <section className="mt-9 break-inside-avoid" aria-label="Por vacante">
          <h3 className="text-lg font-extrabold">Por vacante</h3>
          <div className="relative mt-2 overflow-x-auto" tabIndex={0} role="group" aria-label="Tabla por vacante">
            <table className="w-full min-w-[36rem] text-[15px]">
              <thead><tr className="border-b border-border text-sm text-muted-foreground"><th className="py-2 text-left font-semibold">Vacante</th><th className="py-2 text-right font-semibold">Vistas</th><th className="py-2 text-right font-semibold">Aplicaron</th><th className="py-2 text-right font-semibold">Por revisar</th><th className="py-2 text-right font-semibold">Entrevistas</th><th className="py-2 text-right font-semibold">Contratados</th></tr></thead>
              <tbody>{porVacante.map(({ v, x, esperan: e }) => <tr key={v.id} className="border-b border-border last:border-0"><td className="py-2.5 pr-3 font-semibold">{v.titulo}</td><td className="py-2.5 text-right tabular-nums">{n(x.vistas)}</td><td className="py-2.5 text-right font-bold tabular-nums">{n(x.aplicaron.length)}</td><td className="py-2.5 text-right tabular-nums">{e ? <span className="rounded-md bg-[#ffd84d] px-1.5 font-bold text-[#3d2f00] [print-color-adjust:exact]">{n(e)}</span> : 0}</td><td className="py-2.5 text-right tabular-nums">{n(x.entrevistas)}</td><td className="py-2.5 text-right tabular-nums">{n(x.contratados.length)}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
      )}

      <div className="mt-9 grid gap-x-12 gap-y-9 lg:grid-cols-2">
        <section className="break-inside-avoid" aria-label="Por qué no siguen">
          <h3 className="text-lg font-extrabold">Por qué no siguieron</h3>
          {m.descartes.length === 0 ? <p className="mt-2 text-[15px] text-muted-foreground">No descartaste a nadie en este periodo.</p> : motivos.length === 0 ? <p className="mt-2 text-[15px] text-muted-foreground">Descartaste a {personas(m.descartes.length)} sin apuntar el motivo. Cuando lo apuntes, aquí verás dónde se pierde la gente.</p> : (
            <ul className="mt-3 space-y-3">
              {motivos.map(([t, x]) => <li key={t} className="text-[15px]"><p className="flex justify-between gap-4"><span>{t}</span><span className="font-bold tabular-nums">{x}</span></p><span className="mt-1 block h-2.5 rounded-full bg-[#eef1f6] [print-color-adjust:exact]"><span className="block h-full rounded-full bg-[#7b8798] [print-color-adjust:exact]" style={{ width: `${(x / motivos[0]![1]) * 100}%` }} /></span></li>)}
              {sinMotivo > 0 && <li className="text-sm text-muted-foreground">De {personas(sinMotivo)} no se apuntó el motivo.</li>}
            </ul>
          )}
        </section>
        <section className="break-inside-avoid" aria-label="Próximos pasos">
          <h3 className="text-lg font-extrabold">Próximos pasos</h3>
          {pasos.length === 0 ? <p className="mt-2 text-[15px] text-muted-foreground">Todo al día: nadie espera respuesta y las vacantes abiertas dicen lo que hace falta.</p> : (
            <ol className="mt-1 divide-y divide-border">{pasos.map((x, i) => <li key={x.t} className="flex items-start gap-3 py-3 text-[15px]"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#0a2f5c] text-sm font-bold text-white [print-color-adjust:exact]">{i + 1}</span><p className="min-w-0 flex-1"><span className="block font-bold leading-snug">{x.t}</span><span className="text-muted-foreground">{x.d}</span></p><button type="button" onClick={x.f} className="-my-1.5 min-h-11 shrink-0 px-1 font-bold text-[#1557c4] hover:underline print:hidden">{x.b}</button></li>)}</ol>
          )}
        </section>
      </div>
      <p className="mt-9 border-t border-border pt-4 text-sm text-muted-foreground">Hecho con Enlace Laboral. Una vista se cuenta una vez por persona en cada visita.</p>
    </article>
  );

  return (
    <>
      <div className="print:hidden">
        <Subtitulo titulo="Informe" sub="Para presentarle a gerencia cómo va el reclutamiento.">
          {abierto && <button type="button" onClick={() => window.print()} className={btnPrimario}><Printer className="size-5" aria-hidden="true" /> Imprimir o guardar en PDF</button>}
        </Subtitulo>
        <div className="mb-5 flex flex-wrap items-center gap-2.5">
          <div className="flex rounded-xl bg-[#14213a]/[0.06] p-1" role="group" aria-label="Periodo">{[30, 90].map((x) => <button key={x} type="button" aria-pressed={dias === x} onClick={() => setDias(x)} className={`min-h-9 rounded-lg px-3.5 text-[15px] font-bold ${dias === x ? "bg-surface shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>Últimos {x} días</button>)}</div>
          {p.vacantes.length > 1 && <select value={vac} onChange={(e) => setVac(e.target.value)} aria-label="Vacante" className={`${campoLista} !h-11 font-semibold sm:!w-72`}><option value="">Todas las vacantes</option>{p.vacantes.map((v) => <option key={v.id} value={v.id}>{v.titulo}</option>)}</select>}
        </div>
      </div>
      {abierto ? contenido : (
        <div className="relative">
          <div aria-hidden="true" className="pointer-events-none select-none blur-[5px]">{contenido}</div>
          <div className="absolute inset-0 grid place-items-start justify-center pt-16 sm:pt-24">
            <div className="mx-4 max-w-sm rounded-2xl bg-[#0a2f5c] p-6 text-center text-white shadow-2xl">
              <Lock className="mx-auto size-6 text-[#ffd84d]" />
              <p className="mt-3 font-display text-xl font-extrabold">El informe es parte del Plan Empresa</p>
              <p className="mt-1.5 text-sm text-white/75">Tus números ya están listos detrás. {p.empresa.prueba_usada ? "Activa el plan para verlos e imprimirlos." : "Pruébalo 14 días gratis, sin tarjeta."}</p>
              <button type="button" onClick={() => p.ir("planes")} className="btn-aplicar mt-4 inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm"><Crown className="size-4" /> {p.empresa.prueba_usada ? "Ver planes" : "Probar gratis"}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** La diferencia, con flecha y palabras: el color solo refuerza si es buena o mala noticia. */
function Cambio({ d, bueno, horas }: { d: number | null; bueno: 1 | -1; horas?: boolean }) {
  if (d === null) return <span className="text-sm text-muted-foreground"><span className="max-sm:hidden">Sin comparar</span><span className="sm:hidden">–</span></span>;
  if (d === 0) return <span className="inline-flex items-center gap-1 text-sm text-muted-foreground"><Minus className="size-4" aria-hidden="true" /> Igual</span>;
  const bien = d * bueno > 0, I = d > 0 ? ArrowUp : ArrowDown;
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap font-bold ${bien ? "text-success" : "text-[#b42318]"}`}><I className="size-4" strokeWidth={2.6} aria-hidden="true" /> {horas ? textoHoras(Math.abs(d)) : n(Math.abs(d))} <span className="max-sm:sr-only">{d > 0 ? "más" : "menos"}</span></span>;
}
