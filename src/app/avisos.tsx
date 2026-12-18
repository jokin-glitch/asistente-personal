import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Body, SectionTitle, Title } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { formatHuman } from '@/core/dates';
import { useData } from '@/core/useData';
import { borrarNota, listarNotas } from '@/modules/notas';
import { borrarRecordatorio, listarProximos } from '@/modules/recordatorios';

export default function Avisos() {
  const c = useColors();
  const [avisos] = useData(listarProximos);
  const [notas] = useData(listarNotas);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }}>
        <Title>Avisos y notas</Title>

        <SectionTitle>Próximos recordatorios</SectionTitle>
        {!avisos.length ? <Body muted>No hay recordatorios programados.</Body> : null}
        {avisos.map((r) => (
          <Fila key={r.id} icono="notifications-none" titulo={r.title} detalle={formatHuman(r.at)} onDelete={() => borrarRecordatorio(r.id)} />
        ))}

        <SectionTitle>Memoria</SectionTitle>
        {!notas.length ? <Body muted>Di "apunta que…" para guardar algo aquí.</Body> : null}
        {notas.map((n) => (
          <Fila
            key={n.id}
            icono={n.category === 'pendiente' ? 'push-pin' : 'sticky-note-2'}
            titulo={n.title}
            detalle={n.body ?? undefined}
            onDelete={() => borrarNota(n.id)}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );

  function Fila({ icono, titulo, detalle, onDelete }: { icono: keyof typeof MaterialIcons.glyphMap; titulo: string; detalle?: string; onDelete: () => void }) {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 0.5, borderColor: c.border }}>
        <MaterialIcons name={icono} size={20} color={c.primary} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.text, fontSize: 16 }}>{titulo}</Text>
          {detalle ? <Text style={{ color: c.textSecondary, fontSize: 13 }}>{detalle}</Text> : null}
        </View>
        <Pressable onPress={onDelete} hitSlop={10}>
          <MaterialIcons name="close" size={20} color={c.textSecondary} />
        </Pressable>
      </View>
    );
  }
}
