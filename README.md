# Reel Diary 🎞️

A journal for everything you watch: **films, TV series and anime**. Log what you've seen, tick off the **seasons** you watched and **how many episodes** of each, keep private notes, then **rate and review** titles. Everyone else can read those reviews.

All metadata comes from **TMDB**: posters, backdrops, titles, year, synopsis, cast, trailers, seasons and the IMDb ID. **OMDb** can optionally add real IMDb scores.

**Stack:** React 18 + Vite · Node/Express · MongoDB (Mongoose) · JWT auth · deploys to Render as one service.

---

## Quick start (local)

**You need:** Node 18.17+ and a MongoDB database. For the database, use either a free Atlas cluster or Docker.

```bash
npm install          # installs root, server and client deps in one go
npm run setup        # creates server/.env with a random JWT_SECRET
```

Open **`server/.env`** and fill in:

| Variable | Required | Where to get it |
|---|---|---|
| `TMDB_API_KEY` *or* `TMDB_READ_TOKEN` | ✅ | https://www.themoviedb.org/settings/api (either the v3 key or the v4 read token works) |
| `MONGODB_URI` | ✅ | Atlas: *Connect → Drivers* string. Or keep the default and run `docker compose up -d` |
| `JWT_SECRET` | ✅ | Filled in automatically by `npm run setup` |
| `OMDB_API_KEY` | optional | https://www.omdbapi.com/apikey.aspx (free). Shows IMDb scores |
| `CLIENT_URL` | optional | Only needed if you host the frontend on a separate domain |

Then:

```bash
npm run dev
```

- Web app → http://localhost:5173
- API → http://localhost:5000/api/health

In development, Vite proxies `/api` to Express, so no CORS setup is needed.

### Production build locally

```bash
npm run build && NODE_ENV=production npm start   # → http://localhost:5000
```

---

## Deploy to Render

1. Push this folder to a GitHub repo.
2. Create a free **MongoDB Atlas** M0 cluster. Under *Network Access*, allow `0.0.0.0/0`, since Render's IPs change. Copy the connection string.
3. Render → **New → Blueprint** → choose the repo. `render.yaml` configures everything.
4. When prompted, paste `MONGODB_URI` and `TMDB_API_KEY`, plus `OMDB_API_KEY` if you want IMDb scores. `JWT_SECRET` is generated for you.
5. Deploy. Render will run `npm install && npm run build` and then `npm start`.

**Without a Blueprint:** create a **Web Service** with these settings:
- Build command: `npm install && npm run build`
- Start command: `npm start`
- Add the env vars above in the dashboard, plus `NODE_ENV=production`.

> On the free plan, Render services sleep after 15 minutes without traffic. The first request after that takes about 30 seconds.

---

## Features

- **Discover:** films, series and anime (Japanese animation, as series or films). Sort by popular, top rated or newest, and filter by genre.
- **Search** across everything, with the same type filters.
- **Title pages:** backdrop hero, poster, year, runtime, genres, TMDB score, IMDb link and score, community score, synopsis, director or creators, cast, seasons, trailer, and "if you liked this".
- **Diary (journal)**
  - Movies: watch date, rewatch count, status, private notes, favourite.
  - TV and anime: pick **each season** with a checkbox or a −/+ stepper for **episodes watched**. "Watched everything" fills it in for you, and status updates automatically (Plan to watch → Watching → Completed).
  - List view (diary-style dates) or poster wall. Filter by type and status, and sort.
  - Stats: films, series, anime, total episodes and estimated hours.
- **Reviews:** half-star ratings (½–5), spoiler blur, likes, one review per user per title (editable), a rating histogram, and a community feed.
- **Profiles:** `/u/username` shows bio, stats, favourites, public diary and reviews. Diary notes stay private.
- **Auth:** email or username plus password with bcrypt and a JWT, sent as a Bearer token.

## Project layout

```
reel-diary/
├── package.json          # root scripts: setup, dev, build, start
├── render.yaml           # Render blueprint
├── docker-compose.yml    # optional local MongoDB
├── server/
│   ├── .env.example
│   └── src/
│       ├── index.js              # Express app; also serves client/dist in production
│       ├── config/  env.js db.js
│       ├── middleware/ auth.js error.js
│       ├── models/  User.js JournalEntry.js Review.js
│       ├── routes/  auth.js tmdb.js journal.js reviews.js users.js
│       └── services/tmdb.js      # TMDB + OMDb client with caching & normalisation
└── client/
    ├── index.html  vite.config.js
    └── src/
        ├── App.jsx  main.jsx
        ├── context/ AuthContext ToastContext
        ├── hooks/   useAsync (useAsync, usePaged)
        ├── utils/   api.js format.js
        ├── components/ Navbar Footer MediaCard MediaRow StarRating Modal
        │               JournalModal JournalRow ReviewCard ReviewSection StatsStrip Tabs Loader
        ├── pages/   Home Discover Search TitlePage Journal Reviews Profile Login Register NotFound
        └── styles/global.css     # the whole design system
```

## API reference

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | – | `{username, email, password, displayName?}` → `{token, user}` |
| POST | `/api/auth/login` | – | `{identifier, password}` → `{token, user}` |
| GET | `/api/auth/me` | ✅ | Current user |
| GET | `/api/tmdb/trending?type=all\|movie\|tv` | – | Trending this week |
| GET | `/api/tmdb/discover?type=movie\|tv\|anime&sort=popular\|top\|new&genre=&format=tv\|movie&page=` | – | Browse |
| GET | `/api/tmdb/search?q=&type=&page=` | – | Search |
| GET | `/api/tmdb/genres/:movie\|tv` | – | Genre list |
| GET | `/api/tmdb/:movie\|tv/:id` | – | Full details (+ IMDb score if OMDb key set) |
| GET | `/api/journal?type=&status=&sort=` | ✅ | My diary |
| GET | `/api/journal/stats` | ✅ | My stats |
| GET | `/api/journal/entry/:mediaType/:tmdbId` | ✅ | My entry for a title (or `null`) |
| POST | `/api/journal` | ✅ | Create/update `{tmdbId, mediaType, status, watchedOn, notes, rewatchCount, favorite, seasons:[{seasonNumber, episodesWatched}]}` |
| DELETE | `/api/journal/:id` | ✅ | Remove entry |
| GET | `/api/reviews?tmdbId=&mediaType=&page=` | – | Reviews for a title + average + histogram |
| GET | `/api/reviews/recent?type=&page=` | – | Community feed |
| GET | `/api/reviews/mine/:mediaType/:tmdbId` | ✅ | My review for a title |
| POST | `/api/reviews` | ✅ | Create/update `{tmdbId, mediaType, rating, body, containsSpoilers}` |
| DELETE | `/api/reviews/:id` | ✅ | Delete my review |
| POST | `/api/reviews/:id/like` | ✅ | Toggle like |
| GET | `/api/users/:username` (+ `/journal`, `/reviews`) | – | Public profile |
| PATCH | `/api/users/me` | ✅ | `{displayName, bio}` |

The server fetches titles and episode counts from TMDB when saving, so clients can't fake metadata or log more episodes than a season has.

---

*This product uses the TMDB API but is not endorsed or certified by TMDB.*
