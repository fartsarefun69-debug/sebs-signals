/**
 * Sebs Signals design tokens.
 * This is a dark-only app — both palettes use the dark values so
 * useColors() always returns the dark theme regardless of OS setting.
 */

const dark = {
  text: '#F7F7F7',
  tint: '#E82126',
  background: '#0D0D0D',
  foreground: '#F7F7F7',
  card: '#141414',
  cardForeground: '#F7F7F7',
  primary: '#E82126',
  primaryForeground: '#FFFFFF',
  secondary: '#1A1A1A',
  secondaryForeground: '#F7F7F7',
  muted: '#242424',
  mutedForeground: '#707070',
  accent: '#1F1F1F',
  accentForeground: '#F7F7F7',
  destructive: '#E82126',
  destructiveForeground: '#FFFFFF',
  success: '#27A655',
  successForeground: '#FFFFFF',
  warning: '#F59E0B',
  border: '#242424',
  input: '#1F1F1F',
};

const colors = {
  // Both schemes use the dark palette — dark-only app
  light: dark,
  dark,
  radius: 4,
};

export default colors;
