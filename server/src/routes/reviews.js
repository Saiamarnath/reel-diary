import { Router } from 'express';
import Review, { serializeReview } from '../models/Review.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { getDetails } from '../services/tmdb.js';
import { ah, clamp, HttpError, pageOf, toInt, typeFilter } from '../utils/http.js';

const router = Router();
const POPULATE = { path: 'user', select: 'username displayName' };

/** Reviews for one title, with average + rating histogram. */
router.get(
  '/',
  optionalAuth,
  ah(async (req, res) => {
    const tmdbId = toInt(req.query.tmdbId);
    const { mediaType } = req.query;
    if (!tmdbId || !['movie', 'tv'].includes(mediaType)) {
      throw new HttpError(400, 'tmdbId and mediaType are required.');
    }
    const page = pageOf(req.query.page, 1000);
    const limit = 10;
    const match = { tmdbId, mediaType };

    const [docs, total, buckets] = await Promise.all([
      Review.find(match).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate(POPULATE),
      Review.countDocuments(match),
      Review.aggregate([{ $match: match }, { $group: { _id: '$rating', n: { $sum: 1 } } }]),
    ]);

    const histogram = Array.from({ length: 10 }, (_, i) => ({ rating: (i + 1) / 2, count: 0 }));
    let sum = 0;
    let count = 0;
    for (const b of buckets) {
      const idx = Math.round(b._id * 2) - 1;
      if (histogram[idx]) histogram[idx].count = b.n;
      sum += b._id * b.n;
      count += b.n;
    }

    res.json({
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      total,
      average: count ? Math.round((sum / count) * 100) / 100 : null,
      histogram,
      results: docs.map((d) => serializeReview(d, req.user?.id)),
    });
  })
);

/** Community feed — latest reviews across all titles. */
router.get(
  '/recent',
  optionalAuth,
  ah(async (req, res) => {
    const page = pageOf(req.query.page, 1000);
    const limit = clamp(toInt(req.query.limit, 20), 1, 30);
    const filter = typeFilter(req.query.type);
    const [docs, total] = await Promise.all([
      Review.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate(POPULATE),
      Review.countDocuments(filter),
    ]);
    res.json({
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      total,
      results: docs.map((d) => serializeReview(d, req.user?.id)),
    });
  })
);

router.get(
  '/mine/:mediaType(movie|tv)/:tmdbId(\\d+)',
  requireAuth,
  ah(async (req, res) => {
    const doc = await Review.findOne({
      user: req.user.id,
      mediaType: req.params.mediaType,
      tmdbId: Number(req.params.tmdbId),
    }).populate(POPULATE);
    res.json(doc ? serializeReview(doc, req.user.id) : null);
  })
);

/** Create or update your review for a title. */
router.post(
  '/',
  requireAuth,
  ah(async (req, res) => {
    const { tmdbId, mediaType, rating, body = '', containsSpoilers = false } = req.body || {};
    const id = toInt(tmdbId);
    if (!id || !['movie', 'tv'].includes(mediaType)) {
      throw new HttpError(400, 'tmdbId and mediaType are required.');
    }
    const r = Number(rating);
    if (!(r >= 0.5 && r <= 5) || !Number.isInteger(r * 2)) {
      throw new HttpError(400, 'Rating must be between ½ and 5 stars, in half-star steps.');
    }

    const detail = await getDetails(mediaType, id, { withImdb: false });
    const doc = await Review.findOneAndUpdate(
      { user: req.user.id, tmdbId: id, mediaType },
      {
        $set: {
          title: detail.title,
          posterPath: detail.posterPath,
          year: detail.year,
          isAnime: detail.isAnime,
          rating: r,
          body: String(body).trim().slice(0, 5000),
          containsSpoilers: Boolean(containsSpoilers),
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).populate(POPULATE);

    res.json(serializeReview(doc, req.user.id));
  })
);

router.delete(
  '/:id',
  requireAuth,
  ah(async (req, res) => {
    const doc = await Review.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!doc) throw new HttpError(404, 'Review not found.');
    res.json({ ok: true });
  })
);

/** Toggle a like on someone else's review. */
router.post(
  '/:id/like',
  requireAuth,
  ah(async (req, res) => {
    const review = await Review.findById(req.params.id).select('user likes');
    if (!review) throw new HttpError(404, 'Review not found.');
    if (review.user.toString() === req.user.id) throw new HttpError(400, "You can't like your own review.");

    const liked = review.likes.some((l) => l.toString() === req.user.id);
    await Review.updateOne(
      { _id: review._id },
      liked ? { $pull: { likes: req.user.id } } : { $addToSet: { likes: req.user.id } }
    );
    res.json({ liked: !liked, likeCount: review.likes.length + (liked ? -1 : 1) });
  })
);

export default router;
