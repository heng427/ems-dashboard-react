import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { NormalizedCase } from '@/types/ems';
import { exportAoAToExcel } from '@/utils/excelExport';
import {
  buildPivotMatrix,
  PIVOT_DIM_LABELS,
  type PivotDimension,
} from '@/utils/pivotEngine';

export function PivotTab({ cases }: { cases: NormalizedCase[] }) {
  const [rowDim, setRowDim] = useState<PivotDimension>('branch');
  const [colDim, setColDim] = useState<PivotDimension>('month');
  const [showPct, setShowPct] = useState(false);

  const pivot = useMemo(() => buildPivotMatrix(cases, rowDim, colDim), [cases, rowDim, colDim]);

  const handleExport = () => {
    if (!pivot.rowKeys.length) return;
    const headerRow = [
      `${PIVOT_DIM_LABELS[rowDim]} \\ ${PIVOT_DIM_LABELS[colDim]}`,
      ...pivot.colKeys,
      '總計',
    ];
    const bodyRows = pivot.rowKeys.map((rk) => [
      rk,
      ...pivot.colKeys.map((ck) => pivot.matrix[rk]?.[ck] || 0),
      pivot.rowTotals[rk] || 0,
    ]);
    const totalRow = [
      '總計',
      ...pivot.colKeys.map((ck) => pivot.colTotals[ck] || 0),
      pivot.grandTotal,
    ];
    exportAoAToExcel([headerRow, ...bodyRows, totalRow], 'EMS_多維度樞紐分析.xlsx', '樞紐分析');
  };

  const dims = Object.entries(PIVOT_DIM_LABELS) as Array<[PivotDimension, string]>;

  return (
    <div className="p-5 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">列維度 (Y軸)：</span>
            <select
              value={rowDim}
              onChange={(e) => setRowDim(e.target.value as PivotDimension)}
              className="text-xs sm:text-sm bg-white border border-slate-300 rounded-lg px-3 py-1.5 font-semibold text-slate-800 outline-none"
            >
              {dims.map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">欄維度 (X軸)：</span>
            <select
              value={colDim}
              onChange={(e) => setColDim(e.target.value as PivotDimension)}
              className="text-xs sm:text-sm bg-white border border-slate-300 rounded-lg px-3 py-1.5 font-semibold text-slate-800 outline-none"
            >
              {dims.map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showPct}
              onChange={(e) => setShowPct(e.target.checked)}
              className="rounded text-blue-600"
            />
            <span>顯示列佔比 (%)</span>
          </label>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={!pivot.rowKeys.length}
          className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-sm transition flex items-center gap-1.5 self-start md:self-auto cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          匯出 Excel 樞紐表
        </button>
      </div>

      {!cases.length ? (
        <div className="p-10 text-center text-slate-400 border border-dashed border-slate-200 rounded-xl text-sm">
          目前無資料，請點擊上方「模擬資料」或載入雲端/本機資料
        </div>
      ) : (
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto max-h-[520px] custom-scrollbar">
            <table className="min-w-full divide-y divide-slate-200 text-xs sm:text-sm">
              <thead className="bg-slate-800 text-white sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-3 text-left font-bold whitespace-nowrap bg-slate-900">
                    {PIVOT_DIM_LABELS[rowDim]} \ {PIVOT_DIM_LABELS[colDim]}
                  </th>
                  {pivot.colKeys.map((ck) => (
                    <th key={ck} className="px-3 py-3 text-right font-semibold whitespace-nowrap">
                      {ck}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right font-extrabold bg-slate-900 whitespace-nowrap">總計</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-200">
                {pivot.rowKeys.map((rk) => {
                  const rTotal = pivot.rowTotals[rk] || 0;
                  return (
                    <tr key={rk} className="hover:bg-blue-50/50">
                      <td className="px-4 py-2.5 font-bold text-slate-900 whitespace-nowrap bg-slate-50/70">
                        {rk}
                      </td>
                      {pivot.colKeys.map((ck) => {
                        const val = pivot.matrix[rk]?.[ck] || 0;
                        const pct = rTotal ? ((val / rTotal) * 100).toFixed(1) : '0.0';
                        return (
                          <td key={ck} className="px-3 py-2.5 text-right text-slate-700 whitespace-nowrap">
                            {val > 0 ? (
                              <span>
                                {val.toLocaleString()}
                                {showPct && <span className="text-[11px] text-slate-400 ml-1">({pct}%)</span>}
                              </span>
                            ) : (
                              <span className="text-slate-300">-</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="px-4 py-2.5 text-right font-extrabold text-blue-700 bg-slate-50/70 whitespace-nowrap">
                        {rTotal.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-100 font-bold text-slate-900 sticky bottom-0 z-10 border-t-2 border-slate-300">
                <tr>
                  <td className="px-4 py-3 text-left">總計</td>
                  {pivot.colKeys.map((ck) => (
                    <td key={ck} className="px-3 py-3 text-right">
                      {(pivot.colTotals[ck] || 0).toLocaleString()}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-right text-red-700 font-extrabold">
                    {pivot.grandTotal.toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
