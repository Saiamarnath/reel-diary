import { Router } from 'express';
import JournalEntry, { STATUSES } from '../models/JournalEntry.js';
import { requireAuth } from '../middleware/auth.js';
import { getDetails } from '../services/tmdb.js';
import { ah, clamp, HttpError, toInt, typeFilter } from '../utils/http.js';

const router = Router();

const SORTS = {
  recent: { updatedAt: -1 },
  watched: { watchedOn: -1, updatedAt: -1 },
  title: { title: 1 },
};

/* Sorts on metadata that older entries may be missing — done in JS so
   entries without a value always go last, whichever direction. */
const releaseKey = (e) => e.releaseDate || (e.year ? `${e.year}-00-00` : null);
const byTitle = (a, b) => a.title.localeCompare(b.title);
function lastIfMissing(ka, kb, cmp) {
  if (ka == null && kb == null) return 0;
  if (ka == null) return 1;
  if (kb == null) return -1;
  return cmp(ka, kb);
}
const META_SORTS = {
  release_desc: (a, b) => lastIfMissing(releaseKey(a), releaseKey(b), (x, y) => y.localeCompare(x)) || byTitle(a, b),
  release_asc: (a, b) => lastIfMissing(releaseKey(a), releaseKey(b), (x, y) => x.localeCompare(y)) || byTitle(a, b),
  imdb: (a, b) =>
    lastIfMissing(a.imdbRating ?? a.tmdbRating, b.imdbRating ?? b.tmdbRating, (x, y) => y - x) || byTitle(a, b),
};

/** Metadata stored on an entry so the diary can sort by release date / rating. */
export function metaFromDetail(detail) {
  const imdb = Number.parseFloat(detail.imdb?.rating);
  return {
    releaseDate: detail.releaseDate || null,
    imdbRating: Number.isFinite(imdb) ? imdb : null,
    tmdbRating: detail.voteAverage ?? null,
    metaCheckedAt: new Date(),
  };
}

/** Fill in release date + ratings for entries saved before those fields existed. */
async function backfillMeta(docs) {
  const missing = docs.filter((d) => !d.metaCheckedAt);
  const queue = [...missing];
  const worker = async () => {
    for (let d = queue.shift(); d; d = queue.shift()) {
      try {
        const detail = await getDetails(d.mediaType, d.tmdbId, { withImdb: true });
        Object.assign(d, metaFromDetail(detail));
        await JournalEntry.updateOne({ _id: d._id }, { $set: metaFromDetail(detail) });
      } catch {
        // TMDB unreachable — leave it for next time; the entry just sorts by year for now
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, missing.length) }, worker));
}

/* Shared helpers (also used by the public profile routes) */
export async function listEntries(userId, query = {}, { includeNotes = true } = {}) {
  const filter = { user: userId, ...typeFilter(query.type) };
  if (STATUSES.includes(query.status)) filter.status = query.status;
  if (query.favorite === 'true') filter.favorite = true;

  const metaSort = META_SORTS[query.sort];
  const docs = await JournalEntry.find(filter)
    .sort(metaSort ? SORTS.title : SORTS[query.sort] || SORTS.recent)
    .limit(1000);

  if (!metaSort) return docs.map((d) => d.toClient({ includeNotes }));
  await backfillMeta(docs);
  return docs.map((d) => d.toClient({ includeNotes })).sort(metaSort);
}

export async function computeStats(userId) {
  const docs = await JournalEntry.find({ user: userId }).select('mediaType isAnime status runtime seasons rewatchCount');
  const stats = { total: docs.length, movies: 0, shows: 0, anime: 0, episodes: 0, minutes: 0, completed: 0, watching: 0, planned: 0 };
  for (const d of docs) {
    if (d.isAnime) stats.anime += 1;
    else if (d.mediaType === 'movie') stats.movies += 1;
    else stats.shows += 1;

    if (d.status === 'completed') stats.completed += 1;
    if (d.status === 'watching') stats.watching += 1;
    if (d.status === 'plan_to_watch') stats.planned += 1;

    if (d.mediaType === 'movie') {
      if (d.status === 'completed') stats.minutes += (d.runtime || 0) * (1 + (d.rewatchCount || 0));
    } else {
      const eps = d.seasons.reduce((sum, s) => sum + (s.episodesWatched || 0), 0);
      stats.episodes += eps;
      stats.minutes += eps * (d.runtime || 0);
    }
  }
  stats.hours = Math.round(stats.minutes / 60);
  return stats;
}

/* ── Routes (all require login) ── */
router.use(requireAuth);

router.get(
  '/',
  ah(async (req, res) => {
    res.json(await listEntries(req.user.id, req.query));
  })
);

router.get(
  '/stats',
  ah(async (req, res) => {
    res.json(await computeStats(req.user.id));
  })
);

