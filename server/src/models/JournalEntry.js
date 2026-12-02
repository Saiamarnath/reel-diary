import mongoose from 'mongoose';

export const STATUSES = ['completed', 'watching', 'on_hold', 'dropped', 'plan_to_watch'];

const seasonSchema = new mongoose.Schema(
  {
    seasonNumber: { type: Number, required: true, min: 0 },
    name: String,
    episodesWatched: { type: Number, min: 0, default: 0 },
    totalEpisodes: { type: Number, min: 0, default: 0 },
  },
  { _id: false }
);

const journalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tmdbId: { type: Number, required: true },
    mediaType: { type: String, enum: ['movie', 'tv'], required: true },

    // Snapshot of TMDB metadata so the diary renders without extra API calls
    title: { type: String, required: true },
    posterPath: String,
    backdropPath: String,
    year: String,
    isAnime: { type: Boolean, default: false },
    genres: [String],
    runtime: Number, // movie runtime, or average episode length for TV (minutes)
    totalEpisodes: { type: Number, default: 0 },
    releaseDate: { type: String, default: null }, // 'YYYY-MM-DD' (first air date for TV)
    imdbRating: { type: Number, default: null }, // from OMDb, 0–10
    tmdbRating: { type: Number, default: null },
    metaCheckedAt: Date, // when releaseDate / ratings were last fetched

    // The user's diary data
    status: { type: String, enum: STATUSES, default: 'completed' },
    watchedOn: Date,
    rewatchCount: { type: Number, min: 0, default: 0 },
    notes: { type: String, maxlength: [2000, 'Notes can be at most 2000 characters.'], default: '' },
    favorite: { type: Boolean, default: false },
    inTheater: { type: Boolean, default: false }, // watched on the big screen
    seasons: [seasonSchema],
  },
  { timestamps: true }
);

journalSchema.index({ user: 1, tmdbId: 1, mediaType: 1 }, { unique: true });

journalSchema.virtual('episodesWatched').get(function episodesWatched() {
  return (this.seasons || []).reduce((sum, s) => sum + (s.episodesWatched || 0), 0);
});

journalSchema.methods.toClient = function toClient({ includeNotes = true } = {}) {
  return {
    id: this._id,
    tmdbId: this.tmdbId,
    mediaType: this.mediaType,
    title: this.title,
    posterPath: this.posterPath,
    backdropPath: this.backdropPath,
    year: this.year,
    isAnime: this.isAnime,
    genres: this.genres,
    runtime: this.runtime,
    // TMDB's episode count excludes specials (season 0). Once any specials are logged,
    // count them in the total too, so the progress reads 81/81 rather than 81/63.
    totalEpisodes:
      (this.totalEpisodes || 0) +
      ((this.seasons || []).find((s) => s.seasonNumber === 0 && s.episodesWatched > 0)?.totalEpisodes || 0),
    releaseDate: this.releaseDate || null,
    imdbRating: this.imdbRating ?? null,
    tmdbRating: this.tmdbRating ?? null,
    status: this.status,
    watchedOn: this.watchedOn,
    rewatchCount: this.rewatchCount,
    notes: includeNotes ? this.notes : '',
    favorite: this.favorite,
    inTheater: Boolean(this.inTheater),
    seasons: [...(this.seasons || [])]
      .map((s) => ({
        seasonNumber: s.seasonNumber,
        name: s.name,
        episodesWatched: s.episodesWatched,
        totalEpisodes: s.totalEpisodes,
      }))
      .sort((a, b) => a.seasonNumber - b.seasonNumber),
    episodesWatched: this.episodesWatched,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export default mongoose.model('JournalEntry', journalSchema);
