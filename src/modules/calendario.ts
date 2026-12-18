import * as Calendar from 'expo-calendar';

import { formatHuman, hasTime, parseLocalIso } from '@/core/dates';
import { getCalendarId, setCalendarId } from '@/core/settings';
import type { Modulo } from '@/core/types';

// Usamos el calendario del teléfono, que ya sincroniza con tu cuenta de Google Calendar.

export interface EventoHoy {
  id: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
}

async function asegurarPermiso() {
  const p = await Calendar.getCalendarPermissions();
  if (p.granted) return;
  const r = await Calendar.requestCalendarPermissions();
  if (!r.granted) throw new Error('Sin permiso de calendario. Actívalo en los ajustes del teléfono.');
}

export async function calendariosEditables() {
  await asegurarPermiso();
  const cals = await Calendar.getCalendars(Calendar.EntityTypes.EVENT);
  return cals.filter((c) => c.allowsModifications);
}

/** Calendario elegido en Ajustes, o el principal de la cuenta Google si no hay ninguno. */
async function calendarioDestino() {
  const cals = await calendariosEditables();
  if (!cals.length) throw new Error('No hay ningún calendario editable en el teléfono.');
  const guardado = await getCalendarId();
  const elegido =
    cals.find((c) => c.id === guardado) ??
    cals.find((c) => c.isPrimary && c.source?.type === 'com.google') ??
    cals.find((c) => c.source?.type === 'com.google') ??
    cals.find((c) => c.isPrimary) ??
    cals[0];
  if (elegido.id !== guardado) await setCalendarId(elegido.id);
  return elegido;
}

export async function eventosEntre(desde: Date, hasta: Date): Promise<EventoHoy[]> {
  const p = await Calendar.getCalendarPermissions();
  if (!p.granted) return [];
  const cals = await Calendar.getCalendars(Calendar.EntityTypes.EVENT);
  const visibles = cals.filter((c) => c.isVisible !== false);
  if (!visibles.length) return [];
  const evs = await Calendar.listEvents(visibles, desde, hasta);
  return evs
    .map((e) => ({
      id: e.id,
      title: e.title,
      start: new Date(e.startDate as string | Date),
      end: new Date(e.endDate as string | Date),
      allDay: !!e.allDay,
    }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

export const moduloCalendario: Modulo = {
  tipos: ['evento'],
  nombre: 'Calendario (Google Calendar)',
  instrucciones:
    'citas, reuniones, quedadas, viajes: algo que ocurre en un momento y ocupa tiempo. ' +
    'Si no dicen la duración, 1 hora. Si no dicen hora, evento de día completo (fecha sin hora).',
  async ejecutar(a) {
    const inicio = parseLocalIso(a.fecha);
    if (!inicio) throw new Error('Falta la fecha del evento.');
    const diaCompleto = !hasTime(a.fecha);
    let fin = parseLocalIso(a.fecha_fin);
    if (!fin || fin <= inicio) {
      fin = new Date(inicio);
      if (diaCompleto) fin.setDate(fin.getDate() + 1);
      else fin.setHours(fin.getHours() + 1);
    }
    const cal = await calendarioDestino();
    const ev = await cal.createEvent({
      title: a.titulo,
      notes: a.detalle ?? undefined,
      startDate: inicio,
      endDate: fin,
      allDay: diaCompleto,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      alarms: diaCompleto ? [] : [{ relativeOffset: -30 }],
    });
    return {
      resumen: `Evento "${a.titulo}" ${formatHuman(a.fecha)} en ${cal.title}`,
      ref: { table: 'calendar', id: ev.id },
    };
  },
  async deshacer(ref) {
    const ev = await Calendar.ExpoCalendarEvent.get(ref.id);
    await ev.delete();
  },
};
