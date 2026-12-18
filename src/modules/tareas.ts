import { db, notifyDataChanged, nowIso } from '@/core/db';
import { formatHuman } from '@/core/dates';
import type { Modulo, Prioridad } from '@/core/types';

export interface Tarea {
  id: number;
  title: string;
  notes: string | null;
  due: string | null;
  priority: Prioridad;
  kind: 'tarea' | 'recado';
  done: number;
  created_at: string;
  done_at: string | null;
}

export function crearTarea(t: {
  title: string;
  notes?: string | null;
  due?: string | null;
  priority?: Prioridad | null;
  kind?: 'tarea' | 'recado';
}): number {
  const r = db.runSync(
    'INSERT INTO tasks (title, notes, due, priority, kind, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    t.title,
    t.notes ?? null,
    t.due ?? null,
    t.priority ?? 'media',
    t.kind ?? 'tarea',
    nowIso(),
  );
  notifyDataChanged();
  return r.lastInsertRowId;
}

export function listarPendientes(): Tarea[] {
  return db.getAllSync<Tarea>(
    `SELECT * FROM tasks WHERE done = 0
     ORDER BY CASE priority WHEN 'alta' THEN 0 WHEN 'media' THEN 1 ELSE 2 END,
              due IS NULL, due, created_at`,
  );
}

export function listarHechasRecientes(): Tarea[] {
  return db.getAllSync<Tarea>('SELECT * FROM tasks WHERE done = 1 ORDER BY done_at DESC LIMIT 20');
}

/** Pendientes con fecha hasta hoy (incluye atrasadas). */
export function listarParaHoy(hoyIso: string): Tarea[] {
  return db.getAllSync<Tarea>(
    `SELECT * FROM tasks WHERE done = 0 AND due IS NOT NULL AND substr(due, 1, 10) <= ?
     ORDER BY due`,
    hoyIso,
  );
}

export function marcarHecha(id: number, hecha: boolean) {
  db.runSync('UPDATE tasks SET done = ?, done_at = ? WHERE id = ?', hecha ? 1 : 0, hecha ? nowIso() : null, id);
  notifyDataChanged();
}

export function borrarTarea(id: number) {
  db.runSync('DELETE FROM tasks WHERE id = ?', id);
  notifyDataChanged();
}

export const moduloTareas: Modulo = {
  tipos: ['tarea', 'recado'],
  nombre: 'Tareas y recados',
  instrucciones:
    'cosas por hacer. "recado" si implica salir (comprar, recoger, llevar, ir a); "tarea" en otro caso. ' +
    'Fecha solo si la dicen. Prioridad alta si dicen urgente/importante, baja si "cuando pueda".',
  async ejecutar(a) {
    const id = crearTarea({
      title: a.titulo,
      notes: a.detalle,
      due: a.fecha,
      priority: a.prioridad,
      kind: a.tipo === 'recado' ? 'recado' : 'tarea',
    });
    const cuando = a.fecha ? ` para ${formatHuman(a.fecha)}` : '';
    return { resumen: `${a.tipo === 'recado' ? 'Recado' : 'Tarea'} "${a.titulo}"${cuando}`, ref: { table: 'tasks', id: String(id) } };
  },
  async deshacer(ref) {
    borrarTarea(Number(ref.id));
  },
};
