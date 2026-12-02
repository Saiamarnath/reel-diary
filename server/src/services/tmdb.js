import { env } from '../config/env.js';
import { HttpError } from '../utils/http.js';

const BASE = process.env.TMDB_BASE_URL || 'https://api.themoviedb.org/3'; // override only for testing
const TTL = 1000 * 60 * 30; // 30 minutes
const MAX_ENTRIES = 800;
const ANIMATION_GENRE = 16;

/* ── Tiny in-memory cache (keeps us well under TMDB rate limits) ── */
const cache = new Map();
function getCache(key) {
  const hit = cache.get(key);
  if (!hit) return undefined;
  if (Date.now() > hit.exp) {
    cache.delete(key);
    return undefined;
  }
  return hit.value;
}
function setCache(key, value, ttl = TTL) {
  if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value);
  cache.set(key, { value, exp: Date.now() + ttl });
}

/* ── Low-level request ── */
export async function tmdb(pathname, params = {}) {
  const url = new URL(BASE + pathname);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }
  const cacheKey = url.toString();
  const cached = getCache(cacheKey);
  if (cached) return cached;

  const headers = { accept: 'application/json' };
  if (env.TMDB_READ_TOKEN) headers.Authorization = `Bearer ${env.TMDB_READ_TOKEN}`;
  else url.searchParams.set('api_key', env.TMDB_API_KEY);

  // Retry transient network failures (connection resets, DNS hiccups). Some ISPs reset
  // a large share of connections to TMDB, so allow several quick attempts.
  const MAX_ATTEMPTS = 6;
  let res;
  for (let attempt = 1; ; attempt++) {
    try {
      res = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) });
      if (res.status >= 500 && attempt < MAX_ATTEMPTS) throw new Error(`TMDB ${res.status}`);
      break;
    } catch (err) {
      if (attempt >= MAX_ATTEMPTS) {
        console.error(`TMDB request failed (${pathname}):`, err.cause?.code || err.cause?.message || err.message);
        throw new HttpError(502, 'Could not reach TMDB. Try again in a moment.');
      }
      await new Promise((r) => setTimeout(r, 200 * attempt));
    }
  }
  if (res.status === 404) throw new HttpError(404, 'Title not found on TMDB.');
  if (res.status === 401) {
    throw new HttpError(502, 'TMDB rejected the API key — check TMDB_API_KEY / TMDB_READ_TOKEN.');
  }
  if (!res.ok) throw new HttpError(502, `TMDB error (${res.status}).`);

  const data = await res.json();
  setCache(cacheKey, data);
  return data;
}

/* ── Normalisers: give the client one consistent shape ── */
export function isAnime(item) {
  const ids = item.genre_ids || (item.genres || []).map((g) => g.id);
  const japanese = item.original_language === 'ja' || (item.origin_country || []).includes('JP');
  return ids.includes(ANIMATION_GENRE) && japanese;
}

const round1 = (n) => (n ? Math.round(n * 10) / 10 : null);

export function normalizeItem(r, forcedType) {
  const mediaType = r.media_type || forcedType;
  const date = r.release_date || r.first_air_date || '';
  return {
    id: r.id,
    mediaType,
    title: r.title || r.name,
    year: date.slice(0, 4) || null,
    posterPath: r.poster_path || null,
    backdropPath: r.backdrop_path || null,
    overview: r.overview || '',
    voteAverage: round1(r.vote_average),
    isAnime: isAnime(r),
  };
}

function paged(data, forcedType) {
  const results = (data.results || [])
    .filter((r) => ['movie', 'tv'].includes(r.media_type || forcedType))
    .map((r) => normalizeItem(r, forcedType));
  return {
    page: data.page || 1,
    totalPages: Math.min(data.total_pages || 1, 500),
    results,
  };
}

