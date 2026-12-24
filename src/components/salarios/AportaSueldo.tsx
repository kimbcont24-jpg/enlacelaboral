import { Link } from "@tanstack/react-router";
import { Check, Loader2, LockKeyhole, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import { areas, nivelesExperiencia, provincias } from "@/lib/data";
import { pesos } from "@/lib/radar-salarial";
import { MOTIVO, aportar, borrarAporte, cargarAportes, esCopia, medirSalarios, miAporte, type Aportes } from "@/lib/salario-aportes";

const campo = "mt-1.5 h-12 w-full rounded-xl border border-input bg-background px-3 text-base outline-none focus:border-[#1d6ff2] focus:ring-2 focus:ring-[#1d6ff2]/25";

/** Lo que la gente gana de verdad, contado por ella misma y sin nombres. Va aparte de los sueldos de las vacantes. */
export function AportaSueldo({ area, puesto, monto }: { area: string; puesto: string; monto: number }) {
  const [x, setX] = useState<Aportes | null>(null);
  const [f, setF] = useState({ area: "", puesto: "", provincia: "", experiencia: "", monto: "" });
  const [acepta, setAcepta] = useState(false);
  const [mio, setMio] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [copia, setCopia] = useState(false);
  const cargar = () => void cargarAportes().then(setX);
  useEffect(() => { cargar(); setMio(miAporte()); setCopia(esCopia()); }, []);
  useEffect(() => { setF((v) => ({ ...v, area: area || v.area, puesto: puesto || v.puesto, monto: monto ? monto.toLocaleString("en-US") : v.monto })); }, [area, puesto, monto]);
  const pon = (k: keyof typeof f, v: string) => setF((a) => ({ ...a, [k]: v }));

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(f.monto.replace(/\D/g, "")) || 0;
    if (!f.area) return setAviso(MOTIVO["area"]!);
    if (n < 8_000 || n > 600_000) return setAviso(MOTIVO["monto"]!);
    if (!acepta) return setAviso(MOTIVO["permiso"]!);
    setEnviando(true); setAviso("");
    const r = await aportar({ ...f, monto: n });
    setEnviando(false);
    if (!r.ok) return setAviso(MOTIVO[r.motivo ?? "conexion"] ?? MOTIVO["conexion"]!);
    medirSalarios("sueldo_aportar"); setMio(f.area); cargar();
  };
  const borrar = async () => { if (await borrarAporte()) { setMio(null); setAcepta(false); setAviso("Listo: borramos tu aporte."); cargar(); } else setAviso(MOTIVO["conexion"]!); };

  const listas = (x?.areas ?? []).filter((a) => a.mediana);
  const enCamino = (x?.areas ?? []).filter((a) => !a.mediana).slice(0, 6);
  const suya = mio ? x?.areas.find((a) => a.area === mio) : undefined;
  const faltan = mio && !suya?.mediana ? Math.max(1, (x?.minimo ?? 10) - (suya?.n ?? 1)) : 0;

  return (
    <section id="aporta" aria-labelledby="aporta-t" className="scroll-mt-24 rounded-3xl border border-border bg-surface p-6 md:p-8">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.15fr]">
        <div>
          <h2 id="aporta-t" className="text-3xl font-extrabold tracking-tight md:text-4xl">Aporta tu sueldo</h2>
          <p className="mt-2 text-lg text-muted-foreground">Pocas vacantes dicen cuánto pagan. Si cada quien cuenta lo suyo sin dar su nombre, todos negociamos con mejor información.</p>
          <ul className="mt-5 space-y-2.5">
            {["No pedimos tu nombre, correo ni empresa.", "Cada área se muestra solo con 10 aportes o más, nunca uno por uno.", "Lo puedes borrar cuando quieras desde este mismo equipo."].map((t) => <li key={t} className="flex gap-2.5"><Check className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" /> {t}</li>)}
          </ul>
          {listas.length > 0 && (
            <div className="mt-6"><h3 className="font-extrabold">Lo que dicen que ganan</h3>
              <ul className="mt-2 divide-y divide-border">{listas.map((a) => <li key={a.area} className="flex justify-between gap-4 py-2.5"><span>{a.area} <span className="block text-sm text-muted-foreground">{a.n} aportes o más</span></span><span className="font-extrabold tabular-nums">{pesos(a.mediana!)}</span></li>)}</ul></div>
          )}
          {enCamino.length > 0 && (
            <div className="mt-6"><h3 className="font-extrabold">Áreas que se están llenando</h3>
              <ul className="mt-3 space-y-3">{enCamino.map((a) => <li key={a.area}><span className="flex justify-between gap-3 text-sm"><b>{a.area}</b><span className="tabular-nums text-muted-foreground">{a.n} de {x!.minimo}</span></span><span className="mt-1.5 block h-2.5 rounded-full bg-muted" aria-hidden="true"><span className="block h-full rounded-full bg-[#ffc61a]" style={{ width: `${(a.n / x!.minimo) * 100}%` }} /></span></li>)}</ul></div>
          )}
        </div>

        {mio ? (
          <div className="grid place-items-center rounded-2xl bg-[#fff8dc] p-7 text-center text-[#5c4700]" aria-live="polite">
            <div>
              <span className="mx-auto grid size-14 place-items-center rounded-full bg-[#ffd84d] text-[#0a2f5c]"><Check className="size-7" aria-hidden="true" /></span>
              <p className="mt-4 text-2xl font-extrabold text-[#0a2f5c]">Gracias por aportar</p>
              <p className="mx-auto mt-2 max-w-sm">{faltan ? <>A <b>{mio}</b> {faltan === 1 ? "le falta 1 aporte" : `le faltan ${faltan} aportes`} para mostrar su cifra. Pásale el enlace a alguien de tu área.</> : <>Ya cuenta en la cifra de <b>{mio}</b>.</>}</p>
              <a href={`https://wa.me/?text=${encodeURIComponent(`Estamos juntando sueldos reales de ${mio} en RD, de forma anónima y sin decir la empresa. Aporta el tuyo: https://enlacelaboralrd.com/salarios#aporta`)}`} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-[#15803d] px-5 font-extrabold text-white hover:bg-[#126c34]">Invitar por WhatsApp</a>
              <button type="button" onClick={() => void borrar()} className="mx-auto mt-3 flex min-h-11 items-center gap-1.5 text-sm font-bold underline"><Trash2 className="size-4" aria-hidden="true" /> Borrar mi aporte</button>
              {copia && <p className="mt-2 text-sm">Página de prueba: no se guardó nada.</p>}
              {aviso && <p role="alert" className="mt-2 text-sm font-bold">{aviso}</p>}
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void enviar(e)} noValidate className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-bold sm:col-span-2">Sueldo mensual, antes de descuentos
              <span className="mt-1.5 flex h-14 items-center gap-2 rounded-xl border border-input bg-background px-3 focus-within:border-[#1d6ff2] focus-within:ring-2 focus-within:ring-[#1d6ff2]/25"><span className="font-extrabold text-muted-foreground">RD$</span><input inputMode="numeric" autoComplete="off" value={f.monto} onChange={(e) => { const n = Math.min(2_000_000, Number(e.target.value.replace(/\D/g, "")) || 0); pon("monto", n ? n.toLocaleString("en-US") : ""); }} className="h-full w-full min-w-0 bg-transparent text-2xl font-extrabold tabular-nums outline-none" /></span>
            </label>
            <label className="text-sm font-bold">Área<select value={f.area} onChange={(e) => pon("area", e.target.value)} className={campo}><option value="">Escoge tu área</option>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
            <label className="text-sm font-bold">Puesto (opcional)<input value={f.puesto} maxLength={60} autoComplete="off" onChange={(e) => pon("puesto", e.target.value)} className={campo} /></label>
            <label className="text-sm font-bold">Provincia (opcional)<select value={f.provincia} onChange={(e) => pon("provincia", e.target.value)} className={campo}><option value="">Prefiero no decirla</option>{provincias.slice(1).map((p) => <option key={p}>{p}</option>)}</select></label>
            <label className="text-sm font-bold">Experiencia (opcional)<select value={f.experiencia} onChange={(e) => pon("experiencia", e.target.value)} className={campo}><option value="">Prefiero no decirla</option>{nivelesExperiencia.map((n) => <option key={n}>{n}</option>)}</select></label>
            <label className="flex cursor-pointer items-start gap-3 text-sm sm:col-span-2"><input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} className="mt-0.5 size-5 shrink-0 accent-[#1d6ff2]" /><span>Es mi sueldo actual y acepto que se use, sin identificarme, para calcular cifras por área, también en informes para empresas. <Link to="/privacidad" hash="sueldos" className="font-semibold text-[#1557c4] underline">Cómo lo cuidamos</Link></span></label>
            {aviso && <p role="alert" className={`text-sm font-bold sm:col-span-2 ${aviso.startsWith("Listo") ? "text-success" : "text-destructive"}`}>{aviso}</p>}
            <button type="submit" disabled={enviando} className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-[#ffd84d] px-6 text-lg font-extrabold text-[#0a2f5c] hover:bg-[#ffcb1f] disabled:opacity-60 sm:col-span-2">{enviando ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <LockKeyhole className="size-5" aria-hidden="true" />} Aportar de forma anónima</button>
          </form>
        )}
      </div>
    </section>
  );
}
