import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required.'],
      unique: true,
      trim: true,
      lowercase: true,
      minlength: [3, 'Username must be at least 3 characters.'],
      maxlength: [24, 'Username can be at most 24 characters.'],
      match: [/^[a-z0-9_.]+$/, 'Username can only contain letters, numbers, dots and underscores.'],
    },
    displayName: { type: String, trim: true, maxlength: [40, 'Display name is too long.'] },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email.'],
    },
    password: { type: String, required: true, select: false },
    bio: { type: String, maxlength: [280, 'Bio can be at most 280 characters.'], default: '' },
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function toPublic() {
  return {
    id: this._id,
    username: this.username,
    displayName: this.displayName || this.username,
    bio: this.bio,
    createdAt: this.createdAt,
  };
};

userSchema.methods.toPrivate = function toPrivate() {
  return { ...this.toPublic(), email: this.email };
};

export default mongoose.model('User', userSchema);