function normalizeDetail(d, mediaType) {
  const date = d.release_date || d.first_air_date || '';
  const crew = d.credits?.crew || [];
  const people =
    mediaType === 'movie'
      ? crew.filter((c) => c.job === 'Director').map((c) => c.name)
      : (d.created_by || []).map((c) => c.name);

  const videos = (d.videos?.results || []).filter((v) => v.site === 'YouTube');
  const trailer =
    videos.find((v) => v.type === 'Trailer' && v.official) ||
    videos.find((v) => v.type === 'Trailer') ||
    videos.find((v) => v.type === 'Teaser') ||
    videos[0];

  const runtime =
    mediaType === 'movie'
      ? d.runtime || null
      : d.episode_run_time?.[0] || d.last_episode_to_air?.runtime || d.next_episode_to_air?.runtime || null;

  const seasons =
    mediaType === 'tv'
      ? (d.seasons || [])
          .map((s) => ({
            seasonNumber: s.season_number,
            name: s.name,
            episodeCount: s.episode_count || 0,
            airDate: s.air_date || null,
            posterPath: s.poster_path || null,
          }))
          // Regular seasons first, "Specials" (season 0) last
          .sort((a, b) => (a.seasonNumber || 1e6) - (b.seasonNumber || 1e6))
      : [];

  return {
    id: d.id,
    mediaType,
    title: d.title || d.name,
    originalTitle: d.original_title || d.original_name,
    tagline: d.tagline || '',
    overview: d.overview || '',
    year: date.slice(0, 4) || null,
    releaseDate: date || null,
    posterPath: d.poster_path || null,
    backdropPath: d.backdrop_path || null,
    genres: (d.genres || []).map((g) => g.name),
    voteAverage: round1(d.vote_average),
    voteCount: d.vote_count || 0,
    runtime,
    status: d.status || null,
    originalLanguage: d.original_language,
    spokenLanguages: (d.spoken_languages || []).map((l) => l.english_name).slice(0, 3),
    isAnime: isAnime(d),
    imdbId: d.external_ids?.imdb_id || d.imdb_id || null,
    people,
    peopleLabel: mediaType === 'movie' ? 'Directed by' : 'Created by',
    cast: (d.credits?.cast || []).slice(0, 14).map((c) => ({
      id: c.id,
      name: c.name,
      character: c.character,
      profilePath: c.profile_path,
    })),
    trailerKey: trailer?.key || null,
    studios: (mediaType === 'tv' ? d.networks : d.production_companies || [])?.slice(0, 3).map((n) => n.name) || [],
    seasons,
    numberOfSeasons: d.number_of_seasons || null,
    numberOfEpisodes: d.number_of_episodes || null,
    recommendations: (d.recommendations?.results || []).slice(0, 14).map((r) => normalizeItem(r, mediaType)),
  };
}

