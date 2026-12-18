import type { WidgetTaskHandlerProps } from 'react-native-android-widget';

import { contarPendientesHoy } from './actualizar';
import { VozWidget } from './VozWidget';

export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
    case 'WIDGET_RESIZED':
      props.renderWidget(<VozWidget pendientesHoy={contarPendientesHoy()} />);
      break;
    default:
      break;
  }
}
