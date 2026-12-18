import { formatHuman, hasTime, parseLocalIso, toLocalIso } from '@/core/dates';
import { db, notifyDataChanged, nowIso } from '@/core/db';
import type { Modulo } from '@/core/types';

// Entrenos planificados por ti (carrera y fuerza). Siempre cuentan como "personal".
// La sincronización con Garmin vía Health Connect llega en la Fase 4.

export type TipoEntreno = 'carrera' | 'fuerza';

export interface Entreno {
  id: number;
  title: string;
  kind: TipoEntreno;
  start: string;
  end: string;
  notes: string | null;
  done: number;
  created_at: string;
}

const FUERZA = /(fuerza|gym|gimnasio|pesas|sentadilla|press|core|movilidad|piernas|tren superior|tren inferior|crossfit|funcional)/i;

export function adivinarTipo(texto: string): TipoEntreno {
  return FUERZA.test(texto) ? 'fuerza' : 'carrera';
}

export function crearEntreno(e: { title: string; kind?: TipoEntreno; start: Date; minutos?: number; notes?: string | null }): number {
  const fin = new Date(e.start.getTime() + (e.minutos ?? 60) * 60000);
  const r = db.runSync(
    'INSERT INTO workouts (title, kind, start, end, notes, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    e.title,
    e.kind ?? adivinarTipo(e.title),
    toLocalIso(e.start),
    toLocalIso(fin),
    e.notes ?? null,
    nowIso(),
  );
  notifyDataChanged();
  return r.lastInsertRowId;
}

export function entrenosEntre(desde: string, hasta: string): Entreno[] {
  return db.getAllSync<Entreno>('SELECT * FROM workouts WHERE start >= ? AND start < ? ORDER BY start', desde, hasta);
}

export function marcarEntrenoHecho(id: number, hecho: boolean) {
  db.runSync('UPDATE workouts SET done = ? WHERE id = ?', hecho ? 1 : 0, id);
  notifyDataChanged();
}

export function borrarEntreno(id: number) {
  db.runSync('DELETE FROM workouts WHERE id = ?', id);
  notifyDataChanged();
}

export const moduloEntrenos: Modulo = {
  tipos: ['entreno'],
  nombre: 'Entrenamientos',
  instrucciones:
    'sesiones de deporte que planifica (correr, rodaje, series, tirada larga, fuerza, gimnasio, movilidad). ' +
    'Pon el tipo de sesión y la distancia o series en el título ("Series 6×1000", "Fuerza: piernas"). ' +
    'fecha con hora de inicio (si no la dice, 19:00); fecha_fin si dice la duración (si no, 1 hora).',
  async ejecutar(a) {
    const inicio = parseLocalIso(a.fecha);
    if (!inicio) throw new Error('Falta el día del entreno.');
    if (!hasTime(a.fecha)) inicio.setHours(19, 0);
    const fin = parseLocalIso(a.fecha_fin);
    const minutos = fin && fin > inicio ? Math.round((fin.getTime() - inicio.getTime()) / 60000) : 60;
    const id = crearEntreno({ title: a.titulo, start: inicio, minutos, notes: a.detalle });
    return { resumen: `Entreno "${a.titulo}" ${formatHuman(toLocalIso(inicio))}`, ref: { table: 'workouts', id: String(id) } };
  },
  async deshacer(ref) {
    borrarEntreno(Number(ref.id));
  },
};
