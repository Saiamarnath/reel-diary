import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, img, titleUrl, typeLabel } from '../utils/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useDiary } from '../context/DiaryContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import TheaterIcon from './TheaterIcon.jsx';

/** "+" on a film poster: logs it to the diary as Completed, no watch date. */
function QuickAdd({ item }) {
  const { user } = useAuth();
  const diary = useDiary();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);

  const tmdbId = item.tmdbId ?? item.id;
  const key = `movie-${tmdbId}`;
  const added = diary.has(key);

  const onClick = async () => {
    if (!user) return navigate('/login', { state: { from: location.pathname } });
    if (added || busy) return;
    setBusy(true);
    try {
      const { created } = await api('/journal/quick', { method: 'POST', body: { tmdbId, mediaType: 'movie' } });
      diary.markAdded(key);
      toast(created ? `Added “${item.title}” to your diary` : `“${item.title}” is already in your diary`);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      className={`card__add${added ? ' card__add--done' : ''}${busy ? ' card__add--busy' : ''}`}
      onClick={onClick}
      disabled={busy}
      aria-label={added ? `${item.title} is in your diary` : `Add ${item.title} to your diary`}
      title={added ? 'In your diary' : 'Add to diary'}
    >
      {added ? '✓' : '+'}
    </button>
  );
}

export default function MediaCard({ item, subtitle, showScore = true, quickAdd = true }) {
  const showAdd = quickAdd && item.mediaType === 'movie';
  const card = <CardLink item={item} subtitle={subtitle} showScore={showScore} />;
  if (!showAdd) return card;
  return (
    <div className="card-wrap">
      {card}
      <QuickAdd item={item} />
    </div>
  );
}

function CardLink({ item, subtitle, showScore }) {
  const poster = img(item.posterPath, 'w342');
  return (
    <Link to={titleUrl(item)} className="card">
      <div className="card__poster">
        {poster ? (
          <img src={poster} alt={item.title} loading="lazy" />
        ) : (
          <div className="card__noposter">{item.title}</div>
        )}
        {showScore && item.voteAverage ? <span className="card__score">★ {item.voteAverage.toFixed(1)}</span> : null}
        {item.inTheater && (
          <span className={`card__theater${showScore && item.voteAverage ? ' card__theater--low' : ''}`} title="Watched in a theatre">
            <TheaterIcon size={22} />
          </span>
        )}
        <span className="card__type">{typeLabel(item)}</span>
      </div>
      <div className="card__meta">
        <h3 className="card__title">{item.title}</h3>
        <p className="card__sub">{subtitle ?? item.year ?? '—'}</p>
      </div>
    </Link>
  );
}

export function CardSkeleton() {
  return (
    <div className="card card--skeleton" aria-hidden="true">
      <div className="card__poster skeleton" />
      <div className="skeleton skeleton--line" />
      <div className="skeleton skeleton--line skeleton--short" />
    </div>
  );
}
