// Tipos compartidos entre el núcleo y los módulos.

export type TipoAccion = 'tarea' | 'recado' | 'recordatorio' | 'alarma' | 'evento' | 'entreno' | 'nota' | 'otro';
export type Ambito = 'trabajo' | 'personal';
export type Prioridad = 'alta' | 'media' | 'baja';

/** Una acción propuesta por la IA, pendiente de confirmar. */
export interface Accion {
  tipo: TipoAccion;
  titulo: string;
  detalle: string | null;
  /** Fecha/hora local "YYYY-MM-DDTHH:mm" o "YYYY-MM-DD". */
  fecha: string | null;
  /** Fin del evento, mismo formato. */
  fecha_fin: string | null;
  prioridad: Prioridad | null;
  /** Para eventos: calendario de trabajo o personal. */
  ambito: Ambito | null;
  /** Frase corta en español que se muestra en la tarjeta. */
  resumen: string;
}

export interface Interpretacion {
  acciones: Accion[];
  /** Respuesta breve para el usuario (dudas, aclaraciones). */
  respuesta: string;
}

export interface Resultado {
  resumen: string;
  ref?: { table: string; id: string };
}

/**
 * Interfaz de un módulo. Para añadir una integración nueva (recetas, entrenos,
 * mensajes, hogar...) se crea un archivo en src/modules y se registra en registry.ts.
 */
export interface Modulo {
  tipos: TipoAccion[];
  nombre: string;
  /** Instrucciones para la IA sobre cuándo usar estos tipos. */
  instrucciones: string;
  ejecutar(a: Accion): Promise<Resultado>;
  deshacer?(ref: { table: string; id: string }): Promise<void>;
}
