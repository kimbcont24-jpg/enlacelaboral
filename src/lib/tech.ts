/**
 * Enlace Tech (/tech) · 20 dic 2026.
 * Vacantes de tecnología: desarrollo, datos e IA, infraestructura y cloud, ciberseguridad, soporte TI y producto/diseño.
 * Se decide por el título (el área «Tecnología» sola trae ruido: contadores, «utility», técnicos de audio, SEO…).
 * La misma regla está en la base de datos (public.vacante_colecciones → colección «tech») para las alertas.
 */
import { normalizar } from "@/lib/clasificacion";

type VacanteT = { titulo: string; area?: string; empresa?: string; descripcion?: string; requisitos?: string[]; experiencia?: string };

export const PUESTO_TECH = /desarrollador|developer|programador|programacion|software|full ?stack|front ?end|back ?end|devops|devsecops|\bqa\b|quality assurance|tester|ciberseguridad|cybersecurity|seguridad (de la )?informacion|\bdata\b|\bdatos\b|cientific[oa] de datos|\bbi\b|business intelligence|inteligencia de negocios?|power bi|machine learning|inteligencia artificial|\bia\b|\bllm\b|\bcloud\b|\bredes\b|network|infraestructura|\bsistemas\b|\bti\b|\bit\b|tecnolog|help ?desk|tecnico\(?a?\)? de soporte|soporte (tecnico|ti|it|de tecnologia)|oficial de soporte|\bux\b|\bui\b|product (owner|manager|design)|scrum|\bsap\b|\berp\b|enterprise resource|dynamics|consultor\(?a?\)? funcional|base de datos|\bdba\b|\bweb\b|\bmovil\b|android|\bios\b|telecomunicaciones|fibra optica|cableado|automatizacion|transformacion digital|engineer\b|\bservidores\b(?! public)|\binformatic[ao]s?\b|virtualizacion|\blinux\b|\bazure\b|windows server|integraciones/;
export const NO_TECH = /contab|contador|utility|audio|iluminacion|\bav\b|limpieza|conserj|servicios generales|redes sociales|community|contenido|\bseo\b|marketing|mercadeo|data entry|procesador|digitador|ventas|vendedor|ejecutiv[oa](\(a\))? (de )?(ventas|cuentas|negocios)|celulares|auxiliar de servicios|recursos humanos|\bhr\b|gestion humana|medios digitales|reportes regulatorios|disenador(\(?\/?a\)?)? grafic|diseno grafico|graphic design/;

export const esTech = (v: VacanteT) => { const ti = normalizar(v.titulo); return !NO_TECH.test(ti) && PUESTO_TECH.test(ti); };

export type Especialidad = "desarrollo" | "datos" | "infra" | "ciber" | "soporte" | "producto";
export const ESPECIALIDADES: { id: Especialidad; nombre: string; corto: string; color: string; frase: string; re: RegExp; cmd: string }[] = [
  { id: "ciber", nombre: "Ciberseguridad", corto: "Ciber", color: "#ff4fd8", frase: "Proteger sistemas, datos y personas de ataques.", re: /ciberseguridad|cybersecurity|seguridad (de la )?informacion|seguridad informatica|devsecops|riesgo tecnologico|auditoria .*tecnolog/, cmd: "secure" },
  { id: "datos", nombre: "Datos e IA", corto: "Datos", color: "#22d3ee", frase: "Analizar datos, crear tableros y modelos de inteligencia artificial.", re: /\bdata\b|\bdatos\b|\bbi\b|business intelligence|inteligencia de negocios?|power bi|machine learning|inteligencia artificial|\bia\b|\bllm\b|analitic/, cmd: "analyze" },
  { id: "desarrollo", nombre: "Desarrollo y QA", corto: "Dev", color: "#39ff88", frase: "Programar aplicaciones web y móviles, y probar que funcionen.", re: /desarrollador|developer|programador|programacion|software|full ?stack|front ?end|back ?end|\bqa\b|quality assurance|tester|\bweb\b|\bmovil\b|android|\bios\b|engineer|integraciones/, cmd: "build" },
  { id: "infra", nombre: "Infraestructura y cloud", corto: "Infra", color: "#a78bfa", frase: "Redes, servidores, nube, DevOps y telecomunicaciones.", re: /\bcloud\b|\bredes\b|network|infraestructura|devops|\bsistemas\b|telecomunicaciones|fibra optica|cableado|\bdba\b|base de datos|\bservidores\b|virtualizacion|\blinux\b|\bazure\b|windows server/, cmd: "deploy" },
  { id: "producto", nombre: "Producto, ERP y diseño", corto: "Producto", color: "#ff8a3d", frase: "UX/UI, product owner, scrum y sistemas como SAP o Dynamics.", re: /\bux\b|\bui\b|product|scrum|\bsap\b|\berp\b|enterprise resource|dynamics|funcional|transformacion digital|automatizacion|digital/, cmd: "design" },
  { id: "soporte", nombre: "Soporte TI", corto: "Soporte", color: "#ffd23f", frase: "Ayudar a usuarios y equipos a que la tecnología funcione. Buena puerta de entrada.", re: /soporte|help ?desk|\bti\b|\bit\b|tecnolog/, cmd: "fix" },
];

