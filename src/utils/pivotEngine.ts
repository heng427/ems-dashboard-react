import { TIME_SLOT_ORDER } from '@/constants/alertDefaults';
import type { NormalizedCase } from '@/types/ems';
import { compareDayStr, compareMonthStr, compareYearStr } from './normalizer';

export type PivotDimension =
  | 'branch'
  | 'year'
  | 'month'
  | 'day'
  | 'weekday'
  | 'timeSlot'
  | 'disease'
  | 'criticalCategory'
  | 'hospital'
  | 'transportStatus'
  | 'ageGroup'
  | 'responseBucket'
  | 'hospitalBucket'
  | 'personnelSingle';

export const PIVOT_DIM_LABELS: Record<PivotDimension, string> = {
  branch: '整合分隊',
  year: '年份',
  month: '月份 (1-12月)',
  day: '日期 (日)',
  weekday: '星期',
  timeSlot: '24H 時段',
  disease: '調整後急救原因',
  criticalCategory: '四大急重症分層',
  hospital: '送往醫院 / 未送醫',
  transportStatus: '送醫狀態',
  ageGroup: '年齡層',
  responseBucket: '反應時間區間',
  hospitalBucket: '醫院滯留區間',
  personnelSingle: '出勤人員 (拆解)',
};

export interface PivotResult {
  rowKeys: string[];
  colKeys: string[];
  matrix: Record<string, Record<string, number>>;
  rowTotals: Record<string, number>;
  colTotals: Record<string, number>;
  grandTotal: number;
}

function sortDimKeys(keys: string[], dim: PivotDimension, totals: Record<string, number>): string[] {
  const copy = [...keys];
  if (dim === 'year') return copy.sort(compareYearStr);
  if (dim === 'month') return copy.sort(compareMonthStr);
  if (dim === 'day') return copy.sort(compareDayStr);
  if (dim === 'timeSlot') {
    return copy.sort((a, b) => TIME_SLOT_ORDER.indexOf(a) - TIME_SLOT_ORDER.indexOf(b));
  }
  if (dim === 'weekday') {
    const wOrder = ['週一', '週二', '週三', '週四', '週五', '週六', '週日', '星期未詳'];
    return copy.sort((a, b) => wOrder.indexOf(a) - wOrder.indexOf(b));
  }
  return copy.sort((a, b) => (totals[b] || 0) - (totals[a] || 0));
}

export function buildPivotMatrix(
  data: NormalizedCase[],
  rowDim: PivotDimension,
  colDim: PivotDimension
): PivotResult {
  const matrix: Record<string, Record<string, number>> = {};
  const rowTotals: Record<string, number> = {};
  const colTotals: Record<string, number> = {};
  let grandTotal = 0;

  data.forEach((item) => {
    const rKeys =
      rowDim === 'personnelSingle'
        ? item.personnelList.length
          ? item.personnelList
          : ['未登錄人員']
        : [String(item[rowDim] || '未分類')];

    const cKeys =
      colDim === 'personnelSingle'
        ? item.personnelList.length
          ? item.personnelList
          : ['未登錄人員']
        : [String(item[colDim] || '未分類')];

    rKeys.forEach((rk) => {
      cKeys.forEach((ck) => {
        if (!matrix[rk]) matrix[rk] = {};
        matrix[rk][ck] = (matrix[rk][ck] || 0) + 1;
        rowTotals[rk] = (rowTotals[rk] || 0) + 1;
        colTotals[ck] = (colTotals[ck] || 0) + 1;
        grandTotal++;
      });
    });
  });

  const rowKeys = sortDimKeys(Object.keys(rowTotals), rowDim, rowTotals).slice(0, 100);
  const colKeys = sortDimKeys(Object.keys(colTotals), colDim, colTotals);

  return { rowKeys, colKeys, matrix, rowTotals, colTotals, grandTotal };
}
