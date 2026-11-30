import React, { useMemo } from 'react';
import { Calendar, CheckCircle2, RefreshCw, RotateCcw } from 'lucide-react';
import type { Language, ReportPeriodKey } from '../types';
import { t } from '../i18n/masterStrings';

export interface DateFilterValue {
  period: ReportPeriodKey;
  year: string;
  month: string;
  day: string;
  startDate: string;
  endDate: string;
}

interface DateFilterBarProps {
  lang: Language;
  value: DateFilterValue;
  availableYears?: number[];
  loading?: boolean;
  compact?: boolean;
  onChange: (next: DateFilterValue) => void;
  onCheckReport: () => void;
  onReset: () => void;
  onRefresh: () => void;
}

const MONTHS = [
  { val: '01', km: 'មករា (01)', en: 'January (01)' },
  { val: '02', km: 'កុម្ភៈ (02)', en: 'February (02)' },
  { val: '03', km: 'មីនា (03)', en: 'March (03)' },
  { val: '04', km: 'មេសា (04)', en: 'April (04)' },
  { val: '05', km: 'ឧសភា (05)', en: 'May (05)' },
  { val: '06', km: 'មិថុនា (06)', en: 'June (06)' },
  { val: '07', km: 'កក្កដា (07)', en: 'July (07)' },
  { val: '08', km: 'សីហា (08)', en: 'August (08)' },
  { val: '09', km: 'កញ្ញា (09)', en: 'September (09)' },
  { val: '10', km: 'តុលា (10)', en: 'October (10)' },
  { val: '11', km: 'វិច្ឆិកា (11)', en: 'November (11)' },
  { val: '12', km: 'ធ្នូ (12)', en: 'December (12)' },
];

