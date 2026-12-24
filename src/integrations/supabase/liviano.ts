/**
 * Lo que la visita normal NO usa de la librería de la base (24 dic 2026): los avisos en vivo y la subida de archivos.
 * supabase-js los trae siempre; en el navegador, vite.config.ts los cambia por estas piezas vacías y cada página pesa menos.
 * Quien sí los necesita los pide aparte, solo en ese momento: `almacen()` y `enVivo()` en ./extras.
 */
export class RealtimeClient {
  setAuth() { return Promise.resolve(); }
  getChannels() { return []; }
  removeChannel() { return Promise.resolve("ok"); }
  removeAllChannels() { return Promise.resolve([]); }
  channel(): never { throw new Error("Usa enVivo() de @/integrations/supabase/extras"); }
}
export class StorageClient {
  from(): never { throw new Error("Usa almacen() de @/integrations/supabase/extras"); }
}
export class StorageApiError extends Error {}
