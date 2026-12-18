import * as Linking from 'expo-linking';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Body, Button, Card, SectionTitle, Title } from '@/components/ui';
import { useColors } from '@/constants/theme';
import { interpretar } from '@/core/ai';
import { getApiKey, getCalendarId, getModel, MODEL_OPTIONS, setApiKey, setCalendarId, setModel } from '@/core/settings';
import type { Ambito } from '@/core/types';
import { calendariosEditables, rolesCalendarios, setRolCalendario } from '@/modules/calendario';

export default function Ajustes() {
  const c = useColors();
  const [clave, setClave] = useState('');
  const [tieneClave, setTieneClave] = useState(false);
  const [modelo, setModeloState] = useState('');
  const [calendarios, setCalendarios] = useState<{ id: string; title: string; cuenta?: string }[]>([]);
  const [calId, setCalId] = useState<string | null>(null);
  const [roles, setRoles] = useState<Record<string, Ambito>>(rolesCalendarios);
  const [estado, setEstado] = useState('');

  useEffect(() => {
    getApiKey().then((k) => setTieneClave(!!k));
    getModel().then(setModeloState);
    getCalendarId().then(setCalId);
  }, []);

  async function guardarClave() {
    await setApiKey(clave);
    setTieneClave(!!clave.trim());
    setClave('');
    setEstado(clave.trim() ? 'Clave guardada en el almacén seguro del teléfono.' : 'Clave borrada.');
  }

  async function probar() {
    setEstado('Probando…');
    try {
      const r = await interpretar('recuérdame mañana a las 9 llamar a mamá');
      setEstado(`Funciona ✅  La IA ha entendido: ${r.acciones.map((a) => `${a.tipo} "${a.titulo}" ${a.fecha ?? ''}`).join(', ')}`);
    } catch (e) {
      setEstado(`Error: ${(e as Error).message}`);
    }
  }

  async function cargarCalendarios() {
    try {
      const cals = await calendariosEditables();
      setCalendarios(cals.map((x) => ({ id: x.id, title: x.title, cuenta: x.source?.name })));
    } catch (e) {
      setEstado((e as Error).message);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Title>Ajustes</Title>

        <SectionTitle>Clave de la API de Claude</SectionTitle>
        <Body muted>
          {tieneClave ? 'Hay una clave guardada. Escribe otra para cambiarla.' : 'Crea una clave en console.anthropic.com y pégala aquí.'}
        </Body>
        <TextInput
          value={clave}
          onChangeText={setClave}
          placeholder="sk-ant-…"
          placeholderTextColor={c.textSecondary}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          style={{ borderWidth: 1, borderColor: c.border, backgroundColor: c.card, color: c.text, borderRadius: 10, padding: 12, marginTop: 10, fontSize: 16 }}
        />
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
          <Button label="Guardar" onPress={guardarClave} disabled={!clave.trim()} style={{ flex: 1 }} />
          <Button label="Probar" kind="secondary" onPress={probar} disabled={!tieneClave} style={{ flex: 1 }} />
        </View>
        <Button
          label="Abrir console.anthropic.com"
          kind="secondary"
          onPress={() => Linking.openURL('https://console.anthropic.com/settings/keys')}
          style={{ marginTop: 10 }}
        />
        {estado ? (
          <Card style={{ marginTop: 12 }}>
            <Body>{estado}</Body>
          </Card>
        ) : null}

        <SectionTitle>Modelo</SectionTitle>
        {MODEL_OPTIONS.map((m) => (
          <Opcion
            key={m.id}
            label={m.label}
            activo={modelo === m.id}
            onPress={async () => {
              await setModel(m.id);
              setModeloState(m.id);
            }}
          />
        ))}

        <SectionTitle>Calendarios: trabajo o personal</SectionTitle>
        <Body muted>Marca cada calendario como trabajo o personal para la Agenda. El círculo indica dónde se crean los eventos personales.</Body>
        {!calendarios.length ? (
          <Button label="Ver mis calendarios" kind="secondary" onPress={cargarCalendarios} style={{ marginTop: 10 }} />
        ) : (
          calendarios.map((k) => (
            <View key={k.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Opcion
                  label={`${k.title}${k.cuenta && k.cuenta !== k.title ? ` (${k.cuenta})` : ''}`}
                  activo={calId === k.id}
                  onPress={async () => {
                    await setCalendarId(k.id);
                    setCalId(k.id);
                  }}
                />
              </View>
              {(['trabajo', 'personal'] as const).map((r) => {
                const activo = (roles[k.id] ?? 'personal') === r;
                return (
                  <Pressable
                    key={r}
                    onPress={() => {
                      setRolCalendario(k.id, r);
                      setRoles(rolesCalendarios());
                    }}
                    style={{
                      borderWidth: 1,
                      borderRadius: 16,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderColor: activo ? (r === 'trabajo' ? c.primary : '#0B7A5F') : c.border,
                      backgroundColor: activo ? (r === 'trabajo' ? c.primary : '#0B7A5F') : 'transparent',
                    }}>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: activo ? '#FFFFFF' : c.text }}>
                      {r === 'trabajo' ? 'Trabajo' : 'Personal'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))
        )}

        <SectionTitle>Privacidad</SectionTitle>
        <Body muted>
          Tus datos se guardan solo en este teléfono. La voz se transcribe en el móvil; a Claude solo se envía el texto de cada frase.
        </Body>
      </ScrollView>
    </SafeAreaView>
  );

  function Opcion({ label, activo, onPress }: { label: string; activo: boolean; onPress: () => void }) {
    return (
      <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
        <Text style={{ fontSize: 18, color: activo ? c.primary : c.textSecondary }}>{activo ? '◉' : '○'}</Text>
        <Text style={{ color: c.text, fontSize: 16, flexShrink: 1 }}>{label}</Text>
      </Pressable>
    );
  }
}
