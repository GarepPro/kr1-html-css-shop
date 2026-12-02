import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { DEMO_LOGIN } from '../data/account-auth.js';

export function useAccountStorage(baseKey, readValue) {
  const { profile } = useAuth();
  // У встроенного аккаунта остаются ранее сохранённые данные магазина.
  const key = profile && (profile.login === DEMO_LOGIN ? baseKey : `${baseKey}:${profile.login}`);
  const [stored, setStored] = useState(() => ({ key, value: readValue(key) }));
  let current = stored;

  if (stored.key !== key) {
    current = { key, value: readValue(key) };
    setStored(current);
  }

  useEffect(() => {
    if (!current.key) return;
    try {
      localStorage.setItem(current.key, JSON.stringify(current.value));
    } catch {
      // Данные остаются доступны до перезагрузки.
    }
  }, [current]);

  const updateValue = useCallback((update) => {
    if (!key) return;
    setStored((previous) => previous.key === key
      ? { key, value: update(previous.value) }
      : previous);
  }, [key]);

  return [current.value, updateValue];
}
