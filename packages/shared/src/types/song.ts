export interface Song {
  id: string;
  title: string;
  duration: number;
  fileUrl: string;
  videoUrl?: string | null;
  coverUrl?: string | null;
  fileSize: number;
  isActive: boolean;
  artistId: string;
  artist: Artist;
  albumId?: string | null;
  album?: Album | null;
  genres?: Genre[];
  createdAt: string;
  updatedAt: string;
}

export interface Artist {
  id: string;
  name: string;
  imageUrl?: string | null;
}

export interface Album {
  id: string;
  title: string;
  coverUrl?: string | null;
  year?: number | null;
  artistId: string;
}

export interface Genre {
  id: string;
  name: string;
}

export interface SongPricing {
  id: string;
  basePrice: number;
  skipQueuePrice: number;
  venueId: string;
}