export const DateFilterBar: React.FC<DateFilterBarProps> = ({
  lang,
  value,
  availableYears,
  loading = false,
  compact = false,
  onChange,
  onCheckReport,
  onReset,
  onRefresh,
}) => {
  const yearOptions = useMemo(() => {
    const curYear = new Date().getFullYear();
    const set = new Set<number>([curYear, curYear - 1, curYear - 2]);
    for (const y of availableYears || []) {
      if (Number.isFinite(y) && y >= 2020) set.add(y);
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [availableYears]);

  const maxDays = useMemo(() => {
    if (value.month === 'all') return 31;
    const y = value.year !== 'all' ? parseInt(value.year, 10) : new Date().getFullYear();
    const m = parseInt(value.month, 10);
    if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) return 31;
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }, [value.year, value.month]);

  const dayOptions = useMemo(
    () => Array.from({ length: maxDays }, (_, i) => String(i + 1).padStart(2, '0')),
    [maxDays]
  );

  const handleQuickPeriodChange = (nextPeriod: ReportPeriodKey) => {
    onChange({
      ...value,
      period: nextPeriod,
      year: nextPeriod === 'ymd' ? (value.year === 'all' ? String(new Date().getFullYear()) : value.year) : 'all',
      month: nextPeriod === 'ymd' ? value.month : 'all',
      day: nextPeriod === 'ymd' ? value.day : 'all',
    });
  };

  const handleYmdChange = (patch: Partial<Pick<DateFilterValue, 'year' | 'month' | 'day'>>) => {
    const nextYear = patch.year !== undefined ? patch.year : value.year;
    const nextMonth = patch.month !== undefined ? patch.month : value.month;
    let nextDay = patch.day !== undefined ? patch.day : value.day;

    if (nextYear === 'all') {
      onChange({
        ...value,
        period: 'all',
        year: 'all',
        month: 'all',
        day: 'all',
      });
      return;
    }

    if (nextMonth === 'all') {
      nextDay = 'all';
    } else if (nextDay !== 'all') {
      const y = parseInt(nextYear, 10);
      const m = parseInt(nextMonth, 10);
      const validMax = new Date(Date.UTC(y, m, 0)).getUTCDate();
      if (parseInt(nextDay, 10) > validMax) {
        nextDay = String(validMax).padStart(2, '0');
      }
    }

    onChange({
      ...value,
      period: 'ymd',
      year: nextYear,
      month: nextMonth,
      day: nextDay,
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      {/* Quick Period Selector */}
      <div className="flex items-center gap-1.5 bg-[#1c1545] border border-purple-500/30 rounded-xl px-2.5 py-1.5">
        <Calendar className="w-3.5 h-3.5 text-amber-300 shrink-0" />
        <select
          data-testid={compact ? 'overview-period-select' : 'report-period-select'}
          value={value.period}
          onChange={(e) => handleQuickPeriodChange(e.target.value as ReportPeriodKey)}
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
          <option value="ymd" className="bg-[#140f33]">
            {t(lang, 'ឆ្នាំ / ខែ / ថ្ងៃ (Year/Month/Day)', 'Year / Month / Day')}
          </option>
          <option value="custom" className="bg-[#140f33]">
            {t(lang, 'កំណត់ថ្ងៃ (Custom Range)', 'Custom Date Range')}
          </option>
        </select>
      </div>

      {/* Year / Month / Day Selectors */}
      <div className="flex flex-wrap items-center gap-1.5">
        <select
          data-testid={compact ? 'overview-year-select' : 'report-year-select'}
          value={value.year}
          onChange={(e) => handleYmdChange({ year: e.target.value })}
          className="px-2.5 py-1.5 rounded-xl bg-[#1c1545] border border-purple-500/30 text-white font-bold cursor-pointer"
        >
          <option value="all" className="bg-[#140f33]">
            {t(lang, 'ឆ្នាំ: ទាំងអស់', 'Year: All')}
          </option>
          {yearOptions.map((y) => (
            <option key={y} value={String(y)} className="bg-[#140f33]">
              {t(lang, `ឆ្នាំ ${y}`, `Year ${y}`)}
            </option>
          ))}
        </select>

        <select
          data-testid={compact ? 'overview-month-select' : 'report-month-select'}
          value={value.month}
          disabled={value.year === 'all'}
          onChange={(e) => handleYmdChange({ month: e.target.value })}
          className="px-2.5 py-1.5 rounded-xl bg-[#1c1545] border border-purple-500/30 text-white font-bold cursor-pointer disabled:opacity-45"
        >
          <option value="all" className="bg-[#140f33]">
            {t(lang, 'ខែ: ទាំងអស់', 'All Months')}
          </option>
          {MONTHS.map((m) => (
            <option key={m.val} value={m.val} className="bg-[#140f33]">
              {lang === 'km' ? m.km : m.en}
            </option>
          ))}
        </select>

        <select
          data-testid={compact ? 'overview-day-select' : 'report-day-select'}
          value={value.day}
          disabled={value.year === 'all' || value.month === 'all'}
          onChange={(e) => handleYmdChange({ day: e.target.value })}
          className="px-2.5 py-1.5 rounded-xl bg-[#1c1545] border border-purple-500/30 text-white font-bold cursor-pointer disabled:opacity-45"
        >
          <option value="all" className="bg-[#140f33]">
            {t(lang, 'ថ្ងៃ: ទាំងអស់', 'All Days')}
          </option>
          {dayOptions.map((d) => (
            <option key={d} value={d} className="bg-[#140f33]">
              {t(lang, `ថ្ងៃទី ${d}`, `Day ${d}`)}
            </option>
          ))}
        </select>
      </div>

      {/* Custom Date Range */}
      {value.period === 'custom' && (
        <>
          <input
            type="date"
            data-testid={compact ? 'overview-start-date' : 'report-start-date'}
            value={value.startDate}
            onChange={(e) => onChange({ ...value, startDate: e.target.value })}
            className="px-2.5 py-1.5 rounded-xl bg-[#1c1545] border border-purple-500/30 text-white"
          />
          <span className="text-purple-300">→</span>
          <input
            type="date"
            data-testid={compact ? 'overview-end-date' : 'report-end-date'}
            value={value.endDate}
            onChange={(e) => onChange({ ...value, endDate: e.target.value })}
            className="px-2.5 py-1.5 rounded-xl bg-[#1c1545] border border-purple-500/30 text-white"
          />
        </>
      )}

      {/* Check Report / Reset / Refresh */}
      <button
        type="button"
        data-testid={compact ? 'overview-check-btn' : 'report-check-btn'}
        onClick={onCheckReport}
        disabled={loading}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer disabled:opacity-60"
      >
        <CheckCircle2 className="w-3.5 h-3.5" />
        <span>{t(lang, 'ពិនិត្យរបាយការណ៍', 'Check Report')}</span>
      </button>

      <button
        type="button"
        data-testid={compact ? 'overview-reset-btn' : 'report-reset-btn'}
        onClick={onReset}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-purple-900/50 hover:bg-purple-800/60 border border-purple-500/30 font-bold text-purple-200 cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        <span>{t(lang, 'កំណត់ឡើងវិញ', 'Reset')}</span>
      </button>

      <button
        type="button"
        data-testid={compact ? 'overview-refresh-btn' : 'report-refresh-btn'}
        onClick={onRefresh}
        disabled={loading}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black cursor-pointer disabled:opacity-60"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        <span>{t(lang, 'ផ្ទុកឡើងវិញ', 'Refresh')}</span>
      </button>
    </div>
  );
};
