import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container notfound">
      <p className="eyebrow">Error 404 · Reel missing</p>
      <h1>
        This scene was <em>cut.</em>
      </h1>
      <p className="muted">The page you were looking for didn’t make the final edit.</p>
      <Link to="/" className="btn btn--primary">
        Back to the lobby
      </Link>
    </div>
  );
}
