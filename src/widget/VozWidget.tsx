'use no memo';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

// Widget de escritorio: un toque abre la app escuchando directamente.
export function VozWidget({ pendientesHoy }: { pendientesHoy: number }) {
  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: 'asistente://?voz=1' }}
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1E6FE8',
        borderRadius: 24,
        paddingHorizontal: 16,
      }}>
      <FlexWidget
        style={{
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: '#FFFFFF',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <TextWidget text="🎙️" style={{ fontSize: 28 }} />
      </FlexWidget>
      <FlexWidget style={{ marginLeft: 14, flexDirection: 'column' }}>
        <TextWidget text="Dime algo" style={{ fontSize: 20, color: '#FFFFFF', fontWeight: '700' }} />
        <TextWidget
          text={pendientesHoy ? `${pendientesHoy} pendiente${pendientesHoy === 1 ? '' : 's'} para hoy` : 'Nada pendiente hoy'}
          style={{ fontSize: 14, color: '#DCE8FF' }}
        />
      </FlexWidget>
    </FlexWidget>
  );
}
