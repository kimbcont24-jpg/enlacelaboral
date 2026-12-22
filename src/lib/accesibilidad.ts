/** Abre la ventana de accesibilidad desde un menú (en el panel de empresas el botón flotante no sale: tapaba el trabajo). */
export const EVENTO_ACCESIBILIDAD = "enlace-abrir-accesibilidad";
export const abrirAccesibilidad = () => window.dispatchEvent(new Event(EVENTO_ACCESIBILIDAD));
