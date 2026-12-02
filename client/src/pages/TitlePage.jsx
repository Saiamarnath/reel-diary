import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import Loader, { ErrorState } from '../components/Loader.jsx';
import MediaRow from '../components/MediaRow.jsx';
import Modal from '../components/Modal.jsx';
import JournalModal from '../components/JournalModal.jsx';
import ReviewSection from '../components/ReviewSection.jsx';
import StarRating from '../components/StarRating.jsx';
import { StatusBadge } from '../components/JournalRow.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { api, img, typeLabel } from '../utils/api.js';
import { fmtDate, fmtRuntime, initials } from '../utils/format.js';

export default function TitlePage({ mediaType }) {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const { data: t, error, loading } = useAsync(() => api(`/tmdb/${mediaType}/${id}`), [mediaType, id]);
  const entryQ = useAsync(() => (user ? api(`/journal/entry/${mediaType}/${id}`) : Promise.resolve(null)), [mediaType, id, user?.id]);

  const [logOpen, setLogOpen] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [community, setCommunity] = useState(null);

  useEffect(() => {
    if (t) document.title = `${t.title}${t.year ? ` (${t.year})` : ''} · Reel Diary`;
  }, [t]);

  if (loading) return <Loader full />;
  if (error) return <ErrorState error={error} />;

  const entry = entryQ.data;
  const entrySeasons = new Map((entry?.seasons || []).map((s) => [s.seasonNumber, s]));
  const poster = img(t.posterPath, 'w500');
  const backdrop = img(t.backdropPath, 'w1280');

  const openLog = () => {
    if (!user) return navigate('/login', { state: { from: location.pathname } });
    setLogOpen(true);
  };

  const facts = [
    ['Status', t.status],
    ['Released', fmtDate(t.releaseDate)],
    ['Original title', t.originalTitle !== t.title ? t.originalTitle : null],
    ['Languages', t.spokenLanguages?.join(', ')],
    [mediaType === 'tv' ? 'Network' : 'Studio', t.studios?.join(', ')],
    ['Seasons', t.numberOfSeasons],
    ['Episodes', t.numberOfEpisodes],
    [mediaType === 'tv' ? 'Episode length' : 'Runtime', fmtRuntime(t.runtime)],
  ].filter(([, v]) => v);

  return (
    <div className="tp">
      <section className="tp-hero">
        {backdrop && <div className="tp-hero__bg" style={{ backgroundImage: `url(${backdrop})` }} />}
        <div className="container tp-hero__inner">
          <div className="tp-poster">{poster ? <img src={poster} alt={t.title} /> : <div className="card__noposter">{t.title}</div>}</div>

          <div className="tp-info">
            <p className="eyebrow eyebrow--light">
              {typeLabel(t)}
              {t.year && ` · ${t.year}`}
              {t.runtime && ` · ${fmtRuntime(t.runtime)}${mediaType === 'tv' ? ' / ep' : ''}`}
            </p>
            <h1 className="tp-title">{t.title}</h1>
            {t.tagline && <p className="tp-tagline">“{t.tagline}”</p>}
            {t.genres.length > 0 && (
              <div className="tp-genres">
                {t.genres.map((g) => (
                  <span key={g} className="chip chip--light">
                    {g}
                  </span>
                ))}
              </div>
            )}

            <div className="tp-scores">
              <div className="score">
                <span className="score__label">TMDB</span>
                <span className="score__value">{t.voteAverage ? t.voteAverage.toFixed(1) : '—'}</span>
                <span className="score__sub">{t.voteCount.toLocaleString()} votes</span>
              </div>
              {t.imdbId && (
                <a className="score score--link" href={`https://www.imdb.com/title/${t.imdbId}/`} target="_blank" rel="noreferrer">
                  <span className="score__label">IMDb ↗</span>
                  <span className="score__value">{t.imdb?.rating || 'View'}</span>
                  <span className="score__sub">{t.imdb ? `${t.imdb.votes} votes` : 'on imdb.com'}</span>
                </a>
              )}
              <a className="score score--link" href="#reviews">
                <span className="score__label">Reel Diary</span>
                <span className="score__value">{community?.average ? community.average.toFixed(1) : '—'}</span>
                <span className="score__sub">
                  {community ? (
                    community.average ? (
                      <StarRating value={Math.round(community.average * 2) / 2} size={11} />
                    ) : (
                      'No reviews yet'
                    )
                  ) : (
                    '…'
                  )}
                </span>
              </a>
            </div>

            <div className="tp-actions">
              <button className="btn btn--primary" onClick={openLog}>
                {entry ? '✎ Edit diary entry' : '+ Log to diary'}
              </button>
              <a href="#reviews" className="btn btn--ghost btn--on-dark">
                ★ Rate &amp; review
              </a>
              {t.trailerKey && (
                <button className="btn btn--ghost btn--on-dark" onClick={() => setTrailerOpen(true)}>
                  ▶ Trailer
                </button>
              )}
            </div>

            {entry && (
              <div className="diary-badge">
                <span className="diary-badge__dot" />
                In your diary · <StatusBadge status={entry.status} />
                {mediaType === 'tv' && (
                  <span>
                    {entry.episodesWatched}/{entry.totalEpisodes || '?'} episodes
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="container tp-body">
        <div className="tp-main">
          <h2 className="h-label">Synopsis</h2>
          <p className="tp-overview">{t.overview || 'No synopsis available yet.'}</p>
          {t.people.length > 0 && (
            <p className="tp-credit">
              <span>{t.peopleLabel}</span> {t.people.join(', ')}
            </p>
          )}

          {mediaType === 'tv' && t.seasons.length > 0 && (
            <>
              <h2 className="h-label">Seasons</h2>
              <div className="seasons">
                {t.seasons.map((s) => {
                  const mine = entrySeasons.get(s.seasonNumber);
                  const pct = mine && s.episodeCount ? (mine.episodesWatched / s.episodeCount) * 100 : 0;
                  const sp = img(s.posterPath || t.posterPath, 'w154');
                  return (
                    <div key={s.seasonNumber} className="season">
                      {sp ? <img src={sp} alt="" loading="lazy" /> : <div className="season__ph" />}
                      <div>
                        <h3 className="season__name">{s.name}</h3>
                        <p className="season__meta">
                          {s.episodeCount} episodes{s.airDate ? ` · ${s.airDate.slice(0, 4)}` : ''}
                        </p>
                        {user && (
                          <div className="season__progress">
                            <div className="bar">
                              <span style={{ width: `${pct}%` }} />
                            </div>
                            <span>{mine ? `${mine.episodesWatched}/${s.episodeCount}` : 'Not logged'}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {user && (
                <button className="btn btn--dark btn--sm" onClick={openLog}>
                  Update seasons &amp; episodes
                </button>
              )}
            </>
          )}

          {t.cast.length > 0 && (
            <>
              <h2 className="h-label">Cast</h2>
              <div className="cast">
                {t.cast.map((c) => (
                  <div key={`${c.id}-${c.character}`} className="cast__item">
                    {c.profilePath ? (
                      <img src={img(c.profilePath, 'w185')} alt={c.name} loading="lazy" />
                    ) : (
                      <div className="cast__ph">{initials(c.name)}</div>
                    )}
                    <strong>{c.name}</strong>
                    <span>{c.character}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <aside className="tp-side">
          <h2 className="h-label">Details</h2>
          <dl className="facts">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </section>

      <ReviewSection title={t} onSummary={setCommunity} />

      {t.recommendations.length > 0 && (
        <div className="container tp-recs">
          <MediaRow index="↳" title="If you liked this" items={t.recommendations} />
        </div>
      )}

      {logOpen && (
        <JournalModal
          mediaType={mediaType}
          tmdbId={t.id}
          detail={t}
          onClose={() => setLogOpen(false)}
          onSaved={(e) => entryQ.setData(e)}
          onDeleted={() => entryQ.setData(null)}
        />
      )}

      {trailerOpen && (
        <Modal title="Trailer" onClose={() => setTrailerOpen(false)} variant="video">
          <div className="video">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${t.trailerKey}?autoplay=1&rel=0`}
              title={`${t.title} trailer`}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
