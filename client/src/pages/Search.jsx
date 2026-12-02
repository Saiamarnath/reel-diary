import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import MediaCard, { CardSkeleton } from '../components/MediaCard.jsx';
import Tabs from '../components/Tabs.jsx';
import { EmptyState } from '../components/Loader.jsx';
import { usePaged } from '../hooks/useAsync.js';
import { api } from '../utils/api.js';
import { addRecentSearch } from '../utils/recentSearches.js';

const TYPES = [
  ['all', 'Everything'],
  ['movie', 'Films'],
  ['tv', 'Series'],
  ['anime', 'Anime'],
];

export default function Search() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const type = params.get('type') || 'all';
  const [draft, setDraft] = useState(q);

  useEffect(() => {
    setDraft(q);
    if (q) addRecentSearch(q);
    document.title = q ? `“${q}” · Reel Diary` : 'Search · Reel Diary';
  }, [q]);

  const list = usePaged(
    (page) => (q ? api('/tmdb/search', { params: { q, type: type === 'all' ? '' : type, page } }) : Promise.resolve({ page: 1, totalPages: 0, results: [] })),
    [q, type]
  );

  const submit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(params);
    next.set('q', draft.trim());
    setParams(next);
  };

  const setType = (t) => {
    const next = new URLSearchParams(params);
    if (t === 'all') next.delete('type');
    else next.set('type', t);
    setParams(next, { replace: true });
  };

  return (
    <div className="container page">
      <header className="page-head">
        <p className="eyebrow">Search</p>
        <form className="search-big" onSubmit={submit}>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Type a title…" autoFocus aria-label="Search" />
          <button className="btn btn--primary">Search</button>
        </form>
      </header>

      <div className="toolbar">
        <Tabs value={type} onChange={setType} options={TYPES} />
        {q && !list.loading && !list.error && <span className="muted mono">{list.items.length} results for “{q}”</span>}
      </div>

      {!q ? (
        <EmptyState title="Start typing above">Search across every film, series and anime on TMDB.</EmptyState>
      ) : list.error ? (
        <EmptyState
          title="Search failed"
          action={
            <button type="button" className="btn btn--primary" onClick={list.reload}>
              Try again
            </button>
          }
        >
          {list.error.message}
        </EmptyState>
      ) : (
        <>
          <div className="grid">
            {list.items.map((item) => (
              <MediaCard key={`${item.mediaType}-${item.id}`} item={item} />
            ))}
            {list.loading && Array.from({ length: 12 }, (_, i) => <CardSkeleton key={`s${i}`} />)}
          </div>
          {!list.loading && list.items.length === 0 && (
            <EmptyState title="No matches">Try a different spelling, or the original (e.g. Japanese) title.</EmptyState>
          )}
          {list.hasMore && !list.loading && (
            <div className="load-more">
              <button className="btn btn--ghost" onClick={list.loadMore}>
                Load more
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
