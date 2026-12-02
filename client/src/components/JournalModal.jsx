import { useEffect, useMemo, useState } from 'react';
import Modal from './Modal.jsx';
import Loader from './Loader.jsx';
import { api, img, typeLabel } from '../utils/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useDiary } from '../context/DiaryContext.jsx';
import TheaterIcon from './TheaterIcon.jsx';
import { STATUS_LABELS, today } from '../utils/format.js';

const STATUS_ORDER = ['completed', 'watching', 'on_hold', 'dropped', 'plan_to_watch'];

function initialForm(detail, entry) {
  const seasons = {};
  for (const s of detail.seasons || []) seasons[s.seasonNumber] = 0;
  for (const s of entry?.seasons || []) seasons[s.seasonNumber] = s.episodesWatched;
  return {
    status: entry?.status || (detail.mediaType === 'tv' ? 'plan_to_watch' : 'completed'),
    watchedOn: entry?.watchedOn ? entry.watchedOn.slice(0, 10) : '',
    notes: entry?.notes || '',
    rewatchCount: entry?.rewatchCount || 0,
    favorite: !!entry?.favorite,
    inTheater: !!entry?.inTheater,
    seasons,
  };
}

/**
 * Add / edit a diary entry. For TV & anime, pick which seasons you watched
 * and how many episodes of each.
 */
