import { AlertTriangle, BadgeCheck, ExternalLink, Target } from "lucide-react";
import { Medalla } from "@/components/insignias/Sello";
import { PerfilaParaEmpresas } from "@/components/insignias/Ruta";
import { NIVEL_SENTIDO, NIVEL_TXT, estaVigente, infoPrueba, verificarUrl } from "@/lib/insignias-datos";
import { nombrePrueba, propias, type InsigniaVerificada } from "@/lib/insignias-panel";

/** Sello corto para la tarjeta y la lista: «2 insignias» o el nombre si es una sola. */
export function ChipInsignias({ lista, delPuesto }: { lista: InsigniaVerificada[] | undefined; delPuesto?: boolean }) {
  const l = propias(lista);
  if (!l.length) return null;
  const texto = l.length === 1 ? `${nombrePrueba(l[0]!.prueba).split(" ")[0]} verificado` : `${l.length} insignias`;
  return (
    <span title={`Habilidades demostradas en una prueba de Enlace Laboral: ${l.map((i) => `${nombrePrueba(i.prueba)} (${NIVEL_TXT[i.nivel]})`).join(", ")}`}
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${delPuesto ? "bg-[#5B39F9] text-white" : "bg-[#5B39F9]/12 text-[#3d22c9]"}`}>
      <BadgeCheck className="size-3" aria-hidden="true" /> {texto}
    </span>
  );
}

/** Bloque de la ficha del candidato: cada insignia con su nivel, su fecha y el enlace público de verificación. */
export function SeccionInsignias({ lista, delPuesto }: { lista: InsigniaVerificada[] | undefined; delPuesto: InsigniaVerificada | null }) {
  if (!lista?.length) return null;
  const fecha = (f: string | null) => (f ? new Date(f).toLocaleDateString("es-DO", { timeZone: "America/Santo_Domingo", day: "numeric", month: "short", year: "numeric" }) : "");
  return (
    <section className="px-5 pt-5" aria-label="Habilidades verificadas">
      <h3 className="flex items-center gap-2 text-sm font-extrabold">Habilidades verificadas <BadgeCheck className="size-4 text-[#5B39F9]" aria-hidden="true" /></h3>
      <p className="mt-1 text-xs text-muted-foreground">Esta persona hizo una prueba con reloj en Enlace Laboral y logró el nivel. No se lo creas al CV: lo confirmamos contra nuestros registros.</p>
      <ul className="mt-3 space-y-2">
        {lista.map((i) => (
          <li key={i.ref} className={`flex items-center gap-3 rounded-xl border p-3 ${i.delCandidato ? "border-[#5B39F9]/25 bg-[#5B39F9]/5" : "border-[#c27803]/30 bg-[#c27803]/5"}`}>
            <Medalla prueba={i.prueba} nivel={i.nivel} size={44} apagada={!i.delCandidato} />
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block text-sm font-extrabold">{nombrePrueba(i.prueba)}</span>
              {i.delCandidato ? (
                <>
                  <span className="block text-xs text-muted-foreground">«{infoPrueba(i.prueba)?.sello}» · Nivel {NIVEL_TXT[i.nivel]}: {NIVEL_SENTIDO[i.nivel].toLowerCase()}{fecha(i.fecha) ? ` · ${fecha(i.fecha)}` : ""}</span>
                  {!estaVigente(i.fecha) && <span className="block text-xs font-semibold text-[#8a5200]">Tiene más de 12 meses: pídele que la renueve.</span>}
                  <span className="mt-1 block text-xs text-[#2b2660]">Puedes esperar: {infoPrueba(i.prueba)?.conductas[i.nivel].join(" ")}</span>
                </>
              ) : (
                <span className="flex items-start gap-1 text-xs font-semibold text-[#8a5200]"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /> Esta insignia está a nombre de {i.nombre ?? "otra persona"}. Confírmalo antes de tomarla en cuenta.</span>
              )}
              {i.delCandidato && delPuesto?.ref === i.ref && <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#5B39F9] px-2 py-0.5 text-[11px] font-bold text-white"><Target className="size-3" aria-hidden="true" /> Lo que pide tu vacante</span>}
            </span>
            <a href={verificarUrl(i.ref)} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#3d22c9] hover:underline">Verificar <ExternalLink className="size-3.5" aria-hidden="true" /></a>
          </li>
        ))}
      </ul>
      <PerfilaParaEmpresas compacto />
    </section>
  );
}
