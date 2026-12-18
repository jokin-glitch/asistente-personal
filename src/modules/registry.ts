import type { Modulo, TipoAccion } from '@/core/types';

import { moduloCalendario } from './calendario';
import { moduloEntrenos } from './entrenos';
import { moduloNotas } from './notas';
import { moduloRecordatorios } from './recordatorios';
import { moduloTareas } from './tareas';

// Registro de módulos. Las fases siguientes (recetas, entrenos, mensajes, hogar)
// se añaden aquí sin tocar el núcleo.
export const modulos: Modulo[] = [moduloTareas, moduloRecordatorios, moduloCalendario, moduloEntrenos, moduloNotas];

export const TIPOS: TipoAccion[] = Array.from(new Set(modulos.flatMap((m) => m.tipos)));

export function moduloPara(tipo: TipoAccion): Modulo | undefined {
  return modulos.find((m) => m.tipos.includes(tipo));
}
