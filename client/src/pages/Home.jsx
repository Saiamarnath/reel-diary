import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import MediaRow from '../components/MediaRow.jsx';
import ReviewCard from '../components/ReviewCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { api, img, titleUrl } from '../utils/api.js';

const MARQUEE = ['Films', 'Series', 'Anime', 'Seasons', 'Episodes', 'Ratings', 'Reviews', 'Rewatches'];

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState('');

  useEffect(() => {
    document.title = 'Reel Diary — your watch journal';
  }, []);

  const trending = useAsync(() => api('/tmdb/trending', { params: { type: 'all' } }), []);
  const anime = useAsync(() => api('/tmdb/discover', { params: { type: 'anime', sort: 'popular' } }), []);
  const films = useAsync(() => api('/tmdb/discover', { params: { type: 'movie', sort: 'top' } }), []);
  const series = useAsync(() => api('/tmdb/discover', { params: { type: 'tv', sort: 'popular' } }), []);
  const reviews = useAsync(() => api('/reviews/recent', { params: { limit: 6 } }), []);

  const heroPosters = (trending.data?.results || []).filter((x) => x.posterPath).slice(0, 3);

  const submit = (e) => {
    e.preventDefault();
    if (q.trim()) navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <div className="home">
      <section className="hero container">
        <div className="hero__copy">
          <p className="eyebrow">Vol. 01 — A journal for the screen</p>
          <h1 className="hero__title">
            Remember every <em>frame</em> you’ve ever loved.
          </h1>
          <p className="hero__lede">
            Log the films, series and anime you’ve watched — down to the exact season and episode. Rate them, write about
            them, and see what everyone else thought.
          </p>
          <form className="hero__search" onSubmit={submit}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="What did you watch last?" aria-label="Search titles" />
            <button className="btn btn--primary">Find it</button>
          </form>
          <div className="hero__ctas">
            {user ? (
              <Link to="/journal" className="btn btn--dark">
                Open my diary →
              </Link>
            ) : (
              <Link to="/register" className="btn btn--dark">
                Start your diary — it’s free
              </Link>
            )}
            <Link to="/discover" className="btn btn--ghost">
              Browse titles
            </Link>
          </div>
        </div>

        <div className="hero__stack" aria-hidden={heroPosters.length === 0}>
          {heroPosters.map((p, i) => (
            <Link key={p.id} to={titleUrl(p)} className={`hero__poster hero__poster--${i}`}>
              <img src={img(p.posterPath, 'w342')} alt={p.title} />
              <span className="hero__ticket">
                Nº {String(i + 1).padStart(3, '0')} · {p.title}
              </span>
            </Link>
          ))}
          <div className="hero__sun" />
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee__track">
          {[...MARQUEE, ...MARQUEE, ...MARQUEE, ...MARQUEE].map((w, i) => (
            <span key={i}>
              {w} <b>✦</b>
            </span>
          ))}
        </div>
      </div>

      <div className="container home__rows">
        <MediaRow index="01" title="Trending this week" kicker="What everyone’s pressing play on" items={trending.data?.results} loading={trending.loading} error={trending.error} />
        <MediaRow index="02" title="Anime in rotation" kicker="The most-watched Japanese animation right now" to="/discover?type=anime" items={anime.data?.results} loading={anime.loading} error={anime.error} />
        <MediaRow index="03" title="Films that endure" kicker="The highest-rated cinema on record" to="/discover?type=movie&sort=top" items={films.data?.results} loading={films.loading} error={films.error} />
        <MediaRow index="04" title="Series worth the binge" kicker="Popular shows to lose a weekend to" to="/discover?type=tv" items={series.data?.results} loading={series.loading} error={series.error} />

        {trending.error && (
          <div className="callout callout--warn">
            <strong>Couldn’t load titles.</strong> {trending.error.message} — check that TMDB_API_KEY is set in server/.env.
          </div>
        )}

        <section className="row">
          <header className="section-head">
            <div>
              <span className="section-head__index">05</span>
              <h2>Fresh from the community</h2>
              <p className="section-head__kicker">The latest reviews from Reel Diary members</p>
            </div>
            <div className="section-head__actions">
              <Link to="/reviews" className="link-more">
                All reviews
              </Link>
            </div>
          </header>
          {reviews.data?.results?.length ? (
            <div className="review-grid">
              {reviews.data.results.map((r) => (
                <ReviewCard key={r.id} review={r} showTitle />
              ))}
            </div>
          ) : (
            !reviews.loading && <p className="muted">No reviews yet. Find something you’ve watched and write the first one.</p>
          )}
        </section>
      </div>
    </div>
  );
}
