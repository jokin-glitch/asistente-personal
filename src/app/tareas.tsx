import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Body, Button, SectionTitle, Title } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { formatHuman, startOfDay, toLocalIso } from '@/core/dates';
import type { Prioridad } from '@/core/types';
import { useData } from '@/core/useData';
import { borrarTarea, crearTarea, listarHechasRecientes, listarPendientes, marcarHecha, type Tarea } from '@/modules/tareas';

const PRIOS: Prioridad[] = ['alta', 'media', 'baja'];

export default function Tareas() {
  const c = useColors();
  const [pendientes] = useData(listarPendientes);
  const [hechas] = useData(listarHechasRecientes);
  const [nueva, setNueva] = useState('');
  const [prio, setPrio] = useState<Prioridad>('media');
  const [filtro, setFiltro] = useState<'todo' | 'tarea' | 'recado'>('todo');

  const lista = pendientes.filter((t) => filtro === 'todo' || t.kind === filtro);

  function anadir() {
    if (!nueva.trim()) return;
    crearTarea({ title: nueva.trim(), priority: prio, kind: filtro === 'recado' ? 'recado' : 'tarea' });
    setNueva('');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Title>Tareas y recados</Title>

        <View style={styles.chips}>
          {(['todo', 'tarea', 'recado'] as const).map((f) => (
            <Chip key={f} label={f === 'todo' ? 'Todo' : f === 'tarea' ? 'Tareas' : 'Recados'} active={filtro === f} onPress={() => setFiltro(f)} />
          ))}
        </View>

        <View style={styles.addRow}>
          <TextInput
            value={nueva}
            onChangeText={setNueva}
            placeholder="Nueva tarea…"
            placeholderTextColor={c.textSecondary}
            onSubmitEditing={anadir}
            style={[styles.input, { color: c.text, borderColor: c.border, backgroundColor: c.card }]}
          />
          <Button label="Añadir" onPress={anadir} disabled={!nueva.trim()} />
        </View>
        <View style={styles.chips}>
          {PRIOS.map((p) => (
            <Chip key={p} label={p} active={prio === p} onPress={() => setPrio(p)} />
          ))}
        </View>

        <SectionTitle>Pendientes ({lista.length})</SectionTitle>
        {!lista.length ? <Body muted>Nada pendiente.</Body> : null}
        {lista.map((t) => (
          <Fila key={t.id} t={t} />
        ))}

        {hechas.length ? <SectionTitle>Hechas recientemente</SectionTitle> : null}
        {hechas.map((t) => (
          <Fila key={t.id} t={t} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function Fila({ t }: { t: Tarea }) {
  const c = useColors();
  const hoy = toLocalIso(startOfDay(new Date())).slice(0, 10);
  const atrasada = !t.done && t.due && t.due.slice(0, 10) < hoy;
  const color = t.priority === 'alta' ? c.high : t.priority === 'media' ? c.medium : c.low;
  return (
    <View style={[styles.row, { borderColor: c.border }]}>
      <Pressable onPress={() => marcarHecha(t.id, !t.done)} hitSlop={10}>
        <MaterialIcons name={t.done ? 'check-box' : 'check-box-outline-blank'} size={24} color={t.done ? c.success : c.textSecondary} />
      </Pressable>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.done ? c.textSecondary : c.text, fontSize: 16, textDecorationLine: t.done ? 'line-through' : 'none' }}>
          {t.title}
        </Text>
        {t.due || t.notes || t.kind === 'recado' ? (
          <Text style={{ color: atrasada ? c.danger : c.textSecondary, fontSize: 13 }}>
            {[t.kind === 'recado' ? 'Recado' : null, t.due ? formatHuman(t.due) : null, t.notes].filter(Boolean).join(' · ')}
          </Text>
        ) : null}
      </View>
      <Pressable onPress={() => borrarTarea(t.id)} hitSlop={10}>
        <MaterialIcons name="close" size={20} color={c.textSecondary} />
      </Pressable>
    </View>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, { borderColor: active ? c.primary : c.border, backgroundColor: active ? c.primary : 'transparent' }]}>
      <Text style={{ color: active ? c.primaryText : c.text, fontWeight: '600', textTransform: 'capitalize' }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: 8, marginTop: 12 },
  chip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6 },
  addRow: { flexDirection: 'row', gap: 8, marginTop: 12, alignItems: 'center' },
  input: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
