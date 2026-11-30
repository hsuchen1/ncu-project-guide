# ncu-project-guide
AI-powered campus project planning and resource matching platform for NCU students.

## 第一階段：首頁 UI

使用 React、TypeScript、Vite、CSS 與 Lucide React，依照提供的 PNG 設計圖實作單頁首頁。此階段僅包含視覺介面、文字輸入及按鈕 Hover／Active 效果。

### 本機啟動

```sh
npm install
npm run dev
```

開啟終端機顯示的網址（預設為 http://127.0.0.1:5173）。若 Windows PowerShell 封鎖 `npm.ps1`，可以使用 `npm.cmd install` 與 `npm.cmd run dev`，不需要變更系統執行原則。

### 正式建置

```sh
npm run build
npm run preview
```

`build` 會先執行 TypeScript 檢查，輸出位於 `dist/`。

### 檔案配置

- `src/App.tsx`：導覽列、主視覺、專案輸入區與工程製圖裝飾。
- `src/styles.css`：集中管理配色、字體、比例、元件樣式與響應式配置。
- `public/assets/ncu-gate.png`：從使用者提供的參考圖擷取的校門插畫。
- `public/assets/ncu-logo.png`：從同一參考圖擷取的品牌 Logo。
- 字型透過 npm 套件本機提供，不依賴外部字型服務。

桌面版首頁以原圖 1672 × 941 的比例為基準；平板與手機使用響應式排版。首頁的通知、輸入模式、附件與開始規劃按鈕保留為無實際功能的 UI。登入按鈕開啟第三階段的 Demo 登入視窗。

## 第二階段：Bulletin Board

點擊共用 Header 的 **Bulletin Board** 進入校園布告欄，**Project Plan** 返回首頁。以 `#bulletin-board` / `#project-plan` 切換，不新增路由套件；GitHub Pages 重新整理或直接開啟帶 Hash 的網址均不需要伺服器路由。

- 七筆 Demo 專案，包含四筆未結案、三筆已結案；篩選數量由資料自動計算。
- 支援狀態篩選、名稱／團隊／技能／資源搜尋，以及無結果提示。
- 桌面三欄、平板兩欄、手機單欄；沿用首頁 Header、品牌與樣式變數。
- 每個專案有獨立的計畫摘要或經驗交接卡。模擬附件僅展示檔名，不提供下載。
- 模擬申請後顯示「等待確認」，自己的專案不開放申請；經驗可加入模擬待辦並防止重複加入。
- 申請與待辦僅存於目前頁面記憶體，切換頁面保留，重新整理後重設。不會送出資料、寄信或交換聯絡方式。
- 原生 `<dialog>` 視窗支援 Escape、背景點擊關閉、鍵盤焦點限制，以及關閉後回到觸發按鈕。

程式碼：

- `src/components/Header.tsx`：共用 Header 與選取狀態。
- `src/components/BulletinBoard.tsx`：布告欄、篩選搜尋與前端狀態。
- `src/components/ProjectCard.tsx`：專案卡片、分類標籤及共用操作。
- `src/components/Modal.tsx`、`ProjectModals.tsx`：視窗及計畫／交接／申請內容。
- `src/components/bulletin-board.css`：布告欄專屬樣式，不變更首頁 CSS。
- `src/data/bulletinProjects.ts`：七筆具型別的獨立 Mock Data。

所有人物、專案、日期、資源與招募均為 Demo 示例，不代表真實校園資訊。

### 瀏覽器互動驗證

需要本機已安裝 Google Chrome。先啟動開發伺服器，再於另一個終端機執行：

```sh
node scripts/verify-bulletin.mjs
```

驗證首頁切換、瀏覽器上一頁、Hash 重新整理、篩選搜尋、七份詳情、Escape 與焦點、模擬申請／待辦，以及 1536／1024／768／390／360px 的版面。截圖寫入已忽略的 `.local/`。

