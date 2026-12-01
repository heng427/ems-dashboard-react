import type { BranchRef, RawRow, SecurityPolicy } from '@/types/ems';

export interface GasMetaResponse {
  ok: boolean;
  isLocked: boolean;
  policy: SecurityPolicy;
  casesSheet: string;
  branchesSheet: string;
  updatedAt: string;
  error?: string;
}

export interface GasAuthResponse {
  ok: boolean;
  token?: string;
  policy?: SecurityPolicy;
  error?: string;
}

export interface GasCasesResponse {
  ok: boolean;
  count: number;
  headers: string[];
  rows: RawRow[];
  policy?: SecurityPolicy;
  cached?: boolean;
  error?: string;
}

export interface GasBranchesResponse {
  ok: boolean;
  branches: BranchRef[];
  error?: string;
}

export async function fetchGasMeta(apiUrl: string): Promise<GasMetaResponse> {
  const url = new URL(apiUrl);
  url.searchParams.set('action', 'meta');
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function authenticateGas(apiUrl: string, passcode: string): Promise<GasAuthResponse> {
  // 使用 text/plain 避開 Google Apps Script 不支援 OPTIONS preflight 的 CORS 問題
  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'auth', passcode }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchGasCases(
  apiUrl: string,
  token: string,
  year = 'ALL'
): Promise<GasCasesResponse> {
  const url = new URL(apiUrl);
  url.searchParams.set('action', 'cases');
  url.searchParams.set('year', year);
  if (token) url.searchParams.set('token', token);
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchGasBranches(apiUrl: string, token: string): Promise<GasBranchesResponse> {
  const url = new URL(apiUrl);
  url.searchParams.set('action', 'branches');
  if (token) url.searchParams.set('token', token);
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/**
 * 相容舊版：直接透過 Google Sheets 公開連結抓 CSV
 */
export function convertToGoogleCsvUrls(rawUrl: string): string[] {
  const url = rawUrl.trim();
  if (url.includes('output=csv') || url.includes('format=csv')) return [url];
  const gidMatch = url.match(/[#&?]gid=(\d+)/);
  const gidParam = gidMatch ? `&gid=${gidMatch[1]}` : '';

  const pubMatch = url.match(/\/spreadsheets\/d\/e\/([a-zA-Z0-9-_]+)/);
  if (pubMatch) {
    return [
      `https://docs.google.com/spreadsheets/d/e/${pubMatch[1]}/pub?output=csv${gidParam}`,
      `https://docs.google.com/spreadsheets/d/e/${pubMatch[1]}/pub?single=true&output=csv${gidParam}`,
    ];
  }

  const idMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (idMatch) {
    const id = idMatch[1];
    return [
      `https://docs.google.com/spreadsheets/d/${id}/export?format=csv${gidParam}`,
      `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv${gidParam}`,
    ];
  }
  return [url];
}
