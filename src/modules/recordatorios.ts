import * as IntentLauncher from 'expo-intent-launcher';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { formatHuman, parseLocalIso, toLocalIso } from '@/core/dates';
import { db, notifyDataChanged, nowIso } from '@/core/db';
import type { Modulo } from '@/core/types';

export const CANAL = 'recordatorios';

export interface Recordatorio {
  id: number;
  title: string;
  notes: string | null;
  at: string;
  notification_id: string | null;
  created_at: string;
}

export async function prepararNotificaciones() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: 'Recordatorios',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 300, 200, 300],
    });
  }
}

async function asegurarPermiso() {
  const { granted } = await Notifications.getPermissionsAsync();
  if (granted) return;
  const r = await Notifications.requestPermissionsAsync();
  if (!r.granted) throw new Error('Sin permiso de notificaciones. Actívalo en los ajustes del teléfono.');
}

export async function crearRecordatorio(title: string, at: Date, notes?: string | null): Promise<number> {
  await asegurarPermiso();
  if (at.getTime() <= Date.now()) throw new Error('La hora del recordatorio ya ha pasado.');
  const notificationId = await Notifications.scheduleNotificationAsync({
    content: { title, body: notes ?? 'Recordatorio', data: { tipo: 'recordatorio' } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: at,
      channelId: CANAL,
      delivery: 'alarmClock', // exacta, aunque el móvil esté en reposo
    },
  });
  const r = db.runSync(
    'INSERT INTO reminders (title, notes, at, notification_id, created_at) VALUES (?, ?, ?, ?, ?)',
    title,
    notes ?? null,
    toLocalIso(at),
    notificationId,
    nowIso(),
  );
  notifyDataChanged();
  return r.lastInsertRowId;
}

export async function borrarRecordatorio(id: number) {
  const row = db.getFirstSync<Recordatorio>('SELECT * FROM reminders WHERE id = ?', id);
  if (row?.notification_id) {
    await Notifications.cancelScheduledNotificationAsync(row.notification_id).catch(() => {});
  }
  db.runSync('DELETE FROM reminders WHERE id = ?', id);
  notifyDataChanged();
}

export function listarProximos(): Recordatorio[] {
  return db.getAllSync<Recordatorio>('SELECT * FROM reminders WHERE at >= ? ORDER BY at', toLocalIso(new Date()));
}

export function listarEntre(desde: string, hasta: string): Recordatorio[] {
  return db.getAllSync<Recordatorio>('SELECT * FROM reminders WHERE at >= ? AND at < ? ORDER BY at', desde, hasta);
}

/**
 * Alarma real del reloj de Android (suena aunque el móvil esté en silencio).
 * El intent SET_ALARM programa la próxima vez que llegue esa hora, así que sirve
 * para alarmas en las próximas 24 h. Más allá, usamos un recordatorio exacto.
 */
async function ponerAlarmaReloj(at: Date, mensaje: string) {
  await IntentLauncher.startActivityAsync('android.intent.action.SET_ALARM', {
    extra: {
      'android.intent.extra.alarm.HOUR': at.getHours(),
      'android.intent.extra.alarm.MINUTES': at.getMinutes(),
      'android.intent.extra.alarm.MESSAGE': mensaje,
      'android.intent.extra.alarm.SKIP_UI': true,
    },
  });
}

export const moduloRecordatorios: Modulo = {
  tipos: ['recordatorio', 'alarma'],
  nombre: 'Recordatorios y alarmas',
  instrucciones:
    '"recordatorio" = aviso en el móvil a una hora ("recuérdame..."); requiere fecha con hora. ' +
    '"alarma" = despertador que suena ("ponme una alarma", "despiértame"); requiere fecha con hora.',
  async ejecutar(a) {
    const at = parseLocalIso(a.fecha);
    if (!at) throw new Error('Falta la fecha y hora.');
    if (a.tipo === 'alarma') {
      const ms = at.getTime() - Date.now();
      if (Platform.OS === 'android' && ms > 0 && ms <= 24 * 3600 * 1000) {
        await ponerAlarmaReloj(at, a.titulo);
        return { resumen: `Alarma en el reloj ${formatHuman(a.fecha)}: ${a.titulo}` };
      }
      const id = await crearRecordatorio(`⏰ ${a.titulo}`, at, a.detalle);
      return {
        resumen: `Faltan más de 24 h: aviso exacto ${formatHuman(a.fecha)} (la alarma del reloj se pone hasta 24 h antes)`,
        ref: { table: 'reminders', id: String(id) },
      };
    }
    const id = await crearRecordatorio(a.titulo, at, a.detalle);
    return { resumen: `Recordatorio ${formatHuman(a.fecha)}: ${a.titulo}`, ref: { table: 'reminders', id: String(id) } };
  },
  async deshacer(ref) {
    await borrarRecordatorio(Number(ref.id));
  },
};
