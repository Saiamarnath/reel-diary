// Creates server/.env from the example and fills in a random JWT_SECRET.
import fs from 'node:fs';
import crypto from 'node:crypto';

const src = 'server/.env.example';
const dst = 'server/.env';

if (fs.existsSync(dst)) {
  console.log('• server/.env already exists — leaving it untouched.');
} else {
  const secret = crypto.randomBytes(48).toString('hex');
  const text = fs.readFileSync(src, 'utf8').replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${secret}`);
  fs.writeFileSync(dst, text);
  console.log('✓ Created server/.env with a fresh JWT_SECRET.');
}

console.log(`
Next steps
  1. Open server/.env and paste your TMDB key into TMDB_API_KEY
  2. Set MONGODB_URI (Atlas connection string, or keep the default and run: docker compose up -d)
  3. npm run dev   →  http://localhost:5173
`);