router.get(
  '/entry/:mediaType(movie|tv)/:tmdbId(\\d+)',
  ah(async (req, res) => {
    const entry = await JournalEntry.findOne({
      user: req.user.id,
      mediaType: req.params.mediaType,
      tmdbId: Number(req.params.tmdbId),
    });
    res.json(entry ? entry.toClient() : null);
  })
);

/** Create or update the diary entry for a title (one entry per user per title). */
router.post(
  '/',
  ah(async (req, res) => {
    const {
      tmdbId,
      mediaType,
      status = 'completed',
      watchedOn,
      notes = '',
      rewatchCount = 0,
      favorite = false,
      inTheater = false,
      seasons = [],
    } = req.body || {};

    const id = toInt(tmdbId);
    if (!id || !['movie', 'tv'].includes(mediaType)) {
      throw new HttpError(400, 'tmdbId and mediaType (movie | tv) are required.');
    }
    if (!STATUSES.includes(status)) throw new HttpError(400, `status must be one of: ${STATUSES.join(', ')}.`);

    const watchedDate = watchedOn ? new Date(watchedOn) : null;
    if (watchedDate && Number.isNaN(watchedDate.getTime())) throw new HttpError(400, 'Invalid watch date.');

    // Pull metadata from TMDB server-side — never trust titles/episode counts from the client
    const detail = await getDetails(mediaType, id, { withImdb: true });

    let seasonDocs = [];
    if (mediaType === 'tv' && Array.isArray(seasons)) {
      const known = new Map(detail.seasons.map((s) => [s.seasonNumber, s]));
      seasonDocs = seasons
        .map((s) => {
          const meta = known.get(Number(s?.seasonNumber));
          if (!meta) return null;
          return {
            seasonNumber: meta.seasonNumber,
            name: meta.name,
            totalEpisodes: meta.episodeCount,
            episodesWatched: clamp(toInt(s.episodesWatched, 0), 0, meta.episodeCount),
          };
        })
        .filter((s) => s && s.episodesWatched > 0)
        .sort((a, b) => a.seasonNumber - b.seasonNumber);
    }

    const update = {
      title: detail.title,
      posterPath: detail.posterPath,
      backdropPath: detail.backdropPath,
      year: detail.year,
      isAnime: detail.isAnime,
      genres: detail.genres,
      runtime: detail.runtime,
      totalEpisodes: detail.numberOfEpisodes || 0,
      ...metaFromDetail(detail),
      status,
      watchedOn: watchedDate,
      notes: String(notes).slice(0, 2000),
      rewatchCount: clamp(toInt(rewatchCount, 0), 0, 999),
      favorite: Boolean(favorite),
      inTheater: mediaType === 'movie' && Boolean(inTheater),
      seasons: seasonDocs,
    };

    const entry = await JournalEntry.findOneAndUpdate(
      { user: req.user.id, tmdbId: id, mediaType },
      { $set: update },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    res.json(entry.toClient());
  })
);

/** Light list of what's in the diary — lets the UI mark posters as already added. */
router.get(
  '/ids',
  ah(async (req, res) => {
    const docs = await JournalEntry.find({ user: req.user.id }).select('tmdbId mediaType').lean();
    res.json(docs.map((d) => `${d.mediaType}-${d.tmdbId}`));
  })
);

/**
 * One-click "add to diary" for a film: logs it as Completed with no watch date.
 * Never modifies an existing entry, so it can't wipe notes, dates or ratings.
 */
router.post(
  '/quick',
  ah(async (req, res) => {
    const id = toInt(req.body?.tmdbId);
    const mediaType = req.body?.mediaType;
    if (!id || mediaType !== 'movie') throw new HttpError(400, 'Quick add needs a film tmdbId.');

    const existing = await JournalEntry.findOne({ user: req.user.id, tmdbId: id, mediaType });
    if (existing) return res.json({ created: false, entry: existing.toClient() });

    const detail = await getDetails(mediaType, id, { withImdb: true });
    try {
      const entry = await JournalEntry.create({
        user: req.user.id,
        tmdbId: id,
        mediaType,
        title: detail.title,
        posterPath: detail.posterPath,
        backdropPath: detail.backdropPath,
        year: detail.year,
        isAnime: detail.isAnime,
        genres: detail.genres,
        runtime: detail.runtime,
        ...metaFromDetail(detail),
        status: 'completed',
        watchedOn: null,
      });
      res.status(201).json({ created: true, entry: entry.toClient() });
    } catch (err) {
      if (err?.code !== 11000) throw err; // double-click race: someone else just created it
      const entry = await JournalEntry.findOne({ user: req.user.id, tmdbId: id, mediaType });
      res.json({ created: false, entry: entry.toClient() });
    }
  })
);

router.delete(
  '/:id',
  ah(async (req, res) => {
    const entry = await JournalEntry.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!entry) throw new HttpError(404, 'Diary entry not found.');
    res.json({ ok: true });
  })
);

export default router;
