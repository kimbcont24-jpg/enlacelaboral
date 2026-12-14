import { Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, Clock, Eye } from "lucide-react";
import { Medalla } from "@/components/insignias/Sello";
import { NIVEL_TXT, pruebaParaVacante, recordarVacanteOrigen, useInsignias, type PruebaInsignia } from "@/lib/insignias";

type Puesto = { id: string; titulo: string; area?: string; requisitos?: string[] };
/** Cómo se nombra cada habilidad dentro de una frase. */
const HABILIDAD: Record<PruebaInsignia, string> = { servicio_cliente: "servicio al cliente", excel_word: "Excel y Word", ortografia_redaccion: "buena redacción", calculo_caja: "cálculo de caja" };

/**
 * Insignia atada a la vacante: si el puesto pide algo que se puede demostrar con una prueba,
 * se invita a ganarla justo aquí (la persona tiene un motivo real). Si ya la tiene, se le confirma
 * que viaja con su aplicación. Va siempre debajo del botón de aplicar, nunca encima.
 *
 * `momento`: "antes" en la ficha de la vacante; "despues" en la pantalla de aplicación enviada.
 */
export function InsigniaVacante({ job, momento = "antes", onIr, className = "" }: { job: Puesto; momento?: "antes" | "despues"; onIr?: () => void; className?: string }) {
  const { ganadas, pendientes, listo } = useInsignias();
  const prueba = pruebaParaVacante(job);
  if (!prueba || !listo) return null;
  const ganada = ganadas.find((g) => g.prueba === prueba.id);
  const pendiente = pendientes.find((p) => p.prueba === prueba.id);

  if (ganada) {
    if (momento === "despues") return null;
    return (
      <p className={`flex items-center gap-3 rounded-2xl border border-success/30 bg-success/10 p-3 text-left text-sm ${className}`}>
        <Medalla prueba={prueba.id} nivel={ganada.nivel} size={40} />
        <span className="min-w-0 leading-snug">
          <span className="flex items-center gap-1 font-extrabold"><BadgeCheck className="size-4 shrink-0 text-success" aria-hidden="true" /> Tu insignia va con tu aplicación</span>
          <span className="block text-muted-foreground">«{prueba.sello}» · nivel {NIVEL_TXT[ganada.nivel]}. La empresa la ve verificada{ganada.nivel === "solido" ? "; puedes repetirla para subir a oro" : ""}.</span>
        </span>
      </p>
    );
  }

  const ir = () => { recordarVacanteOrigen({ id: job.id, titulo: job.titulo }); onIr?.(); };
  const titulo = momento === "despues" ? "Mientras esperas, súmale a tu aplicación" : `Este puesto pide ${HABILIDAD[prueba.id]}`;
  const texto = momento === "despues"
    ? `Demuestra ${HABILIDAD[prueba.id]} en ${prueba.minutos} minutos. Tu insignia sale en tu CV y en tus próximas aplicaciones.`
    : `Demuéstralo en ${prueba.minutos} minutos y aplica con una insignia verificada. Gratis; si no la logras, no se muestra nada.`;

  return (
    <div className={`rounded-2xl bg-[#06004b] p-4 text-left text-white ${className}`}>
      <div className="flex items-start gap-3">
        <Medalla prueba={prueba.id} nivel="destacado" size={52} />
        <div className="min-w-0">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#f9c400]">Insignia «{prueba.sello}»</p>
          <p className="font-extrabold leading-tight">{titulo}</p>
          <p className="mt-1 text-sm leading-snug text-white/80">{texto}</p>
        </div>
      </div>
      <p className="mt-3 flex items-start gap-2 rounded-xl bg-white/[0.08] px-3 py-2 text-xs leading-snug text-white/85"><Eye className="mt-0.5 size-3.5 shrink-0 text-[#f9c400]" aria-hidden="true" /><span>La empresa verá: <b className="text-white">{prueba.conductas.solido[0]}</b></span></p>
      {pendiente ? (
        <a href={pendiente.url} onClick={ir} className="mt-3 flex h-11 items-center justify-center gap-2 rounded-xl bg-[#f9c400] text-sm font-extrabold text-[#06004b] hover:bg-[#ffd21f]">Continuar mi prueba <ArrowRight className="size-4" aria-hidden="true" /></a>
      ) : (
        <Link to="/insignias" search={{ prueba: prueba.id }} onClick={ir} className="mt-3 flex h-11 items-center justify-center gap-2 rounded-xl bg-[#f9c400] text-sm font-extrabold text-[#06004b] hover:bg-[#ffd21f]">
          <Clock className="size-4" aria-hidden="true" /> Hacer la prueba de {prueba.minutos} min
        </Link>
      )}
    </div>
  );
}
