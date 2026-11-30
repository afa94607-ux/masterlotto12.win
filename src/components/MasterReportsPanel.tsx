import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type {
  Language,
  MasterAccount,
  MasterPlayerReportDetailResponse,
  MasterReportPlayerRow,
  MasterReportsResponse,
  ReportPeriodKey,
} from '../types';
import { t } from '../i18n/masterStrings';
import { fetchMasterPlayerReport, fetchMasterReports } from '../utils/apiConfig';

interface MasterReportsPanelProps {
  master: MasterAccount;
  lang: Language;
}

type SortKey = 'totalWagered' | 'totalWinnings' | 'playerNetWinLoss' | 'ownerNetWinLoss' | 'betsCount';

const formatKhr = (n: number) => `${Math.round(n).toLocaleString()}៛`;
const formatSignedKhr = (n: number) => {
  const rounded = Math.round(n);
  if (rounded > 0) return `+${rounded.toLocaleString()}៛`;
  if (rounded < 0) return `-${Math.abs(rounded).toLocaleString()}៛`;
  return '0៛';
};

export const MasterReportsPanel: React.FC<MasterReportsPanelProps> = ({ master, lang }) => {
  const isMaster1 = master.role === 'MASTER_1';

  const [reportView, setReportView] = useState<'player' | 'owner'>('player');
  const [scope, setScope] = useState<'direct' | 'master2' | 'hierarchy'>(
    isMaster1 ? 'hierarchy' : 'direct'
  );
  const [period, setPeriod] = useState<ReportPeriodKey>('today');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<MasterReportsResponse | null>(null);

  const [sortKey, setSortKey] = useState<SortKey>('totalWagered');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Individual Player Detail Modal
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [playerDetail, setPlayerDetail] = useState<MasterPlayerReportDetailResponse | null>(null);

  const loadReports = useCallback(async () => {
    if (period === 'custom' && (!startDate || !endDate)) {
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetchMasterReports({
      scope: isMaster1 ? scope : 'direct',
      period,
      startDate: period === 'custom' ? startDate : undefined,
      endDate: period === 'custom' ? endDate : undefined,
      search: search.trim() || undefined,
    });
    setLoading(false);
    if (!res.ok || !res.data) {
      setError(res.error || 'Failed to load reports.');
      return;
    }
    setReport(res.data);
    setPage(1);
  }, [isMaster1, scope, period, startDate, endDate, search]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const handleReset = () => {
    setScope(isMaster1 ? 'hierarchy' : 'direct');
    setPeriod('today');
    setStartDate('');
    setEndDate('');
    setSearch('');
    setPage(1);
  };

  const handleToggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const sortedRows = useMemo(() => {
    const rows = [...(report?.byPlayer || [])];
    rows.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      return sortDir === 'desc' ? bv - av : av - bv;
    });
    return rows;
  }, [report, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const pagedRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return sortedRows.slice(start, start + pageSize);
  }, [sortedRows, page]);

  const openPlayerDetail = async (row: MasterReportPlayerRow) => {
    setDetailError(null);
    setDetailLoading(true);
    setPlayerDetail(null);
    const res = await fetchMasterPlayerReport(row.playerId, {
      period,
      startDate: period === 'custom' ? startDate : undefined,
      endDate: period === 'custom' ? endDate : undefined,
    });
    setDetailLoading(false);
    if (!res.ok || !res.data) {
      setDetailError(res.error || 'Failed to load player details.');
      return;
    }
    setPlayerDetail(res.data);
  };

  const summary = report?.summary || {
    totalPlayers: 0,
    totalAcceptedWagers: 0,
    totalPlayerWinnings: 0,
    totalPlayerNetWinLoss: 0,
    totalSettledWagers: 0,
    totalActualPayouts: 0,
    ownerProfit: 0,
    ownerLoss: 0,
    ownerNetWinLoss: 0,
    totalSettledBets: 0,
    pendingBets: 0,
    voidedBets: 0,
  };

  const periodText =
    report?.startDate && report?.endDate
      ? report.startDate === report.endDate
        ? report.startDate
        : `${report.startDate} → ${report.endDate}`
      : t(lang, 'ពេលវេលាទាំងអស់', 'All Time');

  return (
    <div className="space-y-4" data-testid="master-reports-panel">
      {/* Header & Filters */}
      <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-black text-amber-300">
              {t(lang, 'របាយការណ៍ និងវិភាគហិរញ្ញវត្ថុ', 'Reports & Analytics')}
            </h2>
            <p className="text-[11px] text-purple-300/80">
              {reportView === 'owner'
                ? t(
                    lang,
                    'ម៉ោងកម្ពុជា (Asia/Phnom_Penh) • ប្រាក់ចំណេញ/ខាតម្ចាស់ប្រព័ន្ធ = ប្រាក់ភ្នាល់ទូទាត់សុទ្ធ - ប្រាក់សងសរុប (មិនរាប់បញ្ចូល Pending/Void)',
                    'Asia/Phnom_Penh • Owner Net P/L = Valid Settled Stakes - Actual Settled Payouts (Pending & Voided excluded)'
                  )
                : t(
                    lang,
                    'ម៉ោងកម្ពុជា (Asia/Phnom_Penh) • ប្រាក់ឈ្នះ/ចាញ់សុទ្ធរបស់អ្នកលេង = ប្រាក់ឈ្នះសរុប - ប្រាក់ភ្នាល់សុទ្ធ',
                    'Asia/Phnom_Penh • Player Net Win/Loss = Total Winnings - Total Wagered (Pending & Voided excluded)'
                  )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Report Perspective Toggle: Player Win/Loss vs Owner Win/Loss */}
            <div className="inline-flex rounded-xl bg-[#1c1545] border border-amber-400/35 p-1 text-xs">
              <button
                type="button"
                data-testid="report-view-player"
                onClick={() => setReportView('player')}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  reportView === 'player'
                    ? 'bg-purple-600 text-white'
                    : 'text-purple-200 hover:text-white'
                }`}
              >
                {t(lang, 'អ្នកលេង Win/Loss', 'Player Win/Loss')}
              </button>
              <button
                type="button"
                data-testid="report-view-owner"
                onClick={() => setReportView('owner')}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  reportView === 'owner'
                    ? 'bg-amber-500 text-slate-950 font-black'
                    : 'text-purple-200 hover:text-white'
                }`}
              >
                {t(lang, 'ម្ចាស់ប្រព័ន្ធ Owner Win/Loss', 'Owner Win/Loss')}
              </button>
            </div>

            {isMaster1 ? (
              <div className="inline-flex rounded-xl bg-[#1c1545] border border-purple-500/30 p-1 text-xs">
                <button
                  type="button"
                  data-testid="report-scope-direct"
                  onClick={() => setScope('direct')}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    scope === 'direct'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-purple-200 hover:text-white'
                  }`}
                >
                  {t(lang, 'អ្នកលេងផ្ទាល់', 'Direct Players')}
                </button>
                <button
                  type="button"
                  data-testid="report-scope-master2"
                  onClick={() => setScope('master2')}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    scope === 'master2'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-purple-200 hover:text-white'
                  }`}
                >
                  {t(lang, 'Master 2 ក្រោមឱវាទ', 'Subordinate Master 2')}
                </button>
                <button
                  type="button"
                  data-testid="report-scope-hierarchy"
                  onClick={() => setScope('hierarchy')}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    scope === 'hierarchy'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-purple-200 hover:text-white'
                  }`}
                >
                  {t(lang, 'រចនាសម្ព័ន្ធទាំងមូល', 'All My Hierarchy')}
                </button>
              </div>
            ) : (
              <span className="px-3 py-1.5 rounded-xl bg-[#1c1545] border border-purple-500/30 text-xs font-bold text-amber-300">
                {t(lang, 'អ្នកលេងរបស់ Master 2 ផ្ទាល់', 'Assigned Players Only')}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-[#1c1545] border border-purple-500/30 rounded-xl px-2.5 py-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-amber-300" />
            <select
              data-testid="report-period-select"
              value={period}
              onChange={(e) => setPeriod(e.target.value as ReportPeriodKey)}
              className="bg-transparent text-white font-bold focus:outline-none cursor-pointer"
            >
              <option value="today" className="bg-[#140f33]">
                {t(lang, 'ថ្ងៃនេះ (Today)', 'Today')}
              </option>
              <option value="yesterday" className="bg-[#140f33]">
                {t(lang, 'ម្សិលមិញ (Yesterday)', 'Yesterday')}
              </option>
              <option value="7d" className="bg-[#140f33]">
                {t(lang, '៧ ថ្ងៃចុងក្រោយ (Last 7 Days)', 'Last 7 Days')}
              </option>
              <option value="this_month" className="bg-[#140f33]">
                {t(lang, 'ខែនេះ (This Month)', 'This Month')}
              </option>
              <option value="last_month" className="bg-[#140f33]">
                {t(lang, 'ខែមុន (Last Month)', 'Last Month')}
              </option>
              <option value="all" className="bg-[#140f33]">
                {t(lang, 'ទាំងអស់ (All Time)', 'All Time')}
              </option>
              <option value="custom" className="bg-[#140f33]">
                {t(lang, 'កំណត់ថ្ងៃ (Custom Range)', 'Custom Date Range')}
              </option>
            </select>
          </div>

          {period === 'custom' && (
            <>
              <input
                type="date"
                data-testid="report-start-date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-[#1c1545] border border-purple-500/30 text-xs text-white"
              />
              <span className="text-xs text-purple-300">→</span>
              <input
                type="date"
                data-testid="report-end-date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-[#1c1545] border border-purple-500/30 text-xs text-white"
              />
            </>
          )}

          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-purple-300 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              data-testid="report-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(
                lang,
                'ស្វែងរក Nickname, Username ឬ ID...',
                'Search Nickname, Username, or Player ID...'
              )}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#1c1545] border border-purple-500/30 text-xs text-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            data-testid="report-reset-btn"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-900/50 hover:bg-purple-800/60 border border-purple-500/30 text-xs font-bold text-purple-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t(lang, 'កំណត់ឡើងវិញ', 'Reset')}</span>
          </button>

          <button
            type="button"
            data-testid="report-refresh-btn"
            onClick={() => void loadReports()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{t(lang, 'ផ្ទុកឡើងវិញ', 'Refresh')}</span>
          </button>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-200">
            {error}
          </div>
        )}
      </div>

      {/* Summary Report Cards (Player Win/Loss vs Owner Win/Loss) */}
      {reportView === 'owner' ? (
        <div
          className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-8 gap-3"
          data-testid="owner-summary-cards"
        >
          <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5">
            <div className="text-[11px] text-purple-300">
              {t(lang, 'ភ្នាល់ទូទាត់សរុប', 'Total Settled Wagers')}
            </div>
            <div
              data-testid="owner-summary-wagers"
              className="text-lg font-black text-amber-300 mt-1 font-mono"
            >
              {formatKhr(summary.totalSettledWagers)}
            </div>
          </div>
          <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5">
            <div className="text-[11px] text-purple-300">
              {t(lang, 'ប្រាក់សងសរុប', 'Total Actual Payouts')}
            </div>
            <div
              data-testid="owner-summary-payouts"
              className="text-lg font-black text-sky-300 mt-1 font-mono"
            >
              {formatKhr(summary.totalActualPayouts)}
            </div>
          </div>
          <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5">
            <div className="text-[11px] text-purple-300">
              {t(lang, 'ប្រាក់ចំណេញម្ចាស់', 'Owner Profit')}
            </div>
            <div
              data-testid="owner-summary-profit"
              className="text-lg font-black text-emerald-300 mt-1 font-mono"
            >
              +{formatKhr(summary.ownerProfit)}
            </div>
          </div>
          <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5">
            <div className="text-[11px] text-purple-300">
              {t(lang, 'ប្រាក់ខាតម្ចាស់', 'Owner Loss')}
            </div>
            <div
              data-testid="owner-summary-loss"
              className="text-lg font-black text-rose-300 mt-1 font-mono"
            >
              -{formatKhr(summary.ownerLoss)}
            </div>
          </div>
          <div className="rounded-2xl bg-[#140f33] border border-amber-400/40 p-3.5">
            <div className="text-[11px] text-amber-200 font-bold">
              {t(lang, 'ឈ្នះ/ចាញ់សុទ្ធម្ចាស់', 'Owner Net Profit/Loss')}
            </div>
            <div
              data-testid="owner-summary-net"
              className={`text-lg font-black mt-1 font-mono ${
                summary.ownerNetWinLoss >= 0 ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {formatSignedKhr(summary.ownerNetWinLoss)}
            </div>
            <div className="text-[10px] text-purple-300/80">
              {summary.ownerNetWinLoss > 0
                ? t(lang, 'ម្ចាស់ប្រព័ន្ធចំណេញ', 'Owner Profit')
                : summary.ownerNetWinLoss < 0
                  ? t(lang, 'ម្ចាស់ប្រព័ន្ធខាត', 'Owner Loss')
                  : t(lang, 'ស្មើ', 'Even')}
            </div>
          </div>
          <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5">
            <div className="text-[11px] text-purple-300">
              {t(lang, 'វិក្កយបត្រទូទាត់រួច', 'Total Settled Bets')}
            </div>
            <div className="text-lg font-black text-white mt-1 font-mono">
              {summary.totalSettledBets}
            </div>
            <div className="text-[10px] text-purple-300/75">
              Pending: {summary.pendingBets} • Void: {summary.voidedBets}
            </div>
          </div>
          <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5">
            <div className="text-[11px] text-purple-300">
              {t(lang, 'អ្នកលេងសរុប', 'Total Players')}
            </div>
            <div className="text-lg font-black text-white mt-1 font-mono">
              {summary.totalPlayers}
            </div>
          </div>
          <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5">
            <div className="text-[11px] text-purple-300">
              {t(lang, 'រយៈពេលរបាយការណ៍', 'Selected Period')}
            </div>
            <div className="text-xs font-bold text-white mt-1.5 font-mono break-words">
              {periodText}
            </div>
            <div className="text-[10px] text-purple-300/75 mt-0.5">Asia/Phnom_Penh</div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5">
          <div className="text-[11px] text-purple-300">{t(lang, 'អ្នកលេងសរុប', 'Total Players')}</div>
          <div data-testid="report-summary-players" className="text-xl font-black text-white mt-1 font-mono">
            {summary.totalPlayers}
          </div>
        </div>
        <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5">
          <div className="text-[11px] text-purple-300">
            {t(lang, 'ភ្នាល់សុទ្ធសរុប', 'Total Accepted Wagers')}
          </div>
          <div data-testid="report-summary-wagers" className="text-xl font-black text-amber-300 mt-1 font-mono">
            {formatKhr(summary.totalAcceptedWagers)}
          </div>
        </div>
        <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5">
          <div className="text-[11px] text-purple-300">
            {t(lang, 'ប្រាក់ឈ្នះសរុប', 'Total Player Winnings')}
          </div>
          <div data-testid="report-summary-winnings" className="text-xl font-black text-sky-300 mt-1 font-mono">
            {formatKhr(summary.totalPlayerWinnings)}
          </div>
        </div>
        <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5">
          <div className="text-[11px] text-purple-300">
            {t(lang, 'ឈ្នះ/ចាញ់សុទ្ធអ្នកលេង', 'Player Net Win / Loss')}
          </div>
          <div
            data-testid="report-summary-net"
            className={`text-xl font-black mt-1 font-mono ${
              summary.totalPlayerNetWinLoss >= 0 ? 'text-emerald-300' : 'text-rose-300'
            }`}
          >
            {formatSignedKhr(summary.totalPlayerNetWinLoss)}
          </div>
          <div className="text-[10px] text-purple-300/80">
            {summary.totalPlayerNetWinLoss > 0
              ? t(lang, 'អ្នកលេងចំណេញ', 'Player Profit')
              : summary.totalPlayerNetWinLoss < 0
                ? t(lang, 'អ្នកលេងខាត', 'Player Loss')
                : t(lang, 'ស្មើ', 'Even')}
          </div>
        </div>
        <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5">
          <div className="text-[11px] text-purple-300">
            {t(lang, 'វិក្កយបត្រទូទាត់រួច', 'Total Settled Bets')}
          </div>
          <div data-testid="report-summary-settled" className="text-xl font-black text-white mt-1 font-mono">
            {summary.totalSettledBets}
          </div>
        </div>
        <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5">
          <div className="text-[11px] text-purple-300">{t(lang, 'កំពុងរង់ចាំ', 'Pending Bets')}</div>
          <div data-testid="report-summary-pending" className="text-xl font-black text-amber-200 mt-1 font-mono">
            {summary.pendingBets}
          </div>
          <div className="text-[10px] text-purple-300/75">Void/Refund: {summary.voidedBets}</div>
        </div>
        <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-3.5">
          <div className="text-[11px] text-purple-300">{t(lang, 'រយៈពេលរបាយការណ៍', 'Reporting Period')}</div>
          <div className="text-xs font-bold text-white mt-1.5 font-mono break-words">{periodText}</div>
          <div className="text-[10px] text-purple-300/75 mt-0.5">Asia/Phnom_Penh</div>
        </div>
      </div>
      )}

      {/* Individual Player Report Table */}
      <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-white">
            {t(lang, 'របាយការណ៍តាមអ្នកលេងម្នាក់ៗ', 'Individual Player Report')} ({sortedRows.length})
          </h3>
          <span className="text-[11px] text-purple-300">
            {t(lang, 'ចុចលើ View ដើម្បីមើលលម្អិតតាមជុំ', 'Click Details for round-by-round breakdown')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[920px]">
            <thead>
              <tr className="border-b border-purple-500/25 text-purple-300 bg-[#1a1340]">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">{t(lang, 'ឈ្មោះហៅក្រៅ', 'Nickname')}</th>
                <th className="py-2.5 px-3">{t(lang, 'ឈ្មោះគណនី', 'Username')}</th>
                <th className="py-2.5 px-3">Player ID</th>
                <th className="py-2.5 px-3">Parent Master</th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleToggleSort('totalWagered')}
                    className="inline-flex items-center gap-1 cursor-pointer hover:text-white"
                  >
                    <span>{t(lang, 'ភ្នាល់សុទ្ធ', 'Total Wagered')}</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleToggleSort('totalWinnings')}
                    className="inline-flex items-center gap-1 cursor-pointer hover:text-white"
                  >
                    <span>{t(lang, 'ប្រាក់ឈ្នះ', 'Total Winnings')}</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleToggleSort('playerNetWinLoss')}
                    className="inline-flex items-center gap-1 cursor-pointer hover:text-white"
                  >
                    <span>{t(lang, 'អ្នកលេង Net W/L', 'Player Net Win/Loss')}</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right">
                  <button
                    type="button"
                    onClick={() => handleToggleSort('ownerNetWinLoss')}
                    className="inline-flex items-center gap-1 cursor-pointer hover:text-white text-amber-300"
                  >
                    <span>{t(lang, 'ម្ចាស់ Owner Net W/L', 'Owner Net Win/Loss')}</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-center">
                  <button
                    type="button"
                    onClick={() => handleToggleSort('betsCount')}
                    className="inline-flex items-center gap-1 cursor-pointer hover:text-white"
                  >
                    <span>{t(lang, 'ចំនួនភ្នាល់', 'Bets')}</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-2.5 px-3 text-center">{t(lang, 'ស្ថានភាព', 'Status')}</th>
                <th className="py-2.5 px-3 text-center">{t(lang, 'លម្អិត', 'Details')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-500/15">
              {pagedRows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-8 text-center text-purple-300/75">
                    {loading
                      ? t(lang, 'កំពុងទាញយកទិន្នន័យ...', 'Loading report...')
                      : t(lang, 'មិនមានទិន្នន័យអ្នកលេងសម្រាប់លក្ខខណ្ឌនេះទេ។', 'No player records match the selected filters.')}
                  </td>
                </tr>
              ) : (
                pagedRows.map((row, idx) => (
                  <tr
                    key={row.playerId}
                    data-testid={`report-player-row-${row.username}`}
                    className="hover:bg-purple-900/20"
                  >
                    <td className="py-2.5 px-3 font-mono text-purple-300">
                      {(page - 1) * pageSize + idx + 1}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-amber-200">{row.nickname}</td>
                    <td className="py-2.5 px-3 font-bold text-white font-mono">{row.username}</td>
                    <td className="py-2.5 px-3 font-mono text-purple-200">{row.playerId}</td>
                    <td className="py-2.5 px-3 font-mono text-purple-200">{row.parentMasterUsername}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-amber-300 font-bold">
                      {formatKhr(row.totalWagered)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-sky-300 font-bold">
                      {formatKhr(row.totalWinnings)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono font-black ${
                        row.playerNetWinLoss >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {formatSignedKhr(row.playerNetWinLoss)}
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-mono font-black ${
                        row.ownerNetWinLoss >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {formatSignedKhr(row.ownerNetWinLoss)}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-white">
                      {row.betsCount}
                      {row.pendingCount > 0 && (
                        <span className="ml-1 text-[10px] text-amber-300">({row.pendingCount}p)</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          row.status === 'active'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        data-testid={`report-player-details-${row.username}`}
                        onClick={() => void openPlayerDetail(row)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-700/80 hover:bg-purple-600 text-white text-[11px] font-bold cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {sortedRows.length > pageSize && (
          <div className="flex items-center justify-between pt-2 text-xs text-purple-200">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg bg-[#1c1545] border border-purple-500/30 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg bg-[#1c1545] border border-purple-500/30 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Individual Player Detail Modal */}
      {(detailLoading || detailError || playerDetail) && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          data-testid="report-player-detail-modal"
        >
          <div className="w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-2xl bg-[#140f33] border border-amber-400/40 p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-purple-500/25 pb-3">
              <div>
                <h3 className="text-base font-black text-amber-300">
                  {playerDetail
                    ? `${playerDetail.player.nickname} (${playerDetail.player.username} • ${playerDetail.player.id})`
                    : t(lang, 'កំពុងផ្ទុកព័ត៌មានលម្អិត...', 'Loading Player Report...')}
                </h3>
                {playerDetail && (
                  <p className="text-[11px] text-purple-300">
                    Status: {playerDetail.player.status} • Balance: {formatKhr(playerDetail.player.balance)}
                  </p>
                )}
              </div>
              <button
                type="button"
                data-testid="report-detail-close"
                onClick={() => {
                  setPlayerDetail(null);
                  setDetailError(null);
                }}
                className="p-1.5 rounded-lg bg-purple-900/50 text-purple-200 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {detailLoading && (
              <div className="py-8 text-center text-xs text-purple-200">Loading player bets...</div>
            )}
            {detailError && (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 p-3 text-xs text-rose-200">
                {detailError}
              </div>
            )}

            {playerDetail && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                  <div className="rounded-xl bg-[#1c1545] border border-purple-500/25 p-3">
                    <div className="text-purple-300 text-[11px]">Total Wagered</div>
                    <div className="font-mono font-black text-amber-300 text-sm mt-0.5">
                      {formatKhr(playerDetail.totals.totalWagered)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#1c1545] border border-purple-500/25 p-3">
                    <div className="text-purple-300 text-[11px]">Total Winnings</div>
                    <div className="font-mono font-black text-sky-300 text-sm mt-0.5">
                      {formatKhr(playerDetail.totals.totalWinnings)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#1c1545] border border-purple-500/25 p-3">
                    <div className="text-purple-300 text-[11px]">Player Net Win/Loss</div>
                    <div
                      className={`font-mono font-black text-sm mt-0.5 ${
                        playerDetail.totals.playerNetWinLoss >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {formatSignedKhr(playerDetail.totals.playerNetWinLoss)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#1c1545] border border-amber-400/35 p-3">
                    <div className="text-amber-200 text-[11px]">Owner Net Win/Loss</div>
                    <div
                      className={`font-mono font-black text-sm mt-0.5 ${
                        playerDetail.totals.ownerNetWinLoss >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {formatSignedKhr(playerDetail.totals.ownerNetWinLoss)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#1c1545] border border-purple-500/25 p-3">
                    <div className="text-purple-300 text-[11px]">Settled ({periodText})</div>
                    <div className="font-mono font-black text-white text-sm mt-0.5">
                      {playerDetail.totals.settledCount} / {playerDetail.totals.pendingCount}p /{' '}
                      {playerDetail.totals.voidedCount}v
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[740px]">
                    <thead>
                      <tr className="border-b border-purple-500/25 text-purple-300 bg-[#1a1340]">
                        <th className="py-2 px-2.5">Round ID</th>
                        <th className="py-2 px-2.5">Date / Time</th>
                        <th className="py-2 px-2.5">Bet Details</th>
                        <th className="py-2 px-2.5 text-right">Stake</th>
                        <th className="py-2 px-2.5 text-center">Status</th>
                        <th className="py-2 px-2.5 text-center">Result</th>
                        <th className="py-2 px-2.5 text-right">Payout</th>
                        <th className="py-2 px-2.5 text-right">Player P/L</th>
                        <th className="py-2 px-2.5 text-right text-amber-300">Owner P/L</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-500/15">
                      {playerDetail.bets.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="py-6 text-center text-purple-300/75">
                            No bets in this period.
                          </td>
                        </tr>
                      ) : (
                        playerDetail.bets.map((b) => (
                          <tr key={b.id} className="hover:bg-purple-900/20">
                            <td className="py-2 px-2.5 font-mono text-amber-300 font-bold">{b.roundId}</td>
                            <td className="py-2 px-2.5 font-mono text-[11px] text-purple-200">{b.dateTime}</td>
                            <td className="py-2 px-2.5 text-white">{b.betDetails || '—'}</td>
                            <td className="py-2 px-2.5 text-right font-mono">{formatKhr(b.stake)}</td>
                            <td className="py-2 px-2.5 text-center uppercase font-bold text-[10px]">
                              <span
                                className={
                                  b.status === 'won'
                                    ? 'text-emerald-300'
                                    : b.status === 'lost'
                                      ? 'text-rose-300'
                                      : 'text-amber-300'
                                }
                              >
                                {b.status}
                              </span>
                            </td>
                            <td className="py-2 px-2.5 text-center font-mono text-purple-200">
                              {b.resultNumber ? `#${b.resultNumber} ${b.resultAnimal || ''}` : '—'}
                            </td>
                            <td className="py-2 px-2.5 text-right font-mono text-sky-300">
                              {formatKhr(b.payout)}
                            </td>
                            <td
                              className={`py-2 px-2.5 text-right font-mono font-bold ${
                                b.playerNetWinLoss >= 0 ? 'text-emerald-300' : 'text-rose-300'
                              }`}
                            >
                              {formatSignedKhr(b.playerNetWinLoss)}
                            </td>
                            <td
                              className={`py-2 px-2.5 text-right font-mono font-bold ${
                                b.ownerNetWinLoss >= 0 ? 'text-emerald-300' : 'text-rose-300'
                              }`}
                            >
                              {formatSignedKhr(b.ownerNetWinLoss)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
