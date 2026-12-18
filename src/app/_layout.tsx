import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';
import { migrate, onDataChanged } from '@/core/db';
import { prepararNotificaciones } from '@/modules/recordatorios';
import { actualizarWidget } from '@/widget/actualizar';

migrate();
SplashScreen.preventAutoHideAsync();

export default function Layout() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  useEffect(() => {
    prepararNotificaciones().catch(() => {});
    SplashScreen.hideAsync();
    actualizarWidget();
    return onDataChanged(actualizarWidget);
  }, []);

  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <NativeTabs backgroundColor={colors.background} labelStyle={{ selected: { color: colors.text } }}>
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Label>Inicio</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon md="mic" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="agenda">
          <NativeTabs.Trigger.Label>Agenda</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon md="calendar_month" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="tareas">
          <NativeTabs.Trigger.Label>Tareas</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon md="checklist" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="avisos">
          <NativeTabs.Trigger.Label>Avisos</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon md="notifications" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="ajustes">
          <NativeTabs.Trigger.Label>Ajustes</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon md="settings" />
        </NativeTabs.Trigger>
      </NativeTabs>
    </ThemeProvider>
  );
}
