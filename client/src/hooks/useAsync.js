import { useCallback, useEffect, useRef, useState } from 'react';

/** Runs an async function whenever deps change. */
export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    Promise.resolve()
      .then(fn)
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState({ data: null, error, loading: false }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const setData = useCallback(
    (d) => setState((s) => ({ ...s, data: typeof d === 'function' ? d(s.data) : d })),
    []
  );
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, setData, reload };
}

/** Paginated list with "load more" — fetchPage(page) must return { page, totalPages, results }. */
export function usePaged(fetchPage, deps = []) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const reqId = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(async (p, reset) => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const d = await fetchPage(p);
      if (id !== reqId.current) return;
      setItems((prev) => {
        const merged = reset ? d.results : [...prev, ...d.results];
        const seen = new Set();
        return merged.filter((x) => {
          const key = `${x.mediaType || ''}-${x.id}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
      });
      setPage(d.page || p);
      setTotalPages(d.totalPages || 1);
    } catch (e) {
      if (id === reqId.current) setError(e);
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, deps);

  useEffect(() => {
    setItems([]);
    load(1, true);
  }, [load]);

  return {
    items,
    setItems,
    loading,
    error,
    hasMore: page < totalPages,
    loadMore: () => load(page + 1, false),
    reload: () => load(1, true),
  };
}
