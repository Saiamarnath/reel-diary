/* The viewer's last few searches, kept in this browser only. */
const KEY = 'reeldiary_recent_searches';
const MAX = 5;
const EVENT = 'recent-searches:change';

export function getRecentSearches() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter((s) => typeof s === 'string').slice(0, MAX) : [];
  } catch {
    return [];
  }
}

function save(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
  } catch {
    // storage blocked (private mode etc.) — recent searches just won't persist
  }
  window.dispatchEvent(new Event(EVENT));
}

export function addRecentSearch(query) {
  const q = String(query || '').trim();
  if (!q) return;
  const rest = getRecentSearches().filter((s) => s.toLowerCase() !== q.toLowerCase());
  save([q, ...rest]);
}

export function removeRecentSearch(query) {
  save(getRecentSearches().filter((s) => s !== query));
}

export function clearRecentSearches() {
  save([]);
}

/** Subscribe to changes (from this tab or others). Returns an unsubscribe function. */
export function onRecentSearchesChange(fn) {
  const onStorage = (e) => {
    if (e.key === KEY) fn();
  };
  window.addEventListener(EVENT, fn);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener('storage', onStorage);
  };
}
