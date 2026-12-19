// La hora con que se armó la página (19 dic 2026).
//
// Problema: las páginas se guardan en la CDN (10 minutos, y hasta un día si nadie las visita). Cuando alguien abre una
// página guardada, el navegador la «conecta» calculando los tiempos con SU hora, y el servidor la había escrito con la
// suya: «hace 5 min» contra «hace 12 min», la etiqueta «Nueva» que ya no toca, «Cierra hoy»… Al ver una sola diferencia,
// React descarta TODA la página que mandó el servidor y la construye otra vez (error #418): en un celular eso es la
// página trabada un buen rato, justo al abrir.
//
// Arreglo: la hora en que el servidor escribió la página viaja dentro de ella. Los componentes que muestran tiempos la
// piden con `useAhora()` y se la pasan a los cálculos (`hace`, `esNueva`, `diasRestantes`, `venceTexto`, `verificacion`).
// Así, al conectar, el navegador obtiene exactamente lo mismo que escribió el servidor. Apenas termina, si la página
// tenía más de 20 segundos escrita, esos componentes se vuelven a pintar una vez con la hora real: solo cambian los
// textos que hagan falta, sin reconstruir nada.
//
// Cómo usarlo en un componente que muestra tiempos:
//     const ahora = useAhora();
//     … hace(vacante.creado, ahora) … esNueva(vacante, ahora) …
// Lo que no es pintar (temporizadores, guardar cosas, consultas, convertir datos) sigue con `Date.now()`.
import { useEffect, useState } from "react";

const EN_SERVIDOR = typeof window === "undefined";
/** A partir de cuánta diferencia vale la pena volver a pintar (menos que esto no cambia nada que se note). */
const MARGEN_MS = 20_000;

/**
 * La hora en que el servidor escribió esta página. Solo existe mientras la página se arma (servidor) o mientras el
 * navegador termina de conectarla; después es null y cada componente nuevo arranca con la hora real.
 */
let horaDePagina: number | null = null;

/** La pone la raíz justo antes de pintar (ver routes/__root.tsx). */
export function fijarHoraDePagina(t: number | null | undefined) {
  horaDePagina = typeof t === "number" && t > 0 ? t : null;
  // Servidor: vale solo para este armado, que ocurre de un tirón; al terminar se borra sola.
  if (EN_SERVIDOR && horaDePagina !== null) queueMicrotask(() => { horaDePagina = null; });
}

/** La página ya quedó conectada (o pasó el tiempo de gracia): de aquí en adelante, hora real. */
export function soltarHoraDePagina() {
  horaDePagina = null;
}

/**
 * La hora con que este componente calcula sus tiempos («hace 3 h», «Nueva», «Cierra hoy»).
 * Al conectar la página que mandó el servidor es la hora en que se escribió; en cualquier otro caso, la hora real
 * del momento en que el componente aparece. Si la página llegó ya vieja, se pone al día sola al terminar de conectar.
 */
export function useAhora(): number {
  const [t, setT] = useState(() => horaDePagina ?? Date.now());
  useEffect(() => {
    // El contenido de la página ya está conectado: lo que aparezca después arranca con la hora real.
    horaDePagina = null;
    const real = Date.now();
    if (Math.abs(real - t) > MARGEN_MS) setT(real);
    // Solo al montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return t;
}
