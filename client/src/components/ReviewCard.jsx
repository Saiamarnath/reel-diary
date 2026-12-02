import { useState } from 'react';
import { Link } from 'react-router-dom';
import StarRating from './StarRating.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api, img, titleUrl, typeLabel } from '../utils/api.js';
import { initials, timeAgo } from '../utils/format.js';

export default function ReviewCard({ review, showTitle = false, onDelete }) {
  const { user } = useAuth();
  const toast = useToast();
  const [revealed, setRevealed] = useState(!review.containsSpoilers);
  const [likes, setLikes] = useState({ liked: review.likedByMe, count: review.likeCount });
  const author = review.user || { username: 'deleted', displayName: 'Deleted user' };
  const isMine = user && author.username === user.username;
  const poster = img(review.posterPath, 'w185');

  const like = async () => {
    if (!user) return toast('Log in to like reviews', 'error');
    try {
      const d = await api(`/reviews/${review.id}/like`, { method: 'POST' });
      setLikes({ liked: d.liked, count: d.likeCount });
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  return (
    <article className={`review ${showTitle ? 'review--feed' : ''}`}>
      {showTitle && (
        <Link to={titleUrl(review)} className="review__poster">
          {poster ? <img src={poster} alt={review.title} loading="lazy" /> : <div className="card__noposter">{review.title}</div>}
        </Link>
      )}
      <div className="review__main">
        {showTitle && (
          <Link to={titleUrl(review)} className="review__title">
            {review.title} <span>{review.year}</span>
            <em className="review__type">{typeLabel(review)}</em>
          </Link>
        )}
        <div className="review__meta">
          <Link to={`/u/${author.username}`} className="avatar avatar--sm">
            {initials(author.displayName)}
          </Link>
          <Link to={`/u/${author.username}`} className="review__author">
            {author.displayName}
          </Link>
          <StarRating value={review.rating} size={15} />
          <span className="review__date">
            {timeAgo(review.createdAt)}
            {review.edited ? ' · edited' : ''}
          </span>
        </div>

        {review.body && (
          <div className="review__textwrap">
            <p className={`review__text ${revealed ? '' : 'is-hidden'}`}>{review.body}</p>
            {!revealed && (
              <button className="spoiler-btn" onClick={() => setRevealed(true)}>
                Contains spoilers — tap to reveal
              </button>
            )}
          </div>
        )}

        <div className="review__foot">
          <button
            className={`like ${likes.liked ? 'is-liked' : ''}`}
            onClick={like}
            disabled={isMine}
            title={isMine ? 'Your review' : likes.liked ? 'Unlike' : 'Like'}
          >
            ♥ {likes.count}
          </button>
          {isMine && onDelete && (
            <button className="btn btn--text btn--sm btn--danger" onClick={onDelete}>
              Delete
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
