import { router } from 'expo-router';
import { FILTER_GROUPS } from './filters';

// Every visit from a menu or the home screen starts with only the choice made there.
export const openShop = (choice = {}) => {
  const reset = Object.fromEntries([...FILTER_GROUPS.map((g) => g.key), 'q', 'sort', 'from'].map((k) => [k, undefined]));
  router.navigate({ pathname: '/shop', params: { ...reset, ...choice } });
};
