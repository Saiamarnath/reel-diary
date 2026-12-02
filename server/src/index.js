import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import { env, checkEnv } from './config/env.js';
import { connectDB } from './config/db.js';
import { errorHandler, notFound } from './middleware/error.js';
import authRoutes from './routes/auth.js';
import tmdbRoutes from './routes/tmdb.js';
import journalRoutes from './routes/journal.js';
import reviewRoutes from './routes/reviews.js';
import userRoutes from './routes/users.js';

checkEnv();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.set('trust proxy', 1); // Render sits behind a proxy — needed for correct client IPs

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https://image.tmdb.org'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        frameSrc: ['https://www.youtube-nocookie.com', 'https://www.youtube.com'],
        scriptSrc: ["'self'"],
        connectSrc: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    // helmet's default is "no-referrer", but YouTube refuses embeds that don't say which
    // site they're on (player "Error 153"). This sends only our origin, never page paths.
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  })
);
app.use(compression());
app.use(express.json({ limit: '100kb' }));
if (!env.isProd) app.use(morgan('dev'));

if (env.CLIENT_URL) {
  app.use(cors({ origin: env.CLIENT_URL.split(',').map((s) => s.trim()) }));
} else if (!env.isProd) {
  app.use(cors());
}

const limiter = (limit, message) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message },
  });

app.use('/api', limiter(1000, 'Too many requests — slow down a little.'));
app.use('/api/auth', limiter(40, 'Too many login attempts. Try again in 15 minutes.'));

app.get('/api/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));
app.use('/api/auth', authRoutes);
app.use('/api/tmdb', tmdbRoutes);
app.use('/api/journal', journalRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/users', userRoutes);
app.use('/api', notFound);

// Serve the built React app (production / Render)
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(
    express.static(clientDist, {
      index: false,
      maxAge: '1y',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
      },
    })
  );
  app.get('*', (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use(errorHandler);

connectDB()
  .then(() => {
    app.listen(env.PORT, () => {
      console.log(`✓ Reel Diary API on http://localhost:${env.PORT}`);
    });
  })
  .catch((err) => {
    console.error('✖ Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
