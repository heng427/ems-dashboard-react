import { useMemo, useState } from 'react';
import { Bar, Line } from 'react-chartjs-2';
import { Clock, Download } from 'lucide-react';
import type { NormalizedCase } from '@/types/ems';
import { exportAoAToExcel } from '@/utils/excelExport';
import { calcAvg, getPercentile } from '@/utils/stats';

type StageKey =
  | 'responseMin'
  | 'turnoutMin'
  | 'onSceneMin'
  | 'transportMin'
  | 'hospitalTurnaroundMin'
  | 'totalMissionMin';

const STAGE_LABELS: Record<StageKey, string> = {
  responseMin: '反應時間 (出勤→到達)',
  turnoutMin: '出動時間 (受理→出勤)',
  onSceneMin: '現場處置 (到達→離開)',
  transportMin: '送醫時間 (離開→到院)',
  hospitalTurnaroundMin: '醫院交接滯留 (到院→離院)',
  totalMissionMin: '總任務耗時 (受理→返隊)',
};

export function TemporalTab({ cases }: { cases: NormalizedCase[] }) {
  const [stage, setStage] = useState<StageKey>('responseMin');
  const [filterMode, setFilterMode] = useState<'ALL' | 'P90' | 'P10'>('P90');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [searchText, setSearchText] = useState('');

  const hourlyCounts = useMemo(() => {
    const arr = new Array(24).fill(0);
    cases.forEach((d) => {
      if (d.hour !== null && d.hour >= 0 && d.hour < 24) arr[d.hour]++;
    });
    return arr;
  }, [cases]);

  const weekdayCounts = useMemo(() => {
    const labels = ['週一', '週二', '週三', '週四', '週五', '週六', '週日'];
    const map: Record<string, number> = {};
    labels.forEach((l) => (map[l] = 0));
    cases.forEach((d) => {
      if (map[d.weekday] !== undefined) map[d.weekday]++;
    });
    return { labels, data: labels.map((l) => map[l]) };
  }, [cases]);

  const branches = useMemo(() => Array.from(new Set(cases.map((d) => d.branch))).sort(), [cases]);

  const pctAudit = useMemo(() => {
    const kw = searchText.trim().toLowerCase();
    const pool = cases.filter((d) => {
      if (branchFilter !== 'ALL' && d.branch !== branchFilter) return false;
      if (d[stage] === null) return false;
      if (kw) {
        const hay = `${d.caseId} ${d.sysId} ${d.disease} ${d.branch}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    const sortedVals = pool.map((d) => d[stage] as number).sort((a, b) => a - b);
    const p10 = getPercentile(sortedVals, 0.1);
    const p50 = getPercentile(sortedVals, 0.5);
    const p90 = getPercentile(sortedVals, 0.9);
    const avg = calcAvg(sortedVals);

    const matched = pool
      .filter((d) => {
        const val = d[stage] as number;
        if (filterMode === 'P90' && p90 !== null) return val >= p90;
        if (filterMode === 'P10' && p10 !== null) return val <= p10;
        return true;
      })
      .sort((a, b) => ((b[stage] as number) - (a[stage] as number)) * (filterMode === 'P10' ? -1 : 1));

    return { p10, p50, p90, avg, count: pool.length, matched };
  }, [cases, stage, filterMode, branchFilter, searchText]);

  const branchTimeRows = useMemo(() => {
    const map: Record<
      string,
      {
        count: number;
        turnout: Array<number | null>;
        response: Array<number | null>;
        scene: Array<number | null>;
        transport: Array<number | null>;
        hospital: Array<number | null>;
        ret: Array<number | null>;
        total: Array<number | null>;
      }
    > = {};

    cases.forEach((d) => {
      if (!map[d.branch]) {
        map[d.branch] = {
          count: 0,
          turnout: [],
          response: [],
          scene: [],
          transport: [],
          hospital: [],
          ret: [],
          total: [],
        };
      }
      const s = map[d.branch];
      s.count++;
      s.turnout.push(d.turnoutMin);
      s.response.push(d.responseMin);
      s.scene.push(d.onSceneMin);
      s.transport.push(d.transportMin);
      s.hospital.push(d.hospitalTurnaroundMin);
      s.ret.push(d.returnMin);
      s.total.push(d.totalMissionMin);
    });

    return Object.entries(map).sort((a, b) => b[1].count - a[1].count);
  }, [cases]);

  const handleExportAudit = () => {
    if (!pctAudit.matched.length) return;
    const header = ['案號', '日期', '分隊', '急救原因', `${STAGE_LABELS[stage]}(分)`, '時間軸'];
    const rows = pctAudit.matched.map((d) => [
      d.caseId || d.sysId || '-',
      d.rawDate,
      d.branch,
      d.disease,
      d[stage] ?? '-',
      d.timelineStr,
    ]);
    exportAoAToExcel([header, ...rows], `EMS_${stage}_${filterMode}_稽核.xlsx`, '時間百分位稽核');
  };

  return (
    <div className="p-5 space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-5 border border-slate-200">
          <h3 className="font-bold text-slate-800 text-sm mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600" />
            24 小時報案受理尖峰曲線
          </h3>
          <div className="h-60">
            <Line
              data={{
                labels: Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}時`),
                datasets: [
                  {
                    label: '案件數',
                    data: hourlyCounts,
                    borderColor: '#2563eb',
                    backgroundColor: 'rgba(37, 99, 235, 0.12)',
                    fill: true,
                    tension: 0.35,
                  },
                ],
              }}
              options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }}
            />
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 border border-slate-200">
          <h3 className="font-bold text-slate-800 text-sm mb-3">星期一至星期日案件分布</h3>
          <div className="h-60">
            <Bar
              data={{
                labels: weekdayCounts.labels,
                datasets: [
                  {
                    label: '案件數',
                    data: weekdayCounts.data,
                    backgroundColor: '#3b82f6',
                    borderRadius: 6,
                  },
                ],
              }}
              options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }}
            />
          </div>
        </div>
      </div>

      <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <h3 className="font-extrabold text-indigo-950 text-sm">
            ⏱️ P10 / P50 / P90 救護時間軸百分位稽核中心
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as StageKey)}
              className="text-xs font-bold bg-white border border-indigo-300 rounded-lg px-3 py-2 text-slate-800 outline-none"
            >
              {(Object.entries(STAGE_LABELS) as Array<[StageKey, string]>).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value as 'ALL' | 'P90' | 'P10')}
              className="text-xs font-bold bg-white border border-indigo-300 rounded-lg px-3 py-2 text-indigo-900 outline-none"
            >
              <option value="P90">僅顯示 ≥ P90 (最慢前 10%)</option>
              <option value="P10">僅顯示 ≤ P10 (最快前 10%)</option>
              <option value="ALL">顯示全部有效紀錄</option>
            </select>
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="text-xs font-bold bg-white border border-indigo-300 rounded-lg px-3 py-2 text-slate-800 outline-none"
            >
              <option value="ALL">全部分隊</option>
              {branches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="🔍 搜尋案號/原因..."
              className="text-xs bg-white border border-indigo-300 rounded-lg px-3 py-2 text-slate-800 outline-none w-40"
            />
            <button
              type="button"
              onClick={handleExportAudit}
              disabled={!pctAudit.matched.length}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold px-3 py-2 rounded-lg transition flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              匯出稽核
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white p-3 rounded-lg border border-indigo-200">
            <div className="text-[11px] text-slate-500 font-semibold">有效樣本 / 平均</div>
            <div className="text-lg font-extrabold text-slate-900">
              {pctAudit.count} 件 / {pctAudit.avg ?? '-'} 分
            </div>
          </div>
          <div className="bg-white p-3 rounded-lg border border-emerald-200">
            <div className="text-[11px] text-emerald-700 font-semibold">P10 (最快 10%)</div>
            <div className="text-lg font-extrabold text-emerald-800">{pctAudit.p10 ?? '-'} 分</div>
          </div>
          <div className="bg-white p-3 rounded-lg border border-blue-200">
            <div className="text-[11px] text-blue-700 font-semibold">P50 (中位數)</div>
            <div className="text-lg font-extrabold text-blue-800">{pctAudit.p50 ?? '-'} 分</div>
          </div>
          <div className="bg-white p-3 rounded-lg border border-rose-200">
            <div className="text-[11px] text-rose-700 font-semibold">P90 (最慢 10% 門檻)</div>
            <div className="text-lg font-extrabold text-rose-800">{pctAudit.p90 ?? '-'} 分</div>
          </div>
        </div>

        <div className="border border-indigo-200 rounded-lg overflow-hidden bg-white">
          <div className="overflow-x-auto max-h-72 custom-scrollbar">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-800 text-white sticky top-0">
                <tr>
                  <th className="px-3 py-2.5 text-left">案號 / 日期</th>
                  <th className="px-3 py-2.5 text-left">分隊</th>
                  <th className="px-3 py-2.5 text-left">急救原因</th>
                  <th className="px-3 py-2.5 text-right">{STAGE_LABELS[stage]}</th>
                  <th className="px-3 py-2.5 text-left">完整時間軸</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {pctAudit.matched.slice(0, 100).map((d) => (
                  <tr key={d.id} className="hover:bg-indigo-50/40">
                    <td className="px-3 py-2 font-mono">
                      {d.caseId || d.sysId || '-'} ({d.rawDate})
                    </td>
                    <td className="px-3 py-2 font-bold">{d.branch}</td>
                    <td className="px-3 py-2">{d.disease}</td>
                    <td className="px-3 py-2 text-right font-extrabold text-indigo-700">{d[stage]} 分</td>
                    <td className="px-3 py-2 font-mono text-[11px] text-slate-600">{d.timelineStr}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl p-4 border border-slate-200">
        <h3 className="font-bold text-slate-800 text-sm mb-3">各分隊 7 段救護平均時間對照表 (分鐘)</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-100 text-slate-700 font-bold">
              <tr>
                <th className="px-3 py-2.5 text-left">分隊</th>
                <th className="px-3 py-2.5 text-right">件數</th>
                <th className="px-3 py-2.5 text-right">出動</th>
                <th className="px-3 py-2.5 text-right">反應</th>
                <th className="px-3 py-2.5 text-right">現場</th>
                <th className="px-3 py-2.5 text-right">送醫</th>
                <th className="px-3 py-2.5 text-right text-purple-700">醫院滯留</th>
                <th className="px-3 py-2.5 text-right">返隊</th>
                <th className="px-3 py-2.5 text-right text-blue-700">總任務</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {branchTimeRows.map(([bName, s]) => {
                const respVal = calcAvg(s.response);
                const respCls =
                  respVal && parseFloat(respVal) >= 6.5
                    ? 'text-amber-700 font-bold'
                    : 'text-slate-800 font-semibold';
                return (
                  <tr key={bName} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-bold text-slate-900">{bName}</td>
                    <td className="px-3 py-2 text-right">{s.count.toLocaleString()}</td>
                    <td className="px-3 py-2 text-right">{calcAvg(s.turnout) ?? '-'}</td>
                    <td className={`px-3 py-2 text-right ${respCls}`}>{respVal ?? '-'}</td>
                    <td className="px-3 py-2 text-right">{calcAvg(s.scene) ?? '-'}</td>
                    <td className="px-3 py-2 text-right">{calcAvg(s.transport) ?? '-'}</td>
                    <td className="px-3 py-2 text-right text-purple-700 font-semibold">
                      {calcAvg(s.hospital) ?? '-'}
                    </td>
                    <td className="px-3 py-2 text-right">{calcAvg(s.ret) ?? '-'}</td>
                    <td className="px-3 py-2 text-right font-bold text-blue-700">
                      {calcAvg(s.total) ?? '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
