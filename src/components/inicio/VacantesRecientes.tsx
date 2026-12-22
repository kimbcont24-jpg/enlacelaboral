import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Users } from "lucide-react";

import { TarjetaEspera, VacanteTarjeta } from "@/components/site/VacanteTarjeta";
import { leerTokenBanco, misOportunidades } from "@/lib/banco";
import { cercania, PROVINCIAS_VIVIR, useMiProvincia } from "@/lib/cercania";
import { nombreCorto } from "@/lib/empleos";
import { esPrimerEmpleo } from "@/lib/primer-empleo";
import { esDeLinkedIn, propiasPrimero, type Vacante } from "@/lib/vacantes";

type Filtro = "" | "sueldo" | "cerca" | "casa" | "nuevo";
/** Cada filtro: el botón y cómo se dice al contar («Ves 9 de 120 que dicen el sueldo»). */
const FILTROS: [Filtro, string, string][] = [["", "Todas", ""], ["sueldo", "Con sueldo", "que dicen el sueldo"], ["cerca", "Cerca de ti", "cerca de ti"], ["casa", "Remoto o híbrido", "remotas o híbridas"], ["nuevo", "Sin experiencia", "sin experiencia"]];

const enCasa = (j: Vacante) => j.modalidad === "Remoto" || j.provincia === "Remoto desde RD";
function filtrar(jobs: Vacante[], filtro: Filtro, mia: string): Vacante[] {
  if (filtro === "sueldo") return propiasPrimero(jobs.filter((j) => j.salarioMin > 0));
  if (filtro === "nuevo") return propiasPrimero(jobs.filter(esPrimerEmpleo));
  if (filtro === "casa") return propiasPrimero(jobs.filter((j) => enCasa(j) || j.modalidad === "Híbrido").sort((a, b) => Number(enCasa(b)) - Number(enCasa(a))));
  // Primero las de su provincia y después las de al lado.
  if (filtro === "cerca") { const de = (n: string) => jobs.filter((j) => !enCasa(j) && cercania(j, mia)?.nivel === n); return [...propiasPrimero(de("misma")), ...propiasPrimero(de("cerca"))]; }
  return jobs;
}
/** Columnas de la cuadrícula → cuántas se ven de entrada (con la del Banco completan filas) y cuántas trae «Ver más». */
const columnas = () => (window.innerWidth >= 1024 ? 2 : window.innerWidth >= 640 ? 1 : 0);
const PRIMERAS = [4, 7, 8], TANDA = [6, 8, 9];

/**
 * «Más empleos recientes»: las tarjetas de siempre, en cuadrícula, justo después de las de hoy.
 * Filtrar y «Ver más» pasan aquí mismo, sin cambiar de página. Las primeras vienen dentro de la página; lo demás sale de la
 * lista completa, que se pide al tocar (`pedir`).
 * Quien ya dijo qué busca (su CV o «Vacantes para ti») ve antes las que encajan con él.
 */
