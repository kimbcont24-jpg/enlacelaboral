import type { Contexto } from "@/components/insignias/Material";
import type { PruebaInsignia } from "./insignias-datos";

/**
 * Una situación de práctica por prueba, para que la persona vea cómo son antes de empezar.
 * Están escritas aparte y son públicas: ninguna sale del banco de la prueba.
 */
export type Muestra = { contexto: Contexto; enunciado: string; opciones: string[]; bien: number; porque: string };

export const MUESTRAS: Record<PruebaInsignia, Muestra> = {
  servicio_cliente: {
    contexto: { t: "chat", n: "Don Ramón", m: [["c", "Buenas. Mi pedido era para hoy"], ["c", "y todavía no llega"]] },
    enunciado: "¿Qué le respondes?",
    opciones: [
      "«Los pedidos a veces se atrasan por el tránsito. Espere un poco más, por favor.»",
      "«Era para hoy, tiene razón. Reviso dónde va y en 10 minutos le escribo la hora.»",
      "«Disculpe. Si quiere, le doy un descuento en su próxima compra.»",
      "«Eso lo maneja el área de envíos. Llame al número que sale en su factura.»",
    ],
    bien: 1,
    porque: "Reconoce el atraso, dice qué va a hacer y pone una hora. Las otras lo mandan a esperar, a comprar otra vez o a llamar a otro lado.",
  },
  excel_word: {
    contexto: { t: "hoja", n: "Ventas de la semana.xlsx", c: ["Día", "Ventas"], f: [["Lunes", 4200], ["Martes", 3800], ["Miércoles", 5100], ["Total", 8000]], b: ["B5", "=SUMA(B2:B3)"] },
    enunciado: "El total no cuadra. ¿Qué pasó?",
    opciones: [
      "Las ventas del lunes están escritas como texto.",
      "Hay que usar =CONTAR(B2:B4) en lugar de SUMA.",
      "La fórmula dejó fuera el miércoles: debe llegar hasta B4.",
      "Está bien: 4200 y 3800 suman 8000.",
    ],
    bien: 2,
    porque: "La fórmula suma de B2 a B3 y el miércoles está en B4. Con =SUMA(B2:B4) el total da 13,100.",
  },
  atencion_detalle: {
    contexto: { t: "comparar", a: { n: "Orden de compra", f: [["Código", "VR-3081"], ["Cantidad", "24"], ["Entrega", "14/03"]] }, b: { n: "Etiqueta de la caja", f: [["Código", "VR-3801"], ["Cantidad", "24"], ["Entrega", "14/03"]] } },
    enunciado: "Llegó esta caja. ¿Qué no coincide?",
    opciones: ["El código", "La cantidad", "La fecha de entrega", "Todo coincide"],
    bien: 0,
    porque: "3081 y 3801 tienen los mismos números en otro orden. Con prisa se ven iguales, y es otro producto.",
  },
  organizacion: {
    contexto: { t: "agenda", n: "Tu tarde", f: [["2:00 – 2:30", "Libre"], ["2:30 – 4:00", "Reunión de equipo"], ["4:00 – 5:00", "Libre"]] },
    enunciado: "Te piden un informe para hoy a las 5:00. Toma 45 minutos. ¿Cuándo lo haces?",
    opciones: ["A las 2:00, para salir de eso temprano.", "Durante la reunión, con la computadora abierta.", "A las 4:30, después de un descanso.", "A las 4:00, que tengo una hora seguida."],
    bien: 3,
    porque: "A las 2:00 solo hay media hora y a las 4:30 quedan 30 minutos. El único hueco donde caben 45 es el de las 4:00.",
  },
  ingles_trabajo: {
    contexto: { t: "chat", n: "Hotel guest", m: [["c", "Hi! Is breakfast included in my room?"], ["s", "Sí está incluido, de 7 a 10 a. m."]] },
    enunciado: "¿Qué le contestas?",
    opciones: ["Yes, it include from 7 at 10.", "Yes, it is. It's served from 7 to 10 a.m.", "Yes, breakfast is including since 7 to 10.", "The breakfast is at the lobby, thank you."],
    bien: 1,
    porque: "Responde lo que preguntó y da el horario con «from… to…». Las otras tienen errores o dejan la pregunta sin contestar.",
  },
  almacen_inventario: {
    contexto: { t: "tabla", n: "Jugo de naranja", c: ["Lote", "Vence", "Cajas"], f: [["A-12", "30/04", "18"], ["B-07", "15/02", "20"], ["C-03", "10/06", "25"]] },
    enunciado: "Te piden 20 cajas. ¿De cuál lote las sacas?",
    opciones: ["De A-12, que está de primero en la lista.", "De C-03, que tiene más cajas.", "De B-07, que vence primero.", "Un poco de cada lote, para que bajen parejo."],
    bien: 2,
    porque: "Sale primero lo que vence antes. Así no se daña mercancía guardada.",
  },
  calculo_caja: {
    contexto: { t: "recibo", n: "Audífonos", f: [["Precio", "RD$500.00"], ["ITBIS (18 %)", "?"]], p: ["Total", "?"] },
    enunciado: "¿Cuánto le cobras al cliente?",
    opciones: ["RD$590", "RD$518", "RD$580", "RD$600"],
    bien: 0,
    porque: "El 18 % de 500 es 90, y 500 más 90 da 590. También sale directo: 500 × 1.18.",
  },
  ortografia_redaccion: {
    contexto: { t: "escena", l: "Tu correo del trabajo", x: "Vas a mandarle a tu supervisora el informe que te pidió." },
    enunciado: "¿Cuál mensaje está bien escrito?",
    opciones: ["«Le envio el informe para que lo revice.»", "«Le envió el informe para que lo revise.»", "«Le envío el informe para que lo rebise.»", "«Le envío el informe para que lo revise.»"],
    bien: 3,
    porque: "«Envío» lleva la tilde en la i cuando lo haces tú; «envió» es pasado. Y «revise» va con v y con s.",
  },
};
