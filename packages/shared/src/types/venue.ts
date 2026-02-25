import { SongPricing } from './song.js';

export enum MachineStatus {
  ONLINE = 'ONLINE',
  OFFLINE = 'OFFLINE',
  ERROR = 'ERROR',
  MAINTENANCE = 'MAINTENANCE',
}

export enum DeviceType {
  ANDROID_TV = 'ANDROID_TV',
  RASPBERRY_PI = 'RASPBERRY_PI',
  CHROMECAST = 'CHROMECAST',
}

export enum AlertType {
  OFFLINE = 'OFFLINE',
  AUDIO_FAILURE = 'AUDIO_FAILURE',
  PAYMENT_ERROR = 'PAYMENT_ERROR',
  STORAGE_LOW = 'STORAGE_LOW',
  APP_CRASH = 'APP_CRASH',
}

export interface Venue {
  id: string;
  name: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country: string;
  phone?: string | null;
  isActive: boolean;
  ownerId: string;
  songPricing?: SongPricing | null;
  commissionConfig?: CommissionConfig | null;
  createdAt: string;
  updatedAt: string;
}

export interface Machine {
  id: string;
  name: string;
  deviceType: DeviceType;
  status: MachineStatus;
  lastHeartbeat?: string | null;
  ipAddress?: string | null;
  appVersion?: string | null;
  apiKey?: string;
  isActive: boolean;
  venueId: string;
  venue?: Venue;
  createdAt: string;
  updatedAt: string;
}

export interface MachineAlert {
  id: string;
  type: AlertType;
  message: string;
  isResolved: boolean;
  resolvedAt?: string | null;
  createdAt: string;
  machineId: string;
}

export interface CommissionConfig {
  id: string;
  affiliateRate: number;
  barOwnerRate: number;
  platformRate: number;
  referralBonusRate: number;
  referralBonusMonths: number;
  venueId: string;
}
