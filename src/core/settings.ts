import * as SecureStore from 'expo-secure-store';

// Los secretos se guardan en el almacén seguro de Android (Keystore), nunca en el código.
const KEY_API = 'anthropic_api_key';
const KEY_MODEL = 'claude_model';
const KEY_CALENDAR = 'calendar_id';

export const DEFAULT_MODEL = 'claude-opus-5-5';
export const MODEL_OPTIONS = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 (recomendado)' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (más barato)' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (el más barato y rápido)' },
];

export async function getApiKey(): Promise<string | null> {
  return SecureStore.getItemAsync(KEY_API);
}
export async function setApiKey(value: string): Promise<void> {
  const v = value.trim();
  if (v) await SecureStore.setItemAsync(KEY_API, v);
  else await SecureStore.deleteItemAsync(KEY_API);
}

export async function getModel(): Promise<string> {
  return (await SecureStore.getItemAsync(KEY_MODEL)) ?? DEFAULT_MODEL;
}
export async function setModel(id: string): Promise<void> {
  await SecureStore.setItemAsync(KEY_MODEL, id);
}

export async function getCalendarId(): Promise<string | null> {
  return SecureStore.getItemAsync(KEY_CALENDAR);
}
export async function setCalendarId(id: string): Promise<void> {
  await SecureStore.setItemAsync(KEY_CALENDAR, id);
}
