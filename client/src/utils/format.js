export const STATUS_LABELS = {
  completed: 'Completed',
  watching: 'Watching',
  on_hold: 'On hold',
  dropped: 'Dropped',
  plan_to_watch: 'Plan to watch',
};

export function fmtRuntime(mins) {
  if (!mins) return null;
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export const fmtDate = (d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  d ? new Date(d).toLocaleDateString(undefined, opts) : '';

export function timeAgo(d) {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  const units = [
    [31536000, 'y'],
    [2592000, 'mo'],
    [604800, 'w'],
    [86400, 'd'],
    [3600, 'h'],
    [60, 'm'],
  ];
  for (const [n, u] of units) if (s >= n) return `${Math.floor(s / n)}${u} ago`;
  return 'just now';
}

export const initials = (name = '?') => (name.trim()[0] || '?').toUpperCase();

export const today = () => new Date().toISOString().slice(0, 10);

export function seasonLabel(n) {
  return n === 0 ? 'SP' : `S${n}`;
}

export function progressText(entry) {
  if (entry.mediaType !== 'tv') return null;
  if (!entry.seasons?.length) return 'No episodes logged yet';
  return entry.seasons.map((s) => `${seasonLabel(s.seasonNumber)} ${s.episodesWatched}/${s.totalEpisodes}`).join('  ·  ');
}

export const pad2 = (n) => String(n).padStart(2, '0');
