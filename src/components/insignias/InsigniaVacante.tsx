import { Link } from "@tanstack/react-router";
import { Medalla } from "@/components/insignias/Sello";
import { DETALLE } from "@/lib/insignias-areas";
import { NIVEL_TXT, SITUACIONES, estaVigente, pruebaParaVacante, recordarVacanteOrigen, useInsignias } from "@/lib/insignias";

type Puesto = { id: string; titulo: string; area?: string; requisitos?: string[] };

/**
 * Insignia atada a la vacante: si el puesto pide algo que se puede demostrar con una prueba, se invita a hacerla justo
 * aquí. Si ya la tiene, se le confirma. Nunca va encima del botón de aplicar.
 * No promete nada: aplicar no depende de la insignia. Va sola únicamente con el formulario de Enlace; cuando se aplica por
 * correo, por WhatsApp o en el sitio de la empresa (`directo`), va en el CV que la persona adjunta, y así se le dice.
 *
 * `lugar`: "columna" en la ficha de aplicar (celular); "texto" debajo de «Lo que piden» (computadora: la columna es más alta
 * que la pantalla y ahí el aviso no se veía hasta el final); "enviada" en la pantalla de aplicación enviada.
 */
export function InsigniaVacante({ job, directo = false, lugar = "columna", onIr, className = "" }: { job: Puesto; directo?: boolean; lugar?: "columna" | "texto" | "enviada"; onIr?: () => void; className?: string }) {
  const { ganadas, pendientes, listo } = useInsignias();
  const prueba = pruebaParaVacante(job);
  if (!prueba || !listo) return null;
  const ganada = ganadas.find((g) => g.prueba === prueba.id && estaVigente(g.fecha));
  const pendiente = pendientes.find((p) => p.prueba === prueba.id);
  const habilidad = DETALLE[prueba.id].enFrase;
  const ancho = lugar === "texto";

  if (ganada) {
    if (lugar === "enviada") return null;
    return (
      <p className={`flex items-center rounded-2xl border border-success/30 bg-success/10 text-left ${ancho ? "gap-4 p-4 text-[15px]" : "gap-3 p-3 text-sm"} ${className}`}>
        <Medalla prueba={prueba.id} nivel={ganada.nivel} size={ancho ? 60 : 48} />
        <span className="min-w-0 leading-snug">
          <b className="block font-extrabold">{directo ? `Ya tienes la insignia de ${prueba.nombre}` : `Tu insignia de ${prueba.nombre} va con tu aplicación`}</b>
          <span className="block text-muted-foreground">
            Nivel {NIVEL_TXT[ganada.nivel]}. {directo
              ? <>Sale en <Link to="/cv" className="font-semibold text-primary underline underline-offset-2">tu CV de Enlace Laboral</Link>. Adjúntalo al aplicar y la empresa la puede comprobar.</>
              : "La empresa la puede comprobar."}
          </span>
        </span>
      </p>
    );
  }

  const ir = () => { recordarVacanteOrigen({ id: job.id, titulo: job.titulo }); onIr?.(); };
  const boton = `flex min-h-11 items-center justify-center rounded-xl bg-[#f9c400] py-2 text-center font-extrabold text-[#06004b] hover:bg-[#ffd84a] ${ancho ? "shrink-0 px-6 text-base" : "mt-3 px-4 text-sm"}`;
  const accion = pendiente
    ? <a href={pendiente.url} onClick={ir} className={boton}>Continuar mi prueba</a>
    : <Link to="/insignias" search={{ prueba: prueba.id }} onClick={ir} className={boton}>Ver la prueba</Link>;
  const opcional = "No es obligatoria: puedes aplicar sin ella.";

  return (
    <div className={`bg-[#06004b] text-left text-white ${ancho ? "rounded-3xl p-6" : "rounded-2xl p-4"} ${className}`}>
      <div className={`flex items-center ${ancho ? "gap-6" : "gap-3.5"}`}>
        <Medalla prueba={prueba.id} size={ancho ? 92 : 68} />
        <div className="min-w-0 flex-1">
          <p className={`font-extrabold leading-tight ${ancho ? "text-xl" : "text-[17px]"}`}>{lugar === "enviada" ? `Mientras esperas, demuestra ${habilidad}` : `Este puesto pide ${habilidad}`}</p>
          <p className={`mt-1 leading-snug text-white/80 ${ancho ? "text-[15px]" : "text-sm"}`}>
            {SITUACIONES} situaciones de trabajo, unos {prueba.minutos} minutos, gratis. Si te va bien, la insignia sale en tu CV de Enlace Laboral y la empresa la puede comprobar. Si no, ninguna empresa lo ve.{ancho ? ` ${opcional}` : ""}
          </p>
        </div>
        {ancho && accion}
      </div>
      {!ancho && accion}
      {lugar === "columna" && <p className="mt-2 text-center text-xs text-white/70">{opcional}</p>}
    </div>
  );
}
