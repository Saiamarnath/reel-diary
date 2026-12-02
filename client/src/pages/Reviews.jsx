import { useEffect, useState } from 'react';
import ReviewCard from '../components/ReviewCard.jsx';
import Tabs from '../components/Tabs.jsx';
import Loader, { EmptyState } from '../components/Loader.jsx';
import { usePaged } from '../hooks/useAsync.js';
import { api } from '../utils/api.js';

const TYPES = [
  ['all', 'All'],
  ['movie', 'Films'],
  ['tv', 'Series'],
  ['anime', 'Anime'],
];

export default function Reviews() {
  const [type, setType] = useState('all');
  const list = usePaged((page) => api('/reviews/recent', { params: { page, type: type === 'all' ? '' : type } }), [type]);

  useEffect(() => {
    document.title = 'Community reviews · Reel Diary';
  }, []);

  return (
    <div className="container page page--narrow">
      <header className="page-head">
        <p className="eyebrow">The Review Desk</p>
        <h1>What people are saying.</h1>
        <p className="page-head__lede">Every rating and review on Reel Diary, newest first.</p>
      </header>

      <div className="toolbar">
        <Tabs value={type} onChange={setType} options={TYPES} />
      </div>

      {list.error && <EmptyState title="Couldn’t load reviews">{list.error.message}</EmptyState>}
      <div className="feed">
        {list.items.map((r) => (
          <ReviewCard key={r.id} review={r} showTitle />
        ))}
      </div>
      {list.loading && <Loader />}
      {!list.loading && !list.error && list.items.length === 0 && (
        <EmptyState title="Quiet in here.">No reviews yet in this category — open a title and write the first.</EmptyState>
      )}
      {list.hasMore && !list.loading && (
        <div className="load-more">
          <button className="btn btn--ghost" onClick={list.loadMore}>
            Older reviews
          </button>
        </div>
      )}
    </div>
  );
}
