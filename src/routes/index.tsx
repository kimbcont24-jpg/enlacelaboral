import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CierreInicio } from "@/components/inicio/CierreInicio";
import inicioCss from "@/components/inicio/inicio.css?url";
import { ConsejosTramo, DueloTramo, EmpresasTramo, ExploraTramo, FeriasTramo, ObservatorioTramo, SeccionesTramo, TodasTramo, Tramo } from "@/components/inicio/Tramos";
import { VacantesRecientes } from "@/components/inicio/VacantesRecientes";
import { CanalWhatsApp } from "@/components/site/CanalWhatsApp";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { Hero } from "@/components/site/Hero";
import { NuevasHoy, NUEVAS_EN_PORTADA } from "@/components/site/NuevasHoy";
import { PulsoHoy } from "@/components/site/PulsoHoy";
import { RegaliaBanda } from "@/components/site/RegaliaBanda";
import { SigueInstagram } from "@/components/site/SigueInstagram";
import { supabase } from "@/integrations/supabase/client";
import { tienePerfil, useAfinidades, useMiPerfil } from "@/lib/afinidad";
import { useContenido } from "@/lib/contenido";
import type { PaquetePortada } from "@/lib/paquete-portada";
import { diaRD, esDeLinkedIn, nuevasPorDia, rowToVacante, SELECT, useVacantesSi, type Vacante, type VacanteRow } from "@/lib/vacantes";

/**
 * Respaldo del paquete: si el servidor no tiene a tiempo su copia de la lista, las 6 vacantes más recientes salen de una consulta
 * corta (así Google y quien abre con internet lento las ven de una). Solo en el servidor y con espera máxima de 1.5 s.
 */
// Copia en memoria por 5 minutos: así no se le pregunta a la base en cada visita (gasta créditos).
let memo: { t: number; l: Vacante[] } | null = null;
async function recientesServidor(): Promise<Vacante[]> {
  if (typeof window !== "undefined") return [];
  if (memo && Date.now() - memo.t < 5 * 60_000) return memo.l;
  const consulta = supabase.from("vacantes").select(SELECT).eq("estado", "publicada").order("created_at", { ascending: false }).limit(15);
  const limite = new Promise<null>((ok) => setTimeout(() => ok(null), 1500));
  try {
    const r = await Promise.race([consulta, limite]);
    if (!r || r.error || !r.data) return [];
    const l = (r.data as unknown as VacanteRow[]).map(rowToVacante).filter((j) => !esDeLinkedIn(j)).slice(0, 6);
    if (l.length) memo = { t: Date.now(), l };
    return l;
  } catch { return []; }
}

export const Route = createFileRoute("/")({
  // El servidor manda con la página todo lo que se ve, ya contado con su copia de la lista (ver lib/paquete-portada).
  // El paquete solo lo arma el servidor, y se importa aquí adentro a propósito: lo que usa un `loader` viaja en el arranque
  // de TODAS las páginas, y este trae consigo las piezas de la portada. En el navegador esta rama ni siquiera existe.
  loader: async () => {
    const paquete = import.meta.env.SSR ? await (await import("@/lib/paquete-portada")).paquetePortada() : null;
    return { paquete, iniciales: paquete ? [] : await recientesServidor() };
  },
  head: () => ({
    meta: [
      { title: "Empleos en República Dominicana | Enlace Laboral RD" },
      { name: "description", content: "Busca empleo en República Dominicana: vacantes reales en Santo Domingo, Santiago y todo el país, con salario visible cuando la vacante lo dice. Aplicar es gratis." },
      { property: "og:title", content: "Enlace Laboral RD · Empleos en República Dominicana" },
      { property: "og:url", content: "https://enlacelaboralrd.com/" },
    ],
    links: [{ rel: "canonical", href: "https://enlacelaboralrd.com/" }, { rel: "stylesheet", href: inicioCss }, ...FONDOS],
  }),
  component: Home,
});

/** El fondo de la portada se pide de primero: es lo más grande que se ve al abrir. */
const FONDOS = [["movil", "(min-width: 481px) and (max-width: 1023px)"], ["", "(min-width: 1024px)"]].map(([n, media]) => ({ rel: "preload", as: "image", href: `/img/portada/rd-noche${n ? `-${n}` : ""}.webp`, media, fetchPriority: "high" as const }));

const TODAS = "Toda República Dominicana";
const NINGUNA: Vacante[] = [];

/**
 * Los datos del inicio: los que vinieron en la página. Si llegaron viejos de la CDN (pasa cuando nadie entra por un rato) o la
 * persona viene de otra página del sitio, se pide la versión al día: 15 KB, no la lista completa.
 */
const FRESCO_MS = 25 * 60_000;
function useDatosInicio(paquete: PaquetePortada | null) {
  const [pedir, setPedir] = useState(false);
  useEffect(() => { if (!paquete || Date.now() - paquete.hora > FRESCO_MS || diaRD(paquete.hora) !== diaRD(Date.now())) setPedir(true); }, [paquete]);
  const q = useQuery({
    queryKey: ["inicio"], enabled: pedir, staleTime: 5 * 60_000, gcTime: 30 * 60_000, retry: 1,
    queryFn: async (): Promise<PaquetePortada> => { const r = await fetch("/api/portada"); if (!r.ok) throw new Error(`portada ${r.status}`); return (await r.json()) as PaquetePortada; },
  });
  return { p: q.data ?? paquete, fallo: q.isError };
}

