import { Link } from 'react-router-dom';
import { img, titleUrl, typeLabel } from '../utils/api.js';
import { STATUS_LABELS, fmtDate, pad2, seasonLabel } from '../utils/format.js';
import TheaterIcon from './TheaterIcon.jsx';

export function StatusBadge({ status }) {
  return <span className={`status status--${status}`}>{STATUS_LABELS[status] || status}</span>;
}

/* ── Stickers shown in place of the date when none was entered ── */
const INK = 'var(--ink)';
const ORANGE = 'var(--orange)';
const PAPER = 'var(--paper)';
const sw = { stroke: INK, strokeWidth: 2.2, strokeLinejoin: 'round', strokeLinecap: 'round' };

const STICKERS = [
  {
    name: 'Popcorn',
    svg: (
      <>
        <circle cx="16" cy="17" r="6" fill={PAPER} {...sw} />
        <circle cx="24" cy="13" r="6.5" fill={PAPER} {...sw} />
        <circle cx="32" cy="17" r="6" fill={PAPER} {...sw} />
        <path d="M10 21h28l-4 21H14z" fill={PAPER} {...sw} />
        <path d="M17.5 21l1.5 21M24 21v21M30.5 21L29 42" stroke={ORANGE} strokeWidth="3.2" />
        <path d="M10 21h28l-4 21H14z" fill="none" {...sw} />
      </>
    ),
  },
  {
    name: 'Film reel',
    svg: (
      <>
        <circle cx="24" cy="24" r="17" fill={ORANGE} {...sw} />
        <circle cx="24" cy="24" r="3" fill={INK} />
        {[0, 72, 144, 216, 288].map((a) => (
          <circle
            key={a}
            cx={24 + 9.5 * Math.cos(((a - 90) * Math.PI) / 180)}
            cy={24 + 9.5 * Math.sin(((a - 90) * Math.PI) / 180)}
            r="4"
            fill={PAPER}
            {...sw}
          />
        ))}
      </>
    ),
  },
  {
    name: 'Ticket',
    svg: (
      <>
        <path
          d="M6 14h36v6a4 4 0 0 0 0 8v6H6v-6a4 4 0 0 0 0-8z"
          fill={ORANGE}
          {...sw}
        />
        <path d="M33 15v18" stroke={PAPER} strokeWidth="2" strokeDasharray="2.5 2.5" />
        <path d="M13 21h14M13 27h10" stroke={PAPER} strokeWidth="2.4" strokeLinecap="round" />
      </>
    ),
  },
  {
    name: 'Clapperboard',
    svg: (
      <>
        <rect x="7" y="20" width="34" height="21" rx="2" fill={INK} {...sw} />
        <path d="M7 13l33-6 1.3 7L8.3 20z" fill={PAPER} {...sw} />
        <path d="M14 11.8l4 6.6M22 10.4l4 6.6M30 9l4 6.6" stroke={INK} strokeWidth="2.6" />
        <path d="M13 28h22M13 34h14" stroke={PAPER} strokeWidth="2" strokeLinecap="round" />
      </>
    ),
  },
  {
    name: '3D glasses',
    svg: (
      <>
        <path d="M5 19h38" {...sw} />
        <rect x="6" y="19" width="15" height="11" rx="3" fill={ORANGE} {...sw} />
        <rect x="27" y="19" width="15" height="11" rx="3" fill="#2f6f8f" {...sw} />
        <path d="M21 23q3-3 6 0" fill="none" {...sw} />
      </>
    ),
  },
  {
    name: 'Star',
    svg: (
      <path
        d="M24 6l5.3 11.2 12.2 1.5-9 8.4 2.4 12.1L24 33.3 13.1 39.2l2.4-12.1-9-8.4 12.2-1.5z"
        fill={ORANGE}
        {...sw}
      />
    ),
  },
];

function hashSeed(seed) {
  const s = String(seed);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

function NoDateSticker({ seed }) {
  const h = hashSeed(seed);
  const sticker = STICKERS[h % STICKERS.length];
  const tilt = ((h >> 4) % 25) - 12; // -12° … +12°
  return (
    <span className="jrow__sticker" title="Date not recorded" style={{ '--tilt': `${tilt}deg` }}>
      <svg viewBox="0 0 48 48" width="44" height="44" role="img" aria-label={sticker.name}>
        {sticker.svg}
      </svg>
    </span>
  );
}

export default function JournalRow({ entry, onEdit }) {
  const d = entry.watchedOn ? new Date(entry.watchedOn) : null;
  const poster = img(entry.posterPath, 'w154');
  const pct = entry.totalEpisodes ? Math.min(100, (entry.episodesWatched / entry.totalEpisodes) * 100) : 0;

  return (
    <article className="jrow">
      <div className="jrow__date" aria-label={d ? fmtDate(d) : 'No date'}>
        {d ? (
          <>
            <span className="jrow__day">{pad2(d.getDate())}</span>
            <span className="jrow__month">{d.toLocaleDateString(undefined, { month: 'short' })}</span>
            <span className="jrow__year">{d.getFullYear()}</span>
          </>
        ) : (
          <NoDateSticker seed={entry.id || entry.tmdbId || entry.title} />
        )}
      </div>

      <Link to={titleUrl(entry)} className="jrow__poster">
        {poster ? <img src={poster} alt={entry.title} loading="lazy" /> : <div className="card__noposter">{entry.title}</div>}
      </Link>

      <div className="jrow__body">
        <div className="jrow__top">
          <Link to={titleUrl(entry)} className="jrow__title">
            {entry.title}
          </Link>
          <span className="jrow__year-inline">{entry.year}</span>
          {entry.inTheater && (
            <span className="jrow__theater" title="Watched in a theatre">
              <TheaterIcon size={24} />
            </span>
          )}
          {entry.favorite && (
            <span className="jrow__fav" title="Favourite">
              ♥
            </span>
          )}
        </div>
        <div className="jrow__tags">
          <span className="tag">{typeLabel(entry)}</span>
          <StatusBadge status={entry.status} />
          {entry.rewatchCount > 0 && <span className="tag">↻ {entry.rewatchCount}× rewatched</span>}
        </div>

        {entry.mediaType === 'tv' && (
          <div className="jrow__progress">
            <div className="bar">
              <span style={{ width: `${pct}%` }} />
            </div>
            <span className="jrow__eps">
              {entry.episodesWatched}/{entry.totalEpisodes || '?'} eps
            </span>
            <div className="jrow__seasons">
              {entry.seasons.map((s) => (
                <span key={s.seasonNumber} className={`sp ${s.episodesWatched >= s.totalEpisodes ? 'sp--full' : ''}`} title={s.name}>
                  {seasonLabel(s.seasonNumber)} {s.episodesWatched}/{s.totalEpisodes}
                </span>
              ))}
            </div>
          </div>
        )}

        {entry.notes && <p className="jrow__notes">“{entry.notes}”</p>}
      </div>

      {onEdit && (
        <button className="btn btn--ghost btn--sm jrow__edit" onClick={() => onEdit(entry)}>
          Edit
        </button>
      )}
    </article>
  );
}
