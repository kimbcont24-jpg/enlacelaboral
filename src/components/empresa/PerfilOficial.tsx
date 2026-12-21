import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, Bell, BellRing, Briefcase, Building2, Eye, Globe, Handshake, PenLine, Search, Share2, ShieldCheck } from "lucide-react";
import { LogoCirculo } from "@/components/site/EmpresaAvatar";
import { LogoMarca } from "@/components/site/Logo";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { VacanteTarjeta } from "@/components/site/VacanteTarjeta";
import type { CifrasPulso } from "@/components/site/PulsoHoy";
import { Calificaciones } from "@/components/empresa/Calificaciones";
import { Contador } from "@/components/empresa/Radiografia";
import { MarcaEmpleadora } from "@/components/empresa/Marca";
import { Opinar } from "@/components/empresa/Opinar";
import type { Marca } from "@/lib/motivar-empresas";
import type { OpinionesEmpresa, TipoOpinion } from "@/lib/opiniones";
import type { Vacante } from "@/lib/vacantes";

const COMPROMISO = [
  ["Nunca cobramos al candidato", "Buscar y aplicar es gratis, siempre."],
  ["Revisamos cada vacante", "La miramos antes de publicarla para reducir estafas."],
  ["Decimos lo que falta", "Si una vacante no tiene sueldo, lo indicamos tal cual."],
] as const;

/** Personas (círculos) y empresas (cuadros) enlazadas a través del símbolo de Enlace. */
function EscenaEnlace() {
  const personas = [[90, 70], [190, 190], [60, 250], [300, 90], [380, 235]] as const;
  const empresas = [[1110, 80], [1010, 200], [1140, 250], [900, 90], [820, 230]] as const;
  return (
    <svg aria-hidden="true" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
      {[...personas, ...empresas].map(([x, y], i) => (
        <path key={i} className="fx-marcha" d={`M${x} ${y} Q ${(x + 600) / 2} ${y < 160 ? y - 45 : y + 45} 600 140`} fill="none" stroke={x < 600 ? "#5aa0ff" : "#ffd84d"} strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="4 10" strokeLinecap="round" />
      ))}
      {personas.map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}><circle r="19" fill="#0d3a70" stroke="#5aa0ff" strokeWidth="2" /><circle cy="-5" r="5.5" fill="#cfe2ff" /><path d="M-10 11a10 9 0 0 1 20 0z" fill="#cfe2ff" /></g>
      ))}
      {empresas.map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}><rect x="-19" y="-19" width="38" height="38" rx="10" fill="#0d3a70" stroke="#ffd84d" strokeWidth="2" /><path d="M-9 10V-9H5V10M5 -1H10V10M-4 -3H0M-4 3H0" fill="none" stroke="#ffe9a3" strokeWidth="2.4" /></g>
      ))}
    </svg>
  );
}

