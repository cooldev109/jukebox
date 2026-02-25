import { z } from 'zod';

export const searchSongsSchema = z.object({
  query: z.object({
    search: z.string().optional(),
    artistId: z.string().uuid().optional(),
    genreId: z.string().uuid().optional(),
    page: z.string().optional(),
    perPage: z.string().optional(),
    sortBy: z.enum(['title', 'artist', 'createdAt']).optional(),
    sortOrder: z.enum(['asc', 'desc']).optional(),
  }).optional(),
});

export const createSongSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(200),
    duration: z.number().int().positive(),
    fileUrl: z.string().url(),
    videoUrl: z.string().url().optional(),
    coverUrl: z.string().url().optional(),
    fileSize: z.number().int().positive(),
    artistId: z.string().uuid(),
    albumId: z.string().uuid().optional(),
    genreIds: z.array(z.string().uuid()).optional(),
  }),
});
