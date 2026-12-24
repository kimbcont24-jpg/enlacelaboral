// Muestras de empresas, páginas, blog e Instagram para scripts/probar-og.mts.
import { readFileSync } from "node:fs";
export async function muestras(que: string, V: any[]): Promise<{ W: number; H: number; M: [string, unknown][] }> {
  if (que === "paginas") { const F = await import("../src/lib/og-fijas.ts"); return { W: 1200, H: 630, M: Object.keys(F.FICHAS).map((id) => [id, F.pagina(id as never)]) }; }
  if (que === "empresas") {
    const E = await import("../src/lib/og-empresa.ts"), L = await import("../src/lib/og-logo.ts"), { slug } = await import("../src/lib/empleos.ts");
    const real = globalThis.fetch; globalThis.fetch = (async (u: string, i: any) => (String(u).startsWith("http://local/") ? new Response(readFileSync("public" + String(u).slice(12))) : real(u, i))) as typeof fetch;
    const cuenta = new Map<string, number>(); for (const v of V) if (v.empresa && !/confid|no indicada/i.test(v.empresa)) cuenta.set(v.empresa, (cuenta.get(v.empresa) ?? 0) + 1);
    const M: [string, unknown][] = [];
    for (const n of ["Acurat", "Velvety", "Motor Plan", "Omegatech", "Ambrada Consultora", "Talento + Estrategia SGH"]) M.push([slug(n), E.empresa({ nombre: n, slug: slug(n), total: cuenta.get(n) ?? 4, logo: await L.logoListo(`http://local/logos/${slug(n)}.webp`, "http://local") })]);
    for (const [n, t] of [...cuenta].sort((a, b) => b[1] - a[1]).filter(([n]) => !M.some(([m]) => m === slug(n))).filter((_, i) => i < 14 || i % 25 === 0).slice(0, 24)) M.push([slug(n), E.empresa({ nombre: n, slug: slug(n), total: t, logo: null })]);
    M.push(["sin", E.empresa({ nombre: "Acuario Nacional", slug: "acuario-nacional", total: 0, logo: null })]);
    return { W: 1200, H: 630, M };
  }
  if (que === "blog") {
    const B = await import("../src/lib/og-blog.ts"), T = await import("../src/lib/blog-temas.ts");
    const A: [string, string, string, string[]][] = [
      ["¿Te toca trabajar el 25 de diciembre? Esto es lo que deben pagarte", "derechos", "Derechos y dinero", []], ["Me despidieron: ¿qué me corresponde en República Dominicana?", "derechos", "Derechos y dinero", []], ["Antes de postularte, también puedes evaluar a la empresa", "reclutamiento", "Reclutamiento por dentro", []],
      ["«Mejor lo dejo para enero»", "reclutamiento", "Reclutamiento por dentro", []], ["Qué pasa con tu CV después de darle a «aplicar»", "reclutamiento", "Reclutamiento por dentro", []], ["La espera después de una entrevista: qué hacer mientras no llaman", "mente", "Mente y empleo", []], ["Regalía pascual: quién la cobra, cuánto y hasta cuándo", "derechos", "Derechos y dinero", []],
      ["Cómo decide un reclutador", "reclutamiento", "Reclutamiento por dentro", []], ["Volver a creer en ti", "mente", "Mente y empleo", []], ["Pedir un aumento sin miedo", "carrera", "Tu carrera", []], ["Lo que dice la ley del descanso", "derechos", "Derechos y dinero", []], ["Retener a tu gente", "empresas", "Para empresas", []], ["¿La IA lee tu CV?", "ia", "IA y trabajo", []]];
    return { W: 1200, H: 630, M: [...A.map(([titulo, cat, tema, e], i): [string, unknown] => [`${i}`, B.articulo({ titulo, tema, autor: "Kimberly Contreras", minutos: 6, dibujo: T.ilustracionDe(titulo, cat, e) })]), ["portada", B.portadaBlog()]] };
  }
  if (que === "ig") {
    const I = await import("../src/lib/og-ig.ts"), dia = Number(process.env.DIA ?? 0);
    const buenas = V.filter((v: any) => v.empresa && !/linkedin/i.test(v.fuente) && (!process.env.SAL || v.salarioMin > 0)), l = Array.from({ length: 12 }, (_, i) => buenas[(i * 37 + dia * 11) % buenas.length]);
    const res = l.slice(0, 7).map((v: any) => ({ titulo: v.titulo, empresa: v.empresa, provincia: (v.provincia.match(/\(([^)]+)\)/)?.[1] ?? v.provincia), area: v.area, salario: v.salarioMin ? `RD$${v.salarioMin.toLocaleString("en-US")}` : "" }));
    return { W: 1080, H: 1350, M: [...Array.from({ length: 7 }, (_, i): [string, unknown] => [`p${i}`, I.portada(res, "Jueves 24 de diciembre", i)]), ...l.map((v: any, i): [string, unknown] => [`v${i}`, I.vacante(v, i, dia)]), ...[0, 1, 2].map((i): [string, unknown] => [`l${i}`, I.lista(res, i)]), ...[0, 1, 2].map((i): [string, unknown] => [`c${i}`, I.cierre(i)])] };
  }
  throw new Error("no sé qué es " + que);
}
