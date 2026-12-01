import type { AlertCase, AlertThresholds, AlertTag, NormalizedCase } from '@/types/ems';

export function calcAvg(nums: Array<number | null | undefined>): string | null {
  const valid = nums.filter((n): n is number => n !== null && n !== undefined && !isNaN(n));
  if (!valid.length) return null;
  return (valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(1);
}

export function getPercentile(sortedArr: number[], p: number): number | null {
  if (!sortedArr.length) return null;
  const idx = (sortedArr.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return Number(sortedArr[lo].toFixed(1));
  const val = sortedArr[lo] + (sortedArr[hi] - sortedArr[lo]) * (idx - lo);
  return Number(val.toFixed(1));
}

export function getTopEntry<T>(
  arr: T[],
  keyFn: (item: T) => string
): { key: string; count: number } | null {
  const counts: Record<string, number> = {};
  arr.forEach((item) => {
    const k = keyFn(item);
    if (!k) return;
    counts[k] = (counts[k] || 0) + 1;
  });
  let bestKey = '';
  let bestCount = 0;
  Object.entries(counts).forEach(([k, c]) => {
    if (c > bestCount) {
      bestKey = k;
      bestCount = c;
    }
  });
  return bestKey ? { key: bestKey, count: bestCount } : null;
}

export function computeAlertCases(
  data: NormalizedCase[],
  thresholds: AlertThresholds
): {
  flagged: AlertCase[];
  counts: { total: number; hosp: number; resp: number; crit: number; anom: number };
} {
  const flagged: AlertCase[] = [];
  let cntTotal = 0;
  let cntHosp = 0;
  let cntResp = 0;
  let cntCrit = 0;
  let cntAnom = 0;

  data.forEach((d) => {
    const tags: AlertTag[] = [];
    if (d.totalMissionMin !== null && d.totalMissionMin >= thresholds.totalMissionMin) {
      tags.push({
        text: `總任務 ${d.totalMissionMin}分`,
        cls: 'bg-rose-100 text-rose-800 border-rose-300',
      });
      cntTotal++;
    }
    if (d.hospitalTurnaroundMin !== null && d.hospitalTurnaroundMin >= thresholds.hospitalTurnaroundMin) {
      tags.push({
        text: `醫院滯留 ${d.hospitalTurnaroundMin}分`,
        cls: 'bg-purple-100 text-purple-800 border-purple-300',
      });
      cntHosp++;
    }
    if (d.responseMin !== null && d.responseMin >= thresholds.responseMin) {
      tags.push({
        text: `反應 ${d.responseMin}分`,
        cls: 'bg-amber-100 text-amber-800 border-amber-300',
      });
      cntResp++;
    }
    if (thresholds.includeCritical && (d.isOhca || d.isMajorTrauma || d.isStroke || d.isMI)) {
      tags.push({
        text: d.criticalCategory.replace(/^\d+\.\s*/, ''),
        cls: 'bg-red-600 text-white border-red-700',
      });
      cntCrit++;
    }
    if (thresholds.includeAnomaly && d.hasTimeInversion) {
      tags.push({
        text: d.rawTimeAnomaly || '時序異常/倒置',
        cls: 'bg-slate-800 text-amber-300 border-slate-700',
      });
      cntAnom++;
    }

    if (tags.length > 0) {
      flagged.push({ ...d, alertTags: tags });
    }
  });

  if (thresholds.sortBy === 'totalDesc') {
    flagged.sort((a, b) => (b.totalMissionMin ?? -1) - (a.totalMissionMin ?? -1));
  } else if (thresholds.sortBy === 'hospDesc') {
    flagged.sort((a, b) => (b.hospitalTurnaroundMin ?? -1) - (a.hospitalTurnaroundMin ?? -1));
  } else if (thresholds.sortBy === 'respDesc') {
    flagged.sort((a, b) => (b.responseMin ?? -1) - (a.responseMin ?? -1));
  } else {
    flagged.sort((a, b) => b.alertTags.length - a.alertTags.length);
  }

  return {
    flagged,
    counts: { total: cntTotal, hosp: cntHosp, resp: cntResp, crit: cntCrit, anom: cntAnom },
  };
}
