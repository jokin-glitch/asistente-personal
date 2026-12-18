import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useColors } from '@/constants/theme';

export interface VoiceButtonHandle {
  start: () => void;
}

interface Props {
  /** Texto final reconocido. */
  onText: (text: string) => void;
  onError?: (msg: string) => void;
  disabled?: boolean;
}

/** Botón grande de voz: transcribe en el propio teléfono, en español. */
export const VoiceButton = forwardRef<VoiceButtonHandle, Props>(function VoiceButton({ onText, onError, disabled }, ref) {
  const c = useColors();
  const [escuchando, setEscuchando] = useState(false);
  const [parcial, setParcial] = useState('');
  const finalRef = useRef('');

  useSpeechRecognitionEvent('start', () => {
    finalRef.current = '';
    setParcial('');
    setEscuchando(true);
  });
  useSpeechRecognitionEvent('result', (e) => {
    const t = e.results[0]?.transcript ?? '';
    setParcial(t);
    if (e.isFinal) finalRef.current = t;
  });
  useSpeechRecognitionEvent('end', () => {
    setEscuchando(false);
    const t = (finalRef.current || '').trim();
    setParcial('');
    if (t) onText(t);
  });
  useSpeechRecognitionEvent('error', (e) => {
    setEscuchando(false);
    if (e.error === 'no-speech' || e.error === 'aborted') return;
    onError?.(`No he podido escucharte (${e.error}).`);
  });

  async function start() {
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) {
      onError?.('Necesito permiso de micrófono para escucharte.');
      return;
    }
    ExpoSpeechRecognitionModule.start({
      lang: 'es-ES',
      interimResults: true,
      continuous: false,
      addsPunctuation: true,
    });
  }

  function toggle() {
    if (escuchando) ExpoSpeechRecognitionModule.stop();
    else start();
  }

  useImperativeHandle(ref, () => ({ start }));

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={escuchando ? 'Dejar de escuchar' : 'Hablar'}
        onPress={toggle}
        disabled={disabled}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: escuchando ? c.danger : c.primary,
            opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
            transform: [{ scale: escuchando ? 1.06 : 1 }],
          },
        ]}>
        <MaterialIcons name={escuchando ? 'stop' : 'mic-none'} size={64} color="#fff" />
      </Pressable>
      <Text style={[styles.hint, { color: c.textSecondary }]}>
        {escuchando ? parcial || 'Te escucho…' : 'Toca y habla'}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', marginVertical: 16 },
  button: {
    width: 150,
    height: 150,
    borderRadius: 75,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  hint: { marginTop: 12, fontSize: 16, textAlign: 'center', paddingHorizontal: 24, minHeight: 44 },
});
