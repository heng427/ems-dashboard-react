import { LANDMARK_COORDS } from '@/constants/landmarks';
import type {
  ColumnMapping,
  NormalizedCase,
  RawRow,
  SecurityPolicy,
} from '@/types/ems';

export function cleanChineseText(val: unknown, fallback = ''): string {
  if (val === undefined || val === null) return fallback;
  const s = String(val).replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
  return s || fallback;
}

export function getRowField(row: RawRow | null | undefined, candidates: string[]): string {
  if (!row) return '';
  for (const key of candidates) {
    if (row[key] !== undefined && row[key] !== null && String(row[key]).trim() !== '') {
      return String(row[key]).trim();
    }
  }
  return '';
}

export function isTruthyFlag(val: unknown): boolean {
  if (typeof val === 'boolean') return val;
  const s = String(val ?? '').trim().toLowerCase();
  return ['true', '1', 'yes', 'y', '是', '有', '陽性', '異常', 'ok'].includes(s);
}

export function isResidualTaiwanId(token: string): boolean {
  return /^[A-Z][12]\d{8}$/i.test(token.trim());
}

export function roundOneDec(val: number): number {
  return Math.round(val * 10) / 10;
}

export function parseNumToken(str: string): number {
  const m = String(str || '').match(/\d+/);
  return m ? parseInt(m[0], 10) : 9999;
}

export function compareYearStr(a: string, b: string): number {
  return parseNumToken(a) - parseNumToken(b);
}

export function compareMonthStr(a: string, b: string): number {
  return parseNumToken(a) - parseNumToken(b);
}

export function compareDayStr(a: string, b: string): number {
  return parseNumToken(a) - parseNumToken(b);
}

export function splitDateParts(
  dateStr: string,
  explicitYear?: string,
  explicitMonth?: string,
  explicitDay?: string
): { year: string; month: string; day: string; stdDate: string } {
  let y = '';
  let m = '';
  let d = '';

  const str = String(dateStr || '').trim();
  const match = str.match(/(\d{2,4})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
  if (match) {
    let yr = parseInt(match[1], 10);
    if (yr < 1911) yr += 1911; // 民國年轉西元年
    y = `${yr}年`;
    m = `${parseInt(match[2], 10)}月`;
    d = `${parseInt(match[3], 10)}日`;
  }

  if (explicitYear && /\d+/.test(explicitYear)) {
    let yr = parseInt(explicitYear.match(/\d+/)![0], 10);
    if (yr < 1911) yr += 1911;
    y = `${yr}年`;
  }
  if (explicitMonth && /\d+/.test(explicitMonth)) {
    m = `${parseInt(explicitMonth.match(/\d+/)![0], 10)}月`;
  }
  if (explicitDay && /\d+/.test(explicitDay)) {
    d = `${parseInt(explicitDay.match(/\d+/)![0], 10)}日`;
  }

  const yNum = y ? parseInt(y, 10) : 0;
  const mNum = m ? String(parseInt(m, 10)).padStart(2, '0') : '01';
  const dNum = d ? String(parseInt(d, 10)).padStart(2, '0') : '01';
  const stdDate = yNum ? `${yNum}-${mNum}-${dNum}` : str || '日期未詳';

  return {
    year: y || '年份未詳',
    month: m || '月份未詳',
    day: d || '日期未詳',
    stdDate,
  };
}

export function extractWeekday(stdDateStr: string): string {
  const m = stdDateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '星期未詳';
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const names = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
  return names[dt.getDay()] || '星期未詳';
}

export function parseTimeMinutes(timeVal: string): number | null {
  if (!timeVal) return null;
  const s = String(timeVal).trim();
  const match = s.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!match) return null;
  const hh = parseInt(match[1], 10);
  const mm = parseInt(match[2], 10);
  const ss = match[3] ? parseInt(match[3], 10) : 0;
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm + ss / 60;
}