也可對正式建置預覽執行：

```sh
node scripts/verify-bulletin.mjs http://127.0.0.1:4173/ncu-project-guide/
```

## 第三階段：Demo 登入與個人檔案

於 `feature/auth-profile` 分支開發，透過 Pull Request 使用 merge commit 合併至 main，保留各階段紀錄。沿用既有 Hash 導覽，個人檔案位於 `#profile`，重新整理不需要額外伺服器路由。

### Demo 操作

1. 點擊 Header 的「登入帳號」，使用公開展示帳號 `test`、密碼 `299792458`。
2. 登入後留在原頁面。點擊右上姓名，選擇「個人檔案」；「我的專案」僅顯示尚未開放提示。
3. 預設為瀏覽模式；點擊「編輯資料」後，可編輯七區塊的所有欄位，新增／刪除技能標籤、經歷、作品及外部連結。
4. 標籤按 Enter 或離開輸入框時新增；不接受重複標籤。儲存前驗證必填、Email、合作日期與 HTTP／HTTPS 連結。
5. 完整度依姓名、系所、Email、合作狀態、技能及興趣六項計算；選填資訊不影響達到 100%。預設 Demo 為 100%。
6. 儲存後更新 Header 姓名並寫入 localStorage；未儲存時，離頁、取消、返回或登出會提醒。
7. 重新整理後保留登入狀態及已儲存個人資料；登出只改變登入狀態，不清除檔案。

### 資料與限制

- `src/auth/`：全站共用 AuthContext、登入視窗、個人選單與會員樣式。
- `src/data/mockProfile.ts`：獨立的虛擬學生預設資料。
- `src/profile/`：共用 TypeScript 資料型別、驗證、完整度計算、七區塊瀏覽／編輯與 TagInput。
- localStorage：`ncu.demo.session.v1` 及 `ncu.demo.profile.v1`；包含版本及結構驗證，無效或損壞資料會退回 Demo 預設值。
- 個人檔案儲存 key 保持不變，內容格式已升為 v2。讀取有效的 v1／v2 資料時，僅移除年級、合作方式、經歷日期／角色等淘汰欄位，保留其餘內容；不清除登入狀態或其他 localStorage。
- 密碼只在登入表單記憶體中使用，不儲存、不傳送。儲存被瀏覽器停用時會顯示提示，僅保留本次頁面狀態。
- 僅限虛擬資料展示。Gmail 與其他聯絡方式標註「僅本人可見」，但前端 Demo 登入和 localStorage **不構成正式驗證或安全資料隔離**，請勿輸入真實個人資訊。
- 沒有後端、OAuth、SSO、寄信、AI 推薦或完整「我的專案」頁面。

### 驗證

Node.js 24 可直接執行資料模型測試；瀏覽器互動測試需要 Google Chrome 及已啟動的開發伺服器。

```sh
node scripts/verify-profile-model.mjs
node scripts/verify-profile-fields.mjs
node scripts/verify-profile.mjs
node scripts/verify-bulletin.mjs
npm run build
```

啟動 `npm run preview` 後，也可對正式版子路徑執行：

```sh
node scripts/verify-profile.mjs http://127.0.0.1:4173/ncu-project-guide/
```

驗證內容包括：損壞／停用儲存、正確及錯誤登入、密碼顯示、Enter、Escape、遮罩、選單、七區塊編輯、標籤與經歷增刪、Email／URL／日期驗證、完整度、取消與離頁提醒、刷新保留資料、登出、桌面／平板／手機版面及 Console Error。

PR 摘要與截圖見 [docs/pull-requests/auth-profile.md](docs/pull-requests/auth-profile.md)。合併前須完成 Build、相關測試及 Repository 要求的 Checks 與審查，再使用 Create a merge commit；不使用 Squash、Rebase 或 Force Push。

