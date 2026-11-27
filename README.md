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

桌面版首頁以原圖 1672 × 941 的比例為基準；平板與手機使用響應式排版。首頁的通知、登入、輸入模式、附件與開始規劃按鈕保留為無實際功能的 UI。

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
