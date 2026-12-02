import { createContext, useCallback, useContext, useMemo } from 'react';
import { useAccountStorage } from '../hooks/useAccountStorage.js';

// Избранное товаров: хранится в localStorage, доступно из любого места сайта
// (карточка товара, каталог, личный кабинет, шапка).
const STORAGE_KEY = 'shopproject-favorites';
const FavoritesContext = createContext(null);

function readStoredFavorites(key) {
  if (!key) return [];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function FavoritesProvider({ children }) {
  const [favorites, setFavorites] = useAccountStorage(STORAGE_KEY, readStoredFavorites);

  const toggleFavorite = useCallback((id) => {
    const added = !favorites.includes(id);
    setFavorites((prev) => added
      ? [...prev.filter((item) => item !== id), id]
      : prev.filter((item) => item !== id));
    return added;
  }, [favorites, setFavorites]);

  const isFavorite = useCallback((id) => favorites.includes(id), [favorites]);

  const value = useMemo(
    () => ({ favorites, toggleFavorite, isFavorite, count: favorites.length }),
    [favorites, toggleFavorite, isFavorite],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error('useFavorites должен использоваться внутри FavoritesProvider');
  return context;
}