export function diffMinutes(
  startMin: number | null,
  endMin: number | null,
  maxValid = 300
): number | null {
  if (startMin === null || endMin === null) return null;
  let diff = endMin - startMin;
  if (diff < -720) diff += 1440; // 跨午夜補償
  if (diff < 0 || diff > maxValid) return null;
  return roundOneDec(diff);
}

export function formatClockDisplay(rawVal: string): string {
  if (!rawVal) return '--:--';
  const match = String(rawVal).match(/(\d{1,2}:\d{2})/);
  return match ? match[1] : '--:--';
}

export function maskSensitiveAddress(addr: string, enabled = true): string {
  if (!addr) return '未註明地點';
  if (!enabled) return addr;
  return addr
    .replace(/(\d+)\s*號(?:\s*之\s*\d+)?/g, '***號')
    .replace(/(\d+)\s*[-之]\s*\d+\s*號/g, '***號')
    .replace(/(\d+)\s*[樓F]/gi, '**樓');
}

export function cleanRoadName(addr: string): string {
  if (!addr || addr === '未註明地點') return '未註明地點';
  const m = addr.match(/([\u4e00-\u9fa5]{2,10}(?:路|街|大道|巷|弄|橋|站|醫院|大學)(?:[一二三四五六七八九十\d]+段)?)/);
  return m ? m[1] : maskSensitiveAddress(addr, true);
}

export function getAgeGroup(ageVal: number): string {
  if (isNaN(ageVal) || ageVal < 0 || ageVal > 130) return '年齡未詳';
  if (ageVal < 18) return '0-17 歲 (兒少)';
  if (ageVal < 40) return '18-39 歲 (青壯)';
  if (ageVal < 65) return '40-64 歲 (中年)';
  if (ageVal < 80) return '65-79 歲 (高齡)';
  return '80 歲以上 (超高齡)';
}

export function getTimeBucket(mins: number | null, type: 'response' | 'hospital' | 'total'): string {
  if (mins === null) return '無紀錄';
  if (type === 'response') {
    if (mins <= 4) return '≤ 4 分 (極速)';
    if (mins <= 6) return '4-6 分 (標準)';
    if (mins <= 8) return '6-8 分 (偏慢)';
    return '> 8 分 (延遲警示)';
  }
  if (type === 'hospital') {
    if (mins <= 15) return '≤ 15 分 (順暢)';
    if (mins <= 30) return '15-30 分 (正常)';
    return '> 30 分 (滯留警示)';
  }
  if (mins <= 45) return '≤ 45 分';
  if (mins <= 90) return '45-90 分';
  return '> 90 分 (超時警示)';
}

export function fallbackGeocodeFromAddress(addr: string): { lat: number; lng: number; isApprox: boolean } | null {
  if (!addr) return null;
  for (const lm of LANDMARK_COORDS) {
    if (addr.includes(lm.kw)) {
      const hash = addr.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
      const jLat = ((hash % 11) - 5) * 0.00018;
      const jLng = (((hash * 7) % 11) - 5) * 0.00018;
      return {
        lat: Number((lm.lat + jLat).toFixed(6)),
        lng: Number((lm.lng + jLng).toFixed(6)),
        isApprox: true,
      };
    }
  }
  return null;
}

export function applyDeterministicJitter(
  lat: number,
  lng: number,
  seedStr: string,
  enabled = true
): { lat: number; lng: number } {
  if (!enabled) return { lat, lng };
  let h1 = 0;
  let h2 = 0;
  for (let i = 0; i < seedStr.length; i++) {
    const c = seedStr.charCodeAt(i);
    h1 = ((h1 << 5) - h1 + c) | 0;
    h2 = ((h2 << 7) - h2 + c * 3) | 0;
  }
  const dLat = ((Math.abs(h1) % 21) - 10) * 0.000027;
  const dLng = ((Math.abs(h2) % 21) - 10) * 0.00003;
  return {
    lat: Number((lat + dLat).toFixed(6)),
    lng: Number((lng + dLng).toFixed(6)),
  };
}

