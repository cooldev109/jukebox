import { Song } from './song.js';

export enum QueueStatus {
  WAITING = 'WAITING',
  PLAYING = 'PLAYING',
  PLAYED = 'PLAYED',
  SKIPPED = 'SKIPPED',
  CANCELLED = 'CANCELLED',
}

export interface QueueItem {
  id: string;
  position: number;
  status: QueueStatus;
  isSkipQueue: boolean;
  playedAt?: string | null;
  createdAt: string;
  songId: string;
  song: Song;
  machineId: string;
  userId: string;
  user: { id: string; name: string };
}

export interface QueueUpdatedEvent {
  queue: QueueItem[];
}

export interface QueueSongAddedEvent {
  item: QueueItem;
}

export interface PlayerPlayNextEvent {
  item: QueueItem;
}
