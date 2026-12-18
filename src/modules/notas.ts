import { db, notifyDataChanged, nowIso } from '@/core/db';
import type { Modulo } from '@/core/types';

// Memoria general básica. La búsqueda en lenguaje natural llega en la Fase 5.

export interface Nota {
  id: number;
  title: string;
  body: string | null;
  category: string | null;
  created_at: string;
}

export function crearNota(title: string, body: string | null, category: string | null): number {
  const r = db.runSync(
    'INSERT INTO notes (title, body, category, created_at) VALUES (?, ?, ?, ?)',
    title,
    body,
    category,
    nowIso(),
  );
  notifyDataChanged();
  return r.lastInsertRowId;
}

export function listarNotas(): Nota[] {
  return db.getAllSync<Nota>('SELECT * FROM notes ORDER BY created_at DESC LIMIT 200');
}

export function borrarNota(id: number) {
  db.runSync('DELETE FROM notes WHERE id = ?', id);
  notifyDataChanged();
}

export const moduloNotas: Modulo = {
  tipos: ['nota', 'otro'],
  nombre: 'Memoria',
  instrucciones:
    'datos para recordar sin fecha ("apunta que...", "la talla de...", "la contraseña del wifi de casa es..."), ideas y apuntes.',
  async ejecutar(a) {
    const id = crearNota(a.titulo, a.detalle, a.tipo === 'otro' ? 'pendiente' : null);
    const resumen =
      a.tipo === 'otro' ? `Guardado para más adelante: "${a.titulo}"` : `Nota guardada: "${a.titulo}"`;
    return { resumen, ref: { table: 'notes', id: String(id) } };
  },
  async deshacer(ref) {
    borrarNota(Number(ref.id));
  },
};
