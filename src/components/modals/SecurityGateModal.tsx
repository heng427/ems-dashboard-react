import { useState } from 'react';
import { Lock } from 'lucide-react';
import { authenticateGas } from '@/services/gasApi';
import { useEmsStore } from '@/store/useEmsStore';

export function SecurityGateModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}) {
  const { gasApiUrl, setAuthSession } = useEmsStore();
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setError('請輸入內部通行碼');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await authenticateGas(gasApiUrl, passcode.trim());
      if (!res.ok || !res.token) {
        setError(res.error || '通行碼錯誤，請重新確認！');
        setSubmitting(false);
        return;
      }
      setAuthSession(res.token, res.policy);
      setPasscode('');
      onClose();
      await onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : '驗證連線失敗');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 text-center space-y-5"
      >
        <div className="w-14 h-14 bg-red-600 text-white rounded-2xl mx-auto flex items-center justify-center shadow-lg">
          <Lock className="w-7 h-7" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">第四大隊救護分析系統 • 內部管制</h2>
          <p className="text-xs text-slate-500 mt-1.5">
            Apps Script 後端已啟用通行碼驗證，請輸入大隊內部通行碼取得查詢授權
          </p>
        </div>
        <div className="space-y-3">
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="請輸入大隊內部通行碼..."
            className="w-full text-center text-base tracking-widest bg-slate-50 border border-slate-300 focus:border-red-600 focus:bg-white rounded-xl px-4 py-3 outline-none transition"
            autoFocus
          />
          {error && <p className="text-xs font-bold text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="w-1/3 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold py-3 rounded-xl transition cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="w-2/3 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold py-3 rounded-xl shadow-md transition cursor-pointer"
            >
              {submitting ? '驗證中...' : '驗證並載入資料'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
