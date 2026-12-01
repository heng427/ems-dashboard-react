import { useMemo } from 'react';
import { Bar } from 'react-chartjs-2';
import { UserCheck } from 'lucide-react';
import type { NormalizedCase } from '@/types/ems';
import { getTopEntry } from '@/utils/stats';

export function PersonnelTab({ cases }: { cases: NormalizedCase[] }) {
  const personnelRows = useMemo(() => {
    const map: Record<
      string,
      {
        count: number;
        ohca: number;
        branches: string[];
        diseases: string[];
      }
    > = {};

    cases.forEach((d) => {
      d.personnelList.forEach((name) => {
        if (!map[name]) {
          map[name] = { count: 0, ohca: 0, branches: [], diseases: [] };
        }
        map[name].count++;
        if (d.isOhca) map[name].ohca++;
        map[name].branches.push(d.branch);
        map[name].diseases.push(d.disease);
      });
    });

    return Object.entries(map)
      .map(([name, info]) => {
        const mainBranch = getTopEntry(info.branches, (x) => x)?.key || '-';
        const mainDisease = getTopEntry(info.diseases, (x) => x)?.key || '-';
        return {
          name,
          count: info.count,
          ohca: info.ohca,
          mainBranch,
          mainDisease,
        };
      })
      .sort((a, b) => b.count - a.count);
  }, [cases]);

  const top20 = personnelRows.slice(0, 20);

  return (
    <div className="p-5 space-y-6">
      <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-4 flex items-start gap-3 text-xs sm:text-sm text-emerald-950">
        <UserCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <strong>無證號姓名直讀引擎：</strong>直接解析清洗整合版中的{' '}
          <code className="bg-emerald-100 px-1 rounded">EMT1.1 ~ EMT8.1</code>（或{' '}
          <code className="bg-emerald-100 px-1 rounded">EMT1_姓名 ~ EMT8_姓名</code>
          ）姓名欄位，並自動過濾任何誤殘留的身分證字號格式，精準統計每位同仁的出勤趟次與 OHCA 處置經歷。
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-xl p-5 border border-slate-200">
          <h3 className="font-bold text-slate-800 text-sm mb-4">救護人員出勤負荷排行榜 (Top 20)</h3>
          <div className="h-96 relative">
            <Bar
              data={{
                labels: top20.map((p) => p.name),
                datasets: [
                  {
                    label: '出勤件數',
                    data: top20.map((p) => p.count),
                    backgroundColor: '#10b981',
                    borderRadius: 4,
                  },
                  {
                    label: 'OHCA 件數',
                    data: top20.map((p) => p.ohca),
                    backgroundColor: '#e11d48',
                    borderRadius: 4,
                  },
                ],
              }}
              options={{
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
              }}
            />
          </div>
        </div>

        <div className="lg:col-span-5 bg-slate-50 rounded-xl p-5 border border-slate-200 flex flex-col">
          <h3 className="font-bold text-slate-800 text-sm mb-3">
            人員出勤與重症處置明細表（共 {personnelRows.length} 位）
          </h3>
          <div className="overflow-y-auto max-h-96 border border-slate-200 rounded-lg bg-white custom-scrollbar">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-100 sticky top-0 text-slate-700">
                <tr>
                  <th className="px-3 py-2 text-left">排名 / 救護人員</th>
                  <th className="px-3 py-2 text-left">主要分隊</th>
                  <th className="px-3 py-2 text-right">出勤件數</th>
                  <th className="px-3 py-2 text-right text-rose-600">OHCA數</th>
                  <th className="px-3 py-2 text-left">最常處理原因</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {personnelRows.map((p, idx) => (
                  <tr key={p.name} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-bold text-slate-900">
                      #{idx + 1} {p.name}
                    </td>
                    <td className="px-3 py-2 text-slate-600">{p.mainBranch}</td>
                    <td className="px-3 py-2 text-right font-bold text-blue-700">{p.count}</td>
                    <td className="px-3 py-2 text-right font-bold text-rose-600">{p.ohca}</td>
                    <td className="px-3 py-2 text-slate-600 truncate max-w-[140px]">{p.mainDisease}</td>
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