目前個人檔案的唯一欄位規格為 [七大分類、十九欄位核對表](docs/profile-fields.md)。只有姓名／暱稱、系所、Gmail、是否開放合作為必填；技能與興趣為建議填寫，其餘均為選填。經歷保留可選的名稱與說明，作品／連結亦不強制填名稱；不要求年級、學號、額外合作方式、經歷日期或角色。既有 auth-profile PR 文件與截圖為該階段歷史紀錄，欄位以最新核對表為準。

## 第四階段：整合設計稿功能（首頁擴充、選題比較、專案工作台與布告欄整合）

保留原有工程製圖視覺風格、主頁主視覺與對話框尺寸，並整合 `參考設計/style-compare.html` 的所有功能與 6 群資源代表色（人才與合作、學習與指導、設備與材料、空間場地、競賽與補助、作品與經驗），狀態標示改以黑白與線型區隔：

- **頂部列與選單**：分頁改為「開工／布告欄」；通知鈴鐺展開通知清單；登入後的頭像選單新增「我的專案」可直接切換至 `#workbench` 或 `#pick`。
- **首頁（`#project-plan`）**：保留主視覺與輸入框大小，新增「我有一個點子／我手上有資源」切換與對應提示、附件上傳與移除、未登入鎖定提示（開啟 Demo 登入視窗）、範例提示快捷與資源色圖例。
- **選題比較（`#pick`）**：從「我手上有資源」進入，並列比較 3 個建議題目卡片（最小成果、資源用法、缺口、時間／花費／難度），可選題帶入工作台或直接問 AI。
- **專案工作台（`#workbench`）**：包含「今天先做這一件」與待辦清單、可篩選資源格的「實作路徑」節點、6 格獨立展開「下一步」的資源格（教師詢問信草稿與語氣切換、社團／旁聽／詢價草稿、貼上回覆重排、場地主辦身分切換與借用單填寫下載、讓 AI 再找、交接卡詳情與刊登布告欄），以及右側可收合的「詢問 AI」對話欄（選項卡片＋自由輸入＋附件）。
- **布告欄整合（`#bulletin-board`）**：整合雙方功能，保留搜尋、詳細計畫／交接卡與申請表單，更新篩選為「全部／進行中／已結案」、套用統一資源代表色、支援「聯絡計畫人」以及與專案工作台共用的待辦與刊登狀態。

### 新增驗證

```sh
node scripts/verify-workbench.mjs
```

## 第五階段：三個主要 Demo 流程

專案工作台改為依「目前專案」讀取各自的流程、6 格資源、今天先做、做法比較、急件重排、草稿、AI 對話與通知（`src/data/scenarios/`）。首頁範例的前兩個點子與第一個資源範例就是三個主要流程；其餘範例保留，未對應的點子沿用互動展板內容。

| 流程 | 首頁範例 | 重點 |
| --- | --- | --- |
| 有點子 1：桌球發球機 | 「一年做桌球發球機」 | 盡量呈現各類資源：教師、社團、同學、正式課程、社課、工作坊、校內設備、校外店家、軟體授權、場地、補助、競賽、前組交接卡與剩料；學習資源依「哪個階段會用到」排序。 |
| 有點子 2：客語導讀系統 | 「客語導讀系統找隊友」 | 「找隊友」區塊：刊登招募、AI 推薦人選、程式核對年級與每週時數、邀請、審核申請，雙方同意後才交換聯絡方式。 |
| 手上有資源 | 「Arduino＋樹莓派＋筆電」 | 選題比較 3 題（校園議題投票台、雙人反應挑戰、校園知識闖關站），各自都有對應的工作台內容。 |

**雙方配對 Demo（兩個帳號，密碼皆為 `299792458`）**

1. 用 `test`（林小安）走「客語導讀系統」，在「找隊友」刊登招募並邀請陳柏宇。
2. 登出，改用 `test2`（陳柏宇・資工二）登入；通知會出現邀請，點開即可接受或婉拒。也可以到布告欄申請加入該專案。
3. 登出再用 `test` 登入，通知會顯示對方已接受；「找隊友」區塊會顯示雙方聯絡方式與對方的申請。