export function autoDetectColumns(headers: string[]): ColumnMapping {
  const cleanHeaders = headers.map((h) => String(h || '').replace(/^\uFEFF/, '').trim());
  const pickBest = (candidates: string[]) => {
    for (const c of candidates) {
      const exact = cleanHeaders.find((h) => h === c);
      if (exact) return exact;
    }
    for (const c of candidates) {
      const partial = cleanHeaders.find((h) => h.includes(c));
      if (partial) return partial;
    }
    return cleanHeaders[0] || '';
  };

  return {
    branch: pickBest(['整合分隊', '出勤單位1_清洗', '出勤單位1', '出勤分隊', '分隊']),
    date: pickBest(['標準日期', '日期_標準', '日期', '發生時間', '報案日期']),
    disease: pickBest(['調整後急救原因歸類', '非創傷-原因', '創傷-原因', '主訴1', '急救原因']),
    category: pickBest(['案件類型_標準化', '創傷/非創傷', '案件類型']),
    location: pickBest(['正規化地理編碼地址', '發生地點', '地址', '地點']),
    personnel: pickBest(['EMT1.1', 'EMT1_姓名', '出勤人員']),
  };
}

export function normalizeCases(
  rawRows: RawRow[],
  headers: string[],
  mapping: ColumnMapping,
  mergeVehicle: boolean,
  policy: SecurityPolicy
): NormalizedCase[] {
  const emtNameCols: string[] = [];
  for (let i = 1; i <= 8; i++) {
    const c1 = `EMT${i}.1`;
    const c2 = `EMT${i}_姓名`;
    if (headers.includes(c1)) emtNameCols.push(c1);
    else if (headers.includes(c2)) emtNameCols.push(c2);
  }

  const parsePreMin = (val: string) => {
    const n = parseFloat(val);
    return !isNaN(n) && n >= 0 && n <= 720 ? roundOneDec(n) : null;
  };

  return rawRows.map((row, idx) => {
    const rawUnit = cleanChineseText(
      getRowField(row, ['出勤單位1_清洗', '出勤單位1']) || (mapping.branch ? row[mapping.branch] : ''),
      '未分類單位'
    );
    const baseBranch =
      cleanChineseText(getRowField(row, ['整合分隊']), '') ||
      rawUnit.replace(/\d+$/, '').trim() ||
      rawUnit;
    const cleanBranch = mergeVehicle ? baseBranch : rawUnit;

    const rawDateInput =
      mapping.date && row[mapping.date]
        ? String(row[mapping.date]).trim()
        : cleanChineseText(getRowField(row, ['標準日期', '日期_標準', '日期']), '');
    const explicitYear = getRowField(row, ['年份', '西元年']);
    const explicitMonth = getRowField(row, ['月份']);
    const explicitDay = getRowField(row, ['日', '日期_日']);
    const { year, month, day, stdDate } = splitDateParts(
      rawDateInput,
      explicitYear,
      explicitMonth,
      explicitDay
    );
    const weekday = extractWeekday(stdDate);

    const tAcceptStr = cleanChineseText(getRowField(row, ['出勤單位1-受理時間', '受理時間']), '');
    const tDispatchStr = cleanChineseText(getRowField(row, ['出勤單位1-出勤時間', '出勤時間']), '');
    const tArriveStr = cleanChineseText(getRowField(row, ['出勤單位1-到達時間', '到達時間']), '');
    const tLeaveStr = cleanChineseText(getRowField(row, ['出勤單位1-離開時間', '離開時間']), '');
    const tHospitalStr = cleanChineseText(getRowField(row, ['出勤單位1-到院時間', '到院時間']), '');
    const tClearStr = cleanChineseText(getRowField(row, ['出勤單位1-離院時間', '離院時間']), '');
    const tReturnStr = cleanChineseText(getRowField(row, ['出勤單位1-返隊時間', '返隊時間']), '');

    const caseId = cleanChineseText(getRowField(row, ['案號', 'TEMSIS號碼']), '');
    const sysId = cleanChineseText(getRowField(row, ['系統ID']), '');

    const tAccept = parseTimeMinutes(tAcceptStr || stdDate);
    const tDispatch = parseTimeMinutes(tDispatchStr);
    const tArrive = parseTimeMinutes(tArriveStr);
    const tLeave = parseTimeMinutes(tLeaveStr);
    const tHospital = parseTimeMinutes(tHospitalStr);
    const tClear = parseTimeMinutes(tClearStr);
    const tReturn = parseTimeMinutes(tReturnStr);

    const hour = tAccept !== null ? Math.floor(tAccept / 60) % 24 : null;
    let timeSlot = '時段未詳';
    if (hour !== null) {
      if (hour >= 6 && hour < 12) timeSlot = '早班尖峰 (06-12時)';
      else if (hour >= 12 && hour < 18) timeSlot = '午間時段 (12-18時)';
      else if (hour >= 18 && hour < 24) timeSlot = '晚間尖峰 (18-24時)';
      else timeSlot = '深夜凌晨 (00-06時)';
    }

    const turnoutMin = parsePreMin(getRowField(row, ['出動時間_分'])) ?? diffMinutes(tAccept, tDispatch, 30);
    const responseMin = parsePreMin(getRowField(row, ['反應時間_分'])) ?? diffMinutes(tDispatch, tArrive, 90);
    const onSceneMin = parsePreMin(getRowField(row, ['現場處置時間_分'])) ?? diffMinutes(tArrive, tLeave, 180);
    const transportMin = parsePreMin(getRowField(row, ['送醫時間_分'])) ?? diffMinutes(tLeave, tHospital, 120);
    const hospitalTurnaroundMin =
      parsePreMin(getRowField(row, ['醫院交接時間_分'])) ?? diffMinutes(tHospital, tClear, 300);
    const returnMin =
      parsePreMin(getRowField(row, ['返隊時間_分'])) ??
      (tClear !== null ? diffMinutes(tClear, tReturn, 180) : diffMinutes(tLeave, tReturn, 180));
    const totalMissionMin =
      parsePreMin(getRowField(row, ['總出勤時間_分'])) ?? diffMinutes(tAccept, tReturn, 480);

    const rawTimeAnomaly = cleanChineseText(getRowField(row, ['時間軸異常註記']), '');
    const hasTimeInversion =
      rawTimeAnomaly !== '' ||
      Boolean(tDispatchStr && tArriveStr && responseMin === null) ||
      Boolean(tHospitalStr && tClearStr && hospitalTurnaroundMin === null) ||
      Boolean(tAcceptStr && tReturnStr && totalMissionMin === null);

    const isBystanderCpr = isTruthyFlag(getRowField(row, ['旁觀者CPR', '旁觀者 CPR']));
    const isPadUsed = isTruthyFlag(getRowField(row, ['使用PAD', '使用 PAD']));
    const isRosc = isTruthyFlag(getRowField(row, ['ROSC_狀態', 'ROSC']));
    const isCritical = isTruthyFlag(getRowField(row, ['危急_修正', '危急']));

    const ageNumRaw = parseFloat(getRowField(row, ['標準化年齡_歲', '年齡']));
    const ageNum = isNaN(ageNumRaw) ? null : ageNumRaw;
    const ageGroup = getAgeGroup(ageNumRaw);

    let rawDisease = mapping.disease && row[mapping.disease] ? cleanChineseText(row[mapping.disease], '') : '';
    if (!rawDisease) {
      rawDisease = cleanChineseText(
        getRowField(row, ['調整後急救原因歸類', '非創傷-原因', '創傷-原因', '主訴1']),
        ''
      );
    }
    const caseType = cleanChineseText(getRowField(row, ['案件類型_標準化', '案件類型']), '急病');
    const rawCat = mapping.category && row[mapping.category] ? cleanChineseText(row[mapping.category], '非創傷') : '非創傷';

    const combinedClinicalText = [
      rawDisease,
      caseType,
      rawCat,
      getRowField(row, ['調整後急救原因細項']),
      getRowField(row, ['創傷-原因']),
      getRowField(row, ['非創傷-原因']),
      getRowField(row, ['心電圖判讀結果']),
      getRowField(row, ['主訴1']),
    ]
      .map((v) => cleanChineseText(v, ''))
      .join(' ');

    const isOhca =
      isTruthyFlag(getRowField(row, ['OHCA_修正', 'OHCA'])) ||
      /OHCA|到院前心肺功能停止|無呼吸心跳/i.test(combinedClinicalText);

    const gcsE = parseFloat(getRowField(row, ['GCS眼睛1']));
    const gcsV = parseFloat(getRowField(row, ['GCS語言1']));
    const gcsM = parseFloat(getRowField(row, ['GCS運動1']));
    const gcsTotal = !isNaN(gcsE) && !isNaN(gcsV) && !isNaN(gcsM) ? gcsE + gcsV + gcsM : null;
    const sbp1 = parseFloat(getRowField(row, ['收縮壓1_數值', '收縮壓1']));
    const isTraumaCase =
      rawCat.includes('創傷') ||
      caseType.includes('車禍') ||
      caseType.includes('創傷') ||
      rawDisease.includes('交通') ||
      rawDisease.includes('摔跌');
    const hasMajorTraumaKeyword = /重大創傷|創傷小組|創傷啟動|外傷啟動|穿透傷|截肢|連枷胸|骨盆骨折|高處墜落/.test(
      combinedClinicalText
    );
    const isMajorTrauma =
      !isOhca &&
      (hasMajorTraumaKeyword ||
        (isTraumaCase &&
          (isCritical || (gcsTotal !== null && gcsTotal <= 13) || (!isNaN(sbp1) && sbp1 > 0 && sbp1 < 90))));

    const strokeTestAbnormal = ['微笑測試', '左手舉臂', '右手舉臂', '言語測試'].some((col) =>
      isTruthyFlag(getRowField(row, [col]))
    );
    const hasStrokeKeyword = /腦中風|中風|CVA|腦血管|辛辛那提/.test(combinedClinicalText);
    const isStroke = !isOhca && (hasStrokeKeyword || strokeTestAbnormal);

    const miReg1 = cleanChineseText(getRowField(row, ['MI登錄1']), '');
    const hasMiReg = Boolean(miReg1 && !['false', '否', '無'].includes(miReg1.toLowerCase()));
    const hasMiKeyword = /心肌梗塞|STEMI|AMI|ST段上升|急性冠心症|ACS|心臟問題/i.test(combinedClinicalText);
    const isMI = !isOhca && (hasMiReg || hasMiKeyword);

    let criticalCategory = '一般案件';
    if (isOhca) criticalCategory = '1. OHCA';
    else if (isMajorTrauma) criticalCategory = '2. 重大創傷';
    else if (isStroke) criticalCategory = '3. 腦中風';
    else if (isMI) criticalCategory = '4. 心肌梗塞';
    else if (isCritical) criticalCategory = '5. 其他危急個案';

    if (isOhca && !rawDisease.toUpperCase().includes('OHCA')) {
      rawDisease = 'OHCA';
    }
    if (!rawDisease) rawDisease = '一般/未註明';

    const rawHospital = cleanChineseText(getRowField(row, ['送往醫院']), '');
    const nonTransReason = cleanChineseText(getRowField(row, ['送醫/未送醫原因']), '未註明原因');
    const ohcaLayer =
      cleanChineseText(getRowField(row, ['OHCA處置分層']), '') ||
      (isOhca
        ? rawHospital || isTruthyFlag(getRowField(row, ['CPR處置']))
          ? '實際急救/送醫OHCA'
          : '現場死亡/家屬拒送(未急救)'
        : '非OHCA');

    const hospital = rawHospital ? rawHospital : `未送醫 (${nonTransReason})`;
    const transportStatus: '已送醫' | '未送醫/拒送' = rawHospital ? '已送醫' : '未送醫/拒送';

    const district = cleanChineseText(getRowField(row, ['行政區']), '未註明行政區');
    const rawLocInput =
      mapping.location && row[mapping.location]
        ? cleanChineseText(row[mapping.location], '未註明地點')
        : cleanChineseText(getRowField(row, ['正規化地理編碼地址', '發生地點']), '未註明地點');
    const locationDisplay = maskSensitiveAddress(rawLocInput, policy.maskAddress);
    const locationClean = cleanRoadName(rawLocInput);

    const rawLat = parseFloat(getRowField(row, ['緯度', 'lat', 'latitude', 'Y']));
    const rawLng = parseFloat(getRowField(row, ['經度', 'lng', 'lon', 'longitude', 'X']));
    const hasValidCoord =
      !isNaN(rawLat) && !isNaN(rawLng) && rawLat >= 21.5 && rawLat <= 25.5 && rawLng >= 119.0 && rawLng <= 122.5;
    let lat: number | null = hasValidCoord ? rawLat : null;
    let lng: number | null = hasValidCoord ? rawLng : null;
    let isApproxCoord = false;

    if (lat === null || lng === null) {
      const fallback = fallbackGeocodeFromAddress(rawLocInput);
      if (fallback) {
        lat = fallback.lat;
        lng = fallback.lng;
        isApproxCoord = true;
      }
    }
    if (lat !== null && lng !== null) {
      const jittered = applyDeterministicJitter(lat, lng, `${stdDate}_${idx}`, policy.jitterCoords);
      lat = jittered.lat;
      lng = jittered.lng;
    }

    let personnelList: string[] = [];
    if (emtNameCols.length > 0) {
      emtNameCols.forEach((col) => {
        const pVal = cleanChineseText(row[col], '');
        if (pVal && !isResidualTaiwanId(pVal) && !personnelList.includes(pVal)) {
          personnelList.push(pVal);
        }
      });
    } else if (mapping.personnel && row[mapping.personnel]) {
      personnelList = String(row[mapping.personnel])
        .split(/[,、;/&\s]+/)
        .map((s) => s.trim())
        .filter((s) => s && !isResidualTaiwanId(s));
    }

    const timelineStr = [tAcceptStr, tDispatchStr, tArriveStr, tLeaveStr, tHospitalStr, tClearStr, tReturnStr]
      .map(formatClockDisplay)
      .join(' → ');

    return {
      id: `${caseId || sysId || 'ROW'}_${idx}`,
      caseId,
      sysId,
      rawDate: stdDate,
      year,
      month,
      day,
      weekday,
      hour,
      timeSlot,
      branch: cleanBranch,
      rawUnit,
      disease: rawDisease,
      caseType,
      category: rawCat,
      district,
      locationDisplay,
      locationClean,
      lat,
      lng,
      isApproxCoord,
      hospital,
      transportStatus,
      nonTransportReason: nonTransReason,
      isOhca,
      isMajorTrauma,
      isStroke,
      isMI,
      criticalCategory,
      ohcaLayer,
      isBystanderCpr,
      isPadUsed,
      isRosc,
      isCritical,
      bystanderCprLabel: isBystanderCpr ? '有' : '無',
      roscLabel: isRosc ? '有' : '無',
      criticalLabel: isCritical ? '危急 (是)' : '非危急 (否)',
      triageLevel: cleanChineseText(getRowField(row, ['檢傷分級']), '未分級'),
      ageNum,
      ageGroup,
      turnoutMin,
      responseMin,
      onSceneMin,
      transportMin,
      hospitalTurnaroundMin,
      returnMin,
      totalMissionMin,
      hasTimeInversion,
      rawTimeAnomaly,
      timelineStr,
      responseBucket: getTimeBucket(responseMin, 'response'),
      hospitalBucket: getTimeBucket(hospitalTurnaroundMin, 'hospital'),
      totalMissionBucket: getTimeBucket(totalMissionMin, 'total'),
      personnelList,
      personnelDisplay: personnelList.join('、') || '-',
    };
  });
}
