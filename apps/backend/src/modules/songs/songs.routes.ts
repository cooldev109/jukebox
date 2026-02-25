import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { UserRole } from '@jukebox/shared';
import { validate } from '../../middleware/validate.js';
import { songsController } from './songs.controller.js';
import { createSongSchema, searchSongsSchema } from './songs.validation.js';

const router = Router();

router.get('/', authenticate, validate(searchSongsSchema), (req, res, next) => songsController.list(req, res, next));
router.get('/artists', authenticate, (req, res, next) => songsController.listArtists(req, res, next));
router.get('/genres', authenticate, (req, res, next) => songsController.listGenres(req, res, next));
router.get('/genres/:id/songs', authenticate, (req, res, next) => songsController.songsByGenre(req, res, next));
router.get('/artists/:id', authenticate, (req, res, next) => songsController.getArtist(req, res, next));
router.get('/:id', authenticate, (req, res, next) => songsController.get(req, res, next));
router.post('/', authenticate, authorize(UserRole.ADMIN), validate(createSongSchema), (req, res, next) => songsController.create(req, res, next));
router.patch('/:id', authenticate, authorize(UserRole.ADMIN), (req, res, next) => songsController.update(req, res, next));
router.delete('/:id', authenticate, authorize(UserRole.ADMIN), (req, res, next) => songsController.remove(req, res, next));

export default router;
