import { useState } from 'react';
import { CloudDownload, Link as LinkIcon, RefreshCw, SlidersHorizontal, Table } from 'lucide-react';
import {
  convertToGoogleCsvUrls,
  fetchGasBranches,
  fetchGasCases,
  fetchGasMeta,
} from '@/services/gasApi';
import { useEmsStore } from '@/store/useEmsStore';
import { parseTabularText, parseWorkbookBuffer } from '@/utils/excelExport';
import { cleanChineseText, getRowField } from '@/utils/normalizer';

export function DataSourceBar({
  onRequireAuth,
}: {
  onRequireAuth: (pendingSync: () => Promise<void>) => void;
}) {
  const {
    gasApiUrl,
    setGasApiUrl,
    authToken,
    mergeVehicleNum,
    setMergeVehicleNum,
    normalizedCases,
    headers,
    mapping,
    setMapping,
    loadRawDataset,
    setBranchRefs,
    setSecurityPolicy,
    showAdvancedPanel,
    showToast,
  } = useEmsStore();

  const [urlInput, setUrlInput] = useState(gasApiUrl);
  const [syncYear, setSyncYear] = useState('ALL');
  const [loading, setLoading] = useState(false);
  const [showDirectPaste, setShowDirectPaste] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [localMapping, setLocalMapping] = useState(mapping);

  const syncFromGas = async (targetUrl: string, tokenOverride?: string) => {
    setLoading(true);
    try {
      const meta = await fetchGasMeta(targetUrl);
      if (meta.policy) {
        setSecurityPolicy(meta.policy);
      }
      const tokenToUse = tokenOverride ?? authToken;
      if (meta.isLocked && !tokenToUse) {
        setLoading(false);
        onRequireAuth(async () => {
          const latestToken = useEmsStore.getState().authToken;
          await syncFromGas(targetUrl, latestToken);
        });
        return;
      }

      const [casesRes, branchesRes] = await Promise.all([
        fetchGasCases(targetUrl, tokenToUse, syncYear),
        fetchGasBranches(targetUrl, tokenToUse).catch(() => ({ ok: false, branches: [] })),
      ]);

      if (!casesRes.ok) {
        if (casesRes.error?.includes('通行碼') || casesRes.error === 'UNAUTHORIZED') {
          setLoading(false);
          onRequireAuth(async () => {
            const latestToken = useEmsStore.getState().authToken;
            await syncFromGas(targetUrl, latestToken);
          });
          return;
        }
        throw new Error(casesRes.error || 'Apps Script 回傳錯誤');
      }

      if (branchesRes.ok && branchesRes.branches.length) {
        setBranchRefs(branchesRes.branches);
      }

      loadRawDataset(
        casesRes.rows,
        casesRes.headers,
        `GAS 同步 (${casesRes.rows.length.toLocaleString()} 筆${casesRes.cached ? ' • 快取' : ''})`,
        'emerald',
        'gas'
      );
      showToast(`成功從 Apps Script 載入 ${casesRes.rows.length.toLocaleString()} 筆資料！`);
    } catch (err) {
      showToast(`Apps Script 連線失敗：${err instanceof Error ? err.message : '未知錯誤'}`);
    } finally {
      setLoading(false);
    }
  };

  const syncFromPublicCsv = async (targetUrl: string) => {
    setLoading(true);
    try {
      const candidates = convertToGoogleCsvUrls(targetUrl);
      let lastErr: Error | null = null;
      for (const candidate of candidates) {
        try {
          const res = await fetch(candidate);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const text = await res.text();
          if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
            throw new Error('試算表未公開，請改用 Apps Script Web App 網址');
          }
          const { headers: parsedHeaders, rows } = parseTabularText(text);
          if (!rows.length) throw new Error('試算表無資料列');
          loadRawDataset(rows, parsedHeaders, `CSV 同步 (${rows.length.toLocaleString()} 筆)`, 'emerald', 'csv');
          showToast(`成功載入 ${rows.length.toLocaleString()} 筆 Google Sheets CSV 資料！`);
          return;
        } catch (e) {
          lastErr = e instanceof Error ? e : new Error(String(e));
        }
      }
      throw lastErr || new Error('CSV 讀取失敗');
    } catch (err) {
      showToast(`讀取受阻：${err instanceof Error ? err.message : '連線失敗'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      showToast('請先輸入 Apps Script Web App 網址或 Google Sheets 連結！');
      return;
    }
    setGasApiUrl(trimmed);
    if (trimmed.includes('script.google.com')) {
      await syncFromGas(trimmed);
    } else {
      await syncFromPublicCsv(trimmed);
    }
  };

  const handleDirectPaste = () => {
    if (!pasteText.trim()) {
      showToast('請先貼上表格內容！');
      return;
    }
    try {
      const { headers: h, rows } = parseTabularText(pasteText.trim());
      if (!rows.length) throw new Error('無有效資料列');
      loadRawDataset(rows, h, `直貼資料 (${rows.length.toLocaleString()} 筆)`, 'emerald', 'paste');
      setShowDirectPaste(false);
      showToast(`成功解析 ${rows.length.toLocaleString()} 筆直貼救護資料！`);
    } catch {
      showToast('解析貼上內容失敗，請確認包含第一列標題。');
    }
  };

  const handleFileUpload = async (file: File | undefined, type: 'main' | 'branch') => {
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const { headers: h, rows } = parseWorkbookBuffer(buf);
      if (!rows.length) {
        showToast('檔案內無資料列！');
        return;
      }
      if (type === 'branch') {
        const refs = rows
          .map((r) => ({
            name: cleanChineseText(getRowField(r, ['分隊', '分隊名稱', '單位']) || Object.values(r)[0], ''),
            address: cleanChineseText(getRowField(r, ['地址', '分隊地址', '駐地地址']) || Object.values(r)[1], ''),
            lat: parseFloat(getRowField(r, ['緯度', 'lat'])) || null,
            lng: parseFloat(getRowField(r, ['經度', 'lng'])) || null,
          }))
          .filter((b) => b.name);
        setBranchRefs(refs);
        showToast(`已載入 ${refs.length} 筆分隊駐地資料！`);
      } else {
        loadRawDataset(rows, h, `本機檔案 (${rows.length.toLocaleString()} 筆)`, 'emerald', 'local');
        setLocalMapping(useEmsStore.getState().mapping);
        showToast(`成功匯入 ${rows.length.toLocaleString()} 筆本機救護紀錄！`);
      }
    } catch {
      showToast('檔案讀取失敗，請確認為有效的 Excel 或 CSV 檔。');
    }
  };

  const totalOhca = normalizedCases.filter((d) => d.isOhca).length;
  const totalTrauma = normalizedCases.filter((d) => d.isMajorTrauma).length;
  const totalStroke = normalizedCases.filter((d) => d.isStroke).length;
  const totalMi = normalizedCases.filter((d) => d.isMI).length;
  const validCoords = normalizedCases.filter((d) => d.lat !== null && d.lng !== null).length;

  return (
    <>
      <section className="bg-white rounded-xl shadow-sm border-2 border-blue-500/80 p-4 sm:p-5 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="bg-blue-600 text-white p-1.5 rounded-lg flex items-center justify-center shrink-0">
              <LinkIcon className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 flex flex-wrap items-center gap-2">
                Apps Script / Google Sheets 雲端資料庫同步
                <span className="text-[11px] bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full font-semibold">
                  🛡️ 去識別化與無證號防護啟動中
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                推薦貼上 Google Apps Script Web App URL（試算表免公開），或貼上公開 Google Sheets CSV 連結
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg cursor-pointer select-none self-start lg:self-auto">
            <input
              type="checkbox"
              checked={mergeVehicleNum}
              onChange={(e) => setMergeVehicleNum(e.target.checked)}
              className="rounded text-blue-600"
            />
            <span>合併同分隊車號 (福國91、92 → 福國)</span>
          </label>
        </div>

        {normalizedCases.length > 0 && (
          <div className="px-3.5 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
            ✅ <strong>解析完成（共 {normalizedCases.length.toLocaleString()} 件）：</strong>
            OHCA_修正 <strong>{totalOhca}</strong> ｜ 重大創傷 <strong>{totalTrauma}</strong> ｜ 腦中風{' '}
            <strong>{totalStroke}</strong> ｜ 心肌梗塞 <strong>{totalMi}</strong> ｜ 🗺️ 地圖可定位{' '}
            <strong>{validCoords.toLocaleString()}</strong> 件
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="貼上 Apps Script Web App 網址 (https://script.google.com/macros/s/.../exec) 或試算表連結"
            className="flex-grow text-sm bg-slate-50 border border-slate-300 focus:bg-white focus:border-blue-500 rounded-xl px-4 py-2.5 text-slate-800 outline-none transition"
          />

          <select
            value={syncYear}
            onChange={(e) => setSyncYear(e.target.value)}
            className="text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 font-semibold text-slate-700 outline-none"
            title="GAS 依年份讀取"
          >
            <option value="ALL">全部年份</option>
            <option value="2026">2026年</option>
            <option value="2025">2025年</option>
            <option value="2024">2024年</option>
          </select>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={handleSync}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-xl shadow-sm transition flex items-center gap-2 cursor-pointer"
            >
              <CloudDownload className="w-4 h-4" />
              <span>{loading ? '同步中...' : '載入雲端資料'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowDirectPaste(!showDirectPaste)}
              className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs sm:text-sm font-semibold px-3.5 py-2.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              <Table className="w-4 h-4" />
              <span>直接貼上表格內容</span>
            </button>
          </div>
        </div>

        {showDirectPaste && (
          <div className="p-4 bg-indigo-50/70 rounded-xl border border-indigo-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-950">
                📋 免網址直貼模式：在 Google Sheets 全選複製後貼入下方框內：
              </span>
              <button
                type="button"
                onClick={handleDirectPaste}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-1.5 rounded-lg shadow-sm cursor-pointer"
              >
                立即解析貼上資料
              </button>
            </div>
            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="請在此按 Cmd+V / Ctrl+V 貼上表格內容（含第一列標題）..."
              className="w-full text-xs bg-white border border-indigo-300 rounded-lg p-2.5 font-mono outline-none"
            />
          </div>
        )}
      </section>

      {showAdvancedPanel && (
        <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="bg-slate-50 px-5 py-3 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-slate-800 text-sm">
              <SlidersHorizontal className="w-4 h-4 text-blue-600" />
              <span>本機 Excel / CSV 檔案匯入 &amp; 欄位自動對應微調</span>
            </div>
            <span className="text-xs text-slate-500">
              {headers.length ? `已偵測 ${headers.length} 個欄位` : '尚未偵測到標題列'}
            </span>
          </div>

          <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-3">
              <div className="border border-dashed border-slate-300 bg-slate-50 rounded-xl p-4">
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  📂 上傳本機救護案件檔 (.xlsx / .xls / .csv)
                </label>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => handleFileUpload(e.target.files?.[0], 'main')}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-700 file:text-white hover:file:bg-slate-800 cursor-pointer"
                />
              </div>
              <div className="border border-dashed border-slate-300 bg-slate-50 rounded-xl p-4">
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  🚒 各分隊駐地地址對照表 (選填)
                </label>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => handleFileUpload(e.target.files?.[0], 'branch')}
                  className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-600 file:text-white hover:file:bg-slate-700 cursor-pointer"
                />
              </div>
            </div>

            <div className="lg:col-span-7 bg-slate-50 rounded-xl p-4 border border-slate-200 flex flex-col justify-between">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {(
                  [
                    ['branch', '出勤單位/分隊欄位 *'],
                    ['date', '發生日期欄位 *'],
                    ['disease', '急救原因/病症欄位 *'],
                    ['category', '案件類型欄位'],
                    ['location', '發生地點/地址欄位 *'],
                    ['personnel', '出勤人員姓名欄位'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">{label}</label>
                    <select
                      value={localMapping[key] || mapping[key]}
                      onChange={(e) => setLocalMapping({ ...localMapping, [key]: e.target.value })}
                      className="w-full text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-2 outline-none"
                    >
                      {headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setMapping(localMapping);
                    showToast('已套用新欄位對應並重新統計！');
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-lg shadow-sm transition flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  套用欄位設定並重新統計
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
