import { useMemo, useState } from 'react';
import { Doughnut, Line } from 'react-chartjs-2';
import { Building2, MapPin, PieChart, TrendingUp } from 'lucide-react';
import type { BranchRef, NormalizedCase } from '@/types/ems';
import { compareMonthStr } from '@/utils/normalizer';
import { getTopEntry } from '@/utils/stats';

export function HotspotTab({
  cases,
  branchRefs,
}: {
  cases: NormalizedCase[];
  branchRefs: BranchRef[];
}) {
  const [groupMode, setGroupMode] = useState<'road' | 'exact'>('road');

  const hotspotTop15 = useMemo(() => {
    const map: Record<string, { count: number; ohca: number; branches: Set<string> }> = {};
    cases.forEach((d) => {
      const key = groupMode === 'road' ? d.locationClean : d.locationDisplay;
      if (!key || key === '未註明地點') return;
      if (!map[key]) map[key] = { count: 0, ohca: 0, branches: new Set() };
      map[key].count++;
      if (d.isOhca) map[key].ohca++;
      map[key].branches.add(d.branch);
    });
    return Object.entries(map)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 15);
  }, [cases, groupMode]);

  const diseaseTop10 = useMemo(() => {
    const map: Record<string, number> = {};
    cases.forEach((d) => {
      map[d.disease] = (map[d.disease] || 0) + 1;
    });
    const sorted = Object.entries(map).sort((a, b) => b[1] - a[1]);
    const top10 = sorted.slice(0, 10);
    const others = sorted.slice(10).reduce((acc, [, v]) => acc + v, 0);
    if (others > 0) top10.push(['其他合併', others]);
    return top10;
  }, [cases]);

  const monthlyTrend = useMemo(() => {
    const map: Record<string, number> = {};
    cases.forEach((d) => {
      if (d.month !== '月份未詳') {
        map[d.month] = (map[d.month] || 0) + 1;
      }
    });
    const labels = Object.keys(map).sort(compareMonthStr);
    return { labels, data: labels.map((l) => map[l]) };
  }, [cases]);

  const branchOverview = useMemo(() => {
    if (!branchRefs.length) return [];
    return branchRefs.map((ref) => {
      const matched = cases.filter((c) => c.branch === ref.name || c.rawUnit.startsWith(ref.name));
      const topDis = getTopEntry(matched, (d) => d.disease);
      const topLoc = getTopEntry(
        matched.filter((d) => d.locationClean !== '未註明地點'),
        (d) => d.locationClean
      );
      return {
        ...ref,
        count: matched.length,
        topDisease: topDis ? `${topDis.key} (${topDis.count})` : '-',
        topHotspot: topLoc ? `${topLoc.key} (${topLoc.count})` : '-',
      };
    });
  }, [branchRefs, cases]);

  const maxHotspotCount = hotspotTop15[0]?.[1].count || 1;

  return (
    <div className="p-5 space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-slate-50 rounded-xl p-5 border border-slate-200 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <MapPin className="w-5 h-5 text-red-600" />
                地點與路段熱點排行榜 (Top 15)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                支援「正規化地理編碼地址」路段歸納與 OHCA 熱點標記
              </p>
            </div>
            <select
              value={groupMode}
              onChange={(e) => setGroupMode(e.target.value as 'road' | 'exact')}
              className="text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 font-medium text-slate-700"
            >
              <option value="road">依路段/街口自動歸納</option>
              <option value="exact">依去識別化門牌統計</option>
            </select>
          </div>

          <div className="space-y-2.5 overflow-y-auto max-h-[480px] pr-1 custom-scrollbar flex-grow">
            {!hotspotTop15.length ? (
              <div className="p-8 text-center text-slate-400 text-xs">暫無符合條件的地點資料</div>
            ) : (
              hotspotTop15.map(([loc, info], idx) => (
                <div key={loc} className="bg-white p-3 rounded-lg border border-slate-200 shadow-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="font-bold text-slate-900 flex items-center gap-2 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] shrink-0 ${
                          idx < 3 ? 'bg-red-600 text-white' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="truncate">{loc}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {info.ohca > 0 && (
                        <span className="bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                          OHCA {info.ohca}
                        </span>
                      )}
                      <span className="font-extrabold text-blue-700">{info.count} 件</span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-amber-500 to-red-600 h-full rounded-full"
                      style={{ width: `${Math.round((info.count / maxHotspotCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
            <h3 className="font-bold text-slate-800 text-sm mb-3 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-amber-500" />
              調整後急救原因歸類佔比 (Top 10)
            </h3>
            <div className="h-60 relative">
              <Doughnut
                data={{
                  labels: diseaseTop10.map(([k]) => k),
                  datasets: [
                    {
                      data: diseaseTop10.map(([, v]) => v),
                      backgroundColor: [
                        '#ef4444', '#f97316', '#f59e0b', '#10b981', '#06b6d4',
                        '#3b82f6', '#6366f1', '#8b5cf6', '#ec4899', '#64748b', '#cbd5e1',
                      ],
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { position: 'right', labels: { boxWidth: 12, font: { size: 11 } } } },
                }}
              />
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs">
            <h3 className="font-bold text-slate-800 text-sm mb-3 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-600" />
              各月份案件趨勢變化（嚴格自然序 1月 → 12月）
            </h3>
            <div className="h-56 relative">
              <Line
                data={{
                  labels: monthlyTrend.labels,
                  datasets: [
                    {
                      label: '每月案件數',
                      data: monthlyTrend.data,
                      borderColor: '#0284c7',
                      backgroundColor: 'rgba(2, 132, 199, 0.12)',
                      fill: true,
                      tension: 0.3,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {branchOverview.length > 0 && (
        <div className="bg-slate-50 rounded-xl p-5 border border-slate-200">
          <h3 className="font-bold text-slate-800 text-sm mb-3 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-600" />
            各分隊駐地與執行案件量對照總覽
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-xs bg-white rounded-lg overflow-hidden border border-slate-200">
              <thead className="bg-slate-100 text-slate-700 font-bold">
                <tr>
                  <th className="px-4 py-2.5 text-left">分隊名稱</th>
                  <th className="px-4 py-2.5 text-left">駐地地址</th>
                  <th className="px-4 py-2.5 text-right">目前篩選案件數</th>
                  <th className="px-4 py-2.5 text-left">該分隊首要急救原因</th>
                  <th className="px-4 py-2.5 text-left">該分隊最高頻熱點</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {branchOverview.map((b) => (
                  <tr key={b.name} className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-bold text-slate-900">{b.name}</td>
                    <td className="px-4 py-2 text-slate-600">{b.address}</td>
                    <td className="px-4 py-2 text-right font-bold text-blue-700">{b.count}</td>
                    <td className="px-4 py-2">{b.topDisease}</td>
                    <td className="px-4 py-2">{b.topHotspot}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
