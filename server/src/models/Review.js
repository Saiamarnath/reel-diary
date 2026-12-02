import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tmdbId: { type: Number, required: true },
    mediaType: { type: String, enum: ['movie', 'tv'], required: true },

    title: { type: String, required: true },
    posterPath: String,
    year: String,
    isAnime: { type: Boolean, default: false },

    rating: {
      type: Number,
      required: [true, 'A star rating is required.'],
      min: [0.5, 'Rating must be at least half a star.'],
      max: [5, 'Rating can be at most 5 stars.'],
    },
    body: { type: String, maxlength: [5000, 'Reviews can be at most 5000 characters.'], default: '' },
    containsSpoilers: { type: Boolean, default: false },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

reviewSchema.index({ user: 1, tmdbId: 1, mediaType: 1 }, { unique: true });
reviewSchema.index({ tmdbId: 1, mediaType: 1, createdAt: -1 });
reviewSchema.index({ createdAt: -1 });

export function serializeReview(doc, viewerId) {
  const o = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const likes = o.likes || [];
  const user = o.user && o.user.username ? o.user : null;
  return {
    id: o._id,
    user: user ? { username: user.username, displayName: user.displayName || user.username } : null,
    tmdbId: o.tmdbId,
    mediaType: o.mediaType,
    title: o.title,
    posterPath: o.posterPath,
    year: o.year,
    isAnime: o.isAnime,
    rating: o.rating,
    body: o.body,
    containsSpoilers: o.containsSpoilers,
    likeCount: likes.length,
    likedByMe: viewerId ? likes.some((l) => l.toString() === viewerId) : false,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    edited: new Date(o.updatedAt) - new Date(o.createdAt) > 60_000,
  };
}

export default mongoose.model('Review', reviewSchema);
