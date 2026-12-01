import { BellRing, Download } from 'lucide-react';
import { useEmsStore } from '@/store/useEmsStore';
import type { AlertCase, AlertThresholds } from '@/types/ems';
import { exportAoAToExcel } from '@/utils/excelExport';

export function AlertsTab({
  flagged,
  counts,
}: {
  flagged: AlertCase[];
  counts: { total: number; hosp: number; resp: number; crit: number; anom: number };
}) {
  const { alertThresholds, setAlertThreshold } = useEmsStore();

  const handleExport = () => {
    if (!flagged.length) return;
    const header = [
      '案號',
      '日期',
      '分隊',
      '車組',
      '急救原因',
      '警示標籤',
      '反應時間(分)',
      '醫院滯留(分)',
      '總任務(分)',
      '時間軸',
      '發生地點',
      '送往醫院',
    ];
    const rows = flagged.map((d) => [
      d.caseId || d.sysId || '-',
      d.rawDate,
      d.branch,
      d.rawUnit,
      d.disease,
      d.alertTags.map((t) => t.text).join(' | '),
      d.responseMin ?? '-',
      d.hospitalTurnaroundMin ?? '-',
      d.totalMissionMin ?? '-',
      d.timelineStr,
      d.locationDisplay,
      d.hospital,
    ]);
    exportAoAToExcel([header, ...rows], 'EMS_特殊與極端時間警示案件.xlsx', '警示案件');
  };

  return (
    <div className="p-5 space-y-5">
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-rose-950 text-sm sm:text-base flex items-center gap-2">
              <BellRing className="w-4 h-4 text-rose-600" />
              特殊個案與極端時間門檻設定
            </h3>
            <p className="text-xs text-rose-800 mt-0.5">
              即時調整時間門檻與急重症納入條件，自動篩選出需優先品管稽核之異常案件
            </p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            disabled={!flagged.length}
            className="bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-lg shadow-sm transition flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            匯出警示案件 Excel
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 bg-white p-3.5 rounded-xl border border-rose-200">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">總任務超時 ≥ (分)</label>
            <input
              type="number"
              min={10}
              max={600}
              value={alertThresholds.totalMissionMin}
              onChange={(e) => setAlertThreshold('totalMissionMin', Number(e.target.value) || 90)}
              className="w-full text-sm font-bold text-rose-700 bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">醫院滯留 ≥ (分)</label>
            <input
              type="number"
              min={5}
              max={300}
              value={alertThresholds.hospitalTurnaroundMin}
              onChange={(e) => setAlertThreshold('hospitalTurnaroundMin', Number(e.target.value) || 30)}
              className="w-full text-sm font-bold text-purple-700 bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">反應過長 ≥ (分)</label>
            <input
              type="number"
              min={1}
              max={120}
              value={alertThresholds.responseMin}
              onChange={(e) => setAlertThreshold('responseMin', Number(e.target.value) || 8)}
              className="w-full text-sm font-bold text-amber-700 bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 outline-none"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer pt-4">
            <input
              type="checkbox"
              checked={alertThresholds.includeCritical}
              onChange={(e) => setAlertThreshold('includeCritical', e.target.checked)}
              className="rounded text-rose-600"
            />
            納入四大急重症
          </label>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer pt-4">
            <input
              type="checkbox"
              checked={alertThresholds.includeAnomaly}
              onChange={(e) => setAlertThreshold('includeAnomaly', e.target.checked)}
              className="rounded text-amber-600"
            />
            納入時序異常倒置
          </label>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">排序方式</label>
            <select
              value={alertThresholds.sortBy}
              onChange={(e) => setAlertThreshold('sortBy', e.target.value as AlertThresholds['sortBy'])}
              className="w-full text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 outline-none"
            >
              <option value="tagsDesc">依警示項數 (多→少)</option>
              <option value="totalDesc">依總任務耗時 (長→短)</option>
              <option value="hospDesc">依醫院滯留 (長→短)</option>
              <option value="respDesc">依反應時間 (長→短)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <span className="bg-rose-100 text-rose-900 font-bold px-3 py-1 rounded-full border border-rose-300">
            ⌛ 總任務超時: {counts.total} 件
          </span>
          <span className="bg-purple-100 text-purple-900 font-bold px-3 py-1 rounded-full border border-purple-300">
            🏥 醫院交接滯留: {counts.hosp} 件
          </span>
          <span className="bg-amber-100 text-amber-900 font-bold px-3 py-1 rounded-full border border-amber-300">
            🚑 反應時間過長: {counts.resp} 件
          </span>
          <span className="bg-red-100 text-red-900 font-bold px-3 py-1 rounded-full border border-red-300">
            🚨 四大急重症: {counts.crit} 件
          </span>
          <span className="bg-slate-200 text-slate-800 font-bold px-3 py-1 rounded-full border border-slate-300">
            ⚠️ 時間軸異常: {counts.anom} 件
          </span>
        </div>
      </div>

      <div className="border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto max-h-[520px] custom-scrollbar">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-800 text-white sticky top-0">
              <tr>
                <th className="px-3 py-3 text-left">案號 / 日期</th>
                <th className="px-3 py-3 text-left">分隊 / 車組</th>
                <th className="px-3 py-3 text-left">急救原因</th>
                <th className="px-3 py-3 text-left">觸發警示標籤</th>
                <th className="px-3 py-3 text-right">反應 / 滯留 / 總時(分)</th>
                <th className="px-3 py-3 text-left">時間軸歷程</th>
                <th className="px-3 py-3 text-left">發生地點 / 送往醫院</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {!flagged.length ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    目前條件下無警示案件
                  </td>
                </tr>
              ) : (
                flagged.slice(0, 200).map((d) => (
                  <tr key={d.id} className="hover:bg-rose-50/40">
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="font-mono font-bold text-slate-900">{d.caseId || d.sysId || '-'}</div>
                      <div className="text-[11px] text-slate-500">
                        {d.rawDate} ({d.weekday})
                      </div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="font-bold text-slate-800">{d.branch}</div>
                      <div className="text-[11px] text-slate-500">{d.rawUnit}</div>
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-800">{d.disease}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {d.alertTags.map((t, i) => (
                          <span key={i} className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${t.cls}`}>
                            {t.text}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                      <span className="text-amber-700 font-bold">{d.responseMin ?? '-'}</span> /{' '}
                      <span className="text-purple-700 font-bold">{d.hospitalTurnaroundMin ?? '-'}</span> /{' '}
                      <span className="text-rose-700 font-extrabold">{d.totalMissionMin ?? '-'}</span>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {d.timelineStr}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="text-slate-800 truncate max-w-[220px]" title={d.locationDisplay}>
                        {d.locationDisplay}
                      </div>
                      <div className="text-[11px] text-blue-700 font-medium">{d.hospital}</div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
