import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Loads server/.env for local development. On Render, variables come from the dashboard.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT) || 5000,
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  TMDB_API_KEY: process.env.TMDB_API_KEY,
  TMDB_READ_TOKEN: process.env.TMDB_READ_TOKEN,
  OMDB_API_KEY: process.env.OMDB_API_KEY,
  CLIENT_URL: process.env.CLIENT_URL,
};
env.isProd = env.NODE_ENV === 'production';

export function checkEnv() {
  const missing = [];
  if (!env.MONGODB_URI) missing.push('MONGODB_URI');
  if (!env.JWT_SECRET) missing.push('JWT_SECRET');
  if (!env.TMDB_API_KEY && !env.TMDB_READ_TOKEN) missing.push('TMDB_API_KEY (or TMDB_READ_TOKEN)');

  if (missing.length) {
    console.error(
      `\n✖ Missing environment variables: ${missing.join(', ')}\n` +
        '  Run `npm run setup` in the project root, then fill in server/.env\n'
    );
    process.exit(1);
  }
  if (!env.OMDB_API_KEY) {
    console.warn('ℹ OMDB_API_KEY not set — IMDb scores hidden (IMDb links still shown).');
  }
}
