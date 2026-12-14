import { Platform } from 'react-native';

export const colors = {
  ivory: '#FDFAF4', // page
  sand: '#F3ECDF', // section bands
  paper: '#FFFFFF',
  burgundy: '#5E2231',
  gold: '#C9A14A',
  charcoal: '#2A2421',
  muted: '#756C64',
  line: '#E8DFD0',
};

// The website loads these two fonts (see lib/fonts.web.js); phones use their own.
export const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: '"Cormorant Garamond", Georgia, serif' });
export const sans = Platform.select({ web: 'Jost, "Segoe UI", sans-serif', default: undefined });

export const swatches = {
  Red: '#B3261E', Maroon: '#6E1F2C', Pink: '#C9788C', Orange: '#D9691E', Gold: '#C2A14D',
  Green: '#2E6B45', Teal: '#1F6F6B', Blue: '#2B4C8C', Purple: '#5B3A82', Black: '#1E1C1B', White: '#F4F1EA',
};

export const rupees = (n) => '₹' + Number(n).toLocaleString('en-IN');
export const discount = (p) => (p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0);
