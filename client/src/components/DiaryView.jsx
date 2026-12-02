import JournalRow from './JournalRow.jsx';
import MediaCard from './MediaCard.jsx';
import Tabs from './Tabs.jsx';
import Loader, { EmptyState } from './Loader.jsx';
import { STATUS_LABELS } from '../utils/format.js';

/* The diary toolbar + list/grid, shared by "My Diary" and public profiles. */

export const DIARY_DEFAULTS = { type: 'all', status: '', sort: 'release_desc', view: 'grid' };

export const DIARY_TYPES = [
  ['all', 'All'],
  ['movie', 'Films'],
  ['tv', 'Series'],
  ['anime', 'Anime'],
  ['theater', 'Theatre'],
];

export const DIARY_SORTS = [
  ['release_desc', 'Release date · newest first'],
  ['release_asc', 'Release date · oldest first'],
  ['imdb', 'IMDb rating · highest first'],
  ['watched', 'Watch date'],
  ['recent', 'Recently updated'],
  ['title', 'Title A–Z'],
];

export function DiaryToolbar({ value, onChange, smallTabs = false }) {
  const { type, status, sort, view } = value;
  return (
    <div className="toolbar">
      <Tabs small={smallTabs} value={type} onChange={(v) => onChange('type', v)} options={DIARY_TYPES} />
      <div className="toolbar__group">
        <select className="input input--select" value={status} onChange={(e) => onChange('status', e.target.value)} aria-label="Status">
          <option value="">Any status</option>
          {Object.entries(STATUS_LABELS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <select className="input input--select" value={sort} onChange={(e) => onChange('sort', e.target.value)} aria-label="Sort">
          {DIARY_SORTS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <Tabs
          small
          value={view}
          onChange={(v) => onChange('view', v)}
          options={[
            ['grid', '▦ Wall'],
            ['list', '☰ Diary'],
          ]}
        />
      </div>
    </div>
  );
}

const gridSubtitle = (e) =>
  e.mediaType === 'tv'
    ? `${e.episodesWatched}/${e.totalEpisodes || '?'} eps · ${STATUS_LABELS[e.status]}`
    : STATUS_LABELS[e.status];

export function DiaryEntries({ list, view, onEdit, empty }) {
  if (list.loading) return <Loader />;
  if (list.error) return <EmptyState title="Couldn’t load the diary">{list.error.message}</EmptyState>;
  if (!list.data?.length) return empty;
  if (view === 'grid') {
    return (
      <div className="grid">
        {list.data.map((e) => (
          <MediaCard key={e.id} item={e} showScore={false} quickAdd={false} subtitle={gridSubtitle(e)} />
        ))}
      </div>
    );
  }
  return (
    <div className="jlist">
      {list.data.map((e) => (
        <JournalRow key={e.id} entry={e} onEdit={onEdit} />
      ))}
    </div>
  );
}
