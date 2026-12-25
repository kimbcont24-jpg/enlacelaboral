/** Todas las frases que dice Nexa en la entrevista, para grabarlas con una sola voz. */
import { frasesDeNexa } from "@/lib/entrevista-guion";
import { POR_ROL } from "@/lib/entrevista";
import { TEMAS } from "@/lib/entrevista-escucha";
const l = frasesDeNexa([...Object.values(POR_ROL).flat().map((x) => x.p), ...TEMAS.map((x) => x.p)]);
console.log(l.join("\n"));
