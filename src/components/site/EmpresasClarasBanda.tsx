import { useMemo } from "react";
import { Capitulo } from "@/components/site/Capitulo";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Award, Trophy } from "lucide-react";

import { EmpresaAvatar } from "@/components/site/EmpresaAvatar";
import { NIVELES_SELLO, NOMBRE_SELLO, rankingEmpresas, resumirClaras, type ResumenClaras } from "@/lib/motivar-empresas";
import { useVacantes } from "@/lib/vacantes";

const MES = new Intl.DateTimeFormat("es-DO", { month: "long", timeZone: "America/Santo_Domingo" });

/**
 * Saca a la vista el ranking «Empresa que publica claro» (/empresas-claras), que antes no tenía enlaces en el sitio.
 * - «completa»: banda azul con el podio del mes y el llamado a ganar el sello (en /empresas y en el inicio).
 * - «compacta»: franja corta con las 3 primeras y el enlace al ranking (en el directorio de empresas).
 * Psicología: reconocimiento público + comparación social. La empresa ve a sus pares con sello y sabe qué le falta (casi siempre, el sueldo).
 * Si los datos no han llegado o hay menos de 3 empresas con sello, no se muestra (nunca cifras en cero).
 */
/** ¿Sale el ranking? (3 o más empresas con sello). La portada lo usa para numerar seguido sus secciones. */
export function useHayRanking(): boolean {
  const { jobs } = useVacantes();
  return useMemo(() => rankingEmpresas(jobs).filter((f) => f.sello).length >= 3, [jobs]);
}

// «enBloque»: en la portada va dentro del bloque azul con olas y no lleva fondo propio.
// Fuera de ese bloque (p. ej. /empresas) lleva su propio azul: sin él, las letras blancas quedaban sobre fondo claro.
type Props = { variante?: "completa" | "compacta"; enBloque?: boolean };

/**
 * `resumen`: el ranking ya calculado (lo manda el servidor con la página). Con él, la banda no necesita bajar
 * la lista completa de vacantes; sin él, la calcula con la lista como siempre.
 */
export function EmpresasClarasBanda({ resumen, ...resto }: Props & { resumen?: ResumenClaras | null }) {
  return resumen ? <Banda datos={resumen} {...resto} /> : <BandaConLista {...resto} />;
}

function BandaConLista(props: Props) {
  const { jobs } = useVacantes();
  const datos = useMemo(() => resumirClaras(jobs), [jobs]);
  return <Banda datos={datos} {...props} />;
}

