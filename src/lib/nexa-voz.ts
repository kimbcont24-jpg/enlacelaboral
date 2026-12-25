import grabadas from "@/lib/nexa-voz.json";

/**
 * La voz grabada de Nexa (25 dic 2026). Cada frase del guion se graba una vez con scripts/voz-nexa.mts y vive en /voz/nexa.
 * La que no esté grabada suena con la voz del equipo, así que se puede cambiar el guion sin romper nada.
 */
const HAY = new Set(grabadas as string[]);
/** Nombre del audio según la frase: si la frase cambia, cambia el nombre y se graba otra vez. */
export function claveVoz(t: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const c of t.normalize("NFC").trim()) { const n = c.codePointAt(0)!; a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
export const hayGrabada = (partes: string[], hay: ReadonlySet<string> = HAY) => partes.length > 0 && partes.every((p) => hay.has(claveVoz(p)));

/** Un solo reproductor: en iPhone, el que ya sonó con un toque puede seguir sonando en las frases siguientes. */
let aparato: HTMLAudioElement | null = null, turno = 0;
export function callarGrabada() { turno++; aparato?.pause(); }
export function sonarGrabada(partes: string[], alTerminar: () => void, siFalla: () => void): () => void {
  const mio = ++turno, el = (aparato ??= new Audio()); let i = 0, listo = false;
  const falla = () => { if (listo || mio !== turno) return; listo = true; siFalla(); };
  const poner = () => { if (mio !== turno) return; if (i >= partes.length) { if (!listo) { listo = true; alTerminar(); } return; } el.src = `/voz/nexa/${claveVoz(partes[i++]!)}.mp3`; el.onended = poner; el.onerror = falla; el.play().catch(falla); };
  poner();
  return () => { listo = true; if (mio === turno) callarGrabada(); };
}