/* ── OMDb (optional) for real IMDb scores ── */
async function getImdbRating(imdbId) {
  if (!env.OMDB_API_KEY || !imdbId) return null;
  const key = `omdb:${imdbId}`;
  const cached = getCache(key);
  if (cached !== undefined) return cached;
  try {
    const url = `https://www.omdbapi.com/?i=${encodeURIComponent(imdbId)}&apikey=${env.OMDB_API_KEY}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    const j = await res.json();
    const value =
      j.Response === 'True' && j.imdbRating && j.imdbRating !== 'N/A'
        ? { rating: j.imdbRating, votes: j.imdbVotes }
        : null;
    setCache(key, value, 1000 * 60 * 60 * 12);
    return value;
  } catch {
    return null;
  }
}

/* ── Public service functions ── */
export async function getDetails(mediaType, id, { withImdb = true } = {}) {
  if (!['movie', 'tv'].includes(mediaType)) throw new HttpError(400, 'mediaType must be movie or tv.');
  const raw = await tmdb(`/${mediaType}/${id}`, {
    append_to_response: 'credits,external_ids,videos,recommendations',
  });
  const detail = normalizeDetail(raw, mediaType);
  detail.imdb = withImdb ? await getImdbRating(detail.imdbId) : null;
  return detail;
}

export async function getTrending(type = 'all', page = 1) {
  const t = ['all', 'movie', 'tv'].includes(type) ? type : 'all';
  const data = await tmdb(`/trending/${t}/week`, { page });
  return paged(data, t === 'all' ? undefined : t);
}

/**
 * type:   movie | tv | anime
 * format: (anime only) tv | movie
 * sort:   popular | top | new
 */
export async function discover({ type = 'movie', sort = 'popular', genre, format = 'tv', page = 1 }) {
  const anime = type === 'anime';
  const media = anime ? (format === 'movie' ? 'movie' : 'tv') : type === 'tv' ? 'tv' : 'movie';
  const dateField = media === 'movie' ? 'primary_release_date' : 'first_air_date';
  const today = new Date().toISOString().slice(0, 10);

  const params = { page, include_adult: false, sort_by: 'popularity.desc' };
  if (sort === 'top') {
    params.sort_by = 'vote_average.desc';
    params['vote_count.gte'] = anime ? 150 : media === 'movie' ? 1000 : 300;
  } else if (sort === 'new') {
    params.sort_by = `${dateField}.desc`;
    params[`${dateField}.lte`] = today;
    params['vote_count.gte'] = anime ? 5 : 20;
  }

  const genres = [];
  if (anime) genres.push(ANIMATION_GENRE);
  if (genre && Number(genre) !== ANIMATION_GENRE) genres.push(genre);
  if (genres.length) params.with_genres = genres.join(','); // comma = AND
  if (anime) params.with_original_language = 'ja';

  const data = await tmdb(`/discover/${media}`, params);
  return paged(data, media);
}

/* ── Search ──
   TMDB matches text literally and ranks loosely, so "ironman" finds obscure titles
   literally called "Ironman" and never "Iron Man" (2008). We fix that by:
     1. also searching spaced-out variants of a single-word query ("iron man"),
        keeping only results whose title matches once spaces/punctuation are ignored;
     2. pulling in the known-for titles of people who match ("robert downey");
     3. re-ranking by title match + popularity + vote count.                      */
const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]/g, '');

function matchScore(r, q) {
  const nq = norm(q);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  let best = 0;
  for (const title of [r.title || r.name, r.original_title || r.original_name]) {
    const nt = norm(title);
    if (!nt) continue;
    const lower = String(title).toLowerCase();
    let s = 0;
    if (nt === nq) s = 1;
    else if (nt.startsWith(nq)) s = 0.8;
    else if (nt.includes(nq)) s = 0.6;
    else if (words.length > 1 && words.every((w) => lower.includes(w))) s = 0.5;
    best = Math.max(best, s);
  }
  return best;
}

function rankScore(r, q, viaPerson = false) {
  const match = viaPerson ? 0.45 : matchScore(r, q);
  const votes = Math.log10(1 + (r.vote_count || 0));
  const pop = Math.log10(1 + (r.popularity || 0));
  return match * 4 + votes * 0.8 + pop * 0.6 + (r.poster_path ? 0.3 : -0.7);
}

/** "ironman" → ["iron man", "iro nman"] — every split leaving ≥3 letters per side. */
function spacedVariants(q) {
  if (/\s/.test(q) || q.length < 6 || q.length > 24) return [];
  const out = [];
  for (let i = 3; i <= q.length - 3; i++) out.push(`${q.slice(0, i)} ${q.slice(i)}`);
  return out;
}

const searchPath = (type) => (type === 'movie' || type === 'tv' ? `/search/${type}` : '/search/multi');

export async function search(query, { type, page = 1 } = {}) {
  const q = String(query || '').trim().slice(0, 100);
  if (!q) return { page: 1, totalPages: 0, results: [] };
  const forced = type === 'movie' || type === 'tv' ? type : undefined;
  const path = searchPath(type);

  const wantType = (r) => {
    const mt = r.media_type || forced;
    if (!['movie', 'tv'].includes(mt)) return false;
    if (forced && mt !== forced) return false;
    if (type === 'anime') return isAnime(r);
    return true;
  };

  // Later pages: plain TMDB order (page 1 already showed the best of pages 1–2)
  if (page > 1) {
    const data = await tmdb(path, { query: q, page: page + 1, include_adult: false });
    const results = (data.results || []).filter(wantType).map((r) => normalizeItem(r, forced));
    return { page, totalPages: Math.max(1, Math.min((data.total_pages || 1) - 1, 499)), results };
  }

  // Page 1: gather candidates from several queries; only the main query must succeed
  const variants = spacedVariants(q);
  const [main, second, ...rest] = await Promise.allSettled([
    tmdb(path, { query: q, page: 1, include_adult: false }),
    tmdb(path, { query: q, page: 2, include_adult: false }),
    ...variants.map((v) => tmdb(path, { query: v, page: 1, include_adult: false })),
  ]);
  if (main.status === 'rejected') throw main.reason;

  const seen = new Map(); // key → { r, score }
  const add = (r, score) => {
    const mt = r.media_type || forced;
    const key = `${mt}-${r.id}`;
    const prev = seen.get(key);
    if (!prev || prev.score < score) seen.set(key, { r: { ...r, media_type: mt }, score });
  };

  for (const res of [main, second]) {
    if (res.status !== 'fulfilled') continue;
    for (const r of res.value.results || []) {
      if (r.media_type === 'person') {
        // Matching people contribute the titles they're known for
        if (matchScore({ name: r.name }, q) >= 0.5 || norm(r.name).includes(norm(q))) {
          for (const k of r.known_for || []) if (wantType(k)) add(k, rankScore(k, q, true));
        }
        continue;
      }
      if (wantType(r)) add(r, rankScore(r, q));
    }
  }
  // Variant results only count if the title really matches the query ignoring spaces
  for (const res of rest) {
    if (res.status !== 'fulfilled') continue;
    for (const r of res.value.results || []) {
      if (wantType(r) && matchScore(r, q) >= 0.6) add(r, rankScore(r, q));
    }
  }

  const results = [...seen.values()]
    .sort((a, b) => b.score - a.score)
    .map(({ r }) => normalizeItem(r, forced));
  const totalPages = Math.max(1, Math.min((main.value.total_pages || 1) - 1, 499));
  return { page: 1, totalPages, results };
}

export async function getGenres(media) {
  const data = await tmdb(`/genre/${media === 'tv' ? 'tv' : 'movie'}/list`);
  return data.genres || [];
}
