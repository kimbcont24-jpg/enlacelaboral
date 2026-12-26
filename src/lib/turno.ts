/**
 * Portada de Enlace Salud según la hora de RD (25 dic 2026, idea aprobada por Kim):
 * de 6 a. m. a 6 p. m. el pasillo de día; de 6 p. m. a 6 a. m. la recepción de noche.
 * El turno vive en <html data-turno="dia|noche"> y los colores y la foto salen de CSS (sitio.css, «Enlace Salud · día y noche»).
 * Así la página guardada en la CDN es una sola y cada quien baja una sola foto. Sin JavaScript queda la de noche.
 * Para ver una a la fuerza: /salud?vista=dia o /salud?vista=noche.
 */
export type Turno = "dia" | "noche";

/** RD es UTC−4 todo el año (no cambia la hora). */
export const turnoDe = (ms: number): Turno => {
  const h = new Date(ms - 4 * 3_600_000).getUTCHours();
  return h >= 6 && h < 18 ? "dia" : "noche";
};

/** Corre en el <head>, antes de pintar, para que no se vea el salto de una portada a la otra. */
export const scriptTurno = `try{var d=document.documentElement.dataset,v=/[?&]vista=(dia|noche)/.exec(location.search),h=new Date(Date.now()-144e5).getUTCHours();if(v)d.turnoFijo="1";d.turno=v?v[1]:h>=6&&h<18?"dia":"noche"}catch(e){}`;

/** Al llegar navegando por el sitio, y cada minuto por si la página queda abierta al cambiar el turno. */
export function seguirTurno(): () => void {
  const d = document.documentElement.dataset;
  const poner = () => { if (!d["turnoFijo"]) d["turno"] = turnoDe(Date.now()); };
  poner();
  const t = window.setInterval(poner, 60_000);
  return () => window.clearInterval(t);
}
