import { useEffect, useRef, type ReactNode } from "react";
import { BadgeCheck, Briefcase, Gift, HeartHandshake, ImagePlus, MapPin, Plus, Sun } from "lucide-react";

import { EmpresaAvatar, LogoCirculo } from "@/components/site/EmpresaAvatar";
import type { Marca } from "@/lib/motivar-empresas";
import type { Vacante } from "@/lib/vacantes";

type Datos = { nombre: string; sector: string; provincia: string; descripcion: string };

/**
 * La página pública de la empresa en un celular, mientras se escribe. Lo que falta sale como un hueco que se puede tocar:
 * lleva al campo donde se llena. Al entrar en un campo, el celular baja solo hasta esa parte (`parte`).
 */
export function VistaPagina({ d, m, verificada, abiertas, parte, onTocar, className = "" }: { d: Datos; m: Marca; verificada: boolean; abiertas: Vacante[]; parte: string; onTocar: (id: string) => void; className?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const c = caja.current, x = parte ? c?.querySelector<HTMLElement>(`[data-parte="${parte}"]`) : null;
    if (c && x) c.scrollTo({ top: Math.max(0, x.offsetTop - 60), behavior: "smooth" });
  }, [parte]);
  const nombre = d.nombre.trim() || "Tu empresa";
  const Hueco = ({ id, t, I = Plus, alto = "" }: { id: string; t: string; I?: typeof Plus; alto?: string }) => (
    <button type="button" onClick={() => onTocar(id)} className={`flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#b9aeea] bg-[#f6f3ff] px-3 py-3 text-sm font-bold text-[#4b3aa8] hover:bg-[#ece7fd] ${alto}`}><I className="size-4 shrink-0" aria-hidden="true" /> {t}</button>
  );
  const Parte = ({ id, children }: { id: string; children: ReactNode }) => <div data-parte={id} className={`rounded-xl transition-shadow duration-300 ${parte === id ? "shadow-[0_0_0_3px_#ffd84d]" : ""}`}>{children}</div>;
  const fotos = m.fotos ?? [];

  return (
    <div className={`overflow-hidden rounded-[2.1rem] border-[7px] border-[#14213a] bg-[#f4f6fa] shadow-[0_26px_50px_-26px_rgb(7_26_51/0.6)] ${className}`}>
      <div ref={caja} className="relative h-full overflow-y-auto [scrollbar-width:none]">
        <div className="h-28 bg-[#0a2f5c] bg-cover bg-center" style={m.portada ? { backgroundImage: `url("${m.portada}")` } : { backgroundImage: "radial-gradient(circle at 10% 0%, #1d6ff2 0, transparent 55%), radial-gradient(circle at 95% 110%, #f5a70055 0, transparent 50%)" }} />
        <div className="space-y-3 px-3 pb-6">
          <section className="relative -mt-8 rounded-2xl border border-border bg-surface p-4 pt-0">
            <div data-parte="logo" className="-mt-7 w-fit">{m.logo ? <LogoCirculo src={m.logo} className="size-16" /> : <button type="button" onClick={() => onTocar("logo")} aria-label="Subir el logo" className="rounded-2xl bg-white p-1 shadow-lg"><EmpresaAvatar nombre={nombre} className="size-14 text-2xl" /></button>}</div>
            <p className="mt-2 text-xl font-extrabold leading-tight">{nombre}</p>
            {verificada && <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-[#e9f8f0] px-2 py-0.5 text-[13px] font-bold text-[#0b5a32]"><BadgeCheck className="size-4" aria-hidden="true" /> Verificada</p>}
            <Parte id="datos">{d.sector || d.provincia ? <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-muted-foreground">{d.sector && <span className="inline-flex items-center gap-1"><Briefcase className="size-3.5" aria-hidden="true" />{d.sector}</span>}{d.provincia && <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden="true" />{d.provincia}</span>}</p> : <div className="mt-2"><Hueco id="datos" t="Tu sector y provincia" /></div>}</Parte>
          </section>

          <Parte id="desc"><section className="rounded-2xl border border-border bg-surface p-4"><p className="font-extrabold">Sobre {nombre}</p>{d.descripcion.trim() ? <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{d.descripcion}</p> : <div className="mt-2"><Hueco id="desc" t="Cuenta a qué se dedican" /></div>}</section></Parte>

          <section className="rounded-2xl border border-border bg-surface p-4">
            <p className="font-extrabold">Por qué trabajar en {nombre}</p>
            <div className="mt-3 space-y-3">
              <Parte id="fotos">{fotos.length ? <div className={`grid gap-1.5 ${fotos.length > 1 ? "grid-cols-2" : ""}`}>{fotos.slice(0, 4).map((x, i) => <img key={x} src={x} alt="" className={`aspect-[4/3] w-full rounded-xl object-cover ${fotos.length === 3 && i === 0 ? "col-span-2" : ""}`} />)}</div> : <Hueco id="fotos" t="Fotos de tu equipo" I={ImagePlus} alto="min-h-24" />}</Parte>
              {(m.valores ?? []).length > 0 && <Parte id="valores"><p className="flex flex-wrap gap-1.5">{m.valores!.map((v) => <span key={v} className="rounded-full border border-border px-2.5 py-0.5 text-[13px] font-bold">{v}</span>)}</p></Parte>}
              <Parte id="beneficios">{(m.beneficios ?? []).length ? <><p className="flex items-center gap-1.5 text-sm font-extrabold"><Gift className="size-4 text-[#f5a700]" aria-hidden="true" /> Beneficios además de los de ley</p><ul className="mt-1.5 space-y-1.5">{m.beneficios!.map((b) => <li key={b} className="flex items-center gap-2 rounded-lg bg-[#fff8e6] px-2.5 py-1.5 text-sm font-semibold"><span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-[#f5a700]" />{b}</li>)}</ul></> : <Hueco id="beneficios" t="Tus beneficios" />}</Parte>
              <Parte id="cultura">{m.cultura?.trim() ? <div className="rounded-xl bg-[#f3f6fb] p-3"><p className="flex items-center gap-1.5 text-sm font-extrabold"><HeartHandshake className="size-4 text-[#1d6ff2]" aria-hidden="true" /> Cómo es trabajar aquí</p><p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{m.cultura}</p></div> : <Hueco id="cultura" t="Cómo es trabajar aquí" />}</Parte>
              <Parte id="dia">{m.dia?.trim() ? <div className="rounded-xl bg-[#f3f6fb] p-3"><p className="flex items-center gap-1.5 text-sm font-extrabold"><Sun className="size-4 text-[#f5a700]" aria-hidden="true" /> Un día normal</p><p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{m.dia}</p></div> : <Hueco id="dia" t="Un día normal" />}</Parte>
            </div>
          </section>

          {abiertas.length > 0 && (
            <section>
              <p className="px-1 font-extrabold">{abiertas.length === 1 ? "1 vacante abierta" : `${abiertas.length} vacantes abiertas`}</p>
              <ul className="mt-2 space-y-2">{abiertas.slice(0, 3).map((v) => <li key={v.id} className="rounded-2xl border border-border bg-surface p-3.5"><p className="font-bold leading-snug">{v.titulo}</p><p className="mt-0.5 text-sm text-muted-foreground">{v.provincia}</p>{v.salario && <p className="mt-1 text-sm font-extrabold text-[#0f7a43]">{v.salario}</p>}</li>)}</ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