export function VacantesRecientes({ total, primeras, enFila, vistasEnFila, jobs, completa, pedir, mias, nombre, puesto }: {
  total: number; /** Las que vinieron en la página. */ primeras: Vacante[]; /** Las que ya salen en la fila de hoy: aquí no se repiten. */ enFila: Set<string>; vistasEnFila: number;
  jobs: Vacante[]; completa: boolean; pedir: () => void; mias: Vacante[]; nombre: string; puesto: string;
}) {
  const [filtro, setFiltro] = useState<Filtro>("");
  // null: como vino la página (el CSS enseña 4, 7 u 8 según el ancho).
  const [van, setVan] = useState<number | null>(null);
  const [mia, guardarMia] = useMiProvincia();
  const personal = mias.length >= 3;
  const paraTi = useMemo(() => (personal ? mias.filter((j) => !esDeLinkedIn(j)).slice(0, 6) : []), [personal, mias]);
  const todas = useMemo(() => {
    if (!completa) return primeras;
    const ya = new Set(paraTi.map((j) => j.id));
    return filtro ? filtrar(jobs, filtro, mia) : jobs.filter((j) => !esDeLinkedIn(j) && !enFila.has(j.id) && !ya.has(j.id));
  }, [completa, primeras, jobs, filtro, mia, enFila, paraTi]);

  const intacta = van === null && !filtro;
  const sinLugar = filtro === "cerca" && !mia;
  const n = van ?? PRIMERAS[2]!;
  const salen = sinLugar || (filtro && !completa) ? [] : todas.slice(0, n);
  const esperan = completa || sinLugar ? 0 : Math.max(0, filtro ? 6 : n - salen.length);
  const hay = filtro ? todas.length : total - vistasEnFila;
  const frase = FILTROS.find((f) => f[0] === filtro)![2];

  const elegir = (f: Filtro) => { setFiltro(f); setVan(f ? PRIMERAS[columnas()]! : null); if (f) pedir(); };
  const verMas = () => { pedir(); const c = columnas(); setVan((v) => (v ?? PRIMERAS[c]!) + TANDA[c]!); };
  const cuenta = (vistas: number) => vistas.toLocaleString("es-DO");

  return (
    <div className="ini-c pt-9 sm:pt-14">
      {personal && (
        <div className="pb-12">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div>
              <h2 className="ini-h2">{nombre ? `${nombre}, estas encajan contigo` : "Estas encajan contigo"}</h2>
              <p className="mt-1.5 text-muted-foreground">{mias.length} vacantes se parecen a lo que buscas{puesto ? ` (${puesto})` : ""}. Las más parecidas primero.</p>
            </div>
            <Link to="/guardadas" search={{ ver: "parati" }} className="ini-borde">Ver mis {mias.length} <ArrowRight className="size-4" aria-hidden="true" /></Link>
          </div>
          <ul data-hilo="tarjetas" className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">{paraTi.map((j) => <li key={j.id} className="grid"><VacanteTarjeta job={j} /></li>)}</ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <h2 id="t-recientes" className="text-[1.4rem] font-extrabold leading-tight tracking-tight text-primary sm:text-[1.6rem]">Más empleos recientes</h2>
          <p className="mt-1 text-[.95rem] text-muted-foreground">Otras vacantes nuevas en Enlace Laboral, por si te abre una puerta distinta.{!personal && <> <Link to="/guardadas" search={{ ver: "parati" }} className="font-bold text-primary underline decoration-primary/30 underline-offset-4 hover:decoration-primary">Dinos qué buscas</Link></>}</p>
        </div>
        <Link to="/vacantes" className="ini-borde">Ver todos los empleos <ArrowRight className="size-4" aria-hidden="true" /></Link>
      </div>

      <div className="mt-3 gap-x-5 md:flex md:flex-wrap md:items-center md:justify-between">
        <div role="group" aria-label="Filtrar estas vacantes" onPointerEnter={pedir} className="-mx-4 flex gap-0.5 overflow-x-auto px-2.5 [scrollbar-width:none] sm:-mx-6 sm:px-4.5 md:mx-0 md:-ml-1.5 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
          {FILTROS.map(([f, t]) => <button key={t} type="button" aria-pressed={filtro === f} onClick={() => elegir(f)} className="ini-filtro">{t}</button>)}
        </div>
        <label className="mt-1 flex shrink-0 items-center gap-1.5 text-[.95rem] text-muted-foreground md:mt-0">Vives en
          <select value={mia} onChange={(e) => guardarMia(e.target.value)} className="h-11 max-w-[13rem] cursor-pointer rounded-xl bg-transparent font-bold text-primary">
            <option value="">elige tu provincia</option>
            {PROVINCIAS_VIVIR.map((p) => <option key={p} value={p}>{nombreCorto(p)}</option>)}
          </select>
        </label>
      </div>

      <ul data-hilo="tarjetas" data-intacta={intacta || undefined} aria-busy={esperan > 0} className="ini-tarjetas mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
        {salen.map((job) => <li key={job.id} className="grid"><VacanteTarjeta job={job} /></li>)}
        {Array.from({ length: Math.min(esperan, 9) }, (_, i) => <li key={`e${i}`} aria-hidden="true" className="grid"><TarjetaEspera /></li>)}
        {(sinLugar || (completa && salen.length === 0)) && (
          <li className="flex flex-col justify-center rounded-3xl border border-dashed border-border bg-surface p-6 sm:col-span-2 sm:min-h-[14rem]">
            <p className="text-lg font-extrabold">{sinLugar ? "¿En qué provincia vives?" : `No hay vacantes ${frase} en este momento`}</p>
            <p className="mt-1 text-muted-foreground">{sinLugar ? "Elígela y te mostramos las que te quedan cerca. Se guarda solo en este equipo." : "Entran nuevas todos los días. Mientras tanto, mira todas."}</p>
            {sinLugar && <select value="" onChange={(e) => guardarMia(e.target.value)} aria-label="Tu provincia" className="mt-4 h-12 max-w-xs rounded-xl border border-input bg-surface px-3 text-base font-semibold"><option value="">Elige tu provincia</option>{PROVINCIAS_VIVIR.map((p) => <option key={p} value={p}>{nombreCorto(p)}</option>)}</select>}
          </li>
        )}
        <TarjetaBanco />
      </ul>

      <div className="flex flex-col items-center gap-2.5 pt-8 text-center sm:pt-9">
        {(intacta || salen.length < hay || esperan > 0) && !sinLugar && <button type="button" data-hilo="mas" onPointerEnter={pedir} onClick={verMas} className="ini-boton h-[3.5rem] px-9 text-[1.05rem]">Ver más vacantes</button>}
        <p data-hilo="ves" aria-live="polite" className="text-[.95rem] text-muted-foreground">
          {intacta
            ? <>Ves {PRIMERAS.map((p, i) => <span key={p} className={["sm:hidden", "hidden sm:inline lg:hidden", "hidden lg:inline"][i]}>{cuenta(p + vistasEnFila)}</span>)} de {total.toLocaleString("es-DO")} vacantes</>
            : filtro ? (completa && !sinLugar ? `Ves ${cuenta(salen.length)} de ${hay.toLocaleString("es-DO")} ${frase}` : "Buscando…") : `Ves ${cuenta(salen.length + vistasEnFila)} de ${total.toLocaleString("es-DO")} vacantes`}
        </p>
      </div>
    </div>
  );
}

/** El Banco de Talento es la última tarjeta: para quien no encontró la suya. Si ya está inscrito, le dice cómo va. */
function TarjetaBanco() {
  const [token, setToken] = useState("");
  const [pendientes, setPendientes] = useState(0);
  useEffect(() => {
    const t = leerTokenBanco();
    if (!t) return;
    setToken(t);
    void misOportunidades(t).then((o) => setPendientes(o.filter((x) => x.estado === "pendiente").length)).catch(() => undefined);
  }, []);
  const [titulo, texto, boton] = !token
    ? ["¿No está la tuya? Que las empresas te busquen a ti", "Banco de Talento: gratis, en 1 minuto. Tu contacto, solo si dices que sí.", "Quiero entrar"]
    : pendientes
      ? [pendientes === 1 ? "Una empresa pidió tu perfil" : `${pendientes} empresas pidieron tu perfil`, "Mira la oportunidad y dinos sí o no con un toque.", "Responder"]
      : ["Tu perfil ya está en el Banco de Talento", "Te avisamos cuando una empresa lo pida, y tú decides si sí o si no.", "Ver mi perfil"];
  return (
    <li className="grid">
      <a href={token ? `/banco-de-talento?t=${token}` : "/banco-de-talento?o=portada"} className="group flex flex-col rounded-3xl bg-[linear-gradient(135deg,#ffd84d,#ffe48a)] p-5 text-[#0a2f5c]">
        <span className="grid size-11 place-items-center rounded-[30%] bg-[#0a2f5c] text-[#ffd84d]"><Users className="size-5" aria-hidden="true" /></span>
        <span className="mt-3.5 font-display text-[1.2rem] font-bold leading-snug tracking-tight">{titulo}</span>
        <span className="mt-2 text-[.97rem] leading-normal">{texto}</span>
        <span className="mt-auto pt-4"><span className="grid h-11 place-items-center rounded-xl bg-[#0a2f5c] font-bold text-white transition-colors group-hover:bg-[#123f78]">{boton}</span></span>
      </a>
    </li>
  );
}
