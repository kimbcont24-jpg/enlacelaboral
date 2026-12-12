import {
  Boxes, Briefcase, Building2, Calculator, ClipboardList, Crown, Factory, GraduationCap, HardHat, Headphones, HeartPulse, Hotel, Laptop,
  Megaphone, Scale, Settings, ShieldCheck, Sparkles, SprayCan, Sprout, TrendingUp, UserCog, Users, UtensilsCrossed, Workflow, Wrench, HandHelping,
} from "lucide-react";

/** Un ícono por área (lib/clasificacion). Mismo trazo y color en toda la sección: la portada se mantiene sobria. */
export const iconosArea: Record<string, typeof Briefcase> = {
  Ventas: TrendingUp,
  "Servicio al Cliente": Headphones,
  "Administración": Briefcase,
  "Contabilidad y Finanzas": Calculator,
  "Recursos Humanos": Users,
  "Tecnología": Laptop,
  "Mercadeo y Comunicación": Megaphone,
  "Logística": Boxes,
  "Producción": Factory,
  "Ingeniería y Construcción": HardHat,
  "Mantenimiento y Técnicos": Wrench,
  Operaciones: Settings,
  "Hotelería y Turismo": Hotel,
  "Gastronomía y Restaurantes": UtensilsCrossed,
  Salud: HeartPulse,
  "Educación": GraduationCap,
  Legal: Scale,
  Seguridad: ShieldCheck,
  "Limpieza y Servicios Generales": SprayCan,
  "Belleza y Cuidado Personal": Sparkles,
  "Agropecuaria y Medio Ambiente": Sprout,
};

/** Un ícono por nivel del puesto. */
export const iconosNivel: Record<string, typeof Briefcase> = {
  Directivo: Crown,
  Gerencial: Building2,
  "Supervisión": UserCog,
  Profesional: ClipboardList,
  "Técnico y oficios": Wrench,
  Asistencial: HandHelping,
  Operativo: Workflow,
  "Pasantía": GraduationCap,
};

export { Briefcase as IconoGenerico };
