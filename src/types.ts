export type MasterRole = 'MASTER_1' | 'MASTER_2';
export type Language = 'km' | 'en';

export type MasterNavTab =
  | 'dashboard'
  | 'wallet'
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
  usernamePrefix?: string;
  displayName: string;
  role: MasterRole;
  parentMasterId: string | null;
  createdById?: string;
  createdByUsername?: string;
  status: 'active' | 'disabled';
  balance: number;
  mustChangePassword?: boolean;
  canCreateMaster2?: boolean;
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
  usernamePrefix?: string;
  displayName: string;
  parentMasterId: string | null;
  status: 'active' | 'disabled';
  balance: number;
  assignedPlayersCount: number;
  totalPlayerBalances: number;
  lastLogin: string | null;
}

export interface WalletLedgerRow {
  id: string;
  referenceId: string;
  transferKind: string;
  operatorId: string;
  operatorUsername: string;
  operatorRole: string;
  sourceType: string;
  sourceId: string;
  sourceUsername: string;
  targetType: string;
  targetId: string;
  targetUsername: string;
  amount: number;
  sourceBalanceBefore: number | null;
  sourceBalanceAfter: number | null;
  targetBalanceBefore: number | null;
  targetBalanceAfter: number | null;
  note: string;
  status: string;
  timestamp: number;
  dateString: string;
}

export interface WalletSummary {
  balance: number;
  fundsReceivedFromAdmin: number;
  fundsReceived: number;
  fundsTransferredToMaster2: number;
  fundsTransferredToPlayers: number;
  fundsReturned: number;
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
  walletSummary: WalletSummary;
  walletLedger: WalletLedgerRow[];
  players: MasterPlayerRow[];
  subMaster2List: SubMaster2Row[];
  masterRequests: Master2RequestRow[];
  transactions: MasterTransactionRow[];
  bets: MasterBetRow[];
  activities: MasterActivityRow[];
}
