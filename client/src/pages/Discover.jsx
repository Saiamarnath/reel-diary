import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import MediaCard, { CardSkeleton } from '../components/MediaCard.jsx';
import Tabs from '../components/Tabs.jsx';
import { EmptyState } from '../components/Loader.jsx';
import { useAsync, usePaged } from '../hooks/useAsync.js';
import { api } from '../utils/api.js';

const TYPES = [
  ['movie', 'Films'],
  ['tv', 'Series'],
  ['anime', 'Anime'],
];
const SORTS = [
  ['popular', 'Popular'],
  ['top', 'Top rated'],
  ['new', 'Newest'],
];
const HEADINGS = {
  movie: ['Films', 'From festival darlings to blockbusters.'],
  tv: ['Series', 'Every season, every episode — tracked.'],
  anime: ['Anime', 'Shōnen, seinen, slice-of-life and beyond.'],
};

export default function Discover() {
  const [params, setParams] = useSearchParams();
  const type = TYPES.some(([t]) => t === params.get('type')) ? params.get('type') : 'movie';
  const sort = params.get('sort') || 'popular';
  const genre = params.get('genre') || '';
  const format = params.get('format') === 'movie' ? 'movie' : 'tv';

  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === 'type' || key === 'format') next.delete('genre');
    setParams(next, { replace: true });
  };

  const genreMedia = type === 'anime' ? format : type;
  const genres = useAsync(() => api(`/tmdb/genres/${genreMedia}`), [genreMedia]);
  const list = usePaged(
    (page) => api('/tmdb/discover', { params: { type, sort, genre, format: type === 'anime' ? format : '', page } }),
    [type, sort, genre, format]
  );

  useEffect(() => {
    document.title = `Discover ${HEADINGS[type][0]} · Reel Diary`;
  }, [type]);

  return (
    <div className="container page">
      <header className="page-head">
        <p className="eyebrow">Discover</p>
        <h1>{HEADINGS[type][0]}</h1>
        <p className="page-head__lede">{HEADINGS[type][1]}</p>
      </header>

      <div className="toolbar">
        <div className="toolbar__group">
          <Tabs value={type} onChange={(v) => update('type', v)} options={TYPES} />
          {type === 'anime' && (
            <Tabs
              small
              value={format}
              onChange={(v) => update('format', v)}
              options={[
                ['tv', 'Series'],
                ['movie', 'Films'],
              ]}
            />
          )}
        </div>
        <div className="toolbar__group">
          <div className="chips">
            {SORTS.map(([val, label]) => (
              <button key={val} className={`chip chip--btn ${sort === val ? 'is-active' : ''}`} onClick={() => update('sort', val === 'popular' ? '' : val)}>
                {label}
              </button>
            ))}
          </div>
          <select className="input input--select" value={genre} onChange={(e) => update('genre', e.target.value)} aria-label="Genre">
            <option value="">All genres</option>
            {(genres.data || [])
              .filter((g) => !(type === 'anime' && g.id === 16))
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
          </select>
        </div>
      </div>

      {list.error ? (
        <EmptyState title="Couldn’t load titles">{list.error.message}</EmptyState>
      ) : (
        <>
          <div className="grid">
            {list.items.map((item) => (
              <MediaCard key={`${item.mediaType}-${item.id}`} item={item} />
            ))}
            {list.loading && Array.from({ length: 12 }, (_, i) => <CardSkeleton key={`s${i}`} />)}
          </div>
          {!list.loading && list.items.length === 0 && <EmptyState title="Nothing here">Try another genre or sort.</EmptyState>}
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
