export default function StatsStrip({ stats, showReviews }) {
  const s = stats || {};
  const items = [
    ['Films', s.movies],
    ['Series', s.shows],
    ['Anime', s.anime],
    ['Episodes', s.episodes],
    ['Hours', s.hours],
  ];
  if (showReviews) items.push(['Reviews', s.reviews]);

  return (
    <div className="stats">
      {items.map(([label, value], i) => (
        <div key={label} className={`stat ${i === items.length - 1 ? 'stat--accent' : ''}`}>
          <span className="stat__value">{stats ? (value ?? 0).toLocaleString() : '··'}</span>
          <span className="stat__label">{label}</span>
        </div>
      ))}
    </div>
  );
}
