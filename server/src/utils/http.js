/** Wraps an async route handler so thrown errors reach the error middleware. */
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const toInt = (value, fallback) => {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
};

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export const pageOf = (value, max = 500) => clamp(toInt(value, 1), 1, max);

/** Mongo filter for the "movie | tv | anime" categories used across the app. */
export function typeFilter(type) {
  if (type === 'anime') return { isAnime: true };
  if (type === 'movie') return { mediaType: 'movie', isAnime: false };
  if (type === 'tv') return { mediaType: 'tv', isAnime: false };
  if (type === 'theater') return { inTheater: true };
  return {};
}
