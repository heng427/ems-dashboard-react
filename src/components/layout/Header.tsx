import { Activity, Database, Sliders, Trash2 } from 'lucide-react';
import { generateDemoRows } from '@/services/mockData';
import { useEmsStore } from '@/store/useEmsStore';

export function Header() {
  const {
    dataBadge,
    showAdvancedPanel,
    setShowAdvancedPanel,
    loadRawDataset,
    clearAllData,
    showToast,
  } = useEmsStore();

  const badgeColors: Record<string, string> = {
    slate: 'bg-slate-800 text-slate-300 border-slate-700',
    emerald: 'bg-emerald-950 text-emerald-300 border-emerald-700',
    amber: 'bg-amber-950 text-amber-300 border-amber-700',
    blue: 'bg-blue-950 text-blue-300 border-blue-700',
  };

  const handleLoadDemo = () => {
    const rows = generateDemoRows(240);
    const headers = Object.keys(rows[0] || {});
    loadRawDataset(rows, headers, `模擬資料 (${rows.length} 筆)`, 'amber', 'demo');
    showToast(`已載入 ${rows.length} 筆模擬救護案件資料！`);
  };

  const handleClear = () => {
    clearAllData();
    showToast('已清除全部資料！');
  };

  return (
    <header className="bg-slate-900 text-white shadow-lg border-b border-slate-800 sticky top-0 z-30">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="bg-red-600 p-2 rounded-lg shadow-inner flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-lg font-bold tracking-wide truncate flex items-center gap-2">
              第四大隊救護案件多維度樞紐與空間熱區分析系統
              <span className="hidden xl:inline-block text-[11px] bg-red-950 text-red-300 border border-red-500/40 px-2 py-0.5 rounded-full font-mono">
                REACT V3.0
              </span>
            </h1>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              Apps Script API 串接 • 無證號去識別化 • 自然月序 1-12月 • P10/P90 時間稽核 • NLSC GIS 熱區
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span
            className={`hidden 2xl:inline-block text-xs font-medium px-2.5 py-1 rounded-full border ${badgeColors[dataBadge.tone]}`}
          >
            {dataBadge.text}
          </span>

          <button
            type="button"
            onClick={handleLoadDemo}
            className="bg-slate-700 hover:bg-slate-600 text-white text-xs font-medium px-2.5 py-2 rounded-lg transition flex items-center gap-1.5 cursor-pointer"
          >
            <Database className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">模擬資料</span>
          </button>

          <button
            type="button"
            onClick={handleClear}
            className="bg-red-950/90 hover:bg-red-800 text-red-200 border border-red-700/80 text-xs font-bold px-2.5 py-2 rounded-lg transition flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4 text-red-400" />
            <span className="hidden sm:inline">清除資料</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAdvancedPanel(!showAdvancedPanel)}
            className={`border text-xs font-medium px-2.5 py-2 rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
              showAdvancedPanel
                ? 'bg-blue-600 border-blue-500 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
            }`}
          >
            <Sliders className="w-4 h-4 text-blue-400" />
            <span className="hidden lg:inline">本機檔案與欄位</span>
          </button>
        </div>
      </div>
    </header>
  );
}
