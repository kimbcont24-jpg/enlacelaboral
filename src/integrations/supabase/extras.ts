import type { RealtimeClient } from "@supabase/realtime-js";
import type { StorageClient } from "@supabase/storage-js";

import { supabase } from "./client";

/** Lo que el cliente ya sabe (dirección, llave y el `fetch` que agrega la sesión). */
type Interno = { storageUrl: URL; realtimeUrl: URL; supabaseKey: string; headers: Record<string, string>; fetch: typeof fetch };
const interno = () => supabase as unknown as Interno;

let guardado: Promise<StorageClient> | undefined;
/** Subir archivos (flyers, logos, fotos del blog): la librería se baja al usarla por primera vez. */
export function almacen(): Promise<StorageClient> {
  guardado ??= import("@supabase/storage-js").then(({ StorageClient }) => {
    const i = interno();
    return new StorageClient(i.storageUrl.href, i.headers, i.fetch);
  }).catch((e) => { guardado = undefined; throw e; });
  return guardado;
}

let vivo: Promise<RealtimeClient> | undefined;
/** Avisos en vivo (panel de empresas), con la sesión de quien está dentro. */
export function enVivo(): Promise<RealtimeClient> {
  vivo ??= import("@supabase/realtime-js").then(async ({ RealtimeClient }) => {
    const i = interno();
    const rt = new RealtimeClient(i.realtimeUrl.href, {
      params: { apikey: i.supabaseKey },
      accessToken: async () => (await supabase.auth.getSession()).data.session?.access_token ?? i.supabaseKey,
    });
    await rt.setAuth(); // antes de abrir el canal, para que la base sepa de quién es (después se renueva solo)
    return rt;
  }).catch((e) => { vivo = undefined; throw e; });
  return vivo;
}
