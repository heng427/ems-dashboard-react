import { describe, expect, it } from 'vitest';
import { DEFAULT_SECURITY_POLICY } from '@/constants/alertDefaults';
import {
  autoDetectColumns,
  diffMinutes,
  isResidualTaiwanId,
  maskSensitiveAddress,
  normalizeCases,
  parseTimeMinutes,
  splitDateParts,
} from '@/utils/normalizer';
import { buildPivotMatrix } from '@/utils/pivotEngine';
import { getPercentile } from '@/utils/stats';

describe('EMS Core Engine', () => {
  it('converts ROC year to Gregorian year correctly', () => {
    const res = splitDateParts('115/03/09');
    expect(res).toEqual({
      year: '2026年',
      month: '3月',
      day: '9日',
      stdDate: '2026-03-09',
    });
  });

  it('handles midnight wrap-around and rejects inverted times', () => {
    const t1 = parseTimeMinutes('23:55');
    const t2 = parseTimeMinutes('00:10');
    expect(diffMinutes(t1, t2, 120)).toBe(15);

    // 到達時間早於出勤時間（倒置）
    const tDispatch = parseTimeMinutes('10:15');
    const tArrive = parseTimeMinutes('10:10');
    expect(diffMinutes(tDispatch, tArrive, 90)).toBeNull();
  });

  it('masks house numbers and detects residual Taiwan IDs', () => {
    expect(maskSensitiveAddress('臺北市士林區中正路420號之2 3樓', true)).toBe('臺北市士林區中正路***號 **樓');
    expect(isResidualTaiwanId('A123456789')).toBe(true);
    expect(isResidualTaiwanId('林志明')).toBe(false);
  });

  it('normalizes OHCA cases, filters IDs from EMT columns, and builds pivot matrix', () => {
    const rawRows = [
      {
        案號: 'C001',
        標準日期: '2026-05-01',
        出勤單位1_清洗: '福國91',
        '出勤單位1-受理時間': '08:00',
        '出勤單位1-出勤時間': '08:02',
        '出勤單位1-到達時間': '08:07',
        '出勤單位1-返隊時間': '08:50',
        調整後急救原因歸類: '到院前心肺功能停止',
        OHCA_修正: '是',
        ROSC_狀態: '是',
        正規化地理編碼地址: '臺北市士林區中正路100號',
        'EMT1.1': '林志明',
        'EMT2.1': 'A123456789',
      },
    ];
    const headers = Object.keys(rawRows[0]);
    const mapping = autoDetectColumns(headers);
    const cases = normalizeCases(rawRows, headers, mapping, true, DEFAULT_SECURITY_POLICY);

    expect(cases).toHaveLength(1);
    expect(cases[0].branch).toBe('福國');
    expect(cases[0].isOhca).toBe(true);
    expect(cases[0].isRosc).toBe(true);
    expect(cases[0].responseMin).toBe(5);
    expect(cases[0].personnelList).toEqual(['林志明']);
    expect(cases[0].locationDisplay).toBe('臺北市士林區中正路***號');

    const pivot = buildPivotMatrix(cases, 'branch', 'month');
    expect(pivot.matrix['福國']['5月']).toBe(1);
    expect(pivot.grandTotal).toBe(1);
  });

  it('computes P10, P50, P90 percentiles accurately', () => {
    const arr = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(getPercentile(arr, 0.5)).toBe(5.5);
    expect(getPercentile(arr, 0.9)).toBe(9.1);
  });
});
