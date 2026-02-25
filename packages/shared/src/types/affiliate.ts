export interface Affiliate {
  id: string;
  qrCode: string;
  commissionRate: number;
  isActive: boolean;
  userId: string;
  venueId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AffiliateEarning {
  id: string;
  amount: number;
  createdAt: string;
  affiliateId: string;
  transactionId: string;
}

export interface AffiliateStats {
  totalEarnings: number;
  todayEarnings: number;
  monthEarnings: number;
  totalCustomers: number;
  totalSongs: number;
  earningsByDay: Array<{
    date: string;
    amount: number;
    songs: number;
  }>;
}
