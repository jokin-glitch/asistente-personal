import { useColorScheme } from 'react-native';

export const Colors = {
  light: {
    text: '#111418',
    textSecondary: '#5B636E',
    background: '#FFFFFF',
    card: '#F2F4F7',
    border: '#DDE1E6',
    primary: '#1E6FE8',
    primaryText: '#FFFFFF',
    danger: '#D93636',
    success: '#1F9D55',
    high: '#D93636',
    medium: '#E08A00',
    low: '#5B636E',
  },
  dark: {
    text: '#F3F5F7',
    textSecondary: '#A4ACB6',
    background: '#0E1013',
    card: '#1B1F24',
    border: '#2C323A',
    primary: '#4C8DF6',
    primaryText: '#FFFFFF',
    danger: '#F06262',
    success: '#3CC47C',
    high: '#F06262',
    medium: '#F2A93B',
    low: '#A4ACB6',
  },
} as const;

export type Palette = (typeof Colors)['light'] | (typeof Colors)['dark'];

export function useColors(): Palette {
  return Colors[useColorScheme() === 'dark' ? 'dark' : 'light'];
}
