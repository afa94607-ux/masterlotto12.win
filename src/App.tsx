import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Language, MasterAccount, MasterDashboardDataset } from './types';
import { MasterLoginPage } from './components/MasterLoginPage';
import { MasterDashboardShell } from './components/MasterDashboardShell';
import {
  fetchMasterOverview,
  logoutMasterSession,
  restoreMasterSession,
  setMasterToken,
  type OverviewFilterParams,
} from './utils/apiConfig';

const EMPTY_DATASET: MasterDashboardDataset = {
  summary: {
    totalPlayers: 0,
    activePlayers: 0,
    subordinateMaster2Count: 0,
    totalPlayerBalances: 0,
    authorizedDeposits: 0,
    authorizedWithdrawals: 0,
    bettingTurnover: 0,
    netWinLoss: 0,
  },
  walletSummary: {
    balance: 0,
    fundsReceivedFromAdmin: 0,
    fundsReceived: 0,
    fundsTransferredToMaster2: 0,
    fundsTransferredToPlayers: 0,
    fundsReturned: 0,
  },
  walletLedger: [],
  players: [],
  subMaster2List: [],
  masterRequests: [],
  transactions: [],
  bets: [],
  activities: [],
};

export const App: React.FC = () => {
  const [lang, setLang] = useState<Language>('km');
  const [master, setMaster] = useState<MasterAccount | null>(null);
  const [dataset, setDataset] = useState<MasterDashboardDataset>(EMPTY_DATASET);
  const [checkingSession, setCheckingSession] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const overviewFilterRef = useRef<OverviewFilterParams>({ period: 'all' });

  const loadOverview = useCallback(async (overrideFilter?: OverviewFilterParams) => {
    if (overrideFilter) {
      overviewFilterRef.current = overrideFilter;
    }
    setIsRefreshing(true);
    const res = await fetchMasterOverview(overviewFilterRef.current);
    setIsRefreshing(false);
    if (res.unauthorized) {
      setMasterToken(null);
      setMaster(null);
      setDataset(EMPTY_DATASET);
      setOverviewError(null);
      return;
    }
    if (res.ok && res.dataset) {
      if (res.master) setMaster(res.master);
      setDataset(res.dataset);
      setOverviewError(null);
    } else if (!res.ok) {
      setOverviewError(res.error || 'Failed to load dashboard data from backend.');
    }
  }, []);

  useEffect(() => {
    if (!master) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadOverview();
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [master, loadOverview]);

  useEffect(() => {
    let active = true;
    restoreMasterSession().then(async (restored) => {
      if (!active) return;
      if (restored) {
        setMaster(restored);
        await loadOverview();
      }
      setCheckingSession(false);
    });
    return () => {
      active = false;
    };
  }, [loadOverview]);

  const handleToggleLang = () => setLang((prev) => (prev === 'km' ? 'en' : 'km'));

  const handleLoginSuccess = async (loggedInMaster: MasterAccount) => {
    setMaster(loggedInMaster);
    await loadOverview();
  };

  const handleLogout = async () => {
    await logoutMasterSession();
    setMaster(null);
    setDataset(EMPTY_DATASET);
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-[#09071a] text-purple-200 flex items-center justify-center text-sm">
        Loading Master Portal...
      </div>
    );
  }

  if (!master) {
    return (
      <MasterLoginPage
        lang={lang}
        onToggleLang={handleToggleLang}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  return (
    <MasterDashboardShell
      master={master}
      dataset={dataset}
      lang={lang}
      isRefreshing={isRefreshing}
      overviewError={overviewError}
      onRefresh={loadOverview}
      onToggleLang={handleToggleLang}
      onLogout={handleLogout}
    />
  );
};

export default App;
