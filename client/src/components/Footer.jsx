import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div>
          <Link to="/" className="logo logo--light">
            Reel<span className="logo__dot">●</span>Diary
          </Link>
          <p className="footer__tag">A quiet place to remember everything you've watched.</p>
        </div>
        <nav className="footer__links">
          <Link to="/discover?type=movie">Films</Link>
          <Link to="/discover?type=tv">Series</Link>
          <Link to="/discover?type=anime">Anime</Link>
          <Link to="/reviews">Reviews</Link>
        </nav>
        <p className="footer__credit">
          Metadata &amp; images from{' '}
          <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">
            TMDB
          </a>
          . This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
      </div>
    </footer>
  );
}
