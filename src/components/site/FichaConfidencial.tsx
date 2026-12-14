import { EyeOff, LockKeyhole, ShieldCheck } from "lucide-react";

import { correoGratis, esCorreo, MOTIVOS, SECTORES, TAMANOS, type Ficha } from "@/lib/confidencial";

const cajaBase = "mt-1 w-full rounded-xl border border-border bg-surface px-4 py-3 text-base outline-none focus:border-primary";
const rot = "text-sm font-bold";

/** Interruptor «Publicar como confidencial». */
export function InterruptorConfidencial({ activo, onCambio }: { activo: boolean; onCambio: (v: boolean) => void }) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors ${activo ? "border-[#0a2f5c] bg-[#0a2f5c]/[0.05]" : "border-border hover:border-[#0a2f5c]/40"}`}>
      <input type="checkbox" checked={activo} onChange={(e) => onCambio(e.target.checked)} className="mt-1 size-5 accent-[#0a2f5c]" />
      <span>
        <span className="flex items-center gap-2 font-extrabold"><EyeOff className="size-4 text-[#0a2f5c]" /> Publicar como confidencial</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">Los candidatos no verán el nombre de la empresa. Enlace Laboral sí necesita saber quién publica, para proteger a los candidatos de estafas.</span>
      </span>
    </label>
  );
}

/**
 * Ficha privada de una vacante confidencial. Nada de esto se publica, salvo el sector, el tamaño
 * y (si se pide) dónde reciben los CV.
 */
export function FormFichaConfidencial({ f, set, conContacto = true, caja = cajaBase }: { f: Ficha; set: (cambios: Partial<Ficha>) => void; conContacto?: boolean; caja?: string }) {
  const txt = (k: keyof Ficha) => (e: { target: { value: string } }) => set({ [k]: e.target.value } as Partial<Ficha>);
  const correoMal = f.correo_corporativo.trim().length > 5 && !esCorreo(f.correo_corporativo);
  const personal = !correoMal && correoGratis(f.correo_corporativo);
  return (
    <div className="space-y-4 rounded-2xl border border-[#0a2f5c]/25 bg-[#0a2f5c]/[0.03] p-4 sm:p-5">
      <div>
        <p className="flex items-center gap-2 font-extrabold"><LockKeyhole className="size-4 text-[#0a2f5c]" /> Ficha privada de la vacante</p>
        <p className="mt-1 text-sm text-muted-foreground">Solo la ve el equipo de Enlace Laboral. Nunca se publica ni se comparte con candidatos.</p>
      </div>

      <fieldset>
        <legend className={rot}>¿Quién publica?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {([["empresa", "La misma empresa que contrata"], ["consultora", "Una consultora o reclutador a nombre de un cliente"]] as const).map(([v, t]) => (
            <label key={v} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold ${f.quien === v ? "border-[#0a2f5c] bg-white" : "border-border"}`}>
              <input type="radio" name="conf-quien" checked={f.quien === v} onChange={() => set({ quien: v })} className="size-4 accent-[#0a2f5c]" /> {t}
            </label>
          ))}
        </div>
        {f.quien === "consultora" && <p className="mt-2 text-xs text-muted-foreground">Las vacantes de consultoras se revisan antes de publicarse.</p>}
      </fieldset>

      {f.quien === "consultora" && (
        <label className="block"><span className={rot}>Nombre de tu consultora o tu nombre como reclutador</span><input maxLength={200} value={f.consultora} onChange={txt("consultora")} className={caja} /></label>
      )}
      <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <label className="block"><span className={rot}>{f.quien === "consultora" ? "Empresa cliente (la que contrata)" : "Nombre real de la empresa"}</span><input maxLength={200} value={f.empresa_real} onChange={txt("empresa_real")} autoComplete="organization" className={caja} /></label>
        <label className="block"><span className={rot}>RNC <span className="font-normal text-muted-foreground">(opcional)</span></span><input maxLength={20} inputMode="numeric" value={f.rnc} onChange={(e) => set({ rnc: e.target.value.replace(/[^\d-]/g, "") })} className={caja} /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className={rot}>Persona responsable</span><input maxLength={200} value={f.responsable} onChange={txt("responsable")} autoComplete="name" placeholder="Nombre y apellido" className={caja} /></label>
        <label className="block"><span className={rot}>Teléfono</span><input maxLength={40} inputMode="tel" value={f.telefono} onChange={txt("telefono")} autoComplete="tel" placeholder="809-000-0000" className={caja} /></label>
      </div>
      <label className="block">
        <span className={rot}>Correo de la persona responsable</span>
        <input type="email" maxLength={200} value={f.correo_corporativo} onChange={txt("correo_corporativo")} placeholder="nombre@empresa.com.do" className={`${caja}${correoMal ? " !border-destructive" : ""}`} />
        <span className={`mt-1 block text-xs ${correoMal ? "font-semibold text-destructive" : "text-muted-foreground"}`}>{correoMal ? "Revisa el correo: parece incompleto." : "Mejor si es el correo de la empresa (nombre@empresa.com). No se publica."}</span>
      </label>
      {personal && (
        <div className="-mt-1 space-y-3 rounded-xl bg-[#fff8e6] p-3 text-sm text-[#6b4500]">
          <p><span className="font-bold">Con Gmail, Hotmail u Outlook sí puedes publicarla confidencial, con un paso más:</span> antes de que salga, te llamamos o te escribimos por WhatsApp al teléfono que dejaste para confirmar que la empresa es real. Así protegemos a los candidatos.</p>
          <label className="block text-foreground"><span className={rot}>Instagram o página del negocio <span className="font-normal text-muted-foreground">(opcional, nos ayuda a verificar más rápido)</span></span><input maxLength={200} value={f.redes ?? ""} onChange={txt("redes")} placeholder="@tunegocio o www.tunegocio.com" className={caja} /></label>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className={rot}>Sector</span><select value={f.sector} onChange={txt("sector")} className={caja}><option value="">Elige uno</option>{SECTORES.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="block"><span className={rot}>Tamaño de la empresa</span><select value={f.tamano} onChange={txt("tamano")} className={caja}><option value="">Elige uno</option>{TAMANOS.map((s) => <option key={s}>{s}</option>)}</select></label>
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">El sector y el tamaño sí se muestran: le dan contexto al candidato sin revelar la empresa.</p>
      <label className="block"><span className={rot}>¿Por qué es confidencial?</span><select value={f.motivo} onChange={txt("motivo")} className={caja}><option value="">Elige uno</option>{MOTIVOS.map((s) => <option key={s}>{s}</option>)}</select></label>
      {f.motivo.startsWith("Reemplazo") && <p className="-mt-2 rounded-xl bg-[#fff8e6] p-3 text-xs text-[#6b4500]">En un reemplazo, revisa que el puesto, las funciones y la zona no hagan obvio de qué empresa se trata. No incluiremos la vacante en el flyer ni en la foto.</p>}
      {conContacto && (
        <label className="block">
          <span className={rot}>¿Dónde reciben los CV?</span>
          <input maxLength={200} value={f.contacto_publico} onChange={txt("contacto_publico")} placeholder="Ej.: vacantes.confidencial@gmail.com o WhatsApp 809-000-0000" className={caja} />
          <span className="mt-1 block text-xs text-muted-foreground">Esto sí se publica. Puede ser un correo genérico o un WhatsApp que no revele la empresa.</span>
        </label>
      )}
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={f.autorizacion} onChange={(e) => set({ autorizacion: e.target.checked })} className="mt-1 size-4 accent-[#0a2f5c]" />
        <span>Confirmo que la vacante es real y que tengo autorización de la empresa para publicarla.</span>
      </label>
      <p className="flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" /> Toda vacante confidencial sale con el sello «Empresa real verificada por Enlace». Así los candidatos confían en aplicar aunque no vean el nombre.</p>
    </div>
  );
}
