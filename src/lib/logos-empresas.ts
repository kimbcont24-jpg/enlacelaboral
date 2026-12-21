import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { slug } from "@/lib/empleos";
import { marcaDe } from "@/lib/motivar-empresas";

type Fila = { nombre: string; perfil_slug: string | null; logo: string };

/** Logos de las empresas verificadas, por slug. Una sola consulta para toda la página. */
export function useLogos() {
  return useQuery({
    queryKey: ["logos-empresas"],
    staleTime: 30 * 60_000,
    retry: false,
    queryFn: async () => {
      const { data } = await supabase.rpc("empresas_logos" as never);
      const mapa: Record<string, string> = {};
      for (const f of (data ?? []) as unknown as Fila[]) {
        const url = marcaDe({ logo: f.logo }).logo;
        if (!url) continue;
        mapa[slug(f.nombre)] = url;
        if (f.perfil_slug) mapa[f.perfil_slug] = url;
      }
      return mapa;
    },
  });
}
