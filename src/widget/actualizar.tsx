import { Platform } from 'react-native';
import { requestWidgetUpdate } from 'react-native-android-widget';

import { VozWidget } from './VozWidget';
import { migrate } from '@/core/db';
import { startOfDay, toLocalIso } from '@/core/dates';
import { listarParaHoy } from '@/modules/tareas';

export function contarPendientesHoy(): number {
  try {
    migrate();
    return listarParaHoy(toLocalIso(startOfDay(new Date())).slice(0, 10)).length;
  } catch {
    return 0;
  }
}

export function actualizarWidget() {
  if (Platform.OS !== 'android') return;
  requestWidgetUpdate({
    widgetName: 'Voz',
    renderWidget: () => <VozWidget pendientesHoy={contarPendientesHoy()} />,
  }).catch(() => {});
}
