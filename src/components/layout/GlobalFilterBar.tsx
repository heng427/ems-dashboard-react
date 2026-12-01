import { useMemo } from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import { TIME_SLOT_ORDER } from '@/constants/alertDefaults';
import { useEmsStore } from '@/store/useEmsStore';
import { compareDayStr, compareMonthStr, compareYearStr } from '@/utils/normalizer';

export function GlobalFilterBar() {
  const { normalizedCases, filters, setFilter, resetFilters } = useEmsStore();

  const options = useMemo(() => {
    const years = Array.from(new Set(normalizedCases.map((d) => d.year))).sort(compareYearStr);
    const months = Array.from(new Set(normalizedCases.map((d) => d.month))).sort(compareMonthStr);
    const days = Array.from(new Set(normalizedCases.map((d) => d.day))).sort(compareDayStr);
    const branches = Array.from(new Set(normalizedCases.map((d) => d.branch))).sort();
    const diseases = Array.from(new Set(normalizedCases.map((d) => d.disease))).sort();
    return { years, months, days, branches, diseases };
  }, [normalizedCases]);

  return (
    <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800 shrink-0">
          <Filter className="w-4 h-4 text-red-600" />
          <span>全域連動篩選：</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-8 gap-2 flex-grow">
          <select
            value={filters.year}
            onChange={(e) => setFilter('year', e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 font-medium text-slate-700 outline-none"
          >
            <option value="ALL">🗓️ 所有年份</option>
            {options.years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            value={filters.month}
            onChange={(e) => setFilter('month', e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 font-medium text-slate-700 outline-none"
          >
            <option value="ALL">📅 所有月份 (1-12月)</option>
            {options.months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={filters.day}
            onChange={(e) => setFilter('day', e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 font-medium text-slate-700 outline-none"
          >
            <option value="ALL">📆 所有日期 (日)</option>
            {options.days.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={filters.timeSlot}
            onChange={(e) => setFilter('timeSlot', e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 font-medium text-slate-700 outline-none"
          >
            <option value="ALL">⏰ 所有時段 (24H)</option>
            {TIME_SLOT_ORDER.filter((s) => s !== '時段未詳').map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>

          <select
            value={filters.branch}
            onChange={(e) => setFilter('branch', e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 font-medium text-slate-700 outline-none"
          >
            <option value="ALL">🚒 所有分隊 (全大隊)</option>
            {options.branches.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            value={filters.disease}
            onChange={(e) => setFilter('disease', e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 font-medium text-slate-700 outline-none"
          >
            <option value="ALL">🩺 所有急救原因</option>
            {options.diseases.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={filters.keyword}
            onChange={(e) => setFilter('keyword', e.target.value)}
            placeholder="🔍 搜尋地點/醫院/姓名..."
            className="w-full text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 text-slate-700 outline-none"
          />

          <button
            type="button"
            onClick={resetFilters}
            className="w-full bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold py-2 px-2.5 rounded-lg transition flex items-center justify-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            重設條件
          </button>
        </div>
      </div>
    </section>
  );
}
