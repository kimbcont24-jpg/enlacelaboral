/**
 * Pruebas del lector de flyers (25 dic 2026, caso MSA · Encargado/a de gestión humana).
 *   npx esbuild scripts/pruebas/lector-flyer.ts --bundle --platform=node --alias:@=./src --external:tesseract.js --define:import.meta.env='{}' | node
 */
import { lineaRara } from "@/lib/extraer";
import { ordenar, type Renglon } from "@/lib/lector-flyer";
import { analizarTexto } from "@/lib/ocr";
import { revisarDiscriminacion } from "@/lib/inclusion";

let malas = 0;
const es = (que: string, sale: unknown, debe: unknown) => { const ok = JSON.stringify(sale) === JSON.stringify(debe); if (!ok) malas++; console.log(ok ? "✓" : "✗", que, ok ? "" : `\n   sale: ${JSON.stringify(sale)}\n   debe: ${JSON.stringify(debe)}`); };

/** Renglón de mentira: letra de 20 px de alto y 9 px de ancho por letra. */
const r = (t: string, y: number, vineta = false, x = 100): Renglon => ({ t, c: 0.99, vineta, x0: x, y0: y, x1: x + t.length * 9, y1: y + 20 });
const msa = ordenar([
  r("L Santiago de los caballeros", 0), r("Encargado/a de gestión humana", 60), r("Requerimientos:", 120),
  r("Licenciatura en Administración o", 170, true), r("Psicología.", 195), r("Al menos 2 años en Gestión Humana.", 220, true),
  r("Manejo de los subsistemas de Gestión", 245, true), r("Humana, especialmente reclutamiento,", 270), r("inducción, relaciones laborales y", 295), r("evaluación del desempeño.", 320),
  r("Manejo de plataformas de Gestión", 345, true), r("Humana y de trámites ante la TSsS y el", 370), r("IDOPPRI.", 395),
  r("Aplica agui", 470), r("Irodriguez@msa.com.do", 520),
]);
const a = analizarTexto(msa);
es("une las frases partidas y quita «Aplica aquí»", a.b.requisitos.split("\n"), ["Licenciatura en Administración o Psicología.", "Al menos 2 años en Gestión Humana.", "Manejo de los subsistemas de Gestión Humana, especialmente reclutamiento, inducción, relaciones laborales y evaluación del desempeño.", "Manejo de plataformas de Gestión Humana y de trámites ante la TSS y el IDOPPRIL."]);
es("puesto", a.b.titulo, "Encargado/a de gestión humana");
es("provincia", a.b.provincia, "Santiago");
es("la I del correo es una ele", a.b.aplicar, "lrodriguez@msa.com.do");

const pegado = analizarTexto("Cajero/a\nRequisitos:\n- Manejo de Excel\n- Bachiller\n- Disponibilidad de horario\n\nEnvía tu CV a rrhh@empresa.com.do\n829-292-0663");
es("texto pegado: cada punto sigue aparte", pegado.b.requisitos.split("\n"), ["Manejo de Excel", "Bachiller", "Disponibilidad de horario"]);
const minus = analizarTexto("cajero para tienda en santiago\nrequisitos:\nmanejo de excel\nbuena actitud\nser bachiller\nenviar cv a rrhh@empresa.com");
es("texto todo en minúsculas: no pega renglones", minus.b.requisitos.split("\n"), ["manejo de excel", "buena actitud", "ser bachiller"]);
es("«Aplica conocimientos de…» sí es una función", lineaRara("Aplica conocimientos de contabilidad"), false);
es("«Masculino» suelto se marca", revisarDiscriminacion("Bachiller\nMasculino\nPuntual").length, 1);
es("«uniforme masculino» no", revisarDiscriminacion("Venta de ropa masculina y calzado").length, 0);
console.log(malas ? `${malas} MALAS` : "Todo bien");
process.exitCode = malas ? 1 : 0;
