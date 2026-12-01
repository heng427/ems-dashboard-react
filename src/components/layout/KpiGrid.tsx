import { Flame, HeartCrack, MapPin, Siren, Timer, UserX } from 'lucide-react';
import type { NormalizedCase } from '@/types/ems';
import { calcAvg, getTopEntry } from '@/utils/stats';

export function KpiGrid({
  filteredCases,
  totalCount,
}: {
  filteredCases: NormalizedCase[];
  totalCount: number;
}) {
  const n = filteredCases.length;
  const pctTotal = totalCount ? ((n / totalCount) * 100).toFixed(1) : '0';

  const topBranch = getTopEntry(filteredCases, (d) => d.branch);
  const ohcaCases = filteredCases.filter((d) => d.isOhca);
  const roscCount = ohcaCases.filter((d) => d.isRosc).length;
  const roscRate = ohcaCases.length ? ((roscCount / ohcaCases.length) * 100).toFixed(1) : '0';

  const avgResp = calcAvg(filteredCases.map((d) => d.responseMin));
  const avgHosp = calcAvg(filteredCases.map((d) => d.hospitalTurnaroundMin));

  const nonTrans = filteredCases.filter((d) => d.transportStatus === '未送醫/拒送').length;
  const nonTransPct = n ? ((nonTrans / n) * 100).toFixed(1) : '0';

  const topHotspot = getTopEntry(
    filteredCases.filter((d) => d.locationClean !== '未註明地點'),
    (d) => d.locationClean
  );

  return (
    <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
      <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-l-4 border-l-blue-600">
        <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
          <span>篩選唯一案件數</span>
          <Siren className="w-4 h-4 text-blue-600" />
        </div>
        <div className="text-2xl font-bold text-slate-900">{n.toLocaleString()}</div>
        <div className="text-[11px] text-slate-400 mt-1">佔全體 {pctTotal}%</div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-l-4 border-l-red-600">
        <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
          <span>最高負荷分隊</span>
          <Flame className="w-4 h-4 text-red-600" />
        </div>
        <div className="text-xl font-bold text-slate-900 truncate">{topBranch ? topBranch.key : '-'}</div>
        <div className="text-[11px] text-red-600 font-medium mt-1">
          {topBranch && n ? `${topBranch.count} 件 (${((topBranch.count / n) * 100).toFixed(1)}%)` : '0 件 (0%)'}
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-l-4 border-l-rose-700">
        <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
          <span>OHCA_修正案件</span>
          <HeartCrack className="w-4 h-4 text-rose-700" />
        </div>
        <div className="text-2xl font-bold text-rose-700">{ohcaCases.length.toLocaleString()}</div>
        <div className="text-[11px] text-slate-500 mt-1">
          ROSC: {roscCount} 件 ({roscRate}%)
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-l-4 border-l-amber-500">
        <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
          <span>平均反應 / 滯留</span>
          <Timer className="w-4 h-4 text-amber-500" />
        </div>
        <div className="text-xl font-bold text-slate-900">{avgResp ? `${avgResp} 分` : '- 分'}</div>
        <div className="text-[11px] text-amber-700 font-medium mt-1">
          醫院交接: {avgHosp ? `${avgHosp} 分` : '- 分'}
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-l-4 border-l-purple-600">
        <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
          <span>未送醫 / 拒送率</span>
          <UserX className="w-4 h-4 text-purple-600" />
        </div>
        <div className="text-2xl font-bold text-slate-900">{nonTransPct}%</div>
        <div className="text-[11px] text-slate-500 mt-1">共 {nonTrans} 件未送醫</div>
      </div>

      <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 border-l-4 border-l-emerald-600">
        <div className="flex items-center justify-between text-slate-500 text-xs font-semibold mb-1">
          <span>最高頻地點熱點</span>
          <MapPin className="w-4 h-4 text-emerald-600" />
        </div>
        <div className="text-base font-bold text-slate-900 truncate" title={topHotspot?.key || '-'}>
          {topHotspot ? topHotspot.key : '-'}
        </div>
        <div className="text-[11px] text-emerald-600 font-medium mt-1">
          累積 {topHotspot ? topHotspot.count : 0} 件
        </div>
      </div>
    </section>
  );
}
