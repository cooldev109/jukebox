import { Request, Response, NextFunction } from 'express';
import { songsService } from './songs.service.js';
import { param } from '../../utils/params.js';

export class SongsController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await songsService.list(req.query as any);
      res.json(result);
    } catch (err) { next(err); }
  }

  async get(req: Request, res: Response, next: NextFunction) {
    try {
      const song = await songsService.get(param(req, 'id'));
      res.json({ data: song });
    } catch (err) { next(err); }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const song = await songsService.create(req.body);
      res.status(201).json({ data: song });
    } catch (err) { next(err); }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      const song = await songsService.update(param(req, 'id'), req.body);
      res.json({ data: song });
    } catch (err) { next(err); }
  }

  async remove(req: Request, res: Response, next: NextFunction) {
    try {
      await songsService.remove(param(req, 'id'));
      res.status(204).send();
    } catch (err) { next(err); }
  }

  async listArtists(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await songsService.listArtists(req.query as any);
      res.json(result);
    } catch (err) { next(err); }
  }

  async getArtist(req: Request, res: Response, next: NextFunction) {
    try {
      const artist = await songsService.getArtist(param(req, 'id'));
      res.json({ data: artist });
    } catch (err) { next(err); }
  }

  async listGenres(req: Request, res: Response, next: NextFunction) {
    try {
      const genres = await songsService.listGenres();
      res.json({ data: genres });
    } catch (err) { next(err); }
  }

  async songsByGenre(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await songsService.songsByGenre(param(req, 'id'), req.query as any);
      res.json(result);
    } catch (err) { next(err); }
  }
}

export const songsController = new SongsController();
