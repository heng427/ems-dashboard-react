import { LANDMARK_COORDS } from '@/constants/landmarks';
import type { RawRow } from '@/types/ems';

const UNITS = [
  '福國91', '福國92', '石牌91', '石牌92', '北投91', '北投92',
  '光明91', '天母91', '士林91', '士林92', '社子91', '關渡91',
  '大同91', '圓山91',
];

const DISEASES = [
  '車禍創傷', '急病(呼吸困難)', 'OHCA', '跌倒外傷',
  '胸痛/疑似ACS', '急性腦中風', '昏厥/意識不清', '發燒/感染', '精神異常',
];

const HOSPITALS = [
  '臺北榮總', '振興醫院', '新光醫院', '臺北市立聯合醫院陽明院區',
  '馬偕紀念醫院', '和信治癌中心醫院', '',
];

const EMT_NAMES = [
  '林志明', '陳建宏', '張家豪', '王俊傑', '李冠宇', '黃柏翰',
  '吳宗翰', '劉威廷', '蔡承恩', '楊子賢', '許家維', '鄭宇翔',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatClock(totalMin: number): string {
  const wrapped = ((totalMin % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(wrapped / 60))}:${pad2(Math.floor(wrapped % 60))}`;
}

export function generateDemoRows(count = 240): RawRow[] {
  const rows: RawRow[] = [];

  for (let i = 0; i < count; i++) {
    const unit = UNITS[i % UNITS.length];
    const monthNum = (i % 12) + 1;
    const dayNum = (i % 28) + 1;
    const yearNum = i % 5 === 0 ? 2025 : 2026;
    const stdDate = `${yearNum}-${pad2(monthNum)}-${pad2(dayNum)}`;

    const disease = DISEASES[i % DISEASES.length];
    const isOhca = disease === 'OHCA';
    const isTrauma = disease.includes('創傷') || disease.includes('跌倒');
    const isStroke = disease.includes('中風');
    const isMi = disease.includes('胸痛');

    const lm = LANDMARK_COORDS[i % LANDMARK_COORDS.length];
    const addr = `臺北市士林區${lm.kw}附近${(i % 180) + 1}號`;

    const acceptMin = ((i * 37) % 24) * 60 + ((i * 13) % 60);
    const turnout = 1 + (i % 2);
    const resp = 3 + (i % 8); // 部分超過 8 分鐘觸發警示
    const scene = 7 + (i % 15);
    const transport = 6 + (i % 14);
    const hospStay = i % 19 === 0 ? 38 : 10 + (i % 22); // 部分超過 30 分鐘滯留
    const ret = 8 + (i % 15);

    // 刻意製造少數時間倒置異常案件供測試
    const isTimeAnomaly = i % 47 === 0;
    const tDispatch = acceptMin + turnout;
    const tArrive = isTimeAnomaly ? tDispatch - 3 : tDispatch + resp;
    const tLeave = tArrive + scene;
    const hosp = HOSPITALS[i % HOSPITALS.length];
    const tHospital = hosp ? tLeave + transport : null;
    const tClear = tHospital !== null ? tHospital + hospStay : null;
    const tReturn = (tClear ?? tLeave) + ret;

    const emt1 = EMT_NAMES[i % EMT_NAMES.length];
    const emt2 = EMT_NAMES[(i + 3) % EMT_NAMES.length];

    rows.push({
      案號: `115${pad2(monthNum)}${pad2(dayNum)}${String(1000 + i)}`,
      系統ID: `SYS-${20000 + i}`,
      年份: `${yearNum}年`,
      月份: `${monthNum}月`,
      日: `${dayNum}日`,
      標準日期: stdDate,
      出勤單位1_清洗: unit,
      '出勤單位1-受理時間': formatClock(acceptMin),
      '出勤單位1-出勤時間': formatClock(tDispatch),
      '出勤單位1-到達時間': formatClock(tArrive),
      '出勤單位1-離開時間': formatClock(tLeave),
      '出勤單位1-到院時間': tHospital !== null ? formatClock(tHospital) : '',
      '出勤單位1-離院時間': tClear !== null ? formatClock(tClear) : '',
      '出勤單位1-返隊時間': formatClock(tReturn),
      時間軸異常註記: isTimeAnomaly ? '到達時間早於出勤時間' : '',
      調整後急救原因歸類: disease,
      案件類型_標準化: isTrauma ? '創傷' : '非創傷',
      OHCA_修正: isOhca ? '是' : '否',
      旁觀者CPR: isOhca && i % 2 === 0 ? '是' : '否',
      使用PAD: isOhca && i % 3 === 0 ? '是' : '否',
      ROSC_狀態: isOhca && i % 4 === 0 ? '是' : '否',
      危急_修正: isOhca || isStroke || isMi || i % 7 === 0 ? '是' : '否',
      GCS眼睛1: isTrauma && i % 10 === 0 ? 3 : 4,
      GCS語言1: isTrauma && i % 10 === 0 ? 4 : 5,
      GCS運動1: isTrauma && i % 10 === 0 ? 5 : 6,
      MI登錄1: isMi ? '是' : '無',
      檢傷分級: isOhca ? '1級' : i % 3 === 0 ? '2級' : '3級',
      標準化年齡_歲: 22 + (i % 70),
      送往醫院: hosp,
      '送醫/未送醫原因': hosp ? '正常送醫' : '家屬拒送',
      行政區: i % 2 === 0 ? '士林區' : '北投區',
      正規化地理編碼地址: addr,
      緯度: lm.lat,
      經度: lm.lng,
      'EMT1.1': emt1,
      'EMT2.1': emt2,
    });
  }

  return rows;
}
