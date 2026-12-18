import { StyleSheet, Text, View } from 'react-native';

import { Body, Button, Card } from './ui';
import { useColors } from '@/constants/theme';
import { formatHuman } from '@/core/dates';
import type { Accion } from '@/core/types';

export const ICONOS: Record<string, string> = {
  tarea: '✅',
  recado: '🛒',
  recordatorio: '🔔',
  alarma: '⏰',
  evento: '📅',
  nota: '📝',
  otro: '📌',
};

const NOMBRES: Record<string, string> = {
  tarea: 'Tarea',
  recado: 'Recado',
  recordatorio: 'Recordatorio',
  alarma: 'Alarma',
  evento: 'Evento',
  nota: 'Nota',
  otro: 'Para más adelante',
};

export function ActionCard({
  accion,
  onConfirm,
  onDiscard,
  busy,
}: {
  accion: Accion;
  onConfirm: () => void;
  onDiscard: () => void;
  busy?: boolean;
}) {
  const c = useColors();
  return (
    <Card>
      <View style={styles.row}>
        <Text style={styles.icon}>{ICONOS[accion.tipo] ?? '•'}</Text>
        <View style={{ flex: 1 }}>
          <Text style={[styles.kind, { color: c.textSecondary }]}>
            {NOMBRES[accion.tipo] ?? accion.tipo}
            {accion.fecha ? ` · ${formatHuman(accion.fecha)}` : ''}
            {accion.prioridad === 'alta' ? ' · urgente' : ''}
          </Text>
          <Text style={[styles.title, { color: c.text }]}>{accion.titulo}</Text>
          {accion.resumen ? <Body muted>{accion.resumen}</Body> : null}
        </View>
      </View>
      <View style={styles.buttons}>
        <Button label="Descartar" kind="secondary" onPress={onDiscard} disabled={busy} style={{ flex: 1 }} />
        <Button label="Confirmar" onPress={onConfirm} disabled={busy} style={{ flex: 1 }} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12 },
  icon: { fontSize: 28 },
  kind: { fontSize: 13, fontWeight: '600' },
  title: { fontSize: 18, fontWeight: '700', marginVertical: 2 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 12 },
});
