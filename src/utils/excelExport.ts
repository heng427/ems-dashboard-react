import * as XLSX from 'xlsx';
import type { RawRow } from '@/types/ems';

export function exportAoAToExcel(aoa: Array<Array<string | number>>, filename: string, sheetName = '報表') {
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, filename);
}

export function parseWorkbookBuffer(buffer: ArrayBuffer): { headers: string[]; rows: RawRow[] } {
  const data = new Uint8Array(buffer);
  const wb = XLSX.read(data, { type: 'array' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<RawRow>(ws, { defval: '' });
  const headers = rows.length ? Object.keys(rows[0]) : [];
  return { headers, rows };
}

export function parseTabularText(text: string): { headers: string[]; rows: RawRow[] } {
  const wb = XLSX.read(text, { type: 'string' });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<RawRow>(ws, { defval: '' });
  const headers = rows.length ? Object.keys(rows[0]) : [];
  return { headers, rows };
}
