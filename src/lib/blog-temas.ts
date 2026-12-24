import { sinTildes } from "./buscar";

/** Qué ilustración lleva un artículo del blog. Manda el título; después las etiquetas y, si nada pega, la categoría. Los dibujos están en lib/blog-dibujos.ts. */
const REGLAS: [RegExp, string][] = [
  [/\bia\b|inteligencia artificial|chatgpt|algoritmo|\bats\b|robot/, "ia"],
  [/feriado|navidad|25 de diciembre|semana santa|dia festivo|horas extra|pago doble/, "feriado"],
  [/regalia|salario de navidad|doble sueldo|bonificacion|bono/, "regalia"],
  [/despid|desahuci|liquidacion|prestaciones|cesantia|preaviso|renunci/, "despido"],
  [/enero|procrastin|posponer|dejar para|manana empiezo/, "posponer"],
  [/evalu\w* (a )?(la|una|tu) empresa|antes de postular|cultura de la empresa|empresa toxica|senales de/, "evaluar"],
  [/\bcv\b|curriculum|hoja de vida|carta de presentacion|aplicar/, "aplicar"],
  [/espera|no (me )?llaman|ansiedad|nervios|rechaz|silencio/, "espera"],
  [/ascenso|crecer|cambiar de (trabajo|carrera)|negociar|aumento|primer empleo|estudi/, "carrera"],
];
/** Fondo de cada ilustración: el marco se pinta del mismo color para que llene cualquier tamaño. */
export const FONDOS_BLOG: Record<string, string> = { feriado: "#8a35e0", despido: "#cc9cff", evaluar: "#ffc83d", posponer: "#2a0b4d", aplicar: "#cc9cff", espera: "#1b0b33", regalia: "#ff6b5e", reclutamiento: "#6d1fc4", mente: "#ffc83d", carrera: "#cc9cff", derechos: "#2a0b4d", empresas: "#6d1fc4", ia: "#cc9cff" };

export function ilustracionDe(titulo: string, categoria: string, etiquetas: string[] = []): string {
  const t = sinTildes(titulo), e = sinTildes(etiquetas.join(" · "));
  return REGLAS.find(([x]) => x.test(t))?.[1] ?? REGLAS.find(([x]) => x.test(e))?.[1] ?? (FONDOS_BLOG[categoria] ? categoria : "reclutamiento");
}
