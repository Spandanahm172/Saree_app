import { Text } from 'react-native';

const GLYPHS = { home: '⌂', grid: '▦', heart: '♡', heartFilled: '♥', bag: '◫', search: '⌕' };

export function Icon({ name, size = 18, color }) {
  return <Text style={{ color, fontSize: size, lineHeight: size + 4 }}>{GLYPHS[name]}</Text>;
}
