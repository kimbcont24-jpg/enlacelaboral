/**
 * Rescate cuando el navegador guardó un archivo roto del sitio.
 *
 * Qué pasaba: si alguien entraba justo mientras se publicaba una versión nueva,
 * algún archivo de /assets daba 404 y el navegador guardaba ese error (a veces por un año).
 * Resultado: «Cargando vacantes…» sin fin, búsquedas en 0 o una pantalla de error.
 *
 * Qué hace esto: detecta archivos de /assets que fallaron (o que la página nunca arrancó),
 * los vuelve a pedir saltándose la memoria del navegador y recarga una sola vez.
 * Nunca entra en bucle: como máximo una recarga por minuto.
 */

const CLAVE = "enlace-rescate";

/** Guarda una función global para poder llamarla desde React (pantalla de error) y desde el script inicial. */
const CODIGO = `(function(){
  var CLAVE=${JSON.stringify(CLAVE)};
  var enCurso=false;
  function reciente(){try{var t=Number(sessionStorage.getItem(CLAVE)||0);return Date.now()-t<60000}catch(e){return false}}
  function marcar(){try{sessionStorage.setItem(CLAVE,String(Date.now()))}catch(e){}}
  function archivos(extra){
    var urls={};
    var els=document.querySelectorAll('script[src^="/assets/"],link[href^="/assets/"]');
    for(var i=0;i<els.length;i++){urls[els[i].getAttribute('src')||els[i].getAttribute('href')]=1}
    try{var rs=performance.getEntriesByType('resource');for(var j=0;j<rs.length;j++){var u=new URL(rs[j].name);if(u.origin===location.origin&&u.pathname.indexOf('/assets/')===0)urls[u.pathname]=1}}catch(e){}
    (extra||[]).forEach(function(u){if(u)urls[u]=1});
    return Object.keys(urls);
  }
  function rescatar(extra,forzar){
    if(enCurso)return;
    if(!forzar&&reciente())return;
    enCurso=true;marcar();
    var lista=archivos(extra);
    var pedidos=lista.map(function(u){return fetch(u,{cache:'reload',credentials:'same-origin'}).catch(function(){})});
    var listo=function(){location.reload()};
    Promise.all(pedidos).then(listo,listo);
    setTimeout(listo,8000);
  }
  window.__enlaceRescatar=rescatar;
  function hayFallos(){
    try{
      var rs=performance.getEntriesByType('resource');
      for(var i=0;i<rs.length;i++){var r=rs[i];if(r.responseStatus>=400&&r.name.indexOf(location.origin+'/assets/')===0)return true}
    }catch(e){}
    var hojas=document.querySelectorAll('link[rel="stylesheet"][href^="/assets/"]');
    for(var k=0;k<hojas.length;k++){try{var s=hojas[k].sheet;if(s&&s.cssRules&&s.cssRules.length===0)return true}catch(e){}}
    return false;
  }
  window.addEventListener('error',function(ev){
    var t=ev.target;if(!t||t===window)return;
    var u=t.getAttribute&&(t.getAttribute('src')||t.getAttribute('href'));
    if(u&&u.indexOf('/assets/')===0)rescatar([u]);
  },true);
  window.addEventListener('vite:preloadError',function(ev){ev.preventDefault&&ev.preventDefault();rescatar([])});
  window.addEventListener('load',function(){
    if(hayFallos()){rescatar([]);return}
    setTimeout(function(){if(!window.__enlaceListo&&hayFallos())rescatar([])},3000);
    setTimeout(function(){if(!window.__enlaceListo)rescatar([])},15000);
  });
})();`;

export const scriptRescate = CODIGO;

/** Mensajes que da el navegador cuando no pudo bajar una parte del sitio. */
export function esErrorDeCarga(error: unknown): boolean {
  const m = String((error as { message?: string })?.message ?? error ?? "");
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported|Failed to fetch|ChunkLoadError|Loading chunk|Unable to preload CSS|MIME type/i.test(m);
}

/** Vuelve a pedir los archivos del sitio sin la memoria del navegador y recarga. */
export function rescatar(forzar = false) {
  const w = window as unknown as { __enlaceRescatar?: (extra: string[], forzar?: boolean) => void };
  if (w.__enlaceRescatar) w.__enlaceRescatar([], forzar);
  else location.reload();
}
