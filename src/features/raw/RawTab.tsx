import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { NormalizedCase } from '@/types/ems';

const PAGE_SIZE = 50;

export function RawTab({ cases }: { cases: NormalizedCase[] }) {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(cases.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const slice = cases.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs sm:text-sm font-semibold text-slate-600">
          共 {cases.length.toLocaleString()} 筆符合篩選之紀錄（第 {safePage} / {totalPages} 頁）
        </span>
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            上一頁
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 flex items-center gap-1 cursor-pointer"
          >
            下一頁
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto max-h-[520px] custom-scrollbar">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-slate-800 text-white sticky top-0">
              <tr>
                <th className="px-3 py-3 text-left">日期 / 時段</th>
                <th className="px-3 py-3 text-left">整合分隊</th>
                <th className="px-3 py-3 text-left">出勤車組</th>
                <th className="px-3 py-3 text-left">調整後急救原因</th>
                <th className="px-3 py-3 text-center">旁觀者CPR</th>
                <th className="px-3 py-3 text-left">送往醫院 / 結果</th>
                <th className="px-3 py-3 text-right">出動/反應/滯留/總耗時(分)</th>
                <th className="px-3 py-3 text-left">發生地點 (依去識別化規則)</th>
                <th className="px-3 py-3 text-left">出勤人員姓名</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-200">
              {!slice.length ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-400">
                    無符合條件的案件明細
                  </td>
                </tr>
              ) : (
                slice.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="px-3 py-2 whitespace-nowrap">
                      <div className="font-mono font-semibold text-slate-900">{d.rawDate}</div>
                      <div className="text-[11px] text-slate-500">{d.timeSlot}</div>
                    </td>
                    <td className="px-3 py-2 font-bold text-slate-900 whitespace-nowrap">{d.branch}</td>
                    <td className="px-3 py-2 text-slate-600 whitespace-nowrap">{d.rawUnit}</td>
                    <td className="px-3 py-2 font-semibold text-slate-800">{d.disease}</td>
                    <td className="px-3 py-2 text-center">{d.bystanderCprLabel}</td>
                    <td className="px-3 py-2 text-slate-700">{d.hospital}</td>
                    <td className="px-3 py-2 text-right font-mono whitespace-nowrap">
                      {d.turnoutMin ?? '-'} / {d.responseMin ?? '-'} / {d.hospitalTurnaroundMin ?? '-'} /{' '}
                      <span className="font-bold text-blue-700">{d.totalMissionMin ?? '-'}</span>
                    </td>
                    <td className="px-3 py-2 text-slate-700 max-w-[220px] truncate" title={d.locationDisplay}>
                      {d.locationDisplay}
                    </td>
                    <td className="px-3 py-2 text-slate-600">{d.personnelDisplay}</td>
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
