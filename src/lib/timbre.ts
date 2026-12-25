/** Timbre de teléfono para la llamada de filtro (25 dic 2026). Se genera en el navegador: no hay archivo de audio que bajar. */
type Con = typeof window & { webkitAudioContext?: typeof AudioContext };
export function sonarTimbre(mudo: boolean): () => void {
  let ctx: AudioContext | null = null, reloj = 0, veces = 0;
  const C = window.AudioContext ?? (window as Con).webkitAudioContext;
  if (!mudo && C) { try { ctx = new C(); void ctx.resume(); } catch { ctx = null; } }
  const timbrazo = () => {
    if (veces++ >= 8) { window.clearInterval(reloj); return; } // nadie contesta: deja de sonar, la pantalla se queda
    if (!mudo) { try { navigator.vibrate?.([350, 180, 350]); } catch { /* sin vibración */ } }
    if (!ctx) return;
    for (const inicio of [0, .55]) for (const [k, f] of [659, 784, 659, 784].entries()) {
      const t = ctx.currentTime + inicio + k * .1, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.13, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .16);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + .18);
    }
  };
  timbrazo(); reloj = window.setInterval(timbrazo, 2400);
  return () => { window.clearInterval(reloj); try { navigator.vibrate?.(0); } catch { /* sin vibración */ } void ctx?.close().catch(() => {}); ctx = null; };
}
