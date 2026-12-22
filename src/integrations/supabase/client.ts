import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

/**
 * Desvío de la demo del panel de empresas (22 dic 2026). Mientras está puesto, NINGUNA llamada llega a los datos:
 * responde la empresa inventada de lib/panel-demo.ts. Solo existe en el navegador de quien está viendo la demo.
 * Lo de la sesión (/auth/v1) sí pasa: si alguien con cuenta mira la demo, su sesión se renueva normal y no se cierra.
 */
type Desvio = (url: string, metodo: string, headers: Headers, cuerpo: unknown) => Promise<Response>;
let desvio: Desvio | null = null;
export const ponerDesvio = (d: Desvio | null) => { if (typeof window !== "undefined") desvio = d; };

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined);
    if (init?.headers) new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (desvio && !url.includes("/auth/v1/")) return desvio(url, (init?.method ?? "GET").toUpperCase(), headers, init?.body);
    if (supabaseKey.startsWith("sb_") && headers.get("Authorization") === `Bearer ${supabaseKey}`) headers.delete("Authorization");
    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

function createSupabaseClient() {
  const url = import.meta.env["VITE_SUPABASE_URL"] as string;
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string;
  return createClient<Database>(url, key, {
    global: { fetch: createSupabaseFetch(key) },
    auth: {
      storage: typeof window === "undefined" ? undefined : window.localStorage,
      persistSession: typeof window !== "undefined",
      autoRefreshToken: typeof window !== "undefined",
    },
  });
}

let _supabase: ReturnType<typeof createSupabaseClient> | undefined;

export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = createSupabaseClient();
    return Reflect.get(_supabase, prop, receiver);
  },
});