`test2` 的個人資料只保留在本次頁面，不會覆蓋 `test` 已儲存的資料；配對狀態也只存在記憶體，重新整理後重設。

```sh
node scripts/verify-demo-flows.mjs
```

## 資源資料來源（中央大學真實資料）

工作台資源卡裡的教師、課程、社團、場地規則、補助與競賽日期，都改用中大公開資料，集中在 `src/data/ncu/`：

| 類別 | 來源 | 用在哪裡 |
| --- | --- | --- |
| 教師專長 | iTeacher 教師履歷平台：系所、職稱、專長關鍵字原文、公開信箱 | 張賢廷、伊泰龍（發球機）；陳秀琪、王家慶、蔡宗翰（客語）；黃子菱、施皇嘉（投票台）；陳慶瀚（展板） |
| 正式課程 | 課程查詢系統 115-1：課號、班別、教師、時段教室、限修人數、課綱連結 | 機構學 ME2035、自動控制 I ME4061、電子學 I EE2001、程式設計-Python GS4719 等 |
| 社團 | 課外組社團總覽 115 名冊 | 機器人研究社、GDG on Campus NCU、客家系學會、學生會、資工系學會 |
| 場地與規則 | 課外組場地管理細則、體育室場地租借、圖書館視聽細則 | 志道樓一樓大活動室、游藝館展覽室、體育館桌球室、圖書館團體視聽小區 |
| 補助與競賽 | ideaNCU 創意社群 115-1 公告、AI 創新應用挑戰賽校方公告 | ideaNCU 補助每案 NT$6,000／10,000；挑戰賽報名 12/4 23:59、決賽 12/30 |
| 其他 | `資料.xlsx` 來源索引 S01–S23、種子資源 R01–R12 | 機械系 3D 列印表單、校外電子材料行、校園授權軟體、研發處貴儀 |

有真實來源的資訊視窗會顯示來源、查核日期和「開啟原始頁面」連結。指導老師也是 iTeacher 上的真實教師；只有「貼上範例回覆」的回覆內容是模擬的，會標「範例回覆（模擬）」。同學與配對人選、前組交接卡、報價與檔期仍是示範資料。

教師與課程每學期重新抓一次（依 ncu-songguo 的查詢方式：每次請求間隔 1.1 秒，只抓公開頁面）：

```sh
node scripts/fetch-ncu-data.mjs
```

## GitHub Pages 自動部署

遠端 Repository：`zhanghsun/ncu-project-guide`。

1. 前往 Repository 的 **Settings → Pages**。
2. 將 **Build and deployment → Source** 設為 **GitHub Actions**。
3. 如 Repository 停用了 Actions，請在 **Settings → Actions → General** 啟用，並允許 workflow 使用官方 `actions/*` Actions。
4. 每次 Push 至 `main` 都會自動執行 `.github/workflows/deploy.yml`，使用 Node.js 24、`npm ci` 與 `npm run build`，並部署 `dist/`。也可從 **Actions → Deploy to GitHub Pages → Run workflow** 手動重新部署。

預計網址：https://zhanghsun.github.io/ncu-project-guide/

正式建置的 Vite base 為 `/ncu-project-guide/`；本機 `npm run dev` 仍使用根路徑。圖片與 favicon 會跟隨 Vite base，CSS、JavaScript 及字型由 Vite 處理。

`npm run preview` 的正式版預覽網址為 http://127.0.0.1:4173/ncu-project-guide/ 。

部署使用 GitHub 自動提供的 `GITHUB_TOKEN`，不需要新增個人 Token 或 Secrets。Repository 的公開／私人權限不會被 workflow 修改。若 Pages 功能不可用，請確認目前帳戶方案是否支援該 Repository 的 Pages。
