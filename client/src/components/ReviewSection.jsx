import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import StarRating from './StarRating.jsx';
import ReviewCard from './ReviewCard.jsx';
import Loader from './Loader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { usePaged } from '../hooks/useAsync.js';
import { api } from '../utils/api.js';

function ReviewForm({ title, mine, onSaved, onDeleted }) {
  const toast = useToast();
  const [rating, setRating] = useState(mine?.rating || 0);
  const [body, setBody] = useState(mine?.body || '');
  const [spoiler, setSpoiler] = useState(!!mine?.containsSpoilers);
  const [editing, setEditing] = useState(!mine);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setRating(mine?.rating || 0);
    setBody(mine?.body || '');
    setSpoiler(!!mine?.containsSpoilers);
    setEditing(!mine);
  }, [mine?.id, mine?.updatedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return toast('Pick a star rating first', 'error');
    setBusy(true);
    try {
      const saved = await api('/reviews', {
        method: 'POST',
        body: { tmdbId: title.id, mediaType: title.mediaType, rating, body, containsSpoilers: spoiler },
      });
      toast(mine ? 'Review updated' : 'Review published');
      onSaved(saved);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const ok = await toast.confirm({
      title: 'Delete your review?',
      message: 'Your rating and words will be gone for good.',
      confirmLabel: 'Delete',
      cancelLabel: 'Keep it',
    });
    if (!ok) return;
    try {
      await api(`/reviews/${mine.id}`, { method: 'DELETE' });
      toast('Review deleted');
      onDeleted();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  if (mine && !editing) {
    return (
      <div className="my-review">
        <p className="eyebrow">Your review</p>
        <ReviewCard review={mine} />
        <div className="row-actions">
          <button className="btn btn--ghost btn--sm" onClick={() => setEditing(true)}>
            Edit review
          </button>
          <button className="btn btn--text btn--sm btn--danger" onClick={remove}>
            Delete
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="review-form" onSubmit={submit}>
      <p className="eyebrow">{mine ? 'Edit your review' : 'Write a review'}</p>
      <div className="review-form__rating">
        <StarRating value={rating} onChange={setRating} size={34} />
        <span className="review-form__score">{rating ? `${rating} / 5` : 'Tap to rate'}</span>
      </div>
      <textarea
        className="input"
        rows="5"
        maxLength={5000}
        placeholder={`What did you think of ${title.title}?`}
        value={body}
        onChange={(e) => setBody(e.target.value)}
      />
      <div className="review-form__foot">
        <label className="check">
          <input type="checkbox" checked={spoiler} onChange={(e) => setSpoiler(e.target.checked)} />
          <span>Contains spoilers</span>
        </label>
        <div className="row-actions">
          {mine && (
            <button type="button" className="btn btn--text btn--sm" onClick={() => setEditing(false)}>
              Cancel
            </button>
          )}
          <button className="btn btn--primary btn--sm" disabled={busy}>
            {busy ? 'Publishing…' : mine ? 'Update' : 'Publish'}
          </button>
        </div>
      </div>
    </form>
  );
}

function Histogram({ summary }) {
  const max = Math.max(1, ...summary.histogram.map((h) => h.count));
  return (
    <div className="histo-wrap">
      <div className="histo-avg">
        <span className="histo-avg__value">{summary.average ? summary.average.toFixed(1) : '—'}</span>
        <span className="histo-avg__label">
          {summary.total} {summary.total === 1 ? 'review' : 'reviews'}
        </span>
      </div>
      <div className="histo" aria-label="Rating distribution">
        {summary.histogram.map((h) => (
          <span
            key={h.rating}
            title={`${h.rating}★ — ${h.count}`}
            style={{ height: `${Math.max(4, (h.count / max) * 100)}%`, opacity: h.count ? 1 : 0.25 }}
          />
        ))}
      </div>
      <div className="histo-scale">
        <span>½★</span>
        <span>★★★★★</span>
      </div>
    </div>
  );
}

export default function ReviewSection({ title, onSummary }) {
  const { user } = useAuth();
  const location = useLocation();
  const [mine, setMine] = useState(null);
  const [summary, setSummary] = useState(null);

  const list = usePaged(
    async (page) => {
      const d = await api('/reviews', { params: { tmdbId: title.id, mediaType: title.mediaType, page } });
      if (page === 1) {
        setSummary(d);
        onSummary?.(d);
      }
      return d;
    },
    [title.id, title.mediaType]
  );

  useEffect(() => {
    if (!user) {
      setMine(null);
      return;
    }
    api(`/reviews/mine/${title.mediaType}/${title.id}`).then(setMine).catch(() => {});
  }, [user?.id, title.id, title.mediaType]); // eslint-disable-line react-hooks/exhaustive-deps

  const others = list.items.filter((r) => r.id !== mine?.id);

  return (
    <section id="reviews" className="reviews">
      <div className="container">
        <header className="section-head">
          <div>
            <span className="section-head__index">✦</span>
            <h2>Reviews</h2>
            <p className="section-head__kicker">What the Reel Diary community thinks</p>
          </div>
        </header>

        <div className="reviews__grid">
          <aside className="reviews__side">
            {summary && <Histogram summary={summary} />}
            {user ? (
              <ReviewForm
                title={title}
                mine={mine}
                onSaved={(r) => {
                  setMine(r);
                  list.reload();
                }}
                onDeleted={() => {
                  setMine(null);
                  list.reload();
                }}
              />
            ) : (
              <div className="callout">
                <p>Log in to rate and review {title.title}.</p>
                <Link to="/login" state={{ from: location.pathname }} className="btn btn--primary btn--sm">
                  Log in
                </Link>
              </div>
            )}
          </aside>

          <div className="reviews__list">
            {others.map((r) => (
              <ReviewCard key={r.id} review={r} />
            ))}
            {list.loading && <Loader label="Loading reviews…" />}
            {!list.loading && others.length === 0 && (
              <p className="muted reviews__empty">
                {mine ? 'Yours is the only review so far.' : 'No reviews yet — be the first to write one.'}
              </p>
            )}
            {list.hasMore && !list.loading && (
              <button className="btn btn--ghost" onClick={list.loadMore}>
                More reviews
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
