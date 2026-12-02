import { Router } from 'express';
import { ah, pageOf, toInt } from '../utils/http.js';
import { discover, getDetails, getGenres, getTrending, search } from '../services/tmdb.js';

const router = Router();

// Let browsers/CDNs cache TMDB data for a few minutes
router.use((_req, res, next) => {
  res.set('Cache-Control', 'public, max-age=300');
  next();
});

router.get(
  '/trending',
  ah(async (req, res) => {
    res.json(await getTrending(req.query.type, pageOf(req.query.page)));
  })
);

router.get(
  '/discover',
  ah(async (req, res) => {
    const { type, sort, format } = req.query;
    res.json(
      await discover({ type, sort, format, genre: toInt(req.query.genre, undefined), page: pageOf(req.query.page) })
    );
  })
);

router.get(
  '/search',
  ah(async (req, res) => {
    res.json(await search(req.query.q, { type: req.query.type, page: pageOf(req.query.page) }));
  })
);

router.get(
  '/genres/:media',
  ah(async (req, res) => {
    res.json(await getGenres(req.params.media));
  })
);

router.get(
  '/:mediaType(movie|tv)/:id(\\d+)',
  ah(async (req, res) => {
    res.json(await getDetails(req.params.mediaType, Number(req.params.id)));
  })
);

export default router;
