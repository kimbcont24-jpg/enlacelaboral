import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, CalendarCheck, CheckCircle2, Hash, Linkedin, ShieldAlert } from "lucide-react";

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { MarcaEnlace, Medalla } from "@/components/insignias/Sello";
import { PerfilaParaEmpresas } from "@/components/insignias/Ruta";
import { NIVEL_SENTIDO, NIVEL_TXT, NIVEL_UMBRAL, PERFILA, estaVigente, infoPrueba, linkedinUrl, serieInsignia, vigenteHasta } from "@/lib/insignias-datos";
import { consultarInsignias, type EstadoInsignia } from "@/lib/insignias.functions";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Verificación pública de una insignia: la abre la empresa desde el CV o la aplicación. */
export const Route = createFileRoute("/insignias/$ref")({
  loader: async ({ params }): Promise<{ insignia: EstadoInsignia | null; error: boolean }> => {
    if (!UUID.test(params.ref)) return { insignia: null, error: false };
    try {
      const [e] = await consultarInsignias({ data: { refs: [params.ref] } });
      return { insignia: e && e.estado === "terminada" && e.nivel ? e : null, error: false };
    } catch {
      return { insignia: null, error: true };
    }
  },
  head: () => ({
    meta: [
      { title: "Verificar insignia | Enlace Laboral" },
      { name: "robots", content: "noindex, nofollow" },
    ],
    links: [{ rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400..800&display=swap" }],
  }),
  component: Verificar,
});

function Verificar() {
  const { insignia, error } = Route.useLoaderData();
  const info = insignia ? infoPrueba(insignia.prueba) : null;
  const largo = { day: "numeric", month: "long", year: "numeric" } as const;
  const fecha = insignia?.fecha ? new Date(insignia.fecha).toLocaleDateString("es-DO", largo) : null;
  const fechaIso = insignia?.fecha ?? null;
  const hastaD = vigenteHasta(fechaIso);
  const hasta = hastaD ? hastaD.toLocaleDateString("es-DO", largo) : null;
  const vigente = estaVigente(fechaIso);
  const nivel = insignia?.nivel ?? "solido";
  return (
    <div className="min-h-screen bg-[#f4f2ff] text-[#06004b]" style={{ fontFamily: "Manrope, Figtree, system-ui, sans-serif" }}>
      <Header />
      <main className="mx-auto max-w-lg px-4 py-12">
        {insignia && info ? (
          <div className="overflow-hidden rounded-[1.75rem] bg-white shadow-[0_30px_60px_-30px_rgb(6_0_75/0.45)]">
            <div className="relative px-6 pb-8 pt-8 text-center text-white" style={{ backgroundColor: PERFILA.azul }}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-20 mx-auto size-72 rounded-full opacity-60 blur-3xl" style={{ background: `radial-gradient(circle, ${info.color}, transparent 70%)` }} />
              <div className="relative">
                {vigente
                  ? <p className="inline-flex items-center gap-1.5 rounded-full bg-[#5cc28a] px-3 py-1 text-xs font-extrabold text-white"><BadgeCheck className="size-4" /> Insignia auténtica y vigente</p>
                  : <p className="inline-flex items-center gap-1.5 rounded-full bg-[#f2a93b] px-3 py-1 text-xs font-extrabold text-[#06004b]"><CalendarCheck className="size-4" /> Auténtica · vigencia cumplida</p>}
                <div className="mt-6 flex justify-center motion-safe:animate-[insignia-pop_0.9s_cubic-bezier(0.22,1,0.36,1)]"><Medalla prueba={insignia.prueba} nivel={insignia.nivel} size={150} /></div>
                <p className="mt-5 text-xs font-extrabold uppercase tracking-[0.18em] text-white/60">{info.nombre}</p>
                <h1 className="mt-1 text-[32px] font-extrabold leading-tight tracking-[-0.02em]">{info.sello}</h1>
                <p className="mx-auto mt-2 max-w-xs text-[17px] italic text-white/85">«{info.lema}»</p>
                <p className="mt-3 text-sm text-white/75">Nivel <b className="text-[#f9c400]">{NIVEL_TXT[nivel]}</b> · {NIVEL_SENTIDO[nivel].toLowerCase()}</p>
              </div>
            </div>
            <div className="px-6 pt-6">
              <h2 className="text-sm font-extrabold uppercase tracking-[0.12em] text-[#5B39F9]">Lo que puedes esperar en el trabajo</h2>
              <ul className="mt-3 space-y-2 text-[15px]">
                {info.conductas[nivel].map((c) => <li key={c} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-[#5cc28a]" />{c}</li>)}
              </ul>
              <p className="mt-3 rounded-2xl bg-[#f4f2ff] px-4 py-3 text-sm text-[#4b4680]">Mide: <b className="text-[#06004b]">{info.competencia}</b>. {info.queMide}</p>
            </div>
            <dl className="grid gap-3 p-6 text-[15px]">
              {insignia.nombre && <div className="flex justify-between gap-4"><dt className="text-[#4b4680]">Obtenida por</dt><dd className="font-bold">{insignia.nombre}</dd></div>}
              {fecha && <div className="flex justify-between gap-4"><dt className="text-[#4b4680]">Fecha</dt><dd className="font-bold">{fecha}</dd></div>}
              {hasta && <div className="flex justify-between gap-4"><dt className="text-[#4b4680]">{vigente ? "Vigente hasta" : "Venció el"}</dt><dd className="font-bold">{hasta}</dd></div>}
              <div className="flex justify-between gap-4"><dt className="text-[#4b4680]">Nivel</dt><dd className="text-right">{NIVEL_UMBRAL[nivel]}</dd></div>
              <div className="flex justify-between gap-4"><dt className="inline-flex items-center gap-1 text-[#4b4680]"><Hash className="size-4" /> Serie</dt><dd className="font-mono font-bold tracking-wider">{serieInsignia(insignia.ref)}</dd></div>
            </dl>
            {!vigente && <p className="mx-6 mb-5 rounded-2xl bg-[#fff6e5] px-4 py-3 text-sm text-[#8a5200]">Las habilidades cambian con el tiempo: cada insignia vale {12} meses. Esta persona puede renovarla repitiendo la prueba.</p>}
            <p className="flex items-center gap-2 border-t border-[#ece9f7] px-6 py-4 text-sm text-[#4b4680]"><MarcaEnlace size={22} className="ring-1 ring-[#ece9f7]" /> Prueba hecha en Enlace Laboral, con reloj y control de trampas. La empresa ve el nivel, nunca las respuestas.</p>
            <PerfilaParaEmpresas />
            {vigente && fechaIso && (
              <a href={linkedinUrl({ ref: insignia.ref, prueba: insignia.prueba, nivel, fecha: fechaIso })} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 border-t border-[#ece9f7] px-6 py-3 text-sm font-bold text-[#0a66c2] hover:bg-[#f4f8fd]"><Linkedin className="size-4" /> ¿Es tuya? Agrégala a tu LinkedIn</a>
            )}
          </div>
        ) : (
          <div className="rounded-[1.75rem] bg-white p-8 text-center">
            <ShieldAlert className="mx-auto size-12 text-[#f2557a]" />
            <h1 className="mt-4 text-2xl font-extrabold">{error ? "No pudimos verificar ahora" : "Esta insignia no está verificada"}</h1>
            <p className="mt-2 text-[#4b4680]">{error ? "No hubo respuesta del servidor. Intenta de nuevo en unos minutos." : "El enlace no corresponde a una insignia terminada en Enlace Laboral. Si te la mostraron en un CV, pídele a la persona el enlace correcto."}</p>
          </div>
        )}
        <Link to="/insignias" className="mx-auto mt-6 flex w-fit items-center gap-2 rounded-full bg-[#06004b] px-5 py-3 text-sm font-bold text-white hover:bg-[#15106a]">Gana tu propia insignia <ArrowRight className="size-4" /></Link>
      </main>
      <Footer />
    </div>
  );
}
