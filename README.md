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

桌面版以原圖 1672 × 941 的比例為基準；平板與手機使用響應式排版。導覽、通知、登入、輸入模式、附件與開始規劃按鈕均保留為無實際功能的 UI。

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
