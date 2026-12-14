import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import sample from '../../data/products.json';
import { API_URL, getProducts } from './api';

const fetchProducts = async () => (API_URL ? getProducts() : sample.filter((p) => p.is_active));

const Context = createContext(null);

export function ProductsProvider({ children }) {
  const [state, setState] = useState({ products: [], loading: true, error: null });

  const reload = useCallback(async () => {
    try {
      const products = await fetchProducts();
      setState({ products, loading: false, error: null });
    } catch (e) {
      // Keep what is already on screen if a refresh fails.
      setState((s) => ({ ...s, loading: false, error: e.message ?? 'Could not load sarees' }));
    }
  }, []);

  useEffect(() => {
    reload();
    // Picks up database edits (such as a new image link) when the app is reopened.
    const sub = AppState.addEventListener('change', (s) => s === 'active' && reload());
    return () => sub.remove();
  }, [reload]);

  return <Context.Provider value={{ ...state, reload, demo: !API_URL }}>{children}</Context.Provider>;
}

export const useProducts = () => useContext(Context);