function Banda({ variante = "completa", enBloque = false, datos }: Props & { datos: ResumenClaras }) {
  const { podio, total, oro } = datos;
  if (podio.length < 3) return null;
  const mes = MES.format(new Date());

  if (variante === "compacta") {
    return (
      <Link to="/empresas-claras" className="group flex flex-col gap-3 rounded-2xl bg-[#0a2f5c] p-4 text-white ring-1 ring-[#f5a700]/40 transition hover:ring-[#f5a700] sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <span className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full" style={{ background: NIVELES_SELLO[0]!.fondo }}><Trophy className="size-5 text-[#8a5a00]" aria-hidden="true" /></span>
          <span className="leading-tight">
            <span className="block text-[11px] font-extrabold uppercase tracking-wider text-[#ffd84d]">Ranking de {mes}</span>
            <span className="block font-display text-base font-bold sm:text-lg">{total} empresas tienen el sello «{NOMBRE_SELLO}»</span>
            <span className="mt-0.5 block text-xs text-white/70">Lideran: {podio.map((f) => f.nombre).join(" · ")}</span>
          </span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-white px-4 py-2 text-sm font-bold text-[#0a2f5c] sm:self-auto">Ver el ranking <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></span>
      </Link>
    );
  }

  const lugares = ["1.º", "2.º", "3.º"];
  // Si las tres empatan en puntos, un podio 1-2-3 sin explicación confunde: se dice cómo se desempata.
  const empate = podio.every((f) => f.puntaje === podio[0]!.puntaje);
  return (
    <section aria-labelledby="t-empresas-claras" className={`relative overflow-hidden px-4 pb-12 pt-10 text-white sm:px-6 md:pb-16 md:pt-12 ${enBloque ? "" : "bg-[#0a2f5c] md:pt-16"}`}>
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-24 size-96 rounded-full bg-[#1d6ff2] opacity-20 blur-3xl" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_1fr] [&>*]:min-w-0">
        <div>
          <Capitulo n={enBloque ? 5 : undefined} oscuro>Ranking de {mes}</Capitulo>
          <h2 id="t-empresas-claras" className="titulo-seccion mt-3">
            {total} empresas ya ganaron el sello <span className="texto-acento">«{NOMBRE_SELLO}»</span>
          </h2>
          <p className="mt-3 max-w-xl text-white/80">Sus vacantes dicen sueldo, requisitos, funciones y cómo aplicar. Los candidatos confían más en ellas y aplican con menos dudas. {oro > 0 && <>Este mes, {oro} {oro === 1 ? "tiene" : "tienen"} sello Oro.</>}</p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {NIVELES_SELLO.map((n) => (
              <li key={n.nivel} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold" style={{ background: n.fondo, color: n.color }}>
                <Award className="size-3.5" strokeWidth={2.6} aria-hidden="true" /> {n.t}: {n.puntaje}+ puntos · {n.vacantes} {n.vacantes === 1 ? "vacante" : "vacantes"}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-white/70">Lo que más suma: <span className="font-bold text-white">publicar el sueldo</span>. Sin sueldo no se llega al sello.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/empresas-claras" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 font-bold text-[#0a2f5c] transition hover:bg-[#eef5ff]">Ver el ranking completo <ArrowRight className="size-4" aria-hidden="true" /></Link>
            <Link to="/empresas" hash="publicar" className="inline-flex h-11 items-center gap-2 rounded-full bg-white/10 px-6 font-bold ring-1 ring-white/30 transition hover:bg-white/20">Gana tu sello: publica gratis</Link>
          </div>
        </div>

        <ol className="grid gap-3" aria-label="Las tres primeras del ranking">
          <li className="flex items-center justify-center gap-1.5 text-center text-xs font-bold text-white/80"><Trophy className="size-3.5 shrink-0 text-[#ffd84d]" aria-hidden="true" /> {empate ? `Empatadas en ${podio[0]!.puntaje} pts: van primero las de mejor sello y más vacantes` : "Van por nivel del sello y, después, por puntos"}</li>
          {podio.map((f, i) => (
            <li key={f.slug}>
              <Link to="/empresa/$id" params={{ id: f.slug }} className="flex items-center gap-3 rounded-2xl bg-white p-3.5 text-foreground sm:gap-4 sm:p-4 shadow-[0_18px_40px_-24px_rgb(0_0_0/0.6)] transition hover:-translate-y-0.5" style={{ boxShadow: `inset 0 0 0 2px ${f.sello!.borde}` }}>
                <span className="w-7 shrink-0 text-center font-display text-lg sm:w-9 sm:text-xl font-bold" style={{ color: f.sello!.color }}>{lugares[i]}</span>
                <EmpresaAvatar nombre={f.nombre} className="size-11 shrink-0 text-lg" />
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate font-bold">{f.nombre}</span>
                  <span className="block text-xs text-muted-foreground">{f.vacantes} {f.vacantes === 1 ? "vacante" : "vacantes"} · {f.conSueldo}% con sueldo</span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold" style={{ background: f.sello!.fondo, color: f.sello!.color }}><Award className="size-3.5" strokeWidth={2.6} aria-hidden="true" /> {f.sello!.t}</span>
                  <span className="mt-1 block text-xs font-bold text-muted-foreground">{f.puntaje} pts</span>
                </span>
              </Link>
            </li>
          ))}
          <li className="text-center text-xs text-white/60">El sello mide la información que traen las vacantes de cada empresa, no la calidad del empleo.</li>
        </ol>
      </div>
    </section>
  );
}
