# 中大開工指南｜NCU Innovation Hub

中大開工指南為想做專題、競賽原型或社團作品的中大學生設計。學生可以從一個點子或手上的器材與技能出發，確認目標、必要功能與限制，再用工作台把計畫拆成任務，查找校園資源、找隊友，並留下經驗供下一組參考。

**[開啟線上展示（GitHub Pages）](https://zhanghsun.github.io/ncu-project-guide/)**

首頁與「布告欄」可直接瀏覽，無須登入。布告欄提供進行中的示範專案，以及已結案的經驗交接卡。方向探索、專案工作台和個人檔案在訪客模式下無法操作，目前也尚未串接正式身分驗證或雲端服務。

## 目前功能與資料來源

| 模組 | 功能 |
| --- | --- |
| 開工 | 「我有一個點子」直接進入方向探索；「我手上有資源」先比較三個題目的成果、資源缺口、時間與花費，再選題確認方向。規劃附件只帶入檔名。 |
| 方向探索 | 九個欄位皆為選填。必要功能可複選，也可加入一項自訂內容。儲存後，工作台會顯示已確認的重點，以及本次選擇投入的資源。 |
| 專案工作台 | 查看優先事項與實作路徑、比較做法、管理待辦、查看資源卡、準備詢問信和場地申請草稿，或刊登招募與結案交接卡。詢問信可複製或在 Gmail 開啟，由使用者自行送出。 |
| 校園資源 | 從人才與合作、學習與指導、設備與材料、空間場地、競賽與補助、作品與經驗六類查看資源。有來源連結的卡片可開啟原始頁面。 |
| 布告欄與人才媒合 | 布告欄可搜尋、依狀態或資源篩選，並查看計畫與交接卡。示範功能包括加入申請、把交接卡加入待辦，以及在客語導讀情境中模擬邀請、審核和交換聯絡方式。 |
| 個人檔案 | 瀏覽及編輯七個區塊。技能、設備與熟悉的工具可帶入方向探索；姓名、系所可用於工作台的詢問草稿。欄位規格見[個人檔案核對表](docs/profile-fields.md)。 |

**公開資料與示範資料**。教師專長、可取得的公開信箱與課程資料來自 [iTeacher 教師履歷平台](https://cis.ncu.edu.tw/iTeacher/)及[中大課程查詢系統](https://cis.ncu.edu.tw/Course/main/query/byKeywords)。目前[快照](src/data/ncu/snapshot.json)擷取於 **2026-11-30**，課程學期為 **115-1**。社團、場地規則、補助與競賽等公開連結整理在[來源索引](src/data/ncu/index.ts)，其中包含專案原始資料索引「資料.xlsx」的來源紀錄。規劃用途、學生人選、示範貼文、回信與估算則來自預設情境。實際檔期、資格及費用請以公開來源或管理窗口為準。

**前端模擬**。「詢問 AI」使用預設對話分支和正規表示式匹配回覆，選題也由關鍵字帶出預設題組。貼上回覆後會套用情境預設的調整；媒合使用預設人選與順序，前端核對年級及投入時數。會員狀態、姓名遮罩與聯絡方式顯示皆由前端模擬。

| 瀏覽器儲存 | 範圍 |
| --- | --- |
| 各分頁的 `sessionStorage` | 保留探索草稿、確認快照與工作台進度，包含待辦、方案、回覆處理狀態及專案清單。 |
| 同一瀏覽器、同源的 `localStorage` | 自訂布告欄貼文、邀請與訊息、加入申請及審核結果會即時通知其他分頁更新。發起人個人檔案也存在本機，於載入時讀取。 |
| 分頁記憶體 | 受邀者的個人檔案修改、通知已讀、工作台對話及布告欄卡片的等待提示等，重新整理後重設。 |

**後續規劃**。正式身分驗證、Google 登入、雲端專案與跨裝置同步，以及模型 API 與即時資源查詢仍待串接。設計與驗收方向見[後端與 AI 整合規劃](docs/backend-ai-integration.md)與[畫面和資料契約](docs/screen-data-contract.md)。

## 本機啟動、測試與部署

從含有 `package.json` 和 `package-lock.json` 的專案根目錄執行。GitHub Actions 使用 **Node.js 24** 和 npm，建議本機沿用相同的 Node.js 主版本。

```sh
npm ci
npm run dev
```

`npm ci` 依鎖檔安裝套件。開發伺服器網址以終端機顯示為準，通常是 `http://127.0.0.1:5173/`。Windows PowerShell 若阻擋 `npm.ps1`，可用 `npm.cmd` 執行相同指令。

開發伺服器會持續執行。請另開一個終端機，或按 Ctrl+C 停止伺服器後，再執行測試、建置或預覽：

```sh
npm test
npm run build
npm run preview
```

- `npm test` 執行探索與個人檔案的資料模型測試，涵蓋空值、選項與複選、欄位驗證、日期、網址與舊資料遷移。
- `npm run build` 先執行相同的單元測試，再做 TypeScript 型別檢查及 Vite 正式建置，輸出至 `dist/`。此指令不會啟動瀏覽器測試。
- `npm run preview` 在本機預覽已建置成品。預設網址是 `http://127.0.0.1:4173/ncu-project-guide/`，實際連線埠看終端機輸出。

### 瀏覽器驗證

先安裝 **Google Chrome** 並啟動開發或預覽伺服器。腳本使用 Playwright 的 `chrome` 通道。另開一個終端機，在專案根目錄執行下列腳本，附上目標網址可覆寫預設開發網址。

| 指令 | 驗證範圍 |
| --- | --- |
| `node scripts/verify-exploration.mjs` | 兩個規劃入口、選填與複選、舊草稿相容、儲存及進入工作台。 |
| `node scripts/verify-workbench.mjs` | 工作台版面、通知跳轉、方案切換、資源篩選、草稿及對話互動。 |
| `node scripts/verify-bulletin.mjs` | 導覽、篩選搜尋、計畫與交接卡、焦點、申請、待辦與響應式版面。 |
| `node scripts/verify-demo-flows.mjs` | 桌球發球機、客語導讀雙帳號媒合與資源選題的端對端流程。 |
| `node scripts/verify-profile.mjs` | 登入、個人檔案編輯、離頁保護、儲存及異常處理。 |
| `node scripts/verify-profile-fields.mjs` | 欄位規格、選填紀錄與 v1 至 v2 遷移。 |

例如以正式成品驗證探索流程：

```sh
node scripts/verify-exploration.mjs http://127.0.0.1:4173/ncu-project-guide/
```

有輸出截圖的腳本會寫入 Git 忽略的 `.local/`。

### GitHub Pages

[部署流程](.github/workflows/deploy.yml)在推送至 `main` 時觸發，也可在 Actions 手動啟動。流程使用 Node.js 24 執行 `npm ci` 與 `npm run build`，再將 `dist/` 部署至 GitHub Pages。維護部署時，請確認儲存庫的 **Settings → Pages → Source** 設為 **GitHub Actions**。正式建置與預覽使用 `/ncu-project-guide/`，開發伺服器使用根路徑。

## 程式結構、來源與開發紀錄

| 入口或目錄 | 職責 |
| --- | --- |
| [src/main.tsx](src/main.tsx)、[src/App.tsx](src/App.tsx) | 掛載全站狀態，管理雜湊導覽與個人檔案的離頁提醒。 |
| [src/home/](src/home/)、[src/exploration/](src/exploration/)、[src/workbench/](src/workbench/) | 構想與資源入口、需求確認、選題比較與專案工作台。 |
| [src/state/](src/state/)、[src/data/scenarios/](src/data/scenarios/) | 草稿、工作台進度與協作同步，以及各展示情境的資源、任務和對話規則。 |
| [src/components/](src/components/)、[src/auth/](src/auth/)、[src/profile/](src/profile/) | 共用導覽、布告欄與對話框，以及 Demo 登入、個人檔案與資料驗證。 |
| [src/data/ncu/](src/data/ncu/)、[scripts/](scripts/) | 校園公開資料快照與來源索引、快照更新腳本、單元與瀏覽器驗證。 |

維護教師與課程快照時，可從專案根目錄執行 `node scripts/fetch-ncu-data.mjs`。腳本參考 [chang456789/ncu-songguo](https://github.com/chang456789/ncu-songguo) 的公開查詢方式，向校方站點請求資料並覆寫快照，建置流程直接讀取已存的快照。

首頁的[校門插畫](public/assets/ncu-gate.png)採用提供的草圖。布告欄的示範交接卡以卡片上的原團隊署名，介面標示 `CC BY 4.0`。儲存庫目前未附整體專案的授權文件。

視覺設計的開發紀錄可見[風格比較稿](參考設計/style-compare.html)和[改版比較稿](參考設計/redesign-compare.html)。
