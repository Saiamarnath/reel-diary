import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import JournalRow from '../components/JournalRow.jsx';
import JournalModal from '../components/JournalModal.jsx';
import MediaCard from '../components/MediaCard.jsx';
import StatsStrip from '../components/StatsStrip.jsx';
import Tabs from '../components/Tabs.jsx';
import Loader, { EmptyState } from '../components/Loader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { api } from '../utils/api.js';
import { STATUS_LABELS } from '../utils/format.js';

const TYPES = [
  ['all', 'All'],
  ['movie', 'Films'],
  ['tv', 'Series'],
  ['anime', 'Anime'],
  ['theater', 'Theatre'],
];

export default function Journal() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const type = params.get('type') || 'all';
  const status = params.get('status') || '';
  const sort = params.get('sort') || 'recent';
  const view = params.get('view') || 'list';
  const [editing, setEditing] = useState(null);

  const update = (key, value, def) => {
    const next = new URLSearchParams(params);
    if (!value || value === def) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const stats = useAsync(() => api('/journal/stats'), []);
  const list = useAsync(() => api('/journal', { params: { type: type === 'all' ? '' : type, status, sort } }), [type, status, sort]);

  useEffect(() => {
    document.title = 'My Diary · Reel Diary';
  }, []);

  const refresh = () => {
    list.reload();
    stats.reload();
  };

  return (
    <div className="container page">
      <header className="page-head page-head--split">
        <div>
          <p className="eyebrow">The diary of {user.displayName}</p>
          <h1>Everything you’ve watched.</h1>
        </div>
        <Link to="/discover" className="btn btn--primary">
          + Log something new
        </Link>
      </header>

      <StatsStrip stats={stats.data} />

      <div className="toolbar">
        <Tabs value={type} onChange={(v) => update('type', v, 'all')} options={TYPES} />
        <div className="toolbar__group">
          <select className="input input--select" value={status} onChange={(e) => update('status', e.target.value)} aria-label="Status">
            <option value="">Any status</option>
            {Object.entries(STATUS_LABELS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
          <select className="input input--select" value={sort} onChange={(e) => update('sort', e.target.value, 'recent')} aria-label="Sort">
            <option value="recent">Recently updated</option>
            <option value="watched">Watch date</option>
            <option value="title">Title A–Z</option>
            <option value="release_desc">Release date · newest first</option>
            <option value="release_asc">Release date · oldest first</option>
            <option value="imdb">IMDb rating · highest first</option>
          </select>
          <Tabs
            small
            value={view}
            onChange={(v) => update('view', v, 'list')}
            options={[
              ['list', '☰ Diary'],
              ['grid', '▦ Wall'],
            ]}
          />
        </div>
      </div>

      {list.loading ? (
        <Loader />
      ) : list.error ? (
        <EmptyState title="Couldn’t load your diary">{list.error.message}</EmptyState>
      ) : list.data.length === 0 ? (
        <EmptyState
          title={type === 'all' && !status ? 'Your diary is empty — for now.' : 'Nothing matches these filters.'}
          action={
            <Link to="/discover" className="btn btn--primary">
              Find something you’ve watched
            </Link>
          }
        >
          Open any title and hit “Log to diary”. For series and anime you can tick off seasons and count episodes.
        </EmptyState>
      ) : view === 'grid' ? (
        <div className="grid">
          {list.data.map((e) => (
            <MediaCard
              key={e.id}
              item={e}
              showScore={false}
              quickAdd={false}
              subtitle={e.mediaType === 'tv' ? `${e.episodesWatched}/${e.totalEpisodes || '?'} eps · ${STATUS_LABELS[e.status]}` : STATUS_LABELS[e.status]}
            />
          ))}
        </div>
      ) : (
        <div className="jlist">
          {list.data.map((e) => (
            <JournalRow key={e.id} entry={e} onEdit={setEditing} />
          ))}
        </div>
      )}

      {editing && (
        <JournalModal
          mediaType={editing.mediaType}
          tmdbId={editing.tmdbId}
          onClose={() => setEditing(null)}
          onSaved={refresh}
          onDeleted={refresh}
        />
      )}
    </div>
  );
}
