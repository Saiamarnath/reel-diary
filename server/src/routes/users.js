import { Router } from 'express';
import User from '../models/User.js';
import Review, { serializeReview } from '../models/Review.js';
import JournalEntry from '../models/JournalEntry.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { ah, HttpError, pageOf } from '../utils/http.js';
import { computeStats, listEntries } from './journal.js';

const router = Router();

async function findUser(username) {
  const user = await User.findOne({ username: String(username).toLowerCase() });
  if (!user) throw new HttpError(404, 'User not found.');
  return user;
}

router.patch(
  '/me',
  requireAuth,
  ah(async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) throw new HttpError(404, 'User not found.');
    const { displayName, bio } = req.body || {};
    if (typeof displayName === 'string') user.displayName = displayName.trim() || user.username;
    if (typeof bio === 'string') user.bio = bio.trim();
    await user.save();
    res.json({ user: user.toPrivate() });
  })
);

router.get(
  '/:username',
  optionalAuth,
  ah(async (req, res) => {
    const user = await findUser(req.params.username);
    const [stats, reviews, favorites] = await Promise.all([
      computeStats(user._id),
      Review.countDocuments({ user: user._id }),
      JournalEntry.find({ user: user._id, favorite: true }).sort({ updatedAt: -1 }).limit(8),
    ]);
    res.json({
      user: user.toPublic(),
      stats: { ...stats, reviews },
      favorites: favorites.map((f) => f.toClient({ includeNotes: false })),
      isMe: req.user?.id === user._id.toString(),
    });
  })
);

router.get(
  '/:username/journal',
  optionalAuth,
  ah(async (req, res) => {
    const user = await findUser(req.params.username);
    const isMe = req.user?.id === user._id.toString();
    // Diary notes are private — only the owner sees them
    res.json(await listEntries(user._id, req.query, { includeNotes: isMe }));
  })
);

router.get(
  '/:username/reviews',
  optionalAuth,
  ah(async (req, res) => {
    const user = await findUser(req.params.username);
    const page = pageOf(req.query.page, 1000);
    const limit = 12;
    const [docs, total] = await Promise.all([
      Review.find({ user: user._id })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate({ path: 'user', select: 'username displayName' }),
      Review.countDocuments({ user: user._id }),
    ]);
    res.json({
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      total,
      results: docs.map((d) => serializeReview(d, req.user?.id)),
    });
  })
);

export default router;
