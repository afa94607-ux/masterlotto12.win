import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Lock, RefreshCw, Search } from 'lucide-react';
import type { Language, MasterResultsResponse } from '../types';
import { t } from '../i18n/masterStrings';
import { fetchMasterResults } from '../utils/apiConfig';

interface MasterResultsPanelProps {
  lang: Language;
}

type ResultPeriod = 'today' | 'yesterday' | '7d' | 'custom' | 'all';

export const MasterResultsPanel: React.FC<MasterResultsPanelProps> = ({ lang }) => {
  const [period, setPeriod] = useState<ResultPeriod>('today');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [roundId, setRoundId] = useState('');
  const [page, setPage] = useState(1);
  const limit = 20;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<MasterResultsResponse | null>(null);

  const loadResults = useCallback(async () => {
    if (period === 'custom' && (!startDate || !endDate)) return;
    setLoading(true);
    setError(null);
    const res = await fetchMasterResults({
      period,
      startDate: period === 'custom' ? startDate : undefined,
      endDate: period === 'custom' ? endDate : undefined,
      roundId: roundId.trim() || undefined,
      page,
      limit,
    });
    setLoading(false);
    if (!res.ok || !res.data) {
      setError(res.error || 'Failed to load result history.');
      return;
    }
    setData(res.data);
  }, [period, startDate, endDate, roundId, page]);

  useEffect(() => {
    void loadResults();
  }, [loadResults]);

  const total = data?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const results = data?.results || [];

  const colorBadge = (color: string) => {
    if (color === 'red') return 'bg-rose-500/20 text-rose-300 border-rose-500/35';
    if (color === 'green') return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35';
    return 'bg-sky-500/20 text-sky-300 border-sky-500/35';
  };

  return (
    <div className="space-y-4" data-testid="master-results-panel">
      <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-black text-amber-300">
              {t(lang, 'ប្រវត្តិលទ្ធផលឆ្នោតផ្លូវការ', 'Official Lottery Result History')}
            </h2>
            <p className="text-[11px] text-purple-300/80">
              {t(
                lang,
                'មើលលទ្ធផលឆ្នោតផ្លូវការ (សម្រាប់មើលតែប៉ុណ្ណោះ) • Asia/Phnom_Penh',
                'Official settled lottery draws (Read-Only) • Asia/Phnom_Penh'
              )}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-900/60 border border-purple-500/35 text-[11px] font-bold text-purple-200">
            <Lock className="w-3 h-3 text-amber-300" />
            <span>{t(lang, 'មើលតែប៉ុណ្ណោះ (Read-Only)', 'Read-Only')}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-[#1c1545] border border-purple-500/30 rounded-xl px-2.5 py-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-amber-300" />
            <select
              data-testid="results-period-select"
              value={period}
              onChange={(e) => {
                setPeriod(e.target.value as ResultPeriod);
                setPage(1);
              }}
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
              <option value="all" className="bg-[#140f33]">
                {t(lang, 'ទាំងអស់ (All Time)', 'All Time')}
              </option>
              <option value="custom" className="bg-[#140f33]">
                {t(lang, 'កំណត់ថ្ងៃ (Custom Date Range)', 'Custom Date Range')}
              </option>
            </select>
          </div>

          {period === 'custom' && (
            <>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-[#1c1545] border border-purple-500/30 text-xs text-white"
              />
              <span className="text-xs text-purple-300">→</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-[#1c1545] border border-purple-500/30 text-xs text-white"
              />
            </>
          )}

          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-purple-300 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              data-testid="results-round-search"
              value={roundId}
              onChange={(e) => {
                setRoundId(e.target.value);
                setPage(1);
              }}
              placeholder={t(lang, 'ស្វែងរក Round ID (ឧ. 2004#)...', 'Search Round ID...')}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#1c1545] border border-purple-500/30 text-xs text-white focus:outline-none"
            />
          </div>

          <button
            type="button"
            data-testid="results-refresh-btn"
            onClick={() => void loadResults()}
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

      <div className="rounded-2xl bg-[#140f33] border border-purple-500/30 p-4 space-y-3">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[720px]">
            <thead>
              <tr className="border-b border-purple-500/25 text-purple-300 bg-[#1a1340]">
                <th className="py-2.5 px-3">{t(lang, 'កាលបរិច្ឆេទ', 'Date')}</th>
                <th className="py-2.5 px-3">{t(lang, 'ម៉ោង', 'Time')}</th>
                <th className="py-2.5 px-3">Round ID</th>
                <th className="py-2.5 px-3">{t(lang, 'ប្រភេទឆ្នោត', 'Lottery Type')}</th>
                <th className="py-2.5 px-3">{t(lang, 'លទ្ធផលផ្លូវការ', 'Official Winning Result')}</th>
                <th className="py-2.5 px-3 text-center">{t(lang, 'ស្ថានភាព', 'Result Status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-purple-500/15">
              {results.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-purple-300/75">
                    {loading
                      ? t(lang, 'កំពុងទាញយកលទ្ធផល...', 'Loading official results...')
                      : t(lang, 'មិនមានលទ្ធផលឆ្នោតសម្រាប់កាលបរិច្ឆេទនេះទេ។', 'No official results found for this filter.')}
                  </td>
                </tr>
              ) : (
                results.map((r) => (
                  <tr key={r.roundId} data-testid={`result-row-${r.roundId}`} className="hover:bg-purple-900/20">
                    <td className="py-2.5 px-3 font-mono text-purple-200">{r.date || '—'}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-300">{r.time}</td>
                    <td className="py-2.5 px-3 font-mono font-bold text-amber-300">{r.roundId}</td>
                    <td className="py-2.5 px-3 text-purple-200">{r.lotteryType}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-400/40 font-mono font-black text-amber-300">
                          #{r.number} {r.animal}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${colorBadge(r.color)}`}>
                          {r.color}
                        </span>
                        <span className="text-[11px] text-purple-200">
                          {r.size === 'big' ? 'Big (ធំ)' : 'Small (តូច)'} •{' '}
                          {r.parity === 'odd' ? 'Odd (សេស)' : 'Even (គូ)'}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase">
                        {r.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-2 text-xs text-purple-200">
          <span>
            Showing {results.length} of {total} • Page {page} of {totalPages}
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
      </div>
    </div>
  );
};
