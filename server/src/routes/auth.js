import { Router } from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { ah, HttpError } from '../utils/http.js';

const router = Router();

router.post(
  '/register',
  ah(async (req, res) => {
    const { username, email, password, displayName } = req.body || {};
    if (typeof username !== 'string' || typeof email !== 'string') {
      throw new HttpError(400, 'Username and email are required.');
    }
    if (typeof password !== 'string' || password.length < 8) {
      throw new HttpError(400, 'Password must be at least 8 characters.');
    }
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      email,
      password: hash,
      displayName: typeof displayName === 'string' && displayName.trim() ? displayName : username,
    });
    res.status(201).json({ token: signToken(user), user: user.toPrivate() });
  })
);

router.post(
  '/login',
  ah(async (req, res) => {
    const { identifier, password } = req.body || {};
    if (typeof identifier !== 'string' || typeof password !== 'string' || !identifier || !password) {
      throw new HttpError(400, 'Enter your email or username and your password.');
    }
    const id = identifier.trim().toLowerCase();
    const user = await User.findOne(id.includes('@') ? { email: id } : { username: id }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new HttpError(401, 'Incorrect email/username or password.');
    }
    res.json({ token: signToken(user), user: user.toPrivate() });
  })
);

router.get(
  '/me',
  requireAuth,
  ah(async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) throw new HttpError(401, 'Account not found.');
    res.json({ user: user.toPrivate() });
  })
);

export default router;