export default function JournalModal({ mediaType, tmdbId, detail: givenDetail, onClose, onSaved, onDeleted }) {
  const toast = useToast();
  const diary = useDiary();
  const [detail, setDetail] = useState(givenDetail || null);
  const [entry, setEntry] = useState(null);
  const [form, setForm] = useState(null);
  const [statusTouched, setStatusTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    Promise.all([
      givenDetail ? Promise.resolve(givenDetail) : api(`/tmdb/${mediaType}/${tmdbId}`),
      api(`/journal/entry/${mediaType}/${tmdbId}`),
    ])
      .then(([d, e]) => {
        if (!alive) return;
        setDetail(d);
        setEntry(e);
        setForm(initialForm(d, e));
        setStatusTouched(!!e);
      })
      .catch((err) => {
        toast(err.message, 'error');
        onClose();
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mediaType, tmdbId]);

  const isTv = mediaType === 'tv';
  const regularSeasons = useMemo(() => (detail?.seasons || []).filter((s) => s.seasonNumber > 0), [detail]);

  const totals = useMemo(() => {
    if (!form || !detail) return { watched: 0, total: 0 };
    let watched = 0;
    let total = 0;
    for (const s of regularSeasons) {
      watched += Number(form.seasons[s.seasonNumber]) || 0;
      total += s.episodeCount;
    }
    return { watched, total };
  }, [form, detail, regularSeasons]);

  if (!form || !detail) {
    return (
      <Modal title="Diary entry" onClose={onClose}>
        <Loader label="Opening your diary…" />
      </Modal>
    );
  }

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const autoStatus = (seasons) => {
    if (statusTouched) return {};
    let w = 0;
    let t = 0;
    for (const s of regularSeasons) {
      w += Number(seasons[s.seasonNumber]) || 0;
      t += s.episodeCount;
    }
    if (w === 0) return { status: 'plan_to_watch' };
    if (t > 0 && w >= t) return { status: 'completed' };
    return { status: 'watching' };
  };

  const setSeason = (n, value, max) => {
    const v = Math.max(0, Math.min(max, parseInt(value, 10) || 0));
    setForm((f) => {
      const seasons = { ...f.seasons, [n]: v };
      return { ...f, seasons, ...autoStatus(seasons) };
    });
  };

  const setAll = (full) => {
    setForm((f) => {
      const seasons = { ...f.seasons };
      for (const s of regularSeasons) seasons[s.seasonNumber] = full ? s.episodeCount : 0;
      return { ...f, seasons, ...autoStatus(seasons) };
    });
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const body = {
        tmdbId: Number(tmdbId),
        mediaType,
        status: form.status,
        watchedOn: form.watchedOn || null,
        notes: form.notes,
        rewatchCount: Number(form.rewatchCount) || 0,
        favorite: form.favorite,
        inTheater: !isTv && form.inTheater,
        seasons: Object.entries(form.seasons)
          .map(([n, w]) => ({ seasonNumber: Number(n), episodesWatched: Number(w) || 0 }))
          .filter((s) => s.episodesWatched > 0),
      };
      const saved = await api('/journal', { method: 'POST', body });
      toast(entry ? 'Diary entry updated' : `Logged “${detail.title}” to your diary`);
      diary.refresh();
      onSaved?.(saved);
      onClose();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!entry) return;
    const ok = await toast.confirm({
      title: `Remove “${detail.title}”?`,
      message: 'Its diary entry, notes and dates will be deleted. Your review stays.',
      confirmLabel: 'Remove',
      cancelLabel: 'Keep it',
    });
    if (!ok) return;
    try {
      await api(`/journal/${entry.id}`, { method: 'DELETE' });
      toast('Removed from your diary');
      diary.refresh();
      onDeleted?.(entry);
      onClose();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const poster = img(detail.posterPath, 'w185');

  return (
    <Modal title={`Log ${detail.title}`} onClose={onClose} variant="ticket">
      <form onSubmit={save} className="jm">
        <header className="jm__head">
          {poster && <img src={poster} alt="" className="jm__poster" />}
          <div>
            <p className="eyebrow">
              {entry ? 'Edit diary entry' : 'New diary entry'} · {typeLabel(detail)}
            </p>
            <h2 className="jm__title">{detail.title}</h2>
            <p className="jm__sub">
              {detail.year}
              {isTv && detail.numberOfSeasons ? ` · ${detail.numberOfSeasons} seasons · ${detail.numberOfEpisodes} episodes` : ''}
            </p>
          </div>
        </header>

        <div className="ticket-sep" />

        {isTv && (
          <section className="jm__section">
            <div className="jm__section-head">
              <h3>Seasons watched</h3>
              <div className="jm__quick">
                <button type="button" className="btn btn--text btn--sm" onClick={() => setAll(true)}>
                  Watched everything
                </button>
                <button type="button" className="btn btn--text btn--sm" onClick={() => setAll(false)}>
                  Clear
                </button>
              </div>
            </div>

            <div className="seasons-picker">
              {detail.seasons.length === 0 && <p className="muted">TMDB has no season data for this title yet.</p>}
              {detail.seasons.map((s) => {
                const w = Number(form.seasons[s.seasonNumber]) || 0;
                const max = s.episodeCount;
                const pct = max ? (w / max) * 100 : 0;
                const full = max > 0 && w >= max;
                return (
                  <div key={s.seasonNumber} className={`season-row ${w > 0 ? 'is-on' : ''}`}>
                    <label className="season-row__check">
                      <input
                        type="checkbox"
                        checked={full}
                        disabled={!max}
                        onChange={(e) => setSeason(s.seasonNumber, e.target.checked ? max : 0, max)}
                      />
                      <span className="season-row__name">{s.name}</span>
                      {s.airDate && <span className="season-row__year">{s.airDate.slice(0, 4)}</span>}
                    </label>
                    <div className="stepper">
                      <button type="button" onClick={() => setSeason(s.seasonNumber, w - 1, max)} disabled={w <= 0} aria-label="One fewer episode">
                        −
                      </button>
                      <input
                        type="number"
                        min="0"
                        max={max}
                        value={w}
                        onChange={(e) => setSeason(s.seasonNumber, e.target.value, max)}
                        aria-label={`Episodes watched in ${s.name}`}
                        disabled={!max}
                      />
                      <span className="stepper__of">/ {max}</span>
                      <button type="button" onClick={() => setSeason(s.seasonNumber, w + 1, max)} disabled={w >= max} aria-label="One more episode">
                        +
                      </button>
                    </div>
                    <div className="bar season-row__bar">
                      <span style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
            {totals.total > 0 && (
              <p className="jm__total">
                <strong>{totals.watched}</strong> of {totals.total} episodes
                {detail.runtime ? ` · about ${Math.round((totals.watched * detail.runtime) / 60)} hours` : ''}
              </p>
            )}
          </section>
        )}

        <section className="jm__section">
          <h3>Status</h3>
          <div className="pills">
            {STATUS_ORDER.map((s) => (
              <button
                type="button"
                key={s}
                className={`pill ${form.status === s ? 'is-active' : ''}`}
                onClick={() => {
                  setStatusTouched(true);
                  set({ status: s });
                }}
              >
                {STATUS_LABELS[s]}
              </button>
            ))}
          </div>
        </section>

        <div className="jm__grid">
          <div className="field">
            <div className="field__labelrow">
              <label htmlFor="jm-date">
                {isTv ? 'Last watched' : 'Watched on'} <span className="field__optional">· optional</span>
              </label>
              <button
                type="button"
                className="field__action"
                onClick={() => set({ watchedOn: form.watchedOn ? '' : today() })}
              >
                {form.watchedOn ? 'Clear' : 'Use today'}
              </button>
            </div>
            <input id="jm-date" type="date" className="input" value={form.watchedOn} max={today()} onChange={(e) => set({ watchedOn: e.target.value })} />
            {!form.watchedOn && <p className="field__hint">No date — your diary will show a little sticker instead.</p>}
          </div>
          <div className="field">
            <label htmlFor="jm-rewatch">Rewatches</label>
            <input
              id="jm-rewatch"
              type="number"
              min="0"
              max="999"
              className="input"
              value={form.rewatchCount}
              onChange={(e) => set({ rewatchCount: e.target.value })}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="jm-notes">Private notes</label>
          <textarea
            id="jm-notes"
            className="input"
            rows="3"
            maxLength={2000}
            placeholder="Who you watched it with, where, how it made you feel… (only you can see this)"
            value={form.notes}
            onChange={(e) => set({ notes: e.target.value })}
          />
        </div>

        <div className="jm__checks">
          {!isTv && (
            <label className="check">
              <input type="checkbox" checked={form.inTheater} onChange={(e) => set({ inTheater: e.target.checked })} />
              <TheaterIcon size={20} />
              <span>Watched in a theatre</span>
            </label>
          )}
          <label className="check">
            <input type="checkbox" checked={form.favorite} onChange={(e) => set({ favorite: e.target.checked })} />
            <span>Pin to my favourites</span>
          </label>
        </div>

        <div className="ticket-sep" />

        <footer className="jm__foot">
          {entry ? (
            <button type="button" className="btn btn--text btn--danger" onClick={remove}>
              Remove from diary
            </button>
          ) : (
            <span />
          )}
          <div className="jm__foot-actions">
            <button type="button" className="btn btn--ghost" onClick={onClose}>
              Cancel
            </button>
            <button className="btn btn--primary" disabled={saving}>
              {saving ? 'Saving…' : entry ? 'Save changes' : 'Add to diary'}
            </button>
          </div>
        </footer>
      </form>
    </Modal>
  );
}