/** El hilo que une la página baja cuando todo lo demás ya está listo, y solo en esta página. */
function useHilo(raiz: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    let quitar: (() => void) | undefined, vivo = true;
    const poner = () => { void import("@/components/inicio/hilo").then((m) => { if (vivo && raiz.current) quitar = m.iniciarHilo(raiz.current); }).catch(() => undefined); };
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const pronto = () => { if (ric) ric(poner, { timeout: 2500 }); else window.setTimeout(poner, 400); };
    if (document.readyState === "complete") pronto(); else window.addEventListener("load", pronto, { once: true });
    return () => { vivo = false; window.removeEventListener("load", pronto); quitar?.(); };
  }, [raiz]);
}

function Home() {
  const navigate = useNavigate();
  const t = useContenido();
  const { iniciales, paquete } = Route.useLoaderData();
  const { p, fallo } = useDatosInicio(paquete);
  const raiz = useRef<HTMLElement>(null);
  useHilo(raiz);

  // La lista completa (≈400 KB) se pide cuando hace falta: la persona busca, filtra, quiere ver más o ya dijo qué busca.
  const [pedida, setPedida] = useState(false);
  const pedir = useCallback(() => setPedida(true), []);
  const perfil = useMiPerfil();
  const { jobs, completa } = useVacantesSi(pedida || tienePerfil(perfil) || fallo);
  const { mapa: afin } = useAfinidades(jobs);
  // Quien ya dijo qué busca ve primero lo suyo; los demás, lo más reciente.
  const mias = useMemo(() => [...afin.values()].sort((a, b) => b.puntos - a.puntos || b.job.creado.localeCompare(a.job.creado)).map((r) => r.job), [afin]);

  // En la portada solo salen vacantes propias de Enlace; las de LinkedIn quedan en /vacantes, identificadas (y en los filtros).
  const delDia = useMemo(() => (completa ? nuevasPorDia(jobs) : { hoy: p?.hoy ?? NINGUNA, ayer: p?.ayer ?? NINGUNA }), [completa, jobs, p]);
  const [vistasEnFila, setVistasEnFila] = useState(NUEVAS_EN_PORTADA);
  const enFila = useMemo(() => new Set((delDia.hoy.length ? delDia.hoy : delDia.ayer).slice(0, vistasEnFila).map((j) => j.id)), [delDia, vistasEnFila]);
  const total = p?.total ?? jobs.length;

  const [puesto, setPuesto] = useState("");
  const [provincia, setProvincia] = useState(TODAS);
  const buscar = () => void navigate({ to: "/vacantes", search: { q: puesto || undefined, provincia: provincia === TODAS ? undefined : provincia } });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main ref={raiz} className="ini relative">
        <Hero puesto={puesto} provincia={provincia} onPuesto={setPuesto} onProvincia={setProvincia} onBuscar={buscar} onEmpezar={pedir} tarjetas={p?.tarjetas ?? NINGUNA} />

        {/* Lo recién publicado, antes que todo: la gente vuelve por lo nuevo */}
        <Tramo h="vac" className="ini-vac">
          <div className="ini-z">
            <PulsoHoy cifras={p?.pulso ?? null} fecha={p?.fechaCorta ?? ""} />
            <NuevasHoy hoy={delDia.hoy} ayer={delDia.ayer} resumen={p?.resumenDia ?? null} completa={completa} pedir={pedir} alMostrar={setVistasEnFila} />
          </div>
        </Tramo>
        <Tramo h="rec" aria-labelledby="t-recientes">
          <VacantesRecientes total={total} primeras={p?.recientes ?? iniciales} enFila={enFila} vistasEnFila={enFila.size} jobs={jobs} completa={completa} pedir={pedir} mias={mias} nombre={perfil?.nombre.trim().split(/\s+/)[0] ?? ""} puesto={perfil?.puesto.trim() ?? ""} />
        </Tramo>

        {/* Solo del 1 de noviembre al 20 de diciembre */}
        <RegaliaBanda />
        <Tramo h="ig" className="ini-ig"><div className="ini-c"><SigueInstagram /><div className="mt-4"><CanalWhatsApp /></div></div></Tramo>
        <FeriasTramo ferias={p?.ferias ?? null} />

        {/* Explorar: por sector, por área y los números del mes */}
        <SeccionesTramo conteos={p?.conteos} />
        <ExploraTramo conteos={p?.conteos} total={total} />
        <ObservatorioTramo datos={p?.observatorio} />

        <TodasTramo conteos={p?.conteos} />
        <ConsejosTramo cita={t.especialista_cita} firma={t.especialista_firma} blog={p?.blog ?? []} />

        <DueloTramo duelos={p?.duelos ?? []} />
        <EmpresasTramo conteos={p?.conteos} />
        <CierreInicio />
      </main>
      <Footer />
    </div>
  );
}
