import { Link } from "@tanstack/react-router";
import { Medalla } from "@/components/insignias/Sello";
import { DETALLE } from "@/lib/insignias-areas";
import { NIVEL_TXT, SITUACIONES, estaVigente, pruebaParaVacante, recordarVacanteOrigen, useInsignias } from "@/lib/insignias";

type Puesto = { id: string; titulo: string; area?: string; requisitos?: string[] };

/**
 * Insignia atada a la vacante: si el puesto pide algo que se puede demostrar con una prueba, se invita a hacerla justo
 * aquí. Si ya la tiene, se le confirma que viaja con su aplicación. Va siempre debajo del botón de aplicar, nunca encima.
 * No promete nada: aplicar no depende de la insignia.
 *
 * `momento`: "antes" en la ficha de la vacante; "despues" en la pantalla de aplicación enviada.
 */
export function InsigniaVacante({ job, momento = "antes", onIr, className = "" }: { job: Puesto; momento?: "antes" | "despues"; onIr?: () => void; className?: string }) {
  const { ganadas, pendientes, listo } = useInsignias();
  const prueba = pruebaParaVacante(job);
  if (!prueba || !listo) return null;
  const ganada = ganadas.find((g) => g.prueba === prueba.id && estaVigente(g.fecha));
  const pendiente = pendientes.find((p) => p.prueba === prueba.id);
  const habilidad = DETALLE[prueba.id].enFrase;

  if (ganada) {
    if (momento === "despues") return null;
    return (
      <p className={`flex items-center gap-3 rounded-2xl border border-success/30 bg-success/10 p-3 text-left text-sm ${className}`}>
        <Medalla prueba={prueba.id} nivel={ganada.nivel} size={48} />
        <span className="min-w-0 leading-snug">
          <b className="block font-extrabold">Tu insignia de {prueba.nombre} va con tu aplicación</b>
          <span className="block text-muted-foreground">Nivel {NIVEL_TXT[ganada.nivel]}. La empresa la puede comprobar{ganada.nivel === "solido" ? "; si repites la prueba puedes subir a Destacado" : ""}.</span>
        </span>
      </p>
    );
  }

  const ir = () => { recordarVacanteOrigen({ id: job.id, titulo: job.titulo }); onIr?.(); };
  const boton = "mt-3 flex min-h-11 items-center justify-center rounded-xl bg-[#f9c400] px-4 py-2 text-center text-sm font-extrabold text-[#06004b] hover:bg-[#ffd84a]";

  return (
    <div className={`rounded-2xl bg-[#06004b] p-4 text-left text-white ${className}`}>
      <div className="flex items-center gap-3.5">
        <Medalla prueba={prueba.id} size={68} />
        <div className="min-w-0">
          <p className="text-[17px] font-extrabold leading-tight">{momento === "despues" ? `Mientras esperas, demuestra ${habilidad}` : `Este puesto pide ${habilidad}`}</p>
          <p className="mt-1 text-sm leading-snug text-white/80">
            {SITUACIONES} situaciones de trabajo, unos {prueba.minutos} minutos, gratis. Si te va bien, tu insignia {momento === "despues" ? "va con tus próximas aplicaciones" : "va con tu aplicación"}. Si no, nadie se entera.
          </p>
        </div>
      </div>
      {pendiente
        ? <a href={pendiente.url} onClick={ir} className={boton}>Continuar mi prueba</a>
        : <Link to="/insignias" search={{ prueba: prueba.id }} onClick={ir} className={boton}>Ver la prueba</Link>}
      {momento === "antes" && <p className="mt-2 text-center text-xs text-white/70">No es obligatoria: puedes aplicar sin ella.</p>}
    </div>
  );
}
