# 第四大隊救護案件多維度樞紐與空間熱區分析系統（React + Apps Script 版）

本專案是依據 [ems-dashboard 分析規格](file:///Users/huangjianhua/.gemini/antigravity/scratch/ems-dashboard/README.md) 所重構的 **React + TypeScript + Vite** 前端與 **Google Apps Script (GAS)** 後端專案，完整保留並補齊原系統 8 大分析模組。

## 1. 快速啟動前端（本機開發）

```bash
npm install
npm run dev
```

啟動後可直接在畫面右上角點擊 **「模擬資料」**，立即體驗全部 8 個分析分頁，或透過「本機檔案與欄位」上傳 `.xlsx` / `.csv` 檔案。

## 2. 測試與建置

```bash
npm run test    # 執行 Vitest 核心運算單元測試
npm run build   # TypeScript 型別檢查與正式版打包 (dist/)
```

## 3. Google Apps Script 後端部署步驟

1. 開啟您的 Google Sheets（包含工作表 `清洗整合核心資料` 與選填的 `分隊駐地對照`）。
2. 點選上方選單 **「擴充功能」→「Apps Script」**。
3. 將本專案 `gas/` 資料夾內的檔案依序建立／貼入 Apps Script 編輯器：
   - `Code.gs`
   - `Auth.gs`
   - `Deidentify.gs`
   - `SheetRepo.gs`
   - `appsscript.json`（可在專案設定勾選「顯示 appsscript.json 資訊清單檔案」）
4. （選填）於 **專案設定 → 指令碼屬性 (Script Properties)** 新增：
   - `PASSCODE_HASH`：若需啟用通行碼鎖定，填入通行碼的 SHA-256 雜湊值（64 字元小寫 hex）
   - `SHEET_CASES_NAME`：預設為 `清洗整合核心資料`
   - `SHEET_BRANCHES_NAME`：預設為 `分隊駐地對照`
5. 點選右上角 **「部署」→「新增部署作業」→ 類型選「網頁應用程式」**：
   - 執行身分：**我 (Me)**
   - 誰可以存取：**所有人 (Anyone)**
6. 複製產生的 `https://script.google.com/macros/s/.../exec` 網址，貼入前端輸入框或寫入 `.env` 的 `VITE_GAS_API_URL` 即可！
