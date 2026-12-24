import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { slug } from "@/lib/empleos";
import { marcaDe } from "@/lib/motivar-empresas";

type Fila = { nombre: string; perfil_slug: string | null; logo: string };

/**
 * Copias livianas de logos que se subieron antes de que el panel los redujera (21 dic 2026): 288 px y sin el margen blanco
 * de sobra, para que en un ícono pequeño se vean más grandes. El original llega a pesar 275 KB; la copia, entre 5 y 17.
 * Solo se usan mientras la empresa conserve ese mismo archivo: si sube otro logo, sale el nuevo.
 */
const LIVIANOS: Record<string, string> = {
  "fedae45c-550f-4105-b215-5166b13c05f6/logo-1795301148299.jpg": "neuro-stem-talent",
  "5b3bdeee-2192-4743-b7f0-2f3750d28cbe/logo-1797687507595.png": "velvety",
  "5ad99b01-3093-4967-99c3-8575c3ac4f51/logo-1797685721761.png": "centro-grafico",
  "5e93f645-feb3-4363-8953-93671e72ced0/logo-1795008854094.png": "csp-chiller-service-provide-srl",
  "c34a5f27-5c30-4b0c-9e96-f837b622e4f9/logo-1797264790679.jpg": "talento-estrategia-sgh",
  "2a13357c-f69f-4076-9b50-6653af8de0db/logo-1797563305124.jpg": "ambrada-consultora",
};
const copia = (nombre: string) => `/logos/${nombre}.webp`;
const liviano = (url: string) => { const n = LIVIANOS[url.split("/").slice(-2).join("/")]; return n ? copia(n) : url; };

/** Mientras contesta la base, las que ya tienen copia salen con su logo desde el primer momento (antes se veía primero la letra). */
const DE_ENTRADA = Object.fromEntries([...Object.values(LIVIANOS), "acurat", "motor-plan", "minibares-s-a-s", "omegatech", "codalta-solutions"].map((n) => [n, copia(n)]));

/** Logos de las empresas verificadas, por slug. Una sola consulta para toda la página. */
export function useLogos() {
  return useQuery({
    queryKey: ["logos-empresas"],
    staleTime: 30 * 60_000,
    retry: false,
    placeholderData: DE_ENTRADA,
    queryFn: async () => {
      const { data } = await supabase.rpc("empresas_logos" as never);
      const mapa: Record<string, string> = {};
      for (const f of (data ?? []) as unknown as Fila[]) {
        const url = marcaDe({ logo: f.logo }).logo;
        if (!url) continue;
        mapa[slug(f.nombre)] = liviano(url);
        if (f.perfil_slug) mapa[f.perfil_slug] = liviano(url);
      }
      return mapa;
    },
  });
}
