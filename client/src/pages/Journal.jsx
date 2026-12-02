import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import JournalModal from '../components/JournalModal.jsx';
import StatsStrip from '../components/StatsStrip.jsx';
import { EmptyState } from '../components/Loader.jsx';
import { DIARY_DEFAULTS, DiaryEntries, DiaryToolbar } from '../components/DiaryView.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { api } from '../utils/api.js';

export default function Journal() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const filters = {
    type: params.get('type') || DIARY_DEFAULTS.type,
    status: params.get('status') || DIARY_DEFAULTS.status,
    sort: params.get('sort') || DIARY_DEFAULTS.sort,
    view: params.get('view') || DIARY_DEFAULTS.view,
  };
  const { type, status, sort } = filters;
  const [editing, setEditing] = useState(null);

  // Filters live in the URL (shareable, survive refresh); defaults are left out of it
  const update = (key, value) => {
    const next = new URLSearchParams(params);
    if (!value || value === DIARY_DEFAULTS[key]) next.delete(key);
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

      <DiaryToolbar value={filters} onChange={update} />

      <DiaryEntries
        list={list}
        view={filters.view}
        onEdit={setEditing}
        empty={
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
        }
      />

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