export function PerfilOficial({ nombre, descripcion, marca, pulso, vacantes, opiniones, sigue, onSeguir, onCompartir }: {
  nombre: string; descripcion: string; marca: Marca | null | undefined; pulso: CifrasPulso | null; vacantes: Vacante[];
  opiniones: OpinionesEmpresa | undefined; sigue: boolean; onSeguir: () => void; onCompartir: () => void;
}) {
  const [opinar, setOpinar] = useState<TipoOpinion | null>(null);
  const conMarca = !!marca && !!((marca.fotos ?? []).length || (marca.beneficios ?? []).length || marca.cultura || marca.dia);
  const cifras = pulso ? [
    { t: "Vacantes activas", n: pulso.total, to: "/vacantes" },
    { t: "Empresas e instituciones contratando", n: pulso.empresas, to: "/empresas-contratando" },
    { t: pulso.deHoy ? "Vacantes nuevas hoy" : "Vacantes nuevas ayer", n: pulso.nuevas, to: "/vacantes" },
    { t: "Provincias con oportunidades", n: pulso.provincias, to: "/explorar" },
  ] as const : [];
  const boton = "inline-flex h-12 items-center justify-center gap-2 rounded-full px-5 font-bold transition";
  return (
    <div className="min-h-screen bg-[#f3f6fb] text-foreground">
      <Header />
      <div className="relative h-56 overflow-hidden bg-gradient-to-br from-[#06142a] via-[#0a2f5c] to-[#1557c4] sm:h-80">
        {marca?.portada ? <img src={marca.portada} alt={`Portada de ${nombre}`} className="absolute inset-0 size-full object-cover" /> : (
          <>
            <EscenaEnlace />
            <div aria-hidden="true" className="absolute left-1/2 top-[44%] grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-3xl bg-white shadow-[0_0_60px_rgb(90_160_255/0.65)] sm:size-24"><LogoMarca className="size-14 sm:size-16" /></div>
          </>
        )}
      </div>

      <main className="mx-auto -mt-12 max-w-5xl px-4 pb-16 sm:-mt-16 sm:px-6">
        <section className="relative rounded-3xl border-2 border-[#ffd84d] bg-surface p-5 text-center shadow-[0_30px_60px_-35px_rgb(10_47_92/0.55)] sm:p-8">
          <div className="relative mx-auto -mt-16 w-fit sm:-mt-24">
            <svg aria-hidden="true" viewBox="0 0 100 100" className="pointer-events-none absolute -inset-[7px] size-[calc(100%+14px)]"><circle className="fx-marcha" cx="50" cy="50" r="49" fill="none" stroke="#ffd84d" strokeOpacity="0.75" strokeWidth="1.5" strokeDasharray="3 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
            {marca?.logo ? <LogoCirculo src={marca.logo} className="size-24 sm:size-32" /> : <span className="grid size-24 place-items-center rounded-full bg-white shadow-lg sm:size-32"><LogoMarca className="size-16" /></span>}
          </div>
          <p className="mx-auto mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#ffd84d] px-3.5 py-1.5 text-[13px] font-extrabold text-[#0a2f5c]"><BadgeCheck className="size-4" /> Perfil oficial de Enlace</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-5xl">{nombre}</h1>
          <p className="mx-auto mt-2 max-w-xl text-base text-muted-foreground sm:text-lg">La casa donde el talento dominicano y las empresas se encuentran.</p>

          <div className="mx-auto mt-5 grid max-w-2xl gap-2 sm:grid-cols-3">
            <Link to="/vacantes" className={`${boton} bg-[#1d6ff2] text-white hover:bg-[#1557c4]`}><Search className="size-4" /> Busco empleo</Link>
            <Link to="/empresas" className={`${boton} bg-[#0a2f5c] text-white hover:bg-[#0d3a70]`}><Building2 className="size-4" /> Quiero publicar</Link>
            <Link to="/alianzas" className={`${boton} border-2 border-[#0a2f5c] text-[#0a2f5c] hover:bg-secondary`}><Handshake className="size-4" /> Quiero ser aliado</Link>
          </div>

          {cifras.length > 0 && (
            <ul className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-4">
              {cifras.map((c) => (
                <li key={c.t} className="bg-surface">
                  <Link to={c.to} className="block h-full p-4 transition-colors hover:bg-[#f7f9fd]">
                    <span className="block font-display text-2xl font-bold leading-none text-[#1557c4] md:text-[2rem]"><Contador a={c.n} /></span>
                    <span className="mt-1.5 block text-xs font-semibold text-muted-foreground">{c.t}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-bold text-[#1557c4]">
            <button type="button" onClick={onSeguir} aria-pressed={sigue} className="inline-flex items-center gap-1.5 hover:underline">{sigue ? <BellRing className="size-4" /> : <Bell className="size-4" />} {sigue ? "Siguiendo" : "Seguir"}</button>
            <button type="button" onClick={onCompartir} className="inline-flex items-center gap-1.5 hover:underline"><Share2 className="size-4" /> Compartir</button>
            <button type="button" onClick={() => setOpinar("trabajo")} className="inline-flex items-center gap-1.5 hover:underline"><PenLine className="size-4" /> Calificar</button>
            <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Globe className="size-4" /> enlacelaboralrd.com</span>
          </div>
        </section>

        <section className="mt-6" aria-labelledby="compromiso">
          <h2 id="compromiso" className="font-display text-xl font-bold tracking-tight">Nuestro compromiso</h2>
          <ul className="mt-3 grid gap-3 md:grid-cols-3">
            {COMPROMISO.map(([t, x], i) => { const I = [ShieldCheck, Eye, BadgeCheck][i]!; return (
              <li key={t} className="rounded-3xl border border-border bg-surface p-5"><span className="grid size-11 place-items-center rounded-full bg-[#ecfaf2] text-[#0f7a43]"><I className="size-5" /></span><p className="mt-3 font-extrabold">{t}</p><p className="mt-1 text-sm text-muted-foreground">{x}</p></li>
            ); })}
          </ul>
        </section>

        <section className="mt-6 rounded-3xl border border-border bg-surface p-6 md:p-7">
          <h2 className="font-display text-xl font-bold tracking-tight">Quiénes somos</h2>
          <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-muted-foreground">{descripcion}</p>
        </section>

        {conMarca && marca && <div className="mt-6"><MarcaEmpleadora m={marca} nombre={nombre} /></div>}

        <section className="mt-6" aria-labelledby="equipo">
          <h2 id="equipo" className="font-display text-xl font-bold tracking-tight">Únete a nuestro equipo</h2>
          {vacantes.length ? (
            <div className="mt-3 grid gap-4 sm:grid-cols-2">{vacantes.map((v) => <VacanteTarjeta key={v.id} job={v} />)}</div>
          ) : (
            <div className="mt-3 rounded-3xl border border-dashed border-border bg-surface p-6">
              <p className="flex items-center gap-2 font-bold"><Briefcase className="size-5 text-[#1557c4]" /> Hoy no tenemos puestos abiertos en nuestro equipo.</p>
              <p className="mt-1 text-sm text-muted-foreground">Las vacantes que ves en Enlace son de otras empresas, instituciones y consultoras.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={onSeguir} className="btn-aplicar inline-flex h-11 items-center gap-2 rounded-full px-5"><Bell className="size-4" /> {sigue ? "Ya nos sigues" : "Seguir a Enlace"}</button>
                <Link to="/vacantes" className="inline-flex h-11 items-center rounded-full border border-border px-5 font-bold hover:bg-secondary">Ver las vacantes publicadas en Enlace</Link>
              </div>
            </div>
          )}
        </section>

        <div className="mt-6 rounded-3xl border border-border bg-surface p-6 md:p-7">
          <Calificaciones datos={opiniones} nombre={nombre} onOpinar={setOpinar} />
        </div>
      </main>
      <Footer />
      {opinar && <Opinar slug="enlace-rd" nombre={nombre} tipoInicial={opinar} onCerrar={() => setOpinar(null)} />}
    </div>
  );
}
