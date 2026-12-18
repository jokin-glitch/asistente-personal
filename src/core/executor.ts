import { db, notifyDataChanged, nowIso } from './db';
import type { Accion } from './types';
import { moduloPara } from '@/modules/registry';

export interface EntradaHistorial {
  id: number;
  input: string | null;
  action_type: string;
  summary: string;
  ref_table: string | null;
  ref_id: string | null;
  undone: number;
  created_at: string;
}

/** Ejecuta una acción ya confirmada y la apunta en el historial. */
export async function ejecutarAccion(a: Accion, input: string): Promise<EntradaHistorial> {
  const modulo = moduloPara(a.tipo);
  if (!modulo) throw new Error(`No hay ningún módulo para "${a.tipo}" todavía.`);
  const res = await modulo.ejecutar(a);
  const r = db.runSync(
    'INSERT INTO history (input, action_type, summary, ref_table, ref_id, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    input,
    a.tipo,
    res.resumen,
    res.ref?.table ?? null,
    res.ref?.id ?? null,
    nowIso(),
  );
  notifyDataChanged();
  return db.getFirstSync<EntradaHistorial>('SELECT * FROM history WHERE id = ?', r.lastInsertRowId)!;
}

export function puedeDeshacer(h: EntradaHistorial): boolean {
  return !h.undone && !!h.ref_table && !!h.ref_id && !!moduloPara(h.action_type as Accion['tipo'])?.deshacer;
}

export async function deshacer(h: EntradaHistorial) {
  const modulo = moduloPara(h.action_type as Accion['tipo']);
  if (!modulo?.deshacer || !h.ref_table || !h.ref_id) throw new Error('Esta acción no se puede deshacer.');
  await modulo.deshacer({ table: h.ref_table, id: h.ref_id });
  db.runSync('UPDATE history SET undone = 1 WHERE id = ?', h.id);
  notifyDataChanged();
}

export function historialReciente(limit = 10): EntradaHistorial[] {
  return db.getAllSync<EntradaHistorial>('SELECT * FROM history ORDER BY id DESC LIMIT ?', limit);
}

// Bandeja: frases que no se pudieron procesar (sin conexión, error de la API...).
export interface EntradaBandeja {
  id: number;
  text: string;
  created_at: string;
}

export function guardarEnBandeja(text: string) {
  db.runSync('INSERT INTO inbox (text, created_at) VALUES (?, ?)', text, nowIso());
  notifyDataChanged();
}

export function listarBandeja(): EntradaBandeja[] {
  return db.getAllSync<EntradaBandeja>('SELECT * FROM inbox ORDER BY id');
}

export function quitarDeBandeja(id: number) {
  db.runSync('DELETE FROM inbox WHERE id = ?', id);
  notifyDataChanged();
}
