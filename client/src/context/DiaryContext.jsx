import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../utils/api.js';
import { useAuth } from './AuthContext.jsx';

/** Which titles are in the logged-in user's diary, as "movie-123" / "tv-456" keys. */
const DiaryContext = createContext({ has: () => false, markAdded: () => {}, refresh: () => {} });

export function DiaryProvider({ children }) {
  const { user } = useAuth();
  const [ids, setIds] = useState(() => new Set());

  const refresh = useCallback(() => {
    if (!user) {
      setIds(new Set());
      return;
    }
    api('/journal/ids')
      .then((list) => setIds(new Set(list)))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const markAdded = useCallback((key) => setIds((prev) => new Set(prev).add(key)), []);
  const value = useMemo(() => ({ has: (key) => ids.has(key), markAdded, refresh }), [ids, markAdded, refresh]);

  return <DiaryContext.Provider value={value}>{children}</DiaryContext.Provider>;
}

export const useDiary = () => useContext(DiaryContext);
