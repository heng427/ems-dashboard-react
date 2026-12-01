import { useMemo } from 'react';
import { Building2, HeartPulse } from 'lucide-react';
import type { NormalizedCase } from '@/types/ems';

export function ClinicalTab({ cases }: { cases: NormalizedCase[] }) {
  const stats = useMemo(() => {
    const ohca = cases.filter((d) => d.isOhca);
    const cpr = ohca.filter((d) => d.isBystanderCpr).length;
    const pad = ohca.filter((d) => d.isPadUsed).length;
    const rosc = ohca.filter((d) => d.isRosc).length;

    const branchMap: Record<
      string,
      { total: number; ohca: number; trauma: number; stroke: number; mi: number; crit: number }
    > = {};
    const hospMap: Record<string, { total: number; ohca: number; critical: number }> = {};

    cases.forEach((d) => {
      if (!branchMap[d.branch]) {
        branchMap[d.branch] = { total: 0, ohca: 0, trauma: 0, stroke: 0, mi: 0, crit: 0 };
      }
      const b = branchMap[d.branch];
      b.total++;
      if (d.isOhca) b.ohca++;
      if (d.isMajorTrauma) b.trauma++;
      if (d.isStroke) b.stroke++;
      if (d.isMI) b.mi++;
      if (d.isCritical) b.crit++;

      if (!hospMap[d.hospital]) {
        hospMap[d.hospital] = { total: 0, ohca: 0, critical: 0 };
      }
      hospMap[d.hospital].total++;
      if (d.isOhca) hospMap[d.hospital].ohca++;
      if (d.isCritical) hospMap[d.hospital].critical++;
    });

    const branchList = Object.entries(branchMap).sort((a, b) => b[1].total - a[1].total);
    const hospitalList = Object.entries(hospMap).sort((a, b) => b[1].total - a[1].total);

    return { ohcaCount: ohca.length, cpr, pad, rosc, branchList, hospitalList };
  }, [cases]);

  const pct = (part: number, total: number) => (total ? `${((part / total) * 100).toFixed(1)}%` : '0%');

  return (
    <div className="p-5 space-y-6">
      <div>
        <h3 className="font-bold text-slate-800 text-sm mb-3 flex items-center gap-2">
          <HeartPulse className="w-4 h-4 text-rose-600" />
          OHCA 生命之鏈處置指標總覽
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4">
            <div className="text-xs font-bold text-rose-700">OHCA 總案件數</div>
            <div className="text-2xl font-extrabold text-rose-950 mt-1">{stats.ohcaCount} 件</div>
            <div className="text-[11px] text-rose-600 mt-1">佔篩選案件 {pct(stats.ohcaCount, cases.length)}</div>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <div className="text-xs font-bold text-amber-800">旁觀者 CPR 執行率</div>
            <div className="text-2xl font-extrabold text-amber-950 mt-1">{pct(stats.cpr, stats.ohcaCount)}</div>
            <div className="text-[11px] text-amber-700 mt-1">共 {stats.cpr} 件有旁觀者 CPR</div>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <div className="text-xs font-bold text-blue-800">PAD (AED) 使用率</div>
            <div className="text-2xl font-extrabold text-blue-950 mt-1">{pct(stats.pad, stats.ohcaCount)}</div>
            <div className="text-[11px] text-blue-700 mt-1">共 {stats.pad} 件使用 PAD</div>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
            <div className="text-xs font-bold text-emerald-800">ROSC 恢復自發循環率</div>
            <div className="text-2xl font-extrabold text-emerald-950 mt-1">{pct(stats.rosc, stats.ohcaCount)}</div>
            <div className="text-[11px] text-emerald-700 mt-1">共 {stats.rosc} 件成功 ROSC</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-slate-50 rounded-xl p-4 border border-slate-200">
          <h3 className="font-bold text-slate-800 text-sm mb-3">各分隊四大急重症分布統計</h3>
          <div className="overflow-x-auto max-h-[420px] custom-scrollbar bg-white rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-100 sticky top-0 text-slate-700 font-bold">
                <tr>
                  <th className="px-3 py-2.5 text-left">分隊</th>
                  <th className="px-3 py-2.5 text-right">總件數</th>
                  <th className="px-3 py-2.5 text-right text-rose-700">OHCA</th>
                  <th className="px-3 py-2.5 text-right text-amber-700">重大創傷</th>
                  <th className="px-3 py-2.5 text-right text-indigo-700">腦中風</th>
                  <th className="px-3 py-2.5 text-right text-pink-700">心肌梗塞</th>
                  <th className="px-3 py-2.5 text-right">危急佔比</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {stats.branchList.map(([bName, s]) => (
                  <tr key={bName} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-bold text-slate-900">{bName}</td>
                    <td className="px-3 py-2 text-right">{s.total}</td>
                    <td className="px-3 py-2 text-right font-bold text-rose-700">{s.ohca}</td>
                    <td className="px-3 py-2 text-right font-bold text-amber-700">{s.trauma}</td>
                    <td className="px-3 py-2 text-right font-bold text-indigo-700">{s.stroke}</td>
                    <td className="px-3 py-2 text-right font-bold text-pink-700">{s.mi}</td>
                    <td className="px-3 py-2 text-right text-slate-600">{pct(s.crit, s.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-slate-50 rounded-xl p-4 border border-slate-200">
          <h3 className="font-bold text-slate-800 text-sm mb-3 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-600" />
            送往醫院流向與未送醫統計
          </h3>
          <div className="overflow-x-auto max-h-[420px] custom-scrollbar bg-white rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-100 sticky top-0 text-slate-700 font-bold">
                <tr>
                  <th className="px-3 py-2.5 text-left">醫院 / 處置結果</th>
                  <th className="px-3 py-2.5 text-right">件數</th>
                  <th className="px-3 py-2.5 text-right">佔比</th>
                  <th className="px-3 py-2.5 text-right text-rose-600">OHCA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {stats.hospitalList.map(([hName, s]) => (
                  <tr key={hName} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-semibold text-slate-800">{hName}</td>
                    <td className="px-3 py-2 text-right font-bold">{s.total}</td>
                    <td className="px-3 py-2 text-right text-slate-500">{pct(s.total, cases.length)}</td>
                    <td className="px-3 py-2 text-right font-bold text-rose-600">{s.ohca}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
