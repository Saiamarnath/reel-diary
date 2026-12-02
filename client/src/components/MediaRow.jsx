import { useRef } from 'react';
import { Link } from 'react-router-dom';
import MediaCard, { CardSkeleton } from './MediaCard.jsx';

export default function MediaRow({ index, title, kicker, to, items, loading, error }) {
  const ref = useRef(null);
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: 'smooth' });

  if (error) return null;
  return (
    <section className="row">
      <header className="section-head">
        <div>
          {index && <span className="section-head__index">{index}</span>}
          <h2>{title}</h2>
          {kicker && <p className="section-head__kicker">{kicker}</p>}
        </div>
        <div className="section-head__actions">
          <button className="arrow" onClick={() => scroll(-1)} aria-label="Scroll left">
            ←
          </button>
          <button className="arrow" onClick={() => scroll(1)} aria-label="Scroll right">
            →
          </button>
          {to && (
            <Link to={to} className="link-more">
              See all
            </Link>
          )}
        </div>
      </header>
      <div className="scroller" ref={ref}>
        {loading
          ? Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />)
          : (items || []).map((item) => <MediaCard key={`${item.mediaType}-${item.id}`} item={item} />)}
      </div>
    </section>
  );
}
