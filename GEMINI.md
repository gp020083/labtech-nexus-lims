# LabTech Nexus LIMS — Google AI Studio Build Mode 與 Antigravity 共享記憶庫

本檔案為 Google AI Studio Build Mode 與本地 Antigravity 之間的雙向共享記憶庫。在 AI Studio Build 修改程式碼或建立新對話時，請先閱讀並嚴格保留以下核心架構、資料庫配置、合規規則與紅線規範。

## 1. 線上環境與 Google Drive 資料庫配置
請勿刪除或擅自改動以下關鍵識別碼與連線設定：

- **正式環境網址 Vercel Production**：`https://labtech-nexus-lims.vercel.app/`，登入密碼：`labtech123`
- **GitHub 儲存庫**：`https://github.com/gp020083/labtech-nexus-lims`，推送至 `main` 分支後自動觸發 Vercel 部署
- **Google 帳號**：`bentktk2024@gmail.com`
- **Google Drive 總目錄 `LabTech_Platform_Database` ID**：`1IWkytx4cqWHlPZJuhI3Rj8RF9okF2w3g`
- **Google Drive 私有資料庫資料夾 `00_Database` ID**：`1N9LPfqraNMpOiT-G7bCKx3ixi19aGY91`
- **即時狀態檔 `labtech_db_state.json` ID**：`1J1UwUlA0-0ezoY_Q-jyf6wOQxo1TpW-Z`
- **Google Sheet 資料庫總表 `LabTech_LIMS_Database` ID**：`1m_-woyQFFGBuvz7rLFONnnTnWTXkrNIImukiGAJayMY`，自動同步四個分頁：`Jobs`、`Equipment`、`Loans_History`、`Calendar_Events`
- **Apps Script 寫入橋接器 `@5` URL**：`https://script.google.com/macros/s/AKfycbzeBLVjvzuCjTbdGObsYoB9ka5EHYFSkRe7-vVlsmIveG9z0IT5s-6Pkl0x3Nsxt_A/exec`
- **公開附件庫 `05_User_Uploads` ID**：`1rFJigHJ3hDf6xC4K1A07zeRRUbkVGCvI`，相關 STP 與 Cal Cert 檔案已映射於 `src/data/driveFileMap.ts`

## 2. 最新已完成架構 — 2026 年 11 月中進度

1. **PC 與手機雙介面及精簡五大主選單**
   - `src/App.tsx` 與 `src/mobile/MobileAppShell.tsx` 自動偵測螢幕闊度 `< 768px` 切換手機原生介面，並提供一鍵切換 PC 版／手機版功能。
   - 精簡為五大主選單：文件、測試計算、儀器、工程及地盤、排程日曆；右上方單一頭像選單統一管理語言切換、深色模式及登出。

2. **PDF.js 畫布預覽器與分層 Modal Portal 隔離**
   - `src/components/PdfCanvasViewer.tsx` 採用 PDF.js 畫布渲染，解決 Microsoft Edge 企業政策禁止瀏覽器內置 PDF Reader 的預覽問題及 iOS 多頁 PDF 顯示異常。
   - 分層 Modal Portal 隔離預覽視窗與底層抽屜層級，避免滑動衝突或遮罩穿透過層。

3. **中英雙語單語顯示與政府規格完整對齊**
   - 嚴格區分中文與英文單語顯示，不混雜生硬直譯，並保留專業英文名詞如 `Koden`、`Sonic`、`Flow Cone`、`Bleeding`、`Plate Load`、`Worksheet`、`STP`、`Cal Cert`。
   - `HK Gov Specs` 4 大部門與 7 項測試完成雙語對齊。

4. **移除獨立 MU 表及簡化內部表格編號**
   - 按用家要求移除獨立 MU 測量不確定度評估表。
   - 清理介面內 `FQS08`、`FQS09`、`FQS38`、`FCC01` 等多餘內部表格編號，保持介面清晰實用。

5. **全數 51 件現役儀器對齊受控總表與校準證書**
   - 全數 51 件現役儀器對齊 2026-10-12 受控 Excel 總表與公司伺服器 HOKLAS 校準證書。
   - `LT-PL-01` 至 `LT-PL-04` 綁定獨立校準證書 `CSA60832` 至 `CSA60835`。
   - `LT-GMC-04` 至 `LT-GMC-06` 恢復待續外校狀態，並於器材借用及工作紙自動選取時強制攔截。
   - 保留公司伺服器最新校準證書 `LT-FC-01` 與 `LT-MM-01`。