export function especialidadDe(v: VacanteT): Especialidad {
  const ti = normalizar(v.titulo);
  return ESPECIALIDADES.find((e) => e.re.test(ti))?.id ?? "soporte";
}

export type Nivel = "junior" | "mid" | "senior";
export function nivelTech(v: VacanteT): Nivel {
  const ti = normalizar(v.titulo);
  if (/senior|\bsr\b|lead|lider|arquitect|gerente|jefe|director|head|manager|principal|subgerente|coordinador/.test(ti) || v.experiencia === "3+ años") return "senior";
  if (/junior|\bjr\b|trainee|pasante|practicante|auxiliar|asistente|ayudante|\bi\b$/.test(ti) || v.experiencia === "Sin experiencia") return "junior";
  return "mid";
}

/** Tecnologías que se buscan en el texto de la vacante (para el ranking y el filtro «stack»). */
export const STACK: { id: string; nombre: string; re: RegExp }[] = [
  { id: "sql", nombre: "SQL", re: /\bsql\b|t-sql|pl\/sql|mysql|postgres|sql server|oracle/ },
  { id: "python", nombre: "Python", re: /\bpython\b/ },
  { id: "powerbi", nombre: "Power BI", re: /power ?bi/ },
  { id: "excel", nombre: "Excel avanzado", re: /excel (avanzado|intermedio)|vba|macros/ },
  { id: "java", nombre: "Java", re: /\bjava\b(?!script)/ },
  { id: "javascript", nombre: "JavaScript / TS", re: /javascript|typescript|\bjs\b|\bts\b/ },
  { id: "react", nombre: "React", re: /\breact\b/ },
  { id: "angular", nombre: "Angular", re: /\bangular\b/ },
  { id: "node", nombre: "Node.js", re: /node\.?js|\bnode\b/ },
  { id: "dotnet", nombre: ".NET / C#", re: /\.net\b|c#|asp\.net/ },
  { id: "php", nombre: "PHP", re: /\bphp\b|laravel/ },
  { id: "aws", nombre: "AWS", re: /\baws\b|amazon web services/ },
  { id: "azure", nombre: "Azure", re: /\bazure\b/ },
  { id: "docker", nombre: "Docker / K8s", re: /docker|kubernetes|openshift|\bk8s\b/ },
  { id: "linux", nombre: "Linux", re: /\blinux\b|unix/ },
  { id: "redes", nombre: "Cisco / redes", re: /cisco|ccna|tcp\/ip|routing|switching|firewall/ },
  { id: "sap", nombre: "SAP / ERP", re: /\bsap\b|dynamics|\berp\b/ },
  { id: "git", nombre: "Git", re: /\bgit\b|github|gitlab/ },
  { id: "ia", nombre: "IA / ML", re: /machine learning|inteligencia artificial|\bllm\b|\bia\b|deep learning|\bai\b/ },
  { id: "agile", nombre: "Scrum / Agile", re: /scrum|agile|agil|kanban|jira/ },
];

export function stackDe(v: VacanteT): string[] {
  const t = normalizar(`${v.titulo} ${v.descripcion ?? ""} ${(v.requisitos ?? []).join(" ")}`);
  return STACK.filter((s) => s.re.test(t)).map((s) => s.id);
}

/**
 * Cifras verificadas el 20 dic 2026 (ver claude/Enlace_Tech_20dic.md):
 * - ONE, cierre de 2022: 2,187 empresas con operaciones TIC que emplean a 33,229 personas.
 * - BID: solo el 22 % de quienes estudian carreras TIC en RD son mujeres.
 * - Plan de Atracción de IED TIC 2026-2036 (MICM + PNUD): la poca disponibilidad de talento TIC es una de las limitaciones del país.
 */
export const DATOS_TIC = { empresas: 2187, empleos: 33229, mujeresPct: 22 };
