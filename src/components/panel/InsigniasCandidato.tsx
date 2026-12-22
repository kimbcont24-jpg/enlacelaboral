import { AlertTriangle, BadgeCheck, ExternalLink } from "lucide-react";
import { Medalla } from "@/components/insignias/Sello";
import { PerfilaParaEmpresas } from "@/components/insignias/Ruta";
import { DETALLE } from "@/lib/insignias-areas";
import { NIVEL_SENTIDO, NIVEL_TXT, estaVigente, infoPrueba, verificarUrl } from "@/lib/insignias-datos";
import { nombrePrueba, propias, type InsigniaVerificada } from "@/lib/insignias-panel";

/** Sello corto para la tarjeta y la lista: el nombre si es una sola insignia, o cuántas tiene. */
export function ChipInsignias({ lista, delPuesto }: { lista: InsigniaVerificada[] | undefined; delPuesto?: boolean }) {
  const l = propias(lista);
  if (!l.length) return null;
  return (
    <span title={`Insignias de pruebas en línea de Enlace Laboral: ${l.map((i) => `${nombrePrueba(i.prueba)} (${NIVEL_TXT[i.nivel]})`).join(", ")}`}
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${delPuesto ? "bg-[#5B39F9] text-white" : "bg-[#5B39F9]/12 text-[#3d22c9]"}`}>
      <BadgeCheck className="size-3" aria-hidden="true" /> {l.length === 1 ? `Insignia: ${infoPrueba(l[0]!.prueba)?.corto}` : `${l.length} insignias`}
    </span>
  );
}

/** Bloque de la ficha del candidato: cada insignia con lo que resolvió, cómo confirmarlo y el enlace para comprobarla. */
export function SeccionInsignias({ lista, delPuesto }: { lista: InsigniaVerificada[] | undefined; delPuesto: InsigniaVerificada | null }) {
  if (!lista?.length) return null;
  const fecha = (f: string | null) => (f ? new Date(f).toLocaleDateString("es-DO", { timeZone: "America/Santo_Domingo", day: "numeric", month: "short", year: "numeric" }) : "");
  return (
    <section aria-label="Insignias de habilidad">
      <h3 className="text-[15px] font-extrabold">Insignias de habilidad</h3>
      <p className="mt-1 text-sm text-muted-foreground">Pruebas en línea que la persona hizo en Enlace Laboral. Aquí solo salen las que están en nuestros registros. No son cursos ni títulos: confírmalas en la entrevista.</p>
      <ul className="mt-3 space-y-2">
        {lista.map((i) => (
          <li key={i.ref} className={`rounded-xl border p-3 ${i.delCandidato ? "border-[#5B39F9]/25 bg-[#5B39F9]/5" : "border-[#c27803]/30 bg-[#c27803]/5"}`}>
            <div className="flex flex-wrap items-start gap-x-3 gap-y-1">
              <Medalla prueba={i.prueba} nivel={i.nivel} size={56} apagada={!i.delCandidato} />
              <div className="min-w-0 flex-1 leading-snug">
                <p className="text-[15px] font-extrabold">{nombrePrueba(i.prueba)}</p>
                {i.delCandidato ? (
                  <>
                    <p className="text-sm text-muted-foreground">Nivel {NIVEL_TXT[i.nivel]}. {NIVEL_SENTIDO[i.nivel]}{fecha(i.fecha) ? ` (${fecha(i.fecha)})` : ""}.</p>
                    {!estaVigente(i.fecha) && <p className="text-sm font-semibold text-[#8a5200]">Tiene más de 12 meses. Puedes pedirle que la renueve.</p>}
                    {delPuesto?.ref === i.ref && <p className="mt-1 w-fit rounded-full bg-[#5B39F9] px-2 py-0.5 text-xs font-bold text-white">Es lo que pide tu vacante</p>}
                  </>
                ) : (
                  <p className="flex items-start gap-1 text-sm font-semibold text-[#8a5200]"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /> Está a nombre de {i.nombre ?? "otra persona"}. Confírmalo antes de tomarla en cuenta.</p>
                )}
              </div>
              <a href={verificarUrl(i.ref)} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-[#3d22c9] hover:underline max-sm:w-full max-sm:pl-[68px]">Comprobar <ExternalLink className="size-3.5" aria-hidden="true" /></a>
            </div>
            {i.delCandidato && (
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer font-bold text-[#3d22c9]">Qué preguntarle en la entrevista</summary>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#2b2660]">{DETALLE[i.prueba].entrevista.map((x) => <li key={x}>{x}</li>)}</ul>
              </details>
            )}
          </li>
        ))}
      </ul>
      <PerfilaParaEmpresas compacto />
    </section>
  );
}
