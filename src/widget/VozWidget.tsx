'use no memo';
import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';

const MIC =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#1E6FE8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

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
        <SvgWidget svg={MIC} style={{ height: 30, width: 30 }} />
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
