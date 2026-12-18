import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import MaterialIcons from '@expo/vector-icons/MaterialIcons';

import { ActionCard, Icono } from '@/components/ActionCard';
import { Body, Button, Card, SectionTitle, Title } from '@/components/ui';
import { VoiceButton, type VoiceButtonHandle } from '@/components/VoiceButton';
import { useColors } from '@/constants/theme';
import { interpretar, MissingApiKeyError } from '@/core/ai';
import { addDays, describeNow, formatHuman, startOfDay, toLocalIso } from '@/core/dates';
import {
  deshacer,
  ejecutarAccion,
  guardarEnBandeja,
  historialReciente,
  listarBandeja,
  puedeDeshacer,
  quitarDeBandeja,
} from '@/core/executor';
import type { Accion } from '@/core/types';
import { useData } from '@/core/useData';
import { eventosEntre, type EventoHoy } from '@/modules/calendario';
import { entrenosEntre } from '@/modules/entrenos';
import { listarEntre } from '@/modules/recordatorios';
import { listarParaHoy, marcarHecha } from '@/modules/tareas';

interface Propuesta {
  key: string;
  accion: Accion;
  input: string;
}

export default function Inicio() {
  const c = useColors();
  const params = useLocalSearchParams<{ voz?: string }>();
  const voz = useRef<VoiceButtonHandle>(null);
  const [texto, setTexto] = useState('');
  const [pensando, setPensando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [propuestas, setPropuestas] = useState<Propuesta[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const [eventos, setEventos] = useState<EventoHoy[]>([]);

  const hoy = toLocalIso(startOfDay(new Date())).slice(0, 10);
  const manana = toLocalIso(addDays(startOfDay(new Date()), 1));
  const [tareasHoy] = useData(() => listarParaHoy(hoy));
  const [avisosHoy] = useData(() => listarEntre(toLocalIso(new Date()), manana));
  const [entrenosHoy] = useData(() => entrenosEntre(hoy, manana));
  const [historial] = useData(() => historialReciente(5));
  const [bandeja] = useData(listarBandeja);

  // Abierto desde el widget: empezar a escuchar directamente.
  useEffect(() => {
    if (params.voz) {
      const t = setTimeout(() => voz.current?.start(), 400);
      router.setParams({ voz: undefined });
      return () => clearTimeout(t);
    }
  }, [params.voz]);

  useFocusEffect(
    useCallback(() => {
      const d = startOfDay(new Date());
      eventosEntre(d, addDays(d, 1)).then(setEventos).catch(() => setEventos([]));
    }, [historial]),
  );

  async function procesar(frase: string, desdeBandeja?: number) {
    const f = frase.trim();
    if (!f) return;
    setPensando(true);
    setMensaje('');
    try {
      const r = await interpretar(f);
      if (desdeBandeja) quitarDeBandeja(desdeBandeja);
      setPropuestas((p) => [
        ...p,
        ...r.acciones.map((accion, i) => ({ key: `${Date.now()}-${i}`, accion, input: f })),
      ]);
      setMensaje(r.respuesta || (r.acciones.length ? '' : 'No he encontrado nada que guardar en esa frase.'));
      setTexto('');
    } catch (e) {
      if (e instanceof MissingApiKeyError) {
        setMensaje(e.message);
      } else {
        if (!desdeBandeja) guardarEnBandeja(f);
        setTexto('');
        setMensaje('No he podido conectar con la IA. Lo he guardado en la bandeja para reintentarlo.');
      }
    } finally {
      setPensando(false);
    }
  }

  async function confirmar(p: Propuesta) {
    setOcupado(true);
    try {
      const h = await ejecutarAccion(p.accion, p.input);
      setPropuestas((ps) => ps.filter((x) => x.key !== p.key));
      setMensaje(`Hecho: ${h.summary}`);
    } catch (e) {
      setMensaje(`No se pudo: ${(e as Error).message}`);
    } finally {
      setOcupado(false);
    }
  }

  async function confirmarTodo() {
    for (const p of propuestas) await confirmar(p);
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.background }} edges={['top']}>
      <KeyboardAvoidingView behavior="height" style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Title>Hola, Jokin</Title>
          <Body muted>{describeNow().split(' (')[0]}</Body>

          <VoiceButton ref={voz} onText={(t) => procesar(t)} onError={setMensaje} disabled={pensando} />

          <View style={styles.inputRow}>
            <TextInput
              value={texto}
              onChangeText={setTexto}
              placeholder="O escríbelo aquí…"
              placeholderTextColor={c.textSecondary}
              style={[styles.input, { color: c.text, borderColor: c.border, backgroundColor: c.card }]}
              onSubmitEditing={() => procesar(texto)}
              returnKeyType="send"
            />
            <Button label="Enviar" onPress={() => procesar(texto)} disabled={pensando || !texto.trim()} />
          </View>

          {pensando ? (
            <View style={styles.thinking}>
              <ActivityIndicator color={c.primary} />
              <Body muted> Pensando…</Body>
            </View>
          ) : null}
          {mensaje ? (
            <Card>
              <Body>{mensaje}</Body>
              {mensaje.includes('Ajustes') ? (
                <Button label="Ir a Ajustes" kind="secondary" onPress={() => router.navigate('/ajustes')} style={{ marginTop: 10 }} />
              ) : null}
            </Card>
          ) : null}

          {propuestas.length ? (
            <>
              <SectionTitle>Por confirmar</SectionTitle>
              {propuestas.map((p) => (
                <ActionCard
                  key={p.key}
                  accion={p.accion}
                  busy={ocupado}
                  onConfirm={() => confirmar(p)}
                  onDiscard={() => setPropuestas((ps) => ps.filter((x) => x.key !== p.key))}
                />
              ))}
              {propuestas.length > 1 ? <Button label="Confirmar todo" onPress={confirmarTodo} disabled={ocupado} /> : null}
            </>
          ) : null}

          {bandeja.length ? (
            <>
              <SectionTitle>Bandeja (sin procesar)</SectionTitle>
              {bandeja.map((b) => (
                <Card key={b.id}>
                  <Body>{b.text}</Body>
                  <View style={styles.rowButtons}>
                    <Button label="Borrar" kind="secondary" onPress={() => quitarDeBandeja(b.id)} style={{ flex: 1 }} />
                    <Button label="Reintentar" onPress={() => procesar(b.text, b.id)} disabled={pensando} style={{ flex: 1 }} />
                  </View>
                </Card>
              ))}
            </>
          ) : null}

          <SectionTitle>Hoy</SectionTitle>
          {!eventos.length && !avisosHoy.length && !tareasHoy.length && !entrenosHoy.length ? <Body muted>Nada pendiente para hoy.</Body> : null}
          {eventos.map((e) => (
            <Linea
              key={e.id}
              icono="event"
              texto={e.title}
              detalle={e.allDay ? 'todo el día' : `${e.start.getHours()}:${String(e.start.getMinutes()).padStart(2, '0')}`}
            />
          ))}
          {entrenosHoy.map((w) => (
            <Linea
              key={`w${w.id}`}
              icono={w.kind === 'fuerza' ? 'fitness-center' : 'directions-run'}
              texto={w.done ? `${w.title} (hecho)` : w.title}
              detalle={formatHuman(w.start)}
            />
          ))}
          {avisosHoy.map((r) => (
            <Linea key={`r${r.id}`} icono="notifications-none" texto={r.title} detalle={formatHuman(r.at)} />
          ))}
          {tareasHoy.map((t) => (
            <Linea
              key={`t${t.id}`}
              icono={t.kind === 'recado' ? 'shopping-cart' : 'check-box-outline-blank'}
              texto={t.title}
              detalle={t.due && t.due.slice(0, 10) < hoy ? `atrasada (${formatHuman(t.due)})` : formatHuman(t.due)}
              onPress={() => marcarHecha(t.id, true)}
            />
          ))}

          {historial.length ? (
            <>
              <SectionTitle>Últimas acciones</SectionTitle>
              {historial.map((h) => (
                <View key={h.id} style={styles.histRow}>
                  <Icono tipo={h.action_type} color={h.undone ? c.textSecondary : c.success} />
                  <Body muted={!!h.undone} style={{ flex: 1, textDecorationLine: h.undone ? 'line-through' : 'none' }}>
                    {h.summary}
                  </Body>
                  {puedeDeshacer(h) ? (
                    <Pressable onPress={() => deshacer(h).catch((e) => setMensaje((e as Error).message))}>
                      <Text style={{ color: c.primary, fontWeight: '600' }}>Deshacer</Text>
                    </Pressable>
                  ) : null}
                </View>
              ))}
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Linea({
  icono,
  texto,
  detalle,
  onPress,
}: {
  icono: keyof typeof MaterialIcons.glyphMap;
  texto: string;
  detalle?: string;
  onPress?: () => void;
}) {
  const c = useColors();
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={[styles.linea, { borderColor: c.border }]}>
      <MaterialIcons name={icono} size={20} color={c.primary} />
      <Text style={{ flex: 1, color: c.text, fontSize: 16 }}>{texto}</Text>
      {detalle ? <Text style={{ color: c.textSecondary }}>{detalle}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 60 },
  inputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  thinking: { flexDirection: 'row', alignItems: 'center', marginVertical: 12 },
  rowButtons: { flexDirection: 'row', gap: 10, marginTop: 10 },
  linea: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  histRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
});
