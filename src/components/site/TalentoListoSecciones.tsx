import { ArrowRight, BedDouble, Factory, Headphones, PhoneCall, Send, ShieldCheck, ShoppingCart, TimerReset, UserCheck, Utensils, Warehouse } from "lucide-react";
import { useState, type CSSProperties, type ComponentType } from "react";

import { rd, type Configuracion } from "@/lib/talento-listo";

/**
 * Secciones de Talento Listo pensadas para que la empresa entienda en segundos y actúe (12 dic 2026, noche).
 *  · AsiDeFacil: 3 pasos, sin tecnicismos (carga mental baja: si se entiende rápido, se pide).
 *  · PorSector: «empresas como la tuya piden esto». Un toque deja la calculadora y el formulario listos.
 *  · CostoVacante: cuánto cuesta cada día con el puesto vacío (aversión a la pérdida), frente al precio del pedido.
 */

export function AsiDeFacil() {
  const pasos = [
    { I: Send, t: "Pides", d: "Desde tu cuenta de empresa (gratis): puesto, lugar y cuántas personas. No pagas nada al pedir.", n: "Hoy" },
    { I: PhoneCall, t: "Confirmamos", d: "Tu reclutador busca en el banco y habla con cada persona: le interesa, cuándo empieza y cuánto aspira.", n: "24 a 60 h" },
    { I: UserCheck, t: "Recibes y contratas", d: "Te llega tu lista con contacto directo. Entrevistas, contratas y, si alguien falla, lo reemplazamos.", n: "72 h" },
  ];
  return (
    <section aria-labelledby="facil" className="mx-auto max-w-6xl pt-14">
      <div className="text-center">
        <p className="eyebrow">Así de fácil</p>
        <h2 id="facil" className="mt-2 text-3xl font-extrabold tracking-tight md:text-5xl">Tú pides. <span className="text-[#1d6ff2]">Nosotros buscamos.</span> Tú contratas.</h2>
      </div>
      <ol data-scrub="steps" className="fx-steps relative mt-10 grid gap-5 md:grid-cols-3" style={{ "--n": 3 } as CSSProperties}>
        <span aria-hidden className="fx-track hidden md:block" style={{ top: 56 }}><span /></span>
        {pasos.map((p, i) => (
          <li key={p.t} className="fx-step relative rounded-3xl border border-border bg-surface p-6 text-center" style={{ "--i": i } as CSSProperties}>
            <span className="relative mx-auto grid size-16 place-items-center rounded-2xl text-[#ffd84d] shadow-lg" style={{ background: "color-mix(in srgb, #1d6ff2 calc(var(--on, 1) * 100%), #071A33)" }}>
              <p.I className="size-7" />
              <span className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full bg-[#1d6ff2] text-xs font-extrabold text-white">{i + 1}</span>
            </span>
            <p className="mt-4 text-xl font-extrabold">{p.t}</p>
            <p className="mt-1 text-xs font-bold uppercase tracking-wide text-[#1d6ff2]">{p.n}</p>
            <p className="mt-2 text-sm text-muted-foreground">{p.d}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export type Sector = { id: string; I: ComponentType<{ className?: string }>; nombre: string; puesto: string; area: string; cantidad: number; nota: string };
export const SECTORES: Sector[] = [
  { id: "hotel", I: BedDouble, nombre: "Hoteles y turismo", puesto: "Camareras de piso y ayudantes de cocina", area: "Hotelería y Turismo", cantidad: 20, nota: "Temporada alta y aperturas" },
  { id: "call", I: Headphones, nombre: "Call centers", puesto: "Agentes de servicio al cliente", area: "Servicio al Cliente", cantidad: 20, nota: "Clases nuevas cada mes" },
  { id: "zona", I: Factory, nombre: "Zonas francas", puesto: "Operarios de producción", area: "Producción", cantidad: 30, nota: "Turnos y líneas nuevas" },
  { id: "retail", I: ShoppingCart, nombre: "Tiendas y supermercados", puesto: "Cajeras y reponedores", area: "Ventas", cantidad: 10, nota: "Navidad y nuevas sucursales" },
  { id: "almacen", I: Warehouse, nombre: "Almacenes y logística", puesto: "Ayudantes de almacén y choferes", area: "Logística", cantidad: 10, nota: "Picos de despacho" },
  { id: "rest", I: Utensils, nombre: "Restaurantes", puesto: "Meseros y ayudantes de cocina", area: "Gastronomía y Restaurantes", cantidad: 5, nota: "Reemplazos rápidos" },
  { id: "seg", I: ShieldCheck, nombre: "Seguridad", puesto: "Vigilantes", area: "Seguridad", cantidad: 10, nota: "Puestos nuevos y rotación" },
];

export function PorSector({ onElegir }: { onElegir: (s: Sector) => void }) {
  return (
    <section aria-labelledby="sectores" className="mx-auto max-w-6xl pb-16">
      <p className="eyebrow fx-reveal">Empieza por tu sector</p>
      <h2 id="sectores" className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">¿Qué tipo de empresa eres?</h2>
      <p className="mt-2 max-w-2xl text-muted-foreground">Toca tu sector y te dejamos el pedido armado con lo que suelen necesitar. Después lo ajustas a tu gusto.</p>
      <div data-fx-seen className="fx-cards mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {SECTORES.map((s, i) => (
          <button key={s.id} type="button" onClick={() => onElegir(s)} style={{ animationDelay: `${i * 90}ms` }}
            className="fx-flip fx-tilt group flex flex-col rounded-3xl border border-border bg-surface p-5 text-left transition hover:border-[#1d6ff2]">
            <span className="grid size-11 place-items-center rounded-2xl bg-[#f0f6ff] text-[#1d6ff2] transition group-hover:bg-[#1d6ff2] group-hover:text-white dark:bg-[#0c2347]"><s.I className="size-5" /></span>
            <p className="mt-3 font-extrabold">{s.nombre}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{s.puesto}</p>
            <p className="mt-3 flex items-center justify-between text-sm"><b className="text-[#1d6ff2]">{s.cantidad} candidatos</b><span className="text-xs text-muted-foreground">{s.nota}</span></p>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#1d6ff2] opacity-0 transition group-hover:opacity-100">Armar mi pedido <ArrowRight className="size-4" /></span>
          </button>
        ))}
        <a href="#precios" style={{ animationDelay: `${SECTORES.length * 90}ms` }} className="fx-flip flex flex-col justify-center rounded-3xl border-2 border-dashed border-border p-5 text-center hover:border-[#1d6ff2]">
          <p className="font-extrabold">Otro sector</p>
          <p className="mt-1 text-sm text-muted-foreground">Armamos cualquier puesto operativo, técnico o profesional.</p>
        </a>
      </div>
    </section>
  );
}

const DIAS_LABORABLES_MES = 23.83;

export function CostoVacante({ conf, precioPedido }: { conf: Configuracion; precioPedido: number }) {
  const [salario, setSalario] = useState(25000);
  const [plazas, setPlazas] = useState(Math.min(conf.cantidad, 5));
  const [dias, setDias] = useState(30);
  const porDia = Math.round((salario / DIAS_LABORABLES_MES) * plazas);
  const sinCubrir = porDia * dias;
  const conTL = porDia * 3; // la lista llega en unos 3 días
  const max = Math.max(sinCubrir, conTL + precioPedido, 1);
  const num = (v: string) => Number(v.replace(/\D/g, "")) || 0;

  return (
    <section aria-labelledby="costo" className="mx-auto max-w-6xl pb-16">
      <div className="grid gap-8 rounded-[2rem] border border-border bg-surface p-6 sm:p-8 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <div className="fx-reveal fx-left">
          <p className="eyebrow">Haz la cuenta</p>
          <h2 id="costo" className="mt-2 text-3xl font-extrabold tracking-tight">¿Cuánto te cuesta tener el puesto vacío?</h2>
          <p className="mt-2 text-muted-foreground">Cada día sin cubrir es trabajo que no se hace, horas extra para tu equipo o clientes mal atendidos. Pon tus números:</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <label className="text-sm font-semibold">Salario mensual
              <input inputMode="numeric" value={salario.toLocaleString("es-DO")} onChange={(e) => setSalario(Math.min(500000, num(e.target.value)))} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 font-bold outline-none focus:border-[#1d6ff2]" />
            </label>
            <label className="text-sm font-semibold">Plazas vacías
              <input inputMode="numeric" value={plazas} onChange={(e) => setPlazas(Math.max(1, Math.min(100, num(e.target.value))))} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 font-bold outline-none focus:border-[#1d6ff2]" />
            </label>
            <label className="text-sm font-semibold">Días que te toma cubrirlas
              <input inputMode="numeric" value={dias} onChange={(e) => setDias(Math.max(1, Math.min(180, num(e.target.value))))} className="mt-1.5 h-11 w-full rounded-xl border border-border bg-background px-3 font-bold outline-none focus:border-[#1d6ff2]" />
            </label>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Estimación sencilla: lo que vale el trabajo de esas plazas según su salario ({rd(porDia)} por día laborable). El costo real suele ser mayor.</p>
        </div>

        <div className="tl-barras fx-reveal fx-right rounded-3xl bg-secondary/60 p-5">
          <div>
            <p className="flex justify-between text-sm font-bold"><span>Cubriéndolas por tu cuenta ({dias} días)</span><span className="text-[#dc2626]">{rd(sinCubrir)}</span></p>
            <div className="mt-2 h-4 overflow-hidden rounded-full bg-background"><div className="tl-barra h-full rounded-full bg-gradient-to-r from-[#f97316] to-[#dc2626] transition-all duration-700" style={{ width: `${(sinCubrir / max) * 100}%` }} /></div>
          </div>
          <div className="mt-5">
            <p className="flex justify-between text-sm font-bold"><span>Con Talento Listo (3 días + tu pedido)</span><span className="text-[#166534]">{rd(conTL + precioPedido)}</span></p>
            <div className="mt-2 flex h-4 overflow-hidden rounded-full bg-background">
              <div className="tl-barra h-full bg-[#1d6ff2] transition-all duration-700" style={{ width: `${(conTL / max) * 100}%` }} />
              <div className="tl-barra h-full bg-[#ffd84d] transition-all duration-700" style={{ width: `${(precioPedido / max) * 100}%` }} />
            </div>
          </div>
          {sinCubrir > conTL + precioPedido ? (
            <p className="mt-6 flex items-start gap-3 rounded-2xl bg-[#071A33] p-4 text-white">
              <TimerReset className="mt-0.5 size-5 shrink-0 text-[#ffd84d]" />
              <span>Recuperas unos <b className="text-[#ffd84d]">{rd(sinCubrir - conTL - precioPedido)}</b> en trabajo que sí se hace. Tu pedido se paga solo en <b>{Math.max(1, Math.ceil(precioPedido / porDia))} día{Math.ceil(precioPedido / porDia) > 1 ? "s" : ""}</b> de puesto cubierto.</span>
            </p>
          ) : (
            <p className="mt-6 rounded-2xl bg-background p-4 text-sm">Con pocos días de espera, la diferencia está en el tiempo que te ahorras buscando y llamando.</p>
          )}
        </div>
      </div>
    </section>
  );
}
