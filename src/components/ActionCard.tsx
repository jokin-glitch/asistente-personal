import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { StyleSheet, Text, View } from 'react-native';

import { Body, Button, Card } from './ui';
import { useColors } from '@/constants/theme';
import { formatHuman } from '@/core/dates';
import type { Accion } from '@/core/types';

type IconName = keyof typeof MaterialIcons.glyphMap;

export const ICONOS: Record<string, IconName> = {
  tarea: 'check-box-outline-blank',
  recado: 'shopping-cart',
  recordatorio: 'notifications-none',
  alarma: 'alarm',
  evento: 'event',
  entreno: 'directions-run',
  nota: 'sticky-note-2',
  otro: 'push-pin',
};

export function Icono({ tipo, size = 20, color }: { tipo: string; size?: number; color: string }) {
  return <MaterialIcons name={ICONOS[tipo] ?? 'circle'} size={size} color={color} />;
}

const NOMBRES: Record<string, string> = {
  tarea: 'Tarea',
  recado: 'Recado',
  recordatorio: 'Recordatorio',
  alarma: 'Alarma',
  evento: 'Evento',
  entreno: 'Entreno',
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
        <View style={[styles.icon, { backgroundColor: c.background }]}>
          <Icono tipo={accion.tipo} size={22} color={c.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.kind, { color: c.textSecondary }]}>
            {NOMBRES[accion.tipo] ?? accion.tipo}
            {accion.fecha ? ` · ${formatHuman(accion.fecha)}` : ''}
            {accion.prioridad === 'alta' ? ' · urgente' : ''}
            {accion.tipo === 'evento' && accion.ambito ? ` · ${accion.ambito}` : ''}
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
  icon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  kind: { fontSize: 13, fontWeight: '600' },
  title: { fontSize: 18, fontWeight: '700', marginVertical: 2 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 12 },
});
