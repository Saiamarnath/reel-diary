import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import JournalRow from '../components/JournalRow.jsx';
import MediaCard from '../components/MediaCard.jsx';
import ReviewCard from '../components/ReviewCard.jsx';
import StatsStrip from '../components/StatsStrip.jsx';
import Tabs from '../components/Tabs.jsx';
import Loader, { EmptyState, ErrorState } from '../components/Loader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAsync, usePaged } from '../hooks/useAsync.js';
import { api } from '../utils/api.js';
import { fmtDate, initials } from '../utils/format.js';

function EditProfile({ user, onDone }) {
  const toast = useToast();
  const { setUser } = useAuth();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [bio, setBio] = useState(user.bio || '');
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const d = await api('/users/me', { method: 'PATCH', body: { displayName, bio } });
      setUser(d.user);
      toast('Profile updated');
      onDone(d.user);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="profile-edit" onSubmit={save}>
      <div className="field">
        <label htmlFor="pe-name">Display name</label>
        <input id="pe-name" className="input" maxLength={40} value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="pe-bio">Bio</label>
        <textarea id="pe-bio" className="input" rows="3" maxLength={280} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Favourite director? Comfort anime? Tell people." />
      </div>
      <div className="row-actions">
        <button type="button" className="btn btn--text btn--sm" onClick={() => onDone()}>
          Cancel
        </button>
        <button className="btn btn--primary btn--sm" disabled={busy}>
          Save
        </button>
      </div>
    </form>
  );
}

function ProfileDiary({ username }) {
  const [type, setType] = useState('all');
  const list = useAsync(() => api(`/users/${username}/journal`, { params: { type: type === 'all' ? '' : type } }), [username, type]);
  return (
    <>
      <div className="toolbar">
        <Tabs
          small
          value={type}
          onChange={setType}
          options={[
            ['all', 'All'],
            ['movie', 'Films'],
            ['tv', 'Series'],
            ['anime', 'Anime'],
          ]}
        />
      </div>
      {list.loading ? (
        <Loader />
      ) : !list.data?.length ? (
        <EmptyState title="Nothing logged here yet." />
      ) : (
        <div className="jlist">
          {list.data.map((e) => (
            <JournalRow key={e.id} entry={e} />
          ))}
        </div>
      )}
    </>
  );
}

function ProfileReviews({ username }) {
  const list = usePaged((page) => api(`/users/${username}/reviews`, { params: { page } }), [username]);
  return (
    <>
      <div className="feed">
        {list.items.map((r) => (
          <ReviewCard key={r.id} review={r} showTitle />
        ))}
      </div>
      {list.loading && <Loader />}
      {!list.loading && list.items.length === 0 && <EmptyState title="No reviews yet." />}
      {list.hasMore && !list.loading && (
        <div className="load-more">
          <button className="btn btn--ghost" onClick={list.loadMore}>
            More
          </button>
        </div>
      )}
    </>
  );
}

export default function Profile() {
  const { username } = useParams();
  const prof = useAsync(() => api(`/users/${username}`), [username]);
  const [tab, setTab] = useState('diary');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    setTab('diary');
    setEditing(false);
  }, [username]);

  useEffect(() => {
    if (prof.data) document.title = `${prof.data.user.displayName} (@${prof.data.user.username}) · Reel Diary`;
  }, [prof.data]);

  if (prof.loading) return <Loader full />;
  if (prof.error) return <ErrorState error={prof.error} />;

  const { user, stats, favorites, isMe } = prof.data;

  return (
    <div className="container page">
      <header className="profile-head">
        <span className="avatar avatar--xl">{initials(user.displayName)}</span>
        <div className="profile-head__info">
          <p className="eyebrow">@{user.username} · diarist since {fmtDate(user.createdAt, { month: 'long', year: 'numeric' })}</p>
          <h1>{user.displayName}</h1>
          {editing ? (
            <EditProfile
              user={user}
              onDone={(u) => {
                setEditing(false);
                if (u) prof.setData((d) => ({ ...d, user: { ...d.user, ...u } }));
              }}
            />
          ) : (
            <p className="profile-head__bio">{user.bio || (isMe ? 'Add a bio so people know your taste.' : '')}</p>
          )}
        </div>
        {isMe && !editing && (
          <button className="btn btn--ghost btn--sm" onClick={() => setEditing(true)}>
            Edit profile
          </button>
        )}
      </header>

      <StatsStrip stats={stats} showReviews />

      {favorites.length > 0 && (
        <section className="favs">
          <h2 className="h-label">Favourites</h2>
          <div className="grid grid--favs">
            {favorites.map((f) => (
              <MediaCard key={f.id} item={f} showScore={false} quickAdd={false} />
            ))}
          </div>
        </section>
      )}

      <div className="profile-tabs">
        <Tabs
          value={tab}
          onChange={setTab}
          options={[
            ['diary', `Diary · ${stats.total}`],
            ['reviews', `Reviews · ${stats.reviews}`],
          ]}
        />
      </div>

      {tab === 'diary' ? <ProfileDiary username={user.username} /> : <ProfileReviews username={user.username} />}
    </div>
  );
}
