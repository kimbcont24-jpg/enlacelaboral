/** Hoy → Mi día: solo lo que toca hoy. Los números viven en «Cómo vamos» (Numeros.tsx). */
import { useQuery } from "@tanstack/react-query";

import { useDiscriminan } from "@/components/admin/Discriminan";
import { Jornada } from "@/components/admin/Jornada";
import { saludo, useMiNombre } from "@/components/admin/Mando";
import type { TabId } from "@/components/admin/comun";
import { supabase } from "@/integrations/supabase/client";
import type { Pulso, RefFicha } from "@/lib/panel-admin";

export type Panel = {
  vacantes: { publicadas: number; por_vencer: number; vencidas: number; cerradas: number; sin_salario: number; destacadas: number; con_redes: number; hoy: number };
  borradores: { pendientes: number; mas_antiguo_horas: number };
  aplicaciones: { total: number; d7: number; d1: number };
  pedidos: { sin_pagar: number; por_entregar: number; entregados: number; cobrado: number };
  alertas: { activas: number; nuevas_7d: number };
  empresas: { total: number; verificadas: number };
  reportes: { nuevos: number; vacantes_con_3: number };
  hojas: { activas: number; con_error: number };
  ultimas: { correo: string | null; avisos_pedidos: string | null; renovaciones: string | null; hojas: string | null; redes: string | null; alertas: string | null };
  serie: { dia: string; vacantes: number; aplicaciones: number }[];
  top_provincias: { nombre: string; n: number }[];
  top_fuentes: { nombre: string; n: number }[];
};

export function usePanel() {
  return useQuery({
    queryKey: ["panel_admin"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("panel_admin");
      if (error) throw error;
      return data as unknown as Panel;
    },
    refetchInterval: 5 * 60_000,
    staleTime: 60_000,
  });
}

/** Pedidos de ayuda (acceso, cuenta equivocada) y mensajes de contacto sin atender. */
function useMensajesNuevos() {
  return useQuery({
    queryKey: ["mensajes_nuevos"],
    queryFn: async () => {
      const { data } = await supabase.from("solicitudes_datos").select("tipo").eq("estado", "nueva").limit(200);
      const filas = (data ?? []) as { tipo: string }[];
      return { ayuda: filas.filter((f) => ["acceso", "cuenta_equivocada", "ayuda"].includes(f.tipo)).length, otros: filas.filter((f) => !["acceso", "cuenta_equivocada", "ayuda"].includes(f.tipo)).length };
    },
    refetchInterval: 60_000,
  });
}

export function Inicio({ onIr, onVer, uid, pulso }: { onIr: (t: TabId) => void; onVer: (f: RefFicha) => void; uid: string; pulso: Pulso }) {
  const q = usePanel();
  const nombre = useMiNombre(uid);
  const msj = useMensajesNuevos();
  const disc = useDiscriminan();
  return <Jornada saludo={`${saludo()}${nombre ? `, ${nombre}` : ""}`} panel={q.data} pulso={pulso} mensajes={msj.data} discriminan={disc.malas.length} onIr={onIr} onVer={onVer} />;
}