6. **AI Studio Live Preview 相容升級**
   - `src/cloudDb.ts` 透過 `resolveCloudApiUrl` 自動判斷執行環境：在 `.vercel.app` 正式網域使用相對路徑 `/api/db`，而在 AI Studio Live Preview 沙盒網域或本地開發環境自動指向 `https://labtech-nexus-lims.vercel.app/api/db`，並以 `FALLBACK_GDRIVE_WEBAPP_URL` 作為 Apps Script 雙保險備援。
   - `api/db.ts` 新增 `CORS_HEADERS` 與 `OPTIONS` 預檢處理，並為 `action=file` 二進制檔案回傳加入 CORS 標頭。
   - `src/driveDocs.ts` 內的 `resolveDocLink` 於非 `.vercel.app` 環境自動將 `/api/db?...` 附件連結補全為正式網域完整網址，確保 AI Studio 預覽環境可正常預覽與下載雲端上傳附件。
   - `src/main.tsx` 自動於 AI Studio 或沙盒預覽網域停用 `registerSW` 並清除既有 Service Worker 註冊，避免熱更新快取衝突；`vite.config.ts` 設定開發伺服器綁定 `0.0.0.0:3000`。

7. **考牌與 SOP 培訓資料庫模組（2026 年 12 月上線）**
   - `src/data/trainingDatabase.ts`、`src/components/TrainingLicensingHub.tsx` 與 `src/pages/StpPage.tsx` 新增「考牌與培訓」分頁，涵蓋 7 大測試 SOP 操作要點、HOKLAS 審核紅線、實操評核 Checklist（`localStorage` 持久化）以及 AS / Op / Tr 人員考牌授權梯隊與培訓日程連動。

## 3. 核心同步與 HOKLAS 合規基礎模組

- **跨裝置即時同步引擎**：`api/db.ts`、`src/cloudDb.ts`、`src/cloudMerge.ts` 與 `src/store.tsx` 支援 80ms 防抖寫入 `/api/db`，同步更新 Vercel Blob 快取、Google Drive `labtech_db_state.json` 及 Google Sheet 四大工作表；`src/cloudMerge.ts` 按紀錄級 `updatedAt` 時間戳與附件聯集無損合併離線修改。
- **借還紀錄完整詳情彈窗**：`src/components/LoanDetailModal.tsx` 於 PC 及手機版點擊任何借還紀錄即可檢視完整詳情、辦理交還或開啓儀器檔案。
- **工地計算紀錄與 CSV 匯出**：計算機支援儲存 `FieldCalcRecord` 至指定 `LTxxxx` 工地，並於工地抽屜查閱及匯出 HOKLAS 標準 CSV 工作表。
- **借還合規防呆與香港時區基準**：`src/utils/limsRules.ts` 管控過期、停用及待續外校器材攔截與特批原因紀錄，並追蹤逾期未還日數；全系統使用 `getHkTodayIso` 以 `Asia/Hong_Kong` 真實日期為準。
- **排程月曆授權資格與撞期檢查**：`src/components/CalendarEventModal.tsx` 即時標示人員 FQS49 授權等級 `AS`、`Op`、`Tr`，檢查同日撞期與在庫有效校準儀器數量。

## 4. 當前最高優先待辦事項與紅線規範 — 正式測試報告 RT 格式

- **現況說明**：目前僅 `PLT` 平板載荷測試使用真實公司伺服器 23 頁範本 `FDT-PLT-RT-1-261028_Report_template.pdf`；其餘 `KD`、`SO`、`FC`、`BL`、`PO`、`VC` 在 `public/server-docs/reports/` 的單頁 PDF 及 `src/components/OfficialFormalReportView.tsx` 均為早期代用版面。
- **嚴格紅線 — 絕不自創報告格式**：必須等待真實 LabTech 受控 `RT` 範本上傳，或經本地 Antigravity 連接公司伺服器 `\\ckw\CKWData\LTData` 取得原版檔案後，100% 照足原版排版實作，包括藍框圓角 `LaBTECH` 標誌圖片、Times New Roman 襯線字體、底線標題、對齊冒號欄位、授權簽署人欄與 HKAS HOKLAS 298 頁腳。
- **無官方範本項目之處理**：對於沒有官方受控 `RT` 範本的項目例如 `VC` Verticality Check，須移除代用範本並停用其正式報告生成，絕不捏造。

## 5. 待公司 Server / VM 或本地 Antigravity 執行事項

### AI Studio Build ↔ 本地 Antigravity 雙向協作工作流
- **在 AI Studio Build 開發**：完成修改及於 Live Preview 驗證後，點擊右上角 GitHub Sync Push 即可自動部署至 Vercel 正式環境。
- **交辦本地 Antigravity**：若需由本地 Antigravity 連接公司伺服器或 VM 取檔及執行自動化 QA，請將待辦項目寫入本節清單並推送至 GitHub，再於 Antigravity 輸入「拉取 AI Studio 進度」。

### 當前待辦清單
- 從公司伺服器 `\\ckw\CKWData\LTData` 收集 `KD`、`SO`、`FC`、`BL`、`PO` 真實受控 `RT` 報告範本，確認 `VC` 是否無正式 `RT` 範本並依紅線規範移除代用檔案及停用生成。
