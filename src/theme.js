import { Platform } from 'react-native';

export const colors = {
  ivory: '#F3EDE3',
  paper: '#FBF8F2',
  burgundy: '#692D39',
  gold: '#D3B77A',
  charcoal: '#292725',
  muted: '#6F6A65',
  line: '#E2D8C8',
};

export const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });

export const swatches = {
  Red: '#B3261E', Maroon: '#6E1F2C', Pink: '#C9788C', Orange: '#D9691E', Gold: '#C2A14D',
  Green: '#2E6B45', Teal: '#1F6F6B', Blue: '#2B4C8C', Purple: '#5B3A82', Black: '#1E1C1B', White: '#F4F1EA',
};

export const rupees = (n) => '₹' + Number(n).toLocaleString('en-IN');
export const discount = (p) => (p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0);
