import { AlertTriangle, SearchCheck } from 'lucide-react';
import { useEmsStore } from '@/store/useEmsStore';

export function AlertBanner({
  flaggedCount,
  counts,
}: {
  flaggedCount: number;
  counts: { total: number; hosp: number; resp: number; crit: number; anom: number };
}) {
  const { alertThresholds, setActiveTab } = useEmsStore();

  return (
    <section className="bg-gradient-to-r from-rose-950 via-red-900 to-slate-900 text-white rounded-xl shadow-md p-4 border border-red-700/70 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="flex items-start sm:items-center gap-3">
        <div className="bg-red-500/20 border border-red-400/50 p-2 rounded-xl shrink-0">
          <AlertTriangle className="w-5 h-5 text-amber-300" />
        </div>
        <div>
          <div className="text-xs sm:text-sm font-bold flex flex-wrap items-center gap-2">
            <span>🚨 特殊與極端個案主動警示中心</span>
            <span className="bg-red-600 text-white text-xs font-extrabold px-2.5 py-0.5 rounded-full">
              偵測到 {flaggedCount.toLocaleString()} 件警示案件
            </span>
          </div>
          <p className="text-[11px] sm:text-xs text-rose-200 mt-0.5">
            跑最久(≥{alertThresholds.totalMissionMin}分): {counts.total} 件 ｜ 醫院滯留(≥
            {alertThresholds.hospitalTurnaroundMin}分): {counts.hosp} 件 ｜ 反應過長(≥
            {alertThresholds.responseMin}分): {counts.resp} 件 ｜ 四大急重症: {counts.crit} 件 ｜ 時序異常:{' '}
            {counts.anom} 件
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setActiveTab('alerts')}
        className="bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold px-4 py-2 rounded-lg shadow transition flex items-center gap-1.5 cursor-pointer shrink-0 self-start lg:self-auto"
      >
        <SearchCheck className="w-4 h-4" />
        <span>檢視與自訂警示條件</span>
      </button>
    </section>
  );
}
