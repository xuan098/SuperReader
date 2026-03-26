import { ThemeMode, ReaderSettings } from '../types';

export const themes: Record<ThemeMode, { background: string; text: string; accent: string }> = {
  light: {
    background: '#FFFFFF',
    text: '#000000',
    accent: '#2196F3',
  },
  dark: {
    background: '#1A1A1A',
    text: '#E0E0E0',
    accent: '#64B5F6',
  },
  sepia: {
    background: '#F4ECD8',
    text: '#5B4636',
    accent: '#8B6F47',
  },
};

export const getTheme = (mode: ThemeMode) => themes[mode];