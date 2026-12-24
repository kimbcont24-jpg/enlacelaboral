import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { fileURLToPath } from "node:url";

/** En el navegador, supabase-js va sin avisos en vivo ni subida de archivos (ver src/integrations/supabase/liviano.ts). */
const LIVIANO = fileURLToPath(new URL("./src/integrations/supabase/liviano.ts", import.meta.url));
const supabaseLiviano = {
  name: "supabase-liviano",
  enforce: "pre" as const,
  apply: "build" as const,
  applyToEnvironment: (e: { name: string }) => e.name === "client",
  resolveId(id: string, importer?: string) {
    if ((id === "@supabase/realtime-js" || id === "@supabase/storage-js") && importer?.includes("@supabase/supabase-js")) return LIVIANO;
    return null;
  },
};

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
  plugins: [supabaseLiviano],
});
