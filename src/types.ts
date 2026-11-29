export type MasterRole = 'MASTER_1' | 'MASTER_2';
export type Language = 'km' | 'en';

export type MasterNavTab =
  | 'dashboard'
  | 'players'
  | 'master2'
  | 'deposits'
  | 'withdrawals'
  | 'bets'
  | 'reports'
  | 'activity'
  | 'profile';

export interface MasterAccount {
  id: string;
  username: string;
  displayName: string;
  role: MasterRole;
  parentMasterId: string | null;
  createdById?: string;
  createdByUsername?: string;
  status: 'active' | 'disabled';
  createdAt: string;
  lastLogin: string | null;
}

export interface MasterPlayerRow {
  id: string;
  username: string;
  displayName: string;
  phone?: string;
  status: 'active' | 'disabled';
  balance: number;
  betsCount7d: number;
  createdAt: string;
  lastLogin: string | null;
  parentMasterId?: string | null;
  parentMasterRole?: MasterRole | null;
  createdById?: string | null;
  createdByRole?: string | null;
  createdByUsername?: string | null;
}

export interface SubMaster2Row {
  id: string;
  username: string;
  displayName: string;
  parentMasterId: string | null;
  status: 'active' | 'disabled';
  assignedPlayersCount: number;
  totalPlayerBalances: number;
  lastLogin: string | null;
}

export interface Master2RequestRow {
  id: string;
  targetUsername: string;
  displayName: string;
  note: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface MasterTransactionRow {
  id: string;
  playerId?: string;
  adminId?: string;
  adminUsername?: string;
  referenceId?: string;
  userName: string;
  type: 'deposit' | 'withdrawal' | 'adjustment';
  amount: number;
  method: string;
  status: 'pending' | 'approved' | 'rejected';
  timestamp: number;
  timeString: string;
  dateString?: string;
  note?: string;
}

export interface MasterBetRow {
  id: string;
  roundId: string;
  playerId?: string;
  username?: string;
  time: string;
  bets?: { label: string; amount: number; won: boolean; payout: number }[];
  totalStake: number;
  totalPayout: number;
  netProfit: number;
  status: 'won' | 'lost' | 'pending' | 'refunded' | 'voided';
}

export interface MasterActivityRow {
  id: string;
  actorId: string;
  actorUsername: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface MasterDashboardDataset {
  summary: {
    totalPlayers: number;
    activePlayers: number;
    subordinateMaster2Count: number;
    totalPlayerBalances: number;
    authorizedDeposits: number;
    authorizedWithdrawals: number;
    bettingTurnover: number;
    netWinLoss: number;
  };
  players: MasterPlayerRow[];
  subMaster2List: SubMaster2Row[];
  masterRequests: Master2RequestRow[];
  transactions: MasterTransactionRow[];
  bets: MasterBetRow[];
  activities: MasterActivityRow[];
}
