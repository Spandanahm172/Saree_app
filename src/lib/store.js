import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState } from 'react';
import { track } from './api';

// Wishlist and bag are kept on the device only; no personal data leaves it.
const KEY = 'saree-store-v1';
const Context = createContext(null);

export function StoreProvider({ children }) {
  const [state, setState] = useState({ wishlist: [], bag: {} });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setState((s) => ({ ...s, ...JSON.parse(raw) })))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const toggleWish = (id) => {
    if (!state.wishlist.includes(id)) track('wishlist_add', id);
    setState((s) => ({
      ...s,
      wishlist: s.wishlist.includes(id) ? s.wishlist.filter((x) => x !== id) : [...s.wishlist, id],
    }));
  };

  const setQty = (id, qty) => {
    if (qty > (state.bag[id] ?? 0)) track('bag_add', id);
    setState((s) => {
      const bag = { ...s.bag };
      if (qty > 0) bag[id] = qty;
      else delete bag[id];
      return { ...s, bag };
    });
  };

  const clearBag = () => setState((s) => ({ ...s, bag: {} }));

  return <Context.Provider value={{ ...state, toggleWish, setQty, clearBag }}>{children}</Context.Provider>;
}

export const useStore = () => useContext(Context);
