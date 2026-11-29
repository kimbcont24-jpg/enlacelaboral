// Aplicaciones hechas en este teléfono (por id). Al entrar con su correo, se unen a la cuenta de la persona:
// así ve qué hizo la empresa y recibe los avisos. Solo quien aplicó conoce el id.
import { supabase } from "@/integrations/supabase/client";

const CLAVE = "enlace-aplicaciones-ids";

export function nuevaAplicacionId(): string {
  try { return crypto.randomUUID(); } catch { return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16)); }
}

export function anotarAplicacion(id: string) {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE) ?? "[]") as string[];
    localStorage.setItem(CLAVE, JSON.stringify([id, ...lista.filter((x) => x !== id)].slice(0, 50)));
  } catch { /* sin almacenamiento */ }
}

/** Se llama al entrar con la cuenta de candidato. */
export async function vincularAplicaciones() {
  let ids: string[] = [];
  try { ids = (JSON.parse(localStorage.getItem(CLAVE) ?? "[]") as string[]).filter((x) => /^[0-9a-f-]{36}$/i.test(x)); } catch { return; }
  if (!ids.length) return;
  await supabase.rpc("vincular_aplicaciones" as never, { p_ids: ids } as never);
}
