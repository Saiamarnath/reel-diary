import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { initials } from '../utils/format.js';
import {
  addRecentSearch,
  clearRecentSearches,
  getRecentSearches,
  onRecentSearchesChange,
  removeRecentSearch,
} from '../utils/recentSearches.js';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [recent, setRecent] = useState(getRecentSearches);
  const [active, setActive] = useState(-1);
  const inputRef = useRef(null);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  // Empty the box whenever the user moves to another page
  useEffect(() => {
    setQ('');
    setFocused(false);
    inputRef.current?.blur();
  }, [location.pathname]);

  useEffect(() => onRecentSearchesChange(() => setRecent(getRecentSearches())), []);

  // Recent searches, narrowed to ones containing what's typed so far
  const needle = q.trim().toLowerCase();
  const suggestions = needle ? recent.filter((s) => s.toLowerCase().includes(needle) && s.toLowerCase() !== needle) : recent;
  const showRecent = focused && suggestions.length > 0;

  useEffect(() => setActive(-1), [q, focused]);

  const go = (text) => {
    const t = text.trim();
    if (!t) return;
    addRecentSearch(t);
    setQ(''); // the search page shows the query in its own big box
    setFocused(false);
    inputRef.current?.blur();
    navigate(`/search?q=${encodeURIComponent(t)}`);
  };

  const submit = (e) => {
    e.preventDefault();
    go(active >= 0 && suggestions[active] ? suggestions[active] : q);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      setFocused(false);
      inputRef.current?.blur();
    } else if (showRecent && e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (i + 1) % suggestions.length);
    } else if (showRecent && e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
    }
  };

  const clearText = () => {
    setQ('');
    inputRef.current?.focus();
  };

  return (
    <header className="nav">
      <div className="container nav__inner">
        <Link to="/" className="logo" aria-label="Reel Diary home">
          Reel<span className="logo__dot">●</span>Diary
        </Link>

        <button
          className={`nav__toggle ${open ? 'is-open' : ''}`}
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          <span />
          <span />
        </button>

        <div className={`nav__panel ${open ? 'is-open' : ''}`}>
          <nav className="nav__links">
            <NavLink to="/discover">Discover</NavLink>
            <NavLink to="/reviews">Reviews</NavLink>
            {user && <NavLink to="/journal">My Diary</NavLink>}
          </nav>

          <form className="nav__search" onSubmit={submit} role="search">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onKeyDown={onKeyDown}
              placeholder="Search films, series, anime…"
              aria-label="Search"
              role="combobox"
              aria-expanded={showRecent}
              aria-controls="recent-searches"
              aria-autocomplete="list"
              aria-activedescendant={active >= 0 ? `recent-${active}` : undefined}
              autoComplete="off"
            />
            {q && (
              <button
                type="button"
                className="nav__search-clear"
                onMouseDown={(e) => e.preventDefault()}
                onClick={clearText}
                aria-label="Clear search"
                title="Clear"
              >
                ×
              </button>
            )}

            {showRecent && (
              // preventDefault on mousedown keeps the input focused while clicking inside
              <div className="recent" onMouseDown={(e) => e.preventDefault()}>
                <div className="recent__head">
                  <span>Recent searches</span>
                  <button type="button" className="recent__clear-all" onClick={clearRecentSearches}>
                    Clear all
                  </button>
                </div>
                <ul id="recent-searches" role="listbox" aria-label="Recent searches">
                  {suggestions.map((s, i) => (
                    <li
                      key={s}
                      id={`recent-${i}`}
                      role="option"
                      aria-selected={i === active}
                      className={`recent__item${i === active ? ' is-active' : ''}`}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => go(s)}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="12" cy="12" r="8.5" />
                        <path d="M12 7.5V12l3 2" />
                      </svg>
                      <span className="recent__text">{s}</span>
                      <button
                        type="button"
                        className="recent__remove"
                        aria-label={`Remove “${s}” from recent searches`}
                        title="Remove"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeRecentSearch(s);
                        }}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </form>

          <div className="nav__user">
            {user ? (
              <>
                <Link to={`/u/${user.username}`} className="nav__me" title="Your profile">
                  <span className="avatar avatar--sm">{initials(user.displayName)}</span>
                  <span className="nav__name">{user.displayName}</span>
                </Link>
                <button
                  className="btn btn--text btn--sm"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn--text btn--sm">
                  Log in
                </Link>
                <Link to="/register" className="btn btn--dark btn--sm">
                  Start a diary
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
