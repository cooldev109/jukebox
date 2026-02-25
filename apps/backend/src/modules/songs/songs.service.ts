import prisma from '../../config/database.js';
import { AppError } from '../../utils/AppError.js';
import { getPaginationParams, buildPaginatedResponse } from '../../utils/pagination.js';

export class SongsService {
  async list(query: {
    search?: string;
    artistId?: string;
    genreId?: string;
    page?: string;
    perPage?: string;
    sortBy?: string;
    sortOrder?: string;
  }) {
    const { page, perPage } = getPaginationParams(query);
    const skip = (page - 1) * perPage;

    const where: any = { isActive: true };

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { artist: { name: { contains: query.search, mode: 'insensitive' } } },
      ];
    }

    if (query.artistId) {
      where.artistId = query.artistId;
    }

    if (query.genreId) {
      where.genres = { some: { genreId: query.genreId } };
    }

    const orderBy: any = {};
    const sortBy = query.sortBy || 'title';
    const sortOrder = query.sortOrder || 'asc';

    if (sortBy === 'artist') {
      orderBy.artist = { name: sortOrder };
    } else {
      orderBy[sortBy] = sortOrder;
    }

    const [songs, total] = await Promise.all([
      prisma.song.findMany({
        where,
        orderBy,
        skip,
        take: perPage,
        include: {
          artist: true,
          album: true,
          genres: { include: { genre: true } },
        },
      }),
      prisma.song.count({ where }),
    ]);

    const mapped = songs.map((s) => ({
      ...s,
      genres: s.genres.map((sg) => sg.genre),
    }));

    return buildPaginatedResponse(mapped, total, { page, perPage });
  }

  async get(id: string) {
    const song = await prisma.song.findUnique({
      where: { id },
      include: {
        artist: true,
        album: true,
        genres: { include: { genre: true } },
      },
    });

    if (!song || !song.isActive) throw new AppError(404, 'Song not found');

    return { ...song, genres: song.genres.map((sg) => sg.genre) };
  }

  async create(data: {
    title: string;
    duration: number;
    fileUrl: string;
    videoUrl?: string;
    coverUrl?: string;
    fileSize: number;
    artistId: string;
    albumId?: string;
    genreIds?: string[];
  }) {
    const { genreIds, ...songData } = data;

    const song = await prisma.song.create({
      data: {
        ...songData,
        genres: genreIds
          ? { create: genreIds.map((genreId) => ({ genreId })) }
          : undefined,
      },
      include: {
        artist: true,
        album: true,
        genres: { include: { genre: true } },
      },
    });

    return { ...song, genres: song.genres.map((sg) => sg.genre) };
  }

  async update(id: string, data: Partial<{ title: string; duration: number; fileUrl: string; videoUrl: string; coverUrl: string; fileSize: number }>) {
    const song = await prisma.song.update({
      where: { id },
      data,
      include: { artist: true, album: true, genres: { include: { genre: true } } },
    });

    return { ...song, genres: song.genres.map((sg) => sg.genre) };
  }

  async remove(id: string) {
    await prisma.song.update({ where: { id }, data: { isActive: false } });
  }

  async listArtists(query: { page?: string; perPage?: string; search?: string }) {
    const { page, perPage } = getPaginationParams(query);
    const skip = (page - 1) * perPage;

    const where: any = {};
    if (query.search) {
      where.name = { contains: query.search, mode: 'insensitive' };
    }

    const [artists, total] = await Promise.all([
      prisma.artist.findMany({ where, skip, take: perPage, orderBy: { name: 'asc' } }),
      prisma.artist.count({ where }),
    ]);

    return buildPaginatedResponse(artists, total, { page, perPage });
  }

  async getArtist(id: string) {
    const artist = await prisma.artist.findUnique({
      where: { id },
      include: { songs: { where: { isActive: true }, include: { album: true } } },
    });
    if (!artist) throw new AppError(404, 'Artist not found');
    return artist;
  }

  async listGenres() {
    return prisma.genre.findMany({ orderBy: { name: 'asc' } });
  }

  async songsByGenre(genreId: string, query: { page?: string; perPage?: string }) {
    const { page, perPage } = getPaginationParams(query);
    const skip = (page - 1) * perPage;

    const where = { genres: { some: { genreId } }, isActive: true };

    const [songs, total] = await Promise.all([
      prisma.song.findMany({
        where,
        skip,
        take: perPage,
        include: { artist: true, album: true, genres: { include: { genre: true } } },
        orderBy: { title: 'asc' },
      }),
      prisma.song.count({ where }),
    ]);

    const mapped = songs.map((s) => ({ ...s, genres: s.genres.map((sg) => sg.genre) }));
    return buildPaginatedResponse(mapped, total, { page, perPage });
  }
}

export const songsService = new SongsService();
