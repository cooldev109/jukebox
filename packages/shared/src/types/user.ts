export enum UserRole {
  ADMIN = 'ADMIN',
  EMPLOYEE = 'EMPLOYEE',
  BAR_OWNER = 'BAR_OWNER',
  CUSTOMER = 'CUSTOMER',
  AFFILIATE = 'AFFILIATE',
}

export interface User {
  id: string;
  email: string;
  phone?: string | null;
  name: string;
  role: UserRole;
  avatarUrl?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserWithWallet extends User {
  wallet?: Wallet | null;
}

export interface Wallet {
  id: string;
  balance: number;
  userId: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  phone?: string;
}

export interface AuthResponse {
  accessToken: string;
  user: UserWithWallet;
}
